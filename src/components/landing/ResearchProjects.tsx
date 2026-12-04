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
    title: 'Adaptive Sign-to-Speech Smart Glove',
    description:
      'A gesture-to-speech project exploring five flex sensors, IMU sensor fusion, user calibration, temporal validation, personalized gestures and multilingual speech. Camera-assisted recognition is a later phase.',
    status: 'Development / academic project',
    tags: ['Flex + IMU Sensors', 'Gesture Recognition', 'Personalization', 'Accessibility'],
    github: 'https://github.com/darshan-stack/hand-glove',
    architectureImage: '/projects/smart-glove-architecture.svg',
    architectureAlt: 'Planned sensor-based smart glove architecture from flex sensors and IMU to multilingual speech',
  },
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
              <div className="flex flex-wrap gap-2">
                <a href={project.github} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded border border-border px-3 py-2 text-xs transition-colors hover:bg-foreground/5">
                  <Github className="h-3.5 w-3.5" /> Repository <ExternalLink className="h-3 w-3" />
                </a>
                {project.caseStudy && (
                  <Link href={project.caseStudy} className="inline-flex items-center gap-2 rounded border border-border px-3 py-2 text-xs transition-colors hover:bg-foreground/5">
                    <BookOpen className="h-3.5 w-3.5" /> Case study
                  </Link>
                )}
                {project.guide && (
                  <a href={project.guide} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded border border-border px-3 py-2 text-xs transition-colors hover:bg-foreground/5">
                    <ExternalLink className="h-3.5 w-3.5" /> Demo & benchmark guide
                  </a>
                )}
              </div>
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
