import React, { useState, useEffect, useRef } from 'react';
import { Menu, X, ArrowLeft } from 'lucide-react';

interface TopNavBarProps {
  currentRoute: string;
  onNavigate: (route: string, hash?: string) => void;
}

const NAV_ITEMS = [
  { id: 'systems', label: 'SYSTEMS', number: '02' },
  { id: 'work', label: 'WORK', number: '03' },
  { id: 'about', label: 'ABOUT', number: '04' },
  { id: 'contact', label: 'CONTACT', number: '05' },
];

export const TopNavBar: React.FC<TopNavBarProps> = ({ currentRoute, onNavigate }) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string | null>(null);

  const activeSectionRef = useRef<string | null>(null);
  const isClickingRef = useRef<boolean>(false);
  const clickTimeoutRef = useRef<number | null>(null);

  const isHome = currentRoute === '/' || currentRoute === '';

  useEffect(() => {
    let rafId: number | null = null;

    const handleScroll = () => {
      setScrolled(window.scrollY > 20);

      if (!isHome || isClickingRef.current) return;

      const scrollY = window.scrollY || window.pageYOffset;
      const windowHeight = window.innerHeight || document.documentElement.clientHeight;
      const documentHeight = document.documentElement.scrollHeight;

      // Bottom of page -> contact is active
      if (scrollY + windowHeight >= documentHeight - 80) {
        if (activeSectionRef.current !== 'contact') {
          activeSectionRef.current = 'contact';
          setActiveSection('contact');
        }
        return;
      }

      // Top of page (in hero or top introductory narrative) -> no active section
      if (scrollY < 300) {
        if (activeSectionRef.current !== null) {
          activeSectionRef.current = null;
          setActiveSection(null);
        }
        return;
      }

      // Track sections in physical DOM order
      const navSectionIds = ['systems', 'work', 'about', 'contact'];
      const threshold = 220;
      let matchedId: string | null = null;

      for (let i = 0; i < navSectionIds.length; i++) {
        const id = navSectionIds[i];
        const el = document.getElementById(id);
        if (!el) continue;

        const rect = el.getBoundingClientRect();
        if (rect.top <= threshold && rect.bottom > threshold) {
          matchedId = id;
          break;
        } else if (rect.top <= threshold) {
          matchedId = id;
        }
      }

      if (matchedId !== activeSectionRef.current) {
        activeSectionRef.current = matchedId;
        setActiveSection(matchedId);
      }
    };

    const throttledScroll = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        handleScroll();
        rafId = null;
      });
    };

    window.addEventListener('scroll', throttledScroll, { passive: true });
    window.addEventListener('resize', throttledScroll, { passive: true });

    // Initial check
    handleScroll();

    return () => {
      window.removeEventListener('scroll', throttledScroll);
      window.removeEventListener('resize', throttledScroll);
      if (rafId) cancelAnimationFrame(rafId);
      if (clickTimeoutRef.current) clearTimeout(clickTimeoutRef.current);
    };
  }, [isHome]);

  const handleNavClick = (hash: string) => {
    setMobileMenuOpen(false);
    if (!isHome) {
      onNavigate('/', hash);
    } else {
      const element = document.getElementById(hash);
      if (element) {
        activeSectionRef.current = hash;
        setActiveSection(hash);
        isClickingRef.current = true;

        if (clickTimeoutRef.current) {
          clearTimeout(clickTimeoutRef.current);
        }

        element.scrollIntoView({ behavior: 'smooth' });

        clickTimeoutRef.current = window.setTimeout(() => {
          isClickingRef.current = false;
        }, 800);
      }
    }
  };

  return (
    <nav
      id="top-navigation"
      className={`fixed top-0 left-0 w-full z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-[#08090A]/90 border-b border-[#222428] backdrop-blur-md py-4'
          : 'bg-[#08090A]/60 border-b border-[#222428]/60 backdrop-blur-sm py-5'
      } px-6 md:px-12 flex justify-between items-center`}
    >
      <div className="flex items-center gap-6">
        <button
          onClick={() => onNavigate('/')}
          className="font-display text-xl font-bold tracking-tighter text-white hover:text-[#6C8CFF] transition-colors flex items-center gap-2"
        >
          <span>MAYUR</span>
          <span className="font-mono text-[10px] text-[#8e909f] font-normal tracking-widest border border-[#222428] px-1.5 py-0.5 ml-1">
            DEV
          </span>
        </button>

        {!isHome && (
          <button
            onClick={() => onNavigate('/')}
            className="hidden sm:inline-flex items-center gap-2 font-mono text-xs text-[#8e909f] hover:text-[#6C8CFF] transition-colors border-l border-[#222428] pl-6"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>BACK TO OVERVIEW</span>
          </button>
        )}
      </div>

      {/* Desktop Links */}
      <div className="hidden md:flex items-center gap-8 font-mono text-xs uppercase tracking-widest text-[#8e909f]">
        {NAV_ITEMS.map((item) => {
          const isActive = isHome && activeSection === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id)}
              className={`transition-colors duration-150 py-1 relative ${
                isActive
                  ? 'text-[#6C8CFF] font-medium'
                  : 'text-[#8e909f] hover:text-[#6C8CFF]'
              }`}
            >
              <span>{item.label}</span>
              {isActive && (
                <span className="absolute -bottom-1 left-0 w-full h-[1.5px] bg-[#6C8CFF]" />
              )}
            </button>
          );
        })}

        <div className="h-4 w-[1px] bg-[#222428] mx-2"></div>

        <div className="flex items-center gap-2 px-2.5 py-1 bg-[#121416] border border-[#222428]">
          <span className="w-2 h-2 rounded-full bg-[#6C8CFF] animate-pulse"></span>
          <span className="font-mono text-[10px] text-[#e2e2e5] tracking-wider">SYSTEM ACTIVE</span>
        </div>
      </div>

      {/* Mobile Hamburger Button */}
      <button
        id="mobile-nav-toggle"
        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        className="md:hidden text-[#8e909f] hover:text-white p-2"
        aria-label="Toggle navigation menu"
      >
        {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          id="mobile-menu-drawer"
          className="absolute top-full left-0 w-full bg-[#08090A] border-b border-[#222428] px-6 py-6 flex flex-col gap-4 md:hidden font-mono text-xs uppercase tracking-widest text-[#8e909f] shadow-2xl"
        >
          <button
            onClick={() => handleNavClick('systems')}
            className={`text-left py-2 transition-colors flex justify-between items-center border-b border-[#1a1c1e] ${
              isHome && activeSection === 'systems' ? 'text-[#6C8CFF] font-bold' : 'hover:text-[#6C8CFF]'
            }`}
          >
            <span>02 // SYSTEMS</span>
            <span className="text-[#444653]">GRAPH</span>
          </button>
          <button
            onClick={() => handleNavClick('work')}
            className={`text-left py-2 transition-colors flex justify-between items-center border-b border-[#1a1c1e] ${
              isHome && activeSection === 'work' ? 'text-[#6C8CFF] font-bold' : 'hover:text-[#6C8CFF]'
            }`}
          >
            <span>03 // WORK</span>
            <span className="text-[#444653]">3 PROJECTS</span>
          </button>
          <button
            onClick={() => handleNavClick('about')}
            className={`text-left py-2 transition-colors flex justify-between items-center border-b border-[#1a1c1e] ${
              isHome && activeSection === 'about' ? 'text-[#6C8CFF] font-bold' : 'hover:text-[#6C8CFF]'
            }`}
          >
            <span>04 // ABOUT</span>
            <span className="text-[#444653]">RIGOR</span>
          </button>
          <button
            onClick={() => handleNavClick('contact')}
            className={`text-left py-2 transition-colors flex justify-between items-center ${
              isHome && activeSection === 'contact' ? 'text-[#6C8CFF] font-bold' : 'hover:text-[#6C8CFF]'
            }`}
          >
            <span>05 // CONTACT</span>
            <span className="text-[#6C8CFF]">CONNECT</span>
          </button>
        </div>
      )}
    </nav>
  );
};
