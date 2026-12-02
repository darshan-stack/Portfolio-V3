import ChessClient from '@/components/chess/ChessClient';
import { generateMetadata as getMetadata } from '@/config/Meta';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  ...getMetadata('/chess'),
  title: 'Play Chess with Darshan | Darshan Mistari',
  description: 'Challenge Darshan to a live multiplayer chess game. Create a room and invite a friend to play online.',
};

export default function ChessPage() {
  return <ChessClient />;
}
