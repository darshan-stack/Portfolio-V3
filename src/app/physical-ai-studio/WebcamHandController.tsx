"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, CameraOff, Hand, LoaderCircle, ShieldCheck } from "lucide-react";

type HandControl = { x: number; y: number; pinch: boolean };
type Props = { onHandUpdate: (value: HandControl | null) => void };

const importModule = (url: string) =>
  (new Function("u", "return import(u)") as (u: string) => Promise<any>)(url);

const MEDIAPIPE_VERSION = "0.10.14";
const WASM_ROOT = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/wasm`;
const HAND_MODEL =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";

export default function WebcamHandController({ onHandUpdate }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const landmarkerRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const frameRef = useRef(0);
  const lastVideoTimeRef = useRef(-1);
  const lastEmitRef = useRef(0);
  const callbackRef = useRef(onHandUpdate);
  callbackRef.current = onHandUpdate;

  const [active, setActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("Camera off");
  const [error, setError] = useState("");

  const stop = useCallback(() => {
    cancelAnimationFrame(frameRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    landmarkerRef.current?.close?.();
    landmarkerRef.current = null;
    const canvas = overlayRef.current;
    const context = canvas?.getContext("2d");
    if (canvas && context) context.clearRect(0, 0, canvas.width, canvas.height);
    callbackRef.current(null);
    setActive(false);
    setLoading(false);
    setStatus("Camera off");
  }, []);

  const start = useCallback(async () => {
    setError("");
    setLoading(true);
    setStatus("Requesting camera permission…");
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Camera access requires HTTPS or localhost in a supported browser.");
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
      });
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) throw new Error("Camera preview is not ready.");
      video.srcObject = stream;
      await video.play();

      setStatus("Loading hand-tracking model…");
      const vision = await importModule(
        `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/vision_bundle.mjs`,
      );
      const fileset = await vision.FilesetResolver.forVisionTasks(WASM_ROOT);
      const landmarker = await vision.HandLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: HAND_MODEL, delegate: "GPU" },
        runningMode: "VIDEO",
        numHands: 1,
        minHandDetectionConfidence: 0.6,
        minHandPresenceConfidence: 0.6,
        minTrackingConfidence: 0.55,
      }).catch(() =>
        vision.HandLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: HAND_MODEL, delegate: "CPU" },
          runningMode: "VIDEO",
          numHands: 1,
          minHandDetectionConfidence: 0.6,
          minHandPresenceConfidence: 0.6,
          minTrackingConfidence: 0.55,
        }),
      );
      landmarkerRef.current = landmarker;
      setActive(true);
      setStatus("Show one hand to the camera");

      const loop = () => {
        const currentVideo = videoRef.current;
        const canvas = overlayRef.current;
        const tracker = landmarkerRef.current;
        if (!currentVideo || !canvas || !tracker || currentVideo.readyState < 2) {
          frameRef.current = requestAnimationFrame(loop);
          return;
        }
        const width = currentVideo.videoWidth;
        const height = currentVideo.videoHeight;
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width;
          canvas.height = height;
        }
        const context = canvas.getContext("2d");
        if (context) context.clearRect(0, 0, width, height);

        if (currentVideo.currentTime !== lastVideoTimeRef.current) {
          const result = tracker.detectForVideo(currentVideo, performance.now());
          lastVideoTimeRef.current = currentVideo.currentTime;
          const landmarks = result.landmarks?.[0];
          if (landmarks?.length >= 21) {
            const thumb = landmarks[4];
            const index = landmarks[8];
            const palm = landmarks[9];
            const pinchDistance = Math.hypot(thumb.x - index.x, thumb.y - index.y);
            const pinch = pinchDistance < 0.055;
            const now = performance.now();
            if (now - lastEmitRef.current > 45) {
              callbackRef.current({
                x: Math.max(0, Math.min(1, 1 - palm.x)),
                y: Math.max(0, Math.min(1, palm.y)),
                pinch,
              });
              lastEmitRef.current = now;
            }
            setStatus(pinch ? "Pinch detected · gripper closed" : "Hand tracked · move to position");
            if (context) {
              context.strokeStyle = pinch ? "#fb923c" : "#34d399";
              context.fillStyle = context.strokeStyle;
              context.lineWidth = Math.max(2, width / 240);
              const links = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
              context.beginPath();
              for (const [a,b] of links) {
                context.moveTo(landmarks[a].x * width, landmarks[a].y * height);
                context.lineTo(landmarks[b].x * width, landmarks[b].y * height);
              }
              context.stroke();
              for (const point of landmarks) {
                context.beginPath();
                context.arc(point.x * width, point.y * height, Math.max(2.5, width / 180), 0, Math.PI * 2);
                context.fill();
              }
            }
          } else {
            callbackRef.current(null);
            setStatus("No hand detected · show your hand");
          }
        }
        frameRef.current = requestAnimationFrame(loop);
      };
      frameRef.current = requestAnimationFrame(loop);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : String(cause);
      setError(message);
      setStatus("Camera setup failed");
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setActive(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => () => {
    cancelAnimationFrame(frameRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
    landmarkerRef.current?.close?.();
  }, []);

  return (
    <section className="studio-card rounded-lg border border-slate-800 bg-slate-950/60 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-widest">
          <Hand size={14} className="text-orange-400" /> Webcam arm control
        </div>
        <span className={`rounded-full px-2 py-1 text-[9px] ${active ? "bg-emerald-500/15 text-emerald-400" : "bg-slate-800 text-slate-400"}`}>
          {active ? "LIVE" : "OFF"}
        </span>
      </div>
      <div className="relative aspect-video overflow-hidden rounded-md bg-black">
        <video ref={videoRef} muted playsInline className="h-full w-full -scale-x-100 object-cover" />
        <canvas ref={overlayRef} className="pointer-events-none absolute inset-0 h-full w-full -scale-x-100" />
        {!active && <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-slate-400"><CameraOff size={22}/><span className="text-[10px]">Camera preview is off</span></div>}
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        <p aria-live="polite" className="min-w-0 text-[10px] text-slate-400">{status}</p>
        <button
          onClick={active ? stop : start}
          disabled={loading}
          className="flex shrink-0 items-center gap-1.5 rounded-md bg-orange-500 px-3 py-2 text-[10px] font-semibold text-white hover:bg-orange-400 disabled:opacity-60"
        >
          {loading ? <LoaderCircle size={12} className="animate-spin"/> : active ? <CameraOff size={12}/> : <Camera size={12}/>}
          {loading ? "Starting…" : active ? "Stop camera" : "Enable webcam"}
        </button>
      </div>
      {error && <p role="alert" className="mt-2 rounded-md bg-red-500/10 p-2 text-[10px] leading-4 text-red-300">{error}</p>}
      <div className="mt-3 flex gap-2 rounded-md border border-emerald-500/20 bg-emerald-500/5 p-2 text-[10px] leading-4 text-emerald-300">
        <ShieldCheck size={14} className="mt-0.5 shrink-0"/>
        Camera frames and hand landmarks are processed locally in this browser session. Nothing is recorded or uploaded by this feature.
      </div>
      <div className="mt-3 text-[10px] leading-5 text-slate-400">
        HOW TO PICK & PLACE\n1. Click Enable webcam and allow camera access.\n2. Show one hand clearly in the camera preview.\n3. Move your palm to steer the pick target in the 3D scene.\n4. Move the target close to an object, then pinch thumb + index finger to grab it.\n5. Keep pinching while moving; release to place the object.\nTip: use bright, even lighting and keep your hand inside the camera frame.
      </div>
    </section>
  );
}
