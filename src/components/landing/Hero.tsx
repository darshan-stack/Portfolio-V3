'use client';

import { heroConfig, skillComponents, socialLinks } from '@/config/Hero';
import { parseTemplate } from '@/lib/hero';
import { Link } from 'next-view-transitions';
import Image from 'next/image';
import React from 'react';

import Container from '../common/Container';
import CV from '../svgs/CV';
import Chat from '../svgs/Chat';

const buttonIcons = {
  CV,
  Chat,
};

export default function Hero() {
  const { name, title, avatar, skills, description, buttons } = heroConfig;
  const parts = parseTemplate(description.template, skills);

  return (
    <section className="hero-section" aria-labelledby="hero-title">
      <Container className="hero-layout">
        <div className="hero-copy">
          <p className="hero-kicker">
            Portfolio <span aria-hidden="true">/</span> Machine learning &amp;
            robotics
          </p>
          <h1 id="hero-title" className="hero-title">
            {name} <span>Mistari</span>
          </h1>
          <p className="hero-role">{title}</p>

          <p className="hero-description">
            {parts.map((part) => {
              if (part.type === 'skill' && 'skill' in part && part.skill) {
                const SkillComponent =
                  skillComponents[
                    part.skill.component as keyof typeof skillComponents
                  ];
                return (
                  <span key={part.key} className="hero-inline-skill">
                    <SkillComponent />
                    <span>{part.skill.name}</span>
                  </span>
                );
              }
              if (
                (part.type === 'bold' || part.type === 'text') &&
                'text' in part
              ) {
                return (
                  <React.Fragment key={part.key}>{part.text}</React.Fragment>
                );
              }
              return null;
            })}
          </p>

          <div className="hero-actions">
            {buttons.map((button, index) => {
              const IconComponent =
                buttonIcons[button.icon as keyof typeof buttonIcons];
              const isPrimary = button.variant === 'default';
              return (
                <Link
                  key={`${button.text}-${index}`}
                  href={button.href}
                  className={`hero-button ${isPrimary ? 'hero-button-primary' : ''}`}
                >
                  {IconComponent && <IconComponent />}
                  <span>{button.text}</span>
                </Link>
              );
            })}
          </div>

          <div className="hero-socials" aria-label="Social links">
            {socialLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                aria-label={link.name}
                title={link.name}
                target={link.href.startsWith('mailto:') ? undefined : '_blank'}
                rel={link.href.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
              >
                {link.icon}
              </a>
            ))}
          </div>
        </div>

        <div className="hero-portrait-wrap">
          <Image
            className="hero-portrait"
            src={avatar}
            alt="Portrait of Darshan Mistari"
            width={420}
            height={480}
            priority
          />
          <span className="hero-portrait-caption">Based in India</span>
        </div>
      </Container>
    </section>
  );
}
