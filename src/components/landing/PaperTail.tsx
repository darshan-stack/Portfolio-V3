'use client';

import { dailyPapers } from '@/config/PaperTail';
import { Link } from 'next-view-transitions';
import Image from 'next/image';
import React from 'react';

import Container from '../common/Container';
import SectionHeading from '../common/SectionHeading';
import { Button } from '../ui/button';
import ArrowRight from '../svgs/ArrowRight';
import Calender from '../svgs/Calender';

export default function PaperTail() {
  return (
    <Container className="mt-20">
      <SectionHeading subHeading="Daily" heading="Paper-Tail" />
      <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
        {dailyPapers.slice(0, 2).map((paper) => {
          const formattedDate = new Date(paper.date).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          });

          return (
            <Link
              key={paper.id}
              href={`/paper-tail/${paper.id}`}
              className="block"
            >
              <div className="group h-full border border-border rounded-lg p-6 hover:bg-foreground/5 transition-colors">
                <div className="flex items-center justify-between mb-4">
                  <span className="font-mono text-xs uppercase tracking-widest text-foreground/50">
                    Log #{paper.logNumber}
                  </span>
                  {paper.isRecent && (
                    <span className="text-xs border border-border px-2 py-0.5 rounded">
                      Recent
                    </span>
                  )}
                </div>
                <h3 className="group-hover:text-foreground line-clamp-2 text-xl leading-tight font-semibold mb-4">
                  {paper.title}
                </h3>
                <div className="space-y-2 text-sm text-foreground/70">
                  <p><span className="font-semibold">Significance:</span> {paper.significance}</p>
                  <p><span className="font-semibold">Challenge:</span> {paper.challenge}</p>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {paper.tags.map((tag) => (
                    <span key={tag} className="text-xs border border-border px-2 py-0.5 rounded">
                      {tag}
                    </span>
                  ))}
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <time className="text-foreground/50 flex items-center gap-2 text-sm" dateTime={paper.date}>
                    <Calender className="size-4" /> {formattedDate}
                  </time>
                  <span className="text-foreground/50 flex items-center gap-2 underline-offset-4 hover:underline">
                    Read Paper <ArrowRight className="size-4" />
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
      <div className="mt-8 flex justify-center">
        <Button variant="outline" asChild>
          <Link href="/paper-tail">Show all papers</Link>
        </Button>
      </div>
    </Container>
  );
}