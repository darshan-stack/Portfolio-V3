import { navbarConfig } from '@/config/Navbar';
import { Link } from 'next-view-transitions';
import Image from 'next/image';
import React from 'react';

import Container from './Container';

export default function Navbar() {
  return (
    <Container className="sticky top-0 z-50 border-b border-border/50 backdrop-blur-sm bg-background/80">
      <div className="flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-4">
          <Link href="/" className="flex items-center gap-2">
            <Image
              className="h-8 w-8 rounded border border-border"
              src={navbarConfig.logo.src}
              alt={navbarConfig.logo.alt}
              width={32}
              height={32}
            />
            <span className="font-bold text-lg font-orbitron">{navbarConfig.name}</span>
          </Link>
          <nav className="flex items-center gap-6">
            {navbarConfig.navItems.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                className="text-sm font-medium text-foreground/60 hover:text-foreground transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </Container>
  );
}