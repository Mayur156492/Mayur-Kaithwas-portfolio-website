import {lazy, StrictMode, Suspense} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const HomepagePreview = import.meta.env.DEV && location.pathname === '/__portfolio-v2'
  ? lazy(() => import('./prototypes/portfolio-v2/HomepagePreview'))
  : null;
const StratumPreview = import.meta.env.DEV && location.pathname === '/__portfolio-v2/stratum'
  ? lazy(() => import('./prototypes/portfolio-v2/StratumStory'))
  : null;
const Preview = HomepagePreview ?? StratumPreview;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {Preview ? <Suspense fallback={null}><Preview /></Suspense> : <App />}
  </StrictMode>,
);
