import { ProjectCaseStudy } from '../types/index';

/**
 * Detailed case-study narratives, interactive architecture nodes, and code excerpts.
 * Kept in a dedicated module so they load lazily with CaseStudyPage rather than
 * inflating the initial homepage bundle. Future projects may still supply `caseStudy`
 * inline in `src/data/projects.ts` — CaseStudyPage supports both transparently.
 */
export const CASE_STUDIES: Record<string, ProjectCaseStudy> = {
  'cityflow-command': {
      overview: {
        summary:
          'CityFlow Command is an AI-driven traffic intelligence architecture designed to predict congestion accumulation, classify junction severity, detect non-recurrent anomalies, and dynamically calculate optimal network dispersion routes while calculating prioritized emergency routing paths.',
        context:
          'Urban traffic networks suffer from structural rigidity. Conventional signal timings are configured using historic time-of-day tables that fail to adapt during sudden flow anomalies, localized incidents, or severe adverse weather.',
        scope:
          'Design and implement an end-to-end analytical pipeline linking spatial network graphs, time-series predictive modeling, anomaly identification via Isolation Forests, dynamic multi-path routing, and an operator command dashboard.',
      },
      problem: {
        headline: 'Static Infrastructure Failing Dynamic Metropolitan Demands',
        challenges: [
          {
            title: 'Cascading Bottleneck Propagation',
            description:
              'A minor slowdown at a critical junction propagates backwards across connecting arterial corridors in non-linear cascades, escalating into widespread gridlock before operators can respond.',
          },
          {
            title: 'Emergency Vehicle Transit Delays',
            description:
              'Emergency responders lose critical minutes navigating congested corridors without dynamic priority-aware routing paths.',
          },
          {
            title: 'Disparate Data Silos',
            description:
              'Traffic loop counters, GIS network geometry, and meteorological context exist in separate systems without unified temporal and spatial synthesis.',
          },
        ],
      },
      architecture: {
        headline: 'Multi-Tier Predictive and Emergency Routing Traffic Pipeline',
        description:
          'The architecture decouples telemetry ingestion, state inference, path optimization, and actuation into discrete deterministic modules.',
        nodes: [
          {
            id: 'cf-ingest',
            step: '01',
            label: 'Data & Graph Ingestion',
            layer: 'INGESTION',
            summary: 'Normalizes junction counts, speed telemetry, and road multigraph topology.',
            responsibility:
              'Constructs the directed metropolitan multigraph (J-01 through J-09) and fuses asynchronous detector readings with meteorological context into unified temporal feature vectors.',
            inputs: ['Junction loop counts & speeds', 'GIS road topology graph', 'Weather friction indicators'],
            outputs: ['Normalized temporal feature vectors', 'Directed multigraph edge state'],
            connectsTo: ['cf-predict', 'cf-anomaly'],
            decision:
              'Kalman filtering and spatial imputation bridge dropped sensor packets before downstream inference.',
          },
          {
            id: 'cf-predict',
            step: '02',
            label: 'LSTM / GRU Inference',
            layer: 'PREDICTION',
            summary: 'Forecasts 15-minute congestion horizons and classifies severity tiers.',
            responsibility:
              'Executes stacked LSTM / GRU time-series forecasting across rolling 15-minute lookahead windows while Random Forest / XGBoost classifies junction severity tiers.',
            inputs: ['Rolling 15-min mean speeds', 'Acceleration differentials', 'Cyclical time & weather features'],
            outputs: ['Predicted corridor saturation', 'Severity tier labels'],
            connectsTo: ['cf-routing'],
            decision:
              'Separating neural congestion forecasting from deterministic graph routing keeps path selection explainable.',
          },
          {
            id: 'cf-anomaly',
            step: '03',
            label: 'Isolation Forest Sentry',
            layer: 'ANOMALY',
            summary: 'Flags non-recurrent congestion spikes and sudden impedance outliers.',
            responsibility:
              'Monitors junction transition rates (contamination = 0.05) to isolate non-recurrent incidents such as lane obstructions at Metropolitan Core J-05.',
            inputs: ['Live junction transition rates', 'Baseline diurnal flow curves'],
            outputs: ['Outlier anomaly flag (J-05)', 'Localized subgraph re-route trigger'],
            connectsTo: ['cf-routing', 'cf-viz'],
            decision:
              'Localized subgraph partitioning constrains re-routing to the bounding radius around detected bottleneck vertices.',
          },
          {
            id: 'cf-routing',
            step: '04',
            label: 'A* / Dijkstra Routing',
            layer: 'OPTIMIZATION',
            summary: 'Recomputes impedance-weighted vehicle distribution paths.',
            responsibility:
              'Computes dynamic edge impedance using a modified BPR volume-capacity curve and weather multiplier, diverting upstream load onto unsaturated arterials (J-07 -> J-08 -> J-09).',
            inputs: ['Predicted volume & road capacity', 'Anomaly bottleneck flags', 'Weather degradation factor'],
            outputs: ['Updated edge impedance weights', 'Diverted A* arterial bypass'],
            connectsTo: ['cf-priority', 'cf-viz'],
            decision:
              'Deterministic A* / Dijkstra traversal guarantees predictable, auditable rerouting compared to black-box control.',
          },
          {
            id: 'cf-priority',
            step: '05',
            label: 'Emergency Priority Engine',
            layer: 'PRIORITY',
            summary: 'Establishes low-impedance corridors for emergency dispatch.',
            responsibility:
              'Re-weights traversal costs along the J-01 -> J-02 -> J-03 corridor for emergency vehicles and coordinates phased dispersion recovery across subsequent cycles.',
            inputs: ['Emergency dispatch trajectory', 'Active network load matrix'],
            outputs: ['Priority corridor lock', 'Phased recovery advisory plan'],
            connectsTo: ['cf-viz'],
            decision:
              'Phased 3-cycle dispersion recovery prevents perpendicular arterial starvation after priority clearance.',
          },
          {
            id: 'cf-viz',
            step: '06',
            label: 'Isometric Command Canvas',
            layer: 'SIMULATION UI',
            summary: 'Deterministic Canvas 2D renderer with inspectable telemetry.',
            responsibility:
              'Renders the deterministic CityFlowModel state as a layered isometric smart-city view (and 2D tactical grid on mobile) with moving vehicles, anomaly sonar, and clickable junction inspection.',
            inputs: ['Deterministic CityFlowFrame state', 'Scroll or manual stage index', 'User junction selection'],
            outputs: ['DPR-capped Canvas 2D frame', 'Live simulated network HUD'],
            connectsTo: [],
            decision:
              'Separating deterministic model math from the IntersectionObserver-gated Canvas loop eliminates React render storms.',
          },
        ],
        pipeline: [
          {
            step: '01',
            label: 'Data Layer',
            description: 'Ingests junction loop counts, speed telemetry, road topology graphs, and contextual weather indicators.',
          },
          {
            step: '02',
            label: 'Inference Layer',
            description:
              'LSTM / GRU recurrent models forecast 15-minute lookahead congestion indices; Random Forest classifies severity tiers.',
          },
          {
            step: '03',
            label: 'Anomaly Engine',
            description: 'Isolation Forest identifies statistical outliers and sudden impedance spikes indicative of incidents.',
          },
          {
            step: '04',
            label: 'Routing & Optimization',
            description:
              'Modified A* and Dijkstra graph search algorithms recompute vehicle distribution paths across unsaturated arterials.',
          },
          {
            step: '05',
            label: 'Emergency-Priority Routing',
            description: 'Dedicated priority calculation establishes optimized routes along verified emergency vehicle trajectories.',
          },
          {
            step: '06',
            label: 'Actuation & Advisory',
            description: 'Outputs routing adjustments and driver route advisory feeds to the central command dashboard.',
          },
        ],
        specifications: [
          { label: 'Prediction Model', value: 'Stacked LSTM / GRU Time-Series' },
          { label: 'Classification', value: 'Random Forest / XGBoost Tiers' },
          { label: 'Anomaly Detection', value: 'Isolation Forest (Contamination = 0.05)' },
          { label: 'Graph Optimization', value: 'Impedance-Weighted A* / Dijkstra' },
          { label: 'Spatial Backend', value: 'GeoPandas & NetworkX Directed Multigraphs' },
          { label: 'API Architecture', value: 'FastAPI / WebSocket State Streaming' },
        ],
      },
      technicalApproach: {
        headline: 'Deterministic Graph Routing Governed by Predictive Impedance',
        points: [
          {
            title: 'Dynamic Graph Edge Weighting',
            detail:
              'Rather than static road distance, edge weights are calculated dynamically as a function of predicted volume, road capacity, weather friction coefficient, and estimated junction clearance delay.',
          },
          {
            title: 'Temporal Feature Engineering',
            detail:
              'Feature vectors incorporate rolling 15-minute mean speeds, acceleration differentials between adjacent sensors, day-of-week cyclical encodings, and precipitation severity.',
          },
          {
            title: 'Emergency-Priority Path Optimization',
            detail:
              'When an emergency dispatch is initiated, the system dynamically re-weights graph traversal costs along the target corridor to calculate optimal low-impedance transit paths.',
          },
        ],
      },
      implementation: {
        headline: 'Modular Engineering Pipeline',
        modules: [
          {
            name: 'Traffic Graph Engine',
            technology: 'Python / NetworkX',
            details: 'Maintains in-memory representation of metropolitan road topologies with dynamic impedance recalculation.',
          },
          {
            name: 'Time-Series Neural Predictor',
            technology: 'PyTorch / LSTM',
            details: 'Trained on temporal junction sequences to forecast imminent congestion transitions before visual queues form.',
          },
          {
            name: 'Anomaly & Outlier Sentry',
            technology: 'Scikit-Learn Isolation Forest',
            details: 'Isolates abnormal deceleration patterns that deviate from normal diurnal rush-hour curves.',
          },
          {
            name: 'Command & Telemetry Console',
            technology: 'React / TypeScript / SVG Canvas',
            details: 'Visualizes real-time network flow, highlighted incident sectors, and preemption corridor lock indicators.',
          },
        ],
        codeSnippet: {
          language: 'python',
          filename: 'routing_engine.py',
          code: `# Dynamic Edge Impedance Calculation
def compute_edge_impedance(length_m, base_speed_kmh, predicted_volume, capacity, weather_factor):
    free_flow_time = (length_m / 1000.0) / base_speed_kmh * 3600.0
    # Modified BPR (Bureau of Public Roads) function
    volume_capacity_ratio = predicted_volume / max(capacity, 1.0)
    delay_multiplier = 1.0 + 0.15 * (volume_capacity_ratio ** 4)
    # Weather degradation coefficient
    impedance = free_flow_time * delay_multiplier * (1.0 + weather_factor)
    return max(impedance, 0.1)`,
        },
      },
      challenges: {
        headline: 'Key Technical Bottlenecks Addressed',
        items: [
          {
            title: 'Graph Recomputation Latency Under High Junction Density',
            impact:
              'Recalculating all-pairs shortest paths across thousands of vertices on every telemetry packet caused unacceptable CPU bottlenecks.',
            solution:
              'Implemented localized subgraph partitioning: global recalculation is constrained only to bounding radii surrounding detected bottleneck vertices.',
          },
          {
            title: 'Sensor Noise and Missing Data Packets',
            impact: 'Asynchronous physical detectors occasionally drop packets or produce transient spikes due to optical occlusion.',
            solution:
              'Integrated Kalman filtering and spatial imputation to smoothly bridge missing readings without triggering false anomaly alarms.',
          },
          {
            title: 'Downstream Queue Starvation During Preemption',
            impact:
              'Forcing green phases for emergency transit risked inducing severe secondary gridlock on perpendicular arterial roads.',
            solution:
              'Engineered a phased dispersion recovery algorithm that gradually redistributes green phase duration over 3 subsequent cycles post-emergency pass.',
          },
        ],
      },
      limitations: [
        'Model performance depends heavily on accurate detector placement and reliable low-latency network telemetry.',
        'Adaptive reinforcement learning signal control is a research direction and is not an implemented production feature in this iteration.',
        'Does not account for unmonitored minor residential side-streets without sensor infrastructure.',
      ],
      futureImprovements: [
        'Exploration of Deep Q-Networks (DQN) / Multi-Agent Reinforcement Learning for decentralized junction coordination.',
        'Integration of V2X (Vehicle-to-Everything) direct telemetry feeds for sub-meter positioning.',
        'Edge-deployed neural inference nodes on localized roadside unit (RSU) microcontrollers.',
      ],
      keyLearnings: [
        'Traffic is fundamentally a network flow problem where localized optimizations can worsen global efficiency if not coordinated globally.',
        'Deterministic graph algorithms (A*/Dijkstra) paired with neural predictive weights yield far more explainable and dependable results than end-to-end black-box control.',
      ],
    },
  'optitriage': {
      overview: {
        summary:
          'OptiTriage is a browser-based, edge-native clinical triage support prototype that extracts physiological signal trends (Heart Rate, HRV, and Respiratory Rate) from standard webcam video using Chrominance rPPG, validates Signal Quality Index (SQI), and computes NEWS2-aligned preliminary triage prioritization.',
        context:
          'In high-volume emergency departments and remote consultation settings, immediate physical contact for vital sign measurement creates triage bottlenecks and cross-contamination risks. Contactless optical sensing provides non-invasive triage support.',
        scope:
          'Build a private, client-side application executing facial mesh tracking, chrominance signal decomposition, Fast Fourier Transform spectral filtering, and triage stratification without sending raw patient video to cloud servers.',
      },
      problem: {
        headline: 'Contact Triage Bottlenecks & Privacy Vulnerabilities',
        challenges: [
          {
            title: 'Triage Waiting Room Delays',
            description:
              'Manual measurement of vitals per incoming patient requires dedicated staff time and physical equipment contact.',
          },
          {
            title: 'Video Privacy Concerns in Remote Healthcare',
            description:
              'Streaming raw video feeds to cloud AI servers raises severe patient confidentiality and HIPAA/GDPR data compliance barriers.',
          },
          {
            title: 'Optical Motion Artifacts in Natural Settings',
            description:
              'Subtle head movements, ambient lighting flicker, and diverse skin tones induce significant noise in raw optical absorption signals.',
          },
        ],
      },
      architecture: {
        headline: 'Client-Side Edge Optical Signal Extraction Pipeline',
        description:
          'The entire computer vision and signal processing pipeline executes inside the client browser via WebAssembly and Web Workers.',
        nodes: [
          {
            id: 'ot-cam',
            step: '01',
            label: 'Edge Webcam Capture',
            layer: 'ACQUISITION',
            summary: 'Captures uncompressed client RGB frames with zero cloud upload.',
            responsibility:
              'Initializes local 30fps/60fps video capture through browser MediaDevices API with locked exposure so raw patient video never leaves the device.',
            inputs: ['Client RGB camera stream', 'Exposure lock parameters'],
            outputs: ['Local uncompressed frame buffers'],
            connectsTo: ['ot-mesh'],
            decision:
              '100% zero-cloud video processing avoids transmitting sensitive facial video over external networks.',
          },
          {
            id: 'ot-mesh',
            step: '02',
            label: '468-Pt Face Mesh & ROI',
            layer: 'VISION',
            summary: 'Tracks 3D facial landmarks and isolates microvascular skin ROIs.',
            responsibility:
              'Uses MediaPipe Face Landmarker (468 3D points) to stabilize micro-head motion and isolate forehead and bilateral malar cheek skin regions while masking eyes and mouth.',
            inputs: ['Local RGB video frames'],
            outputs: ['Stabilized 468-pt mesh coordinates', 'Spatially averaged R(t), G(t), B(t) series'],
            connectsTo: ['ot-chrom'],
            decision:
              'Offloading dense mesh parsing to Web Workers / OffscreenCanvas keeps the main UI thread smooth.',
          },
          {
            id: 'ot-chrom',
            step: '03',
            label: 'CHROM rPPG Processor',
            layer: 'SIGNAL DSP',
            summary: 'Projects normalized RGB channels onto orthogonal chrominance vectors.',
            responsibility:
              'Computes Xs = 3R - 2G and Ys = 1.5R + G - 1.5B, then extracts blood volume pulse BVP = Xs - (σx / σy) * Ys to cancel specular reflection and motion artifacts.',
            inputs: ['Raw R(t), G(t), B(t) ROI time series'],
            outputs: ['Motion-resilient BVP(t) pulse signal'],
            connectsTo: ['ot-fft'],
            decision:
              'Orthogonal chrominance projection suppresses intensity flicker far better than single-channel green extraction.',
          },
          {
            id: 'ot-fft',
            step: '04',
            label: 'Bandpass & FFT Spectral',
            layer: 'FREQUENCY',
            summary: 'Isolates cardiac harmonics (0.7–3.5 Hz) to estimate vital trends.',
            responsibility:
              'Applies 4th-order Butterworth bandpass filtering (42–210 BPM) and 1024-point FFT spectral density analysis to derive Heart Rate, RMSSD HRV, and Respiratory Rate estimates.',
            inputs: ['CHROM BVP(t) waveform'],
            outputs: ['Dominant cardiac peak frequency', 'Estimated HR, HRV & RR trends'],
            connectsTo: ['ot-sqi'],
            decision:
              'Temporal detrending and bandpass gating reject 50Hz/60Hz indoor lighting flicker before peak picking.',
          },
          {
            id: 'ot-sqi',
            step: '05',
            label: 'SQI Gate & NEWS2 Logic',
            layer: 'TRIAGE LOGIC',
            summary: 'Validates signal quality and maps prototype NEWS2 risk tiers.',
            responsibility:
              'Evaluates Signal Quality Index (SNR & spectral prominence) to withhold noisy epochs, then maps validated trends to NEWS2-aligned prototype tiers (Green / Amber / Red).',
            inputs: ['Spectral peak SNR', 'Derived HR, HRV & RR values'],
            outputs: ['SQI confidence status', 'Prototype NEWS2 queue tier'],
            connectsTo: ['ot-hud'],
            decision:
              'Explicit SQI gating ensures low-confidence readings are withheld; clearly scoped as a research prototype, not a diagnostic device.',
          },
          {
            id: 'ot-hud',
            step: '06',
            label: 'Edge Telemetry & Queue UI',
            layer: 'SIMULATION UI',
            summary: 'Streams derived metrics and simulated triage queue state.',
            responsibility:
              'Renders imperative SVG waveforms, optical tracking overlay, and inspectable simulated NEWS2 queue cases driven by OptiTriageModel without per-frame React state updates.',
            inputs: ['OptiTriageFrame deterministic state', 'Selected simulated case profile'],
            outputs: ['Imperative SVG rPPG waveforms', 'Inspectable triage queue HUD'],
            connectsTo: [],
            decision:
              'Direct SVG path ref updates inside an IntersectionObserver-gated RAF loop eliminate main-thread React re-renders.',
          },
        ],
        pipeline: [
          {
            step: '01',
            label: 'Webcam Capture',
            description: 'Accesses patient video stream with manual exposure locking to prevent automatic brightness adjustments.',
          },
          {
            step: '02',
            label: 'Facial Mesh Tracking',
            description: 'MediaPipe Face Landmarker identifies 468 3D landmarks in real-time to stabilize region coordinates.',
          },
          {
            step: '03',
            label: 'ROI Skin Segmentation',
            description: 'Extracts forehead and upper cheek regions with optimal vascular perfusion while rejecting non-skin artifacts.',
          },
          {
            step: '04',
            label: 'CHROM rPPG Processing',
            description: 'Projects normalized RGB color spaces into orthogonal chrominance vectors to eliminate specular reflections.',
          },
          {
            step: '05',
            label: 'Filtering & FFT Spectral Peak',
            description: 'Applies Butterworth bandpass filtering (0.7 - 3.5 Hz) and FFT to extract the dominant cardiac frequency peak.',
          },
          {
            step: '06',
            label: 'Signal Quality Assessment (SQI)',
            description: 'Evaluates SNR and spectral entropy; discards noisy epochs contaminated by patient motion.',
          },
          {
            step: '07',
            label: 'NEWS2 Stratification',
            description: 'Maps extracted vital signs against standardized National Early Warning Score (NEWS2) risk tiers.',
          },
          {
            step: '08',
            label: 'Clinical Staff HUD',
            description: 'Streams derived metrics and triage risk levels via WebSockets directly to attending clinicians.',
          },
        ],
        specifications: [
          { label: 'Landmark Model', value: 'MediaPipe Face Mesh (468 3D Points)' },
          { label: 'rPPG Algorithm', value: 'CHROM (Chrominance-based Orthogonal Projection)' },
          { label: 'Frequency Filter', value: '4th-Order Butterworth Bandpass (42 - 210 BPM)' },
          { label: 'Spectral Transform', value: '1024-point Fast Fourier Transform (FFT)' },
          { label: 'Edge Runtime', value: 'WebAssembly (Wasm) & Web Workers' },
          { label: 'Data Privacy', value: '100% Zero-Cloud Video Processing' },
        ],
      },
      technicalApproach: {
        headline: 'Chrominance-Based Signal Separation and Spectral Peak Isolation',
        points: [
          {
            title: 'The CHROM Vector Decomposition',
            detail:
              'CHROM calculates two orthogonal chrominance signals Xs = 3R - 2G and Ys = 1.5R + G - 1.5B, then derives the blood volume pulse (BVP) as S = Xs - (sigma_x / sigma_y) * Ys, effectively neutralizing intensity variations caused by patient head motion.',
          },
          {
            title: 'Multi-Region Facial Averaging',
            detail:
              'Spatial averaging across distinct forehead and bilateral malar cheek polygons maximizes signal-to-noise ratio while dynamically masking eye blinking and mouth articulation.',
          },
          {
            title: 'Strict Signal Quality Index (SQI) Gating',
            detail:
              'Calculates the ratio of energy in the fundamental cardiac harmonic versus total spectral power; readings are withheld whenever SQI drops below threshold, preventing inaccurate vital reporting.',
          },
        ],
      },
      implementation: {
        headline: 'Modular Edge Computer Vision Stack',
        modules: [
          {
            name: 'Landmark & ROI Tracker',
            technology: 'MediaPipe / Canvas API',
            details: 'Performs frame-by-frame 3D face orientation estimation and extracts high-perfusion microvascular skin masks.',
          },
          {
            name: 'CHROM Signal Processor Worker',
            technology: 'TypeScript / WebAssembly',
            details: 'Processes rolling buffer of spatial color averages off the main UI thread to guarantee 60fps rendering performance.',
          },
          {
            name: 'Spectral FFT & Vital Deriver',
            technology: 'Custom DSP Math Library',
            details: 'Executes windowed Welch power spectral density estimation to determine Heart Rate, RMSSD HRV, and respiration harmonics.',
          },
          {
            name: 'Clinical Triage Console',
            technology: 'React 19 / Tailwind / WebSockets',
            details: 'Renders actionable patient queues with clear confidence scores and vital sign trendlines.',
          },
        ],
        codeSnippet: {
          language: 'typescript',
          filename: 'chrom_rppg.ts',
          code: `// Chrominance-based rPPG pulse extraction
export function extractChromPulse(r: number[], g: number[], b: number[]): number[] {
  const n = r.length;
  const xs: number[] = new Array(n);
  const ys: number[] = new Array(n);
  for (let i = 0; i < n; i++) {
    xs[i] = 3 * r[i] - 2 * g[i];
    ys[i] = 1.5 * r[i] + g[i] - 1.5 * b[i];
  }
  const stdX = standardDeviation(xs);
  const stdY = standardDeviation(ys);
  const alpha = stdY === 0 ? 0 : stdX / stdY;
  const bvp: number[] = new Array(n);
  for (let i = 0; i < n; i++) {
    bvp[i] = xs[i] - alpha * ys[i];
  }
  return bvp;
}`,
        },
      },
      challenges: {
        headline: 'Physics & Signal Processing Hurdles',
        items: [
          {
            title: 'Illumination Fluctuations and Power Line Flicker',
            impact:
              'Fluorescent 50Hz/60Hz indoor lighting introduces dominant spectral peaks that overwhelm the minuscule blood absorption modulation.',
            solution:
              'Implemented temporal notch filtering and adaptive baseline detrending using smooth priors before computing the cardiac band FFT.',
          },
          {
            title: 'Main Thread UI Blocking During Dense Mesh Inference',
            impact:
              'Executing 468-point mesh extraction on every frame caused significant UI stutter and frame drops on standard laptops.',
            solution:
              'Offloaded heavy image tensor parsing into dedicated Web Workers with OffscreenCanvas buffers, maintaining smooth 60fps UI responsiveness.',
          },
          {
            title: 'Skin Tone Variations and Melanin Absorption',
            impact: 'Higher melanin concentration increases baseline light attenuation across green wavelengths.',
            solution:
              'Incorporated dynamic channel weighting that shifts reliance toward red-near-infrared optical balances when green SNR is degraded.',
          },
        ],
      },
      limitations: [
        'OptiTriage is a research prototype designed for preliminary triage decision support and is NOT a certified medical diagnostic device.',
        'Rapid head rotation or abrupt shifts in ambient illumination can disrupt signal quality and trigger brief measurement pauses.',
        'Requires adequate lighting and unobstructed view of the patient forehead and cheek regions.',
      ],
      futureImprovements: [
        'Multi-camera stereoscopic fusion to improve signal extraction under dynamic patient movement.',
        'Integration of non-contact infrared thermal imaging for simultaneous temperature measurement.',
        'Multi-center clinical validation trials comparing contactless rPPG against standard hospital electrocardiograms (ECG).',
      ],
      keyLearnings: [
        'Edge processing in the browser is now sufficiently performant to execute complex computer vision and DSP pipelines without compromising user privacy.',
        'In medical support software, explicit signal quality metrics (knowing when NOT to report a reading) are just as critical as raw calculation accuracy.',
      ],
    },
  'smart-classroom': {
      overview: {
        summary:
          'The ESP32 Smart Classroom Safety System is an embedded hardware deployment combining environmental sensing (DHT11 temperature/humidity and LDR ambient light), deterministic multi-stage threshold decision logic, wireless web dashboard control, manual emergency overrides, and isolated motor-driven actuator responses via L293D drivers.',
        context:
          'Classrooms and educational facilities require automated environmental comfort regulation alongside autonomous fire and hazard intervention systems that can execute life-safety actions even if network connectivity is compromised.',
        scope:
          'Design the physical circuit architecture, engineer deterministic C++ firmware for the ESP32 microcontroller, implement isolated motor driver protection, and host an embedded HTTP server for remote dashboard monitoring.',
      },
      problem: {
        headline: 'Classroom Safety Vulnerabilities & Manual Environmental Management',
        challenges: [
          {
            title: 'Delayed Fire Hazard Intervention',
            description:
              'Traditional passive smoke or heat alarms often sound locally without autonomously activating emergency ventilation exhaust or communicating live status to administrators.',
          },
          {
            title: 'Electrical Noise & Inductive Motor Spikes in IoT',
            description:
              'Driving high-current actuators directly from microcontrollers causes brownouts, resets, and destroyed GPIO pins due to inductive back-EMF.',
          },
          {
            title: 'Lack of Local Determinism',
            description:
              'Cloud-dependent smart building systems fail to execute critical safety alarms if Wi-Fi or internet connection drops.',
          },
        ],
      },
      architecture: {
        headline: 'Decoupled Hardware Circuit & Threshold Logic Architecture',
        description:
          'The physical architecture strictly isolates the sensitive 3.3V ESP32 microcontroller logic rail from the 9V high-current motor actuation rail via an L293D dual H-bridge motor driver.',
        nodes: [
          {
            id: 'sc-sensors',
            step: '01',
            label: 'DHT11 & LDR Sensors',
            layer: 'SENSING',
            summary: 'Captures ambient temperature, humidity, and classroom luminosity.',
            responsibility:
              'DHT11 sends single-wire digital temperature/humidity packets over GPIO 4 while the LDR photoresistor divider feeds ambient light voltage into ESP32 12-bit SAR ADC GPIO 34.',
            inputs: ['Classroom temperature & humidity', 'Ambient lux level'],
            outputs: ['Digital 1-wire pulse packets', '12-bit ADC light readings'],
            connectsTo: ['sc-mcu'],
            decision:
              '500ms cyclic sampling with debounce filtering prevents spurious transient spikes from tripping alarms.',
          },
          {
            id: 'sc-mcu',
            step: '02',
            label: 'ESP32 Dual-Core MCU',
            layer: 'FIRMWARE',
            summary: 'Evaluates multi-tier threshold rules and manual overrides locally.',
            responsibility:
              'Core 0 executes deterministic threshold checks (Fire >= 30°C, Motor >= 35°C) with 0.8°C hysteresis and immediate emergency override priority; Core 1 handles Wi-Fi independently.',
            inputs: ['DHT11 & LDR sensor readings', 'Configurable setpoints & override command'],
            outputs: ['GPIO 18 buzzer trigger', 'L293D IN1/IN2 logic signals', 'JSON state snapshot'],
            connectsTo: ['sc-buzzer', 'sc-driver', 'sc-web'],
            decision:
              'Pinning sensor logic to Core 0 prevents DHT11 bit-banged timing from dropping Wi-Fi TCP packets on Core 1.',
          },
          {
            id: 'sc-buzzer',
            step: '03',
            label: 'Piezo Alarm Stage',
            layer: 'ALERT',
            summary: 'Local audible and visual warning triggered at >= 30°C or override.',
            responsibility:
              'Engages immediately via GPIO 18 when Fire Threshold (30°C) is crossed or when an operator triggers the dashboard Emergency Override, operating even if Wi-Fi drops.',
            inputs: ['ESP32 GPIO 18 digital logic signal'],
            outputs: ['Audible piezo alert', 'Status LED alarm indicator'],
            connectsTo: [],
            decision:
              'Decoupling the 30°C alarm threshold from the 35°C motor threshold warns occupants before engaging mechanical exhaust.',
          },
          {
            id: 'sc-driver',
            step: '04',
            label: 'L293D H-Bridge Isolation',
            layer: 'ISOLATION',
            summary: 'Electrically isolates 3.3V logic from the 9V inductive motor rail.',
            responsibility:
              'Switches high-current 9V actuator power using 3.3V ESP32 logic inputs, paired with 100uF decoupling capacitors and 1N4007 flyback diodes to clamp inductive kickback.',
            inputs: ['ESP32 3.3V IN1/IN2 logic', 'External 9V isolated DC rail'],
            outputs: ['Protected H-bridge motor drive current'],
            connectsTo: ['sc-motor'],
            decision:
              'Strict power-rail isolation eliminates ESP32 brownouts and resets caused by DC motor back-EMF spikes.',
          },
          {
            id: 'sc-motor',
            step: '05',
            label: 'DC Ventilation Motor',
            layer: 'ACTUATION',
            summary: 'Engages exhaust ventilation when temperature reaches >= 35°C.',
            responsibility:
              'Drives active classroom exhaust ventilation from the isolated 9V supply whenever ESP32 asserts Motor Threshold logic through the L293D output stage.',
            inputs: ['L293D OUT1 / OUT2 9V drive'],
            outputs: ['Active mechanical ventilation'],
            connectsTo: [],
            decision:
              'Software 0.8°C hysteresis prevents rapid on/off oscillation when ambient temperature hovers near the setpoint.',
          },
          {
            id: 'sc-web',
            step: '06',
            label: 'Async HTTP & Schematic UI',
            layer: 'TELEMETRY UI',
            summary: 'Serves live JSON telemetry and renders the interactive circuit.',
            responsibility:
              'ESPAsyncWebServer exposes REST/JSON telemetry and override endpoints over local Wi-Fi, mirrored in the portfolio by SmartClassroomModel and the inspectable SVG schematic.',
            inputs: ['MCU JSON state payload', 'Dashboard override / setpoint requests'],
            outputs: ['HTTP 200 JSON telemetry stream', 'Interactive hardware schematic HUD'],
            connectsTo: ['sc-mcu'],
            decision:
              'Local-first execution ensures safety automation never depends on external cloud reachability.',
          },
        ],
        pipeline: [
          {
            step: '01',
            label: 'Sensor Ingestion',
            description: 'DHT11 delivers single-wire digital temperature & humidity; LDR photoresistor delivers ambient light analog voltage.',
          },
          {
            step: '02',
            label: 'ESP32 Ingestion & Sampling',
            description: 'Tensilica dual-core MCU samples sensors every 500ms with rolling debounce smoothing.',
          },
          {
            step: '03',
            label: 'Threshold Logic Evaluation',
            description: 'Compares live environmental readings against independent configurable setpoints (Fire Threshold vs Motor Threshold).',
          },
          {
            step: '04',
            label: 'State Decision Matrix',
            description: 'At 32°C (Fire Threshold = 30°C): Buzzer = ON, Motor = OFF. At 35°C (Motor Threshold = 35°C): Buzzer = ON, Motor = ON.',
          },
          {
            step: '05',
            label: 'Emergency Override Subsystem',
            description:
              'Dashboard-controlled emergency override command instantly engages the piezoelectric buzzer for manual alert irrespective of sensor values.',
          },
          {
            step: '06',
            label: 'L293D Motor Actuation',
            description: 'ESP32 logic GPIOs drive L293D input pins; L293D powers DC motor from external 9V battery.',
          },
          {
            step: '07',
            label: 'Embedded Web Dashboard',
            description: 'ESP32 hosts an asynchronous HTTP web server serving live JSON telemetry and accepting threshold setpoints.',
          },
        ],
        specifications: [
          { label: 'Microcontroller', value: 'ESP32 NodeMCU-32S (Tensilica Xtensa Dual-Core 240MHz)' },
          { label: 'Sensors', value: 'DHT11 (Temp/Humidity) & LDR Photoresistor (Analog Lux)' },
          { label: 'Motor Driver', value: 'L293D Dual H-Bridge Integrated Circuit' },
          { label: 'Actuators', value: 'DC High-Torque Motor, Piezo Buzzer, Status LEDs' },
          { label: 'Power Rails', value: '3.3V Logic (ESP32) / 9V Isolated (L293D Motor Rail)' },
          { label: 'Wireless Stack', value: '802.11 b/g/n Wi-Fi / ESPAsyncWebServer REST' },
        ],
      },
      technicalApproach: {
        headline: 'Hardware Isolation & Deterministic State Machine',
        points: [
          {
            title: 'Strict Inductive Load Isolation via L293D',
            detail:
              'The DC motor is controlled through an L293D dual H-bridge motor driver IC. The ESP32 logic pins switch the L293D logic gates, while the motor itself is powered exclusively from an independent 9V supply with flyback diode protection to prevent back-EMF spikes from crashing the MCU.',
          },
          {
            title: 'Independent Multi-Tier Threshold Differentiation',
            detail:
              'The system distinguishes between warning alarms and active mechanical actuation. For instance, with Fire Threshold set to 30°C and Motor Threshold set to 35°C: a reading of 32°C trips the Buzzer Alarm while keeping the Motor OFF, engaging motor-driven ventilation only when the 35°C threshold is reached or exceeded.',
          },
          {
            title: 'Dashboard-Controlled Emergency Override',
            detail:
              'Emergency override triggers dispatched via the web dashboard immediately execute a state change to activate the buzzer alarm without delay.',
          },
        ],
      },
      implementation: {
        headline: 'Firmware Architecture & Physical Interfacing',
        modules: [
          {
            name: 'Sensor Acquisition Core',
            technology: 'C++ / DHT11 Lib / ADC Driver',
            details: 'Reads digital timing packets from DHT11 and digitizes LDR analog voltage divider with ADC attenuation calibration.',
          },
          {
            name: 'Threshold State Machine',
            technology: 'C++ Embedded Logic',
            details: 'Evaluates environmental variables against runtime configurable threshold registers with hysteresis guards.',
          },
          {
            name: 'L293D Motor & Actuator Driver',
            technology: 'GPIO Digital Output Layer',
            details: 'Controls L293D enable and direction pins to operate high-current DC ventilation fans safely.',
          },
          {
            name: 'Embedded Async HTTP Server',
            technology: 'ESPAsyncWebServer / JSON',
            details: 'Delivers REST endpoints for wireless dashboard synchronization over local Wi-Fi.',
          },
        ],
        codeSnippet: {
          language: 'cpp',
          filename: 'smart_classroom_main.ino',
          code: `// Threshold Decision Logic on ESP32
void evaluateSafetyLogic() {
  float temp = dht.readTemperature();
  int lightVal = analogRead(LDR_PIN);
  // Emergency Override Check (Highest Priority)
  if (emergencyOverrideActive) {
    digitalWrite(BUZZER_PIN, HIGH);
    digitalWrite(ALARM_LED_PIN, HIGH);
    return;
  }
  // Fire Threshold Logic (e.g. 30°C)
  if (temp >= fireThresholdTemp) {
    digitalWrite(BUZZER_PIN, HIGH);
    digitalWrite(ALARM_LED_PIN, HIGH);
    fireAlertState = true;
  } else {
    digitalWrite(BUZZER_PIN, LOW);
    digitalWrite(ALARM_LED_PIN, LOW);
    fireAlertState = false;
  }
  // Motor Exhaust Logic (e.g. 35°C) - Driven via L293D
  if (temp >= motorThresholdTemp) {
    digitalWrite(L293D_IN1_PIN, HIGH);
    digitalWrite(L293D_IN2_PIN, LOW);
    motorRunningState = true;
  } else {
    digitalWrite(L293D_IN1_PIN, LOW);
    digitalWrite(L293D_IN2_PIN, LOW);
    motorRunningState = false;
  }
}`,
        },
      },
      challenges: {
        headline: 'Embedded & Hardware Obstacles Overcome',
        items: [
          {
            title: 'Inductive Kickback Voltage Spikes Resetting ESP32',
            impact:
              'Initial DC motor start and stop cycles induced transient voltage spikes across the shared breadboard rail, causing the ESP32 to brown out and reset.',
            solution:
              'Physically separated logic and motor power rails using an L293D driver IC, added 100uF electrolytic decoupling capacitors, and clamped inductive spikes with 1N4007 flyback diodes.',
          },
          {
            title: 'DHT11 Timing Jitter Blocking Wi-Fi Callbacks',
            impact:
              'The bit-banged single-wire protocol of the DHT11 sensor disabled interrupts for milliseconds, occasionally dropping incoming Wi-Fi TCP packets.',
            solution:
              'Assigned sensor acquisition and threshold processing to ESP32 Core 0 while reserving Core 1 exclusively for the asynchronous Wi-Fi network stack.',
          },
          {
            title: 'Threshold Oscillation Around Boundary Setpoints',
            impact:
              'When ambient temperature hovered directly at 30.0°C, rapid fluctuation caused the buzzer to rapidly toggle on and off.',
            solution:
              'Integrated a 0.8°C software hysteresis band so that deactivation requires the temperature to fall safely below 29.2°C.',
          },
        ],
      },
      limitations: [
        'The DHT11 sensor has a ±2°C temperature accuracy tolerance and a 1Hz maximum sampling frequency.',
        'Wi-Fi connectivity is local-area network based; remote cloud access requires gateway port forwarding or MQTT broker bridging.',
        'Relies on external battery supply for prolonged motor operation under power grid outages.',
      ],
      futureImprovements: [
        'Upgrading sensing suite to industrial-grade BME680 (Gas, VOC, Pressure, Temperature, Humidity) and optical smoke ionization chambers.',
        'ESP-NOW mesh networking for multi-classroom synchronized building-wide evacuation orchestration.',
        'Solar energy harvesting with LiFePO4 battery management circuitry for self-sustaining autonomous operation.',
      ],
      keyLearnings: [
        'In embedded IoT engineering, physical circuit safety and electrical isolation are just as crucial as clean firmware code.',
        'Local determinism (ensuring safety logic runs reliably without depending on a cloud connection) is non-negotiable in physical life-safety systems.',
      ],
    },
};

export function getCaseStudyBySlug(slug: string): ProjectCaseStudy | undefined {
  const normalized = slug.replace(/\/+$/, '').toLowerCase();
  return CASE_STUDIES[normalized];
}
