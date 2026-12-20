import { ProjectEntry, SystemNode } from '../types/index';

const RAW_PROJECTS: Omit<ProjectEntry, 'simulationStates'>[] = [
  {
    id: 'cityflow-command',
    slug: 'cityflow-command',
    number: '01',
    title: 'CITYFLOW COMMAND',
    subtitle: 'AI-DRIVEN TRAFFIC MANAGEMENT & EMERGENCY-PRIORITY ROUTING OPTIMIZATION',
    tagline: 'AI-DRIVEN TRAFFIC MANAGEMENT & EMERGENCY-PRIORITY ROUTING',
    category: 'AI / Intelligent Transportation Systems',
    year: '2025',
    timeline: 'Systems Architecture & Engineering Prototype',
    role: 'Lead System Architect & Algorithm Engineer',
    featured: true,
    displayOrder: 1,
    accentColor: '#00E5FF',
    ambientWash: '#07111C',
    shortDescription:
      'An AI-driven traffic management system designed to predict congestion, classify traffic severity, detect anomalies, and optimize routes using traffic, GIS, weather, and contextual data.',
    fullDescription:
      'Urban gridlock stems from the systemic failure of static routing in dynamic metropolitan environments. CityFlow Command introduces a multi-tier analytical pipeline that processes live junction telemetry, applies predictive time-series models, detects outlier flow cascades via Isolation Forests, and dynamically optimizes network distribution paths with emergency-priority routing.',
    tags: ['AI / ML', 'Time-Series Prediction', 'Route Optimization', 'GIS Analytics', 'Anomaly Detection'],
    systemPipeline: [
      'CITY DATA INGESTION',
      'DATA PIPELINE & FEATURE ENG',
      'TRAFFIC INTELLIGENCE (LSTM / GRU / RF)',
      'ANOMALY DETECTION (ISOLATION FOREST)',
      'DYNAMIC ROUTE OPTIMIZATION (A* / DIJKSTRA)',
      'EMERGENCY-PRIORITY ROUTING',
      'ACTUATION & RECOMMENDATION ENGINE',
    ],
    keyTechnologies: [
      'Python',
      'TensorFlow / PyTorch',
      'LSTM / GRU Neural Networks',
      'Random Forest / XGBoost',
      'Isolation Forest',
      'Dijkstra / A* Graph Routing',
      'GeoPandas / GIS',
      'FastAPI',
      'React / TypeScript Dashboard',
    ],
    metricsDisclaimer:
      'Performance varies by road network density and sensor fidelity. Reinforcement learning-based adaptive signal control is a research direction rather than an active production subsystem.',
    visualization: {
      id: 'cityflow',
      simulationStates: [
        {
          id: 1,
          name: 'City Network Topology',
          badge: 'TOPOLOGY',
          description: 'Road network graph ingestion with arterial corridors and junction edge weights.',
          details:
            'Constructs the directed multigraph representing primary metropolitan junctions, link capacities, lane counts, and baseline speed limits.',
        },
        {
          id: 2,
          name: 'Traffic Data Ingestion',
          badge: 'INGESTION',
          description:
            'Real-time telemetry stream ingestion including vehicle counts, speeds, and contextual weather data.',
          details:
            'Normalizes asynchronous sensor streams from loop detectors, video counters, and meteorological APIs into unified temporal feature vectors.',
        },
        {
          id: 3,
          name: 'Traffic Intelligence & Inference',
          badge: 'INFERENCE',
          description:
            'LSTM / GRU models predict impending congestion horizons while Random Forest classifies severity tiers.',
          details:
            'Executes forward inference across rolling 15-minute lookahead windows to calculate probability distributions of network saturation.',
        },
        {
          id: 4,
          name: 'Anomaly Detection',
          badge: 'ANOMALY',
          description: 'Isolation Forest identifies non-recurrent congestion spikes and unexpected flow disruptions.',
          details:
            'Flags statistical outliers in junction transition rates caused by incidents, lane obstructions, or severe localized hazards.',
        },
        {
          id: 5,
          name: 'Dynamic Route Optimization',
          badge: 'ROUTING',
          description: 'A* and modified Dijkstra algorithms recalculate optimal multi-path distribution matrices.',
          details:
            'Dynamically reweights graph edges based on predicted impedance to divert upstream volume away from saturated bottlenecks.',
        },
        {
          id: 6,
          name: 'Emergency Priority Routing',
          badge: 'PRIORITY ROUTING',
          description:
            'Emergency vehicle route calculation with prioritized signal progression along the dispatch corridor.',
          details:
            'Dynamically optimizes routing impedance for emergency vehicles while dampening surrounding network inflow.',
        },
        {
          id: 7,
          name: 'Recommended Flow State',
          badge: 'RECOMMENDATION',
          description: 'Synchronized network stabilization with distributed load balancing across secondary corridors.',
          details:
            'Generates coordinated timing plans and automated route advisory feeds for centralized municipal traffic command.',
        },
      ],
    },
  },
  {
    id: 'optitriage',
    slug: 'optitriage',
    number: '02',
    title: 'OPTITRIAGE',
    subtitle: 'BROWSER-BASED rPPG & EDGE CLINICAL TRIAGE SUPPORT PROTOTYPE',
    tagline: 'CONTACTLESS VITAL SIGN DERIVATION & CLINICAL TRIAGE PROTOTYPE',
    category: 'Computer Vision / Signal Processing / Edge Computing',
    year: '2025',
    timeline: 'Computer Vision & Clinical Research Engineering Prototype',
    role: 'Lead Systems Developer & Signal Processing Engineer',
    featured: true,
    displayOrder: 2,
    accentColor: '#34D399',
    ambientWash: '#061410',
    shortDescription:
      'A browser-based, edge-native clinical triage support prototype using webcam-based rPPG, facial landmark detection, signal processing, and signal-quality assessment to support preliminary physiological assessment and triage prioritization.',
    fullDescription:
      'OptiTriage is a contactless clinical triage support prototype designed to assist healthcare workflows by extracting cardiovascular and respiratory signal trends from standard RGB video. Operating entirely on client edge devices via WebAssembly and WebGPU, it calculates blood volume pulse fluctuations through chrominance-based rPPG, validates Signal Quality Index (SQI), and computes NEWS2-aligned risk stratification without transmitting raw video over external networks.',
    tags: ['Computer Vision', 'rPPG', 'Signal Processing', 'MediaPipe', 'Edge Computing', 'WebAssembly'],
    systemPipeline: [
      'PATIENT WEBCAM STREAM',
      'FACE LANDMARK DETECTION',
      'REGION OF INTEREST (ROI) EXTRACTION',
      'CHROM rPPG EXTRACTION',
      'BANDPASS FILTERING + FFT',
      'PHYSIOLOGICAL SIGNAL DERIVATION (HR/HRV/RR)',
      'SIGNAL QUALITY ASSESSMENT (SQI)',
      'NEWS2-BASED TRIAGE CATEGORIZATION',
      'DOCTOR DASHBOARD TELEMETRY',
    ],
    keyTechnologies: [
      'React & TypeScript',
      'MediaPipe Face Landmarker (468 points)',
      'CHROM (Chrominance rPPG)',
      'Fast Fourier Transform (FFT)',
      'Signal Quality Index (SQI) Filtering',
      'Web Workers & WebAssembly (Wasm)',
      'WebGPU Acceleration',
      'Socket.io / WebSockets Telemetry',
    ],
    metricsDisclaimer:
      'OptiTriage is a research engineering support prototype and is NOT a certified medical diagnostic device. It does not replace clinical-grade medical instruments and requires formal medical validation before any clinical deployment.',
    visualization: {
      id: 'optitriage',
      simulationStates: [
        {
          id: 1,
          name: 'Webcam Stream Capture',
          badge: 'OPTICAL INPUT',
          description: 'Live 30fps/60fps video capture using browser MediaDevices API with constant auto-exposure lock.',
          details: 'Initializes the client video feed with uncompressed frame buffers passed to client worker threads.',
        },
        {
          id: 2,
          name: 'Face Detection & 468 Landmark Mesh',
          badge: 'FACE LANDMARKS',
          description:
            'MediaPipe Face Mesh localization and 468 3D facial landmark alignment to compensate for micro-head motion.',
          details: 'Tracks 468 landmark coordinates across consecutive frames to maintain spatial alignment in real-time.',
        },
        {
          id: 3,
          name: 'Region of Interest (ROI) Masking',
          badge: 'ROI ISOLATION',
          description: 'Dynamic segmentation of forehead and cheek skin surfaces with high microvascular density.',
          details: 'Excludes ocular, nasal, and oral regions to eliminate non-vascular motion artifacts and facial hair interference.',
        },
        {
          id: 4,
          name: 'RGB Temporal Signal Extraction',
          badge: 'RGB SIGNAL',
          description: 'Per-frame spatial averaging of Red, Green, and Blue color channel intensities inside isolated ROIs.',
          details: 'Constructs continuous raw R(t), G(t), and B(t) time series representing subtle light absorption variations.',
        },
        {
          id: 5,
          name: 'CHROM rPPG Signal Processing',
          badge: 'CHROM ALGORITHM',
          description: 'Chrominance-based color difference orthogonal projection to separate blood pulse from specular reflections.',
          details: 'Applies linear combination Xs = 3R - 2G and Ys = 1.5R + G - 1.5B to build a motion-resilient pulse proxy signal.',
        },
        {
          id: 6,
          name: 'Bandpass Filter & FFT Spectral Analysis',
          badge: 'SIGNAL / FFT',
          description: '0.7Hz - 3.5Hz Butterworth bandpass filtering followed by Fast Fourier Transform peak analysis.',
          details:
            'Converts temporal blood volume pulse oscillations into the frequency domain to identify dominant cardiac harmonic frequencies.',
        },
        {
          id: 7,
          name: 'Physiological Parameter Derivation (HR / HRV / RR)',
          badge: 'HR / HRV / RR',
          description: 'Derivation of Heart Rate (HR), Heart Rate Variability (HRV SDNN/RMSSD), and estimated Respiratory Rate.',
          details: 'Calculates inter-beat intervals (IBI) and secondary respiratory modulation envelope on validated waveform peaks.',
        },
        {
          id: 8,
          name: 'Signal Quality Assessment (SQI)',
          badge: 'SIGNAL QUALITY',
          description: 'Continuous signal-to-noise ratio (SNR) and waveform morphology validation index.',
          details: 'Rejects readings during excessive patient movement, poor illumination, or low spectral peak prominence.',
        },
        {
          id: 9,
          name: 'NEWS2-Aligned Triage Stratification',
          badge: 'NEWS2 TRIAGE',
          description: 'Algorithmic tier assignment (Red: Urgent, Yellow: Priority, Green: Stable) matching clinical triage scorecards.',
          details: 'Maps extracted vital signs against standardized National Early Warning Score (NEWS2) rule matrices.',
        },
        {
          id: 10,
          name: 'Clinical Doctor Dashboard',
          badge: 'DOCTOR DASHBOARD',
          description: 'Real-time WebSocket streaming of derived vitals, confidence indicators, and queue prioritization to medical staff.',
          details: 'Renders actionable triage queues with zero transmission of raw video feeds, maintaining patient data privacy.',
        },
      ],
    },
  },
  {
    id: 'smart-classroom',
    slug: 'smart-classroom',
    number: '03',
    title: 'ESP32 SMART CLASSROOM SAFETY SYSTEM',
    subtitle: 'EMBEDDED HARDWARE SENSING, MULTI-TIER THRESHOLD DECISION LOGIC & MOTOR DRIVING',
    tagline: 'HARDWARE-ISOLATED EMBEDDED CONTROL & WEB TELEMETRY',
    category: 'Embedded IoT / Physical Computing / Hardware Automation',
    year: '2024',
    timeline: 'Embedded Hardware & Firmware Engineering Prototype',
    role: 'Lead Embedded Hardware & Firmware Engineer',
    featured: true,
    displayOrder: 3,
    accentColor: '#F59E0B',
    ambientWash: '#141007',
    shortDescription:
      'An ESP32-based classroom safety and automation system combining environmental sensing, threshold-based decision logic, wireless dashboard control, emergency overrides, and motor-driven responses.',
    fullDescription:
      'Bridging the physical and digital domains, the ESP32 Smart Classroom Safety System provides real-time environmental monitoring and autonomous safety mitigation. Powered by an ESP32 microcontroller, the system continuously reads DHT11 temperature/humidity and LDR luminosity sensors, evaluates distinct multi-tier threshold rules, executes safety actuation via dedicated L293D motor drivers, and syncs status over HTTP with a wireless control dashboard.',
    tags: ['ESP32 Microcontroller', 'Embedded C / C++', 'DHT11 Sensor', 'LDR Sensor', 'L293D Driver', 'IoT Web Server'],
    systemPipeline: [
      'ENVIRONMENTAL SENSORS (DHT11 & LDR)',
      'ESP32 MICROCONTROLLER INGESTION',
      'LOCAL THRESHOLD DECISION ENGINE',
      'FIRE THRESHOLD LOGIC (BUZZER ON)',
      'MOTOR THRESHOLD LOGIC (L293D MOTOR ON)',
      'MANUAL EMERGENCY OVERRIDE TRIGGER',
      'ACTUATOR LAYER (LED / BUZZER / L293D MOTOR)',
      'HTTP REST / WEB SERVER DASHBOARD',
    ],
    keyTechnologies: [
      'ESP32 NodeMCU Development Board',
      'DHT11 Temperature & Humidity Sensor',
      'LDR Photoresistor (Light Dependent Resistor)',
      'L293D Dual H-Bridge Motor Driver IC',
      'DC Electric Motor (Ventilation / Actuation)',
      'Piezoelectric Audio Buzzer',
      'Status Indicator LEDs',
      '9V Isolated Actuator Power Supply',
      'ESP32 AsyncWebServer & HTTP REST API',
    ],
    metricsDisclaimer:
      'Hardware deployment relies on precise analog/digital calibration. The L293D driver isolates motor inductive kickback and current load from the ESP32 logic rail.',
    visualization: {
      id: 'smart-classroom',
      simulationStates: [
        {
          id: 1,
          name: 'Sensor Layer Ingestion',
          badge: 'ANALOG / DIGITAL',
          description: 'DHT11 measures temperature & relative humidity; LDR photoresistor reads ambient lux.',
          details:
            'DHT11 delivers single-wire digital pulse-width packets while LDR voltage divider feeds into the ESP32 12-bit SAR ADC.',
        },
        {
          id: 2,
          name: 'ESP32 Core Microcontroller',
          badge: 'MCU LOGIC',
          description: 'Tensilica dual-core MCU processes sensor inputs, validates parity bits, and maintains system state machine.',
          details: 'Executes cyclic sampling every 500ms with debounced filtering to prevent spurious transient readings.',
        },
        {
          id: 3,
          name: 'Configurable Threshold Engine',
          badge: 'THRESHOLD RULES',
          description: 'Evaluates independent safety parameters for fire alarms, light thresholds, and motor threshold actuation.',
          details: 'Applies configurable setpoints: Fire Threshold = 30°C, Motor Threshold = 35°C, Dark Setpoint = 400 ADC units.',
        },
        {
          id: 4,
          name: 'Fire Threshold Event (30°C - 34°C)',
          badge: 'ALARM ACTIVE',
          description: 'Temperature reaches 32°C: Fire Alarm is tripped -> Buzzer = ON, Motor = OFF.',
          details:
            'Demonstrates independent threshold separation where fire alarm warns occupants without engaging the motor before reaching Motor Threshold.',
        },
        {
          id: 5,
          name: 'Motor Threshold Event (>= 35°C)',
          badge: 'MOTOR ACTIVE',
          description: 'Temperature reaches 35°C: Motor Threshold tripped -> Buzzer = ON, L293D Driver -> DC Motor = ON.',
          details: 'ESP32 drives L293D IN1/IN2 pins high, engaging the DC motor powered by the dedicated 9V power supply.',
        },
        {
          id: 6,
          name: 'Dashboard Emergency Override',
          badge: 'MANUAL OVERRIDE',
          description:
            'Dashboard-controlled emergency override triggered: Buzzer engages immediately regardless of temperature thresholds.',
          details: 'Dashboard-controlled override flips system alarm state immediately for manual evacuation alert.',
        },
        {
          id: 7,
          name: 'Actuator Isolation & Driver Layer',
          badge: 'ACTUATION',
          description: 'ESP32 GPIO triggers LEDs, Buzzer, and L293D H-Bridge driver with optical / electrical safety.',
          details: 'Protects the ESP32 MCU from high DC motor back-EMF and current draw using separate logic and motor power rails.',
        },
        {
          id: 8,
          name: 'Wireless HTTP Web Dashboard',
          badge: 'WEB SERVER',
          description: 'ESP32 serves live JSON telemetry and accepts threshold configuration via HTTP GET / REST requests.',
          details: 'Enables real-time remote monitoring of temperature, humidity, light, fire status, buzzer state, and motor state.',
        },
      ],
    },
  },
];

export const PROJECT_REGISTRY: ProjectEntry[] = RAW_PROJECTS.map((entry) => ({
  ...entry,
  simulationStates: entry.visualization?.simulationStates ?? [],
})).sort((a, b) => a.displayOrder - b.displayOrder);

export function validateProjectRegistry(entries: ProjectEntry[]): void {
  if (!import.meta.env.DEV) return;
  const seenIds = new Set<string>();
  const seenSlugs = new Set<string>();

  for (const entry of entries) {
    if (seenIds.has(entry.id)) {
      console.warn(`[ProjectRegistry] Duplicate project id detected: "${entry.id}"`);
    }
    if (seenSlugs.has(entry.slug)) {
      console.warn(`[ProjectRegistry] Duplicate project slug detected: "${entry.slug}"`);
    }
    seenIds.add(entry.id);
    seenSlugs.add(entry.slug);
  }
}

validateProjectRegistry(PROJECT_REGISTRY);

export function getAllProjects(): ProjectEntry[] {
  return PROJECT_REGISTRY;
}

export function getFeaturedProjects(): ProjectEntry[] {
  const featured = PROJECT_REGISTRY.filter((project) => project.featured);
  return featured.length > 0 ? featured : PROJECT_REGISTRY;
}

export function getProjectBySlug(slug: string): ProjectEntry | undefined {
  const normalized = slug.replace(/\/+$/, '').toLowerCase();
  return PROJECT_REGISTRY.find((project) => project.slug.toLowerCase() === normalized);
}

export function getPrevProject(slug: string): ProjectEntry | undefined {
  if (PROJECT_REGISTRY.length <= 1) return undefined;
  const normalized = slug.replace(/\/+$/, '').toLowerCase();
  const idx = PROJECT_REGISTRY.findIndex((project) => project.slug.toLowerCase() === normalized);
  if (idx === -1) return undefined;
  return PROJECT_REGISTRY[(idx - 1 + PROJECT_REGISTRY.length) % PROJECT_REGISTRY.length];
}

export function getNextProject(slug: string): ProjectEntry | undefined {
  if (PROJECT_REGISTRY.length <= 1) return undefined;
  const normalized = slug.replace(/\/+$/, '').toLowerCase();
  const idx = PROJECT_REGISTRY.findIndex((project) => project.slug.toLowerCase() === normalized);
  if (idx === -1) return undefined;
  return PROJECT_REGISTRY[(idx + 1) % PROJECT_REGISTRY.length];
}

export const SYSTEM_NODES: SystemNode[] = [
  {
    id: 'mayur',
    label: 'MAYUR',
    category: 'core',
    x: 500,
    y: 300,
    connections: ['ai_ml', 'software_eng', 'web_cloud', 'systems_iot'],
    description:
      'Developer with a systems-oriented mindset, orchestrating AI, embedded electronics, and scalable software architectures.',
    technologies: [
      'Systems Architecture',
      'Hardware-Software Interfacing',
      'Technical Problem Solving',
      'Full-Stack Integration',
    ],
  },
  {
    id: 'software_eng',
    label: 'SOFTWARE ENG',
    category: 'primary',
    x: 300,
    y: 200,
    connections: ['tools_infra', 'ai_ml'],
    description:
      'Rigorous engineering practices, modular architectural design, algorithms, data structures, and deterministic logic.',
    technologies: ['TypeScript', 'Python', 'C / C++', 'Object-Oriented Design', 'Graph Algorithms', 'Concurrency'],
  },
  {
    id: 'ai_ml',
    label: 'AI / ML',
    category: 'primary',
    x: 700,
    y: 200,
    connections: ['computer_vision', 'optitriage_node', 'cityflow_node'],
    description: 'Predictive modeling, time-series forecasting, anomaly isolation, and practical deep learning implementations.',
    technologies: ['LSTM / GRU', 'Random Forest', 'Isolation Forests', 'XGBoost', 'TensorFlow', 'Scikit-Learn'],
  },
  {
    id: 'web_cloud',
    label: 'WEB & CLIENT EDGE',
    category: 'primary',
    x: 250,
    y: 400,
    connections: ['cityflow_node', 'optitriage_node'],
    description:
      'High-performance interactive interfaces, client-side WebAssembly execution, WebGPU compute, and real-time WebSockets.',
    technologies: ['React 19', 'TypeScript', 'Web Workers', 'WebAssembly (Wasm)', 'WebGPU', 'Tailwind CSS', 'FastAPI'],
  },
  {
    id: 'systems_iot',
    label: 'SYSTEMS / IOT',
    category: 'primary',
    x: 750,
    y: 400,
    connections: ['smart_classroom_node', 'esp32_hardware'],
    description: 'Physical computing, microcontroller firmware, sensor calibration, signal conditioning, and actuator control.',
    technologies: ['ESP32', 'Firmware (C++)', 'DHT11 / LDR', 'L293D Drivers', 'HTTP / REST Embedded Server', 'GPIO Interfacing'],
  },
  {
    id: 'computer_vision',
    label: 'COMPUTER VISION',
    category: 'sub',
    x: 870,
    y: 140,
    connections: [],
    description: 'Real-time spatial mesh tracking, face landmark localization, and region-of-interest video analysis.',
    technologies: ['MediaPipe Face Mesh', 'OpenCV', 'Spatial Tracking', 'Bounding Box Refinement'],
  },
  {
    id: 'optitriage_node',
    label: 'rPPG -> OPTITRIAGE',
    category: 'project',
    x: 870,
    y: 250,
    connections: [],
    projectSlug: 'optitriage',
    description: 'Remote photoplethysmography extracting vital signals from subtle RGB pixel variations at the browser edge.',
    technologies: ['CHROM Algorithm', 'FFT Frequency Analysis', 'Butterworth Filtering', 'NEWS2 Stratification'],
  },
  {
    id: 'cityflow_node',
    label: 'CITYFLOW COMMAND',
    category: 'project',
    x: 480,
    y: 110,
    connections: [],
    projectSlug: 'cityflow-command',
    description: 'Intelligent traffic coordination system forecasting congestion and routing emergency green corridors.',
    technologies: ['Time Series Forecasting', 'A* / Dijkstra', 'GIS Mapping', 'Incident Anomaly Detection'],
  },
  {
    id: 'smart_classroom_node',
    label: 'SMART CLASSROOM',
    category: 'project',
    x: 910,
    y: 440,
    connections: [],
    projectSlug: 'smart-classroom',
    description: 'Autonomous environmental monitoring and multi-stage hazard intervention system.',
    technologies: ['Multi-tier Thresholds', 'Autonomous Hazard Control', 'Fail-Safe Overrides', 'Telemetry UI'],
  },
  {
    id: 'esp32_hardware',
    label: 'ESP32 & SENSORS',
    category: 'sub',
    x: 860,
    y: 540,
    connections: [],
    description: 'Direct physical circuit fabrication, power isolation, H-bridge motor driving, and noise attenuation.',
    technologies: ['ESP32 Dual Core', 'L293D H-Bridge', 'ADC Calibration', 'Back-EMF Snubbers'],
  },
  {
    id: 'tools_infra',
    label: 'TOOLS & INFRA',
    category: 'sub',
    x: 140,
    y: 150,
    connections: [],
    description: 'Tooling, version control, build systems, Linux environments, and clean system workflows.',
    technologies: ['Git / GitHub', 'Vite / esbuild', 'Linux Shell', 'Docker / Containerization'],
  },
];
