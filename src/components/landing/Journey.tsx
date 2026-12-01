import { journeyItems } from '@/config/Journey';
import { ArrowRight } from 'lucide-react';
import { Link } from 'next-view-transitions';
import React from 'react';

import Container from '../common/Container';
import SectionHeading from '../common/SectionHeading';

export default function Journey() {
  return (
    <Container className="mt-10">
      <SectionHeading subHeading="My" heading="Journey" />
      <div className="mt-8 flex flex-col gap-4">
        {journeyItems.map((item) => (
          <Link className="group" href={item.href} key={item.name}>
            <div className="flex flex-row items-center justify-between gap-4 px-4 py-3 rounded-lg border border-border hover:bg-foreground/5 transition-colors">
              <div className="flex items-center justify-center rounded border border-border p-2">
                {(() => {
                  const Icon = item.icon as React.ComponentType<{
                    className?: string;
                  }>;
                  return <Icon className="size-4" />;
                })()}
              </div>
              <div className="flex w-full flex-col">
                <h3 className="text-base font-semibold">{item.name}</h3>
                <p className="text-foreground/50 text-sm">{item.description}</p>
              </div>
              <ArrowRight className="hidden size-4 transition-all duration-300 group-hover:block text-foreground/50" />
            </div>
          </Link>
        ))}
      </div>
    </Container>
  );
}