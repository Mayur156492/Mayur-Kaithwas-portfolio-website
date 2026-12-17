/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { TopNavBar } from './components/Navigation/TopNavBar';
import { Footer } from './components/Footer/Footer';
import { HomePage } from './pages/Home/HomePage';
import { getProjectBySlug } from './data/projects';
import { getScrollBehavior, useReducedMotion } from './hooks/useReducedMotion';

const CaseStudyPage = lazy(() =>
  import('./pages/CaseStudy/CaseStudyPage').then((m) => ({ default: m.CaseStudyPage }))
);

const DEFAULT_TITLE = 'Mayur Kaithwas — Developer | Intelligent Systems';
const DEFAULT_DESCRIPTION =
  'Mayur Kaithwas is a developer interested in AI, intelligent systems, emerging technologies, and building complex software and hardware systems.';

function normalizePath(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, '');
  return trimmed === '' ? '/' : trimmed;
}

function scrollToHashElement(hashId: string, behavior: ScrollBehavior, attempts = 8): void {
  const cleanId = hashId.replace(/^#/, '');
  if (!cleanId) return;

  const tryScroll = (remaining: number) => {
    const el = document.getElementById(cleanId);
    if (el) {
      el.scrollIntoView({ behavior });
      return;
    }
    if (remaining > 0) {
      window.setTimeout(() => tryScroll(remaining - 1), 60);
    }
  };

  tryScroll(attempts);
}

export default function App() {
  const [currentPath, setCurrentPath] = useState<string>(() =>
    normalizePath(window.location.pathname)
  );
  const isReducedMotion = useReducedMotion();
  const scrollPositionsRef = useRef<Map<string, number>>(new Map());
  const pendingRestoreScrollRef = useRef<number | null>(null);

  const isHome = currentPath === '/';
  const isCaseStudy = currentPath.startsWith('/projects/');
  const caseStudySlug = isCaseStudy ? currentPath.slice('/projects/'.length) : '';
  const isValidCaseStudy = isCaseStudy && Boolean(caseStudySlug) && !caseStudySlug.includes('/');
  const isNotFound = !isHome && !isValidCaseStudy;

  // Sync canonical URL on initial load if trailing slash was stripped
  useEffect(() => {
    const normalized = normalizePath(window.location.pathname);
    if (window.location.pathname !== normalized) {
      window.history.replaceState(null, '', `${normalized}${window.location.hash}`);
    }
    if (window.location.hash) {
      scrollToHashElement(window.location.hash, getScrollBehavior(isReducedMotion));
    }
    // Run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update document title and meta description per route
  useEffect(() => {
    let nextTitle = DEFAULT_TITLE;
    let nextDesc = DEFAULT_DESCRIPTION;

    if (isValidCaseStudy) {
      const project = getProjectBySlug(caseStudySlug);
      if (project) {
        nextTitle = `${project.title} — Technical Case Study | Mayur Kaithwas`;
        nextDesc = project.shortDescription;
      } else {
        nextTitle = 'Case Study Not Found | Mayur Kaithwas';
      }
    } else if (isNotFound) {
      nextTitle = 'Page Not Found | Mayur Kaithwas';
    }

    document.title = nextTitle;
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) {
      descMeta.setAttribute('content', nextDesc);
    }
  }, [isValidCaseStudy, caseStudySlug, isNotFound]);

  useEffect(() => {
    const handlePopState = () => {
      const nextPath = normalizePath(window.location.pathname);
      const savedY = scrollPositionsRef.current.get(nextPath);
      pendingRestoreScrollRef.current = typeof savedY === 'number' ? savedY : 0;
      setCurrentPath(nextPath);

      if (window.location.hash) {
        pendingRestoreScrollRef.current = null;
        scrollToHashElement(window.location.hash, getScrollBehavior(isReducedMotion));
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [isReducedMotion]);

  // Apply scroll restoration after route change renders
  useEffect(() => {
    if (pendingRestoreScrollRef.current !== null) {
      const y = pendingRestoreScrollRef.current;
      pendingRestoreScrollRef.current = null;
      requestAnimationFrame(() => {
        window.scrollTo({ top: y, behavior: 'auto' });
      });
    }
  }, [currentPath]);

  const navigateTo = useCallback(
    (rawPath: string, hash?: string) => {
      const targetPath = normalizePath(rawPath);
      const currentNormalized = normalizePath(window.location.pathname);

      if (currentNormalized !== targetPath) {
        scrollPositionsRef.current.set(currentNormalized, window.scrollY);
      }

      const newUrl = hash ? `${targetPath}#${hash}` : targetPath;
      if (`${window.location.pathname}${window.location.hash}` !== newUrl) {
        window.history.pushState({ path: targetPath }, '', newUrl);
      }

      setCurrentPath(targetPath);

      if (hash) {
        scrollToHashElement(hash, getScrollBehavior(isReducedMotion));
      } else {
        window.scrollTo({ top: 0, behavior: getScrollBehavior(isReducedMotion) });
      }
    },
    [isReducedMotion]
  );

  const handleSelectProject = useCallback(
    (slug: string) => {
      navigateTo(`/projects/${slug}`);
    },
    [navigateTo]
  );

  return (
    <div className="min-h-screen bg-[#08090A] text-[#e2e2e5] flex flex-col justify-between selection:bg-[#6C8CFF] selection:text-[#08090A]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <TopNavBar currentRoute={currentPath} onNavigate={navigateTo} />

      <div className="flex-1 w-full">
        {isValidCaseStudy ? (
          <Suspense
            fallback={
              <main
                id="main-content"
                className="min-h-screen flex items-center justify-center bg-[#08090A] font-mono text-xs text-[#8e909f] uppercase tracking-widest"
              >
                LOADING TECHNICAL CASE STUDY...
              </main>
            }
          >
            <CaseStudyPage slug={caseStudySlug} onNavigate={navigateTo} />
          </Suspense>
        ) : isNotFound ? (
          <main
            id="main-content"
            className="min-h-screen flex flex-col items-center justify-center bg-[#08090A] text-white p-6 font-mono"
          >
            <div className="text-xs text-[#6C8CFF] uppercase tracking-widest mb-3">
              HTTP 404 // ROUTE NOT FOUND
            </div>
            <h1 className="font-display text-3xl md:text-4xl font-bold mb-4 tracking-tight">
              System Route Unavailable
            </h1>
            <p className="font-sans text-sm text-[#8e909f] mb-8 text-center max-w-md">
              No portfolio section or technical case study matches{' '}
              <span className="text-[#e2e2e5]">{currentPath}</span>.
            </p>
            <button
              type="button"
              onClick={() => navigateTo('/')}
              className="button-outline font-mono text-xs px-6 py-3 uppercase tracking-widest text-[#6C8CFF]"
            >
              RETURN TO HOMEPAGE
            </button>
          </main>
        ) : (
          <HomePage onSelectProject={handleSelectProject} />
        )}
      </div>

      <Footer />
    </div>
  );
}
