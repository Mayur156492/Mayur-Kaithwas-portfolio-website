import React, { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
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
      id="hero-section"
      aria-label="Engineering Atlas hero"
      className={styles.hero}
    >
      <div className={styles.layout}>
        <div className={styles.intro}>
          <p className={styles.identity}>MAYUR KAITHWAS</p>
          <h1 className={styles.headline}>I build intelligent systems.</h1>
          <p className={styles.description}>
            I’m a developer working across AI, embedded hardware, and software architecture.
          </p>
          <div className={styles.introActions}>
            <button
              id="hero-explore-work-btn"
              type="button"
              onClick={onExploreWork}
              className={`${styles.button} ${styles.workButton}`}
            >
              Explore work <ArrowDown size={16} aria-hidden="true" />
            </button>
            <a
              id="hero-github-link"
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
            <EngineeringAtlasViewport
              selectedNode={selectedNode}
              onSelectNode={selectExhibit}
              allowMobile3D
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
                  id="hero-atlas-case-study-btn"
                  type="button"
                  onClick={() => onSelectProject(active.slug!)}
                  aria-label={`Read ${active.label} case study`}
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
};
