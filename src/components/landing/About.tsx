import { about, mySkills } from '@/config/About';
import Image from 'next/image';
import React from 'react';

import Container from '../common/Container';
import SectionHeading from '../common/SectionHeading';

export default function About() {
  return (
    <Container className="mt-20">
      <SectionHeading subHeading="About" heading="Me" />
      <div className="mt-8 flex flex-col md:flex-row gap-8 items-start">
        <Image
          src="/assets/profile.png"
          alt="Darshan Mistari"
          width={240}
          height={240}
          className="size-60 rounded-lg object-cover"
        />
        <div className="flex-1">
          <h3 className="text-2xl font-bold">{about.name}</h3>
          <p className="mt-4 leading-relaxed text-foreground/70">{about.description}</p>
          <p className="mt-8 font-bold text-lg">Skills</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {mySkills.map((skill) => (
              <span
                key={skill.key}
                className="px-3 py-1 text-sm border border-border rounded"
              >
                {skill.key}
              </span>
            ))}
          </div>
        </div>
      </div>
    </Container>
  );
}