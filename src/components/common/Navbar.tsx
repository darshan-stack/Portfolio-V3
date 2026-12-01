'use client';

import { navbarConfig } from '@/config/Navbar';
import { Link } from 'next-view-transitions';
import Image from 'next/image';
import React from 'react';

export default function Navbar() {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link
          href="/"
          className="site-brand"
          aria-label="Darshan Mistari, home"
        >
          <Image
            className="site-brand-mark"
            src={navbarConfig.logo.src}
            alt={navbarConfig.logo.alt}
            width={36}
            height={36}
            priority
          />
          <span className="site-brand-name">Darshan Mistari</span>
        </Link>

        <nav className="site-nav" aria-label="Main navigation">
          {navbarConfig.navItems.map((item) => (
            <Link key={item.label} href={item.href} className="site-nav-link">
              {item.label}
            </Link>
          ))}
          <Link href="/contact" className="site-nav-link">
            Contact
          </Link>
        </nav>
      </div>
    </header>
  );
}
