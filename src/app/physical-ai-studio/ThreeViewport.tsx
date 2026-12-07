"use client";

// Three.js is dynamically loaded from a pinned browser ESM URL; its runtime namespace has no local TS declarations.
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useEffect, useRef } from "react";
import { createUnitreeG1PolicyRuntime } from "./UnitreeG1PolicyRuntime";

type Item = { id: number; kind: "cube" | "sphere" | "cylinder"; x: number; y: number; z: number; size: number; color: string; rotationY?: number };
type Props = {
  robotType: "arm" | "unitree-g1";
  running: boolean;
  driveKeys: { forward: boolean; back: boolean; left: boolean; right: boolean; turnLeft: boolean; turnRight: boolean };
  onRuntimeStatus?: (status: string) => void;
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

export default function ThreeViewport({
  robotType,
  running,
  driveKeys,
  onRuntimeStatus,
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
  const latest = useRef({ robotType, running, driveKeys, robotPose, objects, selected, onSelect, onMove, onTransform, transformMode, angles, showGrid, showRobot, onRuntimeStatus });
  latest.current = { robotType, running, driveKeys, robotPose, objects, selected, onSelect, onMove, onTransform, transformMode, angles, showGrid, showRobot, onRuntimeStatus };

  useEffect(() => {
    let alive = true;
    let frame = 0;
    let renderer: any;
    let scene: any;
    let camera: any;
    let orbit: any = null;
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
        let humanoidRuntime: any = null;
        let humanoidWorld: any = null;
        let humanoidParts: Array<[number, any]> = [];
        let humanoidStatusReported = false;

        const geometryFromModel = (meshId: number) => {
          const vertexStart = humanoidRuntime.model.mesh_vertadr[meshId];
          const faceStart = humanoidRuntime.model.mesh_faceadr[meshId];
          const faceCount = humanoidRuntime.model.mesh_facenum[meshId];
          const sourceVertices = humanoidRuntime.model.mesh_vert;
          const sourceFaces = humanoidRuntime.model.mesh_face;
          const vertices = new Float32Array(faceCount * 9);
          for (let face = 0; face < faceCount; face += 1) {
            for (let vertex = 0; vertex < 3; vertex += 1) {
              const sourceIndex = sourceFaces[(faceStart + face) * 3 + vertex];
              const point = (vertexStart + sourceIndex) * 3;
              vertices.set(
                [sourceVertices[point], sourceVertices[point + 1], sourceVertices[point + 2]],
                face * 9 + vertex * 3,
              );
            }
          }
          const geometry = new THREE.BufferGeometry();
          geometry.setAttribute("position", new THREE.BufferAttribute(vertices, 3));
          geometry.computeVertexNormals();
          geometry.computeBoundingSphere();
          return geometry;
        };

        const createHumanoidView = () => {
          const sim = humanoidRuntime;
          const model = sim.model;
          const world = new THREE.Group();
          // MuJoCo is Z-up; the Studio's Three.js scene is Y-up.
          world.rotation.x = -Math.PI / 2;
          const geometries = new Map<number, any>();
          const materials = new Map<string, any>();
          const parts: Array<[number, any]> = [];
          const meshType = 7;
          const visualGroup = 2;
          for (let geom = 0; geom < model.ngeom; geom += 1) {
            if (model.geom_type[geom] !== meshType || model.geom_group[geom] !== visualGroup) continue;
            const meshId = model.geom_dataid[geom];
            if (!geometries.has(meshId)) geometries.set(meshId, geometryFromModel(meshId));
            const materialId = model.geom_matid[geom];
            const rgbaSource = materialId >= 0 ? model.mat_rgba : model.geom_rgba;
            const rgbaOffset = (materialId >= 0 ? materialId : geom) * 4;
            const rgb = [rgbaSource[rgbaOffset], rgbaSource[rgbaOffset + 1], rgbaSource[rgbaOffset + 2]];
            const materialKey = rgb.map((value: number) => value.toFixed(3)).join(",");
            if (!materials.has(materialKey)) {
              const dark = rgb[0] < 0.4;
              materials.set(materialKey, new THREE.MeshStandardMaterial({
                color: new THREE.Color(rgb[0], rgb[1], rgb[2]),
                metalness: dark ? 0.15 : 0.4,
                roughness: dark ? 0.5 : 0.32,
              }));
            }
            const mesh = new THREE.Mesh(geometries.get(meshId), materials.get(materialKey));
            mesh.matrixAutoUpdate = false;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            world.add(mesh);
            parts.push([geom, mesh]);
          }
          if (!parts.length) throw new Error("MuJoCo G1 model has no visual mesh geoms.");
          ownedGeometries.push(...geometries.values());
          ownedMaterials.push(...materials.values());
          scene.add(world);
          humanoidWorld = world;
          humanoidParts = parts;
          return world;
        };

        if (latest.current.robotType === "unitree-g1") {
          robot.name = "Unitree G1 · MuJoCo + 29-DoF velocity policy";
          const sim = await createUnitreeG1PolicyRuntime();
          if (!alive) {
            sim.dispose();
            return;
          }
          humanoidRuntime = sim;
          createHumanoidView();
          const qpos = sim.data.qpos;
          camera.position.set(qpos[0] + 1.35, qpos[2] + 0.7, -qpos[1] + 1.55);
          if (orbit) {
            orbit.target.set(qpos[0], qpos[2] * 0.72, -qpos[1]);
            const offset = camera.position.clone().sub(orbit.target);
            orbit.radius = offset.length();
            orbit.theta = Math.atan2(offset.x, offset.z);
            orbit.phi = Math.acos(offset.y / orbit.radius);
          }
          scene.userData.robotModelStatus = "Unitree G1 · MuJoCo dynamics · 29-DoF RL policy";
          if (latest.current.onRuntimeStatus) latest.current.onRuntimeStatus("MuJoCo WASM ready · Unitree G1 policy loaded");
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

        function updateHumanoidMeshes() {
          if (!humanoidRuntime || !humanoidWorld) return;
          const data = humanoidRuntime.data;
          const positions = data.geom_xpos;
          const rotations = data.geom_xmat;
          for (const [geom, mesh] of humanoidParts) {
            const r = geom * 9;
            const p = geom * 3;
            mesh.matrix.set(
              rotations[r], rotations[r + 1], rotations[r + 2], positions[p],
              rotations[r + 3], rotations[r + 4], rotations[r + 5], positions[p + 1],
              rotations[r + 6], rotations[r + 7], rotations[r + 8], positions[p + 2],
              0, 0, 0, 1,
            );
            mesh.matrixWorldNeedsUpdate = true;
          }
          const rootX = data.qpos[0];
          const rootY = data.qpos[1];
          const rootZ = data.qpos[2];
          orbit.target.set(rootX, rootZ * 0.72, -rootY);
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

        orbit = {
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
          orbit.target.set(0, 0.80, 0);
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
          if (latest.current.robotType === "unitree-g1" && humanoidRuntime) {
            const qpos = humanoidRuntime.data.qpos;
            orbit.target.set(qpos[0], qpos[2] * 0.72, -qpos[1]);
            const offset = new THREE.Vector3(1.35, 0.70, 1.55);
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
          robot.visible = current.robotType === "arm" && current.showRobot;
          if (current.robotType === "unitree-g1") {
            if (humanoidWorld) humanoidWorld.visible = current.showRobot;
            if (humanoidRuntime) {
              const keys = current.driveKeys;
              const forward = Number(keys.forward) - Number(keys.back);
              const lateral = Number(keys.left) - Number(keys.right);
              const turn = Number(keys.turnLeft) - Number(keys.turnRight);
              const desired = { forward: 0, lateral: 0, yaw: 0 };
              const magnitude = Math.min(1, Math.hypot(forward, lateral));
              if (magnitude > 0) {
                const direction = Math.atan2(lateral, forward);
                desired.forward = magnitude * Math.cos(direction) * 0.75;
                desired.lateral = magnitude * Math.sin(direction) * 0.45;
              }
              desired.yaw = turn * 0.8;
              const active = current.running;
              humanoidRuntime.command.forward = active ? desired.forward : 0;
              humanoidRuntime.command.lateral = active ? desired.lateral : 0;
              humanoidRuntime.command.yaw = active ? desired.yaw : 0;
            }
          } else {
            robot.visible = current.showRobot;
            robotJoints.forEach((pivot, index) => {
              const degrees = current.angles[index] ?? 0;
              const radians = (degrees * Math.PI) / 180;
              pivot.quaternion.setFromAxisAngle(pivot.userData.axis, radians);
            });
            if (current.running) {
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
          }
        };

        updateCamera();
        let simAccumulator = 0;
        let lastSimFrame = performance.now();
        let lastStatusFrame = 0;
        const render = () => {
          if (!alive) return;
          if (humanoidRuntime) {
            const now = performance.now();
            const delta = Math.min(0.05, (now - lastSimFrame) / 1000);
            lastSimFrame = now;
            simAccumulator += delta;
            let steps = 0;
            while (simAccumulator >= humanoidRuntime.config.step_dt && steps < 5) {
              humanoidRuntime.step();
              simAccumulator -= humanoidRuntime.config.step_dt;
              steps += 1;
            }
            if (simAccumulator > humanoidRuntime.config.step_dt * 5) simAccumulator = 0;
            updateHumanoidMeshes();
            if (now - lastStatusFrame > 250 && latest.current.onRuntimeStatus) {
              const velocity = humanoidRuntime.velocity;
              latest.current.onRuntimeStatus(
                latest.current.running
                  ? `Unitree RL walking · ${velocity.forward.toFixed(2)} m/s · yaw ${velocity.yaw.toFixed(2)} rad/s`
                  : `Unitree RL standing · ${velocity.forward.toFixed(2)} m/s · policy stabilizing`,
              );
              lastStatusFrame = now;
            }
          }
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
          errorPanel.textContent = `Could not load the selected robot model / simulation.\\n${message}\\nFor Unitree G1, check access to cdn.jsdelivr.net and raw.githubusercontent.com.`;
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
