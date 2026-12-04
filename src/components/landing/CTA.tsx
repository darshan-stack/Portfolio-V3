'use client';

import { ctaConfig } from '@/config/CTA';
import React from 'react';

import Container from '../common/Container';
import { Button } from '../ui/button';

export default function CTA() {
  const { href, linkText, preText } = ctaConfig;

  return (
    <Container className="mt-20">
      <div className="rounded-lg border border-border p-8">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-center text-base text-foreground/60 sm:text-left">
            {preText}
          </p>
          <Button variant="default" asChild>
            <a href={href}>{linkText}</a>
          </Button>
        </div>
      </div>
    </Container>
  );
}
