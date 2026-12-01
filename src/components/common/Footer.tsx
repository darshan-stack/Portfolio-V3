import { footerConfig } from '@/config/Footer';
import React from 'react';

import Container from './Container';

export default function Footer() {
  return (
    <footer className="border-t border-border mt-24">
      <Container className="py-12">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="flex gap-6">
            {footerConfig.links.map((link) => (
              <a
                key={link.name}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-foreground/60 hover:text-foreground transition-colors"
              >
                {link.name}
              </a>
            ))}
          </div>
          <p className="text-xs text-foreground/40 uppercase tracking-widest">
            {footerConfig.copyright}
          </p>
          <p className="text-xs text-foreground/40">
            {footerConfig.text}
          </p>
        </div>
      </Container>
    </footer>
  );
}