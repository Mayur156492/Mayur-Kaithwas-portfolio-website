import { lazy, Suspense, useEffect, useRef, useState, type MouseEvent } from 'react';
import { usePortfolioFonts } from './usePortfolioFonts';
import { SoundToggle } from './audio/SoundToggle';
import { CaseStudyFooter } from './CaseStudyFooter';
import { CaseStudyHeading, CaseStudyScrollBar, ChapterKicker } from './CaseStudyChrome';
import { soundEngine } from './audio/soundEngine';
import { getLenis } from './useSmoothScroll';
import {
  AST_NODES,
  DIAGNOSTIC_CASES,
  type AstNodeSpec,
  type DiagnosticCaseId,
} from './cppDiagnosticData';
import common from './homepage.module.css';
import styles from './stratumStory.module.css';

const CppDiagnosticScene3D = lazy(() => import('./scenes/CppDiagnosticScene3D'));

const CHAPTERS = [
  { id: 'noise', nav: 'Raw Noise', title: 'C++ compiler errors bury a one-line mistake in forty lines of output.', camera: 0 },
  { id: 'cases', nav: 'Switch Cases', title: 'Isolate the offending argument and closest viable signature.', camera: 0.34 },
  { id: 'ast', nav: 'Inspect AST', title: 'Trace the type fracture across the call expression tree.', camera: 0.68 },
  { id: 'extension', nav: 'Extension', title: 'Built for live inline fixes inside VS Code.', camera: 1 },
] as const;

const CPP_REPO_URL = 'https://github.com/shreeharijoshi/IBM-BOB-Hackathon-2.0';

export default function CppDiagnosticStory() {
  usePortfolioFonts();
  const [chapter, setChapter] = useState(0);
  const [diagnosticCase, setDiagnosticCase] = useState<DiagnosticCaseId>('ptr-ref');
  const [selectedNode, setSelectedNode] = useState<AstNodeSpec['id'] | null>('arg');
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

  const activeCase = DIAGNOSTIC_CASES.find((c) => c.id === diagnosticCase) ?? DIAGNOSTIC_CASES[0];
  const inspected = AST_NODES.find((n) => n.id === selectedNode) ?? AST_NODES[1];

  return (
    <div className={`${common.page} ${styles.page}`}>
      <CaseStudyScrollBar />
      <a className={common.skip} href="#noise" onClick={openChapter}>Skip to case study</a>
      <header className={styles.header}>
        <a href="/#work">← Selected work</a>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '18px' }}>
          <SoundToggle />
          <span>C++ DIAGNOSTIC / Compiler AST Explanation</span>
        </div>
      </header>

      <main className={styles.shell}>
        <section className={styles.intro} aria-labelledby="cpp-title">
          <CaseStudyHeading id="cpp-title" number="07" category="Compiler AST Analysis" title="C++ Diagnostic" />
          <div>
            <p>Compiler-error translation and AST signature matching built for a VS Code developer extension.</p>
            <a href="#noise" className={styles.accentLink} onClick={openChapter}>Inspect the AST ↓</a>
          </div>
        </section>

        <dl className={styles.specStrip} aria-label="Technical specifications">
          <div><dt>Target</dt><dd>VS Code Extension · Inline Diagnostics</dd></div>
          <div><dt>Compilers</dt><dd>g++ &amp; clang++ Diagnostic Streams</dd></div>
          <div><dt>Method</dt><dd>AST Type Diff · Closest Overload Ranking</dd></div>
          <div><dt>Build</dt><dd>IBM BOB Hackathon 2.0 · TypeScript</dd></div>
        </dl>

        <div className={styles.journey} ref={container}>
          <div className={styles.world}>
            <nav className={styles.chapters} aria-label="C++ Diagnostic chapters">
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

            <figure className={styles.figure} data-cpp-panel>
              <div className={styles.canvas} data-cursor="drag">
                {use3D && (
                  <>
                    <div className={common.stageVeil} data-ready={ready ? 'true' : undefined} aria-hidden="true" />
                    <Suspense fallback={null}>
                      <CppDiagnosticScene3D
                        diagnosticCase={diagnosticCase}
                        chapterProgress={CHAPTERS[chapter].camera}
                        selectedNode={chapter === 2 ? selectedNode : null}
                        interactive
                        onSelectNode={(id) => {
                          setSelectedNode(id);
                          soundEngine.playTick();
                        }}
                        onReady={() => setReady(true)}
                      />
                    </Suspense>
                  </>
                )}
              </div>
              <figcaption className={styles.caption}>
                <span>{activeCase.headline}</span>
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
                      A missing dereference, a dropped <code>const</code> qualifier, or a mismatched template argument frequently triggers pages of raw <code>g++</code> or <code>clang++</code> candidate notes that obscure the real cause.
                    </p>
                    <p>
                      C++ Diagnostic intercepts the compiler stream, maps the broken argument inside the call expression tree, and connects it straight to the single closest overload signature.
                    </p>
                    <a href="#cases" className={styles.accentLink} onClick={openChapter}>Compare compiler errors ↓</a>
                  </>
                )}

                {index === 1 && (
                  <>
                    <p>
                      Switch between three classic C++ type mismatches below to compare the raw compiler diagnostic against the distilled fix synthesized by the extension.
                    </p>
                    <div className={styles.controls} role="group" aria-label="C++ compiler diagnostic scenarios">
                      {DIAGNOSTIC_CASES.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={diagnosticCase === opt.id}
                          data-cursor="magnetic"
                          onClick={() => {
                            setDiagnosticCase(opt.id);
                            soundEngine.playToggle(opt.id !== 'ptr-ref');
                          }}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <p
                      className={styles.note}
                      style={{
                        fontFamily: "'IBM Plex Mono', monospace",
                        fontSize: '0.82rem',
                        lineHeight: 1.55,
                        padding: '10px 12px',
                        border: '1px solid var(--hair)',
                        background: 'rgba(20, 19, 17, 0.72)',
                      }}
                    >
                      {activeCase.rawCompilerError}
                    </p>
                    <p role="status" className={styles.note}>
                      <strong>Synthesized fix ({activeCase.shortDiff}):</strong> {activeCase.plainFix}
                    </p>
                  </>
                )}

                {index === 2 && (
                  <>
                    <p>
                      Instead of running regex replacements on error text alone, the pipeline separates the call site, the offending operand, the candidate signature, and the actionable fix into discrete diagnostic stages.
                    </p>
                    <p>
                      Click any node in the 3D AST prism—or select a stage below—to inspect how each piece participates in error translation.
                    </p>
                    <div className={styles.controls} role="group" aria-label="Inspect AST diagnostic nodes">
                      {AST_NODES.map((node) => (
                        <button
                          key={node.id}
                          type="button"
                          aria-pressed={selectedNode === node.id}
                          data-cursor="magnetic"
                          onClick={() => {
                            setSelectedNode(node.id);
                            soundEngine.playTick();
                          }}
                        >
                          {node.code} · {node.name}
                        </button>
                      ))}
                    </div>
                    <p role="status" className={styles.note}>
                      <strong>{inspected.code} — {inspected.name}</strong> ({inspected.role}).{' '}
                      {inspected.summary}
                    </p>
                  </>
                )}

                {index === 3 && (
                  <>
                    <p>
                      Built during IBM BOB Hackathon 2.0, the extension plugs into the VS Code Diagnostics API so developers get clear, targeted C++ error explanations without leaving the editor or copying stack traces into external tools.
                    </p>
                    <p>
                      <a
                        href={CPP_REPO_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.accentLink}
                        data-cursor="explore"
                        onClick={() => soundEngine.playConfirm()}
                      >
                        View IBM BOB Hackathon 2.0 Repository ↗
                      </a>
                    </p>
                  </>
                )}
              </section>
            ))}
          </div>
        </div>
      </main>

      <CaseStudyFooter currentPath="/cpp-diagnostic" />
    </div>
  );
}
