import { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import type { AtlasNodeId } from '../atlas-spike/atlasTypes';
import { AtlasViewport } from './AtlasViewport';
import {
  CITY_FLOW_BYPASS,
  CITY_FLOW_INCIDENT,
  CITY_FLOW_MAIN_ROUTE,
  type CityFlowDemoState,
} from './cityFlowDemo';
import { MOCKUP_ALL_ORDER, MOCKUP_NODES } from './mockupData';
import styles from './interactiveAtlas.module.css';

interface MockupProps {
  selectedNode: AtlasNodeId;
  onSelectNode: (id: AtlasNodeId) => void;
  onNavigate: (path: string, hash?: string) => void;
}

const demoStatus: Record<CityFlowDemoState, string> = {
  ready: 'Traffic follows the central arterial through J-05.',
  blocked: 'J-05 is blocked. Checking the south bypass.',
  rerouted: 'Traffic diverts through J-08 on the south bypass.',
};

function CityFlowMap({ state }: { state: CityFlowDemoState }) {
  const isBlocked = state !== 'ready';
  const points = (route: typeof CITY_FLOW_MAIN_ROUTE) => route.map(({ x, y }) => `${x},${y}`).join(' ');

  return (
    <svg
      viewBox="65 65 670 355"
      role="img"
      aria-label={demoStatus[state]}
      className={styles.map}
    >
      <g stroke="#39475E" strokeWidth="2">
        <path d="M120 120H680 M120 240H680 M120 360H680 M120 120V360 M380 120V360 M680 120V360" />
      </g>
      <polyline
        points={points(CITY_FLOW_MAIN_ROUTE)}
        fill="none"
        stroke={isBlocked ? '#8A96A8' : '#00E5FF'}
        strokeDasharray={isBlocked ? '8 9' : undefined}
        strokeLinecap="round"
        strokeWidth="5"
      />
      {state === 'rerouted' && (
        <polyline
          points={points(CITY_FLOW_BYPASS)}
          fill="none"
          stroke="#00E5FF"
          strokeLinejoin="round"
          strokeLinecap="round"
          strokeWidth="6"
        />
      )}
      <circle
        cx={CITY_FLOW_INCIDENT.x}
        cy={CITY_FLOW_INCIDENT.y}
        r="13"
        fill="#101621"
        stroke={isBlocked ? '#FFB450' : '#00E5FF'}
        strokeWidth="4"
      />
      {isBlocked && <path d="M374 234l12 12m0-12-12 12" stroke="#FFB450" strokeWidth="3" />}
      <g fill="#DCE5F5" fontFamily="monospace" fontSize="25">
        <text x="404" y="223">J-05</text>
        <text x="404" y="340">J-08</text>
      </g>
    </svg>
  );
}

export function MockupCInteractiveAtlas({ selectedNode, onSelectNode, onNavigate }: MockupProps) {
  const [demo, setDemo] = useState<CityFlowDemoState>('ready');
  const reduceMotion = useReducedMotion();
  const active = MOCKUP_NODES[selectedNode];
  const isCityFlow = selectedNode === 'cityflow';

  useEffect(() => {
    if (demo !== 'blocked') return;
    if (reduceMotion) {
      setDemo('rerouted');
      return;
    }
    const timer = window.setTimeout(() => setDemo('rerouted'), 620);
    return () => window.clearTimeout(timer);
  }, [demo, reduceMotion]);

  const selectExhibit = useCallback((id: AtlasNodeId) => {
    if (id !== selectedNode) setDemo('ready');
    onSelectNode(id);
  }, [onSelectNode, selectedNode]);

  return (
    <section
      aria-label="Interactive Engineering Atlas prototype"
      className={styles.hero}
    >
      <div className={styles.layout}>
        <div className={styles.intro}>
          <p className={styles.identity}>MAYUR KAITHWAS</p>
          <h1 className={styles.headline}>
            I build intelligent systems.
          </h1>
          <p className={styles.description}>
            I’m a developer working across AI, embedded hardware, and software architecture.
          </p>
          <div className={styles.introActions}>
            <button
              type="button"
              onClick={() => onNavigate('/', 'work')}
              className={`${styles.button} ${styles.workButton}`}
            >
              Explore work <ArrowDown size={16} aria-hidden="true" />
            </button>
            <a
              href="https://github.com/Mayur156492"
              target="_blank"
              rel="noopener noreferrer"
              className={`${styles.button} ${styles.linkButton}`}
            >
              GitHub <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className={styles.exhibition}>
          <div className={styles.stageHeader}>
            <h2>Engineering Atlas</h2>
            <span style={{ color: active.accentHex }}>
              {selectedNode === 'overview' ? 'All exhibits' : active.shortLabel}
            </span>
          </div>
          <div className={styles.stage}>
            <AtlasViewport
              selectedNode={selectedNode}
              onSelectNode={selectExhibit}
              allowMobile3D
              cityFlowDemo={demo}
              fallback={isCityFlow ? <CityFlowMap state={demo} /> : undefined}
              className={styles.renderer}
            />
          </div>

          <nav aria-label="Select Engineering Atlas exhibit" className={styles.selector}>
            {MOCKUP_ALL_ORDER.map((id) => {
              const node = MOCKUP_NODES[id];
              const selected = selectedNode === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => selectExhibit(id)}
                  className={styles.exhibitButton}
                  style={selected ? { boxShadow: `inset 0 -2px ${node.accentHex}` } : undefined}
                >
                  {node.shortLabel}
                </button>
              );
            })}
          </nav>

          <div className={styles.caption}>
            <h3 className={styles.captionTitle}>
              {selectedNode === 'overview' ? 'Choose an exhibit' : active.shortLabel}
            </h3>
            <p
              role={isCityFlow ? 'status' : undefined}
              className={styles.captionText}
            >
              {isCityFlow ? demoStatus[demo] : active.summary}
            </p>
            {active.slug && (
              <div className={styles.exhibitActions}>
                {isCityFlow && (
                  <button
                    type="button"
                    onClick={() => setDemo(demo === 'ready' ? (reduceMotion ? 'rerouted' : 'blocked') : 'ready')}
                    className={`${styles.button} ${styles.simulateButton}`}
                  >
                    {demo === 'ready' ? 'Simulate a blockage' : 'Reset simulation'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate(`/projects/${active.slug}`)}
                  className={`${styles.button} ${styles.caseButton}`}
                >
                  Read case study <ArrowUpRight size={15} aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
