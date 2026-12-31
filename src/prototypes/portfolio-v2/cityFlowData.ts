export type CityFlowScenario = 'baseline' | 'anomaly' | 'priority';

export interface JunctionSpec {
  id: string;
  code: string;
  name: string;
  x: number;
  z: number;
  role: string;
  baselineSpeed: string;
  anomalySpeed: string;
  priorityNote: string;
}

export const JUNCTIONS: JunctionSpec[] = [
  { id: 'j1', code: 'J-01', name: 'North-West Dispatch Origin', x: -1.9, z: -1.9, role: 'Emergency Origin', baselineSpeed: '52 km/h', anomalySpeed: '46 km/h', priorityNote: 'Emergency corridor entry point; signal progression pre-cleared eastward.' },
  { id: 'j2', code: 'J-02', name: 'North Arterial Midpoint', x: 0.0, z: -1.9, role: 'Priority Corridor', baselineSpeed: '50 km/h', anomalySpeed: '44 km/h', priorityNote: 'Low-impedance A* priority link locked for emergency transit.' },
  { id: 'j3', code: 'J-03', name: 'North-East Hospital Terminus', x: 1.9, z: -1.9, role: 'Priority Terminus', baselineSpeed: '49 km/h', anomalySpeed: '45 km/h', priorityNote: 'Emergency arrival terminus with coordinated outflow clearance.' },
  { id: 'j4', code: 'J-04', name: 'Central-West Feeder', x: -1.9, z: 0.0, role: 'Upstream Feeder', baselineSpeed: '46 km/h', anomalySpeed: '19 km/h', priorityNote: 'Diverts upstream inflow southward onto J-07 bypass under anomaly load.' },
  { id: 'j5', code: 'J-05', name: 'Metropolitan Core', x: 0.0, z: 0.0, role: 'Anomaly Sentry', baselineSpeed: '42 km/h', anomalySpeed: '11 km/h', priorityNote: 'Isolation Forest flags sudden impedance spike (score 0.94); subgraph rerouting active.' },
  { id: 'j6', code: 'J-06', name: 'Central-East Collector', x: 1.9, z: 0.0, role: 'Downstream Drain', baselineSpeed: '45 km/h', anomalySpeed: '24 km/h', priorityNote: 'Receives damped inflow during J-05 incident to prevent spillback.' },
  { id: 'j7', code: 'J-07', name: 'South-West Bypass Entry', x: -1.9, z: 1.9, role: 'A* Bypass Entry', baselineSpeed: '51 km/h', anomalySpeed: '42 km/h', priorityNote: 'Absorbs diverted general traffic routed away from congested core J-05.' },
  { id: 'j8', code: 'J-08', name: 'South Arterial Bypass', x: 0.0, z: 1.9, role: 'Distribution Node', baselineSpeed: '53 km/h', anomalySpeed: '40 km/h', priorityNote: 'Primary unsaturated arterial carrying modified BPR rerouted flow.' },
  { id: 'j9', code: 'J-09', name: 'South-East Rejoin', x: 1.9, z: 1.9, role: 'Corridor Rejoin', baselineSpeed: '50 km/h', anomalySpeed: '44 km/h', priorityNote: 'Reintegrates diverted bypass load smoothly across 3 phased recovery cycles.' },
];

export const SCENARIOS: Array<{
  id: CityFlowScenario;
  label: string;
  headline: string;
  status: string;
}> = [
  {
    id: 'baseline',
    label: 'Baseline flow',
    headline: 'NOMINAL · 48 KM/H AVG',
    status: 'All 9 metropolitan junctions operate below capacity. LSTM 15-minute lookahead shows stable arterial impedance.',
  },
  {
    id: 'anomaly',
    label: 'J-05 bottleneck',
    headline: 'ANOMALY · J-05 CORE (11 KM/H)',
    status: 'Isolation Forest flags a non-recurrent obstruction at Metropolitan Core J-05. Central arterial volume stacks upstream toward J-04.',
  },
  {
    id: 'priority',
    label: 'A* emergency reroute',
    headline: 'PRIORITY LOCK · J-01 → J-03',
    status: 'Modified A* locks a low-impedance brass emergency corridor along J-01 → J-02 → J-03 while general traffic diverts along southern bypass J-07 → J-08 → J-09.',
  },
];
