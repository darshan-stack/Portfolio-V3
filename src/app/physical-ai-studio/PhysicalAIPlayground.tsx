"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Box, Circle, Cylinder, Hand, Play, Pause, RotateCcw, Save,
  Trash2, MousePointer2, Move3D, Grid3X3, Camera, Bot,
} from "lucide-react";

type Kind = "cube" | "sphere" | "cylinder";
type SceneObject = { id: number; name: string; kind: Kind; x: number; y: number; z: number; size: number; color: string };
type V3 = { x: number; y: number; z: number };
const palette = ["#f97316", "#38bdf8", "#a78bfa", "#34d399", "#facc15"];
const initial: SceneObject[] = [
  { id: 1, name: "Orange Cube", kind: "cube", x: 1.6, y: 0.5, z: 0.6, size: 1, color: "#f97316" },
  { id: 2, name: "Blue Cube", kind: "cube", x: -1.4, y: 0.5, z: -1.1, size: 1, color: "#38bdf8" },
  { id: 3, name: "Cylinder", kind: "cylinder", x: 2.1, y: 0.55, z: -1.5, size: 1.1, color: "#a78bfa" },
];
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export default function PhysicalAIPlayground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [objects, setObjects] = useState(initial);
  const [selected, setSelected] = useState<number | null>(1);
  const [angles, setAngles] = useState([0, 28, -48, 20]);
  const [running, setRunning] = useState(false);
  const [notice, setNotice] = useState("Ready · local 3D scene");
  const [tool, setTool] = useState<"select" | "move">("select");
  const [showGrid, setShowGrid] = useState(true);
  const [showRobot, setShowRobot] = useState(true);
  const [camera, setCamera] = useState({ yaw: -0.72, pitch: 0.62, distance: 12 });
  const [tick, setTick] = useState(0);
  const drag = useRef<{ x: number; y: number; mode: "orbit" | "object"; id: number | null } | null>(null);
  const chosen = objects.find((o) => o.id === selected) ?? null;

  const project = useCallback((p: V3, w: number, h: number) => {
    const cy = Math.cos(camera.yaw), sy = Math.sin(camera.yaw);
    const cp = Math.cos(camera.pitch), sp = Math.sin(camera.pitch);
    const x = p.x * cy - p.z * sy;
    const z = p.x * sy + p.z * cy;
    const y = p.y * cp - z * sp;
    const depth = p.y * sp + z * cp + camera.distance;
    const scale = Math.min(w, h) * 0.9 / Math.max(2, depth);
    return { x: w / 2 + x * scale, y: h * 0.57 - y * scale, depth, scale };
  }, [camera]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    const w = rect.width, h = rect.height;
    const P = (p: V3) => project(p, w, h);
    const line = (a: V3, b: V3, color: string, width = 1, dash: number[] = []) => {
      const A = P(a), B = P(b);
      ctx.beginPath(); ctx.setLineDash(dash); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y);
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(); ctx.setLineDash([]);
    };
    const polygon = (points: V3[], color: string, stroke = "rgba(255,255,255,.08)") => {
      const q = points.map(P); ctx.beginPath(); ctx.moveTo(q[0].x, q[0].y);
      q.slice(1).forEach((v) => ctx.lineTo(v.x, v.y)); ctx.closePath();
      ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke();
    };
    const shade = (hex: string, amount: number) => {
      const n = parseInt(hex.slice(1), 16);
      const r = clamp((n >> 16) + amount, 0, 255), g = clamp(((n >> 8) & 255) + amount, 0, 255), b = clamp((n & 255) + amount, 0, 255);
      return `rgb(${r},${g},${b})`;
    };
    const v = (x: number, y: number, z: number): V3 => ({ x, y, z });
    const box = (o: SceneObject) => {
      const s = o.size / 2, x = o.x, y = o.y, z = o.z;
      const c = [v(x-s,y-s,z-s),v(x+s,y-s,z-s),v(x+s,y+s,z-s),v(x-s,y+s,z-s),v(x-s,y-s,z+s),v(x+s,y-s,z+s),v(x+s,y+s,z+s),v(x-s,y+s,z+s)];
      const faces = [[0,1,2,3],[4,5,6,7],[0,4,7,3],[1,5,6,2],[3,2,6,7],[0,1,5,4]];
      faces.map((f) => ({ f, d: f.reduce((a,i)=>a+P(c[i]).depth,0)/4 })).sort((a,b)=>b.d-a.d)
        .forEach(({f},i)=>polygon(f.map((j)=>c[j]), shade(o.color, [ -30, 15, -12, 25, 38, -42 ][i] ?? 0), "rgba(255,255,255,.16)"));
    };
    const sphere = (o: SceneObject) => {
      const p = P(v(o.x,o.y,o.z)), r = Math.max(3, o.size * p.scale * .5);
      const g = ctx.createRadialGradient(p.x-r*.35,p.y-r*.4,r*.05,p.x,p.y,r);
      g.addColorStop(0,"#ffffff"); g.addColorStop(.18,o.color); g.addColorStop(1,shade(o.color,-85));
      ctx.beginPath(); ctx.arc(p.x,p.y,r,0,Math.PI*2); ctx.fillStyle=g; ctx.fill();
      ctx.strokeStyle="rgba(255,255,255,.28)";ctx.stroke();
    };
    const cylinder = (o: SceneObject) => {
      const r=o.size*.42, top=o.y+o.size*.5, bottom=o.y-o.size*.5, pts=Array.from({length:24},(_,i)=>i*Math.PI/12);
      const upper=pts.map(a=>v(o.x+Math.cos(a)*r,top,o.z+Math.sin(a)*r));
      const lower=pts.map(a=>v(o.x+Math.cos(a)*r,bottom,o.z+Math.sin(a)*r));
      for(let i=0;i<24;i++){const j=(i+1)%24;polygon([lower[i],lower[j],upper[j],upper[i]],shade(o.color,Math.round(Math.cos(pts[i])*35)));}
      polygon(upper,o.color); polygon(lower,shade(o.color,-45));
    };
    const segment = (a: V3,b: V3,r: number,color: string) => {
      const A=P(a),B=P(b); const dx=B.x-A.x,dy=B.y-A.y,len=Math.hypot(dx,dy)||1;
      ctx.beginPath();ctx.moveTo(A.x,A.y);ctx.lineTo(B.x,B.y);ctx.strokeStyle="rgba(0,0,0,.35)";ctx.lineWidth=r*2.5;ctx.lineCap="round";ctx.stroke();
      ctx.beginPath();ctx.moveTo(A.x,A.y);ctx.lineTo(B.x,B.y);ctx.strokeStyle=color;ctx.lineWidth=r*1.7;ctx.lineCap="round";ctx.stroke();
      [A,B].forEach(q=>{ctx.beginPath();ctx.arc(q.x,q.y,r*.85,0,Math.PI*2);ctx.fillStyle="#f59e0b";ctx.fill();ctx.strokeStyle="#ffedd5";ctx.lineWidth=1.5;ctx.stroke();});
    };

    const bg=ctx.createLinearGradient(0,0,0,h);bg.addColorStop(0,"#101827");bg.addColorStop(1,"#080d16");ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
    // Ground plane and perspective grid
    polygon([v(-8,0,-8),v(8,0,-8),v(8,0,8),v(-8,0,8)],"#111c2c","rgba(255,255,255,.13)");
    if(showGrid){
      for(let i=-8;i<=8;i++){line(v(i,.006,-8),v(i,.006,8),i===0?"rgba(248,113,113,.75)":"rgba(148,163,184,.19)",i===0?1.5:1);line(v(-8,.006,i),v(8,.006,i),i===0?"rgba(74,222,128,.75)":"rgba(148,163,184,.19)",i===0?1.5:1);}
      line(v(0,0,0),v(2,0,0),"#f87171",2);line(v(0,0,0),v(0,2,0),"#60a5fa",2);line(v(0,0,0),v(0,0,2),"#4ade80",2);
    }
    // Robot arm: articulated links are rendered as a real perspective 3D chain.
    if(showRobot){
      const rad=angles.map(a=>a*Math.PI/180);
      const yaw=rad[0], a=rad[1], b=a+rad[2], c=b+rad[3];
      const base=v(-2,0,1.5), shoulder=v(-2,.95,1.5);
      const point=(length:number,ang:number,prev:V3)=>v(prev.x+Math.sin(yaw)*Math.sin(ang)*length,prev.y+Math.cos(ang)*length,prev.z+Math.cos(yaw)*Math.sin(ang)*length);
      const elbow=point(1.55,a,shoulder), wrist=point(1.25,b,elbow), tip=point(.75,c,wrist);
      const bp=P(base);ctx.beginPath();ctx.ellipse(bp.x,bp.y+5,22*bp.scale,8*bp.scale,0,0,Math.PI*2);ctx.fillStyle="#020617";ctx.fill();
      segment(base,shoulder,12,"#64748b");segment(shoulder,elbow,10,"#cbd5e1");segment(elbow,wrist,8,"#94a3b8");segment(wrist,tip,6,"#cbd5e1");
      const t=P(tip);ctx.strokeStyle="#f97316";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(t.x-7,t.y+5);ctx.lineTo(t.x-13,t.y+18);ctx.moveTo(t.x+7,t.y+5);ctx.lineTo(t.x+13,t.y+18);ctx.stroke();
      const b0=P(v(-2,0,1.5));ctx.beginPath();ctx.ellipse(b0.x,b0.y,19*b0.scale,7*b0.scale,0,0,Math.PI*2);ctx.fillStyle="#334155";ctx.fill();ctx.strokeStyle="#94a3b8";ctx.stroke();
    }
    objects.slice().sort((a,b)=>P(b).depth-P(a).depth).forEach((o)=>{if(o.kind==="cube")box(o);else if(o.kind==="sphere")sphere(o);else cylinder(o);
      if(selected===o.id){const p=P(v(o.x,o.y,o.z));ctx.beginPath();ctx.ellipse(p.x,p.y+o.size*p.scale*.62,o.size*p.scale*.65,o.size*p.scale*.22,0,0,Math.PI*2);ctx.strokeStyle="#f8fafc";ctx.setLineDash([4,4]);ctx.stroke();ctx.setLineDash([]);}
    });
    ctx.fillStyle="rgba(226,232,240,.65)";ctx.font="10px ui-monospace,monospace";ctx.fillText("PERSPECTIVE  ·  WORLD SPACE",14,20);
    ctx.fillStyle="rgba(148,163,184,.8)";ctx.fillText("X",w-40,h-42);ctx.fillText("Y",w-27,h-55);ctx.fillText("Z",w-15,h-42);
  },[angles,camera,objects,project,selected,showGrid,showRobot]);

  useEffect(()=>{draw();},[draw,tick]);
  useEffect(()=>{const onResize=()=>setTick(v=>v+1);window.addEventListener("resize",onResize);return()=>window.removeEventListener("resize",onResize);},[]);
  useEffect(()=>{if(!running)return;const id=window.setInterval(()=>{setObjects(prev=>prev.map(o=>o.y>o.size/2?{...o,y:Math.max(o.size/2,o.y-.025)}:o));},30);return()=>window.clearInterval(id);},[running]);

  const add=(kind:Kind)=>{const id=Math.max(0,...objects.map(o=>o.id))+1;const item={id,name:`${kind[0].toUpperCase()+kind.slice(1)} ${id}`,kind,x:0,y:kind==="sphere"?.55:.5,z:0,size:1,color:palette[(id-1)%palette.length]};setObjects(p=>[...p,item]);setSelected(id);setNotice(`${item.name} added to scene`);};
  const update=(patch:Partial<SceneObject>)=>{if(selected!==null)setObjects(p=>p.map(o=>o.id===selected?{...o,...patch}:o));};
  const remove=()=>{setObjects(p=>p.filter(o=>o.id!==selected));setSelected(null);setNotice("Selected object removed");};
  const exportScene=()=>{const data={schema:"physical-ai-scene/v2",createdAt:new Date().toISOString(),camera,robot:{visible:showRobot,jointAngles:angles},objects};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="physical-ai-scene.json";a.click();URL.revokeObjectURL(url);setNotice("Scene exported as JSON");};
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
        <button onClick={()=>{setObjects(initial);setSelected(1);setAngles([0,28,-48,20]);setRunning(false);setNotice("Scene reset");}} className="flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs hover:bg-slate-800"><RotateCcw size={14}/>Reset</button>
      </div>
    </header>
    <section className="grid min-h-[680px] gap-3 xl:grid-cols-[210px_minmax(0,1fr)_260px]">
      <aside className="rounded-xl border border-slate-800 bg-slate-900/90 p-3">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold"><Box size={15} className="text-orange-400"/>Scene assets</div>
        <div className="mb-2 text-[9px] font-semibold tracking-widest text-slate-500">ADD OBJECT</div>
        {[["cube",Box],["sphere",Circle],["cylinder",Cylinder]].map(([kind,Icon])=>{const I=Icon as typeof Box;return <button key={kind as string} onClick={()=>add(kind as Kind)} className="mb-1 flex w-full items-center gap-2 rounded-lg border border-slate-800 px-3 py-2 text-left text-xs capitalize hover:border-orange-400/50 hover:bg-slate-800"><I size={14} className="text-slate-400"/>{kind as string}<span className="ml-auto text-slate-500">+</span></button>;})}
        <div className="mb-2 mt-5 text-[9px] font-semibold tracking-widest text-slate-500">ROBOT</div>
        <button onClick={()=>setShowRobot(v=>!v)} className="flex w-full items-center gap-2 rounded-lg border border-slate-800 p-3 text-left"><Bot size={17} className="text-orange-400"/><span className="text-xs">4-axis robot arm</span><span className={`ml-auto h-2 w-2 rounded-full ${showRobot?"bg-emerald-400":"bg-slate-600"}`}/></button>
        <div className="mb-2 mt-5 text-[9px] font-semibold tracking-widest text-slate-500">HIERARCHY · {objects.length+ (showRobot?1:0)}</div>
        {showRobot&&<button onClick={()=>setSelected(null)} className="mb-1 flex w-full items-center gap-2 rounded-md bg-slate-800/70 px-2 py-2 text-left text-[11px]"><Bot size={13} className="text-orange-400"/>Robot arm</button>}
        {objects.map(o=><button key={o.id} onClick={()=>setSelected(o.id)} className={`mb-1 flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-[11px] ${selected===o.id?"bg-orange-500/15 text-orange-200":"text-slate-400 hover:bg-slate-800"}`}><span className="h-2 w-2 rounded-sm" style={{background:o.color}}/>{o.name}</button>)}
        <div className="mt-5 border-t border-slate-800 pt-3 text-[10px] leading-5 text-slate-500">Drag empty space to orbit. Use the mouse wheel to zoom. Select an object, then choose Move to reposition it.</div>
      </aside>
      <section className="flex min-h-[580px] flex-col overflow-hidden rounded-xl border border-slate-800 bg-[#080d16]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-3 py-2">
          <div className="flex items-center gap-2 text-xs"><Grid3X3 size={14} className="text-emerald-400"/>3D viewport<span className="rounded bg-slate-800 px-2 py-1 text-[9px] text-slate-400">PERSPECTIVE</span></div>
          <div className="flex items-center gap-1">
            <button onClick={()=>setTool("select")} title="Orbit / select" className={`rounded-md p-2 ${tool==="select"?"bg-orange-500/20 text-orange-300":"text-slate-400 hover:bg-slate-800"}`}><MousePointer2 size={15}/></button>
            <button onClick={()=>setTool("move")} title="Move selected object" className={`rounded-md p-2 ${tool==="move"?"bg-orange-500/20 text-orange-300":"text-slate-400 hover:bg-slate-800"}`}><Move3D size={15}/></button>
            <button onClick={()=>setShowGrid(v=>!v)} title="Toggle grid" className={`rounded-md p-2 ${showGrid?"text-emerald-300":"text-slate-500"}`}><Grid3X3 size={15}/></button>
            <button onClick={()=>setCamera({yaw:-.72,pitch:.62,distance:12})} title="Reset camera" className="rounded-md p-2 text-slate-400 hover:bg-slate-800"><Camera size={15}/></button>
          </div>
        </div>
        <canvas ref={canvasRef} className="min-h-[500px] w-full flex-1 touch-none cursor-crosshair" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={pointerUp} onWheel={wheel} aria-label="Interactive perspective 3D robotics scene"/>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 px-3 py-2 text-[10px] text-slate-500"><span aria-live="polite">{notice}</span><span>{objects.length} objects · {running?"Simulation running":"Paused"} · local scene</span></div>
      </section>
      <aside className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/90 p-3">
        <div className="flex items-center gap-2 text-xs font-semibold"><Hand size={15} className="text-orange-400"/>Inspector</div>
        {chosen?<div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
          <div className="mb-3 flex items-center justify-between"><span className="text-[10px] uppercase tracking-widest text-slate-500">Selected object</span><button onClick={remove} title="Delete object" className="text-slate-500 hover:text-red-400"><Trash2 size={14}/></button></div>
          <div className="mb-3 text-sm font-medium">{chosen.name}</div>
          <label className="mb-3 block text-[10px] text-slate-400">Name<input value={chosen.name} onChange={e=>update({name:e.target.value})} className="mt-1 w-full rounded-md border border-slate-700 bg-slate-900 px-2 py-2 text-xs text-white"/></label>
          <label className="mb-4 block text-[10px] text-slate-400">Color<input type="color" value={chosen.color} onChange={e=>update({color:e.target.value})} className="mt-1 h-8 w-full cursor-pointer rounded border border-slate-700 bg-slate-900"/></label>
          {(["x","y","z","size"] as const).map(k=><label key={k} className="mb-3 block text-[10px] text-slate-400"><span className="mb-1 flex justify-between uppercase"><span>{k==="size"?"Scale":`Position · ${k}`}</span><span className="font-mono text-slate-200">{chosen[k].toFixed(2)}</span></span><input type="range" min={k==="size"?.3:-5} max={k==="size"?2.5:5} step=".05" value={chosen[k]} onChange={e=>update({[k]:Number(e.target.value)})} className="w-full accent-orange-400"/></label>)}
        </div>:<div className="rounded-lg border border-dashed border-slate-700 p-4 text-xs leading-5 text-slate-500">Select an object from the hierarchy to edit its transform and properties.</div>}
        <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
          <div className="mb-3 text-[10px] uppercase tracking-widest text-slate-500">Robot joint controls</div>
          {["Base yaw","Shoulder","Elbow","Wrist"].map((label,i)=><label key={label} className="mb-3 block text-[10px] text-slate-400"><span className="mb-1 flex justify-between"><span>{label}</span><span className="font-mono text-slate-200">{angles[i]}°</span></span><input type="range" min="-120" max="120" value={angles[i]} onChange={e=>setAngles(p=>p.map((a,j)=>j===i?Number(e.target.value):a))} className="w-full accent-orange-400"/></label>)}
          <button onClick={()=>setAngles([0,28,-48,20])} className="w-full rounded-md border border-slate-700 py-2 text-[10px] hover:bg-slate-800">Home pose</button>
        </div>
        <div className="rounded-lg bg-slate-950/50 p-3 text-[10px] leading-5 text-slate-500">Prototype note: browser-side visual scene with basic floor settling. Not a validated physics engine or hardware controller.</div>
      </aside>
    </section>
  </main>;
}
