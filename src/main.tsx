import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';

const PortfolioV2 = lazy(() => import('./prototypes/portfolio-v2/PortfolioPreview'));
const LegacyApp = lazy(() => import('./App.tsx'));

const rawPath = location.pathname.replace(/\/+$/, '') || '/';
const isLegacyProjectRoute =
  rawPath.startsWith('/projects/') &&
  rawPath !== '/projects/optitriage' &&
  rawPath !== '/projects/cityflow-command' &&
  rawPath !== '/projects/smart-classroom';

const bootFallback = (
  <div
    style={{
      minHeight: '100vh',
      background: '#090908',
    }}
  />
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={bootFallback}>
      {isLegacyProjectRoute ? <LegacyApp /> : <PortfolioV2 />}
    </Suspense>
  </StrictMode>,
);
