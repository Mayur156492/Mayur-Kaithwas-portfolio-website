import React from 'react';
import { ATLAS_NODES } from './atlasData';
import {
  CITY_FLOW_BYPASS,
  CITY_FLOW_INCIDENT,
  CITY_FLOW_MAIN_ROUTE,
  type CityFlowDemoState,
} from './cityFlowDemo';
import {
  OPTI_TRIAGE_NOISE_COLOR,
  OPTI_TRIAGE_TRACE_SAMPLES,
  sampleOptiTriageTrace,
} from './optiTriageDemo';
import {
  CLASSROOM_ALERT_COLOR,
  CLASSROOM_MOTOR_COLOR,
  SMART_CLASSROOM_DEMO_FRAMES,
  type SmartClassroomDemoState,
} from './smartClassroomDemo';
import styles from './atlasHero.module.css';

export const CITY_FLOW_STATUS: Record<CityFlowDemoState, string> = {
  ready: 'Illustrative simulation: traffic follows the central arterial through J-05.',
  blocked: 'Illustrative simulation: J-05 is blocked. Checking the south bypass.',
  rerouted: 'Illustrative simulation: traffic diverts through J-08 on the south bypass.',
};

export const CityFlowMap: React.FC<{ state: CityFlowDemoState }> = ({ state }) => {
  const isBlocked = state !== 'ready';
  const points = (route: typeof CITY_FLOW_MAIN_ROUTE) =>
    route.map(({ x, y }) => `${x},${y}`).join(' ');

  return (
    <svg
      viewBox="65 65 670 355"
      role="img"
      aria-label={CITY_FLOW_STATUS[state]}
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
};

export const OptiTriageTrace: React.FC<{ noisy: boolean }> = ({ noisy }) => {
  const points = Array.from({ length: OPTI_TRIAGE_TRACE_SAMPLES }, (_, index) => {
    const progress = index / (OPTI_TRIAGE_TRACE_SAMPLES - 1);
    return `${24 + progress * 352},${87 - sampleOptiTriageTrace(progress, 0, noisy) * 146}`;
  }).join(' ');

  return (
    <svg
      viewBox="0 0 400 165"
      role="img"
      aria-label={noisy ? 'Noisy simulated optical pulse trace' : 'Clean simulated optical pulse trace'}
      className={styles.map}
    >
      <g stroke="#39475E" strokeWidth="1">
        <path d="M24 44H376 M24 87H376 M24 130H376 M24 44V130 M112 44V130 M200 44V130 M288 44V130 M376 44V130" />
      </g>
      <polyline
        points={points}
        fill="none"
        stroke={noisy ? OPTI_TRIAGE_NOISE_COLOR : ATLAS_NODES.optitriage.accentHex}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text x="24" y="26" fill="#DCE5F5" fontFamily="monospace" fontSize="14">
        {noisy ? 'Interference added' : 'Clean input'}
      </text>
    </svg>
  );
};

export const SmartClassroomCircuit: React.FC<{ state: SmartClassroomDemoState }> = ({ state }) => {
  const frame = SMART_CLASSROOM_DEMO_FRAMES[state];
  const buzzerColor = frame.isFireAlert ? CLASSROOM_ALERT_COLOR : '#52627A';
  const motorColor = frame.isMotorRunning ? CLASSROOM_MOTOR_COLOR : '#52627A';

  return (
    <svg
      viewBox="0 0 400 180"
      role="img"
      aria-label="Simulated DHT11 sensor connected to ESP32, buzzer, and fan motor"
      className={styles.map}
    >
      <g fill="none" strokeWidth="2">
        <path d="M105 90H151" stroke="#A1B2FF" />
        <path d="M249 90H267V50H290" stroke={buzzerColor} />
        <path d="M249 90H267V130H290" stroke={motorColor} />
      </g>
      <g fill="#101621" strokeWidth="1.5">
        <rect x="14" y="62" width="91" height="56" stroke="#A1B2FF" />
        <rect x="151" y="62" width="98" height="56" stroke="#A1B2FF" />
        <rect x="290" y="23" width="96" height="54" stroke={buzzerColor} />
        <rect x="290" y="103" width="96" height="54" stroke={motorColor} />
      </g>
      <g fill="#DCE5F5" fontFamily="monospace" fontSize="13" textAnchor="middle">
        <text x="59" y="86">DHT11</text>
        <text x="59" y="106">{frame.currentTemp.toFixed(1)} °C</text>
        <text x="200" y="86">ESP32</text>
        <text x="200" y="106">Thresholds</text>
        <text x="338" y="45">Buzzer</text>
        <text x="338" y="64">{frame.isFireAlert ? 'On' : 'Off'}</text>
        <text x="338" y="125">Motor</text>
        <text x="338" y="144">{frame.isMotorRunning ? 'On' : 'Off'}</text>
      </g>
    </svg>
  );
};
