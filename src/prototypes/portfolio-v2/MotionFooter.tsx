import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUp, ArrowUpRight, Check, Copy } from 'lucide-react';
import { CONTACT_EMAIL, CONTACT_LINKS } from '../../config/contact';
import { soundEngine } from './audio/soundEngine';
import styles from './homepage.module.css';

gsap.registerPlugin(ScrollTrigger);

// The clipped curtain and scroll-linked reveal are adapted from @jahed's Motion Footer.
// https://21st.dev/@jahed/components/motion-footer
export default function MotionFooter() {
  const curtain = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const [copied, setCopied] = useState(false);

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
        gsap.fromTo(footer, { yPercent: -100 }, {
          yPercent: 0,
          ease: 'none',
          scrollTrigger: { trigger, start: 'top bottom', end: 'bottom bottom', scrub: true },
        });
      }

      gsap.from('[data-footer-signature]', {
        yPercent: 24,
        opacity: 0.35,
        ease: 'power1.out',
        scrollTrigger: { trigger, start: 'top bottom', end: 'bottom bottom', scrub: true },
      });
      gsap.from('[data-footer-item]', {
        y: 24,
        stagger: 0.12,
        ease: 'power2.out',
        scrollTrigger: { trigger, start: 'top 90%', end: 'bottom bottom', scrub: true },
      });
    });
    return () => media.revert();
  }, []);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopied(true);
      soundEngine.playConfirm();
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      window.location.href = `mailto:${CONTACT_EMAIL}`;
    }
  };

  return (
    <div className={styles.footerCurtain} id="contact" ref={curtain}>
      <footer className={styles.contactFooter} aria-labelledby="contact-heading" ref={panel}>
        <div className={styles.footerInner}>
          <div className={styles.contactHeader} data-footer-item>
            <h2 id="contact-heading">Contact</h2>
            <div className={styles.contactActions}>
              <button
                type="button"
                className={styles.copyAction}
                onClick={handleCopyEmail}
                data-cursor="magnetic"
                aria-live="polite"
              >
                {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                <span>{copied ? 'Copied email' : CONTACT_EMAIL}</span>
              </button>
              <a
                className={styles.action}
                href={`mailto:${CONTACT_EMAIL}`}
                data-cursor="magnetic"
                onClick={() => soundEngine.playConfirm()}
              >
                Email me <ArrowUpRight aria-hidden="true" size={17} />
              </a>
            </div>
          </div>
          <div className={styles.contactBar} data-footer-item>
            <div className={styles.contactLinks}>
              <a className={styles.textLink} href={CONTACT_LINKS.github.url} target="_blank" rel="noopener noreferrer">
                GitHub <ArrowUpRight aria-hidden="true" size={16} />
              </a>
              <a className={styles.textLink} href={CONTACT_LINKS.linkedin.url} target="_blank" rel="noopener noreferrer">
                LinkedIn <ArrowUpRight aria-hidden="true" size={16} />
              </a>
            </div>
            <a className={styles.textLink} href="#top">Back to top <ArrowUp aria-hidden="true" size={16} /></a>
          </div>
          <div className={styles.footerSignature} aria-hidden="true" data-footer-signature>Mayur Kaithwas</div>
        </div>
      </footer>
    </div>
  );
}
