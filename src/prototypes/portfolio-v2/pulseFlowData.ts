export type WorkloadProfileId = 'steady' | 'burst' | 'storm';

export interface WorkloadProfileSpec {
  id: WorkloadProfileId;
  label: string;
  fifoP95: string;
  adaptiveP95: string;
  fifoCongestion: number; // 0..1 head-of-line stall factor
  expressRate: number;    // 0..1 adaptive bypass activity
  headline: string;
  status: string;
}

export interface PipelineStageSpec {
  id: 'ingress' | 'fifo' | 'adaptive' | 'workers';
  code: string;
  name: string;
  metric: string;
  position: [number, number, number];
  pillOffsetY: number;
  summary: string;
}

export const WORKLOAD_PROFILES: WorkloadProfileSpec[] = [
  {
    id: 'steady',
    label: 'Steady Stream',
    fifoP95: '18 ms',
    adaptiveP95: '14 ms',
    fifoCongestion: 0.14,
    expressRate: 0.42,
    headline: 'STEADY STREAM // FIFO P95 18MS · ADAPTIVE P95 14MS',
    status: 'Under uniform arrival rates below saturation, both FIFO and Adaptive queues drain without backlog—confirming negligible routing overhead when load is light.',
  },
  {
    id: 'burst',
    label: '4× Burst Load',
    fifoP95: '340 ms',
    adaptiveP95: '29 ms',
    fifoCongestion: 0.72,
    expressRate: 0.85,
    headline: '4× BURST LOAD // FIFO P95 340MS · ADAPTIVE P95 29MS',
    status: 'Heavy batch payloads clog the FIFO baseline gate, trapping urgent events behind head-of-line stalls. Adaptive routing lifts priority packets onto the upper express bypass.',
  },
  {
    id: 'storm',
    label: 'Priority Storm',
    fifoP95: '820 ms',
    adaptiveP95: '44 ms',
    fifoCongestion: 0.94,
    expressRate: 1.0,
    headline: 'PRIORITY STORM // FIFO P95 820MS · ADAPTIVE P95 44MS',
    status: 'During concurrent burst + urgent spikes, FIFO tail latency spikes past 800 ms while the Adaptive Priority Gate preserves sub-50 ms dispatch with bounded batch starvation.',
  },
];

export const PIPELINE_STAGES: PipelineStageSpec[] = [
  {
    id: 'ingress',
    code: 'IN-01',
    name: 'Ingress Classifier',
    metric: 'DUAL MIRROR FEED',
    position: [-2.35, 0.24, 0],
    pillOffsetY: 0.88,
    summary: 'Tags incoming event payloads with urgency tier and weight, then mirrors the identical arrival trace into both queues for an apples-to-apples benchmark.',
  },
  {
    id: 'fifo',
    code: 'LN-A',
    name: 'FIFO Baseline Chute',
    metric: 'HEAD-OF-LINE BLOCKED',
    position: [0, 0.24, -1.06],
    pillOffsetY: 0.76,
    summary: 'Strict first-in, first-out discipline. Every urgent brass packet must wait behind slow dark-stone batch frames ahead of it in the smoked-glass chute.',
  },
  {
    id: 'adaptive',
    code: 'LN-B',
    name: 'Adaptive Priority Gate',
    metric: 'EXPRESS BYPASS RAIL',
    position: [0, 0.36, 1.06],
    pillOffsetY: 0.94,
    summary: 'Dynamically elevates high-priority frames onto the upper brushed-brass express rail while aging batch weights so background tasks never starve.',
  },
  {
    id: 'workers',
    code: 'OUT-01',
    name: 'Worker Sink & Telemetry',
    metric: 'P50 / P95 / P99 LOG',
    position: [2.35, 0.24, 0],
    pillOffsetY: 0.88,
    summary: 'Drains completed events from both lanes and captures wait-time histograms, throughput curves, and tail-latency deltas across burst profiles.',
  },
];
