import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    service: 'physical-ai-lab',
    status: 'available',
    capabilities: ['project-catalog', 'engineering-principles'],
    benchmarks: {
      status: 'not-published',
      message: 'No verified benchmark artifact is connected to this endpoint yet.',
    },
    generatedAt: new Date().toISOString(),
  });
}
