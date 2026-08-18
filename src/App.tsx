/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { TopNavBar } from './components/Navigation/TopNavBar';
import { Footer } from './components/Footer/Footer';
import { HomePage } from './pages/Home/HomePage';
import { CaseStudyPage } from './pages/CaseStudy/CaseStudyPage';

export default function App() {
  const [currentPath, setCurrentPath] = useState<string>(() => {
    return window.location.pathname || '/';
  });

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname || '/');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (path: string, hash?: string) => {
    setCurrentPath(path);
    const newUrl = hash ? `${path}#${hash}` : path;
    window.history.pushState({}, '', newUrl);

    if (hash) {
      setTimeout(() => {
        const el = document.getElementById(hash);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSelectProject = (slug: string) => {
    navigateTo(`/projects/${slug}`);
  };

  // Route matching
  const isCaseStudy = currentPath.startsWith('/projects/');
  const caseStudySlug = isCaseStudy ? currentPath.replace('/projects/', '') : '';

  return (
    <div className="min-h-screen bg-[#08090A] text-[#e2e2e5] flex flex-col justify-between selection:bg-[#6C8CFF] selection:text-[#08090A]">
      <TopNavBar currentRoute={currentPath} onNavigate={navigateTo} />

      <div className="flex-1 w-full">
        {isCaseStudy && caseStudySlug ? (
          <CaseStudyPage slug={caseStudySlug} onNavigate={navigateTo} />
        ) : (
          <HomePage onSelectProject={handleSelectProject} />
        )}
      </div>

      <Footer />
    </div>
  );
}
