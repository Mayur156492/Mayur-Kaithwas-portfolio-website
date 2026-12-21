import { SystemLayer } from '../types/index';

/**
 * Architectural Stack Strata — ordered bottom-to-top from physical hardware
 * to software engineering foundations (L.01 -> L.04).
 *
 * Project titles, numbers, and chromatic accent tokens are resolved dynamically
 * from PROJECT_REGISTRY via `getProjectBySlug` to maintain a single source of truth.
 */
export const SYSTEM_LAYERS: SystemLayer[] = [
  {
    id: 'physical-embedded',
    code: 'L.01',
    title: 'Physical & Embedded',
    premise: 'Microcontroller firmware, digital/analog sensor acquisition, and H-bridge motor actuation.',
    capabilities: [
      'ESP32 Dual-Core MCU',
      'Embedded C / C++',
      'DHT11 Digital Sensor',
      'LDR Analog Input (ESP32 ADC)',
      'L293D Dual H-Bridge',
      'Separate Logic / 9V Motor Supplies',
      'ESP32 AsyncWebServer',
    ],
    architecturalNote:
      'Documented in the Smart Classroom hardware prototype: 500ms cyclic sampling combines the DHT11 single-wire digital sensor with an LDR analog voltage divider on the ESP32 12-bit SAR ADC, while ESP32 3.3V GPIO control signals drive an L293D dual H-bridge using separate logic and 9V motor supplies.',
    projectTraces: [
      {
        projectSlug: 'smart-classroom',
        appliedRole:
          'Reads DHT11 digital packets and LDR analog ADC inputs on ESP32, evaluates 30°C fire and 35°C motor thresholds, and switches the L293D H-bridge via 3.3V GPIO with separate logic and 9V motor supplies.',
        usedCapabilities: [
          'ESP32 Dual-Core MCU',
          'Embedded C / C++',
          'DHT11 Digital Sensor',
          'LDR Analog Input (ESP32 ADC)',
          'L293D Dual H-Bridge',
          'Separate Logic / 9V Motor Supplies',
          'ESP32 AsyncWebServer',
        ],
      },
    ],
  },
  {
    id: 'ai-vision-dsp',
    code: 'L.02',
    title: 'AI, Vision & Signal Processing',
    premise: 'Time-series forecasting, outlier detection, graph routing, and optical DSP.',
    capabilities: [
      'LSTM / GRU Forecasting',
      'Random Forest / XGBoost',
      'Isolation Forest',
      'A* / Dijkstra Routing',
      'GeoPandas / NetworkX',
      'MediaPipe 468-pt Mesh',
      'CHROM rPPG',
      'Butterworth & FFT',
    ],
    architecturalNote:
      'Documented across CityFlow Command and OptiTriage: pairing neural/statistical estimators with deterministic graph routing and chrominance bandpass DSP keeps decisions auditable.',
    projectTraces: [
      {
        projectSlug: 'cityflow-command',
        appliedRole:
          'Forecasts 15-minute congestion horizons (LSTM/GRU), flags junction outliers (Isolation Forest), and recomputes impedance-weighted A*/Dijkstra paths.',
        usedCapabilities: [
          'LSTM / GRU Forecasting',
          'Random Forest / XGBoost',
          'Isolation Forest',
          'A* / Dijkstra Routing',
          'GeoPandas / NetworkX',
        ],
      },
      {
        projectSlug: 'optitriage',
        appliedRole:
          'Tracks 468 facial landmarks (MediaPipe), extracts CHROM blood volume pulse, and isolates cardiac peaks via 4th-order Butterworth filtering and FFT.',
        usedCapabilities: ['MediaPipe 468-pt Mesh', 'CHROM rPPG', 'Butterworth & FFT'],
      },
    ],
  },
  {
    id: 'web-client-edge',
    code: 'L.03',
    title: 'Web & Client Edge',
    premise: 'Interactive browser interfaces, 2D/SVG rendering, and real-time telemetry layers.',
    capabilities: [
      'React & TypeScript',
      'Canvas 2D',
      'SVG Telemetry UI',
      'Web Workers & Wasm',
      'WebGPU',
      'FastAPI',
      'WebSockets',
      'HTTP REST / JSON',
    ],
    architecturalNote:
      'React, TypeScript, Canvas 2D, and imperative SVG telemetry are implemented live in this portfolio (alongside a standalone WebGL hero shader); Web Workers, Wasm, WebGPU, FastAPI, and WebSockets are documented edge and API layers in the showcased project architectures.',
    projectTraces: [
      {
        projectSlug: 'cityflow-command',
        appliedRole:
          'Implemented DPR-capped Canvas 2D isometric command visualization in this portfolio; documented FastAPI and WebSocket telemetry backend.',
        usedCapabilities: ['React & TypeScript', 'Canvas 2D', 'FastAPI', 'WebSockets'],
      },
      {
        projectSlug: 'optitriage',
        appliedRole:
          'Implemented imperative SVG waveform/triage UI in this portfolio; documented client-side Web Workers, Wasm, WebGPU, and WebSocket streaming.',
        usedCapabilities: [
          'React & TypeScript',
          'SVG Telemetry UI',
          'Web Workers & Wasm',
          'WebGPU',
          'WebSockets',
        ],
      },
      {
        projectSlug: 'smart-classroom',
        appliedRole:
          'Implemented interactive hardware schematic in this portfolio; documented wireless HTTP REST / JSON dashboard served by ESP32.',
        usedCapabilities: ['SVG Telemetry UI', 'HTTP REST / JSON'],
      },
    ],
  },
  {
    id: 'software-infra',
    code: 'L.04',
    title: 'Software Engineering & Infrastructure',
    premise: 'Modular system boundaries, deterministic simulation models, languages, and build tooling.',
    capabilities: [
      'Python',
      'TypeScript',
      'Embedded C / C++',
      'Modular Architecture',
      'Deterministic Simulation Models',
      'Data Structures',
      'Vite & Tailwind CSS (Portfolio)',
      'Git / GitHub',
    ],
    architecturalNote:
      'Original project stacks use Python (CityFlow), TypeScript (OptiTriage), and Embedded C/C++ (Smart Classroom). This portfolio adds pure deterministic TypeScript simulation models decoupled from rendering, built with Vite, Tailwind CSS, and Git/GitHub version control.',
    projectTraces: [
      {
        projectSlug: 'cityflow-command',
        appliedRole:
          'Documented Python graph/ML modules paired with this portfolio’s deterministic TypeScript CityFlowModel.',
        usedCapabilities: [
          'Python',
          'TypeScript',
          'Modular Architecture',
          'Deterministic Simulation Models',
          'Data Structures',
        ],
      },
      {
        projectSlug: 'optitriage',
        appliedRole:
          'Documented TypeScript edge pipeline paired with this portfolio’s deterministic OptiTriageModel.',
        usedCapabilities: [
          'TypeScript',
          'Modular Architecture',
          'Deterministic Simulation Models',
        ],
      },
      {
        projectSlug: 'smart-classroom',
        appliedRole:
          'Documented embedded C/C++ threshold state machine paired with this portfolio’s deterministic SmartClassroomModel.',
        usedCapabilities: [
          'Embedded C / C++',
          'Modular Architecture',
          'Deterministic Simulation Models',
        ],
      },
    ],
  },
];
