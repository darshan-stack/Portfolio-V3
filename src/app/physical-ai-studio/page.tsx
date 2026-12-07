import type { Metadata } from 'next';
import PhysicalAIPlayground from './PhysicalAIPlayground';

export const metadata: Metadata = {
  title: 'Physical AI Studio | Darshan Mistari',
  description:
    'A lightweight browser robotics workspace with the original MIT-licensed low_cost_robot STL CAD assembly, URDF-based joint controls and a Three.js scene.',
};

export default function PhysicalAIStudioPage() {
  return <PhysicalAIPlayground />;
}
