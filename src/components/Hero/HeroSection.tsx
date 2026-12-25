import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import gsap from 'gsap';
import { m } from 'motion/react';
import { useMagnetic } from '../../hooks/useMagnetic';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { TextDecode } from '../ui/TextDecode';
import {
  ATLAS_NODES,
  ATLAS_NODE_ORDER,
  CITY_FLOW_STATUS,
  CLASSROOM_ALERT_COLOR,
  CLASSROOM_MOTOR_COLOR,
  CityFlowMap,
  EngineeringAtlasViewport,
  OPTI_TRIAGE_SAMPLE_PULSE,
  OptiTriageTrace,
  SMART_CLASSROOM_DEMO_FRAMES,
  SMART_CLASSROOM_NEXT_STATE,
  SmartClassroomCircuit,
  type AtlasNodeId,
  type CityFlowDemoState,
  type SmartClassroomDemoState,
} from './atlas';
import styles from './atlas/atlasHero.module.css';

interface HeroSectionProps {
  onExploreWork: () => void;
  onSelectProject: (slug: string) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onExploreWork,
  onSelectProject,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const [selectedNode, setSelectedNode] = useState<AtlasNodeId>('overview');
  const [cityFlowDemo, setCityFlowDemo] = useState<CityFlowDemoState>('ready');
  const [optiTriageNoisy, setOptiTriageNoisy] = useState(false);
  const [classroomStage, setClassroomStage] = useState<SmartClassroomDemoState>('idle');
  const reduceMotion = useReducedMotion();

  const active = ATLAS_NODES[selectedNode];
  const isCityFlow = selectedNode === 'cityflow';
  const isOptiTriage = selectedNode === 'optitriage';
  const isClassroom = selectedNode === 'smart-classroom';
  const classroom = SMART_CLASSROOM_DEMO_FRAMES[classroomStage];

  const exploreMagnetic = useMagnetic<HTMLButtonElement, HTMLSpanElement>({
    outerMax: 3.5,
    innerMax: 3,
  });
  const githubMagnetic = useMagnetic<HTMLAnchorElement, HTMLSpanElement>({
    outerMax: 3.5,
    innerMax: 3,
  });
  const atlasCaseMagnetic = useMagnetic<HTMLButtonElement, HTMLSpanElement>({
    outerMax: 3,
    innerMax: 2.5,
    rebindKey: active.slug ?? null,
  });

  // Lightweight CSS cursor-following #6C8CFF ambient light (zero extra WebGL context or React re-renders)
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || reduceMotion) return;

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const rect = section.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      section.style.setProperty('--hero-glow-x', `${x.toFixed(1)}px`);
      section.style.setProperty('--hero-glow-y', `${y.toFixed(1)}px`);
    };

    section.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => {
      section.removeEventListener('pointermove', handlePointerMove);
    };
  }, [reduceMotion]);

  // Restored GSAP Hero Entrance Choreography (left editorial column only; never tweens the 3D Atlas)
  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section || reduceMotion) return;

    let raf1: number | null = null;
    let raf2: number | null = null;

    const ctx = gsap.context(() => {
      // Create paused so initial hidden states apply before first paint, then start
      // on the first clean post-paint frame after React mount & ScrollTrigger layout settle.
      const tl = gsap.timeline({
        paused: true,
        defaults: { ease: 'power3.out' },
      });

      tl.from(
        '.hero-identity',
        {
          y: 12,
          opacity: 0,
          duration: 0.55,
          clearProps: 'transform,opacity',
        },
        0
      )
        .from(
          '.hero-line',
          {
            yPercent: 108,
            duration: 0.82,
            stagger: 0.06,
            ease: 'power4.out',
            clearProps: 'transform',
          },
          0
        )
        .from(
          '.hero-atlas-shell',
          {
            y: 16,
            opacity: 0,
            duration: 0.68,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          },
          0
        )
        .from(
          '.hero-copy',
          {
            y: 14,
            opacity: 0,
            duration: 0.6,
            clearProps: 'transform,opacity',
          },
          0.08
        )
        .from(
          '.hero-cta',
          {
            y: 12,
            opacity: 0,
            duration: 0.55,
            clearProps: 'transform,opacity',
          },
          0.14
        );

      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => {
          tl.play(0);
        });
      });
    }, section);

    return () => {
      if (raf1 !== null) cancelAnimationFrame(raf1);
      if (raf2 !== null) cancelAnimationFrame(raf2);
      ctx.revert();
    };
  }, [reduceMotion]);

  useEffect(() => {
    if (cityFlowDemo !== 'blocked') return;
    if (reduceMotion) {
      setCityFlowDemo('rerouted');
      return;
    }
    const timer = window.setTimeout(() => setCityFlowDemo('rerouted'), 620);
    return () => window.clearTimeout(timer);
  }, [cityFlowDemo, reduceMotion]);

  const selectExhibit = useCallback(
    (id: AtlasNodeId) => {
      if (id !== selectedNode) {
        setCityFlowDemo('ready');
        setOptiTriageNoisy(false);
        setClassroomStage('idle');
      }
      setSelectedNode(id);
    },
    [selectedNode]
  );

  let fallback: ReactNode;
  if (isCityFlow) fallback = <CityFlowMap state={cityFlowDemo} />;
  if (isOptiTriage) fallback = <OptiTriageTrace noisy={optiTriageNoisy} />;
  if (isClassroom) fallback = <SmartClassroomCircuit state={classroomStage} />;

  return (
    <section
      ref={sectionRef}
      id="hero-section"
      aria-label="Engineering Atlas hero"
      className={styles.hero}
    >
      {/* Cursor-following #6C8CFF ambient spotlight (CSS-driven, zero extra WebGL context) */}
      <div aria-hidden="true" className={styles.cursorGlow} />

      <div className={styles.layout}>
        {/* Left Column: Restored Original Editorial Identity, Blue Display Headline & CTAs */}
        <div className="flex flex-col justify-center lg:pt-6">
          <div className="hero-identity flex flex-wrap items-center gap-x-3 gap-y-2 font-telemetry text-[11px] text-[#A1A8B8] uppercase tracking-[0.14em] mb-6">
            <span className="inline-flex items-center gap-2 px-2.5 py-1 bg-[#0E1015]/90 border border-[#222428] text-[#F4F5F8]">
              <span className="w-1.5 h-1.5 bg-[#6C8CFF]" aria-hidden="true" />
              <TextDecode text="00 // MAYUR KAITHWAS" className="font-medium" />
            </span>
            <span className="text-[#444653]" aria-hidden="true">/</span>
            <span>SYSTEMS ARCHITECT &amp; AI ENGINEER</span>
          </div>

          <h1 className="font-display font-bold text-[#F4F5F8] text-[clamp(2.65rem,5.2vw,4.9rem)] tracking-[-0.045em] mb-6 leading-[0.9]">
            <span className="block overflow-hidden pb-1">
              <span className="hero-line block">I BUILD</span>
            </span>
            <span className="block overflow-hidden pb-1">
              <span className="hero-line block text-[#6C8CFF]">INTELLIGENT</span>
            </span>
            <span className="block overflow-hidden pb-1">
              <span className="hero-line block text-[#F4F5F8]">
                SYSTEMS<span className="text-[#6C8CFF]">.</span>
              </span>
            </span>
          </h1>

          <p className="hero-copy font-sans text-sm sm:text-base md:text-[17px] text-[#A1A8B8] max-w-lg leading-[1.65] mb-7 font-normal">
            Developer with a systems-oriented mindset, exploring the intersection of artificial
            intelligence, embedded hardware, and rigorous engineering to solve complex, real-world
            problems.
          </p>

          <div className="hero-cta flex flex-wrap items-center gap-3.5">
            <button
              ref={exploreMagnetic.outerRef}
              id="hero-explore-work-btn"
              type="button"
              onClick={onExploreWork}
              className="button-solid font-mono text-xs px-6 py-3.5 uppercase tracking-[0.14em] inline-flex items-center group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6C8CFF]"
            >
              <span
                ref={exploreMagnetic.innerRef}
                className="inline-flex items-center gap-2.5 will-change-transform"
              >
                <span>EXPLORE WORK</span>
                <ArrowDown
                  className="w-3.5 h-3.5 text-[#07080B] group-hover:translate-y-0.5 transition-transform"
                  aria-hidden="true"
                />
              </span>
            </button>

            <a
              ref={githubMagnetic.outerRef}
              id="hero-github-link"
              href="https://github.com/Mayur156492"
              target="_blank"
              rel="noopener noreferrer"
              className="button-outline font-mono text-xs px-5 py-3.5 uppercase tracking-[0.14em] inline-flex items-center text-[#e2e2e5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6C8CFF]"
            >
              <span
                ref={githubMagnetic.innerRef}
                className="inline-flex items-center gap-2 will-change-transform"
              >
                <span>GITHUB</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#6C8CFF]" aria-hidden="true" />
              </span>
            </a>
          </div>
        </div>

        {/* Right Column: Complete Variant C Interactive Engineering Atlas */}
        <div className={`hero-atlas-shell ${styles.exhibition}`}>
          <div className={styles.stage}>
            <div className={styles.stageHeader}>
              <h2>ENGINEERING ATLAS</h2>
              <span style={{ color: active.accentHex }}>
                {selectedNode === 'overview' ? 'ALL EXHIBITS' : active.shortLabel.toUpperCase()}
              </span>
            </div>

            <EngineeringAtlasViewport
              selectedNode={selectedNode}
              onSelectNode={selectExhibit}
              allowMobile3D
              bootDelayMs={420}
              demos={{
                cityFlow: cityFlowDemo,
                optiTriageNoisy,
                smartClassroom: classroomStage,
              }}
              fallback={fallback}
              className={styles.renderer}
            />
          </div>

          <nav aria-label="Select Engineering Atlas exhibit" className={styles.selector}>
            {ATLAS_NODE_ORDER.map((id) => {
              const node = ATLAS_NODES[id];
              const selected = selectedNode === id;
              return (
                <button
                  key={id}
                  id={`hero-atlas-node-${id}`}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => selectExhibit(id)}
                  className={styles.exhibitButton}
                >
                  {selected && (
                    <m.span
                      layoutId="hero-atlas-tab-pill"
                      aria-hidden="true"
                      className={styles.exhibitTabPill}
                      style={{ boxShadow: `inset 0 2px ${node.accentHex}` }}
                      transition={
                        reduceMotion
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 460, damping: 36, mass: 0.8 }
                      }
                    />
                  )}
                  <span className={styles.exhibitButtonLabel}>{node.shortLabel}</span>
                </button>
              );
            })}
          </nav>

          <div className={styles.caption}>
            <h3 className={styles.captionTitle}>
              {selectedNode === 'overview' ? 'Choose an exhibit' : active.shortLabel}
            </h3>

            {isOptiTriage ? (
              <p role="status" className={styles.signalStatus}>
                <strong className={optiTriageNoisy ? styles.withheld : styles.usable}>
                  {optiTriageNoisy ? 'Reading withheld' : 'Signal usable'}
                </strong>
                <span>
                  Illustrative simulated pulse {optiTriageNoisy ? '—' : OPTI_TRIAGE_SAMPLE_PULSE}
                </span>
              </p>
            ) : isClassroom ? (
              <p role="status" className={styles.signalStatus}>
                <strong className={styles.classroomTemperature}>
                  Illustrative simulated temperature {classroom.currentTemp.toFixed(1)} °C
                </strong>
                <span style={classroom.isFireAlert ? { color: CLASSROOM_ALERT_COLOR } : undefined}>
                  Buzzer {classroom.isFireAlert ? 'on' : 'off'}
                </span>
                <span
                  style={classroom.isMotorRunning ? { color: CLASSROOM_MOTOR_COLOR } : undefined}
                >
                  Motor {classroom.isMotorRunning ? 'on' : 'off'}
                </span>
              </p>
            ) : (
              <p role={isCityFlow ? 'status' : undefined} className={styles.captionText}>
                {isCityFlow ? CITY_FLOW_STATUS[cityFlowDemo] : active.summary}
              </p>
            )}

            {active.slug && (
              <div className={styles.exhibitActions}>
                {isCityFlow && (
                  <button
                    id="hero-atlas-cityflow-demo-btn"
                    type="button"
                    onClick={() =>
                      setCityFlowDemo(
                        cityFlowDemo === 'ready' ? (reduceMotion ? 'rerouted' : 'blocked') : 'ready'
                      )
                    }
                    className={`${styles.button} ${styles.simulateButton}`}
                  >
                    {cityFlowDemo === 'ready' ? 'Simulate a blockage' : 'Reset simulation'}
                  </button>
                )}
                {isOptiTriage && (
                  <button
                    id="hero-atlas-optitriage-demo-btn"
                    type="button"
                    onClick={() => setOptiTriageNoisy((noisy) => !noisy)}
                    className={`${styles.button} ${styles.signalButton}`}
                  >
                    {optiTriageNoisy ? 'Reset signal' : 'Add signal noise'}
                  </button>
                )}
                {isClassroom && (
                  <button
                    id="hero-atlas-classroom-demo-btn"
                    type="button"
                    onClick={() =>
                      setClassroomStage((stage) => SMART_CLASSROOM_NEXT_STATE[stage])
                    }
                    className={`${styles.button} ${styles.classroomButton}`}
                  >
                    {classroomStage === 'ventilation' ? 'Reset simulation' : 'Raise temperature'}
                  </button>
                )}
                <button
                  ref={atlasCaseMagnetic.outerRef}
                  id="hero-atlas-case-study-btn"
                  type="button"
                  onClick={() => onSelectProject(active.slug!)}
                  aria-label={`Read ${active.label} case study`}
                  style={
                    {
                      '--cta-accent': active.accentHex,
                      '--cta-hover-bg': isCityFlow
                        ? 'rgba(0, 229, 255, 0.12)'
                        : isOptiTriage
                          ? 'rgba(52, 211, 153, 0.12)'
                          : 'rgba(245, 158, 11, 0.12)',
                      '--cta-hover-text': isCityFlow
                        ? '#7AEFFF'
                        : isOptiTriage
                          ? '#6EE7B7'
                          : '#FCD34D',
                    } as React.CSSProperties
                  }
                  className={`${styles.button} ${styles.caseButton} button-themed-cta`}
                >
                  <span
                    ref={atlasCaseMagnetic.innerRef}
                    className="inline-flex items-center gap-2 will-change-transform"
                  >
                    Read case study <ArrowUpRight size={15} aria-hidden="true" />
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
