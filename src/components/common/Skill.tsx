import { Link } from 'next-view-transitions';
import React from 'react';

interface SkillProps {
  name: string;
  href: string;
  children: React.ReactNode;
}

export default function Skill({ name, href, children }: SkillProps) {
  return (
    <Link
      href={href ?? ''}
      target="_blank"
      data-perch
      className="inline-flex items-center self-end rounded-md border border-border bg-foreground/5 backdrop-blur-sm px-2.5 py-1.5 text-sm transition-all hover:bg-foreground/10"
    >
      <div className="size-5 flex-shrink-0">{children}</div>
      <p className="ml-2 text-sm font-bold">{name}</p>
    </Link>
  );
}