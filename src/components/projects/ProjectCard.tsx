'use client';

import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { type Project } from '@/types/project';
import { Link } from 'next-view-transitions';
import Image from 'next/image';
import React, { useState } from 'react';

import ArrowRight from '../svgs/ArrowRight';
import Github from '../svgs/Github';
import PlayCircle from '../svgs/PlayCircle';
import Website from '../svgs/Website';
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip';

interface ProjectCardProps {
  project: Project;
}

export function ProjectCard({ project }: ProjectCardProps) {
  const [dialogOpen, setDialogOpen] = useState<boolean>(false);

  return (
    <Card
      data-perch
      className="project-card group h-full w-full overflow-hidden rounded-sm border border-border bg-background p-0 shadow-none transition-colors hover:bg-foreground/[0.02]"
    >
      <CardHeader className="p-0">
        <div className="project-card-image group relative aspect-[16/6] overflow-hidden border-b border-border">
          {project.image ? (
            <Image
              className="h-full w-full object-cover"
              src={project.image}
              alt={project.title}
              width={1920}
              height={1080}
            />
          ) : (
            <div className="flex h-full items-end bg-muted/30 p-4">
              <span className="text-sm font-medium uppercase tracking-[0.16em] text-muted-foreground">
                {project.technologies[0]?.name ?? 'Project'}
              </span>
            </div>
          )}
          {project.video && (
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <div className="absolute inset-0 flex cursor-pointer items-center justify-center bg-black/25 opacity-0 transition-opacity duration-300 group-hover:opacity-100 hover:backdrop-blur-xs">
                  <button className="flex size-14 items-center justify-center rounded-full border border-white/70 bg-black/50 text-white transition-colors hover:bg-black/80">
                    <PlayCircle />
                  </button>
                </div>
              </DialogTrigger>
              <DialogContent className="w-full max-w-4xl border-0 p-0">
                <div className="aspect-video w-full">
                  <video
                    className="h-full w-full rounded-sm object-cover"
                    src={project.video}
                    autoPlay
                    loop
                    controls
                  />
                </div>
                <DialogTitle className="sr-only">{project.title}</DialogTitle>
              </DialogContent>
            </Dialog>
          )}
        </div>
      </CardHeader>

      <CardContent className="px-3 py-3">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Link href={project.projectDetailsPageSlug}>
              <h3 className="group-hover:text-foreground text-base leading-tight font-semibold hover:cursor-pointer hover:underline hover:underline-offset-4">
                {project.title}
              </h3>
            </Link>
            <div className="flex items-center gap-2">
              {project.link && (
                <Tooltip>
                  <TooltipTrigger>
                    <Link
                      className="text-foreground/60 hover:text-foreground flex size-6 items-center justify-center transition-colors"
                      href={project.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="View project website"
                    >
                      <Website />
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>View Website</p>
                  </TooltipContent>
                </Tooltip>
              )}
              {project.github && (
                <Tooltip>
                  <TooltipTrigger>
                    <Link
                      className="text-foreground/60 hover:text-foreground flex size-6 items-center justify-center transition-colors"
                      href={project.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="View project on GitHub"
                    >
                      <Github />
                    </Link>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>View GitHub</p>
                  </TooltipContent>
                </Tooltip>
              )}
            </div>
          </div>

          <p className="text-foreground/65 line-clamp-2 text-sm">
            {project.description}
          </p>

          <div>
            <h4 className="text-foreground/55 mb-1 text-[10px] font-medium uppercase tracking-[0.12em]">
              Technologies
            </h4>
            <div className="project-technologies flex flex-wrap gap-1">
              {project.technologies.map((technology, index) => (
                <Tooltip key={index}>
                  <TooltipTrigger>
                    {technology.icon ? (
                      <div className="size-4 transition-transform duration-200 hover:scale-110 hover:cursor-pointer">
                        {technology.icon}
                      </div>
                    ) : (
                      <span className="inline-flex items-center rounded-sm border border-border px-1.5 py-0.5 text-[10px] text-foreground/70">
                        {technology.name}
                      </span>
                    )}
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{technology.name}</p>
                  </TooltipContent>
                </Tooltip>
              ))}
            </div>
          </div>
        </div>
      </CardContent>

      {project.details && (
        <CardFooter className="flex justify-between px-3 pb-3 pt-0">
          {project.isWorking !== undefined ? (
            <div className="flex items-center gap-2 rounded-sm border border-border px-1.5 py-0.5 text-[10px] text-foreground/65">
              <span className="size-1.5 rounded-full bg-foreground/60" />
              {project.isWorking ? 'Operational' : 'In progress'}
            </div>
          ) : (
            <span />
          )}
          <Link
            href={project.projectDetailsPageSlug}
            className="text-foreground/65 hover:text-foreground flex items-center gap-1 text-xs underline-offset-4 transition-colors hover:underline"
          >
            View Details <ArrowRight className="size-4" />
          </Link>
        </CardFooter>
      )}
    </Card>
  );
}
