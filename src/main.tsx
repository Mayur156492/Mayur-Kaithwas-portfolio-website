import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';

const PortfolioV2 = lazy(() => import('./prototypes/portfolio-v2/PortfolioPreview'));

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
      <PortfolioV2 />
    </Suspense>
  </StrictMode>,
);
