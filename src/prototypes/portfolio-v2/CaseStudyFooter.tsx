import { soundEngine } from './audio/soundEngine';
import styles from './stratumStory.module.css';

export interface CaseStudyRouteMeta {
  path: string;
  number: string;
  title: string;
  label: string;
}

export const CASE_STUDY_SEQUENCE: CaseStudyRouteMeta[] = [
  { path: '/stratum', number: '01', title: 'Stratum', label: 'Network analysis' },
  { path: '/punarnirman', number: '02', title: 'Punarnirman', label: 'Planning simulation' },
  { path: '/optitriage', number: '03', title: 'OptiTriage', label: 'Edge rPPG & triage' },
  { path: '/cityflow', number: '04', title: 'CityFlow Command', label: 'AI traffic routing' },
  { path: '/smart-classroom', number: '05', title: 'Smart Classroom', label: 'Embedded safety bench' },
  { path: '/pulseflow', number: '06', title: 'PulseFlow', label: 'Adaptive queue engine' },
  { path: '/cpp-diagnostic', number: '07', title: 'C++ Diagnostic', label: 'Compiler AST analysis' },
];

export function CaseStudyFooter({
  currentPath,
  homeHref = '/#work',
}: {
  currentPath: string;
  homeHref?: string;
}) {
  const idx = CASE_STUDY_SEQUENCE.findIndex((item) => item.path === currentPath);
  const next = CASE_STUDY_SEQUENCE[(idx + 1 + CASE_STUDY_SEQUENCE.length) % CASE_STUDY_SEQUENCE.length];

  return (
    <footer className={styles.footer}>
      <a
        href={homeHref}
        className={styles.footerBack}
        data-cursor="magnetic"
        onClick={() => soundEngine.playTick()}
      >
        ← Selected work
      </a>
      <a
        href={next.path}
        className={styles.footerNext}
        data-cursor="explore"
        onClick={() => soundEngine.playConfirm()}
      >
        <span className={styles.footerNextEyebrow}>Next exhibit · {next.number}</span>
        <span className={styles.footerNextTitle}>{next.title} →</span>
      </a>
    </footer>
  );
}
