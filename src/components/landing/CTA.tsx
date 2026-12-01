'use client';

import { ctaConfig } from '@/config/CTA';
import Image from 'next/image';
import React from 'react';

import Container from '../common/Container';
import SectionHeading from '../common/SectionHeading';
import { Button } from '../ui/button';

export default function CTA() {
  const { profileImage, profileAlt, linkText, calLink, preText } = ctaConfig;

  return (
    <Container className="mt-20">
      <div className="rounded-lg border border-border p-8">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-center text-base text-foreground/60 sm:text-left">
            {preText}
          </p>
          <div className="w-full sm:w-auto">
            <Button variant="default" asChild>
              <a href={`https://cal.com/${calLink}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2">
                <div className="h-5 w-5 flex-shrink-0 overflow-hidden rounded-full">
                  <Image
                    alt={profileAlt}
                    width={20}
                    height={20}
                    className="h-full w-full object-cover"
                    src={profileImage}
                    style={{ color: 'transparent' }}
                  />
                </div>
                <span>{linkText}</span>
              </a>
            </Button>
          </div>
        </div>
      </div>
    </Container>
  );
}