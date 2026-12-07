import type { Metadata } from 'next';
import PhysicalAIPlayground from './PhysicalAIPlayground';

export const metadata: Metadata = {
  title: 'Physical AI Studio | Darshan Mistari',
  description:
    'A lightweight browser-based 3D robotics workspace for arranging objects, exploring articulated robot poses and experimenting with scenes.',
};

export default function PhysicalAIStudioPage() {
  return <PhysicalAIPlayground />;
}
