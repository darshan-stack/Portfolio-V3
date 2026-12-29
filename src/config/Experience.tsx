import Image from 'next/image';

export interface Technology {
  name: string;
  href: string;
  icon: React.ReactNode;
}

export interface Experience {
  company: string;
  position: string;
  location: string;
  image: string;
  description: string[];
  startDate: string;
  endDate: string;
  website: string;
  x?: string;
  linkedin?: string;
  github?: string;
  technologies: Technology[];
  isCurrent: boolean;
  isBlur?: boolean;
}

export const experiences: Experience[] = [
  {
    company: 'Imperium Technologies',
    position: 'Software Engineer',
    location: '—',
    image: '/assets/logo.png',
    description: [
      'Built a community and alumni portal for colleges using Python and Flask, including authentication and role-based access.',
      'Implemented user profiles, events, job posts and chat features.',
      'Designed and integrated the database, and handled application deployment and CI/CD.',
    ],
    startDate: 'Jan 2024',
    endDate: 'Jun 2026',
    website: '',
    technologies: [],
    isCurrent: false,
  },
];
