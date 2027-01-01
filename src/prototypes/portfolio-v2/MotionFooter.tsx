import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUp, ArrowUpRight, Check, Copy } from 'lucide-react';
import { CONTACT_EMAIL, CONTACT_LINKS } from '../../config/contact';
import { soundEngine } from './audio/soundEngine';
import { getLenis } from './useSmoothScroll';
import styles from './homepage.module.css';

gsap.registerPlugin(ScrollTrigger);

const FOOTER_EXHIBITS = [
  { code: '01', name: 'Stratum', href: '/stratum' },
  { code: '02', name: 'Punarnirman', href: '/punarnirman' },
  { code: '03', name: 'OptiTriage', href: '/optitriage' },
  { code: '04', name: 'CityFlow', href: '/cityflow' },
  { code: '05', name: 'Smart Classroom', href: '/smart-classroom' },
  { code: '06', name: 'PulseFlow', href: '/pulseflow' },
  { code: '07', name: 'C++ Diagnostic', href: '/cpp-diagnostic' },
] as const;

function formatIST(date: Date): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(date);
  } catch {
    return date.toTimeString().slice(0, 8);
  }
}

// The clipped curtain and scroll-linked reveal are adapted from @jahed's Motion Footer.
// https://21st.dev/@jahed/components/motion-footer
export default function MotionFooter() {
  const curtain = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const [copied, setCopied] = useState(false);
  const [localTime, setLocalTime] = useState(() => formatIST(new Date()));

  useEffect(() => {
    const id = window.setInterval(() => {
      setLocalTime(formatIST(new Date()));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const trigger = curtain.current;
    const footer = panel.current;
    if (!trigger || !footer) return;

    const media = gsap.matchMedia(trigger);
    media.add({
      motion: '(prefers-reduced-motion: no-preference)',
      curtain: '(min-width: 761px) and (min-height: 620px)',
    }, ({ conditions }) => {
      if (!conditions?.motion) return;

      if (conditions.curtain) {
        gsap.fromTo(footer, { yPercent: -32 }, {
          yPercent: 0,
          ease: 'none',
          scrollTrigger: { trigger, start: 'top bottom', end: 'bottom bottom', scrub: true },
        });
      }

      gsap.from('[data-footer-signature]', {
        yPercent: 22,
        opacity: 0.35,
        ease: 'power1.out',
        scrollTrigger: { trigger, start: 'top bottom', end: 'bottom bottom', scrub: true },
      });
      gsap.from('[data-footer-item]', {
        y: 20,
        stagger: 0.08,
        ease: 'power2.out',
        scrollTrigger: { trigger, start: 'top 92%', end: 'bottom bottom', scrub: true },
      });
    });
    return () => media.revert();
  }, []);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopied(true);
      soundEngine.playConfirm();
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      window.location.href = `mailto:${CONTACT_EMAIL}`;
    }
  };

  return (
    <div className={styles.footerCurtain} id="contact" ref={curtain}>
      <footer className={styles.contactFooter} aria-labelledby="contact-heading" ref={panel}>
        <div className={styles.footerInner}>
          <div className={styles.footerLead} data-footer-item>
            <h2 id="contact-heading">Start a conversation</h2>
            <div className={styles.footerAvailability}>
              <p>
                Open to software engineering roles, intelligent systems, and interactive web collaborations.
              </p>
              <span className={styles.statusChip}>
                <span className={styles.statusSquare} aria-hidden="true" />
                Available for opportunities
              </span>
            </div>
          </div>

          <div className={styles.channelLedger} role="list" aria-label="Direct contact channels" data-footer-item>
            <div className={styles.channelSplitRow} role="listitem">
              <button
                type="button"
                className={styles.channelRow}
                onClick={handleCopyEmail}
                onMouseEnter={() => soundEngine.playTick()}
                data-cursor="magnetic"
                data-copied={copied ? 'true' : undefined}
                aria-live="polite"
              >
                <span className={styles.channelCode}>01</span>
                <span className={styles.channelName}>Email</span>
                <span className={styles.channelValue}>
                  {copied ? 'Copied to clipboard' : CONTACT_EMAIL}
                </span>
                <span className={styles.channelAction}>
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                  {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                </span>
              </button>
              <a
                className={styles.channelDirectBtn}
                href={`mailto:${CONTACT_EMAIL}`}
                data-cursor="magnetic"
                onMouseEnter={() => soundEngine.playTick()}
                onClick={() => soundEngine.playConfirm()}
                aria-label={`Compose email to ${CONTACT_EMAIL}`}
              >
                <span>Mail</span>
                <ArrowUpRight size={17} aria-hidden="true" />
              </a>
            </div>

            <a
              className={styles.channelRow}
              role="listitem"
              href={CONTACT_LINKS.github.url}
              target="_blank"
              rel="noopener noreferrer"
              data-cursor="magnetic"
              onMouseEnter={() => soundEngine.playTick()}
              onClick={() => soundEngine.playConfirm()}
            >
              <span className={styles.channelCode}>02</span>
              <span className={styles.channelName}>GitHub</span>
              <span className={styles.channelValue}>{CONTACT_LINKS.github.handle}</span>
              <span className={styles.channelAction}>
                <span>Explore</span>
                <ArrowUpRight size={17} aria-hidden="true" />
              </span>
            </a>

            <a
              className={styles.channelRow}
              role="listitem"
              href={CONTACT_LINKS.linkedin.url}
              target="_blank"
              rel="noopener noreferrer"
              data-cursor="magnetic"
              onMouseEnter={() => soundEngine.playTick()}
              onClick={() => soundEngine.playConfirm()}
            >
              <span className={styles.channelCode}>03</span>
              <span className={styles.channelName}>LinkedIn</span>
              <span className={styles.channelValue}>{CONTACT_LINKS.linkedin.label}</span>
              <span className={styles.channelAction}>
                <span>Connect</span>
                <ArrowUpRight size={17} aria-hidden="true" />
              </span>
            </a>
          </div>

          <nav className={styles.footerExhibits} aria-label="Case study index" data-footer-item>
            <span className={styles.footerExhibitsLabel}>Exhibits</span>
            <div className={styles.footerExhibitList}>
              {FOOTER_EXHIBITS.map((exhibit) => (
                <a
                  key={exhibit.href}
                  href={exhibit.href}
                  className={styles.footerExhibitLink}
                  onMouseEnter={() => soundEngine.playTick()}
                  onClick={() => soundEngine.playConfirm()}
                >
                  <span className={styles.footerExhibitCode}>{exhibit.code}</span>
                  <span>{exhibit.name}</span>
                </a>
              ))}
            </div>
          </nav>

          <div className={styles.contactBar} data-footer-item>
            <div className={styles.footerColophon}>
              <span className={styles.footerClock}>
                India · <strong>{localTime}</strong> IST
              </span>
              <span className={styles.footerDivider} aria-hidden="true">·</span>
              <span>© {new Date().getFullYear()} Mayur Kaithwas</span>
            </div>
            <a
              className={styles.textLink}
              href="#top"
              data-cursor="magnetic"
              onClick={(e) => {
                soundEngine.playConfirm();
                const lenis = getLenis();
                if (lenis) {
                  e.preventDefault();
                  lenis.scrollTo(0, { duration: 1.75 });
                }
              }}
            >
              Ascend to the crown <ArrowUp aria-hidden="true" size={16} />
            </a>
          </div>

          <div className={styles.footerSignature} aria-hidden="true" data-footer-signature>Mayur Kaithwas</div>
        </div>
      </footer>
    </div>
  );
}
