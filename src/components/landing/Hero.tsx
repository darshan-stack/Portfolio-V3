import { heroConfig, skillComponents, socialLinks } from '@/config/Hero';
import { parseTemplate } from '@/lib/hero';
import { cn } from '@/lib/utils';
import { Link } from 'next-view-transitions';
import Image from 'next/image';
import React from 'react';

import Container from '../common/Container';
import Skill from '../common/Skill';
import CV from '../svgs/CV';
import Chat from '../svgs/Chat';
import { Button } from '../ui/button';
import { TypewriterEffectSmooth } from '../ui/typewriter-effect';

const buttonIcons = {
  CV: CV,
  Chat: Chat,
};

export default function Hero() {
  const { name, title, avatar, skills, description, buttons } = heroConfig;
  const avatarGlow = '/assets/avatar-glow.gif';
  const avatarBackGif = '/assets/logo-flip.gif';

  const renderDescription = () => {
    const parts = parseTemplate(description.template, skills);

    return parts.map((part) => {
      if (part.type === 'skill' && 'skill' in part && part.skill) {
        const SkillComponent =
          skillComponents[part.skill.component as keyof typeof skillComponents];
        return (
          <Skill key={part.key} name={part.skill.name} href={part.skill.href}>
            <SkillComponent />
          </Skill>
        );
      } else if (part.type === 'bold' && 'text' in part) {
        return (
          <b key={part.key} className="whitespace-pre-wrap">
            {part.text}
          </b>
        );
      } else if (part.type === 'text' && 'text' in part) {
        return (
          <span key={part.key} className="whitespace-pre-wrap">
            {part.text}
          </span>
        );
      }
      return null;
    });
  };

  return (
    <section className="relative min-h-[600px] md:min-h-[700px] flex items-center">
      <Container className="relative z-10 mx-auto max-w-5xl py-16 md:py-20">
        <div className="flex flex-col gap-2">
          <TypewriterEffectSmooth
            words={[
              { text: "Hii," },
              { text: "I" },
              { text: "am" },
              { text: "Darshan", className: "font-orbitron" },
              { text: "Mistari", className: "font-orbitron" },
              { text: "—" },
              { text: "ML", className: "font-orbitron" },
              { text: "&", className: "font-orbitron" },
              { text: "Robotics", className: "font-orbitron" },
              { text: "Developer", className: "font-orbitron" },
            ]}
            className="text-foreground drop-shadow-sm font-orbitron"
            cursorClassName="bg-foreground"
          />

          <div className="mt-4 max-w-2xl">
            {renderDescription()}
          </div>

          <div className="mt-8 flex gap-4">
            {buttons.map((button, index) => {
              const IconComponent =
                buttonIcons[button.icon as keyof typeof buttonIcons];
              return (
                <Button
                  key={index}
                  variant={button.variant as 'outline' | 'default'}
                  className={cn(
                    button.variant === 'outline' && 'border-foreground bg-transparent text-foreground hover:bg-foreground/10',
                    button.variant === 'default' && 'bg-foreground text-background hover:bg-foreground/80',
                  )}
                >
                  {IconComponent && <IconComponent />}
                  <Link href={button.href}>{button.text}</Link>
                </Button>
              );
            })}
          </div>

          <div className="mt-8 flex gap-6">
            {socialLinks.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                className="text-foreground/60 hover:text-foreground transition-colors"
                target="_blank"
                rel="noopener noreferrer"
              >
                <span className="size-6">{link.icon}</span>
              </Link>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}