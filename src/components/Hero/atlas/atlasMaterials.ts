import {
  LineBasicMaterial,
  MeshStandardMaterial,
  type Material,
} from 'three';

export interface AtlasMaterialBundle {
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
  dispose: () => void;
}

/**
 * Production Illuminated Architectural Exhibition materials:
 * Graphite, slate, and brushed-metal surfaces preserving exact portfolio accents
 * (#00E5FF CityFlow, #34D399 OptiTriage, #F59E0B Smart Classroom, #6C8CFF Core).
 */
export function createAtlasMaterials(): AtlasMaterialBundle {
  const floorMatte = new MeshStandardMaterial({
    color: '#0A0E16',
    roughness: 0.94,
    metalness: 0.06,
  });

  const plinthBase = new MeshStandardMaterial({
    color: '#171D2A',
    roughness: 0.58,
    metalness: 0.36,
  });

  const plinthTrim = new MeshStandardMaterial({
    color: '#3B4861',
    roughness: 0.4,
    metalness: 0.64,
  });

  const roadAsphalt = new MeshStandardMaterial({
    color: '#101622',
    roughness: 0.84,
    metalness: 0.14,
  });

  const buildingLight = new MeshStandardMaterial({
    color: '#5B6B84',
    roughness: 0.46,
    metalness: 0.44,
  });

  const buildingMid = new MeshStandardMaterial({
    color: '#3D4B63',
    roughness: 0.52,
    metalness: 0.44,
  });

  const buildingDark = new MeshStandardMaterial({
    color: '#20293A',
    roughness: 0.48,
    metalness: 0.5,
  });

  const brushedMetal = new MeshStandardMaterial({
    color: '#95A5BC',
    roughness: 0.28,
    metalness: 0.85,
  });

  const pcbSubstrate = new MeshStandardMaterial({
    color: '#172724',
    roughness: 0.66,
    metalness: 0.22,
  });

  const copperPin = new MeshStandardMaterial({
    color: '#D49A52',
    roughness: 0.32,
    metalness: 0.82,
  });

  const lensGlass = new MeshStandardMaterial({
    color: '#0A1520',
    roughness: 0.1,
    metalness: 0.72,
  });

  const accentCityFlow = new MeshStandardMaterial({
    color: '#00E5FF',
    emissive: '#00E5FF',
    emissiveIntensity: 0.95,
    roughness: 0.3,
    metalness: 0.25,
  });

  const accentCityFlowEmergency = new MeshStandardMaterial({
    color: '#00B8D9',
    emissive: '#00E5FF',
    emissiveIntensity: 1.0,
    roughness: 0.28,
    metalness: 0.22,
  });

  const accentOptiTriage = new MeshStandardMaterial({
    color: '#34D399',
    emissive: '#34D399',
    emissiveIntensity: 0.95,
    roughness: 0.3,
    metalness: 0.24,
  });

  const accentSmartClassroom = new MeshStandardMaterial({
    color: '#F59E0B',
    emissive: '#F59E0B',
    emissiveIntensity: 1.0,
    roughness: 0.3,
    metalness: 0.25,
  });

  const accentCore = new MeshStandardMaterial({
    color: '#8EA8FF',
    emissive: '#6C8CFF',
    emissiveIntensity: 0.95,
    roughness: 0.28,
    metalness: 0.35,
  });

  const gridLine = new LineBasicMaterial({
    color: '#222B3C',
    transparent: true,
    opacity: 0.32,
  });

  const conduitLine = new LineBasicMaterial({
    color: '#4F638A',
    transparent: true,
    opacity: 0.45,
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
    dispose: () => {
      for (const m of all) m.dispose();
    },
  };
}
