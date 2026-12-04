import About from '@/components/landing/About';
import Blog from '@/components/landing/Blog';
import CTA from '@/components/landing/CTA';
import CategorizedSkills from '@/components/landing/CategorizedSkills';
import Experience from '@/components/landing/Experience';
import EngineeringHighlights from '@/components/landing/EngineeringHighlights';
import Github from '@/components/landing/Github';
import Hero from '@/components/landing/Hero';
import Journey from '@/components/landing/Journey';
import OpenSource from '@/components/landing/OpenSource';
import Work from '@/components/landing/Projects';
import ResearchProjects from '@/components/landing/ResearchProjects';
import Setup from '@/components/landing/Setup';
import Technologies from '@/components/landing/Technologies';

export default function Page() {
  return (
    <div className="home-page">
      <Hero />

      <div className="home-sections">
        <EngineeringHighlights />
        <Experience />
        <Work />
        <ResearchProjects />
        <OpenSource />
        <About />
        <CategorizedSkills />
        <Technologies />
        <Github />
        <Blog />
        <Journey />
        <Setup />
        <CTA />
      </div>
    </div>
  );
}
