"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, Pause, Play, RotateCcw, Send, Sparkles } from "lucide-react";

type Vec = { x: number; y: number };
type Body = { x: number; y: number; vx: number; vy: number; size: number; held: boolean };
const W = 760, H = 470, BASE = { x: 205, y: 335 }, L1 = 165, L2 = 155;
const TABLE = { x: 420, y: 292, width: 180, height: 18 };

function ik(p: Vec) {
  const dx=p.x-BASE.x, dy=BASE.y-p.y, d=Math.max(20,Math.min(L1+L2-1,Math.hypot(dx,dy)));
  const a=Math.acos(Math.max(-1,Math.min(1,(L1*L1+d*d-L2*L2)/(2*L1*d))));
  const b=Math.acos(Math.max(-1,Math.min(1,(L1*L1+L2*L2-d*d)/(2*L1*L2))));
  return { shoulder:Math.atan2(dy,dx)-a, elbow:Math.PI-b };
}

export default function ArmPhysicsSimulation() {
  const canvas=useRef<HTMLCanvasElement>(null);
  const body=useRef<Body>({x:395,y:415,vx:0,vy:0,size:17,held:false});
  const pose=useRef({shoulder:-.22,elbow:1.5});
  const task=useRef<{points:Vec[];index:number;phase:"moving"|"grasp"|"release";elapsed:number}|null>(null);
  const [command,setCommand]=useState("Pick the red cube and place it on the table");
  const [status,setStatus]=useState("Ready · physics enabled");
  const [running,setRunning]=useState(true);
  const [completed,setCompleted]=useState(0);
  const [gravity,setGravity]=useState(9.81);
  const [autoRepeat,setAutoRepeat]=useState(false);

  const startTask=(text:string)=>{
    if(!/(pick|grab|move|place|put|table)/i.test(text)){setStatus("Try: pick the red cube and place it on the table.");return;}
    const p={x:body.current.x,y:Math.min(body.current.y-body.current.size,405)};
    const q={x:TABLE.x+TABLE.width/2,y:TABLE.y-body.current.size*2-3};
    task.current={points:[p,{x:p.x,y:p.y-35},{x:q.x-12,y:q.y-28},q],index:0,phase:"moving",elapsed:0};
    body.current.held=false;setStatus("Executing · approach → grasp → transfer → release");
  };

  useEffect(()=>{
    let frame=0,last=performance.now();
    const el=canvas.current,ctx=el?.getContext("2d");if(!el||!ctx)return;
    const render=(now:number)=>{
      const dt=Math.min((now-last)/1000,.033);last=now;
      const dpr=Math.min(window.devicePixelRatio||1,2),cw=el.clientWidth||W;
      el.width=Math.round(cw*dpr);el.height=Math.round(H*dpr);ctx.setTransform(el.width/W,0,0,el.height/H,0,0);
      ctx.fillStyle="#07131b";ctx.fillRect(0,0,W,H);ctx.strokeStyle="rgba(148,163,184,.12)";
      for(let x=0;x<W;x+=38){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}
      for(let y=0;y<H;y+=38){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
      const b=body.current,t=task.current;
      let tip={x:BASE.x+Math.cos(pose.current.shoulder)*L1+Math.cos(pose.current.shoulder+pose.current.elbow)*L2,y:BASE.y-Math.sin(pose.current.shoulder)*L1-Math.sin(pose.current.shoulder+pose.current.elbow)*L2};
      if(running&&t&&t.phase==="moving"){
        const target=t.points[t.index],desired=ik(target),blend=Math.min(1,dt*2.4);
        pose.current.shoulder+=(desired.shoulder-pose.current.shoulder)*blend;
        pose.current.elbow+=(desired.elbow-pose.current.elbow)*blend;
        tip={x:BASE.x+Math.cos(pose.current.shoulder)*L1+Math.cos(pose.current.shoulder+pose.current.elbow)*L2,y:BASE.y-Math.sin(pose.current.shoulder)*L1-Math.sin(pose.current.shoulder+pose.current.elbow)*L2};
        if(Math.hypot(tip.x-target.x,tip.y-target.y)<8){
          if(t.index===0){t.phase="grasp";t.elapsed=0;}
          else if(t.index===1)t.index=2;
          else if(t.index===2)t.index=3;
          else{t.phase="release";t.elapsed=0;}
        }
      }
      if(running&&t&&(t.phase==="grasp"||t.phase==="release")){
        t.elapsed+=dt;
        if(t.phase==="grasp"&&t.elapsed>.38){b.held=true;t.phase="moving";t.index=1;setStatus("Grasp secured · transferring to table");}
        if(t.phase==="release"&&t.elapsed>.38){b.held=false;b.vx=0;b.vy=0;task.current=null;setCompleted(n=>n+1);setStatus("Task complete · cube placed on table");if(autoRepeat)window.setTimeout(()=>startTask("pick and place cube on table"),700);}
      }
      if(b.held&&running){b.x=tip.x;b.y=tip.y+b.size+3;b.vx=0;b.vy=0;}
      else if(running){
        b.vy+=gravity*18*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.vx*=Math.pow(.985,dt*60);
        const floor=H-22;
        if(b.y+b.size>floor){b.y=floor-b.size;b.vy*=-.22;if(Math.abs(b.vy)<12)b.vy=0;}
        if(b.x+b.size>TABLE.x&&b.x-b.size<TABLE.x+TABLE.width&&b.y+b.size>=TABLE.y&&b.y<TABLE.y+42&&b.vy>0){b.y=TABLE.y-b.size;b.vy*=-.12;if(Math.abs(b.vy)<10)b.vy=0;}
        if(b.x<18||b.x>W-18)b.vx*=-.3;
      }
      ctx.fillStyle="#64748b";ctx.fillRect(TABLE.x,TABLE.y,TABLE.width,TABLE.height);ctx.fillStyle="#334155";ctx.fillRect(TABLE.x+14,TABLE.y+TABLE.height,TABLE.width-28,H-TABLE.y-TABLE.height-22);
      ctx.fillStyle="#475569";ctx.fillRect(160,BASE.y+10,90,16);ctx.fillRect(190,BASE.y+26,30,75);
      const elbow={x:BASE.x+Math.cos(pose.current.shoulder)*L1,y:BASE.y-Math.sin(pose.current.shoulder)*L1};
      const wrist={x:elbow.x+Math.cos(pose.current.shoulder+pose.current.elbow)*L2,y:elbow.y-Math.sin(pose.current.shoulder+pose.current.elbow)*L2};
      ctx.lineCap="round";ctx.lineWidth=18;ctx.strokeStyle="#64748b";ctx.beginPath();ctx.moveTo(BASE.x,BASE.y);ctx.lineTo(elbow.x,elbow.y);ctx.stroke();
      ctx.lineWidth=13;ctx.strokeStyle="#94a3b8";ctx.beginPath();ctx.moveTo(elbow.x,elbow.y);ctx.lineTo(wrist.x,wrist.y);ctx.stroke();
      for(const p of [BASE,elbow,wrist]){ctx.fillStyle="#22d3ee";ctx.beginPath();ctx.arc(p.x,p.y,10,0,Math.PI*2);ctx.fill();}
      ctx.strokeStyle="#cbd5e1";ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(wrist.x-8,wrist.y+7);ctx.lineTo(wrist.x-12,wrist.y+17);ctx.moveTo(wrist.x+8,wrist.y+7);ctx.lineTo(wrist.x+12,wrist.y+17);ctx.stroke();
      ctx.fillStyle="#ef4444";ctx.fillRect(b.x-b.size,b.y-b.size,b.size*2,b.size*2);ctx.strokeStyle="#fecaca";ctx.strokeRect(b.x-b.size,b.y-b.size,b.size*2,b.size*2);
      ctx.fillStyle="#e2e8f0";ctx.font="12px monospace";ctx.fillText("PLANAR ROBOT ARM · 2-LINK IK",18,24);ctx.fillText("RED CUBE",b.x-30,b.y-b.size-10);ctx.fillText("WORK TABLE",TABLE.x+50,TABLE.y-12);ctx.fillStyle="#94a3b8";ctx.font="10px monospace";ctx.fillText("Gravity +"+gravity.toFixed(2)+" m/s² (scaled)",18,H-12);
      if(running)frame=requestAnimationFrame(render);
    };
    frame=requestAnimationFrame(render);return()=>cancelAnimationFrame(frame);
  },[running,gravity,autoRepeat]);

  const reset=()=>{task.current=null;body.current={x:395,y:415,vx:0,vy:0,size:17,held:false};pose.current={shoulder:-.22,elbow:1.5};setCompleted(0);setStatus("Reset · ready for next task");};
  return <section className="border border-border bg-card p-5 sm:p-7">
    <div className="mb-5 flex flex-wrap items-start justify-between gap-4"><div><p className="flex items-center gap-2 text-[10px] uppercase tracking-[.22em] text-muted-foreground"><Bot size={13}/> Manipulation · physics demo</p><h2 className="mt-2 text-3xl sm:text-4xl">Robot arm pick & place</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">Send a natural-language task or run the automatic sequence. Gravity, table/floor contacts, damping and grasp/release state are simulated in the browser.</p></div><span className="border border-amber-500/40 px-3 py-2 text-[10px] uppercase tracking-wider text-amber-600 dark:text-amber-300">Simplified browser physics</span></div>
    <div className="overflow-hidden border border-slate-800 bg-[#07131b]"><canvas ref={canvas} className="block w-full" style={{height:470}} aria-label="Robot arm picking a red cube and placing it on a table"/></div>
    <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_auto]"><form onSubmit={e=>{e.preventDefault();startTask(command);}} className="flex gap-2"><input value={command} onChange={e=>setCommand(e.target.value)} className="min-w-0 flex-1 border border-border bg-background px-3 py-3 text-xs" aria-label="Robot task command"/><button className="inline-flex items-center gap-2 bg-foreground px-4 py-3 text-xs text-background"><Send size={13}/> Run command</button></form><div className="flex flex-wrap gap-2"><button type="button" onClick={()=>startTask("pick and place cube on table")} className="inline-flex items-center gap-2 border border-border px-3 py-3 text-xs hover:bg-muted"><Sparkles size={13}/> Auto pick & place</button><button type="button" onClick={()=>setRunning(v=>!v)} className="inline-flex items-center gap-2 border border-border px-3 py-3 text-xs">{running?<Pause size={13}/>:<Play size={13}/>} {running?"Pause":"Resume"}</button><button type="button" onClick={reset} className="inline-flex items-center gap-2 border border-border px-3 py-3 text-xs"><RotateCcw size={13}/> Reset</button></div></div>
    <div className="mt-4 grid gap-3 sm:grid-cols-3"><div className="border border-border p-3"><p className="text-[9px] uppercase tracking-wider text-muted-foreground">Task status</p><p className="mt-1 text-xs">{status}</p></div><div className="border border-border p-3"><p className="text-[9px] uppercase tracking-wider text-muted-foreground">Completed cycles</p><p className="mt-1 font-mono text-xl">{completed}</p></div><label className="border border-border p-3 text-[9px] uppercase tracking-wider text-muted-foreground">Gravity · scaled m/s²<input type="range" min="0" max="19.62" step=".49" value={gravity} onChange={e=>setGravity(Number(e.target.value))} className="mt-2 w-full accent-emerald-500"/><span className="font-mono text-xs text-foreground">{gravity.toFixed(2)}</span></label></div>
    <label className="mt-3 flex items-center justify-between border border-border p-3 text-xs">Repeat task automatically<input type="checkbox" checked={autoRepeat} onChange={e=>setAutoRepeat(e.target.checked)} className="accent-emerald-500"/></label>
    <p className="mt-4 text-[10px] leading-5 text-muted-foreground">Scope: 2D planar two-link inverse kinematics with a simplified rigid-body approximation. This is not a full 3D physics engine, calibrated dynamics, collision-checked motion planner or physical robot controller.</p>
  </section>;
}
