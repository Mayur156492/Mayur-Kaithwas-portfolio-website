import { useEffect } from 'react';

export function usePortfolioFonts() {
  useEffect(() => {
    const font = document.createElement('link');
    font.rel = 'stylesheet';
    font.dataset.portfolioFonts = '';
    font.href = 'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono&family=Instrument+Sans:wght@400;500;600;700&family=Newsreader:opsz@6..72&display=swap';
    document.head.append(font);
    return () => font.remove();
  }, []);
}
