'use client';

import { BookOpen, ExternalLink, Github } from 'lucide-react';
import Image from 'next/image';
import { Link } from 'next-view-transitions';
import React from 'react';

import Container from '../common/Container';
import SectionHeading from '../common/SectionHeading';

interface ResearchProject {
  title: string;
  description: string;
  status: string;
  tags: string[];
  github: string;
  architectureImage: string;
  architectureAlt: string;
  caseStudy?: string;
  guide?: string;
}

const projects: ResearchProject[] = [
  {
    title: 'FFEM - Adaptive 2.5D LiDAR Mapping',
    description:
      'A research prototype for adaptive 2.5D mapping, dynamic-environment perception and risk-aware planning. The repository includes deterministic replay, a ROS 2/CARLA integration path, a local dashboard and evaluation scripts; formal held-out metrics remain pending.',
    status: 'Research prototype / metrics pending',
    tags: ['LiDAR', '2.5D Mapping', 'ROS 2', 'PyTorch', 'CARLA'],
    github: 'https://github.com/darshan-stack/DRDO',
    architectureImage: '/projects/drdo-lidar-architecture.svg',
    architectureAlt: 'Conceptual adaptive-resolution LiDAR mapping pipeline from point cloud to 2.5D map',
    caseStudy: '/projects/ffem-lidar-mapping',
    guide: 'https://github.com/darshan-stack/DRDO/blob/main/docs/DEMO_AND_BENCHMARKS.md',
  },
];

export default function ResearchProjects() {
  return (
    <Container className="mt-12">
      <SectionHeading subHeading="Research & Experiments" heading="Applied Robotics Research" />
      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        {projects.map((project) => (
          <article key={project.title} className="overflow-hidden rounded-lg border border-border transition-colors hover:bg-foreground/5">
            <div className="space-y-2 p-4">
              <div>
                <h3 className="mb-1 text-sm font-bold">{project.title}</h3>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-foreground/50">{project.status}</p>
              </div>
              <p className="line-clamp-2 text-xs leading-relaxed text-foreground/70">{project.description}</p>
              <div className="flex flex-wrap gap-1.5">
                {project.tags.map((tag) => (
                  <span key={tag} className="rounded border border-border px-1.5 py-0.5 text-[10px]">{tag}</span>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <a href={project.github} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded border border-border px-2 py-1 text-[10px] transition-colors hover:bg-foreground/5">
                  <Github className="h-3 w-3" /> Repository <ExternalLink className="h-2.5 w-2.5" />
                </a>
                {project.caseStudy && (
                  <Link href={project.caseStudy} className="inline-flex items-center gap-1.5 rounded border border-border px-2 py-1 text-[10px] transition-colors hover:bg-foreground/5">
                    <BookOpen className="h-3 w-3" /> Case study
                  </Link>
                )}
                {project.guide && (
                  <a href={project.guide} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded border border-border px-2 py-1 text-[10px] transition-colors hover:bg-foreground/5">
                    <ExternalLink className="h-3 w-3" /> Demo guide
                  </a>
                )}
              </div>
            </div>
            <div className="border-t border-border bg-black p-2">
              <Image
                src={project.architectureImage}
                alt={project.architectureAlt}
                width={1200}
                height={520}
                className="h-28 w-full rounded object-contain"
              />
            </div>
          </article>
        ))}
      </div>
    </Container>
  );
}
