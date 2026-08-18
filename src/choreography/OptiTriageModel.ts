import {
  clamp,
  lerp,
  rangeProgress,
  rangeProgressCubic,
} from '../utils/interpolation';

export type OptiTriageFrame = {
  // 1. Acquisition
  cameraFrameOpacity: number;
  faceOutlineProgress: number;
  faceDashOffset: number;
  
  // 2. Landmarks
  landmarksEyes: number;
  landmarksNose: number;
  landmarksMouth: number;
  landmarksContour: number;
  
  // 3. ROI
  roiForehead: number;
  roiLeftCheek: number;
  roiRightCheek: number;
  
  // 4. Extraction Paths
  extractionPathProgress: number;
  
  // 5. RGB -> CHROM Transform
  rgbVisibility: number;
  chromConvergence: number;
  rgbRedOffset: number;
  rgbGreenOffset: number;
  rgbBlueOffset: number;
  rgbAmpMultiplier: number;
  chromAmplitude: number;
  chromDominance: number;
  
  // 6. CHROM -> FFT
  chromCompression: number;
  chromFaintBackground: number;
  fftBarsGrow: number;
  peakEmphasis: number;
  
  // 7. Vitals
  vitalHROpacity: number;
  vitalHRTranslateY: number;
  vitalHRVOpacity: number;
  vitalHRVTranslateY: number;
  vitalRROpacity: number;
  vitalRRTranslateY: number;
  
  // 8. SQI
  sqiEvaluating: number;
  sqiHighQuality: number;
  
  // 9. Triage & Telemetry
  triageStabilized: number;
  telemetrySignalProgress: number;
  
  // Global
  sp: number;
  animTime: number;
  isReducedMotion: boolean;
};

export const getOptiTriageFrame = (
  sp: number,
  time: number,
  reducedMotion: boolean
): OptiTriageFrame => {
  // 1. Camera Frame -> Face Outline (0.00 -> 0.18)
  const cameraFrameOpacity = rangeProgress(sp, 0.00, 0.08);
  const faceOutlineProgress = rangeProgressCubic(sp, 0.04, 0.18);
  const faceDashTotal = 500;
  const faceDashOffset = faceDashTotal * (1 - faceOutlineProgress);

  // 2. Face -> Landmarks: Anatomical Groups (0.10 -> 0.28)
  const landmarksEyes = rangeProgress(sp, 0.10, 0.18);
  const landmarksNose = rangeProgress(sp, 0.14, 0.22);
  const landmarksMouth = rangeProgress(sp, 0.18, 0.26);
  const landmarksContour = rangeProgress(sp, 0.20, 0.28);

  // 3. Landmarks -> ROI Rectangles Sequence (0.20 -> 0.38)
  const roiForehead = rangeProgressCubic(sp, 0.20, 0.30);
  const roiLeftCheek = rangeProgressCubic(sp, 0.24, 0.34);
  const roiRightCheek = rangeProgressCubic(sp, 0.28, 0.38);

  // 4. ROI -> RGB Technical Extraction Paths (0.30 -> 0.48)
  const extractionPathProgress = rangeProgressCubic(sp, 0.30, 0.42);
  const rgbWaveformsEmergence = rangeProgress(sp, 0.36, 0.48);

  // 5. RGB -> CHROM Centerpiece Morphing (0.42 -> 0.62)
  // Here, convergence is 0 when fully RGB, and 1 when fully CHROM.
  const chromConvergence = rangeProgressCubic(sp, 0.42, 0.58);
  
  // Red channel offset: 35 -> 60
  const rgbRedOffset = lerp(35, 60, chromConvergence);
  // Green channel offset: 60 -> 60
  const rgbGreenOffset = 60;
  // Blue channel offset: 85 -> 60
  const rgbBlueOffset = lerp(85, 60, chromConvergence);
  
  // RGB amplitudes should dampen slightly as they converge
  const rgbAmpMultiplier = lerp(1.0, 0.3, chromConvergence);
  
  // Fade out RGB slightly as it hits pure CHROM
  const rgbFade = 1 - rangeProgress(sp, 0.55, 0.62);
  const rgbVisibility = rgbWaveformsEmergence * rgbFade;
  
  // CHROM gains amplitude and dominance during this same window
  const chromAmplitude = rangeProgress(sp, 0.42, 0.58);
  const chromDominance = rangeProgress(sp, 0.54, 0.62);

  // 6. CHROM -> FFT Spectral Transformation (0.55 -> 0.72)
  const chromCompression = rangeProgress(sp, 0.55, 0.68);
  const chromFaintBackground = 1 - rangeProgress(sp, 0.62, 0.72) * 0.75;
  const fftBarsGrow = rangeProgressCubic(sp, 0.60, 0.70);
  const peakEmphasis = rangeProgress(sp, 0.64, 0.72);

  // 7. FFT -> Vitals Derivation Sequence (0.68 -> 0.82)
  const vitalHROpacity = rangeProgress(sp, 0.68, 0.74);
  const vitalHRTranslateY = lerp(8, 0, vitalHROpacity);

  const vitalHRVOpacity = rangeProgress(sp, 0.72, 0.78);
  const vitalHRVTranslateY = lerp(8, 0, vitalHRVOpacity);

  const vitalRROpacity = rangeProgress(sp, 0.76, 0.82);
  const vitalRRTranslateY = lerp(8, 0, vitalRROpacity);

  // 8. Vitals -> SQI Validation (0.78 -> 0.90)
  const sqiEvaluating = rangeProgress(sp, 0.78, 0.84);
  const sqiHighQuality = rangeProgress(sp, 0.84, 0.90);

  // 9. Triage -> Doctor Telemetry (0.84 -> 1.00)
  const triageStabilized = rangeProgress(sp, 0.84, 0.95);
  const telemetrySignalProgress = rangeProgressCubic(sp, 0.91, 1.00);

  return {
    cameraFrameOpacity,
    faceOutlineProgress,
    faceDashOffset,
    landmarksEyes,
    landmarksNose,
    landmarksMouth,
    landmarksContour,
    roiForehead,
    roiLeftCheek,
    roiRightCheek,
    extractionPathProgress,
    rgbVisibility,
    chromConvergence,
    rgbRedOffset,
    rgbGreenOffset,
    rgbBlueOffset,
    rgbAmpMultiplier,
    chromAmplitude,
    chromDominance,
    chromCompression,
    chromFaintBackground,
    fftBarsGrow,
    peakEmphasis,
    vitalHROpacity,
    vitalHRTranslateY,
    vitalHRVOpacity,
    vitalHRVTranslateY,
    vitalRROpacity,
    vitalRRTranslateY,
    sqiEvaluating,
    sqiHighQuality,
    triageStabilized,
    telemetrySignalProgress,
    sp,
    animTime: time,
    isReducedMotion: reducedMotion,
  };
};
