import {lazy, StrictMode, Suspense} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const Preview = import.meta.env.DEV && [
  '/__portfolio-v2', '/__portfolio-v2/stratum', '/__portfolio-v2/punarnirman',
].includes(location.pathname)
  ? lazy(() => import('./prototypes/portfolio-v2/PortfolioPreview'))
  : null;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {Preview ? <Suspense fallback={null}><Preview /></Suspense> : <App />}
  </StrictMode>,
);

