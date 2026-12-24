import { cityFlowJunctions, getCityFlowFrame } from '../../../models/CityFlowModel';

export type CityFlowDemoState = 'ready' | 'blocked' | 'rerouted';

export const CITY_FLOW_DEMO_FRAMES = {
  ready: getCityFlowFrame(0.45, 0, true),
  blocked: getCityFlowFrame(0.6, 0, true),
  rerouted: getCityFlowFrame(0.82, 0, true),
};

const junction = (id: string) => cityFlowJunctions.find((candidate) => candidate.id === id)!;

export const CITY_FLOW_INCIDENT = junction('J-05');
export const CITY_FLOW_MAIN_ROUTE = ['J-04', 'J-05', 'J-06'].map(junction);
export const CITY_FLOW_BYPASS = ['J-04', 'J-07', 'J-08', 'J-09', 'J-06'].map(junction);
