export type OpticalFeedMode = 'clean' | 'low-light' | 'motion';
export type OpticalRoiId = 'forehead' | 'left-cheek' | 'right-cheek' | 'ocular';

export interface OpticalRoiSpec {
  id: OpticalRoiId;
  code: string;
  label: string;
  status: 'included' | 'masked';
  weight: string;
  position: [number, number, number];
  detail: string;
}

export const OPTICAL_ROIS: OpticalRoiSpec[] = [
  {
    id: 'forehead',
    code: 'ROI-01',
    label: 'Forehead Patch',
    status: 'included',
    weight: '42% SNR weight',
    position: [0, 0.56, 0.72],
    detail: 'Dense superficial capillary bed with minimal facial expression deformation—primary cardiac BVP anchor.',
  },
  {
    id: 'left-cheek',
    code: 'ROI-02',
    label: 'Left Malar Cheek',
    status: 'included',
    weight: '29% SNR weight',
    position: [-0.42, -0.06, 0.66],
    detail: 'Strong optical absorption across green/red channels; spatially averaged with right cheek to reject directional lighting drift.',
  },
  {
    id: 'right-cheek',
    code: 'ROI-03',
    label: 'Right Malar Cheek',
    status: 'included',
    weight: '29% SNR weight',
    position: [0.42, -0.06, 0.66],
    detail: 'Paired symmetric malar ROI stabilizing CHROM chrominance projection under subtle yaw and illumination shifts.',
  },
  {
    id: 'ocular',
    code: 'MASK-01',
    label: 'Ocular & Mouth Mask',
    status: 'masked',
    weight: '0% (Excluded)',
    position: [0, 0.14, 0.74],
    detail: 'Explicitly excluded via 468-pt MediaPipe contours so blinks, saccades, and speech never corrupt the pulse waveform.',
  },
];

export const FEED_MODES: Array<{
  id: OpticalFeedMode;
  label: string;
  bpm: string;
  sqi: string;
  gate: string;
  triage: string;
  note: string;
}> = [
  {
    id: 'clean',
    label: 'Clean optical',
    bpm: '72 BPM',
    sqi: '0.94',
    gate: 'LOCKED',
    triage: 'Usable',
    note: 'Dominant cardiac harmonic locked at 1.20 Hz across forehead & cheek ROIs (SQI 0.94). Derived vitals pass into NEWS2 stratification.',
  },
  {
    id: 'low-light',
    label: 'Low illumination',
    bpm: '74 BPM',
    sqi: '0.61',
    gate: 'DEGRADED',
    triage: 'Caution',
    note: 'Reduced ambient photon flux raises sensor shot noise (SQI 0.61). Confidence indicator warns the clinician while holding narrow-band lock.',
  },
  {
    id: 'motion',
    label: 'Motion artifact',
    bpm: '— BPM',
    sqi: '0.28',
    gate: 'WITHHELD',
    triage: 'Withheld',
    note: 'Rapid head motion collapses SNR below threshold (SQI 0.28). The gate withholds the reading rather than reporting fabricated vitals.',
  },
];
