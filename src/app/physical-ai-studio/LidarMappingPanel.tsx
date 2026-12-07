"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState } from "react";
import { Activity, Cable, ScanLine, Wifi, WifiOff } from "lucide-react";

type Props = { onStatus?: (message: string) => void };
type LaserScan = {
  header?: { frame_id?: string; stamp?: { secs?: number; nsecs?: number } };
  angle_min: number; angle_increment: number; range_min: number; range_max: number;
  ranges: number[];
};
type OccupancyGrid = {
  header?: { frame_id?: string };
  info: { width: number; height: number; resolution: number; origin: { position: { x: number; y: number }; orientation: { z: number; w: number } } };
  data: number[];
};

const importModule = (url: string) => (new Function("u", "return import(u)") as (u: string) => Promise<any>)(url);

export default function LidarMappingPanel({ onStatus }: Props) {
  const [url, setUrl] = useState("ws://localhost:9090");
  const [scanTopic, setScanTopic] = useState("/scan");
  const [mapTopic, setMapTopic] = useState("/map");
  const [connected, setConnected] = useState(false);
  const [scanCount, setScanCount] = useState(0);
  const [mapInfo, setMapInfo] = useState("Waiting for /map");
  const [lastScan, setLastScan] = useState("No scan received");
  const [error, setError] = useState("");
  const rosRef = useRef<any>(null);
  const subscriptionsRef = useRef<any[]>([]);
  const socketRef = useRef<WebSocket | null>(null);

  useEffect(() => () => {
    subscriptionsRef.current.forEach((topic) => topic.unsubscribe?.());
    rosRef.current?.close?.();
    socketRef.current?.close?.();
  }, []);

  const connect = async () => {
    setError("");
    try {
      const ROSLIB = await importModule("https://cdn.jsdelivr.net/npm/roslib@1.4.1/build/roslib.esm.js");
      const ros = new ROSLIB.Ros({ url: url.trim() });
      rosRef.current = ros;
      ros.on("connection", () => {
        setConnected(true);
        setError("");
        onStatus?.("Connected to ROS bridge · subscribing to LaserScan and OccupancyGrid");
        const scan = new ROSLIB.Topic({ ros, name: scanTopic, messageType: "sensor_msgs/msg/LaserScan", throttle_rate: 50, queue_length: 1 });
        const map = new ROSLIB.Topic({ ros, name: mapTopic, messageType: "nav_msgs/msg/OccupancyGrid", throttle_rate: 500, queue_length: 1 });
        const tf = new ROSLIB.Topic({ ros, name: "/tf", messageType: "tf2_msgs/msg/TFMessage", throttle_rate: 30, queue_length: 1 });
        const tfStatic = new ROSLIB.Topic({ ros, name: "/tf_static", messageType: "tf2_msgs/msg/TFMessage", throttle_rate: 0, queue_length: 1 });
        scan.subscribe((message: LaserScan) => {
          window.dispatchEvent(new CustomEvent("physical-ai-laser-scan", { detail: message }));
          setScanCount((value) => value + 1);
          setLastScan(`${message.ranges?.length ?? 0} rays · ${message.header?.frame_id ?? "unknown frame"}`);
        });
        const publishTf = (message: { transforms?: unknown[] }) => {
          window.dispatchEvent(new CustomEvent("physical-ai-tf", { detail: message.transforms ?? [] }));
        };
        tf.subscribe(publishTf);
        tfStatic.subscribe(publishTf);
        map.subscribe((message: OccupancyGrid) => {
          window.dispatchEvent(new CustomEvent("physical-ai-occupancy-grid", { detail: message }));
          setMapInfo(`${message.info.width} × ${message.info.height} · ${message.info.resolution.toFixed(3)} m/cell · ${message.header?.frame_id ?? "map"}`);
        });
        subscriptionsRef.current = [scan, map, tf, tfStatic];
      });
      ros.on("error", (cause: unknown) => {
        setError(cause instanceof Error ? cause.message : "ROS bridge connection error");
        onStatus?.("ROS bridge error");
      });
      ros.on("close", () => {
        setConnected(false);
        onStatus?.("ROS bridge disconnected");
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    }
  };

  const disconnect = () => {
    subscriptionsRef.current.forEach((topic) => topic.unsubscribe?.());
    subscriptionsRef.current = [];
    rosRef.current?.close?.();
    rosRef.current = null;
    socketRef.current?.close?.();
    socketRef.current = null;
    setConnected(false);
    setScanCount(0);
    setLastScan("No scan received");
    onStatus?.("ROS bridge disconnected");
  };

  const inputClass = "w-full rounded-md border border-slate-700 bg-slate-950 px-2 py-2 text-[10px] text-slate-100";
  return (
    <section className="studio-card rounded-lg border border-cyan-500/20 bg-slate-950/70 p-3">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-widest text-slate-100"><ScanLine size={14} className="text-cyan-400"/> LiDAR mapping</div>
        <span className={`flex items-center gap-1 rounded-full px-2 py-1 text-[9px] ${connected ? "bg-emerald-500/15 text-emerald-300" : "bg-slate-800 text-slate-400"}`}>
          {connected ? <Wifi size={10}/> : <WifiOff size={10}/>} {connected ? "LIVE ROS" : "OFFLINE"}
        </span>
      </div>
      <label className="mb-2 block text-[9px] text-slate-400">ROS bridge WebSocket URL<input className={inputClass + " mt-1"} value={url} onChange={(event) => setUrl(event.target.value)} placeholder="ws://localhost:9090" disabled={connected}/></label>
      <div className="mb-2 grid grid-cols-2 gap-2">
        <label className="block text-[9px] text-slate-400">LaserScan topic<input className={inputClass + " mt-1"} value={scanTopic} onChange={(event) => setScanTopic(event.target.value)} disabled={connected}/></label>
        <label className="block text-[9px] text-slate-400">Map topic<input className={inputClass + " mt-1"} value={mapTopic} onChange={(event) => setMapTopic(event.target.value)} disabled={connected}/></label>
      </div>
      <button onClick={connected ? disconnect : connect} className={`flex w-full items-center justify-center gap-2 rounded-md px-3 py-2 text-[10px] font-semibold ${connected ? "border border-slate-700 text-slate-300" : "bg-cyan-500 text-slate-950 hover:bg-cyan-400"}`}>
        {connected ? <WifiOff size={12}/> : <Cable size={12}/>} {connected ? "Disconnect ROS" : "Connect ROS 2"}
      </button>
      {error && <p role="alert" className="mt-2 break-words rounded bg-red-500/10 p-2 text-[9px] leading-4 text-red-300">{error}</p>}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-md border border-slate-800 p-2"><div className="text-[9px] text-slate-500">Scan messages</div><div className="mt-1 text-sm font-semibold text-cyan-300">{scanCount}</div><div className="text-[9px] text-slate-500">{lastScan}</div></div>
        <div className="rounded-md border border-slate-800 p-2"><div className="text-[9px] text-slate-500">Occupancy map</div><div className="mt-1 text-[10px] text-emerald-300">{mapInfo}</div></div>
      </div>
      <p className="mt-3 flex gap-2 text-[9px] leading-4 text-slate-500"><Activity size={12} className="mt-0.5 shrink-0 text-cyan-400"/> Live view consumes /scan, /map and /tf. SLAM estimation runs in ROS 2 (for example, slam_toolbox).</p>
    </section>
  );
}
