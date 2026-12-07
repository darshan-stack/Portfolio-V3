'use client';

import { Download, Pause, Play, RotateCcw, ScanLine, SlidersHorizontal } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

type Mode = 'adaptive' | 'uniform';

const WORLD = { width: 800, height: 500 };
const ROBOT = { x: 115, y: 365 };
const FIXED_OBSTACLES = [
  { x: 285, y: 105, width: 92, height: 118 },
  { x: 505, y: 265, width: 150, height: 66 },
  { x: 190, y: 55, width: 54, height: 52 },
];

function rayRectDistance(
  ox: number,
  oy: number,
  dx: number,
  dy: number,
  rect: { x: number; y: number; width: number; height: number },
) {
  const tx1 = (rect.x - ox) / dx;
  const tx2 = (rect.x + rect.width - ox) / dx;
  const ty1 = (rect.y - oy) / dy;
  const ty2 = (rect.y + rect.height - oy) / dy;
  const near = Math.max(Math.min(tx1, tx2), Math.min(ty1, ty2));
  const far = Math.min(Math.max(tx1, tx2), Math.max(ty1, ty2));
  return far >= Math.max(near, 0) ? near >= 0 ? near : far : Infinity;
}

function rayCircleDistance(
  ox: number,
  oy: number,
  dx: number,
  dy: number,
  cx: number,
  cy: number,
  radius: number,
) {
  const lx = cx - ox;
  const ly = cy - oy;
  const projection = lx * dx + ly * dy;
  const discriminant = projection * projection - (lx * lx + ly * ly - radius * radius);
  if (discriminant < 0) return Infinity;
  const near = projection - Math.sqrt(discriminant);
  const far = projection + Math.sqrt(discriminant);
  return near >= 0 ? near : far >= 0 ? far : Infinity;
}

export default function LidarPlayground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<Mode>('adaptive');
  const [density, setDensity] = useState(360);
  const [resolution, setResolution] = useState(0.12);
  const [dynamicObstacle, setDynamicObstacle] = useState(true);
  const [running, setRunning] = useState(true);
  const [scanStats, setScanStats] = useState({ returns: 0, cells: 0, coverage: 0 });
  const [tick, setTick] = useState(0);

  const exportScenario = useCallback(() => {
    const payload = {
      title: 'Physical AI Lab — LiDAR playground scenario',
      type: 'synthetic-visualization',
      generatedAt: new Date().toISOString(),
      parameters: { mode, rayCount: density, mapResolutionMeters: resolution, dynamicObstacle },
      lastFrame: scanStats,
      disclaimer: 'Synthetic educational visualization. These values are not hardware measurements, SLAM accuracy, throughput benchmarks or validated FFEM results.',
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'physical-ai-lab-lidar-scenario.json';
    anchor.click();
    URL.revokeObjectURL(url);
  }, [density, dynamicObstacle, mode, resolution, scanStats]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;

    let frame = 0;
    let animationId = 0;
    let lastStatsUpdate = 0;

    const draw = (time: number) => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const cssWidth = Math.max(rect.width, 1);
      const cssHeight = cssWidth * (WORLD.height / WORLD.width);
      canvas.style.height = `${cssHeight}px`;
      canvas.width = Math.round(cssWidth * ratio);
      canvas.height = Math.round(cssHeight * ratio);
      context.setTransform(canvas.width / WORLD.width, 0, 0, canvas.height / WORLD.height, 0, 0);

      const movingX = 430 + (dynamicObstacle ? Math.sin(time / 1250) * 48 : 0);
      const movingY = 165 + (dynamicObstacle ? Math.cos(time / 1700) * 18 : 0);
      const movingCircle = { x: movingX, y: movingY, radius: 25 };
      const obstacles = FIXED_OBSTACLES;

      context.fillStyle = '#07131b';
      context.fillRect(0, 0, WORLD.width, WORLD.height);

      context.strokeStyle = 'rgba(125, 170, 190, 0.10)';
      context.lineWidth = 1;
      for (let x = 0; x <= WORLD.width; x += 40) {
        context.beginPath(); context.moveTo(x, 0); context.lineTo(x, WORLD.height); context.stroke();
      }
      for (let y = 0; y <= WORLD.height; y += 40) {
        context.beginPath(); context.moveTo(0, y); context.lineTo(WORLD.width, y); context.stroke();
      }

      const range = 610;
      const returns: { x: number; y: number; distance: number }[] = [];
      const cellKeys = new Set<string>();
      const angleStart = -Math.PI * 0.96;
      const angleEnd = Math.PI * 0.96;

      for (let i = 0; i < density; i++) {
        const angle = angleStart + (angleEnd - angleStart) * (i / Math.max(density - 1, 1));
        const dx = Math.cos(angle);
        const dy = Math.sin(angle);
        let distance = range;
        const wallHits = [
          dx > 0 ? (WORLD.width - ROBOT.x) / dx : dx < 0 ? (0 - ROBOT.x) / dx : Infinity,
          dy > 0 ? (WORLD.height - ROBOT.y) / dy : dy < 0 ? (0 - ROBOT.y) / dy : Infinity,
        ].filter((value) => value > 0);
        if (wallHits.length) distance = Math.min(distance, ...wallHits);
        for (const obstacle of obstacles) distance = Math.min(distance, rayRectDistance(ROBOT.x, ROBOT.y, dx, dy, obstacle));
        if (dynamicObstacle) distance = Math.min(distance, rayCircleDistance(ROBOT.x, ROBOT.y, dx, dy, movingCircle.x, movingCircle.y, movingCircle.radius));
        if (!Number.isFinite(distance) || distance > range) continue;

        const px = ROBOT.x + dx * distance;
        const py = ROBOT.y + dy * distance;
        returns.push({ x: px, y: py, distance });
        const metersPerPixel = 0.0125;
        const baseCell = resolution / metersPerPixel;
        const adaptiveCell = mode === 'adaptive' ? baseCell * (0.72 + (distance / range) * 1.9) : baseCell;
        cellKeys.add(`${Math.floor(px / adaptiveCell)}:${Math.floor(py / adaptiveCell)}`);
      }

      // Synthetic scan rays are deliberately faint; returned points carry the stronger visual signal.
      context.strokeStyle = 'rgba(45, 212, 191, 0.09)';
      context.lineWidth = 1;
      for (let i = 0; i < returns.length; i += Math.max(1, Math.floor(density / 90))) {
        context.beginPath(); context.moveTo(ROBOT.x, ROBOT.y); context.lineTo(returns[i].x, returns[i].y); context.stroke();
      }

      if (mode === 'adaptive') {
        context.fillStyle = 'rgba(45, 212, 191, 0.10)';
        for (const point of returns) {
          const cell = Math.max(2, (resolution / 0.0125) * (0.72 + (point.distance / range) * 1.9));
          context.fillRect(Math.floor(point.x / cell) * cell, Math.floor(point.y / cell) * cell, cell, cell);
        }
      }

      for (const obstacle of obstacles) {
        context.fillStyle = '#263d4b';
        context.strokeStyle = '#7c9aaa';
        context.lineWidth = 1.5;
        context.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
        context.strokeRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
      }
      if (dynamicObstacle) {
        context.fillStyle = 'rgba(251, 146, 60, 0.18)';
        context.strokeStyle = '#fb923c';
        context.lineWidth = 2;
        context.beginPath(); context.arc(movingCircle.x, movingCircle.y, movingCircle.radius + 8, 0, Math.PI * 2); context.fill(); context.stroke();
        context.fillStyle = '#fb923c';
        context.beginPath(); context.arc(movingCircle.x, movingCircle.y, movingCircle.radius, 0, Math.PI * 2); context.fill();
      }

      for (const point of returns) {
        const normalized = point.distance / range;
        context.fillStyle = normalized < 0.35 ? '#5eead4' : normalized < 0.7 ? '#a3e635' : '#fbbf24';
        const radius = mode === 'adaptive' ? Math.max(1.2, 2.5 - normalized * 0.8) : 1.8;
        context.beginPath(); context.arc(point.x, point.y, radius, 0, Math.PI * 2); context.fill();
      }

      // Robot pose and heading marker.
      context.fillStyle = '#e2e8f0';
      context.beginPath(); context.arc(ROBOT.x, ROBOT.y, 11, 0, Math.PI * 2); context.fill();
      context.strokeStyle = '#5eead4'; context.lineWidth = 2;
      context.beginPath(); context.arc(ROBOT.x, ROBOT.y, 17, 0, Math.PI * 2); context.stroke();
      context.beginPath(); context.moveTo(ROBOT.x, ROBOT.y); context.lineTo(ROBOT.x + 25, ROBOT.y - 4); context.stroke();

      context.fillStyle = 'rgba(226, 232, 240, 0.7)';
      context.font = '11px monospace';
      context.fillText('ROVER / SENSOR ORIGIN', ROBOT.x - 5, ROBOT.y + 34);
      context.fillText(`SYNTHETIC SCAN · ${mode.toUpperCase()}`, 18, 24);
      context.fillText(`RANGE ${(range * 0.0125).toFixed(1)} m`, WORLD.width - 115, 24);

      if (time - lastStatsUpdate > 180) {
        setScanStats({ returns: returns.length, cells: cellKeys.size, coverage: Math.round((returns.length / density) * 100) });
        lastStatsUpdate = time;
      }
      frame += 1;
      if (running && dynamicObstacle) animationId = window.requestAnimationFrame(draw);
    };

    const resizeObserver = new ResizeObserver(() => draw(performance.now()));
    resizeObserver.observe(canvas);
    draw(performance.now());
    if (running && dynamicObstacle) animationId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(animationId);
      resizeObserver.disconnect();
      frame = 0;
    };
  }, [density, dynamicObstacle, mode, resolution, running, tick]);

  const reset = () => {
    setDensity(360);
    setResolution(0.12);
    setMode('adaptive');
    setDynamicObstacle(true);
    setRunning(true);
    setTick((value) => value + 1);
  };

  return (
    <section id="lidar-playground" className="scroll-mt-24 border-y border-border py-16">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-muted-foreground"><ScanLine size={14} /> Interactive experiment / 01</p>
          <h2 className="mt-3 text-4xl sm:text-5xl">LiDAR playground</h2>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-muted-foreground">Change scan density, map resolution and scene dynamics. Compare a uniform grid with a distance-adaptive visualization and inspect how the synthetic point cloud changes.</p>
        </div>
        <span className="border border-amber-500/40 px-3 py-2 text-[10px] uppercase tracking-widest text-amber-600 dark:text-amber-300">Synthetic simulation · not benchmark data</span>
      </div>

      <div className="overflow-hidden border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
          <div className="flex items-center gap-2 text-xs"><span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />Scene preview <span className="text-muted-foreground">/ top-down ray casting</span></div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setRunning((value) => !value)} className="inline-flex items-center gap-2 border border-border px-3 py-2 text-xs hover:bg-muted" aria-label={running ? 'Pause simulation' : 'Play simulation'}>{running ? <Pause size={14} /> : <Play size={14} />}{running ? 'Pause' : 'Play'}</button>
            <button type="button" onClick={reset} className="inline-flex items-center gap-2 border border-border px-3 py-2 text-xs hover:bg-muted"><RotateCcw size={14} />Reset</button>
            <button type="button" onClick={exportScenario} className="inline-flex items-center gap-2 border border-border px-3 py-2 text-xs hover:bg-muted"><Download size={14} />Export scenario</button>
          </div>
        </div>
        <div className="bg-[#07131b] p-2 sm:p-4">
          <canvas ref={canvasRef} className="block h-auto w-full" role="img" aria-label="Synthetic top-down LiDAR point-cloud visualization showing a rover, fixed obstacles and an optional moving obstacle." />
          <div className="flex flex-wrap gap-x-5 gap-y-2 px-2 pt-3 text-[10px] text-slate-300"><span className="flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-teal-300" />Near returns</span><span className="flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-lime-400" />Mid-range</span><span className="flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-amber-400" />Far returns</span><span className="flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-orange-400" />Moving obstacle</span></div>
        </div>

        <div className="grid gap-6 border-t border-border p-4 sm:p-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-6">
            <div>
              <div className="mb-3 flex items-center justify-between"><label htmlFor="scan-density" className="text-xs uppercase tracking-wider">Scan density</label><output htmlFor="scan-density" className="font-orbitron text-sm">{density} rays</output></div>
              <input id="scan-density" type="range" min="120" max="720" step="30" value={density} onChange={(event) => setDensity(Number(event.target.value))} className="w-full accent-emerald-500" />
              <div className="mt-1 flex justify-between text-[10px] text-muted-foreground"><span>120 / sparse</span><span>720 / dense</span></div>
            </div>
            <div>
              <div className="mb-3 flex items-center justify-between"><label htmlFor="map-resolution" className="text-xs uppercase tracking-wider">Base map resolution</label><output htmlFor="map-resolution" className="font-orbitron text-sm">{resolution.toFixed(2)} m</output></div>
              <input id="map-resolution" type="range" min="0.04" max="0.32" step="0.02" value={resolution} onChange={(event) => setResolution(Number(event.target.value))} className="w-full accent-emerald-500" />
              <div className="mt-1 flex justify-between text-[10px] text-muted-foreground"><span>0.04 m / fine</span><span>0.32 m / coarse</span></div>
            </div>
            <label className="flex cursor-pointer items-center justify-between gap-4 border border-border p-3"><span><span className="block text-xs">Moving obstacle</span><span className="mt-1 block text-[10px] text-muted-foreground">Introduce a dynamic object into the scan.</span></span><input type="checkbox" checked={dynamicObstacle} onChange={(event) => setDynamicObstacle(event.target.checked)} className="h-4 w-4 accent-emerald-500" /></label>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground"><SlidersHorizontal size={14} /> Mapping strategy</div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setMode('adaptive')} aria-pressed={mode === 'adaptive'} className={`border p-3 text-left transition ${mode === 'adaptive' ? 'border-emerald-500 bg-emerald-500/10' : 'border-border hover:bg-muted'}`}><span className="block text-xs">Adaptive</span><span className="mt-1 block text-[10px] text-muted-foreground">Coarser cells farther away</span></button>
              <button type="button" onClick={() => setMode('uniform')} aria-pressed={mode === 'uniform'} className={`border p-3 text-left transition ${mode === 'uniform' ? 'border-emerald-500 bg-emerald-500/10' : 'border-border hover:bg-muted'}`}><span className="block text-xs">Uniform</span><span className="mt-1 block text-[10px] text-muted-foreground">Same cell size throughout</span></button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="border border-border p-3"><p className="font-orbitron text-xl">{scanStats.returns}</p><p className="mt-1 text-[9px] uppercase tracking-wider text-muted-foreground">Returns</p></div>
              <div className="border border-border p-3"><p className="font-orbitron text-xl">{scanStats.cells}</p><p className="mt-1 text-[9px] uppercase tracking-wider text-muted-foreground">Grid bins</p></div>
              <div className="border border-border p-3"><p className="font-orbitron text-xl">{scanStats.coverage}%</p><p className="mt-1 text-[9px] uppercase tracking-wider text-muted-foreground">Ray hits</p></div>
            </div>
            <p className="text-[10px] leading-5 text-muted-foreground">Counts are calculated from this toy scene and current settings. They are not processing speed, map accuracy, memory usage or a comparison of validated mapping algorithms.</p>
          </div>
        </div>
      </div>
      <p className="mt-4 text-xs leading-6 text-muted-foreground">Model note: this is a browser-based 2D ray-casting demonstration. It does not run ROS 2, SLAM, FFEM, a physical LiDAR driver or a learned perception model.</p>
    </section>
  );
}
