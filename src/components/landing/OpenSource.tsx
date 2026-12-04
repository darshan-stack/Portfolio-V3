'use client';

import { ExternalLink, Github } from 'lucide-react';
import React from 'react';

import Container from '../common/Container';
import SectionHeading from '../common/SectionHeading';

const contributions = [
  {
    name: 'GitHub Projects',
    role: 'Personal engineering repositories',
    description: 'Explore practical work across robotics, autonomous navigation, developer tooling and AI systems. Repository activity and accepted upstream contributions are intentionally distinguished.',
    href: 'https://github.com/darshan-stack?tab=repositories',
    evidence: 'Browse repositories',
  },
  {
    name: 'Technical Writing',
    role: 'Engineering notes and explainers',
    description: 'Articles and experiments focused on Physical AI, robotics software, GPU computing and the engineering practices behind reliable systems.',
    href: 'https://medium.com/@darshanmistaridz',
    evidence: 'Read articles',
  },
];

export default function OpenSource() {
  return (
    <Container className="mt-20">
      <SectionHeading subHeading="Community" heading="Open Source & Writing" />
      <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
        {contributions.map((item) => (
          <article key={item.name} className="rounded-lg border border-border p-6 transition-colors hover:bg-foreground/5">
            <div className="space-y-3">
              <h3 className="text-base font-bold">{item.name}</h3>
              <p className="text-xs font-semibold uppercase tracking-wider text-foreground/50">{item.role}</p>
              <p className="text-sm leading-relaxed text-foreground/70">{item.description}</p>
              <a href={item.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-xs underline underline-offset-4">
                <Github className="h-3.5 w-3.5" /> {item.evidence} <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </article>
        ))}
      </div>
    </Container>
  );
}
