import { footerConfig } from '@/config/Footer';
import React from 'react';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <nav className="site-footer-links" aria-label="Social links">
          {footerConfig.links.map((link) => (
            <a
              key={link.name}
              href={link.href}
              target={link.href.startsWith('mailto:') ? undefined : '_blank'}
              rel={link.href.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
            >
              {link.name}
            </a>
          ))}
        </nav>
        <div className="site-footer-meta">
          <p className="site-footer-copy">{footerConfig.copyright}</p>
          <p className="site-footer-note">{footerConfig.text}</p>
        </div>
      </div>
    </footer>
  );
}
