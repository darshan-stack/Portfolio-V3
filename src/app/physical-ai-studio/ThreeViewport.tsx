"use client";

// Three.js is dynamically loaded from a pinned browser ESM URL; its runtime namespace has no local TS declarations.
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useRef } from "react";

type Item = { id: number; kind: "cube" | "sphere" | "cylinder"; x: number; y: number; z: number; size: number; color: string; rotationY?: number };
type Props = {
  robotType: "arm" | "unitree-g1";
  running: boolean;
  robotPose: { x: number; z: number; yaw: number };
  objects: Item[];
  selected: number | null;
  onSelect: (id: number | null) => void;
  onMove: (id: number, x: number, z: number) => void;
  onTransform: (id: number, patch: { rotationY?: number; size?: number }) => void;
  transformMode: "move" | "rotate" | "scale";
  angles: number[];
  showGrid: boolean;
  showRobot: boolean;
};

const importModule = (url: string) =>
  (new Function("u", "return import(u)") as (u: string) => Promise<any>)(url);

const MODEL_REVISION = "0602b0c1e6a67d8f6ab96f81d1378639018d98af";
const MODEL_ROOT = `https://cdn.jsdelivr.net/gh/AlexanderKoch-Koch/low_cost_robot@${MODEL_REVISION}/simulation/low_cost_robot/assets`;

const CAD_PARTS = {
  base: "base_link.stl",
  shoulderBase: "first-bracket-motor_1.stl",
  upperArm: "shoulder-to-elbow-motor_v1_1.stl",
  forearm: "elbow-to-wrist-motor-reference_v1_1.stl",
  gripperStaticPt1: "gripper-static-motor-pt1.stl",
  gripperStaticPt2: "gripper-static-motor-pt2.stl",
  gripperMoving: "gripper-moving-part-dumb_v2_1.stl",
} as const;

/** Parse binary or ASCII STL locally to avoid the browser addon's bare "three" import. */
function parseSTL(THREE: any, buffer: ArrayBuffer) {
  const view = new DataView(buffer);
  const faceCount = buffer.byteLength >= 84 ? view.getUint32(80, true) : 0;
  const binary = faceCount > 0 && 84 + faceCount * 50 === buffer.byteLength;
  const vertices: number[] = [];
  if (binary) {
    for (let face = 0; face < faceCount; face += 1) {
      const offset = 84 + face * 50 + 12;
      for (let vertex = 0; vertex < 3; vertex += 1) {
        const point = offset + vertex * 12;
        vertices.push(view.getFloat32(point, true), view.getFloat32(point + 4, true), view.getFloat32(point + 8, true));
      }
    }
  } else {
    const text = new TextDecoder().decode(buffer);
    const pattern = /vertex\s+([-+\d.eE]+)\s+([-+\d.eE]+)\s+([-+\d.eE]+)/g;
    for (const match of text.matchAll(pattern)) vertices.push(Number(match[1]), Number(match[2]), Number(match[3]));
  }
  if (vertices.length < 9 || vertices.length % 9 !== 0) {
    throw new Error(`Invalid STL: parsed ${vertices.length / 3} vertices`);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

async function loadCadPart(THREE: any, filename: string) {
  const urls = [
    `${MODEL_ROOT}/${filename}`,
    `https://raw.githubusercontent.com/AlexanderKoch-Koch/low_cost_robot/${MODEL_REVISION}/simulation/low_cost_robot/assets/${filename}`,
  ];
  let lastError = "No asset URL attempted";
  for (const url of urls) {
    try {
      const response = await fetch(url, { mode: "cors", cache: "force-cache" });
      if (!response.ok) {
        lastError = `${url}: HTTP ${response.status}`;
        continue;
      }
      return parseSTL(THREE, await response.arrayBuffer());
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
    }
  }
  throw new Error(`${filename}: all CAD asset sources failed. ${lastError}`);
}


const UNITREE_G1_REVISION = "de7f712acbe0b9dde77ca4e1c35183396c2a9b82";
const UNITREE_G1_ROOT = `https://cdn.jsdelivr.net/gh/unitreerobotics/unitree_ros@${UNITREE_G1_REVISION}/robots/g1_description`;

async function loadUnitreeG1(THREE: any) {
  const urdfUrls = [
    `${UNITREE_G1_ROOT}/g1_29dof_mode_11.urdf`,
    `https://raw.githubusercontent.com/unitreerobotics/unitree_ros/${UNITREE_G1_REVISION}/robots/g1_description/g1_29dof_mode_11.urdf`,
  ];
  let xmlText = "";
  let lastError = "No URDF source attempted";
  for (const url of urdfUrls) {
    try {
      const response = await fetch(url, { mode: "cors", cache: "force-cache" });
      if (response.ok) {
        xmlText = await response.text();
        break;
      }
      lastError = `${url}: HTTP ${response.status}`;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
    }
  }
  if (!xmlText) throw new Error(`Unitree G1 URDF could not be loaded. ${lastError}`);

  const documentXml = new DOMParser().parseFromString(xmlText, "application/xml");
  if (documentXml.querySelector("parsererror")) throw new Error("Unitree G1 URDF XML is invalid");
  const links = Array.from(documentXml.querySelectorAll("robot > link")) as Element[];
  const joints = Array.from(documentXml.querySelectorAll("robot > joint")) as Element[];
  const visualRecords: Array<{ link: string; filename: string; xyz: number[]; rpy: number[]; material: string; scale: number[] }> = [];
  const meshFiles = new Set<string>();
  const readVector = (value: string | null, fallback = [0, 0, 0]) => {
    if (!value) return fallback;
    const values = value.trim().split(/\s+/).map(Number);
    return values.length === 3 && values.every(Number.isFinite) ? values : fallback;
  };

  for (const link of links) {
    const linkName = link.getAttribute("name") ?? "";
    for (const visual of Array.from(link.children).filter((node) => node.tagName === "visual")) {
      const mesh = visual.querySelector("geometry > mesh");
      if (!mesh) continue;
      const filename = mesh.getAttribute("filename");
      if (!filename) continue;
      const origin = visual.querySelector("origin");
      const material = visual.querySelector("material")?.getAttribute("name") ?? "white";
      const scale = readVector(mesh.getAttribute("scale"), [1, 1, 1]);
      const record = {
        link: linkName,
        filename: filename.split("/").pop() ?? filename,
        xyz: readVector(origin?.getAttribute("xyz") ?? null),
        rpy: readVector(origin?.getAttribute("rpy") ?? null),
        material,
        scale,
      };
      visualRecords.push(record);
      meshFiles.add(record.filename);
    }
  }
  if (!visualRecords.length) throw new Error("Unitree G1 URDF contains no visual STL meshes");

  const geometryEntries = await Promise.all(Array.from(meshFiles).map(async (filename) => {
    const urls = [
      `${UNITREE_G1_ROOT}/meshes/${filename}`,
      `https://raw.githubusercontent.com/unitreerobotics/unitree_ros/${UNITREE_G1_REVISION}/robots/g1_description/meshes/${filename}`,
    ];
    let last = "No mesh source attempted";
    for (const url of urls) {
      try {
        const response = await fetch(url, { mode: "cors", cache: "force-cache" });
        if (!response.ok) {
          last = `${url}: HTTP ${response.status}`;
          continue;
        }
        return [filename, parseSTL(THREE, await response.arrayBuffer())] as const;
      } catch (error) {
        last = error instanceof Error ? error.message : String(error);
      }
    }
    throw new Error(`Unitree G1 mesh ${filename} failed to load. ${last}`);
  }));
  const geometries = new Map<string, any>(geometryEntries);
  const materials = {
    dark: new THREE.MeshStandardMaterial({ color: "#333941", metalness: 0.34, roughness: 0.48 }),
    white: new THREE.MeshStandardMaterial({ color: "#c4cbd3", metalness: 0.28, roughness: 0.4 }),
  };
  const linkGroups = new Map<string, any>();
  for (const link of links) {
    const name = link.getAttribute("name") ?? "";
    const group = new THREE.Group();
    group.name = name;
    linkGroups.set(name, group);
  }

  for (const visual of visualRecords) {
    const parent = linkGroups.get(visual.link);
    const geometry = geometries.get(visual.filename);
    if (!parent || !geometry) continue;
    const mesh = new THREE.Mesh(geometry, visual.material === "dark" ? materials.dark : materials.white);
    mesh.position.set(visual.xyz[0], visual.xyz[1], visual.xyz[2]);
    mesh.rotation.set(visual.rpy[0], visual.rpy[1], visual.rpy[2], "XYZ");
    mesh.scale.set(visual.scale[0], visual.scale[1], visual.scale[2]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
  }

  const jointPivots = new Map<string, any>();
  const childLinks = new Set<string>();
  for (const joint of joints) {
    const parentName = joint.querySelector("parent")?.getAttribute("link") ?? "";
    const childName = joint.querySelector("child")?.getAttribute("link") ?? "";
    const parent = linkGroups.get(parentName);
    const child = linkGroups.get(childName);
    if (!parent || !child || !parentName || !childName) continue;
    const origin = joint.querySelector("origin");
    const originFrame = new THREE.Group();
    const xyz = readVector(origin?.getAttribute("xyz") ?? null);
    const rpy = readVector(origin?.getAttribute("rpy") ?? null);
    originFrame.position.set(xyz[0], xyz[1], xyz[2]);
    originFrame.rotation.set(rpy[0], rpy[1], rpy[2], "XYZ");
    parent.add(originFrame);

    const kind = joint.getAttribute("type") ?? "fixed";
    if (kind === "revolute" || kind === "continuous") {
      const pivot = new THREE.Group();
      const axis = readVector(joint.querySelector("axis")?.getAttribute("xyz") ?? null, [0, 0, 1]);
      pivot.userData.axis = new THREE.Vector3(axis[0], axis[1], axis[2]).normalize();
      pivot.name = joint.getAttribute("name") ?? "joint";
      originFrame.add(pivot);
      pivot.add(child);
      jointPivots.set(pivot.name, pivot);
    } else {
      originFrame.add(child);
    }
    childLinks.add(childName);
  }

  const model = new THREE.Group();
  model.name = "Unitree G1 · official URDF visual CAD";
  for (const [name, group] of linkGroups) {
    if (!childLinks.has(name)) model.add(group);
  }
  return {
    group: model,
    joints: jointPivots,
    geometries: Array.from(geometries.values()),
    materials: Object.values(materials),
    meshCount: geometries.size,
    visualCount: visualRecords.length,
  };
}

export default function ThreeViewport({
  robotType,
  running,
  robotPose,
  objects,
  selected,
  onSelect,
  onMove,
  onTransform,
  transformMode,
  angles,
  showGrid,
  showRobot,
}: Props) {
  const host = useRef<HTMLDivElement>(null);
  const latest = useRef({ robotType, running, robotPose, objects, selected, onSelect, onMove, onTransform, transformMode, angles, showGrid, showRobot });
  latest.current = { robotType, running, robotPose, objects, selected, onSelect, onMove, onTransform, transformMode, angles, showGrid, showRobot };

  useEffect(() => {
    let alive = true;
    let frame = 0;
    let renderer: any;
    let scene: any;
    let camera: any;
    let resize: ResizeObserver | undefined;
    let cleanupEvents: (() => void) | undefined;
    const objectMeshes = new Map<number, any>();
    const ownedGeometries: any[] = [];
    const ownedMaterials: any[] = [];
    let lidarPoints: any;
    let mapMesh: any;
    let scanListener: ((event: Event) => void) | undefined;
    let mapListener: ((event: Event) => void) | undefined;
    let tfListener: ((event: Event) => void) | undefined;
    let frameTransforms: Array<{ parent: string; child: string; forward: any; inverse: any }> = [];

    const start = async () => {
      try {
        const THREE = await importModule(
          "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js",
        );
        if (!alive || !host.current) return;

        scene = new THREE.Scene();
        scene.background = new THREE.Color("#0b1220");
        camera = new THREE.PerspectiveCamera(48, 1, 0.001, 40);
        camera.position.set(0.85, 0.68, 0.92);

        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.domElement.style.width = "100%";
        renderer.domElement.style.height = "100%";
        renderer.domElement.style.display = "block";
        host.current.replaceChildren(renderer.domElement);

        scene.add(new THREE.HemisphereLight(0xdbeafe, 0x263449, 2.1));
        const key = new THREE.DirectionalLight(0xffffff, 3);
        key.position.set(1.3, 2.2, 1.1);
        key.castShadow = true;
        key.shadow.mapSize.set(1024, 1024);
        scene.add(key);

        const floor = new THREE.Mesh(
          new THREE.PlaneGeometry(3.5, 3.5),
          new THREE.MeshStandardMaterial({ color: "#111c2c", roughness: 0.92 }),
        );
        floor.rotation.x = -Math.PI / 2;
        floor.receiveShadow = true;
        scene.add(floor);
        const grid = new THREE.GridHelper(3.5, 70, 0x64748b, 0x334155);
        grid.position.y = 0.0005;
        scene.add(grid);
        const axes = new THREE.AxesHelper(0.28);
        axes.position.set(0.002, 0.002, 0.002);
        scene.add(axes);

        const robot = new THREE.Group();
        scene.add(robot);
        let robotJoints: any[] = [];
        let humanoidGaitJoints = new Map<string, any>();
        const gaitJointNames = [
          "left_hip_pitch_joint", "left_hip_roll_joint", "left_knee_joint", "left_ankle_pitch_joint",
          "right_hip_pitch_joint", "right_hip_roll_joint", "right_knee_joint", "right_ankle_pitch_joint",
          "left_shoulder_pitch_joint", "right_shoulder_pitch_joint", "left_elbow_joint", "right_elbow_joint",
          "waist_yaw_joint",
        ];

        if (latest.current.robotType === "unitree-g1") {
          const model = await loadUnitreeG1(THREE);
          if (!alive) {
            model.geometries.forEach((geometry: any) => geometry.dispose());
            model.materials.forEach((material: any) => material.dispose());
            return;
          }
          robot.name = "Unitree G1 Humanoid";
          robot.add(model.group);
          // Unitree URDF is Z-up; Three.js workspace is Y-up. The pelvis is placed at standing height.
          robot.rotation.x = -Math.PI / 2;
          robot.position.set(latest.current.robotPose.x, 0.82, latest.current.robotPose.z);
          ownedGeometries.push(...model.geometries);
          ownedMaterials.push(...model.materials);
          const controlledNames = [
            "left_shoulder_pitch_joint",
            "right_shoulder_pitch_joint",
            "left_elbow_joint",
            "right_elbow_joint",
            "waist_yaw_joint",
          ];
          robotJoints = controlledNames
            .map((name) => model.joints.get(name))
            .filter(Boolean);
          humanoidGaitJoints = new Map(gaitJointNames.map((name) => [name, model.joints.get(name)]).filter((entry) => Boolean(entry[1])) as [string, any][]);
          scene.userData.robotModelStatus = `Unitree G1 29-DoF URDF · ${model.meshCount} meshes · ${model.visualCount} visuals`;
          camera.position.set(1.12, 1.12, 1.38);
        } else {
          const entries = Object.entries(CAD_PARTS);
          const cadGeometries = await Promise.all(
            entries.map(async ([key, filename]) => {
              const geometry = await loadCadPart(THREE, filename);
              return [key, geometry] as const;
            }),
          );
          if (!alive) {
            cadGeometries.forEach(([, geometry]) => geometry.dispose());
            return;
          }
          const cad = Object.fromEntries(cadGeometries) as Record<string, any>;
          ownedGeometries.push(...cadGeometries.map(([, geometry]) => geometry));
          robot.name = "Alexander Koch low_cost_robot arm (original STL CAD)";
          robot.rotation.x = -Math.PI / 2;
          robot.position.set(-0.23, 0, 0);

          const cadMaterial = new THREE.MeshStandardMaterial({
            color: "#aeb8c6",
            metalness: 0.58,
            roughness: 0.36,
          });
          ownedMaterials.push(cadMaterial);

          const addPart = (parent: any, geometry: any, xyz: [number, number, number]) => {
            const mesh = new THREE.Mesh(geometry, cadMaterial);
            mesh.position.set(...xyz);
            mesh.scale.setScalar(0.001);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            parent.add(mesh);
            return mesh;
          };
          const joint = (
            parent: any,
            name: string,
            xyz: [number, number, number],
            axis: [number, number, number],
          ) => {
            const pivot = new THREE.Group();
            pivot.name = name;
            pivot.position.set(...xyz);
            pivot.userData.axis = new THREE.Vector3(...axis).normalize();
            parent.add(pivot);
            return pivot;
          };

          addPart(robot, cad.base, [0, 0, 0]);
          const j1 = joint(robot, "Revolute 2 · base", [0.00025, 0.06875, 0.0409], [0, 0, 1]);
          addPart(j1, cad.shoulderBase, [-0.00025, -0.06875, -0.0409]);
          const j2 = joint(j1, "Revolute 3 · shoulder", [0.0192, 0.0002, 0.01425], [1, 0, 0]);
          addPart(j2, cad.upperArm, [-0.01945, -0.06895, -0.05515]);
          const j3 = joint(j2, "Revolute 5 · elbow", [-0.03375, 0.0148, 0.1083], [1, 0, 0]);
          addPart(j3, cad.forearm, [0.0143, -0.08375, -0.16345]);
          const j4 = joint(j3, "Revolute 6 · wrist", [0.013407, 0.044938, -0.000013], [0, -1, 0]);
          addPart(j4, cad.gripperStaticPt1, [0.000893, -0.128688, -0.163437]);
          addPart(j4, cad.gripperStaticPt2, [0.000893, -0.128688, -0.163437]);
          const j5 = joint(j4, "Revolute 7 · gripper", [-0.00755, 0.01299, 0.01425], [0, 0, -1]);
          addPart(j5, cad.gripperMoving, [0.008443, -0.141678, -0.177687]);
          robotJoints = [j1, j2, j3, j4, j5];
        }

        // Render real ROS LaserScan and OccupancyGrid messages in the browser.
        const lidarMaterial = new THREE.PointsMaterial({ color: "#22d3ee", size: 0.018, sizeAttenuation: true });
        ownedMaterials.push(lidarMaterial);
        lidarPoints = new THREE.Points(new THREE.BufferGeometry(), lidarMaterial);
        lidarPoints.name = "ROS LaserScan /scan";
        scene.add(lidarPoints);

        const findTransform = (target: string, source: string) => {
          if (target === source) return new THREE.Matrix4();
          const graph = new Map<string, Array<{ frame: string; matrix: any }>>();
          for (const edge of frameTransforms) {
            if (!graph.has(edge.child)) graph.set(edge.child, []);
            if (!graph.has(edge.parent)) graph.set(edge.parent, []);
            graph.get(edge.child)!.push({ frame: edge.parent, matrix: edge.forward });
            graph.get(edge.parent)!.push({ frame: edge.child, matrix: edge.inverse });
          }
          const queue = [{ frame: source, matrix: new THREE.Matrix4() }];
          const visited = new Set([source]);
          while (queue.length) {
            const current = queue.shift()!;
            if (current.frame === target) return current.matrix;
            for (const next of graph.get(current.frame) ?? []) {
              if (visited.has(next.frame)) continue;
              visited.add(next.frame);
              queue.push({ frame: next.frame, matrix: new THREE.Matrix4().multiplyMatrices(next.matrix, current.matrix) });
            }
          }
          return null;
        };
        const handleTf = (event: Event) => {
          const transforms = (event as CustomEvent).detail;
          if (!Array.isArray(transforms)) return;
          for (const item of transforms) {
            const parent = String(item.header?.frame_id ?? "").replace(/^\/+/, "");
            const child = String(item.child_frame_id ?? "").replace(/^\/+/, "");
            const t = item.transform?.translation;
            const q = item.transform?.rotation;
            if (!parent || !child || !t || !q) continue;
            const position = new THREE.Vector3(Number(t.x) || 0, Number(t.y) || 0, Number(t.z) || 0);
            const rotation = new THREE.Quaternion(Number(q.x) || 0, Number(q.y) || 0, Number(q.z) || 0, Number(q.w) || 1).normalize();
            const forward = new THREE.Matrix4().compose(position, rotation, new THREE.Vector3(1, 1, 1));
            frameTransforms = frameTransforms.filter((edge) => edge.parent !== parent || edge.child !== child);
            frameTransforms.push({ parent, child, forward, inverse: forward.clone().invert() });
          }
          const base = findTransform("map", "base_link") ?? findTransform("map", "base_footprint");
          if (base) {
            const position = new THREE.Vector3();
            const rotation = new THREE.Quaternion();
            base.decompose(position, rotation, new THREE.Vector3());
            robot.position.set(position.x, 0, position.y);
            const yaw = new THREE.Euler().setFromQuaternion(rotation, "ZYX").z;
            robot.rotation.set(-Math.PI / 2, -yaw, 0);
          }
        };

        const handleLaserScan = (event: Event) => {
          const message = (event as CustomEvent).detail;
          if (!message || !Array.isArray(message.ranges)) return;
          const sensorFrame = String(message.header?.frame_id ?? "").replace(/^\/+/, "");
          const direct = findTransform("map", sensorFrame);
          const positions: number[] = [];
          for (let index = 0; index < message.ranges.length; index += 1) {
            const range = message.ranges[index];
            if (!Number.isFinite(range) || range < message.range_min || range > message.range_max) continue;
            const angle = message.angle_min + index * message.angle_increment;
            const point = new THREE.Vector3(range * Math.cos(angle), range * Math.sin(angle), 0);
            if (direct) point.applyMatrix4(direct);
            positions.push(point.x, 0.025 + point.z, point.y);
          }
          const geometry = new THREE.BufferGeometry();
          geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
          geometry.computeBoundingSphere();
          const previous = lidarPoints.geometry;
          lidarPoints.geometry = geometry;
          previous?.dispose?.();
        };

        const handleOccupancyGrid = (event: Event) => {
          const message = (event as CustomEvent).detail;
          if (!message?.info || !Array.isArray(message.data)) return;
          const { width, height, resolution, origin } = message.info;
          if (!width || !height || width * height !== message.data.length || width * height > 4000000) return;
          const pixels = new Uint8Array(width * height * 4);
          for (let row = 0; row < height; row += 1) {
            for (let col = 0; col < width; col += 1) {
              const value = message.data[col + row * width];
              const pixel = (col + (height - row - 1) * width) * 4;
              const gray = value < 0 ? 95 : 255 - Math.round(Math.max(0, Math.min(100, value)) * 2.35);
              pixels[pixel] = gray;
              pixels[pixel + 1] = gray;
              pixels[pixel + 2] = gray;
              pixels[pixel + 3] = value < 0 ? 95 : 225;
            }
          }
          const texture = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat);
          texture.magFilter = THREE.NearestFilter;
          texture.minFilter = THREE.NearestFilter;
          texture.needsUpdate = true;
          const geometry = new THREE.PlaneGeometry(width * resolution, height * resolution);
          const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide, depthWrite: false });
          const nextMap = new THREE.Mesh(geometry, material);
          nextMap.name = "ROS OccupancyGrid /map";
          const q = origin?.orientation ?? { z: 0, w: 1 };
          nextMap.rotation.set(-Math.PI / 2, -2 * Math.atan2(q.z ?? 0, q.w ?? 1), 0);
          nextMap.position.set(
            (origin?.position?.x ?? 0) + width * resolution / 2,
            0.012,
            (origin?.position?.y ?? 0) + height * resolution / 2,
          );
          if (mapMesh) {
            scene.remove(mapMesh);
            mapMesh.geometry.dispose();
            mapMesh.material.map?.dispose?.();
            mapMesh.material.dispose();
          }
          mapMesh = nextMap;
          scene.add(mapMesh);
        };
        scanListener = handleLaserScan;
        mapListener = handleOccupancyGrid;
        tfListener = handleTf;
        window.addEventListener("physical-ai-laser-scan", scanListener);
        window.addEventListener("physical-ai-occupancy-grid", mapListener);
        window.addEventListener("physical-ai-tf", tfListener);

        const orbit = {
          down: false,
          x: 0,
          y: 0,
          mode: "orbit" as "orbit" | "move",
          draggingId: null as number | null,
          dragStartX: 0,
          dragStartY: 0,
          startRotation: 0,
          startScale: 1,
          target: new THREE.Vector3(0, 0.12, 0),
          theta: Math.atan2(camera.position.x, camera.position.z),
          phi: Math.acos(camera.position.y / camera.position.length()),
          radius: camera.position.length(),
        };
        if (latest.current.robotType === "unitree-g1") {
          orbit.target.set(0, 0.72, 0);
          const offset = camera.position.clone().sub(orbit.target);
          orbit.radius = offset.length();
          orbit.theta = Math.atan2(offset.x, offset.z);
          orbit.phi = Math.acos(offset.y / orbit.radius);
        }
        const raycaster = new THREE.Raycaster();
        const pointer = new THREE.Vector2();
        const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
        const hit = new THREE.Vector3();
        const el = renderer.domElement;
        const updateCamera = () => {
          const s = Math.sin(orbit.phi);
          camera.position.set(
            orbit.target.x + orbit.radius * s * Math.sin(orbit.theta),
            orbit.target.y + orbit.radius * Math.cos(orbit.phi),
            orbit.target.z + orbit.radius * s * Math.cos(orbit.theta),
          );
          camera.lookAt(orbit.target);
        };
        const setRayFromPointer = (e: PointerEvent) => {
          const bounds = el.getBoundingClientRect();
          pointer.x = ((e.clientX - bounds.left) / bounds.width) * 2 - 1;
          pointer.y = -((e.clientY - bounds.top) / bounds.height) * 2 + 1;
          raycaster.setFromCamera(pointer, camera);
        };
        const down = (e: PointerEvent) => {
          orbit.down = true;
          orbit.x = e.clientX;
          orbit.y = e.clientY;
          el.setPointerCapture(e.pointerId);
          setRayFromPointer(e);
          const intersections = raycaster.intersectObjects(Array.from(objectMeshes.values()), false);
          if (intersections.length) {
            const objectId = intersections[0].object.userData.objectId as number;
            latest.current.onSelect(objectId);
            orbit.draggingId = objectId;
            orbit.dragStartX = e.clientX;
            orbit.dragStartY = e.clientY;
            const selectedObject = latest.current.objects.find((item) => item.id === objectId);
            orbit.startRotation = selectedObject?.rotationY ?? 0;
            orbit.startScale = selectedObject?.size ?? 1;
            orbit.mode = "move";
            el.style.cursor = "grabbing";
          } else {
            orbit.mode = "orbit";
            orbit.draggingId = null;
            el.style.cursor = "grabbing";
          }
        };
        const move = (e: PointerEvent) => {
          if (!orbit.down) return;
          const dx = e.clientX - orbit.x;
          const dy = e.clientY - orbit.y;
          if (orbit.mode === "orbit") {
            orbit.theta -= dx * 0.006;
            orbit.phi = Math.max(0.12, Math.min(1.48, orbit.phi + dy * 0.006));
            updateCamera();
          } else if (orbit.draggingId !== null) {
            const mode = latest.current.transformMode;
            if (mode === "move") {
              setRayFromPointer(e);
              if (raycaster.ray.intersectPlane(ground, hit)) latest.current.onMove(orbit.draggingId, hit.x, hit.z);
            } else if (mode === "rotate") {
              latest.current.onTransform(orbit.draggingId, { rotationY: orbit.startRotation + (e.clientX - orbit.dragStartX) * 0.012 });
            } else {
              const scale = Math.max(0.02, Math.min(0.3, orbit.startScale + (orbit.dragStartY - e.clientY) * 0.001));
              latest.current.onTransform(orbit.draggingId, { size: scale });
            }
          }
          orbit.x = e.clientX;
          orbit.y = e.clientY;
        };
        const up = (e: PointerEvent) => {
          orbit.down = false;
          orbit.draggingId = null;
          el.style.cursor = "grab";
          if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
        };
        const resetCamera = () => {
          if (latest.current.robotType === "unitree-g1") {
            orbit.target.set(0, 0.72, 0);
            const offset = new THREE.Vector3(1.12, 0.40, 1.38);
            orbit.radius = offset.length();
            orbit.theta = Math.atan2(offset.x, offset.z);
            orbit.phi = Math.acos(offset.y / orbit.radius);
          } else {
            orbit.theta = Math.atan2(0.85, 0.92);
            orbit.phi = Math.acos(0.68 / Math.sqrt(0.85 * 0.85 + 0.68 * 0.68 + 0.92 * 0.92));
            orbit.radius = Math.sqrt(0.85 * 0.85 + 0.68 * 0.68 + 0.92 * 0.92);
            orbit.target.set(0, 0.12, 0);
          }
          updateCamera();
        };
        window.addEventListener("physical-ai-reset-camera", resetCamera);
        const wheel = (e: WheelEvent) => {
          orbit.radius = Math.max(0.35, Math.min(5, orbit.radius + e.deltaY * 0.0015));
          updateCamera();
        };
        el.addEventListener("pointerdown", down);
        el.addEventListener("pointermove", move);
        el.addEventListener("pointerup", up);
        el.addEventListener("pointercancel", up);
        el.addEventListener("wheel", wheel, { passive: true });
        cleanupEvents = () => {
          el.removeEventListener("pointerdown", down);
          el.removeEventListener("pointermove", move);
          el.removeEventListener("pointerup", up);
          el.removeEventListener("pointercancel", up);
          el.removeEventListener("wheel", wheel);
          window.removeEventListener("physical-ai-reset-camera", resetCamera);
        };

        const syncObjects = () => {
          const current = latest.current;
          for (const [id, mesh] of objectMeshes) {
            if (!current.objects.some((o) => o.id === id)) {
              scene.remove(mesh);
              mesh.geometry.dispose();
              mesh.material.dispose();
              objectMeshes.delete(id);
            }
          }
          for (const o of current.objects) {
            let mesh = objectMeshes.get(o.id);
            if (!mesh) {
              const material = new THREE.MeshStandardMaterial({
                color: o.color,
                roughness: 0.48,
                metalness: 0.08,
              });
              const geometry =
                o.kind === "cube"
                  ? new THREE.BoxGeometry(1, 1, 1)
                  : o.kind === "sphere"
                    ? new THREE.SphereGeometry(0.5, 32, 20)
                    : new THREE.CylinderGeometry(0.45, 0.45, 1, 32);
              mesh = new THREE.Mesh(geometry, material);
              mesh.castShadow = true;
              mesh.receiveShadow = true;
              mesh.userData.objectId = o.id;
              objectMeshes.set(o.id, mesh);
              scene.add(mesh);
            }
            mesh.position.set(o.x, o.y, o.z);
            mesh.rotation.y = o.rotationY ?? 0;
            mesh.scale.setScalar(o.size);
            mesh.material.color.set(o.color);
            mesh.material.emissive.set(current.selected === o.id ? "#3b2415" : "#000000");
            mesh.material.emissiveIntensity = current.selected === o.id ? 0.22 : 0;
          }

          grid.visible = current.showGrid;
          robot.visible = current.showRobot;
          if (current.robotType === "unitree-g1") {
            robot.position.set(current.robotPose.x, 0.82, current.robotPose.z);
            robot.rotation.set(-Math.PI / 2, current.robotPose.yaw, 0);
          }
          robotJoints.forEach((pivot, index) => {
            const degrees = current.angles[index] ?? 0;
            const radians = (degrees * Math.PI) / 180;
            pivot.quaternion.setFromAxisAngle(pivot.userData.axis, radians);
          });

          // Animate the official Unitree URDF leg/arm joints as an articulated gait preview.
          // This drives the actual knee, hip, ankle and shoulder pivots; it is not a physics-based balance controller.
          if (current.robotType === "arm" && current.running) {
            // Joint-space demonstration on the original Koch CAD pivots (not a second proxy arm).
            const phase = (performance.now() / 1000) * Math.PI * 2 * 0.32;
            const motion = [
              0.42 * Math.sin(phase),
              0.32 + 0.18 * Math.sin(phase - 0.7),
              -0.82 - 0.26 * Math.sin(phase - 0.7),
              0.24 + 0.18 * Math.sin(phase + 0.5),
              -0.72,
            ];
            robotJoints.forEach((pivot, index) => {
              if (motion[index] !== undefined) pivot.quaternion.setFromAxisAngle(pivot.userData.axis, motion[index]);
            });
          }

          if (current.robotType === "unitree-g1" && current.running) {
            const phase = (performance.now() / 1000) * Math.PI * 2 * 0.9;
            const left = Math.sin(phase);
            const right = Math.sin(phase + Math.PI);
            const gait: Record<string, number> = {
              left_hip_pitch_joint: 0.24 * left,
              right_hip_pitch_joint: 0.24 * right,
              left_hip_roll_joint: 0.035 * Math.cos(phase),
              right_hip_roll_joint: -0.035 * Math.cos(phase),
              left_knee_joint: 0.62 * Math.max(0, -left),
              right_knee_joint: 0.62 * Math.max(0, -right),
              left_ankle_pitch_joint: -0.18 * left,
              right_ankle_pitch_joint: -0.18 * right,
              left_shoulder_pitch_joint: -0.20 * right,
              right_shoulder_pitch_joint: -0.20 * left,
              left_elbow_joint: -0.28,
              right_elbow_joint: -0.28,
              waist_yaw_joint: 0.035 * Math.sin(phase * 0.5),
            };
            for (const [name, angle] of Object.entries(gait)) {
              const pivot = humanoidGaitJoints.get(name);
              if (pivot) pivot.quaternion.setFromAxisAngle(pivot.userData.axis, angle);
            }
          }
        };

        updateCamera();
        const render = () => {
          if (!alive) return;
          syncObjects();
          renderer.render(scene, camera);
          frame = requestAnimationFrame(render);
        };
        render();

        resize = new ResizeObserver(() => {
          if (!host.current) return;
          const width = host.current.clientWidth;
          const height = host.current.clientHeight;
          camera.aspect = Math.max(0.1, width / Math.max(1, height));
          camera.updateProjectionMatrix();
          renderer.setSize(width, height, false);
        });
        resize.observe(host.current);
      } catch (error) {
        if (alive && host.current) {
          const message = error instanceof Error ? error.message : String(error);
          host.current.innerHTML = "";
          const errorPanel = document.createElement("div");
          errorPanel.setAttribute("role", "alert");
          errorPanel.style.cssText = "padding:24px;color:#fecaca;font:12px/1.6 ui-monospace;white-space:pre-wrap";
          errorPanel.textContent = `Could not load the selected robot CAD model.\\n${message}\\nCheck access to cdn.jsdelivr.net and reload.`;
          host.current.appendChild(errorPanel);
        }
        console.error("Physical AI CAD viewport initialization failed", error);
      }
    };

    void start();
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      resize?.disconnect();
      cleanupEvents?.();
      if (scanListener) window.removeEventListener("physical-ai-laser-scan", scanListener);
      if (mapListener) window.removeEventListener("physical-ai-occupancy-grid", mapListener);
      if (tfListener) window.removeEventListener("physical-ai-tf", tfListener);
      lidarPoints?.geometry?.dispose?.();
      if (mapMesh) {
        mapMesh.geometry.dispose();
        mapMesh.material.map?.dispose?.();
        mapMesh.material.dispose();
      }
      renderer?.dispose();
      scene?.traverse((object: any) => {
        if (object.geometry && !ownedGeometries.includes(object.geometry)) object.geometry.dispose?.();
        if (Array.isArray(object.material)) object.material.forEach((material: any) => material.dispose?.());
        else if (object.material && !ownedMaterials.includes(object.material)) object.material.dispose?.();
      });
      ownedGeometries.forEach((geometry) => geometry.dispose?.());
      ownedMaterials.forEach((material) => material.dispose?.());
    };
  }, []);

  return (
    <div
      ref={host}
      className="min-h-[500px] w-full flex-1 touch-none cursor-grab"
      aria-label="Three.js viewport displaying robot CAD, live ROS LaserScan points and ROS occupancy grid"
    />
  );
}
