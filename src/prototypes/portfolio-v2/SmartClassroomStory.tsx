import { lazy, Suspense, useEffect, useRef, useState, type MouseEvent } from 'react';
import { usePortfolioFonts } from './usePortfolioFonts';
import { SoundToggle } from './audio/SoundToggle';
import { CaseStudyFooter } from './CaseStudyFooter';
import { CaseStudyHeading, CaseStudyScrollBar, ChapterKicker } from './CaseStudyChrome';
import { soundEngine } from './audio/soundEngine';
import { getLenis } from './useSmoothScroll';
import {
  HARDWARE_MODULES,
  HARDWARE_STATES,
  type HardwareModuleSpec,
  type HardwareStateId,
} from './smartClassroomData';
import common from './homepage.module.css';
import styles from './stratumStory.module.css';

const SmartClassroomScene3D = lazy(() => import('./scenes/SmartClassroomScene3D'));

const CHAPTERS = [
  { id: 'bench', nav: 'Hardware Bench', title: 'Safety automation must keep running when Wi-Fi drops.', camera: 0 },
  { id: 'thresholds', nav: 'Test Thresholds', title: 'Separate warning alarms from mechanical actuation.', camera: 0.34 },
  { id: 'modules', nav: 'Inspect Modules', title: 'Isolate the 3.3V logic rail from the 9V inductive load.', camera: 0.68 },
  { id: 'telemetry', nav: 'Telemetry', title: 'Dual-core firmware without packet loss.', camera: 1 },
] as const;

export default function SmartClassroomStory() {
  usePortfolioFonts();
  const [chapter, setChapter] = useState(0);
  const [hardwareState, setHardwareState] = useState<HardwareStateId>('ventilation');
  const [darkMode, setDarkMode] = useState(false);
  const [selectedModule, setSelectedModule] = useState<HardwareModuleSpec['id'] | null>('l293d');
  const [ready, setReady] = useState(false);
  const [use3D, setUse3D] = useState(true);
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const schematic = new URLSearchParams(location.search).has('schematic');
    const sync = () => {
      const enabled = !motion.matches && !schematic;
      setUse3D(enabled);
      if (!enabled) setReady(false);
    };
    sync();
    motion.addEventListener('change', sync);
    return () => motion.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const panel = container.current;
    if (!panel) return;
    const sections = [...panel.querySelectorAll<HTMLElement>('[data-story-chapter]')];
    let frame = 0;
    function sync() {
      frame = 0;
      const line = innerHeight * (innerWidth <= 780 ? 0.72 : 0.42);
      let current = 0;
      sections.forEach((section, index) => {
        if (section.getBoundingClientRect().top <= line) current = index;
      });
      if (Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 2) {
        current = sections.length - 1;
      }
      setChapter(current);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(sync);
    }
    sync();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
    };
  }, []);

  function openChapter(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;
    const hash = event.currentTarget.hash;
    const target = document.getElementById(hash.slice(1));
    if (!target) return;
    event.preventDefault();
    if (location.hash !== hash) history.pushState(history.state, '', hash);
    target.focus({ preventScroll: true });
    const lenis = getLenis();
    if (lenis) {
      lenis.scrollTo(target, { offset: -90, duration: 1.05 });
    } else {
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({ block: 'start', behavior: reduced ? 'instant' : 'smooth' });
    }
  }

  const activeState = HARDWARE_STATES.find((s) => s.id === hardwareState) ?? HARDWARE_STATES[2];
  const inspected = HARDWARE_MODULES.find((m) => m.id === selectedModule) ?? HARDWARE_MODULES[3];

  return (
    <div className={`${common.page} ${styles.page}`}>
      <CaseStudyScrollBar />
      <a className={common.skip} href="#bench" onClick={openChapter}>Skip to case study</a>
      <header className={styles.header}>
        <a href="/#work">← Selected work</a>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '18px' }}>
          <SoundToggle />
          <span>ESP32 SMART CLASSROOM / Embedded Safety Hardware</span>
        </div>
      </header>

      <main className={styles.shell}>
        <section className={styles.intro} aria-labelledby="classroom-title">
          <CaseStudyHeading id="classroom-title" number="05" category="Embedded Safety Bench" title="Smart Classroom" />
          <div>
            <p>Hardware-isolated ESP32 environmental safety bench with multi-tier thermal thresholds, L293D motor driving, and local HTTP override.</p>
            <a href="#bench" className={styles.accentLink} onClick={openChapter}>Inspect the bench ↓</a>
          </div>
        </section>

        <dl className={styles.specStrip} aria-label="Technical specifications">
          <div><dt>MCU</dt><dd>ESP32 NodeMCU-32S · Dual-Core 240MHz</dd></div>
          <div><dt>Sensors</dt><dd>DHT11 (1-Wire) · LDR (12-Bit SAR ADC)</dd></div>
          <div><dt>Isolation</dt><dd>L293D Dual H-Bridge · 3.3V / 9V Rails</dd></div>
          <div><dt>Firmware</dt><dd>Embedded C++ · ESPAsyncWebServer REST</dd></div>
        </dl>

        <div className={styles.journey} ref={container}>
          <div className={styles.world}>
            <nav className={styles.chapters} aria-label="Smart Classroom chapters">
              {CHAPTERS.map((item, index) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={openChapter}
                  aria-current={chapter === index ? 'location' : undefined}
                >
                  {item.nav}
                </a>
              ))}
            </nav>

            <figure className={styles.figure} data-classroom-panel>
              <div className={styles.canvas} data-cursor="drag">
                {use3D && (
                  <>
                    <div className={common.stageVeil} data-ready={ready ? 'true' : undefined} aria-hidden="true" />
                    <Suspense fallback={null}>
                      <SmartClassroomScene3D
                        hardwareState={hardwareState}
                        darkMode={darkMode}
                        chapterProgress={CHAPTERS[chapter].camera}
                        selectedModule={chapter === 2 ? selectedModule : null}
                        interactive
                        onSelectModule={(id) => {
                          setSelectedModule(id);
                          soundEngine.playTick();
                        }}
                        onReady={() => setReady(true)}
                      />
                    </Suspense>
                  </>
                )}
              </div>
              <figcaption className={styles.caption}>
                <span>{activeState.headline}</span>
              </figcaption>
            </figure>
          </div>

          <div className={styles.story}>
            {CHAPTERS.map((item, index) => (
              <section
                key={item.id}
                id={item.id}
                tabIndex={-1}
                data-story-chapter
                data-active={chapter === index ? 'true' : undefined}
                aria-labelledby={`heading-${item.id}`}
              >
                <ChapterKicker index={index} total={CHAPTERS.length} label={item.nav} />
                <h2 id={`heading-${item.id}`}>{item.title}</h2>

                {index === 0 && (
                  <>
                    <p>
                      Cloud-dependent IoT controllers fail at the exact moment a classroom hazard disrupts network infrastructure. This bench executes every safety rule locally on an ESP32 microcontroller.
                    </p>
                    <p>
                      A physical isolation boundary divides the board: 3.3V sensing and logic live on the left rail, while the 9V high-current exhaust motor and alarm stage sit behind an L293D driver on the right.
                    </p>
                    <a href="#thresholds" className={styles.accentLink} onClick={openChapter}>Test thermal thresholds ↓</a>
                  </>
                )}

                {index === 1 && (
                  <>
                    <p>
                      Trigger each thermal tier or the manual emergency override below to watch how the hardware separates warning alerts (30°C) from mechanical exhaust actuation (35°C).
                    </p>
                    <div className={styles.controls} role="group" aria-label="Thermal and override states">
                      {HARDWARE_STATES.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={hardwareState === opt.id}
                          data-cursor="magnetic"
                          onClick={() => {
                            setHardwareState(opt.id);
                            soundEngine.playToggle(opt.id !== 'nominal');
                          }}
                        >
                          {opt.label}
                        </button>
                      ))}
                      <button
                        type="button"
                        aria-pressed={darkMode}
                        data-cursor="magnetic"
                        onClick={() => {
                          setDarkMode((prev) => !prev);
                          soundEngine.playTick();
                        }}
                      >
                        {darkMode ? 'Ambient: Dark (<400 ADC)' : 'Ambient: Daylight'}
                      </button>
                    </div>
                    <p role="status" className={styles.note}>{activeState.status}</p>
                  </>
                )}

                {index === 2 && (
                  <>
                    <p>
                      Driving an inductive DC motor directly off a shared breadboard rail induces back-EMF spikes that brown out and reset the MCU. Routing control signals through the L293D with 100µF decoupling capacitors and 1N4007 flyback diodes eliminates resets completely.
                    </p>
                    <p>
                      Click any component directly on the 3D PCB bench—or choose a module below—to inspect its rail assignment and pinout.
                    </p>
                    <div className={styles.controls} role="group" aria-label="Inspect hardware modules">
                      {HARDWARE_MODULES.map((mod) => (
                        <button
                          key={mod.id}
                          type="button"
                          aria-pressed={selectedModule === mod.id}
                          data-cursor="magnetic"
                          onClick={() => {
                            setSelectedModule(mod.id);
                            soundEngine.playTick();
                          }}
                        >
                          {mod.name}
                        </button>
                      ))}
                    </div>
                    <p role="status" className={styles.note}>
                      <strong>{inspected.code} — {inspected.name}</strong> ({inspected.rail} · {inspected.pinout}).{' '}
                      {inspected.summary}
                    </p>
                  </>
                )}

                {index === 3 && (
                  <>
                    <p>
                      Pinning sensor polling and threshold evaluation to ESP32 Core 0 isolates timing-sensitive 1-wire DHT11 reads from Core 1&apos;s Wi-Fi TCP stack.
                    </p>
                    <p>
                      ESPAsyncWebServer streams JSON state snapshots (temperature, humidity, ADC luminance, buzzer, and motor status) while accepting live setpoint updates and emergency overrides over local Wi-Fi.
                    </p>
                  </>
                )}
              </section>
            ))}
          </div>
        </div>
      </main>

      <CaseStudyFooter currentPath="/smart-classroom" />
    </div>
  );
}
