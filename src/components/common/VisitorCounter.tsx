'use client';

import { Eye } from 'lucide-react';
import { useEffect, useState } from 'react';

const VISIT_KEY = 'portfolio-v3-visit-count';
const SESSION_KEY = 'portfolio-v3-session-counted';

export default function VisitorCounter() {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    try {
      let visits = Number.parseInt(localStorage.getItem(VISIT_KEY) ?? '0', 10);

      // Count one visit per browser session, not every React render or route change.
      if (!sessionStorage.getItem(SESSION_KEY)) {
        visits += 1;
        localStorage.setItem(VISIT_KEY, String(visits));
        sessionStorage.setItem(SESSION_KEY, '1');
      }

      setCount(visits);
    } catch {
      // The badge remains hidden if browser storage is disabled.
    }
  }, []);

  return (
    <aside
      aria-label="Your portfolio visits on this browser"
      className="fixed bottom-4 right-4 z-[100] flex items-center gap-2 rounded-full border border-border/70 bg-background/90 px-3 py-2 text-[10px] font-medium tracking-wide text-muted-foreground shadow-lg shadow-black/5 backdrop-blur-xl"
      title="Visit count stored only in this browser"
    >
      <Eye size={13} aria-hidden="true" />
      <span>YOUR VISITS</span>
      <span className="font-mono tabular-nums text-foreground">
        {count === null ? '—' : count.toLocaleString()}
      </span>
    </aside>
  );
}
