import {
  LineBasicMaterial,
  MeshStandardMaterial,
  type Material,
} from 'three';

export interface ExhibitionMaterialBundle {
  floorMatte: MeshStandardMaterial;
  plinthBase: MeshStandardMaterial;
  plinthTrim: MeshStandardMaterial;
  roadAsphalt: MeshStandardMaterial;
  buildingLight: MeshStandardMaterial;
  buildingMid: MeshStandardMaterial;
  buildingDark: MeshStandardMaterial;
  brushedMetal: MeshStandardMaterial;
  pcbSubstrate: MeshStandardMaterial;
  copperPin: MeshStandardMaterial;
  lensGlass: MeshStandardMaterial;
  accentCityFlow: MeshStandardMaterial;
  accentCityFlowEmergency: MeshStandardMaterial;
  accentOptiTriage: MeshStandardMaterial;
  accentSmartClassroom: MeshStandardMaterial;
  accentCore: MeshStandardMaterial;
  gridLine: LineBasicMaterial;
  conduitLine: LineBasicMaterial;
  wireCityFlow: LineBasicMaterial;
  wireOptiTriage: LineBasicMaterial;
  wireSmartClassroom: LineBasicMaterial;
  dispose: () => void;
}

/**
 * Illuminated Architectural Exhibition materials:
 * Multi-tone graphite, slate, and brushed-metal surfaces that read clearly
 * under directional studio lighting — never black-on-black.
 */
export function createExhibitionMaterials(): ExhibitionMaterialBundle {
  const floorMatte = new MeshStandardMaterial({
    color: '#0D111A',
    roughness: 0.92,
    metalness: 0.06,
  });

  const plinthBase = new MeshStandardMaterial({
    color: '#1C2333',
    roughness: 0.78,
    metalness: 0.2,
  });

  const plinthTrim = new MeshStandardMaterial({
    color: '#2F3B52',
    roughness: 0.56,
    metalness: 0.38,
  });

  const roadAsphalt = new MeshStandardMaterial({
    color: '#121824',
    roughness: 0.9,
    metalness: 0.08,
  });

  const buildingLight = new MeshStandardMaterial({
    color: '#52627A',
    roughness: 0.6,
    metalness: 0.26,
  });

  const buildingMid = new MeshStandardMaterial({
    color: '#39475E',
    roughness: 0.65,
    metalness: 0.28,
  });

  const buildingDark = new MeshStandardMaterial({
    color: '#263144',
    roughness: 0.62,
    metalness: 0.34,
  });

  const brushedMetal = new MeshStandardMaterial({
    color: '#7B8CA3',
    roughness: 0.36,
    metalness: 0.72,
  });

  const pcbSubstrate = new MeshStandardMaterial({
    color: '#1B2D2A',
    roughness: 0.72,
    metalness: 0.16,
  });

  const copperPin = new MeshStandardMaterial({
    color: '#C78D46',
    roughness: 0.38,
    metalness: 0.74,
  });

  const lensGlass = new MeshStandardMaterial({
    color: '#0C1720',
    roughness: 0.18,
    metalness: 0.45,
  });

  const accentCityFlow = new MeshStandardMaterial({
    color: '#00E5FF',
    emissive: '#00E5FF',
    emissiveIntensity: 0.85,
    roughness: 0.35,
    metalness: 0.2,
  });

  const accentCityFlowEmergency = new MeshStandardMaterial({
    color: '#00A8C6',
    emissive: '#00E5FF',
    emissiveIntensity: 0.92,
    roughness: 0.32,
    metalness: 0.18,
  });

  const accentOptiTriage = new MeshStandardMaterial({
    color: '#34D399',
    emissive: '#34D399',
    emissiveIntensity: 0.9,
    roughness: 0.35,
    metalness: 0.2,
  });

  const accentSmartClassroom = new MeshStandardMaterial({
    color: '#F59E0B',
    emissive: '#F59E0B',
    emissiveIntensity: 0.95,
    roughness: 0.35,
    metalness: 0.22,
  });

  const accentCore = new MeshStandardMaterial({
    color: '#6C8CFF',
    emissive: '#6C8CFF',
    emissiveIntensity: 0.65,
    roughness: 0.4,
    metalness: 0.3,
  });

  const gridLine = new LineBasicMaterial({
    color: '#232C3D',
    transparent: true,
    opacity: 0.48,
  });

  const conduitLine = new LineBasicMaterial({
    color: '#4F638A',
    transparent: true,
    opacity: 0.55,
  });

  const wireCityFlow = new LineBasicMaterial({
    color: '#00E5FF',
    transparent: true,
    opacity: 0.75,
  });

  const wireOptiTriage = new LineBasicMaterial({
    color: '#34D399',
    transparent: true,
    opacity: 0.92,
  });

  const wireSmartClassroom = new LineBasicMaterial({
    color: '#F59E0B',
    transparent: true,
    opacity: 0.85,
  });

  const all: Material[] = [
    floorMatte,
    plinthBase,
    plinthTrim,
    roadAsphalt,
    buildingLight,
    buildingMid,
    buildingDark,
    brushedMetal,
    pcbSubstrate,
    copperPin,
    lensGlass,
    accentCityFlow,
    accentCityFlowEmergency,
    accentOptiTriage,
    accentSmartClassroom,
    accentCore,
    gridLine,
    conduitLine,
    wireCityFlow,
    wireOptiTriage,
    wireSmartClassroom,
  ];

  return {
    floorMatte,
    plinthBase,
    plinthTrim,
    roadAsphalt,
    buildingLight,
    buildingMid,
    buildingDark,
    brushedMetal,
    pcbSubstrate,
    copperPin,
    lensGlass,
    accentCityFlow,
    accentCityFlowEmergency,
    accentOptiTriage,
    accentSmartClassroom,
    accentCore,
    gridLine,
    conduitLine,
    wireCityFlow,
    wireOptiTriage,
    wireSmartClassroom,
    dispose: () => {
      for (const m of all) m.dispose();
    },
  };
}
