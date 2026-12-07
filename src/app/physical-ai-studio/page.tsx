import type { Metadata } from 'next';
import PhysicalAIPlayground from './PhysicalAIPlayground';

export const metadata: Metadata = {
  title: 'Physical AI Studio | Darshan Mistari',
  description: 'A lightweight browser-based robotics playground for building, moving and experimenting with virtual robots.',
};

export default function PhysicalAIStudioPage() {
  return <PhysicalAIPlayground />;
}
