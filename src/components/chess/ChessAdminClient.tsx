'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bell, CheckCircle2, CircleUserRound, Clock3, Crown, LoaderCircle, LogOut, RefreshCw } from 'lucide-react';
import ChessBoard from '@/components/chess/ChessBoard';

type Game = {
  id: string; fen: string; pgn: string;
  moves: Array<{ san: string; from: string; to: string; color: 'w' | 'b' }>;
  turn: 'w' | 'b'; status: 'active' | 'checkmate' | 'draw' | 'resigned';
  last_move_by: 'visitor' | 'darshan' | null; last_move_at: string | null;
  updated_at: string; version: number;
};
type LegalMove = { from: string; to: string; promotion?: string | null };

async function adminApi(action: string, data: Record<string, unknown> = {}) {
  const response = await fetch('/api/chess', {
    method: 'POST', credentials: 'same-origin', cache: 'no-store',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ action, ...data }),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Request failed.');
  return result;
}
function decodeVapidKey(value: string) {
  const padding = '='.repeat((4 - value.length % 4) % 4);
  const raw = window.atob((value + padding).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (char) => char.charCodeAt(0));
}
function relativeDate(date: string) {
  return new Date(date).toLocaleString();
}

export default function ChessAdminClient() {
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);
  const [password, setPassword] = useState('');
  const [games, setGames] = useState<Game[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [pushEnabled, setPushEnabled] = useState(false);

  const selectedGame = useMemo(() => games.find((game) => game.id === selectedId) ?? null, [games, selectedId]);
  const awaiting = games.filter((game) => game.status === 'active' && game.turn === 'w');
  const waitingOnVisitor = games.filter((game) => game.status === 'active' && game.turn === 'b');

  const loadGames = useCallback(async () => {
    try {
      const result = await adminApi('admin-games');
      setGames(result.games ?? []);
      setSelectedId((current) => current && result.games?.some((g: Game) => g.id === current) ? current : result.games?.[0]?.id ?? '');
      setError('');
    } catch (err) {
      setError((err as Error).message);
      if ((err as Error).message.toLowerCase().includes('admin sign-in')) setAuthenticated(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    adminApi('admin-status').then((result) => {
      if (!active) return;
      setAuthenticated(Boolean(result.authenticated));
      if (result.authenticated) void loadGames();
    }).catch((err) => setError((err as Error).message)).finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, [loadGames]);

  useEffect(() => {
    if (!authenticated) return;
    const timer = window.setInterval(() => void loadGames(), 12000);
    return () => window.clearInterval(timer);
  }, [authenticated, loadGames]);

  async function login(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true); setError('');
    try {
      await adminApi('admin-login', { password });
      setPassword('');
      setAuthenticated(true);
      await loadGames();
      setNotice('Signed in. Visitor games will appear here automatically.');
    } catch (err) { setError((err as Error).message); }
    finally { setLoading(false); }
  }

  async function logout() {
    await adminApi('admin-logout').catch(() => undefined);
    setAuthenticated(false);
    setGames([]);
    setSelectedId('');
    setPushEnabled(false);
  }

  async function legalMoves(square: string): Promise<LegalMove[]> {
    if (!selectedGame) return [];
    const result = await adminApi('legal', { square, gameId: selectedGame.id });
    return result.moves;
  }
  async function makeMove(from: string, to: string) {
    if (!selectedGame) return;
    setBusy(true); setError('');
    try {
      const result = await adminApi('admin-move', { gameId: selectedGame.id, from, to, promotion: 'q' });
      setGames((current) => current.map((game) => game.id === result.game.id ? result.game : game));
      setNotice('Your move was saved. The visitor has been notified if they enabled push alerts.');
    } catch (err) {
      setError((err as Error).message);
      await loadGames();
    } finally { setBusy(false); }
  }

  async function enableNotifications() {
    if (!('Notification' in window) || !('serviceWorker' in navigator)) {
      setError('This browser does not support web push.'); return;
    }
    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!publicKey) { setError('Web push has not been configured on this deployment.'); return; }
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') { setError('Allow notifications in your browser settings to receive move alerts.'); return; }
      const registration = await navigator.serviceWorker.register('/sw.js');
      const existing = await registration.pushManager.getSubscription();
      const subscription = existing ?? await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: decodeVapidKey(publicKey) as BufferSource,
      });
      await adminApi('subscribe', { owner: 'darshan', subscription: subscription.toJSON() });
      setPushEnabled(true);
      setNotice('This browser is subscribed. New visitor moves will trigger a notification here.');
    } catch (err) { setError((err as Error).message || 'Could not enable push notifications.'); }
  }

  if (checking) {
    return <div className="flex min-h-[65vh] items-center justify-center gap-3 text-sm text-muted-foreground"><LoaderCircle className="animate-spin" size={18} /> Checking secure session…</div>;
  }

  if (!authenticated) {
    return (
      <section className="mx-auto flex min-h-[70vh] max-w-xl flex-col justify-center px-4 py-14">
        <div className="rounded-2xl border border-border bg-card p-7 sm:p-10">
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-muted"><Crown size={24} /></div>
          <p className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Private owner access</p>
          <h1 className="mt-2 text-3xl font-semibold">Chess control room</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">Sign in to see every visitor game and make your White move. This page is not listed in the public navigation.</p>
          <form onSubmit={login} className="mt-7 space-y-4">
            <label className="block text-xs font-medium" htmlFor="chess-admin-password">Admin password</label>
            <input id="chess-admin-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-foreground/20" placeholder="Enter your private password" required />
            <button disabled={loading || !password} className="flex w-full items-center justify-center gap-2 rounded-full bg-foreground px-5 py-3 text-sm font-medium text-background disabled:opacity-50">
              {loading && <LoaderCircle size={16} className="animate-spin" />} Sign in
            </button>
          </form>
          {error && <p className="mt-4 rounded-lg border border-red-500/30 bg-red-500/5 px-3 py-2 text-xs text-red-600">{error}</p>}
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-7xl px-4 pb-20 pt-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-4 border-b border-border pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs uppercase tracking-[0.28em] text-muted-foreground">Private · Owner only</p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">Chess control room<span className="text-muted-foreground">.</span></h1>
          <p className="mt-3 text-sm text-muted-foreground">You are White in every game. Visitor moves are saved while you are offline.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => void loadGames()} className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-xs hover:bg-muted"><RefreshCw size={14} /> Refresh</button>
          <button onClick={() => void enableNotifications()} disabled={pushEnabled} className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-xs hover:bg-muted disabled:opacity-60">{pushEnabled ? <CheckCircle2 size={14} /> : <Bell size={14} />}{pushEnabled ? 'Push enabled' : 'Enable push alerts'}</button>
          <button onClick={() => void logout()} className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-xs hover:bg-muted"><LogOut size={14} /> Sign out</button>
        </div>
      </div>

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-4"><p className="text-2xl font-semibold">{games.length}</p><p className="text-[10px] uppercase tracking-wider text-muted-foreground">Total visitor games</p></div>
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4"><p className="text-2xl font-semibold">{awaiting.length}</p><p className="text-[10px] uppercase tracking-wider text-muted-foreground">Waiting for your move</p></div>
        <div className="rounded-xl border border-border bg-card p-4"><p className="text-2xl font-semibold">{waitingOnVisitor.length}</p><p className="text-[10px] uppercase tracking-wider text-muted-foreground">Waiting for visitor</p></div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[340px_minmax(0,1fr)]">
        <aside className="rounded-2xl border border-border bg-card p-4">
          <div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-semibold">Visitor games</h2><span className="text-[10px] text-muted-foreground">Auto-refresh · 12s</span></div>
          <div className="max-h-[680px] space-y-2 overflow-y-auto">
            {games.length === 0 ? <p className="py-10 text-center text-xs text-muted-foreground">No visitors have started a game yet.</p> : games.map((game) => (
              <button key={game.id} onClick={() => setSelectedId(game.id)} className={'w-full rounded-xl border p-3 text-left transition ' + (selectedId === game.id ? 'border-foreground/40 bg-muted' : 'border-border hover:bg-muted/60')}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2"><CircleUserRound size={17} className="text-muted-foreground" /><span className="text-xs font-medium">Visitor · {game.id.slice(0, 7).toUpperCase()}</span></div>
                  <span className={'rounded-full px-2 py-1 text-[9px] uppercase tracking-wider ' + (game.status !== 'active' ? 'bg-muted text-muted-foreground' : game.turn === 'w' ? 'bg-emerald-500/10 text-emerald-600' : 'bg-amber-500/10 text-amber-700')}>{game.status !== 'active' ? game.status : game.turn === 'w' ? 'Your move' : 'Visitor turn'}</span>
                </div>
                <p className="mt-2 text-[10px] text-muted-foreground">Last activity: {relativeDate(game.updated_at)}</p>
                <p className="mt-1 text-[10px] text-muted-foreground">{game.moves?.length ?? 0} half-moves</p>
              </button>
            ))}
          </div>
        </aside>

        <div className="min-w-0">
          {selectedGame ? (
            <>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 py-3">
                <div><p className="text-sm font-medium">Game {selectedGame.id.slice(0, 8).toUpperCase()}</p><p className="mt-1 text-[10px] text-muted-foreground">{selectedGame.turn === 'w' ? 'White to move — it is your turn.' : 'Black to move — waiting for the visitor.'}</p></div>
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{selectedGame.status}</span>
              </div>
              <div className="mb-3 flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3">
                <div className="flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted text-lg">♔</div><div><p className="text-sm font-medium">You · White</p><p className="text-[11px] text-muted-foreground">Darshan</p></div></div>
                <span className="text-[10px] text-muted-foreground">Always White</span>
              </div>
              <ChessBoard fen={selectedGame.fen} side="w" canMove={selectedGame.status === 'active' && selectedGame.turn === 'w' && !busy} loadLegalMoves={legalMoves} makeMove={makeMove} />
              <div className="mt-3 flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3">
                <div className="flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted text-lg">♟</div><div><p className="text-sm font-medium">Visitor · Black</p><p className="text-[11px] text-muted-foreground">Website visitor</p></div></div>
                <span className="text-[10px] text-muted-foreground">{selectedGame.moves?.length ?? 0} half-moves played</span>
              </div>
              <div className="mt-4 rounded-xl border border-border bg-card p-4">
                <h3 className="text-xs font-semibold">Move history</h3>
                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  {(selectedGame.moves ?? []).map((move, index) => <span key={index} className="rounded-md bg-muted px-2 py-1"><span className="mr-1 text-muted-foreground">{Math.floor(index / 2) + 1}{move.color === 'b' ? '…' : '.'}</span>{move.san}</span>)}
                </div>
              </div>
            </>
          ) : <div className="flex min-h-80 items-center justify-center rounded-2xl border border-dashed border-border text-sm text-muted-foreground">Select a visitor game to open the board.</div>}
        </div>
      </div>
      {(error || notice) && <div className="mt-6 space-y-2" aria-live="polite">
        {error && <p className="rounded-lg border border-red-500/30 bg-red-500/5 px-4 py-3 text-xs text-red-600">{error}</p>}
        {notice && <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-4 py-3 text-xs text-emerald-700 dark:text-emerald-400">{notice}</p>}
      </div>}
    </section>
  );
}
