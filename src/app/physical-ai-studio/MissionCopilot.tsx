"use client";

import { useState } from "react";
import { Bot, Sparkles, ArrowRight, ShieldCheck, LoaderCircle, PlayCircle } from "lucide-react";

type Mission = {
  title: string;
  summary: string;
  steps: string[];
  safetyChecks: string[];
  difficulty: "Beginner" | "Intermediate" | "Advanced";
};

const demoMission: Mission = {
  title: "Pick, transfer & place",
  summary: "A tabletop robot arm identifies a target object, approaches it, grasps it, transfers it to a drop zone and verifies release.",
  steps: [
    "Observe the workspace and locate the target object and drop zone.",
    "Move the end effector to a collision-free pre-grasp pose.",
    "Descend slowly, close the gripper and verify a stable grasp.",
    "Lift vertically, transfer above the work surface and align with the drop zone.",
    "Lower the object, open the gripper and retreat to a safe pose.",
  ],
  safetyChecks: [
    "Confirm the target and drop zone are inside the reachable workspace.",
    "Check for obstacles and keep a clearance margin around the arm.",
    "Limit speed near the object; stop if tracking or grasp confidence is low.",
  ],
  difficulty: "Intermediate",
};

const suggestions = [
  "Plan a pick-and-place task for the orange cube.",
  "How should a rover inspect an unknown room?",
  "Create a safe sequence to sort objects by colour.",
];

export default function MissionCopilot({ onLoadDemo }: { onLoadDemo: () => void }) {
  const [prompt, setPrompt] = useState(suggestions[0]);
  const [mission, setMission] = useState<Mission | null>(null);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"ai" | "demo" | null>(null);
  const [error, setError] = useState("");

  async function generateMission() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/physical-ai-copilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task: prompt }),
      });
      const result = await response.json();
      if (!response.ok) {
        const diagnostic = [result.error, result.code, result.detail].filter(Boolean).join(" — ");
        throw new Error(diagnostic || (response.status === 503 ? "AI provider is not configured." : `Request failed (HTTP ${response.status}).`));
      }
      setMission(result.mission as Mission);
      setMode("ai");
    } catch (err) {
      setMission(demoMission);
      setMode("demo");
      setError(err instanceof Error ? err.message : "Showing the sample mission instead.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="studio-card rounded-xl border border-orange-400/20 bg-gradient-to-br from-orange-500/10 via-slate-950/80 to-slate-950/80 p-3">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-100"><Sparkles size={15} className="text-orange-400" /> Mission Copilot</div>
        <span className="rounded-full border border-orange-400/30 px-2 py-1 text-[9px] text-orange-300">AI EXTENSION</span>
      </div>
      <p className="mb-3 text-[10px] leading-4 text-slate-400">Describe a robotics task. Get an actionable sequence with safety checks.</p>
      <div className="mb-2 flex flex-wrap gap-1">
        {suggestions.map((item) => <button key={item} onClick={() => setPrompt(item)} className="rounded-md border border-slate-700 px-2 py-1 text-left text-[9px] text-slate-400 hover:border-orange-400/50 hover:text-orange-200">{item}</button>)}
      </div>
      <textarea value={prompt} onChange={(event) => setPrompt(event.target.value)} maxLength={600} rows={3} aria-label="Describe a robotics mission" placeholder="e.g. Pick the blue cube and place it beside the cylinder..." className="w-full resize-y rounded-lg border border-slate-700 bg-slate-950/80 p-2 text-xs text-slate-100 outline-none placeholder:text-slate-600 focus:border-orange-400" />
      <button onClick={generateMission} disabled={loading || !prompt.trim()} className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-orange-500 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-60">
        {loading ? <LoaderCircle size={14} className="animate-spin" /> : <Bot size={14} />} {loading ? "Planning mission..." : "Generate mission"} <ArrowRight size={13} />
      </button>
      {error && <p role="status" className="mt-2 text-[10px] leading-4 text-amber-300">{error}</p>}
      {mission && <div className="mt-3 rounded-lg border border-slate-700 bg-slate-950/80 p-3">
        <div className="mb-2 flex items-center justify-between gap-2"><h3 className="text-xs font-semibold text-slate-100">{mission.title}</h3><span className="text-[9px] text-emerald-300">{mode === "ai" ? "AI generated" : "Sample plan"}</span></div>
        <p className="mb-3 text-[10px] leading-4 text-slate-400">{mission.summary}</p>
        <div className="mb-2 text-[9px] font-semibold uppercase tracking-wider text-slate-500">Mission sequence · {mission.difficulty}</div>
        <ol className="space-y-2">{mission.steps.map((step, index) => <li key={step} className="flex gap-2 text-[10px] leading-4 text-slate-300"><span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-orange-500/15 text-[9px] text-orange-300">{index + 1}</span>{step}</li>)}</ol>
        <div className="mt-3 border-t border-slate-800 pt-3"><div className="mb-2 flex items-center gap-1 text-[9px] font-semibold uppercase tracking-wider text-emerald-300"><ShieldCheck size={12} /> Safety checklist</div><ul className="space-y-1">{mission.safetyChecks.map((check) => <li key={check} className="text-[10px] leading-4 text-slate-400">• {check}</li>)}</ul></div>
        <button onClick={onLoadDemo} className="mt-3 flex w-full items-center justify-center gap-2 rounded-md border border-orange-400/30 px-3 py-2 text-[10px] text-orange-200 hover:bg-orange-500/10"><PlayCircle size={13} /> Load sample pick-and-place scene</button>
        <p className="mt-2 text-[9px] leading-4 text-slate-500">Planning aid only: this does not execute robot motion or validate reachability, collisions or hardware safety.</p>
      </div>}
    </section>
  );
}
