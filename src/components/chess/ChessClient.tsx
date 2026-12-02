'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bell, CheckCircle2, Clock3, Crown, LoaderCircle, RefreshCw, Swords } from 'lucide-react';
import ChessBoard from './ChessBoard';

type Game = {
  id: string; fen: string; pgn: string;
  moves: Array<{ san: string; from: string; to: string; color: 'w' | 'b' }>;
  turn: 'w' | 'b'; status: 'active' | 'checkmate' | 'draw' | 'resigned';
  last_move_by: 'visitor' | 'darshan' | null; last_move_at: string | null;
  updated_at: string; version: number;
};
type LegalMove = { from: string; to: string; promotion?: string | null };

async function chessApi(action: string, visitorToken?: string, data: Record<string, unknown> = {}) {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (visitorToken) headers['x-visitor-token'] = visitorToken;
  const response = await fetch('/api/chess', {
    method: 'POST', headers, credentials: 'same-origin',
    body: JSON.stringify({ action, ...data }), cache: 'no-store',
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Chess request failed.');
  return result;
}

function createVisitorToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}
function decodeVapidKey(value: string) {
  const padding = '='.repeat((4 - value.length % 4) % 4);
  const raw = window.atob((value + padding).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (char) => char.charCodeAt(0));
}
function gameStatus(game: Game) {
  if (game.status === 'checkmate') return 'Checkmate';
  if (game.status === 'draw') return 'Draw game';
  if (game.status === 'resigned') return 'Game resigned';
  return game.turn === 'b' ? 'Your move — play Black' : 'Darshan is thinking — White to move';
}

export default function ChessClient() {
  const [token, setToken] = useState('');
  const [game, setGame] = useState<Game | null>(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [pushEnabled, setPushEnabled] = useState(false);

  const refresh = useCallback(async (currentToken: string) => {
    try {
      const result = await chessApi('get', currentToken);
      setGame((current: Game | null) => !current || result.game.version >= current.version ? result.game : current);
      setError('');
    } catch (err) {
      if ((err as Error).message.includes('No game found')) setGame(null);
      else setError((err as Error).message);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    const saved = window.localStorage.getItem('chess_with_darshan_visitor');
    if (saved) { setToken(saved); void refresh(saved); }
    else setLoading(false);
  }, [refresh]);

  useEffect(() => {
    if (!token || !game) return;
    const timer = window.setInterval(() => void refresh(token), 12000);
    return () => window.clearInterval(timer);
  }, [game, refresh, token]);

  const isMyTurn = game?.status === 'active' && game.turn === 'b';
  const moveCount = game?.moves?.length ?? 0;
  const lastMoveLabel = useMemo(() => game?.last_move_at ? new Date(game.last_move_at).toLocaleString() : 'Just started', [game?.last_move_at]);

  async function startGame() {
    setStarting(true); setError('');
    try {
      const visitorToken = token || createVisitorToken();
      window.localStorage.setItem('chess_with_darshan_visitor', visitorToken);
      setToken(visitorToken);
      const result = await chessApi('start', visitorToken);
      setGame(result.game);
      setNotice('Your game is ready. Darshan opens with 1.e4, so you can make the first move.');
    } catch (err) { setError((err as Error).message); }
    finally { setStarting(false); setLoading(false); }
  }

  async function legalMoves(square: string): Promise<LegalMove[]> {
    if (!token || !game) return [];
    const result = await chessApi('legal', token, { square });
    return result.moves;
  }
  async function makeMove(from: string, to: string) {
    if (!token || !game) return;
    setBusy(true); setError('');
    try {
      const result = await chessApi('visitor-move', token, { gameId: game.id, from, to, promotion: 'q' });
      setGame(result.game);
      setNotice('Move saved. Darshan has been notified.');
    } catch (err) {
      setError((err as Error).message);
      await refresh(token);
    } finally { setBusy(false); }
  }

  async function enableNotifications() {
    if (!token || !game) return;
    if (!('Notification' in window) || !('serviceWorker' in navigator)) {
      setError('This browser does not support web push notifications.'); return;
    }
    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!publicKey) { setError('Web push is not configured on this deployment yet.'); return; }
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') { setError('Notifications are blocked. Allow notifications in your browser settings.'); return; }
      const registration = await navigator.serviceWorker.register('/sw.js');
      const existing = await registration.pushManager.getSubscription();
      const subscription = existing ?? await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: decodeVapidKey(publicKey) as BufferSource,
      });
      await chessApi('subscribe', token, { owner: 'visitor', subscription: subscription.toJSON() });
      setPushEnabled(true);
      setNotice('Notifications enabled. We will let you know when Darshan replies.');
    } catch (err) { setError((err as Error).message || 'Could not enable notifications.'); }
  }

  return (
    <section className="mx-auto w-full max-w-6xl px-4 pb-20 pt-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-4 border-b border-border pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs uppercase tracking-[0.28em] text-muted-foreground">A game that waits for you</p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">Chess with Darshan<span className="text-muted-foreground">.</span></h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">Make a move whenever you like. Darshan will reply when he is free — no room links and no need for both players to be online.</p>
        </div>
        {game && <button onClick={() => void refresh(token)} className="inline-flex items-center gap-2 self-start rounded-full border border-border px-4 py-2 text-xs transition hover:bg-muted sm:self-auto"><RefreshCw size={14} /> Refresh game</button>}
      </div>

      {loading ? (
        <div className="flex min-h-72 items-center justify-center gap-3 text-sm text-muted-foreground"><LoaderCircle className="animate-spin" size={18} /> Restoring your game…</div>
      ) : !game ? (
        <div className="mx-auto flex max-w-2xl flex-col items-center rounded-2xl border border-border bg-card px-6 py-14 text-center sm:px-12">
          <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-muted"><Crown size={30} /></div>
          <p className="text-xs uppercase tracking-[0.25em] text-muted-foreground">One click. One opponent.</p>
          <h2 className="mt-3 text-2xl font-semibold">Your board is waiting.</h2>
          <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">Every visitor gets a private game. You always play Black; Darshan always plays White. Your game is saved in this browser so you can return later.</p>
          <button onClick={() => void startGame()} disabled={starting} className="mt-8 inline-flex items-center gap-3 rounded-full bg-foreground px-7 py-3.5 text-sm font-medium text-background transition hover:opacity-80 disabled:opacity-50">
            {starting ? <LoaderCircle className="animate-spin" size={17} /> : <Swords size={17} />}
            {starting ? 'Preparing your board…' : 'Play with Darshan'}
          </button>
          <p className="mt-4 text-[11px] text-muted-foreground">Darshan opens with 1.e4 so you can play the first visitor move.</p>
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_330px]">
          <div className="min-w-0">
            <div className="mb-3 flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3">
              <div className="flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted text-lg">♔</div><div><p className="text-sm font-medium">Darshan <span className="text-xs text-muted-foreground">· White</span></p><p className="text-[11px] text-muted-foreground">Your opponent</p></div></div>
              <span className="rounded-full bg-muted px-3 py-1 text-[10px] uppercase tracking-wider">{game.turn === 'w' ? 'White to move' : 'Opened 1.e4'}</span>
            </div>
            <ChessBoard fen={game.fen} side="b" canMove={Boolean(isMyTurn) && !busy} loadLegalMoves={legalMoves} makeMove={makeMove} />
            <div className="mt-3 flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3">
              <div className="flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted text-lg">♟</div><div><p className="text-sm font-medium">You <span className="text-xs text-muted-foreground">· Black</span></p><p className="text-[11px] text-muted-foreground">Visitor player</p></div></div>
              <span className={'rounded-full px-3 py-1 text-[10px] uppercase tracking-wider ' + (isMyTurn ? 'bg-emerald-500/10 text-emerald-600' : 'bg-muted text-muted-foreground')}>{isMyTurn ? 'Your turn' : game.status === 'active' ? 'Waiting for Darshan' : game.status}</span>
            </div>
          </div>
          <aside className="space-y-4">
            <div className="rounded-2xl border border-border bg-card p-5">
              <div className="flex items-center gap-2 text-sm font-medium"><Clock3 size={16} /> {gameStatus(game)}</div>
              <p className="mt-2 text-xs leading-5 text-muted-foreground">{isMyTurn ? 'It is your turn. Make a move on the board.' : game.status === 'active' ? 'Your move is safe. Darshan can reply whenever he is online.' : 'This game has ended.'}</p>
              <div className="mt-5 grid grid-cols-2 gap-3 border-t border-border pt-4">
                <div><p className="text-2xl font-semibold tabular-nums">{moveCount}</p><p className="text-[10px] uppercase tracking-wider text-muted-foreground">Half-moves</p></div>
                <div><p className="text-sm font-medium">{game.id.slice(0, 8).toUpperCase()}</p><p className="text-[10px] uppercase tracking-wider text-muted-foreground">Game ID</p></div>
              </div>
            </div>
            <div className="rounded-2xl border border-border bg-card p-5">
              <div className="flex items-center gap-2 text-sm font-medium"><Bell size={16} /> Your notifications</div>
              <p className="mt-2 text-xs leading-5 text-muted-foreground">Get a browser notification when Darshan has played his reply. You can return to the same board from this browser.</p>
              <button onClick={() => void enableNotifications()} disabled={pushEnabled} className="mt-4 flex w-full items-center justify-center gap-2 rounded-full border border-border px-4 py-2.5 text-xs font-medium transition hover:bg-muted disabled:opacity-60">
                {pushEnabled ? <CheckCircle2 size={14} /> : <Bell size={14} />}{pushEnabled ? 'Notifications enabled' : 'Notify me on my turn'}
              </button>
              <p className="mt-3 text-[10px] leading-4 text-muted-foreground">On iPhone, add this website to your Home Screen first, then allow notifications.</p>
            </div>
            <div className="rounded-2xl border border-border bg-card p-5">
              <p className="text-sm font-medium">Move history</p>
              <div className="mt-3 max-h-52 space-y-1 overflow-y-auto text-xs">
                {(game.moves ?? []).length === 0 ? <p className="text-muted-foreground">No moves yet.</p> : Array.from({ length: Math.ceil(game.moves.length / 2) }, (_, index) => (
                  <div key={index} className="grid grid-cols-[32px_1fr_1fr] rounded-md px-2 py-1 odd:bg-muted/60"><span className="text-muted-foreground">{index + 1}.</span><span>{game.moves[index * 2]?.san ?? '—'}</span><span>{game.moves[index * 2 + 1]?.san ?? '…'}</span></div>
                ))}
              </div>
              <p className="mt-3 text-[10px] text-muted-foreground">Last move: {lastMoveLabel}</p>
            </div>
          </aside>
        </div>
      )}

      {(error || notice) && <div className="mx-auto mt-6 max-w-2xl space-y-2" aria-live="polite">
        {error && <p className="rounded-lg border border-red-500/30 bg-red-500/5 px-4 py-3 text-xs text-red-600">{error}</p>}
        {notice && <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-4 py-3 text-xs text-emerald-700 dark:text-emerald-400">{notice}</p>}
      </div>}
    </section>
  );
}
