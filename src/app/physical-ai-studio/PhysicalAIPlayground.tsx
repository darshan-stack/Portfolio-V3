"use client";

import { useEffect, useState } from "react";
import ThreeViewport from "./ThreeViewport";
import {
  Box, Circle, Cylinder, Hand, Play, Pause, RotateCcw, Save,
  Trash2, MousePointer2, Move3D, Grid3X3, Camera, Bot,
} from "lucide-react";

type Kind = "cube" | "sphere" | "cylinder";
type SceneObject = { id: number; name: string; kind: Kind; x: number; y: number; z: number; size: number; color: string };
const palette = ["#f97316", "#38bdf8", "#a78bfa", "#34d399", "#facc15"];
const initial: SceneObject[] = [
  { id: 1, name: "Orange Cube", kind: "cube", x: 0.19, y: 0.035, z: 0.16, size: 0.07, color: "#f97316" },
  { id: 2, name: "Blue Cube", kind: "cube", x: 0.28, y: 0.035, z: -0.14, size: 0.07, color: "#38bdf8" },
  { id: 3, name: "Cylinder", kind: "cylinder", x: 0.13, y: 0.035, z: -0.23, size: 0.065, color: "#a78bfa" },
];
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export default function PhysicalAIPlayground() {
  const [objects, setObjects] = useState(initial);
  const [selected, setSelected] = useState<number | null>(1);
  const [angles, setAngles] = useState([0, 28, -48, 20, -60]);
  const [running, setRunning] = useState(false);
  const [notice, setNotice] = useState("Ready · local 3D scene");
  const [showGrid, setShowGrid] = useState(true);
  const [showRobot, setShowRobot] = useState(true);
  const chosen = objects.find((o) => o.id === selected) ?? null;

  const add=(kind:Kind)=>{const id=Math.max(0,...objects.map(o=>o.id))+1;const item={id,name:`${kind[0].toUpperCase()+kind.slice(1)} ${id}`,kind,x:0.16,y:kind==="sphere"?0.035:0.035,z:0.12,size:0.06,color:palette[(id-1)%palette.length]};setObjects(p=>[...p,item]);setSelected(id);setNotice(`${item.name} added to scene`);};
  const update=(patch:Partial<SceneObject>)=>{if(selected!==null)setObjects(p=>p.map(o=>o.id===selected?{...o,...patch}:o));};
  const remove=()=>{setObjects(p=>p.filter(o=>o.id!==selected));setSelected(null);setNotice("Selected object removed");};
  const exportScene=()=>{const data={schema:"physical-ai-scene/v2",createdAt:new Date().toISOString(),robot:{model:"Alexander Koch low_cost_robot",sourceRevision:"0602b0c1e6a67d8f6ab96f81d1378639018d98af",visible:showRobot,jointAngles:angles},objects};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="physical-ai-scene.json";a.click();URL.revokeObjectURL(url);setNotice("Scene exported as JSON");};
  const pointerDown=(e:React.PointerEvent<HTMLCanvasElement>)=>{e.currentTarget.setPointerCapture(e.pointerId);const rect=e.currentTarget.getBoundingClientRect();const x=e.clientX-rect.left,y=e.clientY-rect.top;
    if(selected!==null && tool==="move"){drag.current={x,y,mode:"object",id:selected};}
    else drag.current={x,y,mode:"orbit",id:null};
  };
  const pointerMove=(e:React.PointerEvent<HTMLCanvasElement>)=>{if(!drag.current)return;const dx=e.clientX-drag.current.x,dy=e.clientY-drag.current.y;
    if(drag.current.mode==="orbit")setCamera(c=>({...c,yaw:c.yaw-dx*.008,pitch:clamp(c.pitch+dy*.006,.12,1.35)}));
    else if(drag.current.id!==null)setObjects(p=>p.map(o=>o.id===drag.current?.id?{...o,x:o.x+dx*.018,z:o.z+dy*.018}:o));
    drag.current.x=e.clientX;drag.current.y=e.clientY;
  };
  const pointerUp=()=>{drag.current=null;};
  const wheel=(e:React.WheelEvent<HTMLCanvasElement>)=>setCamera(c=>({...c,distance:clamp(c.distance+e.deltaY*.012,5,26)}));

  return <main className="mx-auto w-full max-w-[1800px] px-3 py-5 text-slate-100 sm:px-6">
    <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div><div className="flex items-center gap-2 text-[10px] uppercase tracking-[.24em] text-orange-400"><span className="h-2 w-2 rounded-full bg-emerald-400"/>Physical AI / Simulation</div><h1 className="mt-1 text-3xl font-semibold tracking-tight">Workspace<span className="text-slate-500">.</span></h1></div>
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={()=>setRunning(v=>!v)} className="flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-400">{running?<Pause size={14}/>:<Play size={14}/>} {running?"Pause":"Play"}</button>
        <button onClick={exportScene} className="flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs hover:bg-slate-800"><Save size={14}/>Save scene</button>
        <button onClick={()=>{setObjects(initial);setSelected(1);setAngles([0,28,-48,20,-60]);setRunning(false);setNotice("Scene reset");}} className="flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs hover:bg-slate-800"><RotateCcw size={14}/>Reset</button>
      </div>
    </header>
    <section className="grid min-h-[680px] gap-3 xl:grid-cols-[210px_minmax(0,1fr)_260px]">
      <aside className="rounded-xl border border-slate-800 bg-slate-900/90 p-3">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold"><Box size={15} className="text-orange-400"/>Scene assets</div><div className="mb-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-2 text-[10px] leading-4 text-emerald-200">REAL CAD MODEL<br/>Koch low_cost_robot · MIT<br/><a className="underline underline-offset-2" href="https://github.com/AlexanderKoch-Koch/low_cost_robot" target="_blank" rel="noreferrer">Source repository ↗</a></div>
        <div className="mb-2 text-[9px] font-semibold tracking-widest text-slate-500">ADD OBJECT</div>
        {[["cube",Box],["sphere",Circle],["cylinder",Cylinder]].map(([kind,Icon])=>{const I=Icon as typeof Box;return <button key={kind as string} onClick={()=>add(kind as Kind)} className="mb-1 flex w-full items-center gap-2 rounded-lg border border-slate-800 px-3 py-2 text-left text-xs capitalize hover:border-orange-400/50 hover:bg-slate-800"><I size={14} className="text-slate-400"/>{kind as string}<span className="ml-auto text-slate-500">+</span></button>;})}
        <div className="mb-2 mt-5 text-[9px] font-semibold tracking-widest text-slate-500">ROBOT</div>
        <button onClick={()=>setShowRobot(v=>!v)} className="flex w-full items-center gap-2 rounded-lg border border-slate-800 p-3 text-left"><Bot size={17} className="text-orange-400"/><span className="text-xs">Koch low-cost arm</span><span className={`ml-auto h-2 w-2 rounded-full ${showRobot?"bg-emerald-400":"bg-slate-600"}`}/></button>
        <div className="mb-2 mt-5 text-[9px] font-semibold tracking-widest text-slate-500">HIERARCHY · {objects.length+ (showRobot?1:0)}</div>
        {showRobot&&<button onClick={()=>setSelected(null)} className="mb-1 flex w-full items-center gap-2 rounded-md bg-slate-800/70 px-2 py-2 text-left text-[11px]"><Bot size={13} className="text-orange-400"/>Koch arm · 5 joints</button>}
        {objects.map(o=><button key={o.id} onClick={()=>setSelected(o.id)} className={`mb-1 flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-[11px] ${selected===o.id?"bg-orange-500/15 text-orange-200":"text-slate-400 hover:bg-slate-800"}`}><span className="h-2 w-2 rounded-sm" style={{background:o.color}}/>{o.name}</button>)}
        <div className="mt-5 border-t border-slate-800 pt-3 text-[10px] leading-5 text-slate-500">Drag empty space to orbit. Use the mouse wheel to zoom. Hold Shift and drag to move a selected object. The arm uses the source URDF joint chain and STL visual meshes.</div>
      </aside>
      <section className="flex min-h-[580px] flex-col overflow-hidden rounded-xl border border-slate-800 bg-[#080d16]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-3 py-2">
          <div className="flex items-center gap-2 text-xs"><Grid3X3 size={14} className="text-emerald-400"/>3D viewport<span className="rounded bg-slate-800 px-2 py-1 text-[9px] text-slate-400">THREE.JS · STL CAD</span></div>
          <div className="flex items-center gap-1">
            <button onClick={()=>setTool("select")} title="Orbit / select" className={`rounded-md p-2 ${tool==="select"?"bg-orange-500/20 text-orange-300":"text-slate-400 hover:bg-slate-800"}`}><MousePointer2 size={15}/></button>
            <button onClick={()=>setTool("move")} title="Move selected object" className={`rounded-md p-2 ${tool==="move"?"bg-orange-500/20 text-orange-300":"text-slate-400 hover:bg-slate-800"}`}><Move3D size={15}/></button>
            <button onClick={()=>setShowGrid(v=>!v)} title="Toggle grid" className={`rounded-md p-2 ${showGrid?"text-emerald-300":"text-slate-500"}`}><Grid3X3 size={15}/></button>
            <button onClick={()=>window.dispatchEvent(new Event("physical-ai-reset-camera"))} title="Reset camera" className="rounded-md p-2 text-slate-400 hover:bg-slate-800"><Camera size={15}/></button>
          </div>
        </div>
        <ThreeViewport objects={objects} selected={selected} onSelect={setSelected} onMove={(id,x,z)=>setObjects(p=>p.map(o=>o.id===id?{...o,x,z}:o))} angles={angles} showGrid={showGrid} showRobot={showRobot} />
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 px-3 py-2 text-[10px] text-slate-500"><span aria-live="polite">{notice}</span><span>{objects.length} objects · {running?"Scene play active":"Paused"} · Koch CAD model</span></div>
      </section>
      <aside className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/90 p-3">
        <div className="flex items-center gap-2 text-xs font-semibold"><Hand size={15} className="text-orange-400"/>Inspector</div>
        {chosen?<div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
          <div className="mb-3 flex items-center justify-between"><span className="text-[10px] uppercase tracking-widest text-slate-500">Selected object</span><button onClick={remove} title="Delete object" className="text-slate-500 hover:text-red-400"><Trash2 size={14}/></button></div>
          <div className="mb-3 text-sm font-medium">{chosen.name}</div>
          <label className="mb-3 block text-[10px] text-slate-400">Name<input value={chosen.name} onChange={e=>update({name:e.target.value})} className="mt-1 w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-2 text-xs text-white"/></label>
          <label className="mb-4 block text-[10px] text-slate-400">Color<input type="color" value={chosen.color} onChange={e=>update({color:e.target.value})} className="mt-1 h-8 w-full cursor-pointer rounded border border-slate-700 bg-slate-900"/></label>
          {(["x","y","z","size"] as const).map(k=><label key={k} className="mb-3 block text-[10px] text-slate-400"><span className="mb-1 flex justify-between uppercase"><span>{k==="size"?"Scale":`Position · ${k}`}</span><span className="font-mono text-slate-200">{chosen[k].toFixed(2)}</span></span><input type="range" min={k==="size"?.02:-.8} max={k==="size"?.3:.8} step=".005" value={chosen[k]} onChange={e=>update({[k]:Number(e.target.value)})} className="w-full accent-orange-400"/></label>)}
        </div>:<div className="rounded-lg border border-dashed border-slate-700 p-4 text-xs leading-5 text-slate-500">Select an object from the hierarchy to edit its transform and properties. Scene dimensions are in metres.</div>}
        <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
          <div className="mb-3 text-[10px] uppercase tracking-widest text-slate-500">Robot joint controls</div>
          {["Base yaw","Shoulder","Elbow","Wrist","Gripper"].map((label,i)=><label key={label} className="mb-3 block text-[10px] text-slate-400"><span className="mb-1 flex justify-between"><span>{label}</span><span className="font-mono text-slate-200">{angles[i]}°</span></span><input type="range" min={i===4?-140:-180} max={i===4?2:180} value={angles[i]} onChange={e=>setAngles(p=>p.map((a,j)=>j===i?Number(e.target.value):a))} className="w-full accent-orange-400"/></label>)}
          <button onClick={()=>setAngles([0,28,-48,20,-60])} className="w-full rounded-md border border-slate-700 py-2 text-[10px] hover:bg-slate-800">Home pose</button>
        </div>
        <div className="rounded-lg bg-slate-950/50 p-3 text-[10px] leading-5 text-slate-500">Robot geometry: original low_cost_robot STL CAD assembled from its URDF link origins and five revolute joint axes. MIT licensed by Alexander Koch. Rendering is visual/kinematic; it is not connected to hardware or a physics solver.</div>
      </aside>
    </section>
  </main>;
}
