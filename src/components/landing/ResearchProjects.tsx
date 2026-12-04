'use client';

import { ExternalLink, Github } from 'lucide-react';
import Image from 'next/image';
import React from 'react';

import Container from '../common/Container';
import SectionHeading from '../common/SectionHeading';

interface ResearchProject {
  title: string;
  description: string;
  status: string;
  tags: string[];
  github?: string;
  architectureImage: string;
  architectureAlt: string;
}

const projects: ResearchProject[] = [
  {
    title: 'Adaptive Sign-to-Speech Smart Glove',
    description:
      'A software-first gesture communication system concept combining webcam-based recognition, virtual glove input, personalized gesture learning and multilingual speech output.',
    status: 'Prototype / academic project',
    tags: ['Computer Vision', 'Gesture Recognition', 'Multimodal ML', 'Accessibility'],
    github: 'https://github.com/darshan-stack/hand-glove',
    architectureImage: '/projects/smart-glove-architecture.svg',
    architectureAlt: 'Software-first smart glove pipeline from camera input to multilingual speech',
  },
  {
    title: 'Adaptive Variable-Resolution LiDAR Mapping',
    description:
      'Research direction for 2.5D LiDAR mapping in dynamic environments, focused on representing nearby geometry with higher detail while managing compute and map size.',
    status: 'Research / development',
    tags: ['LiDAR', '2.5D Mapping', 'Robotics', 'Perception'],
    github: 'https://github.com/darshan-stack/DRDO',
    architectureImage: '/projects/drdo-lidar-architecture.svg',
    architectureAlt: 'Conceptual adaptive-resolution LiDAR mapping pipeline from point cloud to 2.5D map',
  },
];

export default function ResearchProjects() {
  return (
    <Container className="mt-20">
      <SectionHeading subHeading="Research & Experiments" heading="Applied Robotics Research" />
      <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
        {projects.map((project) => (
          <article key={project.title} className="overflow-hidden rounded-lg border border-border transition-colors hover:bg-foreground/5">
            <div className="space-y-4 p-6">
              <div>
                <h3 className="mb-2 text-base font-bold">{project.title}</h3>
                <p className="text-xs font-semibold uppercase tracking-wider text-foreground/50">{project.status}</p>
              </div>
              <p className="text-sm leading-relaxed text-foreground/70">{project.description}</p>
              <div className="flex flex-wrap gap-2">
                {project.tags.map((tag) => (
                  <span key={tag} className="rounded border border-border px-2 py-1 text-xs">{tag}</span>
                ))}
              </div>
              <a href={project.github} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded border border-border px-3 py-2 text-xs transition-colors hover:bg-foreground/5">
                <Github className="h-3.5 w-3.5" /> Repository <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <div className="border-t border-border bg-black p-3">
              <Image
                src={project.architectureImage}
                alt={project.architectureAlt}
                width={1200}
                height={520}
                className="h-auto w-full rounded"
              />
            </div>
          </article>
        ))}
      </div>
    </Container>
  );
}
