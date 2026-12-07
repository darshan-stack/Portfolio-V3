"use client";
import { useEffect, useRef, useState } from "react";
/* eslint-disable @typescript-eslint/no-explicit-any */
type SimObject={id:number;kind:"cube"|"sphere"|"cylinder";x:number;y:number;z:number;size:number;color:string};
const dynamicImport=(url:string)=>(new Function("u","return import(u)") as (u:string)=>Promise<any>)(url);
export default function StudioPhysicsRuntime({objects,onStatus}:{objects:SimObject[];onStatus:(s:string)=>void}){
 const canvas=useRef<HTMLCanvasElement>(null),loop=useRef(0),[ready,setReady]=useState(false),[error,setError]=useState("");
 const current=useRef(objects);current.current=objects;
 useEffect(()=>{let alive=true;let dispose=()=>{};
  const boot=async()=>{try{
   const THREE=await dynamicImport("https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js");
   const R=await dynamicImport("https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-compat@0.19.3/+esm");await R.init();
   if(!alive||!canvas.current)return;
   const el=canvas.current,renderer=new THREE.WebGLRenderer({canvas:el,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
   const scene=new THREE.Scene();scene.background=new THREE.Color("#0b1220");const camera=new THREE.PerspectiveCamera(45,1,.01,20);camera.position.set(1.15,1,1.5);camera.lookAt(.25,.2,0);
   scene.add(new THREE.HemisphereLight(0xffffff,0x263449,2));const sun=new THREE.DirectionalLight(0xffffff,2);sun.position.set(1,2,1);scene.add(sun);
   const world=new R.World({x:0,y:-9.81,z:0});world.timestep=1/120;
   const floorBody=world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(0,-.025,0));world.createCollider(R.ColliderDesc.cuboid(1.2,.025,1.2).setFriction(.9),floorBody);
   const floor=new THREE.Mesh(new THREE.BoxGeometry(2.4,.05,2.4),new THREE.MeshStandardMaterial({color:0x172333}));floor.position.y=-.025;scene.add(floor);
   const tableBody=world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(.55,.24,0));world.createCollider(R.ColliderDesc.cuboid(.22,.025,.24).setFriction(.85),tableBody);
   const table=new THREE.Mesh(new THREE.BoxGeometry(.44,.05,.48),new THREE.MeshStandardMaterial({color:0x64748b,roughness:.7}));table.position.set(.55,.24,0);scene.add(table);
   const tableLeg=new THREE.Mesh(new THREE.BoxGeometry(.32,.22,.34),new THREE.MeshStandardMaterial({color:0x334155}));tableLeg.position.set(.55,.11,0);scene.add(tableLeg);
   const bodies:any[]=[];
   for(const o of current.current){const h=Math.max(.018,o.size/2),body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(o.x,Math.max(h,o.y),o.z).setLinearDamping(.08).setAngularDamping(.12));
    const shape=o.kind==="sphere"?R.ColliderDesc.ball(h):o.kind==="cylinder"?R.ColliderDesc.cylinder(h,h):R.ColliderDesc.cuboid(h,h,h);
    world.createCollider(shape.setDensity(450).setFriction(.8).setRestitution(.06),body);
    const geo=o.kind==="sphere"?new THREE.SphereGeometry(h,20,14):o.kind==="cylinder"?new THREE.CylinderGeometry(h,h,h*2,20):new THREE.BoxGeometry(h*2,h*2,h*2);
    const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:o.color,roughness:.5}));scene.add(mesh);bodies.push({id:o.id,body,mesh});
   }
   const base=new THREE.Mesh(new THREE.CylinderGeometry(.07,.08,.12,24),new THREE.MeshStandardMaterial({color:0x94a3b8,metalness:.6}));base.position.set(-.25,.06,0);scene.add(base);
   const upper=new THREE.Mesh(new THREE.BoxGeometry(.055,.24,.055),new THREE.MeshStandardMaterial({color:0xcbd5e1,metalness:.5}));upper.position.set(-.18,.2,0);scene.add(upper);
   const fore=new THREE.Mesh(new THREE.BoxGeometry(.045,.2,.045),new THREE.MeshStandardMaterial({color:0x94a3b8,metalness:.5}));fore.position.set(-.08,.38,0);scene.add(fore);
   const tool=new THREE.Mesh(new THREE.BoxGeometry(.09,.035,.07),new THREE.MeshStandardMaterial({color:0xf97316}));tool.position.set(.01,.49,0);scene.add(tool);
   let picked:any=null,task:any=null,phase="idle";
   const command=(e:Event)=>{const text=String((e as CustomEvent).detail||"").toLowerCase();if(!/(pick|grab|place|put|move|table)/.test(text)){onStatus("Try a pick/place command.");return;}task={elapsed:0};phase="approach";onStatus("Task planner: approaching scene object");};
   const stop=()=>{task=null;picked=null;phase="stopped";onStatus("Task stopped · objects remain under physics");};
   window.addEventListener("studio-physics-command",command);window.addEventListener("studio-physics-stop",stop);
   let then=performance.now();
   const render=(now:number)=>{if(!alive)return;const dt=Math.min((now-then)/1000,.033);then=now;world.step();
    for(const o of bodies){const p=o.body.translation(),q=o.body.rotation();o.mesh.position.set(p.x,p.y,p.z);o.mesh.quaternion.set(q.x,q.y,q.z,q.w);}
    if(task){task.elapsed+=dt;
     if(phase==="approach"&&task.elapsed>1){picked=bodies.find(o=>o.body.translation().y<.5)||null;phase=picked?"lift":"failed";task.elapsed=0;onStatus(picked?"Object selected · lifting":"No eligible object detected");}
     else if(phase==="lift"&&task.elapsed>1){phase="carry";task.elapsed=0;if(picked){const p=picked.body.translation();picked.body.setTranslation({x:p.x,y:Math.max(.55,p.y),z:p.z},true);picked.body.setLinvel({x:0,y:0,z:0},true);}}
     else if(phase==="carry"&&task.elapsed>1){phase="release";task.elapsed=0;}
     else if(phase==="release"&&task.elapsed>.3){if(picked){picked.body.setTranslation({x:.55,y:.34,z:0},true);picked.body.setLinvel({x:0,y:0,z:0},true);}picked=null;task=null;phase="done";onStatus("Object released on the table");}
     else if(phase==="failed"){task=null;}
    }
    const w=el.clientWidth||640,h=el.clientHeight||220;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.render(scene,camera);loop.current=requestAnimationFrame(render);
   };
   setReady(true);onStatus("Rapier ready · rigid-body gravity and contact active");loop.current=requestAnimationFrame(render);
   dispose=()=>{window.removeEventListener("studio-physics-command",command);window.removeEventListener("studio-physics-stop",stop);world.free();renderer.dispose();};
  }catch(e){const message=e instanceof Error?e.message:String(e);setError(message);onStatus("Physics engine initialization failed");}};
  void boot();return()=>{alive=false;cancelAnimationFrame(loop.current);dispose();};
 },[onStatus]);
 return <div className="mt-3 rounded-lg border border-slate-700 bg-slate-950/60 p-3"><div className="mb-2 flex justify-between"><span className="text-[10px] uppercase tracking-widest text-slate-400">Physics preview · floor + table + rigid objects</span><span className="text-[9px] text-emerald-300">{ready?"READY":"LOADING"}</span></div><canvas ref={canvas} className="h-[220px] w-full rounded-md bg-[#0b1220]"/>{error&&<p className="mt-2 text-[10px] text-red-300">{error}</p>}<p className="mt-2 text-[9px] leading-4 text-slate-500">This runtime currently simulates dynamic objects and table/floor contacts. The arm is represented by a preview rig here; CAD collision meshes, calibrated joint mapping and physically validated grasp constraints are not yet integrated.</p></div>;
}
