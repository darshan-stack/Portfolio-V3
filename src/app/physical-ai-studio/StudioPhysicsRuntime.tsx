"use client";

import { useEffect, useRef, useState } from "react";

/* eslint-disable @typescript-eslint/no-explicit-any */

type SimObject = {
  id: number;
  name: string;
  kind: "cube" | "sphere" | "cylinder";
  x: number;
  y: number;
  z: number;
  size: number;
  color: string;
};

const dynamicImport = (url: string) =>
  (new Function("u", "return import(u)") as (u: string) => Promise<any>)(url);

export default function StudioPhysicsRuntime({
  objects,
  running,
  onStatus,
}: {
  objects: SimObject[];
  running: boolean;
  onStatus: (status: string) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useRef(0);
  const runningRef = useRef(running);
  runningRef.current = running;
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    let dispose = () => {};

    const boot = async () => {
      try {
        const THREE = await dynamicImport(
          "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js",
        );
        const RAPIER = await dynamicImport(
          "https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-compat@0.19.3/+esm",
        );
        await RAPIER.init();
        if (!alive || !canvas.current) return;

        const el = canvas.current;
        const renderer = new THREE.WebGLRenderer({ canvas: el, antialias: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        const scene = new THREE.Scene();
        scene.background = new THREE.Color("#0b1220");
        const camera = new THREE.PerspectiveCamera(45, 1, 0.01, 20);
        camera.position.set(1.15, 1, 1.5);
        camera.lookAt(0.25, 0.22, 0);

        scene.add(new THREE.HemisphereLight(0xffffff, 0x263449, 2));
        const sun = new THREE.DirectionalLight(0xffffff, 2.2);
        sun.position.set(1, 2, 1);
        sun.castShadow = true;
        scene.add(sun);

        const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
        world.timestep = 1 / 120;

        const floorBody = world.createRigidBody(
          RAPIER.RigidBodyDesc.fixed().setTranslation(0, -0.025, 0),
        );
        world.createCollider(
          RAPIER.ColliderDesc.cuboid(1.2, 0.025, 1.2).setFriction(0.9),
          floorBody,
        );
        const floor = new THREE.Mesh(
          new THREE.BoxGeometry(2.4, 0.05, 2.4),
          new THREE.MeshStandardMaterial({ color: 0x172333, roughness: 0.92 }),
        );
        floor.position.y = -0.025;
        floor.receiveShadow = true;
        scene.add(floor);

        const tableBody = world.createRigidBody(
          RAPIER.RigidBodyDesc.fixed().setTranslation(0.55, 0.24, 0),
        );
        world.createCollider(
          RAPIER.ColliderDesc.cuboid(0.22, 0.025, 0.24).setFriction(0.85),
          tableBody,
        );
        const table = new THREE.Mesh(
          new THREE.BoxGeometry(0.44, 0.05, 0.48),
          new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.7 }),
        );
        table.position.set(0.55, 0.24, 0);
        table.receiveShadow = true;
        scene.add(table);
        const leg = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.22, 0.34),
          new THREE.MeshStandardMaterial({ color: 0x334155 }),
        );
        leg.position.set(0.55, 0.11, 0);
        scene.add(leg);

        const bodies = objects.map((item) => {
          const half = Math.max(0.018, item.size / 2);
          const body = world.createRigidBody(
            RAPIER.RigidBodyDesc.dynamic()
              .setTranslation(item.x, Math.max(half, item.y), item.z)
              .setLinearDamping(0.08)
              .setAngularDamping(0.12)
              .setCcdEnabled(true),
          );
          const collider =
            item.kind === "sphere"
              ? RAPIER.ColliderDesc.ball(half)
              : item.kind === "cylinder"
                ? RAPIER.ColliderDesc.cylinder(half, half)
                : RAPIER.ColliderDesc.cuboid(half, half, half);
          world.createCollider(
            collider.setDensity(450).setFriction(0.8).setRestitution(0.06),
            body,
          );
          const geometry =
            item.kind === "sphere"
              ? new THREE.SphereGeometry(half, 24, 16)
              : item.kind === "cylinder"
                ? new THREE.CylinderGeometry(half, half, half * 2, 24)
                : new THREE.BoxGeometry(half * 2, half * 2, half * 2);
          const material = new THREE.MeshStandardMaterial({
            color: item.color,
            roughness: 0.5,
          });
          const mesh = new THREE.Mesh(geometry, material);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          scene.add(mesh);
          return { ...item, body, mesh, half, held: false };
        });

        // A lightweight kinematic arm proxy. The main CAD viewport remains
        // the source-URDF model; this view is the Rapier contact/grasp sandbox.
        const basePoint = new THREE.Vector3(-0.25, 0.08, 0);
        const base = new THREE.Mesh(
          new THREE.CylinderGeometry(0.07, 0.08, 0.12, 24),
          new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6 }),
        );
        base.position.set(basePoint.x, 0.06, basePoint.z);
        base.castShadow = true;
        scene.add(base);

        const makeLink = (width: number, length: number, color: number) => {
          const mesh = new THREE.Mesh(
            new THREE.BoxGeometry(width, length, width),
            new THREE.MeshStandardMaterial({ color, metalness: 0.45, roughness: 0.4 }),
          );
          mesh.castShadow = true;
          scene.add(mesh);
          return mesh;
        };
        const upper = makeLink(0.055, 1, 0xcbd5e1);
        const forearm = makeLink(0.045, 1, 0x94a3b8);
        const elbow = new THREE.Mesh(
          new THREE.SphereGeometry(0.045, 20, 16),
          new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.3 }),
        );
        scene.add(elbow);
        const tool = new THREE.Group();
        const palm = new THREE.Mesh(
          new THREE.BoxGeometry(0.09, 0.035, 0.07),
          new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.25 }),
        );
        tool.add(palm);
        const fingerMaterial = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.5 });
        const fingerA = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.09, 0.018), fingerMaterial);
        const fingerB = fingerA.clone();
        tool.add(fingerA, fingerB);
        scene.add(tool);

        const toolPosition = new THREE.Vector3(-0.05, 0.52, 0);
        const setSegment = (mesh: any, from: any, to: any) => {
          const delta = new THREE.Vector3().subVectors(to, from);
          mesh.position.copy(from).add(to).multiplyScalar(0.5);
          mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.clone().normalize());
          mesh.scale.y = Math.max(0.04, delta.length());
        };
        const updateArm = (gripOpen: number) => {
          const wrist = toolPosition.clone().add(new THREE.Vector3(0, -0.04, 0));
          const joint = basePoint.clone().lerp(wrist, 0.52);
          elbow.position.copy(joint);
          setSegment(upper, basePoint, joint);
          setSegment(forearm, joint, wrist);
          tool.position.copy(toolPosition);
          fingerA.position.set(0, -0.055, -0.025 - gripOpen * 0.025);
          fingerB.position.set(0, -0.055, 0.025 + gripOpen * 0.025);
        };
        updateArm(1);

        type Segment = { label: string; target: [number, number, number]; duration: number; grip: number };
        let task: {
          target: (typeof bodies)[number];
          segments: Segment[];
          index: number;
          elapsed: number;
          from: [number, number, number];
        } | null = null;
        let held: (typeof bodies)[number] | null = null;
        let gripOpen = 1;
        let accumulator = 0;
        let previous = performance.now();

        const releaseHeld = () => {
          if (!held) return;
          held.held = false;
          held.body.setGravityScale(1, true);
          held.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
          held.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
          held = null;
        };

        const command = (event: Event) => {
          const raw = String((event as CustomEvent).detail || "");
          const text = raw.toLowerCase();
          if (!/(pick|grab|place|put|move|table)/.test(text)) {
            onStatus("Try a pick-and-place command, e.g. “Pick the orange cube and place it on the table.”");
            return;
          }
          const colorWord = text.match(/\b(orange|blue|purple|violet|green|yellow)\b/)?.[1];
          const shapeWord = text.match(/\b(cube|sphere|cylinder)\b/)?.[1];
          const target = bodies.find((item) => {
            const name = item.name.toLowerCase();
            return (!colorWord || name.includes(colorWord)) && (!shapeWord || item.kind === shapeWord);
          });
          if (!target) {
            onStatus("Target not found. Try Orange Cube, Blue Cube or Cylinder.");
            return;
          }
          releaseHeld();
          const p = target.body.translation();
          task = {
            target,
            index: 0,
            elapsed: 0,
            from: [toolPosition.x, toolPosition.y, toolPosition.z],
            segments: [
              { label: "Approaching target", target: [p.x, Math.max(0.28, p.y + 0.22), p.z], duration: 1.0, grip: 1 },
              { label: "Aligning gripper", target: [p.x, p.y + 0.045, p.z], duration: 0.8, grip: 1 },
              { label: "Closing gripper", target: [p.x, p.y + 0.045, p.z], duration: 0.45, grip: 0 },
              { label: "Lifting object", target: [p.x, 0.56, p.z], duration: 0.9, grip: 0 },
              { label: "Transferring to table", target: [0.55, 0.38, 0], duration: 1.2, grip: 0 },
              { label: "Releasing on table", target: [0.55, 0.30, 0], duration: 0.55, grip: 1 },
              { label: "Retracting arm", target: [0.55, 0.58, 0], duration: 0.7, grip: 1 },
            ],
          };
          onStatus("Rapier task started · target: " + target.name);
        };

        const stop = () => {
          task = null;
          releaseHeld();
          onStatus("Task stopped · objects remain under gravity and contact physics");
        };
        window.addEventListener("studio-physics-command", command);
        window.addEventListener("studio-physics-stop", stop);

        const render = (now: number) => {
          if (!alive) return;
          const dt = Math.min((now - previous) / 1000, 0.033);
          previous = now;

          if (task) {
            const segment = task.segments[task.index];
            task.elapsed += dt;
            const t = Math.min(1, task.elapsed / segment.duration);
            const eased = t * t * (3 - 2 * t);
            toolPosition.set(
              task.from[0] + (segment.target[0] - task.from[0]) * eased,
              task.from[1] + (segment.target[1] - task.from[1]) * eased,
              task.from[2] + (segment.target[2] - task.from[2]) * eased,
            );
            gripOpen = segment.grip;
            updateArm(gripOpen);

            if (held) {
              const wanted = toolPosition.clone().add(new THREE.Vector3(0, -0.045, 0));
              const current = held.body.translation();
              const velocity = wanted.clone().sub(new THREE.Vector3(current.x, current.y, current.z)).multiplyScalar(1 / (1 / 120));
              const maxSpeed = 4;
              if (velocity.length() > maxSpeed) velocity.setLength(maxSpeed);
              held.body.setLinvel({ x: velocity.x, y: velocity.y, z: velocity.z }, true);
            }

            if (t >= 1) {
              if (segment.label === "Closing gripper") {
                const p = task.target.body.translation();
                const d = Math.hypot(p.x - toolPosition.x, p.y - (toolPosition.y - 0.045), p.z - toolPosition.z);
                if (d < 0.12) {
                  held = task.target;
                  held.held = true;
                  held.body.setGravityScale(0, true);
                  onStatus("Grasp confirmed · carrying " + held.name);
                } else {
                  onStatus("Grasp missed · adjust object position and retry");
                  task = null;
                }
              }
              if (task && segment.label === "Releasing on table") releaseHeld();
              if (task) {
                task.index += 1;
                task.elapsed = 0;
                task.from = [toolPosition.x, toolPosition.y, toolPosition.z];
                if (task.index >= task.segments.length) {
                  onStatus("Pick-and-place complete · object released onto the table");
                  task = null;
                } else {
                  onStatus(task.segments[task.index].label + " · " + task.target.name);
                }
              }
            }
          } else {
            updateArm(gripOpen);
          }

          accumulator = Math.min(accumulator + dt, 0.1);
          const fixedStep = 1 / 120;
          while (accumulator >= fixedStep && (runningRef.current || task !== null)) {
            world.step();
            accumulator -= fixedStep;
          }

          for (const item of bodies) {
            const p = item.body.translation();
            const q = item.body.rotation();
            item.mesh.position.set(p.x, p.y, p.z);
            item.mesh.quaternion.set(q.x, q.y, q.z, q.w);
          }

          const width = el.clientWidth || 640;
          const height = el.clientHeight || 240;
          renderer.setSize(width, height, false);
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
          renderer.render(scene, camera);
          frame.current = requestAnimationFrame(render);
        };

        setReady(true);
        onStatus("Rapier ready · 120 Hz rigid-body gravity and contact physics");
        frame.current = requestAnimationFrame(render);
        dispose = () => {
          window.removeEventListener("studio-physics-command", command);
          window.removeEventListener("studio-physics-stop", stop);
          world.free();
          renderer.dispose();
          scene.traverse((node: any) => {
            node.geometry?.dispose?.();
            if (Array.isArray(node.material)) node.material.forEach((material: any) => material.dispose());
            else node.material?.dispose?.();
          });
        };
      } catch (cause) {
        const message = cause instanceof Error ? cause.message : String(cause);
        setError(message);
        onStatus("Rapier initialization failed · " + message);
      }
    };

    setReady(false);
    setError("");
    void boot();
    return () => {
      alive = false;
      cancelAnimationFrame(frame.current);
      dispose();
    };
  }, [objects, onStatus]);

  return (
    <section className="mt-3 rounded-lg border border-slate-800 bg-slate-950/70 p-3" aria-label="Rapier rigid-body simulation">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[10px] uppercase tracking-[0.18em] text-slate-300">Rapier dynamics · manipulation sandbox</p>
          <p className="mt-1 text-[9px] text-slate-500">Separate physics testbed · kinematic arm proxy · dynamic scene objects</p>
        </div>
        <span className={`rounded border px-2 py-1 text-[9px] ${ready ? "border-emerald-500/30 text-emerald-300" : "border-amber-500/30 text-amber-300"}`}>
          {error ? "ERROR" : ready ? "LIVE" : "INITIALIZING"}
        </span>
      </div>
      <canvas ref={canvas} className="h-[260px] w-full rounded-md bg-[#0b1220]" />
      {error && <p role="alert" className="mt-2 text-[10px] text-red-300">{error}</p>}
      <p className="mt-2 text-[9px] leading-4 text-slate-500">
        Rapier runs rigid-body gravity, floor/table collision and a velocity-servo grasp. The primary Three.js CAD viewport remains a separate visual/kinematic editor; this sandbox does not claim the upstream CAD collision geometry is simulated.
      </p>
    </section>
  );
}
