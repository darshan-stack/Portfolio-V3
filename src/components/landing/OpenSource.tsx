'use client';

import { ChevronDown, ExternalLink } from 'lucide-react';
import React, { useState } from 'react';
import Image from 'next/image';

import Container from '../common/Container';
import SectionHeading from '../common/SectionHeading';

interface Technology {
  name: string;
  iconPath: string;
}

interface OSContribution {
  platform: string;
  platformIconPath: string;
  role: string;
  yearRange: string;
  location: string;
  technologies: Technology[];
  details?: string;
  url: string;
}

const contributions: OSContribution[] = [
  {
    platform: 'Kaggle',
    platformIconPath: '/skills/kaggle.svg',
    role: 'Open Source Contributor',
    yearRange: '2023 - Present',
    location: 'Remote',
    technologies: [
      { name: 'Python', iconPath: '/skills/python.svg' },
      { name: 'PyTorch', iconPath: '/skills/pytorch.svg' },
      { name: 'TensorFlow', iconPath: '/skills/tensorflow.svg' },
      { name: 'scikit-learn', iconPath: '/skills/scikit-learn.svg' },
    ],
    details: 'Ranked top 1% in multiple ML competitions|Published 15+ notebooks with practical implementations|Contributed to community discussions',
    url: 'https://kaggle.com/satyam',
  },
  {
    platform: 'Hugging Face',
    platformIconPath: '/skills/huggingface.svg',
    role: 'Open Source Contributor',
    yearRange: '2023 - Present',
    location: 'Remote',
    technologies: [
      { name: 'Transformers', iconPath: '/skills/huggingface.svg' },
      { name: 'PyTorch', iconPath: '/skills/pytorch.svg' },
      { name: 'TensorFlow', iconPath: '/skills/tensorflow.svg' },
      { name: 'Python', iconPath: '/skills/python.svg' },
    ],
    details: 'Published 8+ fine-tuned transformer models|Created datasets for domain-specific applications|Maintained model cards with documentation',
    url: 'https://huggingface.co/satyam',
  },
];

export default function OpenSource() {
  const [expandedItems, setExpandedItems] = useState<Set<number>>(new Set());

  const toggleDetails = (index: number) => {
    const newExpanded = new Set(expandedItems);
    if (newExpanded.has(index)) {
      newExpanded.delete(index);
    } else {
      newExpanded.add(index);
    }
    setExpandedItems(newExpanded);
  };

  return (
    <Container className="mt-20">
      <SectionHeading subHeading="Community" heading="Open Source" />
      <div className="mt-8 space-y-8">
        {contributions.map((contribution, index) => {
          const isExpanded = expandedItems.has(index);

          return (
            <div key={index} className="border border-border rounded-lg p-6 hover:bg-foreground/5 transition-colors">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <Image
                    src={contribution.platformIconPath}
                    alt={contribution.platform}
                    width={24}
                    height={24}
                    className="flex-shrink-0"
                  />
                  <a
                    href={contribution.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-base font-bold hover:underline decoration-1 underline-offset-2 flex items-center gap-1.5 transition-colors"
                  >
                    {contribution.platform}
                    <ExternalLink size={12} className="opacity-50 hover:opacity-100 transition-opacity" />
                  </a>
                </div>
                <div className="text-right flex flex-col gap-0.5">
                  <p className="text-xs font-mono text-foreground/50 tracking-tight">
                    {contribution.yearRange}
                  </p>
                  <p className="text-xs font-mono text-foreground/40 tracking-tight">
                    {contribution.location}
                  </p>
                </div>
              </div>

              <p className="text-sm font-mono font-bold mb-4">{contribution.role}</p>

              <div className="flex flex-wrap gap-2 mb-4">
                {contribution.technologies.map((tech, techIdx) => (
                  <div key={techIdx} className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-border">
                    <Image
                      src={tech.iconPath}
                      alt={tech.name}
                      width={18}
                      height={18}
                      className="flex-shrink-0"
                    />
                    <span className="text-sm font-mono whitespace-nowrap">{tech.name}</span>
                  </div>
                ))}
              </div>

              <button
                onClick={() => toggleDetails(index)}
                className="flex items-center gap-1.5 text-xs font-mono text-foreground/50 hover:text-foreground transition-colors"
              >
                <ChevronDown
                  size={13}
                  className={`transform transition-transform duration-200 ${isExpanded ? 'rotate-180' : 'rotate-0'}`}
                />
                <span className="hover:underline underline-offset-2">View details</span>
              </button>

              {isExpanded && contribution.details && (
                <div className="mt-4 pt-4 border-t border-border animate-fade-in-up">
                  <ul className="space-y-2">
                    {contribution.details.split('|').map((point, idx) => (
                      <li key={idx} className="flex gap-2 text-sm font-mono text-foreground/60 leading-relaxed">
                        <span className="text-foreground/40 mt-0.5">•</span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Container>
  );
}