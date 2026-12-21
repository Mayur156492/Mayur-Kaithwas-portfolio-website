import {
  LineBasicMaterial,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Material,
} from 'three';
import { ATLAS_PALETTE } from './atlasTypes';

export interface AtlasMaterialBundle {
  obsidianMass: MeshStandardMaterial;
  obsidianPlinth: MeshStandardMaterial;
  obsidianElevated: MeshStandardMaterial;
  gridLine: LineBasicMaterial;
  gridAxisLine: LineBasicMaterial;
  edgeNeutral: LineBasicMaterial;
  edgeCore: LineBasicMaterial;
  edgeCityFlow: LineBasicMaterial;
  edgeOptiTriage: LineBasicMaterial;
  edgeSmartClassroom: LineBasicMaterial;
  pulseCore: MeshBasicMaterial;
  pulseCityFlow: MeshBasicMaterial;
  pulseOptiTriage: MeshBasicMaterial;
  pulseSmartClassroom: MeshBasicMaterial;
  waveformOptiTriage: LineBasicMaterial;
  dispose: () => void;
}

export function createAtlasMaterials(): AtlasMaterialBundle {
  const obsidianMass = new MeshStandardMaterial({
    color: ATLAS_PALETTE.surfaceMass,
    roughness: 0.88,
    metalness: 0.12,
  });

  const obsidianPlinth = new MeshStandardMaterial({
    color: '#0B0D12',
    roughness: 0.92,
    metalness: 0.08,
  });

  const obsidianElevated = new MeshStandardMaterial({
    color: ATLAS_PALETTE.surfaceElevated,
    roughness: 0.82,
    metalness: 0.16,
  });

  const gridLine = new LineBasicMaterial({
    color: '#1C202B',
    transparent: true,
    opacity: 0.55,
  });

  const gridAxisLine = new LineBasicMaterial({
    color: ATLAS_PALETTE.coreAccent,
    transparent: true,
    opacity: 0.28,
  });

  const edgeNeutral = new LineBasicMaterial({
    color: ATLAS_PALETTE.hairlineNeutral,
    transparent: true,
    opacity: 0.85,
  });

  const edgeCore = new LineBasicMaterial({
    color: ATLAS_PALETTE.coreAccent,
    transparent: true,
    opacity: 0.72,
  });

  const edgeCityFlow = new LineBasicMaterial({
    color: ATLAS_PALETTE.cityflow,
    transparent: true,
    opacity: 0.78,
  });

  const edgeOptiTriage = new LineBasicMaterial({
    color: ATLAS_PALETTE.optitriage,
    transparent: true,
    opacity: 0.78,
  });

  const edgeSmartClassroom = new LineBasicMaterial({
    color: ATLAS_PALETTE.smartClassroom,
    transparent: true,
    opacity: 0.8,
  });

  const pulseCore = new MeshBasicMaterial({
    color: ATLAS_PALETTE.coreAccent,
    transparent: true,
    opacity: 0.9,
  });

  const pulseCityFlow = new MeshBasicMaterial({
    color: ATLAS_PALETTE.cityflow,
    transparent: true,
    opacity: 0.95,
  });

  const pulseOptiTriage = new MeshBasicMaterial({
    color: ATLAS_PALETTE.optitriage,
    transparent: true,
    opacity: 0.95,
  });

  const pulseSmartClassroom = new MeshBasicMaterial({
    color: ATLAS_PALETTE.smartClassroom,
    transparent: true,
    opacity: 0.95,
  });

  const waveformOptiTriage = new LineBasicMaterial({
    color: ATLAS_PALETTE.optitriage,
    transparent: true,
    opacity: 0.95,
  });

  const allMaterials: Material[] = [
    obsidianMass,
    obsidianPlinth,
    obsidianElevated,
    gridLine,
    gridAxisLine,
    edgeNeutral,
    edgeCore,
    edgeCityFlow,
    edgeOptiTriage,
    edgeSmartClassroom,
    pulseCore,
    pulseCityFlow,
    pulseOptiTriage,
    pulseSmartClassroom,
    waveformOptiTriage,
  ];

  return {
    obsidianMass,
    obsidianPlinth,
    obsidianElevated,
    gridLine,
    gridAxisLine,
    edgeNeutral,
    edgeCore,
    edgeCityFlow,
    edgeOptiTriage,
    edgeSmartClassroom,
    pulseCore,
    pulseCityFlow,
    pulseOptiTriage,
    pulseSmartClassroom,
    waveformOptiTriage,
    dispose: () => {
      for (const mat of allMaterials) {
        mat.dispose();
      }
    },
  };
}
