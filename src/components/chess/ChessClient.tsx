'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Crown, Link2, RotateCcw, Users } from 'lucide-react';

declare global {
  interface Window {
    Chess?: new () => ChessEngine;
    Peer?: new () => PeerClient;
  }
}

type ChessMove = { from: string; to: string; promotion?: string; san?: string };
type ChessEngine = {
  fen: () => string;
  turn: () => 'w' | 'b';
  moves: (options: { square: string; verbose: true }) => ChessMove[];
  move: (move: { from: string; to: string; promotion: string }) => ChessMove | null;
  load: (fen: string) => boolean;
  game_over: () => boolean;
  in_checkmate: () => boolean;
  in_stalemate: () => boolean;
  in_draw: () => boolean;
  in_check: () => boolean;
  history: () => string[];
};
type PeerConnection = {
  open: boolean;
  on: (event: string, callback: (data?: any) => void) => void;
  send: (data: unknown) => void;
  close: () => void;
};
type PeerClient = {
  id: string;
  on: (event: string, callback: (data?: any) => void) => void;
  connect: (peerId: string, options?: { reliable?: boolean }) => PeerConnection;
  destroy: () => void;
};

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const PIECES: Record<string, string> = {
  wk: '♔', wq: '♕', wr: '♖', wb: '♗', wn: '♘', wp: '♙',
  bk: '♚', bq: '♛', br: '♜', bb: '♝', bn: '♞', bp: '♟',
};
const FILES = 'abcdefgh';

function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
    if (existing?.dataset.loaded === 'true') return resolve();
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Could not load chess library')), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = () => { script.dataset.loaded = 'true'; resolve(); };
    script.onerror = () => reject(new Error('Could not load chess library'));
    document.head.appendChild(script);
  });
}

function getStatus(game: ChessEngine | null, connected: boolean, role: string) {
  if (!game) return 'Loading chess engine…';
  if (game.in_checkmate()) return `Checkmate — ${game.turn() === 'w' ? 'Black' : 'White'} wins`;
  if (game.in_stalemate()) return 'Draw by stalemate';
  if (game.in_draw()) return 'Game drawn';
  if (!connected) return role === 'host' ? 'Waiting for an opponent to join' : 'Connect to a game to begin';
  return game.in_check() ? 'Check!' : `${game.turn() === 'w' ? 'White' : 'Black'} to move`;
}

export default function ChessClient() {
  const gameRef = useRef<ChessEngine | null>(null);
  const peerRef = useRef<PeerClient | null>(null);
  const connectionRef = useRef<PeerConnection | null>(null);
  const roleRef = useRef<'host' | 'guest' | null>(null);
  const [ready, setReady] = useState(false);
  const [role, setRole] = useState<'host' | 'guest' | null>(null);
  const [peerId, setPeerId] = useState('');
  const [roomInput, setRoomInput] = useState('');
  const [connected, setConnected] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fen, setFen] = useState(START_FEN);
  const [selected, setSelected] = useState<string | null>(null);
  const [legalTargets, setLegalTargets] = useState<string[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let alive = true;
    Promise.all([
      loadScript('https://cdnjs.cloudflare.com/ajax/libs/chess.js/0.10.3/chess.min.js'),
      loadScript('https://cdnjs.cloudflare.com/ajax/libs/peerjs/1.5.4/peerjs.min.js'),
    ]).then(() => {
      if (!alive || !window.Chess) return;
      gameRef.current = new window.Chess();
      setReady(true);
      const room = new URLSearchParams(window.location.search).get('room');
      if (room) setRoomInput(room);
    }).catch(() => {
      if (alive) setError('Could not load the chess engine. Please refresh and try again.');
    });
    return () => {
      alive = false;
      connectionRef.current?.close();
      peerRef.current?.destroy();
    };
  }, []);

  const syncBoard = useCallback(() => {
    const game = gameRef.current;
    if (!game) return;
    setFen(game.fen());
    setHistory(game.history());
    setSelected(null);
    setLegalTargets([]);
  }, []);

  const receive = useCallback((data: any) => {
    if (!data || typeof data.fen !== 'string') return;
    const game = gameRef.current;
    if (!game || !game.load(data.fen)) return;
    syncBoard();
  }, [syncBoard]);

  const attachConnection = useCallback((connection: PeerConnection, currentRole: 'host' | 'guest') => {
    connectionRef.current = connection;
    connection.on('open', () => {
      setConnected(true);
      setBusy(false);
      setError('');
      if (currentRole === 'host') {
        connection.send({ fen: gameRef.current?.fen(), type: 'state' });
      }
    });
    connection.on('data', (data: any) => {
      if (data?.type === 'reset') {
        gameRef.current = new window.Chess!();
        syncBoard();
        return;
      }
      receive(data);
    });
    connection.on('close', () => {
      setConnected(false);
      setError('Opponent disconnected. You can share the invite link again.');
    });
    connection.on('error', () => {
      setConnected(false);
      setBusy(false);
      setError('Connection interrupted. Please try joining again.');
    });
  }, [receive, syncBoard]);

  const hostGame = useCallback(() => {
    if (!window.Peer || busy) return;
    setBusy(true);
    setError('');
    const peer = new window.Peer();
    peerRef.current = peer;
    roleRef.current = 'host';
    setRole('host');
    peer.on('open', (id: string) => {
      setPeerId(id);
      setBusy(false);
    });
    peer.on('connection', (connection: PeerConnection) => {
      if (connectionRef.current?.open) {
        connection.close();
        return;
      }
      attachConnection(connection, 'host');
    });
    peer.on('error', (err: { type?: string }) => {
      setBusy(false);
      setError(err.type === 'unavailable-id' ? 'Room ID unavailable. Please create another room.' : 'Could not start hosting. Please try again.');
    });
  }, [attachConnection, busy]);

  const joinGame = useCallback(() => {
    if (!window.Peer || busy || !roomInput.trim()) return;
    setBusy(true);
    setError('');
    const peer = new window.Peer();
    peerRef.current = peer;
    roleRef.current = 'guest';
    setRole('guest');
    peer.on('open', () => {
      const connection = peer.connect(roomInput.trim(), { reliable: true });
      attachConnection(connection, 'guest');
    });
    peer.on('error', (err: { type?: string }) => {
      setBusy(false);
      setError(err.type === 'peer-unavailable' ? 'Room not found. Ask Darshan to start hosting first.' : 'Could not connect. Check the room code and try again.');
    });
  }, [attachConnection, busy, roomInput]);

  const playSquare = useCallback((square: string) => {
    const game = gameRef.current;
    if (!game || !connected || game.game_over()) return;
    const myTurn = roleRef.current === 'host' ? 'w' : 'b';
    if (game.turn() !== myTurn) return;

    if (selected && legalTargets.includes(square)) {
      const move = game.move({ from: selected, to: square, promotion: 'q' });
      if (move) {
        syncBoard();
        connectionRef.current?.send({ type: 'move', fen: game.fen(), san: move.san });
      }
      return;
    }

    const piece = fen.split(' ')[0].split('/')[7 - Number(square[1])]?.[FILES.indexOf(square[0])];
    if (piece && (myTurn === 'w' ? piece === piece.toUpperCase() : piece === piece.toLowerCase())) {
      setSelected(square);
      setLegalTargets(game.moves({ square, verbose: true }).map((move) => move.to));
    } else {
      setSelected(null);
      setLegalTargets([]);
    }
  }, [connected, fen, legalTargets, selected, syncBoard]);

  const resetGame = () => {
    if (roleRef.current !== 'host' || !connected) return;
    gameRef.current = new window.Chess!();
    syncBoard();
    connectionRef.current?.send({ type: 'reset', fen: START_FEN });
  };

  const copyInvite = async () => {
    const invite = `${window.location.origin}/chess?room=${peerId}`;
    await navigator.clipboard.writeText(invite);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const board = useMemo(() => {
    const rows = fen.split(' ')[0].split('/');
    return rows.flatMap((row, rowIndex) => {
      const cells: string[] = [];
      for (const char of row) {
        if (/\d/.test(char)) cells.push(...Array(Number(char)).fill(''));
        else cells.push(char);
      }
      return cells.map((piece, colIndex) => {
        const square = `${FILES[colIndex]}${8 - rowIndex}`;
        const light = (rowIndex + colIndex) % 2 === 0;
        const whitePiece = piece && piece === piece.toUpperCase();
        const glyph = piece ? PIECES[`${whitePiece ? 'w' : 'b'}${piece.toLowerCase()}`] : '';
        return { square, piece: glyph, light };
      });
    });
  }, [fen]);

  const status = getStatus(gameRef.current, connected, role ?? '');

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:py-14">
      <div className="mb-8 flex flex-col gap-3 border-b border-border pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-[11px] uppercase tracking-[0.22em] text-muted-foreground">A little friendly competition</p>
          <h1 className="text-5xl tracking-tight sm:text-6xl">Play chess <em>with me.</em></h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-muted-foreground">Challenge Darshan to a live game. Create a room, share the invite link, and play move by move in your browser.</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground"><span className={`h-2 w-2 rounded-full ${connected ? 'bg-emerald-500' : 'bg-amber-500'}`} />{connected ? 'Opponent connected' : 'Waiting for players'}</div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="min-w-0">
          <div className="mb-3 flex items-center justify-between text-xs">
            <span className="font-semibold tracking-wider">BLACK · CHALLENGER</span>
            <span className="text-muted-foreground">Plays from top</span>
          </div>
          <div className="mx-auto grid aspect-square w-full max-w-[620px] grid-cols-8 overflow-hidden rounded-sm border border-border shadow-2xl shadow-black/10">
            {board.map((cell) => (
              <button
                key={cell.square}
                type="button"
                onClick={() => playSquare(cell.square)}
                aria-label={`${cell.square} ${cell.piece ? 'piece' : 'empty'}`}
                disabled={!connected || !ready}
                className={`relative grid aspect-square min-w-0 place-items-center text-[clamp(1.5rem,5.2vw,3.6rem)] leading-none transition-colors sm:text-[clamp(2rem,5vw,3.8rem)] ${cell.light ? 'bg-[#eee8dc]' : 'bg-[#789078]'} ${selected === cell.square ? 'ring-4 ring-inset ring-amber-400' : ''} ${legalTargets.includes(cell.square) ? 'after:absolute after:h-3 after:w-3 after:rounded-full after:bg-black/30' : ''} `}
              >
                {cell.piece && <span className={cell.piece === '♔' || cell.piece === '♕' || cell.piece === '♖' || cell.piece === '♗' || cell.piece === '♘' || cell.piece === '♙' ? 'text-white [text-shadow:0_2px_3px_rgba(0,0,0,0.8),0_0_1px_#111]' : 'text-[#171717] [text-shadow:0_1px_1px_rgba(255,255,255,0.35)]'}>{cell.piece}</span>}
                {cell.square[0] === 'a' && <span className={`absolute left-1 top-0.5 text-[9px] font-semibold ${cell.light ? 'text-[#789078]' : 'text-[#eee8dc]'}`}>{cell.square[1]}</span>}
                {cell.square[1] === '1' && <span className={`absolute bottom-0 right-1 text-[9px] font-semibold ${cell.light ? 'text-[#789078]' : 'text-[#eee8dc]'}`}>{cell.square[0]}</span>}
              </button>
            ))}
          </div>
          <div className="mx-auto mt-3 flex max-w-[620px] items-center justify-between text-xs">
            <span className="font-semibold tracking-wider">WHITE · {role === 'host' ? 'DARSHAN' : role === 'guest' ? 'OPPONENT' : 'HOST'}</span>
            <span className="text-muted-foreground">{status}</span>
          </div>
        </section>

        <aside className="space-y-5">
          <div className="border border-border p-5">
            <div className="mb-4 flex items-center gap-2"><Crown size={16} /><h2 className="text-xl">Start a game</h2></div>
            <p className="mb-4 text-xs leading-6 text-muted-foreground">Host a room as White. Keep this page open while you play, then send the invite link to your opponent.</p>
            <button onClick={hostGame} disabled={!ready || busy || !!role} className="w-full border border-foreground bg-foreground px-4 py-3 text-xs font-semibold uppercase tracking-wider text-background transition-opacity hover:opacity-80 disabled:opacity-40">{busy ? 'Starting room…' : role === 'host' ? 'Room created' : 'Create a room as Darshan'}</button>
            {peerId && role === 'host' && <div className="mt-4 space-y-3">
              <div className="break-all border border-border bg-muted p-3 font-mono text-xs">{peerId}</div>
              <button onClick={copyInvite} className="flex w-full items-center justify-center gap-2 border border-border px-4 py-3 text-xs hover:bg-muted"><Copy size={14} />{copied ? 'Invite copied' : 'Copy invite link'}</button>
              <p className="text-[11px] text-muted-foreground">Share this link. The first visitor to join will play Black.</p>
            </div>}
          </div>

          <div className="border border-border p-5">
            <div className="mb-4 flex items-center gap-2"><Users size={16} /><h2 className="text-xl">Join a game</h2></div>
            <p className="mb-4 text-xs leading-6 text-muted-foreground">Have a room code from Darshan? Paste it here or open his invite link.</p>
            <input value={roomInput} onChange={(event) => setRoomInput(event.target.value)} placeholder="Enter room code" className="mb-3 w-full border border-border bg-background px-3 py-3 font-mono text-xs outline-none focus:border-foreground" />
            <button onClick={joinGame} disabled={!ready || busy || !!role || !roomInput.trim()} className="flex w-full items-center justify-center gap-2 border border-border px-4 py-3 text-xs font-semibold uppercase tracking-wider hover:bg-muted disabled:opacity-40"><Link2 size={14} />Join as challenger</button>
          </div>

          <div className="border border-border p-5">
            <div className="mb-3 flex items-center justify-between"><h2 className="text-xl">Game status</h2><span className="text-[10px] uppercase tracking-wider text-muted-foreground">{role ?? 'spectator'}</span></div>
            <p className="text-sm">{status}</p>
            {history.length > 0 && <p className="mt-3 break-words text-xs leading-6 text-muted-foreground">{history.join(' · ')}</p>}
            {role === 'host' && connected && <button onClick={resetGame} className="mt-4 flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground"><RotateCcw size={13} />New game</button>}
            {error && <p role="alert" className="mt-4 text-xs leading-5 text-red-500">{error}</p>}
          </div>
          <p className="text-[10px] leading-5 text-muted-foreground">Live moves use a peer-to-peer browser connection. Both players need this page open; no account is required.</p>
        </aside>
      </div>
    </main>
  );
}
