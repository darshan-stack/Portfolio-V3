/* eslint-disable @typescript-eslint/no-explicit-any */

const importModule = (url: string) =>
  (new Function("u", "return import(u)") as (u: string) => Promise<any>)(url);

const ASSET_ROOT =
  "https://raw.githubusercontent.com/dundysm/center-of-mass/a00633fd42655a0c931d40d34b50c3315b4a6fd5/public/g1/";

async function fetchBytes(url: string): Promise<Uint8Array> {
  const response = await fetch(url, { mode: "cors", cache: "force-cache" });
  if (!response.ok) throw new Error(`G1 asset request failed (${response.status}): ${url}`);
  return new Uint8Array(await response.arrayBuffer());
}

class UnitreeG1Policy {
  private readonly mean: Float32Array;
  private readonly std: Float32Array;
  private readonly buffers: Float32Array[];
  private readonly input: Float32Array;

  constructor(private readonly config: any, private readonly weights: Float32Array) {
    this.mean = weights.subarray(config.normalizer.mean, config.normalizer.mean + config.obs_dim);
    this.std = weights.subarray(config.normalizer.std, config.normalizer.std + config.obs_dim);
    this.buffers = config.layers.map((layer: any) => new Float32Array(layer.out));
    this.input = new Float32Array(config.obs_dim);
  }

  act(observation: Float32Array): Float32Array {
    const x = this.input;
    for (let i = 0; i < x.length; i += 1) {
      const scale = this.std[i] || 1;
      x[i] = (observation[i] - this.mean[i]) / scale;
    }
    let values = x;
    this.config.layers.forEach((layer: any, index: number) => {
      const out = this.buffers[index];
      const weights = this.weights;
      for (let row = 0; row < layer.out; row += 1) {
        let value = weights[layer.b + row];
        const offset = layer.w + row * layer.in;
        for (let col = 0; col < layer.in; col += 1) {
          value += weights[offset + col] * values[col];
        }
        out[row] = layer.elu ? (value > 0 ? value : Math.expm1(value)) : value;
      }
      values = out;
    });
    return values;
  }
}

function rotateInverse(q: ArrayLike<number>, vector: number[], output: Float32Array, offset: number) {
  const [w, x, y, z] = [q[0], q[1], q[2], q[3]];
  const [vx, vy, vz] = vector;
  const tx = 2 * (-y * vz + z * vy);
  const ty = 2 * (-z * vx + x * vz);
  const tz = 2 * (-x * vy + y * vx);
  output[offset] = vx + w * tx + (-y * tz + z * ty);
  output[offset + 1] = vy + w * ty + (-z * tx + x * tz);
  output[offset + 2] = vz + w * tz + (-x * ty + y * tx);
}

/**
 * Unitree G1 velocity-tracking policy in a browser MuJoCo WASM simulation.
 * The policy runs at 50 Hz; each policy step advances MuJoCo at the model's
 * physics timestep (10 substeps at 2 ms for the pinned reference model).
 */
export async function createUnitreeG1PolicyRuntime() {
  const mujocoModule = await importModule(
    "https://cdn.jsdelivr.net/npm/@mujoco/mujoco@3.14.0/mujoco.js",
  );
  const loadMujoco = mujocoModule.default ?? mujocoModule;
  const mujoco = await loadMujoco();

  const [xmlBytes, sceneBytes, configResponse, weightBytes] = await Promise.all([
    fetchBytes(ASSET_ROOT + "g1.xml"),
    fetchBytes(ASSET_ROOT + "scene.xml"),
    fetch(ASSET_ROOT + "policy.json", { mode: "cors", cache: "force-cache" }),
    fetchBytes(ASSET_ROOT + "policy.bin"),
  ]);
  if (!configResponse.ok) throw new Error(`G1 policy config failed: ${configResponse.status}`);
  const config = await configResponse.json();
  const weights = new Float32Array(weightBytes.buffer, weightBytes.byteOffset, Math.floor(weightBytes.byteLength / 4));
  if (weights.length < 218849 || config.obs_dim !== 98 || config.joint_names?.length !== 29) {
    throw new Error("The pinned Unitree policy files do not match the expected 29-DoF G1 contract.");
  }

  const fileSystem = mujoco.FS;
  fileSystem.mkdir("/g1");
  fileSystem.mkdir("/g1/assets");
  const xml = new TextDecoder().decode(xmlBytes).replace(/<keyframe>[\s\S]*?<\/keyframe>/, "");
  fileSystem.writeFile("/g1/g1.xml", xml);
  const meshFiles = [...new Set([...xml.matchAll(/file="([^"]+)"/g)].map((match) => match[1]))];
  await Promise.all(meshFiles.map(async (filename) => {
    const bytes = await fetchBytes(ASSET_ROOT + "assets/" + filename);
    fileSystem.writeFile("/g1/assets/" + filename, bytes);
  }));
  const scene = new TextDecoder().decode(sceneBytes);
  fileSystem.writeFile("/g1/scene.xml", scene);

  const model = mujoco.MjModel.from_xml_path("/g1/scene.xml");
  const data = new mujoco.MjData(model);
  const hinges: number[] = [];
  const qAddress: number[] = [];
  const vAddress: number[] = [];
  for (let joint = 0; joint < model.njnt; joint += 1) {
    if (model.jnt_type[joint] === 3) {
      hinges.push(joint);
      qAddress.push(model.jnt_qposadr[joint]);
      vAddress.push(model.jnt_dofadr[joint]);
    }
  }
  if (hinges.length !== config.joint_names.length || model.nu !== config.joint_names.length) {
    data.delete();
    model.delete();
    throw new Error(`G1 model/policy mismatch: ${hinges.length} joints, ${model.nu} actuators, expected 29.`);
  }
  const actuatorFor: number[] = [];
  for (let actuator = 0; actuator < model.nu; actuator += 1) {
    const jointId = model.actuator_trnid[2 * actuator];
    const index = hinges.indexOf(jointId);
    if (index < 0) throw new Error(`G1 actuator ${actuator} is not mapped to a policy joint.`);
    actuatorFor.push(index);
  }

  const decimation = Math.max(1, Math.round(config.step_dt / model.opt.timestep));
  const policy = new UnitreeG1Policy(config, weights);
  const observation = new Float32Array(config.obs_dim);
  const previousAction = new Float32Array(config.joint_names.length);
  const defaultPosition = config.default_joint_pos as number[];
  const actionScale = config.action_scale as number[];
  const clamp = (value: number, range: number[]) => Math.max(range[0], Math.min(range[1], value));
  let phase = 0;
  let disposed = false;
  let steps = 0;
  const command = { forward: 0, lateral: 0, yaw: 0 };
  const currentCommand = [0, 0, 0];

  const reset = (x = 0, y = 0, yaw = 0) => {
    mujoco.mj_resetData(model, data);
    data.qpos.set([
      x, y, 0.793,
      Math.cos(yaw / 2), 0, 0, Math.sin(yaw / 2),
    ], 0);
    for (let i = 0; i < defaultPosition.length; i += 1) {
      data.qpos[qAddress[i]] = defaultPosition[i];
    }
    for (let actuator = 0; actuator < model.nu; actuator += 1) {
      const jointIndex = actuatorFor[actuator];
      data.ctrl[actuator] = defaultPosition[jointIndex];
    }
    data.xfrc_applied.fill(0);
    previousAction.fill(0);
    phase = 0;
    mujoco.mj_forward(model, data);
  };

  reset();

  return {
    model,
    data,
    mujoco,
    config,
    command,
    currentCommand,
    get disposed() { return disposed; },
    get steps() { return steps; },
    get velocity() {
      const q = data.qpos;
      const qv = data.qvel;
      const yaw = 2 * Math.atan2(q[6], q[3]);
      const worldX = qv[0], worldY = qv[1];
      const c = Math.cos(yaw), s = Math.sin(yaw);
      return {
        forward: c * worldX + s * worldY,
        lateral: -s * worldX + c * worldY,
        yaw: qv[5],
      };
    },
    reset,
    step() {
      if (disposed) return;
      // Command values are body-frame velocity targets (m/s, m/s, rad/s).
      const target = [
        clamp(command.forward, config.ranges.lin_vel_x),
        clamp(command.lateral, config.ranges.lin_vel_y),
        clamp(command.yaw, config.ranges.ang_vel_z),
      ];
      const smoothing = 0.16;
      for (let i = 0; i < 3; i += 1) {
        currentCommand[i] += (target[i] - currentCommand[i]) * smoothing;
      }

      const q = [data.qpos[3], data.qpos[4], data.qpos[5], data.qpos[6]];
      observation[0] = data.qvel[3];
      observation[1] = data.qvel[4];
      observation[2] = data.qvel[5];
      rotateInverse(q, [0, 0, -1], observation, 3);
      observation[6] = currentCommand[0];
      observation[7] = currentCommand[1];
      observation[8] = currentCommand[2];
      phase = (phase + config.step_dt / config.gait_period) % 1;
      const moving = Math.hypot(...currentCommand) >= 0.1;
      observation[9] = moving ? Math.sin(2 * Math.PI * phase) : 0;
      observation[10] = moving ? Math.cos(2 * Math.PI * phase) : 0;
      for (let i = 0; i < config.joint_names.length; i += 1) {
        observation[11 + i] = data.qpos[qAddress[i]] - defaultPosition[i];
        observation[11 + config.joint_names.length + i] = data.qvel[vAddress[i]];
        observation[11 + 2 * config.joint_names.length + i] = previousAction[i];
      }

      const action = policy.act(observation);
      previousAction.set(action);
      for (let actuator = 0; actuator < model.nu; actuator += 1) {
        const index = actuatorFor[actuator];
        data.ctrl[actuator] = defaultPosition[index] + actionScale[index] * action[index];
      }
      // One learned action is held while MuJoCo advances its configured 10 x 2 ms physics substeps.
      for (let substep = 0; substep < decimation; substep += 1) {
        mujoco.mj_step(model, data);
      }
      steps += 1;
      return {
        time: data.time,
        height: data.qpos[2],
        fallen: data.qpos[2] < 0.45,
        velocity: this.velocity,
      };
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      data.delete();
      model.delete();
    },
  };
}
