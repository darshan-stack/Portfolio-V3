"use client";

import { useEffect, useRef } from "react";

type Item = { id: number; kind: "cube" | "sphere" | "cylinder"; x: number; y: number; z: number; size: number; color: string };
type Props = { objects: Item[]; selected: number | null; onSelect: (id: number | null) => void; onMove: (id: number, x: number, z: number) => void; angles: number[]; showGrid: boolean; showRobot: boolean };

const importModule = (url: string) => (new Function("u", "return import(u)") as (u: string) => Promise<any>)(url);

export default function ThreeViewport({ objects, selected, onSelect, onMove, angles, showGrid, showRobot }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<any>(null);
  const latest = useRef({ objects, selected, onSelect, onMove, angles, showGrid, showRobot });
  latest.current = { objects, selected, onSelect, onMove, angles, showGrid, showRobot };

  useEffect(() => {
    let alive = true;
    let frame = 0;
    let renderer: any;
    let controls: any;
    let scene: any;
    let camera: any;
    let THREE: any;
    let robot: any;
    const meshes = new Map<number, any>();
    let resize: ResizeObserver | undefined;

    const start = async () => {
      try {
        THREE = await importModule("https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js");
        if (!alive || !host.current) return;
        scene = new THREE.Scene();
        scene.background = new THREE.Color("#0b1220");
        camera = new THREE.PerspectiveCamera(48, 1, 0.1, 150);
        camera.position.set(8, 7, 10);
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
        key.position.set(5, 10, 6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); scene.add(key);
        const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: "#111c2c", roughness: .92 }));
        floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.name = "workspace-floor"; scene.add(floor);
        const grid = new THREE.GridHelper(40, 40, 0x64748b, 0x334155); grid.position.y = .006; grid.name = "workspace-grid"; scene.add(grid);
        const axes = new THREE.AxesHelper(2.5); axes.position.set(.02,.02,.02); scene.add(axes);

        // A small articulated educational arm, represented by linked 3D meshes.
        robot = new THREE.Group(); robot.name = "robot-arm";
        const metal = new THREE.MeshStandardMaterial({ color: "#a8b5c7", metalness: .62, roughness: .32 });
        const accent = new THREE.MeshStandardMaterial({ color: "#f97316", metalness: .38, roughness: .36 });
        const base = new THREE.Mesh(new THREE.CylinderGeometry(.52,.62,.35,32), metal); base.position.y=.18; base.castShadow=true; robot.add(base);
        const shoulderPivot = new THREE.Group(); shoulderPivot.position.set(0,.42,0); robot.add(shoulderPivot);
        const shoulder = new THREE.Mesh(new THREE.CylinderGeometry(.16,.18,1.55,20), accent); shoulder.rotation.z=-Math.PI/2; shoulder.position.set(0,.68,0); shoulder.castShadow=true; shoulderPivot.add(shoulder);
        const elbowPivot = new THREE.Group(); elbowPivot.position.set(0,1.45,0); shoulderPivot.add(elbowPivot);
        const upper = new THREE.Mesh(new THREE.CylinderGeometry(.13,.15,1.25,20), metal); upper.rotation.z=-Math.PI/2; upper.position.x=.57; upper.castShadow=true; elbowPivot.add(upper);
        const wristPivot = new THREE.Group(); wristPivot.position.x=1.15; elbowPivot.add(wristPivot);
        const forearm = new THREE.Mesh(new THREE.CylinderGeometry(.11,.13,.8,20), accent); forearm.rotation.z=-Math.PI/2; forearm.position.x=.38; forearm.castShadow=true; wristPivot.add(forearm);
        const tool = new THREE.Mesh(new THREE.BoxGeometry(.32,.16,.3), metal); tool.position.x=.83; wristPivot.add(tool);
        const fingerMat = accent;
        for (const z of [-.13,.13]) { const finger = new THREE.Mesh(new THREE.BoxGeometry(.42,.055,.055),fingerMat); finger.position.set(1.04,-.1,z); wristPivot.add(finger); }
        robot.userData.pivots = { shoulderPivot, elbowPivot, wristPivot };
        robot.position.set(-2,0,1.5); scene.add(robot);

        const orbit = { down: false, x: 0, y: 0, mode: "orbit" as "orbit" | "move", target: new THREE.Vector3(0,0,0), theta: Math.atan2(camera.position.x,camera.position.z), phi: Math.acos(camera.position.y/camera.position.length()), radius: camera.position.length() };
        const raycaster = new THREE.Raycaster();
        const pointer = new THREE.Vector2();
        const ground = new THREE.Plane(new THREE.Vector3(0,1,0),0);
        const hit = new THREE.Vector3();
        const el = renderer.domElement;
        const updateCamera = () => { const s=Math.sin(orbit.phi); camera.position.set(orbit.target.x+orbit.radius*s*Math.sin(orbit.theta),orbit.target.y+orbit.radius*Math.cos(orbit.phi),orbit.target.z+orbit.radius*s*Math.cos(orbit.theta)); camera.lookAt(orbit.target); };
        const down = (e: PointerEvent) => {
          orbit.down=true; orbit.x=e.clientX; orbit.y=e.clientY; el.setPointerCapture(e.pointerId);
          if (e.shiftKey && latest.current.selected !== null) orbit.mode="move"; else orbit.mode="orbit";
          if (orbit.mode==="move") { pointer.x=(e.offsetX/el.clientWidth)*2-1; pointer.y=-(e.offsetY/el.clientHeight)*2+1; raycaster.setFromCamera(pointer,camera); raycaster.ray.intersectPlane(ground,hit); }
        };
        const move = (e: PointerEvent) => {
          if(!orbit.down)return;
          const dx=e.clientX-orbit.x,dy=e.clientY-orbit.y;
          if(orbit.mode==="orbit"){orbit.theta-=dx*.006;orbit.phi=Math.max(.12,Math.min(1.48,orbit.phi+dy*.006));updateCamera();}
          else if(latest.current.selected!==null){pointer.x=(e.offsetX/el.clientWidth)*2-1;pointer.y=-(e.offsetY/el.clientHeight)*2+1;raycaster.setFromCamera(pointer,camera);if(raycaster.ray.intersectPlane(ground,hit)){latest.current.onMove(latest.current.selected,hit.x,hit.z);}}
          orbit.x=e.clientX;orbit.y=e.clientY;
        };
        const up = () => {orbit.down=false;};
        const wheel = (e: WheelEvent) => {orbit.radius=Math.max(4,Math.min(35,orbit.radius+e.deltaY*.012));updateCamera();};
        const click = (e: PointerEvent) => { if(orbit.mode==="move")return; pointer.x=(e.offsetX/el.clientWidth)*2-1;pointer.y=-(e.offsetY/el.clientHeight)*2+1;raycaster.setFromCamera(pointer,camera);const targets=Array.from(meshes.values());const intersections=raycaster.intersectObjects(targets,false);latest.current.onSelect(intersections.length?intersections[0].object.userData.objectId:null); };
        el.addEventListener("pointerdown",down);el.addEventListener("pointermove",move);el.addEventListener("pointerup",up);el.addEventListener("pointercancel",up);el.addEventListener("pointerup",click);el.addEventListener("wheel",wheel,{passive:true});
        const syncObjects = () => {
          const current=latest.current;
          for(const [id,mesh] of meshes){if(!current.objects.some(o=>o.id===id)){scene.remove(mesh);mesh.geometry.dispose();meshes.delete(id);}}
          for(const o of current.objects){let mesh=meshes.get(o.id);if(!mesh){const material=new THREE.MeshStandardMaterial({color:o.color,roughness:.48,metalness:.08});const geometry=o.kind==="cube"?new THREE.BoxGeometry(1,1,1):o.kind==="sphere"?new THREE.SphereGeometry(.5,32,20):new THREE.CylinderGeometry(.45,.45,1,32);mesh=new THREE.Mesh(geometry,material);mesh.castShadow=true;mesh.receiveShadow=true;mesh.userData.objectId=o.id;meshes.set(o.id,mesh);scene.add(mesh);}mesh.position.set(o.x,o.y,o.z);mesh.scale.setScalar(o.size);mesh.material.color.set(o.color);mesh.material.emissive.set(current.selected===o.id?"#3b2415":"#000000");mesh.material.emissiveIntensity=current.selected===o.id?.22:0;}
          grid.visible=current.showGrid;robot.visible=current.showRobot;
          const p=robot.userData.pivots;const a=current.angles.map(v=>v*Math.PI/180);robot.rotation.y=a[0];p.shoulderPivot.rotation.z=-a[1];p.elbowPivot.rotation.z=-a[2];p.wristPivot.rotation.z=-a[3];
        };
        const render=()=>{if(!alive)return;syncObjects();renderer.render(scene,camera);frame=requestAnimationFrame(render);};render();
        resize=new ResizeObserver(()=>{if(!host.current)return;const w=host.current.clientWidth,h=host.current.clientHeight;camera.aspect=Math.max(.1,w/Math.max(1,h));camera.updateProjectionMatrix();renderer.setSize(w,h,false);});resize.observe(host.current);
        api.current={reset:()=>{orbit.theta=.68;orbit.phi=.95;orbit.radius=14;orbit.target.set(0,0,0);updateCamera();}};
        updateCamera();
        return () => {el.removeEventListener("pointerdown",down);el.removeEventListener("pointermove",move);el.removeEventListener("pointerup",up);el.removeEventListener("pointercancel",up);el.removeEventListener("pointerup",click);el.removeEventListener("wheel",wheel);};
      } catch (error) {
        if (alive && host.current) host.current.innerHTML = '<div style="padding:24px;color:#fca5a5;font:12px ui-monospace">Unable to load Three.js from CDN. Check the network connection or CDN policy.</div>';
        console.error("Three.js workspace initialization failed", error);
      }
    };
    let cleanup: (()=>void)|undefined;
    void start().then(fn=>{cleanup=fn;});
    return ()=>{alive=false;cancelAnimationFrame(frame);resize?.disconnect();cleanup?.();renderer?.dispose();scene?.traverse((o:any)=>{o.geometry?.dispose?.();if(Array.isArray(o.material))o.material.forEach((m:any)=>m.dispose?.());else o.material?.dispose?.();});};
  }, []);

  useEffect(()=>{api.current?.reset?.();},[]);
  return <div ref={host} className="min-h-[500px] w-full flex-1 touch-none cursor-crosshair" aria-label="Interactive Three.js WebGL robotics workspace" />;
}
