import Link from 'next/link';
import { ArrowUpRight, Bot, Cpu, Layers3, Radar, ShieldCheck, Workflow } from 'lucide-react';

export const metadata = {
  title: 'Physical AI Lab | Darshan Mistari',
  description: 'An engineering workspace for robotics, perception, mapping, edge AI and reproducible experiments.',
};

const systems = [
  {
    code: '01 / PERCEPTION',
    title: 'Adaptive LiDAR Mapping',
    description: 'Explore the FFEM research direction: adaptive spatial resolution, dynamic-scene perception and hierarchical map representations.',
    stack: ['LiDAR', '2.5D mapping', 'ROS 2'],
    status: 'Research prototype',
    href: '/projects/ffem-lidar-mapping',
    icon: Radar,
  },
  {
    code: '02 / HUMAN INTERACTION',
    title: 'Personalized Sign-to-Speech',
    description: 'A planned multi-sensor gesture pipeline combining flex sensing, inertial signals, calibration and confidence-aware recognition.',
    stack: ['Sensor fusion', 'Gesture ML', 'Edge inference'],
    status: 'Academic development',
    href: '/projects',
    icon: Workflow,
  },
  {
    code: '03 / AUTONOMY',
    title: 'Autonomous Rover Systems',
    description: 'Navigation concepts spanning localization, mapping, perception and control in environments where GPS may be unavailable.',
    stack: ['ROS 2', 'SLAM', 'Nav2'],
    status: 'Simulation and development',
    href: '/projects',
    icon: Cpu,
  },
];

const principles = [
  ['Evidence over claims', 'Measured results are distinguished from estimates, simulations and planned work.'],
  ['Reproducibility first', 'Experiments should include commands, configurations, software versions and hardware context.'],
  ['Safety by design', 'The Copilot must not expose secrets, invent measurements or present unverified capabilities as production-ready.'],
];

export default function PhysicalAiLabPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <section className="relative overflow-hidden border border-border bg-card p-6 sm:p-10">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full border border-current/10" />
        <div className="pointer-events-none absolute -right-8 -top-12 h-48 w-48 rounded-full border border-current/10" />
        <div className="relative flex flex-wrap items-center gap-2 text-xs uppercase tracking-[0.22em] text-muted-foreground">
          <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
          Engineering workspace / 2026
        </div>
        <div className="relative mt-8 grid gap-8 lg:grid-cols-[1.4fr_0.6fr] lg:items-end">
          <div>
            <p className="font-orbitron text-xs tracking-[0.25em] text-muted-foreground">PHYSICAL AI LAB</p>
            <h1 className="mt-4 max-w-3xl text-5xl leading-[0.95] tracking-tight sm:text-7xl">
              From simulation
              <span className="block italic">to the physical world.</span>
            </h1>
            <p className="mt-6 max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base">
              A transparent engineering space exploring robotics, spatial perception, autonomy and edge intelligence.
              Browse system concepts, inspect evidence and follow the experiments as they evolve.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#systems" className="inline-flex items-center gap-2 border border-foreground bg-foreground px-4 py-3 text-xs text-background transition hover:opacity-80">
                Explore systems <ArrowUpRight size={14} />
              </a>
              <Link href="/projects" className="inline-flex items-center gap-2 border border-border px-4 py-3 text-xs transition hover:bg-muted">
                View project archive
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="border border-border bg-background/80 p-4">
              <Radar className="mb-5 h-5 w-5" />
              <p className="font-orbitron text-2xl">2.5D</p>
              <p className="mt-1 text-[10px] uppercase tracking-widest text-muted-foreground">Spatial mapping</p>
            </div>
            <div className="border border-border bg-background/80 p-4">
              <Cpu className="mb-5 h-5 w-5" />
              <p className="font-orbitron text-2xl">EDGE</p>
              <p className="mt-1 text-[10px] uppercase tracking-widest text-muted-foreground">Inference focus</p>
            </div>
            <div className="col-span-2 border border-border bg-background/80 p-4">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs uppercase tracking-widest text-muted-foreground">Lab integrity</span>
                <ShieldCheck className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm">No fabricated performance figures. Every result must carry its experiment context.</p>
            </div>
          </div>
        </div>
      </section>

      <section id="systems" className="scroll-mt-24 py-16">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Systems directory / 03</p>
            <h2 className="mt-2 text-4xl">Research & engineering tracks</h2>
          </div>
          <span className="text-xs text-muted-foreground">Status is explicit, not implied.</span>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {systems.map((system) => {
            const Icon = system.icon;
            return (
              <article key={system.code} className="group flex h-full flex-col border border-border bg-card p-5 transition duration-300 hover:-translate-y-1 hover:border-foreground/50">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] tracking-[0.18em] text-muted-foreground">{system.code}</span>
                  <Icon className="h-5 w-5 text-muted-foreground transition group-hover:text-foreground" />
                </div>
                <h3 className="mt-8 text-2xl">{system.title}</h3>
                <p className="mt-3 flex-1 text-sm leading-6 text-muted-foreground">{system.description}</p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {system.stack.map((item) => <span key={item} className="border border-border px-2 py-1 text-[10px] text-muted-foreground">{item}</span>)}
                </div>
                <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{system.status}</span>
                  <Link href={system.href} className="inline-flex items-center gap-1 text-xs hover:underline">Inspect <ArrowUpRight size={13} /></Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="grid gap-8 border-y border-border py-14 md:grid-cols-[0.8fr_1.2fr]">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Experiment standards</p>
          <h2 className="mt-3 text-4xl">Make the evidence inspectable.</h2>
          <p className="mt-4 text-sm leading-7 text-muted-foreground">The Lab is designed around reproducible engineering, not decorative metrics. Benchmark panels will only show recorded artifacts with provenance.</p>
        </div>
        <div className="space-y-0">
          {principles.map(([title, description], index) => (
            <div key={title} className="flex gap-5 border-b border-border py-5 first:pt-0 last:border-0 last:pb-0">
              <span className="font-orbitron text-xs text-muted-foreground">0{index + 1}</span>
              <div>
                <h3 className="text-xl">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="py-14">
        <div className="flex flex-col gap-5 border border-border p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="flex items-start gap-4">
            <div className="rounded border border-border p-3"><Bot className="h-6 w-6" /></div>
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Portfolio Copilot</p>
              <h2 className="mt-1 text-2xl">Ask about the engineering work</h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">Open the existing portfolio assistant to ask about projects, technology choices and research context.</p>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-2 text-xs text-muted-foreground"><Layers3 size={15} /> Existing assistant integration</span>
        </div>
      </section>
    </main>
  );
}
