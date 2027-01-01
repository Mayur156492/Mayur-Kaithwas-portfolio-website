export type CostShockLevel = 0 | 15 | 25;
export type LightingMode = 'studio' | 'low-sun';

export interface ParcelSpec {
  id: string;
  code: string;
  name: string;
  x: number;
  y: number;
  w: number;
  d: number;
  h: number;
  stories: number;
  kind: 'existing' | 'addition';
  deferAt?: 15 | 25;
  note: string;
}

export const PARCELS: ParcelSpec[] = [
  {
    id: 'a1',
    code: 'A1',
    name: 'North-West Block',
    x: 13, y: 13, w: 36, d: 24, h: 24,
    stories: 6,
    kind: 'existing',
    note: 'Retained perimeter housing block. Remains untouched across all phasing scenarios.',
  },
  {
    id: 'a2',
    code: 'A2',
    name: 'Civic Spine Tower',
    x: 64, y: 14, w: 26, d: 23, h: 34,
    stories: 9,
    kind: 'existing',
    note: 'Tallest existing landmark anchoring the central avenue and shadow corridor.',
  },
  {
    id: 'a3',
    code: 'A3',
    name: 'North-East Block',
    x: 114, y: 13, w: 33, d: 25, h: 17,
    stories: 4,
    kind: 'existing',
    note: 'Low-rise existing block bordering the eastern residential edge.',
  },
  {
    id: 'b1',
    code: 'B1',
    name: 'Mid-West Courtyard',
    x: 14, y: 65, w: 32, d: 26, h: 16,
    stories: 4,
    kind: 'existing',
    note: 'Existing mid-block structure preserved to minimize displacement during Phase 1.',
  },
  {
    id: 'b2',
    code: 'B2',
    name: 'Middle Street Addition',
    x: 64, y: 64, w: 29, d: 25, h: 29,
    stories: 8,
    kind: 'addition',
    deferAt: 25,
    note: 'Primary Phase-1 infill tower. Survives a +15% escalation, but defers to Phase 2 under a +25% cost shock.',
  },
  {
    id: 'b3',
    code: 'B3',
    name: 'East Avenue Block',
    x: 116, y: 65, w: 26, d: 28, h: 20,
    stories: 5,
    kind: 'existing',
    note: 'Existing mixed-use frontage flanking the recessed neighborhood park.',
  },
  {
    id: 'c1',
    code: 'C1',
    name: 'South-West Block',
    x: 14, y: 116, w: 33, d: 24, h: 22,
    stories: 6,
    kind: 'existing',
    note: 'Existing southern block stabilizing street-wall continuity.',
  },
  {
    id: 'c2',
    code: 'C2',
    name: 'South Corridor Addition',
    x: 65, y: 115, w: 29, d: 25, h: 21,
    stories: 6,
    kind: 'addition',
    deferAt: 15,
    note: 'Secondary Phase-1 infill addition. First parcel deferred when construction costs climb by +15% or more.',
  },
];

export function isParcelDeferred(parcel: ParcelSpec, costShock: CostShockLevel): boolean {
  return parcel.kind === 'addition' && typeof parcel.deferAt === 'number' && costShock >= parcel.deferAt;
}
