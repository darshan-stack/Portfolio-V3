'use client';

import { Globe, Bookmark, FileText } from 'lucide-react';
import Image from 'next/image';
import React from 'react';

import Container from '../common/Container';
import SectionHeading from '../common/SectionHeading';

interface Publication {
  title: string;
  conference: string;
  year: number;
  status: 'Accepted' | 'Under Review' | 'Published';
  tags: string[];
  technologies?: { name: string; icon: string }[];
  url?: string;
  paper?: string;
  citation?: string;
}

const publications: Publication[] = [];

export default function Publications() {
  return (
    <Container className="mt-20">
      <SectionHeading subHeading="Papers" heading="Publications" />
      <div className="mt-8 space-y-4">
        {publications.length === 0 ? (
          <div className="text-center py-12 text-foreground/50">
            <p>No publications yet.</p>
          </div>
        ) : (
          publications.map((pub, index) => (
            <div
              key={index}
              className="border border-border rounded-lg p-5 hover:bg-foreground/5 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <h3 className="font-semibold text-base leading-tight mb-2">
                      {pub.title}
                    </h3>
                    <p className="text-xs text-foreground/50">
                      <span className="font-bold">{pub.conference}</span> • {pub.year} •{' '}
                      <span className="inline-block px-2 py-0.5 rounded text-[10px] font-medium border border-border">
                        {pub.status}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {pub.tags.map((tag, idx) => (
                    <span
                      key={idx}
                      className="text-[10px] px-2 py-0.5 rounded border border-border"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                {pub.technologies && pub.technologies.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {pub.technologies.map((tech, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-border"
                      >
                        <Image
                          src={tech.icon}
                          alt={tech.name}
                          width={16}
                          height={16}
                          className="flex-shrink-0"
                        />
                        <span className="text-[10px] font-mono text-foreground/60">{tech.name}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex gap-3 pt-1">
                  {pub.url && (
                    <a
                      href={pub.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] flex items-center gap-1 text-foreground/70 hover:text-foreground transition-colors"
                    >
                      <Globe className="w-3 h-3" />
                      Website
                    </a>
                  )}
                  {pub.paper && (
                    <a
                      href={pub.paper}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] flex items-center gap-1 text-foreground/70 hover:text-foreground transition-colors"
                    >
                      <FileText className="w-3 h-3" />
                      Paper
                    </a>
                  )}
                  {pub.citation && (
                    <button className="text-[10px] flex items-center gap-1 text-foreground/70 hover:text-foreground transition-colors">
                      <Bookmark className="w-3 h-3" />
                      Cite
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </Container>
  );
}