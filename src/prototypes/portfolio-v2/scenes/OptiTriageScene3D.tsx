import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Html, Lightformer } from '@react-three/drei';
import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { palette } from '../palette';
import { usePbrTextures } from '../stage/usePbrTextures';
import { OPTICAL_ROIS, type OpticalFeedMode, type OpticalRoiId } from '../optiTriageData';

export interface OptiTriageScene3DProps {
  feedMode?: OpticalFeedMode;
  noisy?: boolean;
  chapterProgress?: number | React.RefObject<number>;
  selectedRoi?: OpticalRoiId | null;
  interactive?: boolean;
  closeUp?: boolean;
  paused?: boolean;
  onSelectRoi?: (id: OpticalRoiId) => void;
  onReady?: () => void;
  fallback?: ReactNode;
}

class SceneErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

/**
 * Evaluates a realistic sculpted anatomical human face heightfield z(u, v)
 * with explicit brow arches, recessed eye sockets & eyelids, nasal bridge/tip/alae,
 * cheekbones, philtrum, Cupid's-bow upper & lower lips, jaw taper, and chin.
 */
function getFaceHalfWidth(v: number): number {
  if (v > 0.96 || v < -0.92) return 0;
  if (v > 0.25) {
    const t = Math.min(1, (v - 0.25) / 0.71);
    return 0.74 * Math.sqrt(Math.max(0, 1 - t * t * 0.94));
  }
  if (v > -0.35) {
    const t = (0.25 - v) / 0.6;
    const cheekBulge = Math.exp(-(((v + 0.02) / 0.2) ** 2)) * 0.04;
    return 0.74 - t * 0.13 + cheekBulge;
  }
  const t = Math.min(1, (-0.35 - v) / 0.57);
  return 0.61 * Math.pow(Math.max(0, 1 - t * t), 0.58);
}

function sampleFaceZ(u: number, v: number): { z: number; inside: boolean; roi: OpticalRoiId | null } {
  const halfW = getFaceHalfWidth(v);
  if (halfW < 0.02) {
    return { z: 0, inside: false, roi: null };
  }

  const nx = THREE.MathUtils.clamp(u / halfW, -1, 1);
  if (Math.abs(u) > halfW + 0.002) {
    return { z: 0, inside: false, roi: null };
  }

  // Smooth wrap-around skull & jaw base cylinder/ellipsoid
  const horizCurve = Math.sqrt(Math.max(0, 1 - nx * nx));
  const vertNorm = (v + 0.02) / 0.97;
  const vertCurve = Math.sqrt(Math.max(0, 1 - Math.min(1, vertNorm * vertNorm * 0.88)));
  let z = horizCurve * (0.42 + 0.34 * vertCurve);

  // Subtle temple indents
  const templeL = Math.exp(-(((u + 0.58) / 0.14) ** 2 + ((v - 0.32) / 0.18) ** 2));
  const templeR = Math.exp(-(((u - 0.58) / 0.14) ** 2 + ((v - 0.32) / 0.18) ** 2));
  z -= (templeL + templeR) * 0.07;

  // Forehead frontal bossing + sculpted arching brow ridges
  const forehead = Math.exp(-((u / 0.48) ** 2 + ((v - 0.56) / 0.24) ** 2));
  z += forehead * 0.09;

  const browArchY = (sideU: number) => 0.29 + 0.045 * Math.cos(((Math.abs(sideU) - 0.26) / 0.24) * Math.PI * 0.5);
  const browL = Math.exp(-(((u + 0.27) / 0.18) ** 2 + ((v - browArchY(u)) / 0.048) ** 2));
  const browR = Math.exp(-(((u - 0.27) / 0.18) ** 2 + ((v - browArchY(u)) / 0.048) ** 2));
  z += (browL + browR) * 0.085;

  // Deep anatomical eye sockets (orbital cavities) at x = ±0.27, y = 0.13
  const socketL = Math.exp(-(((u + 0.27) / 0.145) ** 2 + ((v - 0.13) / 0.095) ** 2));
  const socketR = Math.exp(-(((u - 0.27) / 0.145) ** 2 + ((v - 0.13) / 0.095) ** 2));
  z -= (socketL + socketR) * 0.185;

  // Rounded eyeballs + sculpted upper & lower eyelid swells inside sockets
  const eyeBallL = Math.exp(-(((u + 0.27) / 0.075) ** 2 + ((v - 0.13) / 0.048) ** 2));
  const eyeBallR = Math.exp(-(((u - 0.27) / 0.075) ** 2 + ((v - 0.13) / 0.048) ** 2));
  const upperLidL = Math.exp(-(((u + 0.27) / 0.115) ** 2 + ((v - 0.175) / 0.028) ** 2));
  const upperLidR = Math.exp(-(((u - 0.27) / 0.115) ** 2 + ((v - 0.175) / 0.028) ** 2));
  const lowerLidL = Math.exp(-(((u + 0.27) / 0.105) ** 2 + ((v - 0.08) / 0.024) ** 2));
  const lowerLidR = Math.exp(-(((u - 0.27) / 0.105) ** 2 + ((v - 0.08) / 0.024) ** 2));
  z += (eyeBallL + eyeBallR) * 0.095 + (upperLidL + upperLidR) * 0.068 + (lowerLidL + lowerLidR) * 0.04;

  // Sculpted 3D nose: narrow bridge -> prominent tip -> flared nasal wings (alae) + nostril recess
  const bridge = Math.exp(-((u / 0.068) ** 2 + ((v - 0.04) / 0.22) ** 2)) * (v > -0.18 && v < 0.28 ? 1 : 0.35);
  const noseTip = Math.exp(-((u / 0.088) ** 2 + ((v + 0.145) / 0.085) ** 2));
  const wingL = Math.exp(-(((u + 0.105) / 0.062) ** 2 + ((v + 0.175) / 0.05) ** 2));
  const wingR = Math.exp(-(((u - 0.105) / 0.062) ** 2 + ((v + 0.175) / 0.05) ** 2));
  const nostrilL = Math.exp(-(((u + 0.062) / 0.032) ** 2 + ((v + 0.215) / 0.026) ** 2));
  const nostrilR = Math.exp(-(((u - 0.062) / 0.032) ** 2 + ((v + 0.215) / 0.026) ** 2));
  z += bridge * 0.21 + noseTip * 0.26 + (wingL + wingR) * 0.11 - (nostrilL + nostrilR) * 0.095;

  // Malar cheekbones + soft cheek fullness
  const cheekL = Math.exp(-(((u + 0.39) / 0.18) ** 2 + ((v + 0.05) / 0.18) ** 2));
  const cheekR = Math.exp(-(((u - 0.39) / 0.18) ** 2 + ((v + 0.05) / 0.18) ** 2));
  z += (cheekL + cheekR) * 0.125;

  // Philtrum dimple + Cupid's bow upper lip + mouth parting line + fuller lower lip
  const philtrum = Math.exp(-((u / 0.038) ** 2 + ((v + 0.28) / 0.055) ** 2));
  const cupidDip = 1 - 0.26 * Math.exp(-((u / 0.038) ** 2));
  const upperLip = Math.exp(-((u / 0.185) ** 2 + ((v + 0.365 - 0.015 * Math.cos(u * 12)) / 0.036) ** 2)) * cupidDip;
  const mouthLine = Math.exp(-((u / 0.195) ** 2 + ((v + 0.415) / 0.016) ** 2));
  const lowerLip = Math.exp(-((u / 0.165) ** 2 + ((v + 0.468) / 0.044) ** 2));
  const mouthCornerL = Math.exp(-(((u + 0.205) / 0.04) ** 2 + ((v + 0.415) / 0.03) ** 2));
  const mouthCornerR = Math.exp(-(((u - 0.205) / 0.04) ** 2 + ((v + 0.415) / 0.03) ** 2));
  z -= philtrum * 0.038 + mouthLine * 0.095 + (mouthCornerL + mouthCornerR) * 0.05;
  z += upperLip * 0.115 + lowerLip * 0.125;

  // Labiomental groove + sculpted chin prominence
  const chinGroove = Math.exp(-((u / 0.16) ** 2 + ((v + 0.56) / 0.045) ** 2));
  const chinBoss = Math.exp(-((u / 0.18) ** 2 + ((v + 0.72) / 0.13) ** 2));
  z -= chinGroove * 0.065;
  z += chinBoss * 0.135;

  // Classify optical rPPG ROIs cleanly onto the face
  let roi: OpticalRoiId | null = null;
  if (Math.abs(u) < 0.38 && v > 0.38 && v < 0.7) {
    roi = 'forehead';
  } else if (u < -0.2 && u > -0.56 && v > -0.24 && v < 0.04) {
    roi = 'left-cheek';
  } else if (u > 0.2 && u < 0.56 && v > -0.24 && v < 0.04) {
    roi = 'right-cheek';
  } else if (Math.abs(u) < 0.42 && v > 0.05 && v < 0.23) {
    roi = 'ocular';
  }

  return { z: z - 0.22, inside: true, roi };
}

/**
 * Builds:
 * 1) A smooth sculpted 3D anatomical face mesh (catching real studio highlights on nose, cheeks, lips, brow)
 * 2) Precision MediaPipe-style facial feature contour lines (eyes, brows, nose, lips, jawline)
 * 3) Pulsing landmark keypoints colored by ROI zone
 */
function buildSculptedFaceAssets() {
  const cols = 56;
  const rows = 68;
  const scaleX = 1.24;
  const scaleY = 1.48;

  const vertIndex: number[][] = [];
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const ptPositions: number[] = [];
  const ptBasePositions: number[] = [];
  const ptColors: number[] = [];
  const ptRoiIdx: number[] = []; // 0 none, 1 forehead, 2 left-cheek, 3 right-cheek, 4 ocular

  const stone = new THREE.Color('#ded7c9');
  const mutedStone = new THREE.Color('#776e60');
  const brass = new THREE.Color('#e2b268');

  for (let r = 0; r < rows; r++) {
    const rowIdx: number[] = [];
    const v = 0.945 - (r / (rows - 1)) * 1.85;
    const rowHalfW = getFaceHalfWidth(v);
    for (let c = 0; c < cols; c++) {
      // Parametrize each row smoothly from -rowHalfW to +rowHalfW for a razor-smooth outer face silhouette!
      const frac = -1 + (2 * c) / (cols - 1);
      const u = frac * rowHalfW;
      const sample = sampleFaceZ(u, v);
      if (!sample.inside) {
        rowIdx.push(-1);
        continue;
      }

      const x = u * scaleX;
      const y = v * scaleY;
      const z = sample.z;
      const vId = positions.length / 3;
      positions.push(x, y, z);
      uvs.push((u + 0.82) / 1.64, (v + 0.94) / 1.9);
      rowIdx.push(vId);

      // Sample ~468-style architectural landmark vertices on a clean stride
      if (r % 3 === 0 && c % 3 === 0) {
        ptPositions.push(x, y, z + 0.014);
        ptBasePositions.push(x, y, z + 0.014);
        const rCode =
          sample.roi === 'forehead' ? 1
            : sample.roi === 'left-cheek' ? 2
              : sample.roi === 'right-cheek' ? 3
                : sample.roi === 'ocular' ? 4 : 0;
        ptRoiIdx.push(rCode);
        const col = rCode >= 1 && rCode <= 3 ? brass : rCode === 4 ? stone : mutedStone;
        ptColors.push(col.r, col.g, col.b);
      }
    }
    vertIndex.push(rowIdx);
  }

  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const a = vertIndex[r][c];
      const b = vertIndex[r][c + 1];
      const d = vertIndex[r + 1][c];
      const e = vertIndex[r + 1][c + 1];
      if (a !== -1 && b !== -1 && d !== -1) indices.push(a, d, b);
      if (b !== -1 && d !== -1 && e !== -1) indices.push(b, d, e);
    }
  }

  const faceGeo = new THREE.BufferGeometry();
  faceGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  faceGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  faceGeo.setIndex(indices);
  faceGeo.computeVertexNormals();

  // Explicit anatomical feature curves (almond eyes, arched brows, nose ridge/wings, lips, cheek/forehead ROI frames)
  const makeFeatureCurve = (pts2d: Array<[number, number]>, zLift = 0.022): number[] => {
    const segs: number[] = [];
    for (let i = 0; i < pts2d.length - 1; i++) {
      const [u1, v1] = pts2d[i];
      const [u2, v2] = pts2d[i + 1];
      const s1 = sampleFaceZ(u1, v1);
      const s2 = sampleFaceZ(u2, v2);
      segs.push(
        u1 * scaleX, v1 * scaleY, s1.z + zLift,
        u2 * scaleX, v2 * scaleY, s2.z + zLift,
      );
    }
    return segs;
  };

  const featureLinePositions: number[] = [
    // Left almond eye (upper + lower lid)
    ...makeFeatureCurve([
      [-0.41, 0.13], [-0.35, 0.175], [-0.27, 0.19], [-0.19, 0.17], [-0.14, 0.125],
      [-0.19, 0.095], [-0.27, 0.085], [-0.35, 0.098], [-0.41, 0.13],
    ], 0.026),
    // Right almond eye
    ...makeFeatureCurve([
      [0.41, 0.13], [0.35, 0.175], [0.27, 0.19], [0.19, 0.17], [0.14, 0.125],
      [0.19, 0.095], [0.27, 0.085], [0.35, 0.098], [0.41, 0.13],
    ], 0.026),
    // Left & Right arched eyebrows
    ...makeFeatureCurve([[-0.45, 0.255], [-0.35, 0.315], [-0.23, 0.325], [-0.12, 0.285]], 0.026),
    ...makeFeatureCurve([[0.45, 0.255], [0.35, 0.315], [0.23, 0.325], [0.12, 0.285]], 0.026),
    // Nose bridge & alae contour
    ...makeFeatureCurve([[0, 0.24], [0, 0.08], [0, -0.06], [0, -0.155]], 0.026),
    ...makeFeatureCurve([[-0.135, -0.175], [-0.07, -0.215], [0, -0.195], [0.07, -0.215], [0.135, -0.175]], 0.026),
    // Sculpted Cupid's bow upper lip, mouth parting crease, & lower lip
    ...makeFeatureCurve([
      [-0.21, -0.415], [-0.12, -0.355], [-0.04, -0.345], [0, -0.365],
      [0.04, -0.345], [0.12, -0.355], [0.21, -0.415],
    ], 0.026),
    ...makeFeatureCurve([[-0.20, -0.415], [-0.08, -0.418], [0, -0.412], [0.08, -0.418], [0.20, -0.415]], 0.022),
    ...makeFeatureCurve([[-0.21, -0.415], [-0.11, -0.495], [0, -0.515], [0.11, -0.495], [0.21, -0.415]], 0.026),
  ];

  // Glowing brass ROI perimeter contours conforming directly to the sculpted forehead & cheeks
  const roiContour = (pts: Array<[number, number]>) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(makeFeatureCurve(pts, 0.032), 3));
    return geo;
  };

  const foreheadRoiGeo = roiContour([
    [-0.36, 0.40], [0.36, 0.40], [0.32, 0.68], [-0.32, 0.68], [-0.36, 0.40],
  ]);
  const leftCheekRoiGeo = roiContour([
    [-0.52, -0.02], [-0.22, -0.02], [-0.20, -0.23], [-0.46, -0.24], [-0.52, -0.02],
  ]);
  const rightCheekRoiGeo = roiContour([
    [0.52, -0.02], [0.22, -0.02], [0.20, -0.23], [0.46, -0.24], [0.52, -0.02],
  ]);

  const featureGeo = new THREE.BufferGeometry();
  featureGeo.setAttribute('position', new THREE.Float32BufferAttribute(featureLinePositions, 3));

  const pointsGeo = new THREE.BufferGeometry();
  pointsGeo.setAttribute('position', new THREE.Float32BufferAttribute(ptPositions, 3));
  pointsGeo.setAttribute('color', new THREE.Float32BufferAttribute(ptColors, 3));

  // Iris positions inside both eye sockets
  const eyeLeftZ = sampleFaceZ(-0.27, 0.13).z + 0.022;
  const eyeRightZ = sampleFaceZ(0.27, 0.13).z + 0.022;

  return {
    faceGeo,
    featureGeo,
    pointsGeo,
    foreheadRoiGeo,
    leftCheekRoiGeo,
    rightCheekRoiGeo,
    ptBasePositions: new Float32Array(ptBasePositions),
    ptRoiIdx: new Float32Array(ptRoiIdx),
    ptCount: ptBasePositions.length / 3,
    eyePosL: [-0.27 * scaleX, 0.13 * scaleY, eyeLeftZ] as [number, number, number],
    eyePosR: [0.27 * scaleX, 0.13 * scaleY, eyeRightZ] as [number, number, number],
  };
}

export function FacialSensorWorld({
  feedMode,
  chapterProgress,
  selectedRoi,
  interactive,
  closeUp,
  visibleRef,
  dragOrbit,
  onSelectRoi,
  onReady,
}: {
  feedMode: OpticalFeedMode;
  chapterProgress: number | React.RefObject<number>;
  selectedRoi: OpticalRoiId | null;
  interactive: boolean;
  closeUp: boolean;
  visibleRef?: React.RefObject<boolean>;
  dragOrbit: React.MutableRefObject<{ yaw: number; pitch: number }>;
  onSelectRoi?: (id: OpticalRoiId) => void;
  onReady?: () => void;
}) {
  const { camera } = useThree();
  const { basaltBump } = usePbrTextures([3, 3]);
  const [hoveredRoi, setHoveredRoi] = useState<OpticalRoiId | null>(null);

  const groupRef = useRef<THREE.Group>(null);
  const scanRingRef = useRef<THREE.Mesh>(null);
  const roiLineMatRef = useRef<THREE.LineBasicMaterial>(null);
  const readySent = useRef(false);

  const assets = useMemo(() => buildSculptedFaceAssets(), []);

  const ribbonLine = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(90 * 3), 3));
    const mat = new THREE.LineBasicMaterial({ color: palette.brass, transparent: true, opacity: 0.9 });
    return new THREE.Line(geo, mat);
  }, []);

  useEffect(() => {
    return () => {
      assets.faceGeo.dispose();
      assets.featureGeo.dispose();
      assets.pointsGeo.dispose();
      assets.foreheadRoiGeo.dispose();
      assets.leftCheekRoiGeo.dispose();
      assets.rightCheekRoiGeo.dispose();
      ribbonLine.geometry.dispose();
      (ribbonLine.material as THREE.Material).dispose();
      document.body.style.cursor = '';
    };
  }, [assets, ribbonLine]);

  useEffect(() => {
    if (!interactive) return;
    document.body.style.cursor = hoveredRoi ? 'pointer' : '';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hoveredRoi, interactive]);

  const smoothYaw = useRef(0);
  const smoothPitch = useRef(0);
  const smoothChapter = useRef(0);
  const smoothNoise = useRef(feedMode === 'motion' ? 1 : 0);
  const smoothDim = useRef(feedMode === 'low-light' ? 1 : 0);

  const activeRoi = hoveredRoi ?? selectedRoi;
  const activeRoiMeta = useMemo(
    () => OPTICAL_ROIS.find((r) => r.id === activeRoi) ?? null,
    [activeRoi],
  );

  useFrame(({ clock }, rawDelta) => {
    if (visibleRef && !visibleRef.current && readySent.current) return;
    const delta = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime();

    if (!readySent.current) {
      readySent.current = true;
      onReady?.();
    }

    const targetChapter = typeof chapterProgress === 'number' ? chapterProgress : (chapterProgress.current ?? 0);
    smoothChapter.current = THREE.MathUtils.damp(smoothChapter.current, targetChapter, 4.8, delta);
    smoothNoise.current = THREE.MathUtils.damp(smoothNoise.current, feedMode === 'motion' ? 1 : 0, 5.5, delta);
    smoothDim.current = THREE.MathUtils.damp(smoothDim.current, feedMode === 'low-light' ? 1 : 0, 5.0, delta);
    smoothYaw.current = THREE.MathUtils.damp(smoothYaw.current, dragOrbit.current.yaw, 5.5, delta);
    smoothPitch.current = THREE.MathUtils.damp(smoothPitch.current, dragOrbit.current.pitch, 5.5, delta);

    // 72 BPM systolic + dicrotic notch beat
    const phase = t * 1.2 * Math.PI * 2;
    const beat =
      Math.exp(-((Math.sin(phase * 0.5) ** 2) * 18)) +
      Math.exp(-((Math.sin((phase - 0.92) * 0.5) ** 2) * 28)) * 0.42;

    const nAmt = smoothNoise.current;

    // Subtle heartbeat & motion artifact jitter on 468-style landmark vertices
    const posAttr = assets.pointsGeo.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const base = assets.ptBasePositions;
    for (let i = 0; i < assets.ptCount; i++) {
      const idx = i * 3;
      const isRoi = assets.ptRoiIdx[i] >= 1 && assets.ptRoiIdx[i] <= 3;
      const pulseLift = isRoi ? beat * 0.042 * (1 - nAmt * 0.7) : beat * 0.008;
      const jx = nAmt > 0.01 ? Math.sin(t * 24 + i * 1.7) * 0.055 * nAmt : 0;
      const jy = nAmt > 0.01 ? Math.cos(t * 21 + i * 2.3) * 0.048 * nAmt : 0;
      arr[idx] = base[idx] + jx;
      arr[idx + 1] = base[idx + 1] + jy;
      arr[idx + 2] = base[idx + 2] + pulseLift;
    }
    posAttr.needsUpdate = true;

    // Update 3D floating CHROM pulse ribbon curving along the right perimeter
    const rAttr = ribbonLine.geometry.getAttribute('position') as THREE.BufferAttribute;
    const rArr = rAttr.array as Float32Array;
    for (let i = 0; i < 90; i++) {
      const u = i / 89;
      const p = (u * 2.6 - t * 1.2) * Math.PI * 2;
      const cleanVal =
        Math.exp(-((Math.sin(p * 0.5) ** 2) * 18)) +
        Math.exp(-((Math.sin((p - 0.92) * 0.5) ** 2) * 28)) * 0.42 -
        0.16;
      const noisyVal = Math.sin(u * 28 + t * 9.5) * 0.45 + Math.cos(u * 15 - t * 6.2) * 0.32;
      const val = THREE.MathUtils.lerp(cleanVal, noisyVal, nAmt);
      const angle = (u - 0.5) * 1.95;
      const radius = 1.48 + val * 0.24;
      rArr[i * 3] = Math.cos(angle) * radius;
      rArr[i * 3 + 1] = (u - 0.5) * 2.4;
      rArr[i * 3 + 2] = Math.sin(angle) * 0.32 - 0.12;
    }
    rAttr.needsUpdate = true;
    (ribbonLine.material as THREE.LineBasicMaterial).color.set(nAmt > 0.5 ? '#8d8373' : palette.brass);

    // Chapter-synced camera rail + drag orbit
    const cp = smoothChapter.current;
    const dist = closeUp ? 5.15 : THREE.MathUtils.lerp(5.4, 4.65, Math.sin(cp * Math.PI));
    const camTheta = THREE.MathUtils.lerp(-0.18, 0.36, cp) + smoothYaw.current;
    const camY = THREE.MathUtils.lerp(0.18, 0.65, cp) - smoothPitch.current * 1.4;
    camera.position.set(
      Math.sin(camTheta) * dist,
      camY,
      Math.cos(camTheta) * dist,
    );
    camera.lookAt(0, 0.04, 0.12);

    if (groupRef.current) {
      const shake = nAmt * Math.sin(t * 17) * 0.08;
      groupRef.current.rotation.y = Math.sin(t * 0.48) * 0.14 + shake;
      groupRef.current.position.y = Math.sin(t * 0.72) * 0.03;
    }

    if (scanRingRef.current) {
      scanRingRef.current.position.y = Math.sin(t * 0.95) * 1.15;
      scanRingRef.current.rotation.z = t * 0.32;
    }

    if (roiLineMatRef.current) {
      roiLineMatRef.current.opacity = nAmt > 0.5 ? 0.3 : 0.62 + beat * 0.38;
    }
  });

  const isNoisy = feedMode === 'motion';
  const isLowLight = feedMode === 'low-light';

  return (
    <group>
      <group ref={groupRef}>
        {/* Sculpted Dark Basalt / Obsidian Anatomical Human Face Mask */}
        <mesh geometry={assets.faceGeo}>
          <meshStandardMaterial
            color={isLowLight ? '#181613' : '#26231e'}
            bumpMap={basaltBump}
            bumpScale={0.012}
            roughness={0.62}
            metalness={0.28}
            envMapIntensity={isLowLight ? 0.7 : 1.35}
          />
        </mesh>

        {/* Subtle Sculpted Irises Inside Recessed Eye Sockets */}
        {[assets.eyePosL, assets.eyePosR].map((pos, idx) => (
          <group key={idx} position={pos}>
            <mesh>
              <ringGeometry args={[0.042, 0.056, 24]} />
              <meshBasicMaterial color={isNoisy ? '#7d7466' : palette.brass} transparent opacity={0.85} toneMapped={false} />
            </mesh>
            <mesh position={[0, 0, -0.004]}>
              <circleGeometry args={[0.04, 24]} />
              <meshBasicMaterial color="#0b0a09" />
            </mesh>
          </group>
        ))}

        {/* Crisp MediaPipe-Style Anatomical Feature Contours (Eyes, Brows, Nose, Lips) */}
        <lineSegments geometry={assets.featureGeo}>
          <lineBasicMaterial color={isNoisy ? '#7e7568' : '#ded7c9'} transparent opacity={isNoisy ? 0.42 : 0.76} />
        </lineSegments>

        {/* Glowing Pulsing Forehead & Cheek Optical ROI Perimeters */}
        <lineSegments geometry={assets.foreheadRoiGeo}>
          <lineBasicMaterial ref={roiLineMatRef} color={isNoisy ? '#8e8474' : palette.brass} transparent opacity={0.85} />
        </lineSegments>
        <lineSegments geometry={assets.leftCheekRoiGeo}>
          <lineBasicMaterial color={isNoisy ? '#8e8474' : palette.brass} transparent opacity={isNoisy ? 0.28 : 0.78} />
        </lineSegments>
        <lineSegments geometry={assets.rightCheekRoiGeo}>
          <lineBasicMaterial color={isNoisy ? '#8e8474' : palette.brass} transparent opacity={isNoisy ? 0.28 : 0.78} />
        </lineSegments>

        {/* 468-Style Luminous Facial Landmarks */}
        <points geometry={assets.pointsGeo}>
          <pointsMaterial size={0.032} vertexColors transparent opacity={0.88} sizeAttenuation toneMapped={false} />
        </points>

        {/* Clickable Invisible ROI Hit Targets (Interactive Mode) */}
        {interactive &&
          OPTICAL_ROIS.map((roi) => {
            const isActive = activeRoi === roi.id;
            return (
              <mesh
                key={roi.id}
                position={roi.position}
                onPointerOver={(e) => { e.stopPropagation(); setHoveredRoi(roi.id); }}
                onPointerOut={() => setHoveredRoi((prev) => (prev === roi.id ? null : prev))}
                onClick={(e) => { e.stopPropagation(); onSelectRoi?.(roi.id); }}
              >
                <sphereGeometry args={[roi.id === 'forehead' ? 0.34 : 0.24, 12, 12]} />
                <meshBasicMaterial
                  color={roi.status === 'masked' ? '#ded7c9' : palette.brass}
                  transparent
                  opacity={isActive ? 0.16 : 0.0}
                  depthWrite={false}
                />
              </mesh>
            );
          })}

        {/* 3D Floating Real-Time CHROM Cardiac Pulse Ribbon */}
        <primitive object={ribbonLine} />

        {/* Horizontal Optical Scan Ring */}
        <mesh ref={scanRingRef} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.38, 1.402, 72]} />
          <meshBasicMaterial color={isNoisy ? '#847a6c' : palette.brass} transparent opacity={0.38} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>

        {/* Subtle Rear Optical Aperture Ring */}
        <mesh position={[0, 0.05, -0.55]}>
          <ringGeometry args={[1.64, 1.655, 96]} />
          <meshBasicMaterial color="#ded7c9" transparent opacity={0.14} side={THREE.DoubleSide} />
        </mesh>

        {/* 3D-Projected Telemetry Callout on Hovered/Selected ROI */}
        {interactive && activeRoiMeta && (
          <Html
            position={[
              activeRoiMeta.position[0] > 0.2 ? activeRoiMeta.position[0] + 0.15 : activeRoiMeta.position[0],
              activeRoiMeta.position[1] + 0.28,
              activeRoiMeta.position[2] + 0.12,
            ]}
            center
            distanceFactor={6.4}
            style={{ pointerEvents: 'none' }}
          >
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '3px 8px',
                background: 'rgba(12, 12, 11, 0.92)',
                border: `1px solid ${activeRoiMeta.status === 'masked' ? 'rgba(222,215,201,0.45)' : '#c49a5d'}`,
                color: '#ded7c9',
                fontFamily: "'IBM Plex Mono', monospace",
                fontSize: '10px',
                letterSpacing: '0.08em',
                whiteSpace: 'nowrap',
              }}
            >
              <span>{activeRoiMeta.code}</span>
              <span style={{ color: activeRoiMeta.status === 'masked' ? '#a69b88' : '#c49a5d' }}>
                // {activeRoiMeta.weight}
              </span>
            </div>
          </Html>
        )}
      </group>
    </group>
  );
}

export default function OptiTriageScene3D({
  feedMode,
  noisy = false,
  chapterProgress = 0,
  selectedRoi = null,
  interactive = false,
  closeUp = false,
  paused = false,
  onSelectRoi,
  onReady,
  fallback = null,
}: OptiTriageScene3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [settled, setSettled] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const handleReady = () => {
    onReady?.();
    window.setTimeout(() => setSettled(true), 160);
  };

  const effectiveMode: OpticalFeedMode = feedMode ?? (noisy ? 'motion' : 'clean');
  const dragOrbit = useRef({ yaw: 0, pitch: 0 });
  const dragging = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: '120px' });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  if (contextLost) return <>{fallback}</>;

  return (
    <SceneErrorBoundary fallback={fallback}>
      <div
        ref={hostRef}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          cursor: interactive ? 'grab' : undefined,
          touchAction: interactive ? 'none' : 'auto',
        }}
        onPointerDown={(e) => {
          if (!interactive || e.button !== 0) return;
          dragging.current = { active: true, x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          if (interactive) {
            if (!dragging.current.active) return;
            const dx = e.clientX - dragging.current.x;
            const dy = e.clientY - dragging.current.y;
            dragging.current.x = e.clientX;
            dragging.current.y = e.clientY;
            dragOrbit.current.yaw = THREE.MathUtils.clamp(dragOrbit.current.yaw + dx * 0.008, -1.05, 1.05);
            dragOrbit.current.pitch = THREE.MathUtils.clamp(dragOrbit.current.pitch + dy * 0.006, -0.42, 0.42);
          } else {
            const bounds = e.currentTarget.getBoundingClientRect();
            if (!bounds.width || !bounds.height) return;
            const nx = ((e.clientX - bounds.left) / bounds.width) * 2 - 1;
            const ny = 1 - ((e.clientY - bounds.top) / bounds.height) * 2;
            dragOrbit.current.yaw = nx * 0.28;
            dragOrbit.current.pitch = -ny * 0.14;
          }
        }}
        onPointerUp={() => { dragging.current.active = false; }}
        onPointerLeave={() => {
          dragging.current.active = false;
          if (!interactive) {
            dragOrbit.current.yaw = 0;
            dragOrbit.current.pitch = 0;
          }
        }}
      >
        <Canvas
          frameloop={!visible ? 'never' : paused && settled ? 'demand' : 'always'}
          dpr={interactive ? [1, 1.75] : [1, 1.5]}
          camera={{ position: [0, 0.18, 5.2], fov: 35, near: 0.1, far: 30 }}
          gl={{
            antialias: true,
            alpha: false,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
          }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
              setContextLost(true);
            });
          }}
        >
          <color attach="background" args={['#11100e']} />
          <fogExp2 attach="fog" args={['#11100e', 0.055]} />

          <ambientLight intensity={0.28} color="#ded7c9" />
          <directionalLight position={[4.5, 5.5, 5.5]} intensity={2.3} color="#f5e6cf" />
          <directionalLight position={[-5, 2, -3]} intensity={1.3} color="#c49a5d" />
          <directionalLight position={[0, -4, 3]} intensity={0.65} color="#a4b0c0" />

          <Environment resolution={interactive ? 256 : 128} frames={1}>
            <Lightformer form="rect" intensity={2.4} color="#f5e6cf" position={[0, 6, 3]} scale={[8, 2.2, 1]} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={3.1} color="#d8a863" position={[6, 1.5, 2]} scale={[3, 7, 1]} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={1.5} color="#c0cad6" position={[-6, 2, -2]} scale={[3.5, 7, 1]} target={[0, 0, 0]} />
          </Environment>

          <Suspense fallback={null}>
            <FacialSensorWorld
              feedMode={effectiveMode}
              chapterProgress={chapterProgress}
              selectedRoi={selectedRoi}
              interactive={interactive}
              closeUp={closeUp}
              dragOrbit={dragOrbit}
              onSelectRoi={onSelectRoi}
              onReady={handleReady}
            />
          </Suspense>

          <EffectComposer multisampling={0}>
            <Bloom mipmapBlur luminanceThreshold={1.04} luminanceSmoothing={0.26} intensity={0.5} />
            <Noise opacity={0.02} />
            <Vignette eskil={false} offset={0.24} darkness={0.5} />
          </EffectComposer>
        </Canvas>
      </div>
    </SceneErrorBoundary>
  );
}
