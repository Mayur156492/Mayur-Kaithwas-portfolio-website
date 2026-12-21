import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, Copy, Github, Linkedin, Mail, Terminal } from 'lucide-react';
import { CONTACT_EMAIL, CONTACT_LINKS } from '../../config/contact';
import { AnimatedCheckmark } from '../ui/AnimatedCheckmark';
import { useToast } from '../ui/ToastProvider';

gsap.registerPlugin(ScrollTrigger);

export const ContactSection: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const copyResetTimerRef = useRef<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [copyCount, setCopyCount] = useState(0);
  const { toast } = useToast();

  const hasContactEmail = Boolean(CONTACT_EMAIL);

  useEffect(() => {
    return () => {
      if (copyResetTimerRef.current) {
        window.clearTimeout(copyResetTimerRef.current);
      }
    };
  }, []);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.from('.contact-reveal-item', {
        y: 16,
        opacity: 0,
        duration: 0.5,
        stagger: 0.05,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: section,
          start: 'top 92%',
          once: true,
        },
      });
    }, section);

    return () => ctx.revert();
  }, []);

  const handleCopyEmail = async () => {
    if (!hasContactEmail) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(CONTACT_EMAIL);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = CONTACT_EMAIL;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      setCopyCount((prev) => prev + 1);
      toast({
        title: 'EMAIL COPIED',
        description: CONTACT_EMAIL,
        variant: 'success',
      });
      if (copyResetTimerRef.current) {
        window.clearTimeout(copyResetTimerRef.current);
      }
      copyResetTimerRef.current = window.setTimeout(() => {
        setCopied(false);
      }, 2200);
    } catch {
      setCopied(false);
      toast({
        title: 'COPY FAILED',
        description: 'Clipboard access was blocked by the browser.',
        variant: 'error',
      });
    }
  };

  return (
    <section
      ref={sectionRef}
      id="contact"
      className="py-24 md:py-36 px-6 md:px-12 border-t border-[#222428] bg-[#0B0D12] relative"
    >
      <div className="max-w-[1440px] w-full mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12">
        {/* Section Index Marker */}
        <div className="md:col-span-3">
          <div className="md:sticky md:top-28">
            <span className="font-telemetry text-xs text-[#6C8CFF] uppercase tracking-[0.14em] block mb-2">
              05 // CONTACT &amp; CONNECT
            </span>
            <div className="w-10 h-[1px] bg-[#6C8CFF] mt-2 mb-5" />
            <span className="font-telemetry text-[11px] text-[#858999] uppercase tracking-widest block">
              COMMUNICATION CHANNELS
            </span>
          </div>
        </div>

        {/* Content */}
        <div className="md:col-span-9">
          <h2 className="contact-reveal-item font-display text-3xl md:text-4xl lg:text-5xl font-bold text-[#F4F5F8] mb-6 tracking-[-0.03em] leading-[1.06]">
            Let&apos;s Engineer <br />
            <span className="text-[#6C8CFF]">Intelligent Systems</span> Together.
          </h2>

          <p className="contact-reveal-item font-sans text-base md:text-[18px] text-[#A1A8B8] leading-[1.7] mb-12 max-w-2xl font-normal">
            Interested in building complex software architectures, edge computer vision pipelines, or embedded hardware solutions? Connect via official engineering channels.
          </p>

          {/* Three-Card Contact Matrix */}
          <div
            className={`grid grid-cols-1 sm:grid-cols-2 ${
              hasContactEmail ? 'lg:grid-cols-3' : 'lg:grid-cols-2 max-w-2xl'
            } gap-4 mb-10 font-mono text-xs`}
          >
            {/* Card 1: GitHub */}
            <a
              id="contact-github-link"
              href={CONTACT_LINKS.github.url}
              target="_blank"
              rel="noopener noreferrer"
              className="contact-reveal-item p-6 border border-[#222428] bg-[#07080B] hover:border-[#6C8CFF] transition-all flex flex-col justify-between gap-6 group"
            >
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 border border-[#222428] bg-[#0E1015] flex items-center justify-center text-[#A1A8B8] group-hover:text-[#6C8CFF] group-hover:border-[#6C8CFF]/50 transition-colors">
                  <Github className="w-4 h-4" aria-hidden="true" />
                </div>
                <ArrowUpRight
                  className="w-4 h-4 text-[#858999] group-hover:text-[#6C8CFF] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
                  aria-hidden="true"
                />
              </div>

              <div>
                <div className="font-telemetry text-[10px] text-[#858999] uppercase tracking-[0.14em] mb-1.5">
                  01 // REPOSITORIES
                </div>
                <div className="font-bold text-[#F4F5F8] text-sm uppercase tracking-wider group-hover:text-[#6C8CFF] transition-colors">
                  GITHUB
                </div>
                <div className="text-[11px] text-[#A1A8B8] mt-1">
                  {CONTACT_LINKS.github.handle}
                </div>
              </div>
            </a>

            {/* Card 2: LinkedIn */}
            <a
              id="contact-linkedin-link"
              href={CONTACT_LINKS.linkedin.url}
              target="_blank"
              rel="noopener noreferrer"
              className="contact-reveal-item p-6 border border-[#222428] bg-[#07080B] hover:border-[#6C8CFF] transition-all flex flex-col justify-between gap-6 group"
            >
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 border border-[#222428] bg-[#0E1015] flex items-center justify-center text-[#A1A8B8] group-hover:text-[#6C8CFF] group-hover:border-[#6C8CFF]/50 transition-colors">
                  <Linkedin className="w-4 h-4" aria-hidden="true" />
                </div>
                <ArrowUpRight
                  className="w-4 h-4 text-[#858999] group-hover:text-[#6C8CFF] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
                  aria-hidden="true"
                />
              </div>

              <div>
                <div className="font-telemetry text-[10px] text-[#858999] uppercase tracking-[0.14em] mb-1.5">
                  02 // NETWORK
                </div>
                <div className="font-bold text-[#F4F5F8] text-sm uppercase tracking-wider group-hover:text-[#6C8CFF] transition-colors">
                  LINKEDIN
                </div>
                <div className="text-[11px] text-[#A1A8B8] mt-1">
                  {CONTACT_LINKS.linkedin.label}
                </div>
              </div>
            </a>

            {/* Card 3: One-Click Copy Email */}
            {hasContactEmail && (
              <button
                id="contact-copy-email-btn"
                type="button"
                onClick={handleCopyEmail}
                aria-label={`Copy email address ${CONTACT_EMAIL}`}
                className={`contact-reveal-item text-left p-6 border bg-[#07080B] transition-all flex flex-col justify-between gap-6 group sm:col-span-2 lg:col-span-1 ${
                  copied
                    ? 'border-[#34D399]'
                    : 'border-[#222428] hover:border-[#6C8CFF]'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <div
                    className={`w-9 h-9 border bg-[#0E1015] flex items-center justify-center transition-colors ${
                      copied
                        ? 'border-[#34D399]/60 text-[#34D399]'
                        : 'border-[#222428] text-[#A1A8B8] group-hover:text-[#6C8CFF] group-hover:border-[#6C8CFF]/50'
                    }`}
                  >
                    {copied ? (
                      <AnimatedCheckmark key={copyCount} className="w-4 h-4" />
                    ) : (
                      <Mail className="w-4 h-4" aria-hidden="true" />
                    )}
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 font-telemetry text-[10px] uppercase tracking-[0.14em] px-2 py-1 border ${
                      copied
                        ? 'border-[#34D399]/60 text-[#34D399] bg-[#34D399]/10'
                        : 'border-[#222428] text-[#A1A8B8] group-hover:text-[#6C8CFF] group-hover:border-[#6C8CFF]/40'
                    }`}
                  >
                    {copied ? (
                      <span>COPIED!</span>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" aria-hidden="true" />
                        <span>COPY</span>
                      </>
                    )}
                  </span>
                </div>

                <div className="w-full">
                  <div className="font-telemetry text-[10px] text-[#858999] uppercase tracking-[0.14em] mb-1.5">
                    03 // DIRECT MAIL
                  </div>
                  <div
                    className={`font-bold text-sm uppercase tracking-wider transition-colors ${
                      copied ? 'text-[#34D399]' : 'text-[#F4F5F8] group-hover:text-[#6C8CFF]'
                    }`}
                  >
                    {copied ? 'COPIED TO CLIPBOARD' : 'EMAIL'}
                  </div>
                  <div className="text-[11px] text-[#A1A8B8] mt-1 break-all">
                    {CONTACT_EMAIL}
                  </div>
                </div>
              </button>
            )}
          </div>

          {/* Location & Collaboration Telemetry Bar */}
          <div className="contact-reveal-item p-4 border border-[#222428] bg-[#07080B] font-telemetry text-[11px] text-[#A1A8B8] flex items-center gap-3">
            <Terminal className="w-4 h-4 text-[#6C8CFF] shrink-0" aria-hidden="true" />
            <span>LOCATED IN INDIA // OPEN TO GLOBAL SYSTEMS ENGINEERING COLLABORATIONS</span>
          </div>
        </div>
      </div>
    </section>
  );
};
