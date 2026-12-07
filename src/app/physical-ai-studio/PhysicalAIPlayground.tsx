"use client";

import { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, Box, Camera, CircleHelp, Hand, Pause, Play, Plus, RotateCcw, Save, Settings2, Trash2, X } from 'lucide-react';

type ObjectKind = 'cube' | 'sphere' | 'cylinder';
type SceneObject = { id: number; kind: ObjectKind; color: string; x: number; z: number; size: number };
const COLORS = ['#f97316', '#38bdf8', '#a78bfa', '#34d399', '#facc15'];
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function RobotArm({ baseAngle, shoulderAngle, elbowAngle, wristAngle, gripper, onTarget }: {
  baseAngle: number; shoulderAngle: number; elbowAngle: number; wristAngle: number; gripper: number;
  onTarget: (target: {x:number; z:number}) => void;
}) {
  const baseRef = useRef<THREE.Group>(null);
  const shoulderRef = useRef<THREE.Group>(null);
  const elbowRef = useRef<THREE.Group>(null);
  const wristRef = useRef<THREE.Group>(null);
  const groupRef = useRef<THREE.Group>(null);
  const { useFrame } = requireFiber();
  useFrame(() => {
    if (baseRef.current) baseRef.current.rotation.y = baseAngle * Math.PI / 180;
    if (shoulderRef.current) shoulderRef.current.rotation.z = shoulderAngle * Math.PI / 180;
    if (elbowRef.current) elbowRef.current.rotation.z = elbowAngle * Math.PI / 180;
    if (wristRef.current) wristRef.current.rotation.z = wristAngle * Math.PI / 180;
  });
  return (
    <group ref={groupRef} position={[0, 0.16, 0]}>
      <group ref={baseRef}>
        <mesh position={[0,0.13,0]} castShadow receiveShadow><cylinderGeometry args={[0.38,0.42,0.26,32]} /><meshStandardMaterial color="#334155" metalness={0.55} roughness={0.38} /></mesh>
        <mesh position={[0,0.32,0]} castShadow><cylinderGeometry args={[0.2,0.25,0.16,24]} /><meshStandardMaterial color="#64748b" metalness={0.6} /></mesh>
        <group ref={shoulderRef} position={[0,0.37,0]}>
          <mesh castShadow><sphereGeometry args={[0.19,24,16]} /><meshStandardMaterial color="#f97316" metalness={0.25} /></mesh>
          <mesh position={[0,0.48,0]} castShadow><boxGeometry args={[0.2,0.94,0.2]} /><meshStandardMaterial color="#cbd5e1" metalness={0.65} roughness={0.3} /></mesh>
          <mesh position={[0,0.95,0]} castShadow><sphereGeometry args={[0.15,20,16]} /><meshStandardMaterial color="#f97316" /></mesh>
          <group ref={elbowRef} position={[0,0.95,0]}>
            <mesh position={[0,0.32,0]} castShadow><boxGeometry args={[0.16,0.66,0.16]} /><meshStandardMaterial color="#94a3b8" metalness={0.65} /></mesh>
            <mesh position={[0,0.65,0]} castShadow><sphereGeometry args={[0.13,20,16]} /><meshStandardMaterial color="#f97316" /></mesh>
            <group ref={wristRef} position={[0,0.65,0]}>
              <mesh position={[0,0.18,0]} castShadow><boxGeometry args={[0.12,0.36,0.12]} /><meshStandardMaterial color="#cbd5e1" metalness={0.7} /></mesh>
              <mesh position={[0,0.38,0]} castShadow><boxGeometry args={[0.28,0.1,0.24]} /><meshStandardMaterial color="#475569" metalness={0.5} /></mesh>
              <mesh position={[-0.105,0.51,0]} castShadow><boxGeometry args={[0.055,0.2,0.07]} /><meshStandardMaterial color="#f97316" /></mesh>
              <mesh position={[0.105,0.51,0]} castShadow><boxGeometry args={[0.055,0.2,0.07]} /><meshStandardMaterial color="#f97316" /></mesh>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}

// Isolate the renderer hook import so the scene stays in one feature module.
function requireFiber() {
  return { useFrame: fiberUseFrame };
}
import { useFrame as fiberUseFrame, Canvas, ThreeEvent } from '@react-three/fiber';
import { Grid, OrbitControls, ContactShadows, Environment } from '@react-three/drei';

function SceneObjectMesh({ item, selected, onSelect, onMove }: {
  item: SceneObject; selected: boolean; onSelect: () => void; onMove: (x:number,z:number) => void;
}) {
  const ref = useRef<THREE.Mesh>(null);
  const shape = item.kind === 'sphere'
    ? <sphereGeometry args={[item.size * 0.48, 24, 16]} />
    : item.kind === 'cylinder'
      ? <cylinderGeometry args={[item.size * 0.42, item.size * 0.42, item.size, 24]} />
      : <boxGeometry args={[item.size, item.size, item.size]} />;
  return <mesh ref={ref} position={[item.x, item.kind === 'sphere' ? item.size * 0.48 : item.size * 0.5, item.z]} castShadow receiveShadow onClick={(event) => { event.stopPropagation(); onSelect(); }} onPointerUp={(event) => { if (event.buttons === 0 && event.object.userData.dragging) { const point = event.point; onMove(clamp(point.x,-3.4,3.4),clamp(point.z,-2.3,2.3)); event.object.userData.dragging = false; } }} onPointerDown={(event) => { event.stopPropagation(); onSelect(); event.object.userData.dragging = true; }}>
    {shape}
    <meshStandardMaterial color={item.color} roughness={0.55} metalness={0.08} emissive={selected ? item.color : '#000000'} emissiveIntensity={selected ? 0.12 : 0} />
  </mesh>;
}

function WorkbenchScene({ objects, selectedId, onSelect, onMove, angles, gripper, playing }: {
  objects: SceneObject[]; selectedId: number | null; onSelect: (id:number) => void; onMove: (id:number,x:number,z:number) => void;
  angles: number[]; gripper: number; playing: boolean;
}) {
  const time = useRef(0);
  const { useFrame } = requireFiber();
  useFrame((_, delta) => { if (playing) time.current += Math.min(delta,0.04); });
  return <Canvas shadows camera={{ position:[6,5.2,7], fov:42 }} dpr={[1,1.5]}>
    <color attach="background" args={['#111827']} />
    <ambientLight intensity={0.65} />
    <directionalLight position={[5,8,5]} intensity={2.2} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
    <Environment preset="city" />
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,-0.02,0]} receiveShadow><planeGeometry args={[12,9]} /><meshStandardMaterial color="#1e293b" roughness={0.8} /></mesh>
    <Grid args={[12,9]} position={[0,0.005,0]} cellSize={0.5} cellThickness={0.6} sectionSize={2} sectionThickness={1.2} cellColor="#475569" sectionColor="#64748b" fadeDistance={18} infiniteGrid />
    <mesh position={[0,0.12,-3.25]} castShadow><boxGeometry args={[7,0.24,0.35]} /><meshStandardMaterial color="#475569" /></mesh>
    <RobotArm baseAngle={angles[0]} shoulderAngle={angles[1]} elbowAngle={angles[2]} wristAngle={angles[3]} gripper={gripper} onTarget={() => undefined} />
    {objects.map((item) => <SceneObjectMesh key={item.id} item={item} selected={selectedId === item.id} onSelect={() => onSelect(item.id)} onMove={(x,z) => onMove(item.id,x,z)} />)}
    <ContactShadows position={[0,0.01,0]} opacity={0.35} scale={12} blur={2.5} far={4} />
    <OrbitControls makeDefault target={[0,1,0]} maxPolarAngle={Math.PI/2.03} minDistance={4} maxDistance={14} />
  </Canvas>;
}

export default function PhysicalAIPlayground() {
  const [objects, setObjects] = useState<SceneObject[]>([
    {id:1,kind:'cube',color:'#f97316',x:1.7,z:0.4,size:0.55},
    {id:2,kind:'cube',color:'#38bdf8',x:2.5,z:-0.35,size:0.55},
    {id:3,kind:'cylinder',color:'#a78bfa',x:1.8,z:-1.25,size:0.58},
  ]);
  const [selectedId,setSelectedId] = useState<number|null>(1);
  const [angles,setAngles] = useState([0,28,-52,24]);
  const [gripper,setGripper] = useState(70);
  const [playing,setPlaying] = useState(false);
  const [nextId,setNextId] = useState(4);
  const [notice,setNotice] = useState('Workspace ready · Browser simulation');
  const selected = objects.find((o) => o.id === selectedId) ?? null;
  const angleNames = ['Base','Shoulder','Elbow','Wrist'];
  const addObject = (kind:ObjectKind) => {
    const item = {id:nextId,kind,color:COLORS[(nextId-1)%COLORS.length],x:1.6,z:0.8,size:kind==='sphere'?0.55:0.6};
    setObjects((prev) => [...prev,item]); setSelectedId(nextId); setNextId((v)=>v+1); setNotice(`${kind} added to scene`);
  };
  const updateObject = (patch:Partial<SceneObject>) => { if(selectedId!==null) setObjects((prev)=>prev.map((item)=>item.id===selectedId?{...item,...patch}:item)); };
  const removeObject = () => { if(selectedId===null)return; setObjects((prev)=>prev.filter((o)=>o.id!==selectedId)); setSelectedId(null); setNotice('Object removed'); };
  const reset = () => { setObjects([{id:1,kind:'cube',color:'#f97316',x:1.7,z:0.4,size:0.55},{id:2,kind:'cube',color:'#38bdf8',x:2.5,z:-0.35,size:0.55},{id:3,kind:'cylinder',color:'#a78bfa',x:1.8,z:-1.25,size:0.58}]); setNextId(4); setSelectedId(1); setAngles([0,28,-52,24]); setGripper(70); setPlaying(false); setNotice('Scene reset'); };
  const addPreset = () => { setObjects([{id:1,kind:'cube',color:'#f97316',x:1.7,z:0.4,size:0.55},{id:2,kind:'cube',color:'#38bdf8',x:2.5,z:-0.35,size:0.55},{id:3,kind:'cylinder',color:'#a78bfa',x:1.8,z:-1.25,size:0.58}]); setSelectedId(1); setNextId(4); setNotice('Tabletop pick-and-place scene loaded'); };
  const runDemo = () => { setPlaying(true); setAngles([0,42,-73,32]); setNotice('Demo pose loaded · Adjust joints to explore'); };
  const saveScene = () => { const payload={schema:'physical-ai-studio-scene/v1',createdAt:new Date().toISOString(),robot:{model:'educational-4-axis-arm',jointAngles:angles,gripper},objects}; const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='physical-ai-scene.json'; a.click(); URL.revokeObjectURL(url); setNotice('Scene configuration exported'); };
  const controls = useMemo(()=>angles.map((value,index)=><label key={angleNames[index]} className="block"><span className="mb-1 flex justify-between text-xs text-slate-400"><span>{angleNames[index]}</span><span className="font-mono text-slate-200">{Math.round(value)}°</span></span><input aria-label={`${angleNames[index]} joint angle`} type="range" min={index===0?-180:-120} max={index===0?180:120} value={value} onChange={(event)=>setAngles((prev)=>prev.map((v,i)=>i===index?Number(event.target.value):v))} className="w-full accent-orange-400" /></label>),[angles]);
  return <main className="mx-auto w-full max-w-[1500px] px-3 py-6 text-slate-100 sm:px-6">
    <section className="mb-5 flex flex-wrap items-end justify-between gap-4">
      <div><div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.25em] text-orange-400"><span className="h-2 w-2 rounded-full bg-emerald-400" />Physical AI / Browser Lab</div><h1 className="mt-2 text-4xl sm:text-5xl">Studio<span className="text-slate-500">.</span></h1><p className="mt-2 max-w-2xl text-sm text-slate-400">A small robotics sandbox to build a scene, pose a virtual arm and experiment with simple pick-and-place concepts.</p></div>
      <div className="flex flex-wrap gap-2"><button onClick={saveScene} className="flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs hover:bg-slate-800"><Save size={14}/> Export scene</button><button onClick={reset} className="flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs hover:bg-slate-800"><RotateCcw size={14}/> Reset</button></div>
    </section>
    <section className="grid gap-3 xl:grid-cols-[190px_minmax(0,1fr)_270px]">
      <aside className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/80 p-3">
        <div className="flex items-center gap-2 text-xs font-semibold"><Plus size={15} className="text-orange-400"/> Add to scene</div>
        <p className="text-[10px] text-slate-500">OBJECTS</p>
        {(['cube','sphere','cylinder'] as ObjectKind[]).map((kind)=><button key={kind} onClick={()=>addObject(kind)} className="flex w-full items-center gap-2 rounded-lg border border-slate-800 px-3 py-2.5 text-left text-xs capitalize hover:border-orange-400/50 hover:bg-slate-800"><Box size={14} className="text-slate-400"/>{kind}<Plus size={13} className="ml-auto text-slate-500"/></button>)}
        <div className="border-t border-slate-800 pt-3"><p className="mb-2 text-[10px] text-slate-500">ROBOT</p><div className="rounded-lg border border-orange-400/30 bg-orange-400/5 p-3"><div className="text-xs font-medium">4-axis arm</div><div className="mt-1 text-[10px] text-slate-500">Educational procedural model</div><span className="mt-2 inline-block rounded bg-emerald-400/10 px-2 py-1 text-[9px] text-emerald-300">In scene</span></div></div>
        <button onClick={addPreset} className="w-full rounded-lg border border-slate-800 px-3 py-2.5 text-xs hover:bg-slate-800">Load tabletop preset</button>
        <div className="rounded-lg bg-slate-950/70 p-3 text-[10px] leading-5 text-slate-500">Tip: select an object to edit its colour, size and position. Dragging in the viewport is supported on desktop.</div>
      </aside>
      <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-4 py-3"><div className="flex items-center gap-2 text-xs"><Activity size={14} className="text-emerald-400"/><span>Scene viewport</span><span className="rounded bg-slate-800 px-2 py-0.5 text-[9px] text-slate-400">SIMULATED</span></div><div className="flex gap-2"><button onClick={()=>setPlaying((v)=>!v)} className="flex items-center gap-1.5 rounded-md bg-orange-500 px-3 py-2 text-[10px] font-semibold text-slate-950 hover:bg-orange-400">{playing?<Pause size={12}/>:<Play size={12}/>} {playing?'Pause':'Play'}</button><button onClick={()=>setAngles([0,28,-52,24])} className="rounded-md border border-slate-700 px-3 py-2 text-[10px] hover:bg-slate-800">Home pose</button></div></div>
        <div className="h-[420px] w-full sm:h-[540px]"><WorkbenchScene objects={objects} selectedId={selectedId} onSelect={setSelectedId} onMove={(id,x,z)=>setObjects((prev)=>prev.map((o)=>o.id===id?{...o,x,z}:o))} angles={angles} gripper={gripper} playing={playing}/></div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 px-4 py-3 text-[10px] text-slate-500"><span aria-live="polite">{notice}</span><span>{objects.length} scene objects · 4 controlled joints</span></div>
      </div>
      <aside className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/80 p-4">
        <div className="flex items-center gap-2 text-xs font-semibold"><Settings2 size={15} className="text-orange-400"/> Inspector</div>
        <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3"><div className="mb-3 flex items-center justify-between"><span className="text-[10px] uppercase tracking-wider text-slate-500">Robot joints</span><span className="text-[9px] text-emerald-300">READY</span></div><div className="space-y-4">{controls}</div></div>
        <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3"><div className="mb-3 text-[10px] uppercase tracking-wider text-slate-500">Gripper</div><div className="flex justify-between text-xs"><span>Opening</span><span>{gripper}%</span></div><input type="range" min="0" max="100" value={gripper} onChange={(e)=>setGripper(Number(e.target.value))} className="mt-2 w-full accent-orange-400"/><div className="mt-2 flex gap-2"><button onClick={()=>setGripper(0)} className="flex-1 rounded border border-slate-700 py-2 text-[10px] hover:bg-slate-800">Close</button><button onClick={()=>setGripper(100)} className="flex-1 rounded border border-slate-700 py-2 text-[10px] hover:bg-slate-800">Open</button></div></div>
        {selected?<div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3"><div className="mb-3 flex items-center justify-between"><span className="text-[10px] uppercase tracking-wider text-slate-500">Selected {selected.kind}</span><button aria-label="Remove object" onClick={removeObject} className="text-slate-500 hover:text-red-400"><Trash2 size={14}/></button></div><label className="block text-[10px] text-slate-400">Colour<input type="color" value={selected.color} onChange={(e)=>updateObject({color:e.target.value})} className="mt-1 h-8 w-full cursor-pointer rounded border border-slate-700 bg-transparent"/></label><label className="mt-3 block text-[10px] text-slate-400">Size · {selected.size.toFixed(2)} m<input type="range" min="0.25" max="1" step="0.05" value={selected.size} onChange={(e)=>updateObject({size:Number(e.target.value)})} className="mt-1 w-full accent-orange-400"/></label><div className="mt-3 grid grid-cols-2 gap-2"><label className="text-[10px] text-slate-400">X<input type="number" min="-3.4" max="3.4" step="0.1" value={selected.x} onChange={(e)=>updateObject({x:clamp(Number(e.target.value)||0,-3.4,3.4)})} className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100"/></label><label className="text-[10px] text-slate-400">Z<input type="number" min="-2.3" max="2.3" step="0.1" value={selected.z} onChange={(e)=>updateObject({z:clamp(Number(e.target.value)||0,-2.3,2.3)})} className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-slate-100"/></label></div></div>:<div className="rounded-lg border border-dashed border-slate-700 p-4 text-center text-xs text-slate-500">Select a scene object to inspect it.</div>}
      </aside>
    </section>
    <section className="mt-4 grid gap-3 md:grid-cols-3"><div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4"><div className="flex items-center gap-2 text-xs font-medium"><Hand size={15} className="text-orange-400"/> Webcam hand control</div><p className="mt-2 text-[11px] leading-5 text-slate-500">Planned next: local MediaPipe hand tracking, palm-relative position and pinch-to-grip. Camera access is not requested in this version.</p><span className="mt-3 inline-block rounded bg-slate-800 px-2 py-1 text-[9px] text-slate-400">COMING NEXT</span></div><div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4"><div className="flex items-center gap-2 text-xs font-medium"><Camera size={15} className="text-orange-400"/> Scene physics</div><p className="mt-2 text-[11px] leading-5 text-slate-500">This first slice is an interactive kinematic visualisation. Rigid-body contacts and grasp physics will be added separately.</p><span className="mt-3 inline-block rounded bg-slate-800 px-2 py-1 text-[9px] text-slate-400">KINEMATIC PREVIEW</span></div><div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4"><div className="flex items-center gap-2 text-xs font-medium"><CircleHelp size={15} className="text-orange-400"/> AI & MCP bridge</div><p className="mt-2 text-[11px] leading-5 text-slate-500">Future MCP tools will create objects, set safe joint targets, read state and run approved simulation actions.</p><span className="mt-3 inline-block rounded bg-slate-800 px-2 py-1 text-[9px] text-slate-400">PLANNED</span></div></section>
    <p className="mt-5 text-center text-[10px] text-slate-600">Educational browser prototype · No physical robot is connected · No validated dynamics or collision-based grasping yet.</p>
  </main>;
}
