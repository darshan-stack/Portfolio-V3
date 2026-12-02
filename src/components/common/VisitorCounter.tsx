'use client';

import { Eye } from 'lucide-react';
import { useEffect, useState } from 'react';

const VISITOR_ID_KEY = 'portfolio-v3-global-visitor-id';

function getOrCreateVisitorId(): string {
  const existing = localStorage.getItem(VISITOR_ID_KEY);
  if (existing) return existing;

  const visitorId = crypto.randomUUID();
  localStorage.setItem(VISITOR_ID_KEY, visitorId);
  return visitorId;
}

export default function VisitorCounter() {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadTotalVisitors() {
      try {
        const visitorId = getOrCreateVisitorId();
        const response = await fetch('/api/chess', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ action: 'visitor-count', visitorId }),
          cache: 'no-store',
        });

        if (!response.ok) {
          throw new Error(`Visitor counter returned ${response.status}`);
        }

        const data: { totalVisitors?: unknown } = await response.json();
        if (!cancelled && typeof data.totalVisitors === 'number') {
          setCount(data.totalVisitors);
        }
      } catch (error) {
        console.error('Failed to load global visitor count:', error);
      }
    }

    loadTotalVisitors();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <aside
      aria-label="Total website visitors"
      className="fixed bottom-4 right-4 z-[100] flex items-center gap-2 rounded-full border border-border/70 bg-background/90 px-3 py-2 text-[10px] font-medium tracking-wide text-muted-foreground shadow-lg shadow-black/5 backdrop-blur-xl"
      title="Shared total of unique browser or device visitors"
    >
      <Eye size={13} aria-hidden="true" />
      <span>TOTAL VISITORS</span>
      <span className="font-mono tabular-nums text-foreground">
        {count === null ? '—' : count.toLocaleString()}
      </span>
    </aside>
  );
}
