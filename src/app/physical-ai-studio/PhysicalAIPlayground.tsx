"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import ThreeViewport from "./ThreeViewport";
import WebcamHandController from "./WebcamHandController";
import MissionCopilot from "./MissionCopilot";
import {
  Box, Circle, Cylinder, Hand, Play, Pause, RotateCcw, Save,
  Trash2, Grid3X3, Camera, Bot, ArrowUp, ArrowDown, ArrowLeft, ArrowRight,
} from "lucide-react";

type Kind = "cube" | "sphere" | "cylinder";
type SceneObject = { id: number; name: string; kind: Kind; x: number; y: number; z: number; size: number; color: string; rotationY?: number };
const palette = ["#f97316", "#38bdf8", "#a78bfa", "#34d399", "#facc15"];
const initial: SceneObject[] = [
  { id: 1, name: "Orange Cube", kind: "cube", x: 0.19, y: 0.035, z: 0.16, size: 0.07, color: "#f97316" },
  { id: 2, name: "Blue Cube", kind: "cube", x: 0.28, y: 0.035, z: -0.14, size: 0.07, color: "#38bdf8" },
  { id: 3, name: "Cylinder", kind: "cylinder", x: 0.13, y: 0.035, z: -0.23, size: 0.065, color: "#a78bfa" },
];

export default function PhysicalAIPlayground() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const [objects, setObjects] = useState(initial);
  const [selected, setSelected] = useState<number | null>(1);
  const [angles, setAngles] = useState([0, 28, -48, 20, -60]);
  const [robotType, setRobotType] = useState<"arm" | "unitree-g1">("arm");
  const [robotPose, setRobotPose] = useState({ x: 0, z: 0, yaw: 0 });
  const [driveKeys, setDriveKeys] = useState({ forward: false, back: false, left: false, right: false, turnLeft: false, turnRight: false });
  const [heldHumanoidObject, setHeldHumanoidObject] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const [notice, setNotice] = useState("Local 3D demo · ROS disconnected");
  const [showGrid, setShowGrid] = useState(true);
  const [showRobot, setShowRobot] = useState(true);
  const [transformMode, setTransformMode] = useState<"move" | "rotate" | "scale">("move");
  const objectsRef = useRef(objects);
  objectsRef.current = objects;
  const pinchRef = useRef(false);
  const pickedIdRef = useRef<number | null>(null);

  const setDriveKey = useCallback((key: keyof typeof driveKeys, pressed: boolean) => {
    setDriveKeys((current) => {
      if (current[key] === pressed) return current;
      return { ...current, [key]: pressed };
    });
  }, []);

  const toggleHumanoidGrasp = useCallback(() => {
    if (!running) { setNotice("Press Play to enable pick-and-place"); return; }
    if (heldHumanoidObject !== null) {
      const id = heldHumanoidObject;
      const item = objectsRef.current.find((object) => object.id === id);
      setObjects((current) => current.map((object) => object.id === id
        ? { ...object, x: robotPose.x + 0.28, y: 0.035, z: robotPose.z - 0.08 }
        : object));
      setHeldHumanoidObject(null);
      setNotice(item ? `Placed ${item.name} · gripper released (S)` : "Object released");
      return;
    }
    const reachable = objectsRef.current
      .map((item) => ({ item, distance: Math.hypot(item.x - robotPose.x, item.z - robotPose.z) }))
      .sort((a, b) => a.distance - b.distance);
    const nearest = reachable[0];
    if (!nearest || nearest.distance > 0.78) {
      setNotice("No object in reach · move the G1 closer with the arrow keys");
      return;
    }
    setHeldHumanoidObject(nearest.item.id);
    setSelected(nearest.item.id);
    setObjects((current) => current.map((object) => object.id === nearest.item.id
      ? { ...object, x: robotPose.x + 0.28, y: 0.44, z: robotPose.z - 0.08 }
      : object));
    setNotice(`Picked ${nearest.item.name} · press S again to place`);
  }, [heldHumanoidObject, robotPose, running]);

  useEffect(() => {
    if (robotType !== "unitree-g1") return;
    const keyMap: Record<string, keyof typeof driveKeys> = {
      arrowup: "forward", w: "forward",
      arrowdown: "back", s: "back",
      arrowleft: "left", a: "left",
      arrowright: "right", d: "right",
      q: "turnLeft", e: "turnRight",
    };
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      const key = keyMap[event.key.toLowerCase()];
      if (key) {
        event.preventDefault();
        setDriveKey(key, true);
      } else if (event.key.toLowerCase() === "escape") {
        setDriveKeys({ forward: false, back: false, left: false, right: false, turnLeft: false, turnRight: false });
      }
    };
    const onKeyUp = (event: KeyboardEvent) => {
      const key = keyMap[event.key.toLowerCase()];
      if (key) {
        event.preventDefault();
        setDriveKey(key, false);
      }
    };
    const onBlur = () => setDriveKeys({ forward: false, back: false, left: false, right: false, turnLeft: false, turnRight: false });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      setDriveKeys({ forward: false, back: false, left: false, right: false, turnLeft: false, turnRight: false });
    };
  }, [robotType, setDriveKey]);

  useEffect(() => {
    if (heldHumanoidObject === null) return;
    setObjects((current) => current.map((object) => object.id === heldHumanoidObject
      ? { ...object, x: robotPose.x + 0.28, y: 0.44, z: robotPose.z - 0.08 }
      : object));
  }, [robotPose, heldHumanoidObject]);

  const handleHandUpdate = useCallback((hand: { x: number; y: number; pinch: boolean } | null) => {
    if (!hand) {
      if (pickedIdRef.current !== null) {
        const releasedId = pickedIdRef.current;
        setObjects((current) => current.map((item) => item.id === releasedId ? { ...item, y: 0.035 } : item));
        pickedIdRef.current = null;
        setNotice("Hand lost · object released safely");
      }
      pinchRef.current = false;
      return;
    }
    const targetX = (hand.x - 0.5) * 0.72;
    const targetZ = (hand.y - 0.5) * 0.72;
    setAngles([
      Math.round((hand.x - 0.5) * 110),
      Math.round(18 + (1 - hand.y) * 42),
      -48,
      20,
      hand.pinch ? -115 : -60,
    ]);
    if (hand.pinch && pickedIdRef.current === null) {
      const nearest = objectsRef.current
        .map((item) => ({ item, distance: Math.hypot(item.x - targetX, item.z - targetZ) }))
        .sort((a, b) => a.distance - b.distance)[0];
      if (nearest && nearest.distance < 0.24) {
        pickedIdRef.current = nearest.item.id;
        setSelected(nearest.item.id);
        setNotice("Picked " + nearest.item.name);
      } else {
        setNotice("Move closer to an object, then pinch to pick it up");
      }
    }
    if (hand.pinch && pickedIdRef.current !== null) {
      const pickedId = pickedIdRef.current;
      setObjects((current) => current.map((item) =>
        item.id === pickedId ? { ...item, x: targetX, z: targetZ, y: 0.12 } : item,
      ));
    }
    if (!hand.pinch && pinchRef.current && pickedIdRef.current !== null) {
      const releasedId = pickedIdRef.current;
      setObjects((current) => current.map((item) =>
        item.id === releasedId ? { ...item, x: targetX, z: targetZ, y: 0.035 } : item,
      ));
      pickedIdRef.current = null;
      setNotice("Placed object · gripper opened");
    }
    pinchRef.current = hand.pinch;
  }, []);
  const chosen = objects.find((o) => o.id === selected) ?? null;
  const loadDemoScene = () => { setObjects(initial); setSelected(1); setAngles([0, 28, -48, 20, -60]); setNotice("Sample pick-and-place scene loaded"); };

  const add=(kind:Kind)=>{const id=Math.max(0,...objects.map(o=>o.id))+1;const item={id,name:`${kind[0].toUpperCase()+kind.slice(1)} ${id}`,kind,x:0.16,y:kind==="sphere"?0.035:0.035,z:0.12,size:0.06,color:palette[(id-1)%palette.length]};setObjects(p=>[...p,item]);setSelected(id);setNotice(`${item.name} added to scene`);};
  const update=(patch:Partial<SceneObject>)=>{if(selected!==null)setObjects(p=>p.map(o=>o.id===selected?{...o,...patch}:o));};
  const remove=()=>{setObjects(p=>p.filter(o=>o.id!==selected));setSelected(null);setNotice("Selected object removed");};
  const exportScene=()=>{const data={schema:"physical-ai-scene/v2",createdAt:new Date().toISOString(),robot:{model:robotType==="unitree-g1"?"Unitree G1 29-DoF":"Alexander Koch low_cost_robot",sourceRevision:robotType==="unitree-g1"?"de7f712acbe0b9dde77ca4e1c35183396c2a9b82":"0602b0c1e6a67d8f6ab96f81d1378639018d98af",visible:showRobot,jointAngles:angles,pose:robotPose},objects};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="physical-ai-scene.json";a.click();URL.revokeObjectURL(url);setNotice("Scene exported as JSON");};
  return <main className={`studio-workspace ${isDark ? "studio-dark" : "studio-light"} mx-auto w-full max-w-[1800px] px-3 py-5 sm:px-6`}>
    <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div><div className="flex items-center gap-2 text-[10px] uppercase tracking-[.24em] text-orange-400"><span className="h-2 w-2 rounded-full bg-emerald-400"/>Physical AI / Simulation</div><h1 className="studio-title mt-1 text-3xl font-semibold tracking-tight">Workspace<span className="text-slate-500">.</span></h1></div>
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={()=>setRunning(v=>!v)} className="flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-400">{running?<Pause size={14}/>:<Play size={14}/>} {running?"Pause":"Play"}</button>
        <button onClick={exportScene} className="flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs hover:bg-slate-800"><Save size={14}/>Save scene</button>
        <button onClick={()=>{setObjects(initial);setSelected(1);setAngles([0,28,-48,20,-60]);setRunning(false);setRobotPose({x:0,z:0,yaw:0});setHeldHumanoidObject(null);setNotice("Scene reset");}} className="flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs hover:bg-slate-800"><RotateCcw size={14}/>Reset</button>
      </div>
    </header>
    <section className="grid min-h-[680px] gap-3 xl:grid-cols-[210px_minmax(0,1fr)_260px]">
      <aside className="studio-panel rounded-xl border border-slate-800 bg-slate-900/90 p-3">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold"><Box size={15} className="text-orange-400"/>Scene assets</div><div className="mb-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-2 text-[10px] leading-4 text-emerald-200">REAL CAD MODEL<br/>Koch low_cost_robot · MIT<br/><a className="underline underline-offset-2" href="https://github.com/AlexanderKoch-Koch/low_cost_robot" target="_blank" rel="noreferrer">Source repository ↗</a></div>
        <div className="mb-2 text-[9px] font-semibold tracking-widest text-slate-500">ADD OBJECT</div>
        {[["cube",Box],["sphere",Circle],["cylinder",Cylinder]].map(([kind,Icon])=>{const I=Icon as typeof Box;return <button key={kind as string} onClick={()=>add(kind as Kind)} className="mb-1 flex w-full items-center gap-2 rounded-lg border border-slate-800 px-3 py-2 text-left text-xs capitalize hover:border-orange-400/50 hover:bg-slate-800"><I size={14} className="text-slate-400"/>{kind as string}<span className="ml-auto text-slate-500">+</span></button>;})}
        <div className="mb-2 mt-5 text-[9px] font-semibold tracking-widest text-slate-500">ROBOT MODEL</div>
        <button onClick={()=>{if(heldHumanoidObject!==null)setObjects(items=>items.map(item=>item.id===heldHumanoidObject?{...item,y:0.035}:item));setRobotType("arm");setHeldHumanoidObject(null);setRobotPose({x:0,z:0,yaw:0});setRunning(false);setNotice("Koch low-cost robotic arm selected");}} className={`mb-1 flex w-full items-center gap-2 rounded-lg border p-3 text-left ${robotType==="arm"?"border-orange-400/60 bg-orange-500/10":"border-slate-800"}`}><Bot size={16} className="text-orange-400"/><span className="text-xs">Robotic arm · Koch</span>{robotType==="arm"&&<span className="ml-auto text-[9px] text-emerald-300">ACTIVE</span>}</button>
        <button onClick={()=>{if(heldHumanoidObject!==null)setObjects(items=>items.map(item=>item.id===heldHumanoidObject?{...item,y:0.035}:item));setRobotType("unitree-g1");setHeldHumanoidObject(null);setRobotPose({x:0,z:0,yaw:0});setAngles([0,0,0,0,0]);setRunning(true);setNotice("Loading official Unitree G1 29-DoF CAD model");}} className={`flex w-full items-center gap-2 rounded-lg border p-3 text-left ${robotType==="unitree-g1"?"border-orange-400/60 bg-orange-500/10":"border-slate-800"}`}><Bot size={16} className="text-cyan-300"/><span className="text-xs">Humanoid · Unitree G1</span>{robotType==="unitree-g1"&&<span className="ml-auto text-[9px] text-emerald-300">ACTIVE</span>}</button>
        <button onClick={()=>setShowRobot(v=>!v)} className="mt-2 flex w-full items-center justify-between rounded-lg border border-slate-800 px-3 py-2 text-[10px] text-slate-400"><span>Robot visibility</span><span className={`h-2 w-2 rounded-full ${showRobot?"bg-emerald-400":"bg-slate-600"}`}/></button>
        <div className="mb-2 mt-5 text-[9px] font-semibold tracking-widest text-slate-500">HIERARCHY · {objects.length+ (showRobot?1:0)}</div>
        {showRobot&&<button onClick={()=>setSelected(null)} className="mb-1 flex w-full items-center gap-2 rounded-md bg-slate-800/70 px-2 py-2 text-left text-[11px]"><Bot size={13} className="text-orange-400"/>{robotType==="unitree-g1"?"Unitree G1 · 29 DoF":"Koch arm · 5 joints"}</button>}
        {objects.map(o=><button key={o.id} onClick={()=>setSelected(o.id)} className={`mb-1 flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-[11px] ${selected===o.id?"bg-orange-500/15 text-orange-200":"text-slate-400 hover:bg-slate-800"}`}><span className="h-2 w-2 rounded-sm" style={{background:o.color}}/>{o.name}</button>)}
        <div className="mt-5 border-t border-slate-800 pt-3 text-[10px] leading-5 text-slate-500">Drag any object directly with the cursor to move it across the work surface. Drag empty space to orbit; use the mouse wheel to zoom. Select an object to edit its properties. The arm uses the source URDF joint chain and STL visual meshes.</div>
      </aside>
      <section className="studio-viewport flex min-h-[580px] flex-col overflow-hidden rounded-xl border border-slate-800 bg-[#080d16]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-3 py-2">
          <div className="flex items-center gap-2 text-xs"><Grid3X3 size={14} className="text-emerald-400"/>3D viewport<span className="rounded bg-slate-800 px-2 py-1 text-[9px] text-slate-400">URDF / STL CAD</span><span className="hidden rounded bg-emerald-500/10 px-2 py-1 text-[9px] text-emerald-300 sm:inline">Drag objects to move</span></div>
          <div className="flex items-center gap-1">
            {(["move","rotate","scale"] as const).map((mode) => <button key={mode} onClick={()=>setTransformMode(mode)} className={"rounded-md px-2 py-1 text-[10px] capitalize " + (transformMode===mode?"bg-orange-500 text-white":"text-slate-400 hover:bg-slate-800")} title={"Transform: "+mode}>{mode}</button>)}
            <button onClick={()=>setShowGrid(v=>!v)} title="Toggle grid" className={`rounded-md p-2 ${showGrid?"text-emerald-300":"text-slate-500"}`}><Grid3X3 size={15}/></button>
            <button onClick={()=>window.dispatchEvent(new Event("physical-ai-reset-camera"))} title="Reset camera" className="rounded-md p-2 text-slate-400 hover:bg-slate-800"><Camera size={15}/></button>
          </div>
        </div>
        <ThreeViewport key={robotType} robotType={robotType} robotPose={robotPose} running={running} driveKeys={driveKeys} onRuntimeStatus={setNotice} transformMode={transformMode} objects={objects} selected={selected} onTransform={(id,patch)=>setObjects(items=>items.map(item=>item.id===id?{...item,...patch}:item))} onSelect={setSelected} onMove={(id,x,z)=>setObjects(p=>p.map(o=>o.id===id?{...o,x,z}:o))} angles={angles} showGrid={showGrid} showRobot={showRobot} />
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 px-3 py-2 text-[10px] text-slate-500"><span aria-live="polite">{notice}</span><span>{objects.length} objects · {running?(robotType==="unitree-g1"?"Policy walking enabled":"Joint motion active"):(robotType==="unitree-g1"?"Policy standing":"Paused")} · {robotType==="unitree-g1"?"Unitree G1":"Koch CAD arm"}</span></div>
      </section>
      <aside className="studio-panel space-y-3 rounded-xl border border-slate-800 bg-slate-900/90 p-3">
        <div className="flex items-center gap-2 text-xs font-semibold"><Hand size={15} className="text-orange-400"/>Inspector</div>
        {chosen?<div className="studio-card rounded-lg border border-slate-800 bg-slate-950/60 p-3">
          <div className="mb-3 flex items-center justify-between"><span className="text-[10px] uppercase tracking-widest text-slate-500">Selected object</span><button onClick={remove} title="Delete object" className="text-slate-500 hover:text-red-400"><Trash2 size={14}/></button></div>
          <div className="mb-3 text-sm font-medium">{chosen.name}</div>
          <label className="mb-3 block text-[10px] text-slate-400">Name<input value={chosen.name} onChange={e=>update({name:e.target.value})} className="mt-1 w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-2 text-xs text-white"/></label>
          <label className="mb-4 block text-[10px] text-slate-400">Color<input type="color" value={chosen.color} onChange={e=>update({color:e.target.value})} className="mt-1 h-8 w-full cursor-pointer rounded border border-slate-700 bg-slate-900"/></label>
          {(["x","y","z","size"] as const).map((k) => <label key={k} className="mb-3 block text-[10px] text-slate-400"><span className="mb-1 flex justify-between uppercase"><span>{k === "size" ? "Scale" : `Position · ${k}`}</span><span className="font-mono text-slate-200">{chosen[k].toFixed(2)}</span></span><input type="range" min={k === "size" ? .02 : -.8} max={k === "size" ? .3 : .8} step=".005" value={chosen[k]} onChange={(e) => update({ [k]: Number(e.target.value) })} className="w-full accent-orange-400" /></label>)}
          <label className="mb-3 block text-[10px] text-slate-400">Rotation · Y ({Math.round((chosen.rotationY ?? 0) * 180 / Math.PI)}°)<input type="range" min="-3.14" max="3.14" step=".01" value={chosen.rotationY ?? 0} onChange={(e) => update({ rotationY: Number(e.target.value) })} className="mt-1 w-full accent-orange-400" /></label>
        </div>:<div className="studio-empty-state rounded-lg border border-dashed border-slate-700 p-4 text-xs leading-5 text-slate-500">Select an object from the hierarchy to edit its transform and properties. Scene dimensions are in metres.</div>}
        <div className="studio-card rounded-lg border border-slate-800 bg-slate-950/60 p-3">
          <div className="mb-3 flex items-center justify-between"><span className="text-[10px] uppercase tracking-widest text-slate-500">Robot joint controls</span><span className="text-[9px] text-emerald-300">SOURCE CAD</span></div>
          {(robotType==="unitree-g1"?["L shoulder","R shoulder","L elbow","R elbow","Waist yaw"]:["Base yaw","Shoulder","Elbow","Wrist","Gripper"]).map((label,i)=><label key={label} className="mb-3 block text-[10px] text-slate-400"><span className="mb-1 flex justify-between"><span>{label}</span><span className="font-mono text-slate-200">{angles[i]}°</span></span><input type="range" min={i===4?-140:-180} max={i===4?2:180} value={angles[i]} onChange={e=>setAngles(p=>p.map((a,j)=>j===i?Number(e.target.value):a))} className="w-full accent-orange-400"/></label>)}
          <button onClick={()=>setAngles([0,28,-48,20,-60])} className="w-full rounded-md border border-slate-700 py-2 text-[10px] hover:bg-slate-800">Home pose</button>
          <p className="mt-3 text-[9px] leading-4 text-slate-500">{robotType==="unitree-g1"?"The 29-DoF MuJoCo model and Unitree velocity-tracking RL policy drive the full body. Play enables velocity commands; release movement keys to stand.":"Sliders drive the five revolute joints of the original Koch STL/URDF CAD arm. Play runs a joint-space motion preview on this same model."}</p>
        </div>
        {robotType === "unitree-g1" && <div className="studio-card rounded-lg border border-cyan-500/20 bg-cyan-500/5 p-3">
          <div className="mb-2 flex items-center justify-between"><span className="text-[10px] uppercase tracking-widest text-cyan-200">Humanoid teleoperation</span><span className="text-[9px] text-emerald-300">KEYBOARD + TOUCH</span></div>
          <p className="mb-3 text-[10px] leading-4 text-slate-400">Unitree 29-DoF velocity policy + MuJoCo physics. Hold ↑/W to walk, ↓/S to reverse, ←/A and →/D to move sideways, Q/E to turn. Release keys to command a stable stand. Touch controls use press-and-hold.</p>
          <div className="mx-auto grid w-fit grid-cols-3 gap-1">
            <span/><button aria-label="Walk forward" onPointerDown={(e)=>{e.preventDefault();(e.currentTarget as HTMLButtonElement).setPointerCapture(e.pointerId);setDriveKey("forward",true);}} onPointerUp={()=>setDriveKey("forward",false)} onPointerLeave={()=>setDriveKey("forward",false)} onPointerCancel={()=>setDriveKey("forward",false)} className="rounded-md border border-slate-700 bg-slate-900 p-3 text-slate-200 active:bg-cyan-500/30"><ArrowUp size={16}/></button><span/>
            <button aria-label="Move left" onPointerDown={(e)=>{e.preventDefault();(e.currentTarget as HTMLButtonElement).setPointerCapture(e.pointerId);setDriveKey("left",true);}} onPointerUp={()=>setDriveKey("left",false)} onPointerLeave={()=>setDriveKey("left",false)} onPointerCancel={()=>setDriveKey("left",false)} className="rounded-md border border-slate-700 bg-slate-900 p-3 text-slate-200 active:bg-cyan-500/30"><ArrowLeft size={16}/></button>
            <button aria-label="Stop movement" onPointerDown={()=>setDriveKeys({forward:false,back:false,left:false,right:false,turnLeft:false,turnRight:false})} className="rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-[10px] text-slate-400">STOP</button>
            <button aria-label="Move right" onPointerDown={(e)=>{e.preventDefault();(e.currentTarget as HTMLButtonElement).setPointerCapture(e.pointerId);setDriveKey("right",true);}} onPointerUp={()=>setDriveKey("right",false)} onPointerLeave={()=>setDriveKey("right",false)} onPointerCancel={()=>setDriveKey("right",false)} className="rounded-md border border-slate-700 bg-slate-900 p-3 text-slate-200 active:bg-cyan-500/30"><ArrowRight size={16}/></button>
            <span/><button aria-label="Walk backward" onPointerDown={(e)=>{e.preventDefault();(e.currentTarget as HTMLButtonElement).setPointerCapture(e.pointerId);setDriveKey("back",true);}} onPointerUp={()=>setDriveKey("back",false)} onPointerLeave={()=>setDriveKey("back",false)} onPointerCancel={()=>setDriveKey("back",false)} className="rounded-md border border-slate-700 bg-slate-900 p-3 text-slate-200 active:bg-cyan-500/30"><ArrowDown size={16}/></button><span/>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2"><button onPointerDown={(e)=>{(e.currentTarget as HTMLButtonElement).setPointerCapture(e.pointerId);setDriveKey("turnLeft",true);}} onPointerUp={()=>setDriveKey("turnLeft",false)} onPointerLeave={()=>setDriveKey("turnLeft",false)} onPointerCancel={()=>setDriveKey("turnLeft",false)} className="rounded-md border border-slate-700 py-2 text-[10px] text-slate-300">↶ Rotate left (Q)</button><button onPointerDown={(e)=>{(e.currentTarget as HTMLButtonElement).setPointerCapture(e.pointerId);setDriveKey("turnRight",true);}} onPointerUp={()=>setDriveKey("turnRight",false)} onPointerLeave={()=>setDriveKey("turnRight",false)} onPointerCancel={()=>setDriveKey("turnRight",false)} className="rounded-md border border-slate-700 py-2 text-[10px] text-slate-300">↷ Rotate right (E)</button></div>
          <p className="mt-2 text-[9px] text-slate-500" aria-live="polite">Velocity commands are sent to the Unitree policy; release all controls to stand.</p>
        </div>}
        {robotType === "arm" && <WebcamHandController onHandUpdate={handleHandUpdate} />}
        <MissionCopilot onLoadDemo={loadDemoScene} />
        <div className="studio-card rounded-lg bg-slate-950/50 p-3 text-[10px] leading-5 text-slate-500">{robotType==="unitree-g1"?"Robot geometry: official Unitree G1 29-DoF URDF and STL visual meshes loaded from unitreerobotics/unitree_ros at a pinned revision. BSD-3-Clause attribution is documented in the Studio README. Locomotion is driven by a MuJoCo rigid-body model and the upstream 29-DoF Unitree velocity policy. Scene-object grasping is not yet connected to the humanoid hand actuators.":"Robot geometry: original low_cost_robot STL CAD assembled from its URDF link origins and five revolute joint axes. MIT licensed by Alexander Koch. Physics preview simulates rigid objects and table contact; CAD collision and grasp calibration remain in progress."}</div>
      </aside>
    </section>
  </main>;
}
