import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const normalizedPathname = location.pathname.replace(/\/+$/, '') || '/';
const Preview = [
  '/__portfolio-v2',
  '/__portfolio-v2/stratum',
  '/__portfolio-v2/punarnirman',
  '/__portfolio-v2/optitriage',
].includes(normalizedPathname)
  ? lazy(() => import('./prototypes/portfolio-v2/PortfolioPreview'))
  : null;

const previewFallback = (
  <div
    style={{
      minHeight: '100vh',
      background: '#101010',
      color: '#ded7c9',
      display: 'grid',
      placeItems: 'center',
      fontFamily: "'IBM Plex Mono', monospace",
      fontSize: '12px',
      letterSpacing: '0.16em',
      textTransform: 'uppercase',
    }}
  >
    <span style={{ opacity: 0.65 }}>INITIALIZING STAGE //</span>
  </div>
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {Preview ? <Suspense fallback={previewFallback}><Preview /></Suspense> : <App />}
  </StrictMode>,
);
