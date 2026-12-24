import { PROJECT_REGISTRY } from '../../../data/projects';
import type { AtlasNodeId, AtlasNodeMeta, AtlasProjectNodeId } from './atlasTypes';

const findByVizId = (vizId: AtlasProjectNodeId) =>
  PROJECT_REGISTRY.find((project) => project.visualization?.id === vizId);

const cityflow = findByVizId('cityflow');
const optitriage = findByVizId('optitriage');
const smartClassroom = findByVizId('smart-classroom');

export const ATLAS_NODES: Record<AtlasNodeId, AtlasNodeMeta> = {
  overview: {
    id: 'overview',
    code: '00',
    label: 'Engineering Atlas Overview',
    shortLabel: 'Overview',
    category: 'Spatial Index // 03 Flagship Systems',
    summary:
      'Explore three interconnected engineering systems — urban traffic intelligence, contactless clinical triage, and embedded classroom IoT.',
    accentHex: '#6C8CFF',
  },
  cityflow: {
    id: 'cityflow',
    code: '01',
    label: cityflow?.title ?? 'CITYFLOW COMMAND',
    shortLabel: 'CityFlow',
    category: cityflow?.category ?? 'AI / Intelligent Transportation Systems',
    summary:
      'Procedural smart-city traffic grid with congestion prediction, Isolation Forest anomaly detection, and emergency-priority routing.',
    accentHex: cityflow?.accentColor ?? '#00E5FF',
    slug: cityflow?.slug ?? 'cityflow-command',
  },
  optitriage: {
    id: 'optitriage',
    code: '02',
    label: optitriage?.title ?? 'OPTITRIAGE',
    shortLabel: 'OptiTriage',
    category: optitriage?.category ?? 'Computer Vision / Signal Processing',
    summary:
      'Contactless vital-sign derivation and clinical triage signal pipeline combining facial landmarking, CHROM rPPG, and SQI gating.',
    accentHex: optitriage?.accentColor ?? '#34D399',
    slug: optitriage?.slug ?? 'optitriage',
  },
  'smart-classroom': {
    id: 'smart-classroom',
    code: '03',
    label: smartClassroom?.title ?? 'SMART CLASSROOM',
    shortLabel: 'Smart Classroom',
    category: smartClassroom?.category ?? 'Embedded Systems / IoT Hardware',
    summary:
      'ESP32 environmental sensing lattice with DHT11/LDR acquisition, multi-tier threshold automation, and L293D motor actuation.',
    accentHex: smartClassroom?.accentColor ?? '#F59E0B',
    slug: smartClassroom?.slug ?? 'smart-classroom',
  },
};

export const ATLAS_PROJECT_ORDER: AtlasProjectNodeId[] = [
  'cityflow',
  'optitriage',
  'smart-classroom',
];

export const ATLAS_NODE_ORDER: AtlasNodeId[] = [
  'overview',
  'cityflow',
  'optitriage',
  'smart-classroom',
];
