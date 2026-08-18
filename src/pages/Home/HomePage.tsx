import React from 'react';
import { HeroSection } from '../../components/Hero/HeroSection';
import { IntroductionSection } from '../../components/Introduction/IntroductionSection';
import { SystemsGraph } from '../../components/Systems/SystemsGraph';
import { ProjectSection } from '../../components/Projects/ProjectSection';
import { AboutSection } from '../../components/About/AboutSection';
import { ContactSection } from '../../components/Contact/ContactSection';

interface HomePageProps {
  onSelectProject: (slug: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onSelectProject }) => {
  const handleExploreWork = () => {
    const element = document.getElementById('work');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <main className="w-full">
      {/* 02 — HERO */}
      <HeroSection onExploreWork={handleExploreWork} />

      {/* 03 — INTRODUCTION */}
      <IntroductionSection />

      {/* 04 — SYSTEMS / ENGINEERING MINDSET */}
      <SystemsGraph onSelectProject={onSelectProject} />

      {/* 05 — PROJECTS (CITYFLOW, OPTITRIAGE, SMART CLASSROOM) */}
      <ProjectSection onSelectProject={onSelectProject} />

      {/* 06 — ABOUT / APPROACH */}
      <AboutSection />

      {/* 07 — CONTACT */}
      <ContactSection />
    </main>
  );
};
