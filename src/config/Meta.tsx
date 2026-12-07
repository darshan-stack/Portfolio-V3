import type { Metadata } from 'next';
import { about } from './About';
import { heroConfig } from './Hero';

export interface PageMeta {
  title: string;
  description: string;
  keywords?: string[];
  ogImage?: string;
  twitterCard?: 'summary' | 'summary_large_image';
}

export const siteConfig = {
  name: heroConfig.name,
  title: 'Eye of God | Robotics & Physical AI',
  description: 'Darshan Mistari — Robotics AI, Physical AI, autonomous systems and GPU computing.',
  url: process.env.NEXT_PUBLIC_URL || 'https://eye-of-god-1405.vercel.app',
  ogImage: '/meta/opengraph-image.png',
  author: {
    name: about.name,
    twitter: '@darshanmistaridz',
    github: 'darshan-stack',
    linkedin: 'darshanxdevs',
    email: 'darshanmistari14@gmail.com',
  },
  keywords: [
    'Darshan Mistari',
    'Robotics AI Engineer',
    'Physical AI',
    'ROS 2',
    'Autonomous Systems',
    'GPU Computing',
    'Computer Vision',
    'CUDA',
    'Robotics Portfolio',
  ],
};

export const pageMetadata: Record<string, PageMeta> = {
  '/': {
    title: 'Darshan Mistari | Robotics AI Engineer & Physical AI',
    description: 'Engineering intelligent autonomous systems with robotics, computer vision, simulation, GPU computing and edge AI.',
    keywords: ['Robotics AI Engineer', 'Physical AI', 'ROS 2', 'Autonomous Systems', 'GPU Computing', 'Computer Vision'],
    ogImage: '/meta/hero.png',
    twitterCard: 'summary_large_image',
  },
  '/contact': {
    title: 'Contact Darshan Mistari',
    description: 'Contact Darshan for robotics, Physical AI, GPU computing and engineering collaborations.',
    keywords: ['contact', 'robotics engineer', 'collaboration'],
    ogImage: '/assets/logo.png',
    twitterCard: 'summary',
  },
  '/work-experience': {
    title: 'Experience | Darshan Mistari',
    description: 'Professional experience and engineering work by Darshan Mistari.',
    keywords: ['experience', 'robotics', 'machine learning'],
    ogImage: '/meta/work.png',
    twitterCard: 'summary_large_image',
  },
  '/projects': {
    title: 'Engineering Projects | Darshan Mistari',
    description: 'Robotics, autonomous navigation, GPU inference and engineering systems built by Darshan Mistari.',
    keywords: ['robotics projects', 'ROS 2', 'autonomous navigation', 'GPU inference'],
    ogImage: '/meta/projects.png',
    twitterCard: 'summary_large_image',
  },
  '/blog': {
    title: 'Engineering Notes | Darshan Mistari',
    description: 'Technical writing about robotics, Physical AI, GPU computing and software engineering.',
    keywords: ['robotics blog', 'Physical AI', 'GPU computing'],
    ogImage: '/meta/blogs.png',
    twitterCard: 'summary_large_image',
  },
  '/resume': {
    title: 'Resume | Darshan Mistari',
    description: 'Resume, engineering skills, projects and professional background of Darshan Mistari.',
    keywords: ['resume', 'robotics engineer', 'AI engineer'],
    ogImage: '/meta/resume.png',
    twitterCard: 'summary',
  },
  '/gears': {
    title: 'Engineering Setup | Darshan Mistari',
    description: 'Development tools and engineering setup used for robotics and AI projects.',
    keywords: ['engineering setup', 'developer tools'],
    ogImage: '/meta/gears.png',
    twitterCard: 'summary_large_image',
  },
  '/setup': {
    title: 'Developer Setup Guide | Darshan Mistari',
    description: 'Development environment, tools and configuration notes.',
    keywords: ['developer setup', 'tools', 'configuration'],
    ogImage: '/meta/setup.png',
    twitterCard: 'summary_large_image',
  },
};

export function getPageMetadata(pathname: string): PageMeta {
  return pageMetadata[pathname] || pageMetadata['/'];
}

export function generateMetadata(pathname: string): Metadata {
  const pageMeta = getPageMetadata(pathname);
  return {
    metadataBase: new URL(siteConfig.url),
    title: pageMeta.title,
    description: pageMeta.description,
    keywords: pageMeta.keywords?.join(', '),
    authors: [{ name: siteConfig.author.name }],
    creator: siteConfig.author.name,
    openGraph: {
      type: 'website',
      url: `${siteConfig.url}${pathname}`,
      title: pageMeta.title,
      description: pageMeta.description,
      siteName: siteConfig.title,
      images: [{ url: pageMeta.ogImage || siteConfig.ogImage, width: 1200, height: 630, alt: pageMeta.title }],
    },
    twitter: {
      card: pageMeta.twitterCard || 'summary_large_image',
      title: pageMeta.title,
      description: pageMeta.description,
      creator: siteConfig.author.twitter,
      images: [pageMeta.ogImage || siteConfig.ogImage],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, 'max-video-preview': -1, 'max-image-preview': 'large', 'max-snippet': -1 },
    },
    alternates: { canonical: `${siteConfig.url}${pathname}` },
  };
}
