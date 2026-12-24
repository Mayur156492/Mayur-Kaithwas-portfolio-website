/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, LazyMotion, m } from 'motion/react';
import { TopNavBar } from './components/Navigation/TopNavBar';
import { SpatialChapterRail } from './components/Navigation/SpatialChapterRail';
import { Footer } from './components/Footer/Footer';
import { BlueprintGridOverlay } from './components/Layout/BlueprintGridOverlay';
import { ToastProvider } from './components/ui/ToastProvider';
import { HomePage } from './pages/Home/HomePage';
import { getProjectBySlug } from './data/projects';
import { getScrollBehavior, useReducedMotion } from './hooks/useReducedMotion';

const CaseStudyPage = lazy(() =>
  import('./pages/CaseStudy/CaseStudyPage').then((m) => ({ default: m.CaseStudyPage }))
);

const AtlasSpikePage = import.meta.env.DEV
  ? lazy(() => import('./prototypes/atlas-spike/AtlasSpikePage'))
  : null;

const AtlasMockupsPage = import.meta.env.DEV
  ? lazy(() => import('./prototypes/atlas-mockups/AtlasMockupsPage'))
  : null;

const loadMotionFeatures = () => import('./lib/motionFeatures').then((mod) => mod.default);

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

type PendingScrollAction =
  | { type: 'restore'; y: number }
  | { type: 'hash'; hash: string }
  | { type: 'top' }
  | null;

export default function App() {
  const [currentPath, setCurrentPath] = useState<string>(() =>
    normalizePath(window.location.pathname)
  );
  const isReducedMotion = useReducedMotion();
  const scrollPositionsRef = useRef<Map<string, number>>(new Map());
  const pendingScrollRef = useRef<PendingScrollAction>(null);
  const currentPathRef = useRef<string>(currentPath);
  currentPathRef.current = currentPath;

  const isHome = currentPath === '/';
  const isAtlasSpike = import.meta.env.DEV && currentPath === '/__atlas-spike';
  const isAtlasMockups = import.meta.env.DEV && currentPath === '/__atlas-mockups';
  const isCaseStudy = currentPath.startsWith('/projects/');
  const caseStudySlug = isCaseStudy ? currentPath.slice('/projects/'.length) : '';
  const isValidCaseStudy = isCaseStudy && Boolean(caseStudySlug) && !caseStudySlug.includes('/');
  const isNotFound = !isHome && !isValidCaseStudy && !isAtlasSpike && !isAtlasMockups;

  const routeKey = isAtlasSpike
    ? 'atlas-spike'
    : isAtlasMockups
      ? 'atlas-mockups'
      : isValidCaseStudy
        ? `project-${caseStudySlug}`
        : isNotFound
          ? `not-found-${currentPath}`
          : 'home';

  const applyPendingScroll = useCallback(() => {
    const pending = pendingScrollRef.current;
    if (!pending) return;
    pendingScrollRef.current = null;

    if (pending.type === 'restore') {
      requestAnimationFrame(() => {
        window.scrollTo({ top: pending.y, behavior: 'instant' as ScrollBehavior });
      });
    } else if (pending.type === 'hash') {
      scrollToHashElement(pending.hash, getScrollBehavior(isReducedMotion));
    } else if (pending.type === 'top') {
      requestAnimationFrame(() => {
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      });
    }
  }, [isReducedMotion]);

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
      const isSameRoute = nextPath === currentPathRef.current;

      if (isSameRoute) {
        if (window.location.hash) {
          scrollToHashElement(window.location.hash, getScrollBehavior(isReducedMotion));
        }
        return;
      }

      if (window.location.hash) {
        pendingScrollRef.current = { type: 'hash', hash: window.location.hash };
      } else {
        const savedY = scrollPositionsRef.current.get(nextPath);
        pendingScrollRef.current = {
          type: 'restore',
          y: typeof savedY === 'number' ? savedY : 0,
        };
      }
      setCurrentPath(nextPath);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [isReducedMotion]);

  // Under reduced motion, AnimatePresence exits instantly; also ensure pending scroll runs
  // if routeKey did not change (e.g. same-route navigation).
  useEffect(() => {
    if (isReducedMotion && pendingScrollRef.current) {
      applyPendingScroll();
    }
  }, [currentPath, isReducedMotion, applyPendingScroll]);

  const navigateTo = useCallback(
    (rawPath: string, hash?: string) => {
      const targetPath = normalizePath(rawPath);
      const currentNormalized = normalizePath(window.location.pathname);
      const isRouteChange = currentNormalized !== targetPath;

      if (isRouteChange) {
        scrollPositionsRef.current.set(currentNormalized, window.scrollY);
      }

      const newUrl = hash ? `${targetPath}#${hash}` : targetPath;
      if (`${window.location.pathname}${window.location.hash}` !== newUrl) {
        window.history.pushState({ path: targetPath }, '', newUrl);
      }

      if (isRouteChange) {
        pendingScrollRef.current = hash ? { type: 'hash', hash } : { type: 'top' };
        setCurrentPath(targetPath);
      } else if (hash) {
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
    <LazyMotion features={loadMotionFeatures} strict>
      <ToastProvider>
        <div className="relative min-h-screen bg-[var(--color-bg-obsidian)] text-[#e2e2e5] flex flex-col justify-between selection:bg-[#6C8CFF] selection:text-[#07080B]">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>

        <BlueprintGridOverlay />

        <TopNavBar currentRoute={currentPath} onNavigate={navigateTo} />

        {isHome && <SpatialChapterRail />}

        <div className="flex-1 w-full">
          <AnimatePresence mode="wait" initial={false} onExitComplete={applyPendingScroll}>
            <m.div
              key={routeKey}
              initial={isReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={isReducedMotion ? { opacity: 1 } : { opacity: 0 }}
              transition={
                isReducedMotion
                  ? { duration: 0 }
                  : { duration: 0.2, ease: [0.19, 1, 0.22, 1] }
              }
              className="w-full"
            >
              {isAtlasSpike && AtlasSpikePage ? (
                <Suspense
                  fallback={
                    <main
                      id="main-content"
                      className="min-h-screen flex items-center justify-center bg-[var(--color-bg-obsidian)] font-mono text-xs text-[#8e909f] uppercase tracking-widest"
                    >
                      LOADING ATLAS SPIKE...
                    </main>
                  }
                >
                  <AtlasSpikePage onNavigate={navigateTo} />
                </Suspense>
              ) : isAtlasMockups && AtlasMockupsPage ? (
                <Suspense
                  fallback={
                    <main
                      id="main-content"
                      className="min-h-screen flex items-center justify-center bg-[var(--color-bg-obsidian)] font-mono text-xs text-[#8e909f] uppercase tracking-widest"
                    >
                      LOADING ATLAS MOCKUPS...
                    </main>
                  }
                >
                  <AtlasMockupsPage onNavigate={navigateTo} />
                </Suspense>
              ) : isValidCaseStudy ? (
                <Suspense
                  fallback={
                    <main
                      id="main-content"
                      className="min-h-screen flex items-center justify-center bg-[var(--color-bg-obsidian)] font-mono text-xs text-[#8e909f] uppercase tracking-widest"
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
                  className="min-h-screen flex flex-col items-center justify-center bg-[var(--color-bg-obsidian)] text-white p-6 font-mono"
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
            </m.div>
          </AnimatePresence>
        </div>

        <Footer onNavigate={navigateTo} />
        </div>
      </ToastProvider>
    </LazyMotion>
  );
}
