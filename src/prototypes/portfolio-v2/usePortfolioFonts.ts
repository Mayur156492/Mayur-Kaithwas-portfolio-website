import { useEffect } from 'react';

export function usePortfolioFonts() {
  useEffect(() => {
    if (document.querySelector('link[data-portfolio-fonts]')) return;
    const font = document.createElement('link');
    font.rel = 'stylesheet';
    font.dataset.portfolioFonts = '';
    font.href = 'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Instrument+Sans:wght@400;500;600;700&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;1,6..72,400&display=swap';
    document.head.append(font);
  }, []);
}
