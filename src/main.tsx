import {lazy, StrictMode, Suspense} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const PlanningJourney = import.meta.env.DEV && ['/__portfolio-v2', '/__portfolio-v2/punarnirman'].includes(location.pathname)
  ? lazy(() => import('./prototypes/portfolio-v2/PlanningJourney'))
  : null;
const StratumPreview = import.meta.env.DEV && location.pathname === '/__portfolio-v2/stratum'
  ? lazy(() => import('./prototypes/portfolio-v2/StratumStory'))
  : null;
const Preview = PlanningJourney ?? StratumPreview;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {Preview ? <Suspense fallback={null}><Preview /></Suspense> : <App />}
  </StrictMode>,
);

