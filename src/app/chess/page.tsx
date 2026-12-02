import ChessClient from '@/components/chess/ChessClient';
import { generateMetadata as getMetadata } from '@/config/Meta';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  ...getMetadata('/chess'),
  title: 'Chess with Darshan | Darshan Mistari',
  description: 'Play an asynchronous chess game with Darshan. Make your move anytime and return later to continue.',
  manifest: '/chess.webmanifest',
};

export default function ChessPage() {
  return <ChessClient />;
}
