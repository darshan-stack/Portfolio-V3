'use client';

import { useMemo, useState } from 'react';

type LegalMove = { from: string; to: string; promotion?: string | null };
type Piece = { square: string; piece: string };
const FILES = 'abcdefgh';
const SYMBOLS: Record<string, string> = {
  K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙',
  k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟',
};

function readBoard(fen: string, orientation: 'w' | 'b'): Piece[] {
  const rows = fen.split(' ')[0].split('/');
  const result: Piece[] = [];
  const orderedRanks = orientation === 'w'
    ? rows.map((row, index) => ({ row, rank: 8 - index }))
    : rows.map((row, index) => ({ row, rank: 8 - index })).reverse();

  for (const { row, rank } of orderedRanks) {
    const cells: string[] = [];
    for (const token of row) {
      if (/\d/.test(token)) cells.push(...Array(Number(token)).fill(''));
      else cells.push(token);
    }
    const orderedCells = orientation === 'w' ? cells : [...cells].reverse();
    orderedCells.forEach((piece, index) => {
      if (!piece) return;
      const file = orientation === 'w' ? FILES[index] : FILES[7 - index];
      result.push({ square: file + rank, piece });
    });
  }
  return result;
}

export default function ChessBoard({
  fen, side, canMove, loadLegalMoves, makeMove,
}: {
  fen: string;
  side: 'w' | 'b';
  canMove: boolean;
  loadLegalMoves: (square: string) => Promise<LegalMove[]>;
  makeMove: (from: string, to: string) => Promise<void>;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [targets, setTargets] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const pieces = useMemo(() => readBoard(fen, side), [fen, side]);
  const pieceAt = useMemo(() => new Map(pieces.map((piece) => [piece.square, piece.piece])), [pieces]);
  const ranks = side === 'w' ? [8,7,6,5,4,3,2,1] : [1,2,3,4,5,6,7,8];
  const files = side === 'w' ? [...FILES] : [...FILES].reverse();

  async function onSquare(square: string) {
    if (!canMove || loading) return;
    if (selected && targets.includes(square)) {
      setLoading(true);
      try { await makeMove(selected, square); } finally {
        setSelected(null);
        setTargets([]);
        setLoading(false);
      }
      return;
    }
    const piece = pieceAt.get(square);
    const ownPiece = piece && (side === 'w' ? piece === piece.toUpperCase() : piece === piece.toLowerCase());
    if (ownPiece) {
      setSelected(square);
      setLoading(true);
      try {
        const moves = await loadLegalMoves(square);
        setTargets([...new Set(moves.map((move) => move.to))]);
      } finally {
        setLoading(false);
      }
    } else {
      setSelected(null);
      setTargets([]);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[560px] select-none overflow-hidden rounded-xl border border-black/10 bg-[#242424] p-2 shadow-2xl dark:border-white/10">
      <div className="grid grid-cols-8 overflow-hidden rounded-lg">
        {ranks.flatMap((rank, rowIndex) => files.map((file, colIndex) => {
          const square = file + rank;
          const piece = pieceAt.get(square);
          const light = (rowIndex + colIndex) % 2 === 0;
          const isTarget = targets.includes(square);
          const isSelected = selected === square;
          const isWhitePiece = piece ? piece === piece.toUpperCase() : false;
          return (
            <button
              key={square}
              type="button"
              onClick={() => void onSquare(square)}
              aria-label={square + (piece ? ' ' + piece : '')}
              className={[
                'relative flex aspect-square items-center justify-center transition-colors',
                'text-[clamp(1.7rem,6.2vw,3.7rem)] leading-none',
                light ? 'bg-[#eadfca]' : 'bg-[#77945b]',
                isSelected ? 'ring-4 ring-inset ring-amber-400' : '',
                canMove ? 'cursor-pointer' : 'cursor-default',
              ].join(' ')}
            >
              {piece && (
                <span className={isWhitePiece
                  ? 'drop-shadow-[0_2px_1px_rgba(0,0,0,0.65)] text-[#fffdf5]'
                  : 'drop-shadow-[0_2px_1px_rgba(255,255,255,0.22)] text-[#202020]'}>
                  {SYMBOLS[piece]}
                </span>
              )}
              {isTarget && <span className="absolute h-[28%] w-[28%] rounded-full bg-black/25" />}
              {rowIndex === 7 && (
                <span className={"absolute bottom-0.5 right-1 text-[9px] font-semibold " + (light ? "text-[#77945b]" : "text-[#eadfca]")}>
                  {file}
                </span>
              )}
              {colIndex === 0 && (
                <span className={"absolute left-1 top-0.5 text-[9px] font-semibold " + (light ? "text-[#77945b]" : "text-[#eadfca]")}>
                  {rank}
                </span>
              )}
            </button>
          );
        }))}
      </div>
      {!canMove && (
        <p className="px-2 pb-1 pt-3 text-center text-xs text-white/65">
          {side === 'b' ? 'Waiting for Darshan to play White.' : 'Waiting for the visitor to play Black.'}
        </p>
      )}
    </div>
  );
}
