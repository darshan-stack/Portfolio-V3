'use client';

import { Award, Medal, Trophy } from 'lucide-react';
import React from 'react';

import Container from '../common/Container';
import SectionHeading from '../common/SectionHeading';

const highlights = [
  {
    title: 'NXP Cup India 2026',
    result: 'Qualified for Regional Finale',
    detail: 'Team ID 3578',
    icon: Trophy,
  },
  {
    title: 'Smart India Hackathon 2025',
    result: 'Finalist',
    detail: 'Team Visam-X',
    icon: Medal,
  },
  {
    title: 'e-Yantra Robotics Competition',
    result: 'Stage 1',
    detail: 'Warehouse drone challenge',
    icon: Award,
  },
];

export default function EngineeringHighlights() {
  return (
    <Container className="mt-16">
      <SectionHeading subHeading="Milestones" heading="Engineering Highlights" />
      <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
        {highlights.map((item) => {
          const Icon = item.icon;
          return (
            <article key={item.title} className="rounded-lg border border-border p-5">
              <div className="mb-4 inline-flex rounded-md border border-border p-2">
                <Icon className="size-5" aria-hidden="true" />
              </div>
              <h3 className="font-semibold">{item.title}</h3>
              <p className="mt-2 text-sm font-medium">{item.result}</p>
              <p className="mt-1 text-sm text-foreground/60">{item.detail}</p>
            </article>
          );
        })}
      </div>
    </Container>
  );
}
