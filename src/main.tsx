import {lazy, StrictMode, Suspense} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const HomepagePreview = import.meta.env.DEV && location.pathname === '/__portfolio-v2'
  ? lazy(() => import('./prototypes/portfolio-v2/HomepagePreview'))
  : null;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {HomepagePreview ? <Suspense fallback={null}><HomepagePreview /></Suspense> : <App />}
  </StrictMode>,
);
