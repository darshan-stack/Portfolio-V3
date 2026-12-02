import type { Metadata } from 'next';
import ChessAdminClient from '@/components/chess/ChessAdminClient';

export const metadata: Metadata = {
  title: 'Chess Control Room | Darshan Mistari',
  robots: { index: false, follow: false },
};

export default function ChessAdminPage() {
  return <ChessAdminClient />;
}
