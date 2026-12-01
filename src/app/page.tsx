import Container from '@/components/common/Container';
import About from '@/components/landing/About';
import Blog from '@/components/landing/Blog';
import PaperTail from '@/components/landing/PaperTail';
import CategorizedSkills from '@/components/landing/CategorizedSkills';
import CTA from '@/components/landing/CTA';
import Experience from '@/components/landing/Experience';
import Github from '@/components/landing/Github';
import Hero from '@/components/landing/Hero';
import Journey from '@/components/landing/Journey';
import OpenSource from '@/components/landing/OpenSource';
import Publications from '@/components/landing/Publications';
import ResearchProjects from '@/components/landing/ResearchProjects';
import Work from '@/components/landing/Projects';
import Setup from '@/components/landing/Setup';
import Technologies from '@/components/landing/Technologies';
import React from 'react';

export default function Page() {
  return (
    <>
      <Container className="min-h-screen py-16">
        <Hero />

        <Publications />

        <ResearchProjects />

        <OpenSource />

        <div className="py-16">
          <CategorizedSkills />
        </div>

        <div className="py-16">
          <Experience />
        </div>

        <div className="py-16">
          <Work />
        </div>

        <div className="py-16">
          <About />
        </div>

        <div className="py-16">
          <Github />
        </div>

        <Blog />
      </Container>

      <PaperTail />

      <Container className="min-h-screen py-16">
        <CTA />

        <Setup />

        <Journey />

        <Technologies />
      </Container>
    </>
  );
}