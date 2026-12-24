import React from 'react';
import { HeroSection } from '../../components/Hero/HeroSection';
import { IntroductionSection } from '../../components/Introduction/IntroductionSection';
import { SystemsGraph } from '../../components/Systems/SystemsGraph';
import { ProjectSection } from '../../components/Projects/ProjectSection';
import { AboutSection } from '../../components/About/AboutSection';
import { ContactSection } from '../../components/Contact/ContactSection';
import { getScrollBehavior, useReducedMotion } from '../../hooks/useReducedMotion';

interface HomePageProps {
  onSelectProject: (slug: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onSelectProject }) => {
  const isReducedMotion = useReducedMotion();

  const handleExploreWork = () => {
    const element = document.getElementById('work');
    if (element) {
      element.scrollIntoView({ behavior: getScrollBehavior(isReducedMotion) });
    }
  };

  return (
    <main id="main-content" className="w-full xl:pr-14">
      {/* 01 — HERO */}
      <HeroSection onExploreWork={handleExploreWork} onSelectProject={onSelectProject} />

      {/* 02 — INTRODUCTION */}
      <IntroductionSection />

      {/* 03 — SYSTEMS / ENGINEERING MINDSET */}
      <SystemsGraph onSelectProject={onSelectProject} />

      {/* 04 — PROJECTS */}
      <ProjectSection onSelectProject={onSelectProject} />

      {/* 05 — ABOUT / APPROACH */}
      <AboutSection />

      {/* 06 — CONTACT */}
      <ContactSection />
    </main>
  );
};
