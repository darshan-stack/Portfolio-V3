"use client";

import { useEffect, useRef, useState } from "react";
import { Cable, Radio, Wifi, WifiOff } from "lucide-react";

type Scan = { angle_min: number; angle_increment: number; range_min: number; range_max: number; ranges: number[]; };
type Grid = { info: { width: number; height: number; resolution: number; origin: { position: { x: number; y: number }; orientation: { z: number; w: number } } }; data: number[]; };

const loadRoslib = (url: string) => (new Function("u", "return import(u)") as (u: string) => Promise<any>)(url);

export default function LabRosLidar() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rosRef = useRef<any>(null);
  const topicsRef = useRef<any[]>([]);
  const scanRef = useRef<Scan | null>(null);
  const mapRef = useRef<Grid | null>(null);
  const [url, setUrl] = useState("ws://localhost:9090");
  const [connected, setConnected] = useState(false);
  const [scanCount, setScanCount] = useState(0);
  const [mapLabel, setMapLabel] = useState("Waiting for /map");
  const [error, setError] = useState("");
  const [showMap, setShowMap] = useState(true);

  useEffect(() => {
    let frame = 0;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const draw = () => {
      const w = canvas.clientWidth || 800;
      const h = 440;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#07131b"; ctx.fillRect(0, 0, w, h);
      const grid = mapRef.current;
      if (showMap && grid && grid.info.width > 0 && grid.info.height > 0) {
        const { width, height, resolution, origin } = grid.info;
        const scale = Math.min((w * 0.78) / (width * resolution), (h * 0.82) / (height * resolution));
        const ox = w * 0.5 - (origin.position.x + width * resolution / 2) * scale;
        const oy = h * 0.5 + (origin.position.y + height * resolution / 2) * scale;
        const cell = Math.max(1, resolution * scale);
        for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) {
          const value = grid.data[y * width + x] ?? -1;
          if (value < 0) continue;
          ctx.fillStyle = value > 65 ? "#a3b5c2" : value > 20 ? "#526575" : "#123b3d";
          ctx.fillRect(ox + x * cell, oy - (y + 1) * cell, cell + .5, cell + .5);
        }
      }
      const scan = scanRef.current;
      if (scan) {
        const scale = Math.min(w, h) * 0.34 / Math.max(1, scan.range_max);
        const cx = w / 2; const cy = h * 0.55;
        ctx.fillStyle = "#2dd4bf";
        for (let i = 0; i < scan.ranges.length; i += 1) {
          const r = scan.ranges[i];
          if (!Number.isFinite(r) || r < scan.range_min || r > scan.range_max) continue;
          const a = scan.angle_min + i * scan.angle_increment;
          const x = cx + Math.cos(a) * r * scale;
          const y = cy - Math.sin(a) * r * scale;
          ctx.fillRect(x, y, 2, 2);
        }
        ctx.strokeStyle = "rgba(45,212,191,.55)"; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = "rgba(226,232,240,.75)"; ctx.font = "11px monospace";
      ctx.fillText(scan ? "LIVE ROS LASERSCAN" : "WAITING FOR ROS DATA", 16, 22);
      frame = requestAnimationFrame(draw);
    };
    draw();
    const observer = new ResizeObserver(() => { cancelAnimationFrame(frame); draw(); });
    observer.observe(canvas);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); };
  }, [showMap]);

  useEffect(() => () => {
    topicsRef.current.forEach((topic) => topic.unsubscribe?.());
    rosRef.current?.close?.();
  }, []);

  const connect = async () => {
    setError("");
    try {
      const ROSLIB = await loadRoslib("https://cdn.jsdelivr.net/npm/roslib@1.4.1/build/roslib.esm.js");
      const ros = new ROSLIB.Ros({ url: url.trim() });
      rosRef.current = ros;
      ros.on("connection", () => {
        setConnected(true); setError("");
        const scan = new ROSLIB.Topic({ ros, name: "/scan", messageType: "sensor_msgs/msg/LaserScan", throttle_rate: 50, queue_length: 1 });
        const map = new ROSLIB.Topic({ ros, name: "/map", messageType: "nav_msgs/msg/OccupancyGrid", throttle_rate: 500, queue_length: 1 });
        scan.subscribe((message: Scan) => { scanRef.current = message; setScanCount((n) => n + 1); });
        map.subscribe((message: Grid) => { mapRef.current = message; setMapLabel(`${message.info.width} × ${message.info.height} · ${message.info.resolution.toFixed(3)} m/cell`); });
        topicsRef.current = [scan, map];
      });
      ros.on("error", (cause: unknown) => setError(cause instanceof Error ? cause.message : "ROS bridge connection error"));
      ros.on("close", () => setConnected(false));
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); }
  };

  const disconnect = () => {
    topicsRef.current.forEach((topic) => topic.unsubscribe?.()); topicsRef.current = [];
    rosRef.current?.close?.(); rosRef.current = null; setConnected(false); scanRef.current = null; mapRef.current = null; setScanCount(0); setMapLabel("Waiting for /map");
  };

  return <section id="ros-lidar" className="scroll-mt-24 border border-border bg-card p-5 sm:p-7">
    <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
      <div><p className="flex items-center gap-2 text-[10px] uppercase tracking-[.22em] text-muted-foreground"><Radio size={13}/> ROS 2 · live sensor bridge</p><h2 className="mt-2 text-3xl sm:text-4xl">Live LiDAR & occupancy map</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">Connect a running ROS 2 robot or simulator through rosbridge_server. This panel visualizes actual /scan and /map messages received by your browser.</p></div>
      <span className={`inline-flex items-center gap-2 border px-3 py-2 text-[10px] uppercase tracking-wider ${connected ? "border-emerald-500/40 text-emerald-500" : "border-border text-muted-foreground"}`}>{connected ? <Wifi size={12}/> : <WifiOff size={12}/>} {connected ? "Connected" : "Offline"}</span>
    </div>
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_250px]">
      <div className="overflow-hidden border border-slate-800 bg-[#07131b]"><canvas ref={canvasRef} className="block w-full" style={{height:440}} aria-label="Live ROS LiDAR scan and occupancy map"/></div>
      <div className="space-y-3">
        <label className="block text-[10px] uppercase tracking-wider text-muted-foreground">ROS bridge WebSocket URL<input value={url} onChange={(e)=>setUrl(e.target.value)} disabled={connected} className="mt-2 w-full border border-border bg-background px-3 py-2 text-xs normal-case tracking-normal" placeholder="ws://localhost:9090"/></label>
        <button type="button" onClick={connected ? disconnect : connect} className="flex w-full items-center justify-center gap-2 bg-foreground px-3 py-3 text-xs text-background">{connected ? <WifiOff size={13}/> : <Cable size={13}/>} {connected ? "Disconnect" : "Connect ROS 2"}</button>
        <label className="flex items-center justify-between border border-border p-3 text-xs">Show occupancy grid<input type="checkbox" checked={showMap} onChange={(e)=>setShowMap(e.target.checked)} className="accent-emerald-500"/></label>
        <div className="grid grid-cols-2 gap-2"><div className="border border-border p-3"><p className="text-[9px] uppercase text-muted-foreground">Scan frames</p><p className="mt-1 font-mono text-xl">{scanCount}</p></div><div className="border border-border p-3"><p className="text-[9px] uppercase text-muted-foreground">Map size</p><p className="mt-2 text-[10px]">{mapLabel}</p></div></div>
        {error && <p role="alert" className="break-words border border-red-500/30 bg-red-500/5 p-3 text-[10px] leading-5 text-red-500">{error}</p>}
        <p className="text-[10px] leading-5 text-muted-foreground">Topics: /scan, /map. SLAM runs in ROS 2 (e.g. slam_toolbox); this browser panel does not run SLAM itself.</p>
      </div>
    </div>
  </section>;
}
