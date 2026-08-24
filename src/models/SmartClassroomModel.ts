import {
  clamp,
  lerp,
  rangeProgress,
  rangeProgressCubic,
} from '../utils/interpolation';

export type SmartClassroomFrame = {
  // 1. Sensors
  sensorIntro: number;
  samplingIndicator: number;
  
  // 2. Data Flow
  dht11Pulse: number;
  ldrPulse: number;
  dataFlowActive: number;
  
  // 3. Processing
  processingActive: number;
  
  // 4. Thresholds & Causality
  currentTemp: number;
  
  isFireAlert: boolean;
  buzzerIntensity: number; // Continuous scalar for visual vibration/glow
  
  isMotorRunning: boolean;
  motorDriveVoltage: number; // Continuous scalar for rotation speed/intensity
  motorRotationAngle: number; // Cumulative angle deterministic on time * speed
  espToDriverPulse: number;
  driverToMotorPulse: number;
  
  // 6. Override
  overrideActive: number;
  isOverridden: boolean;
  
  // 7. Telemetry
  jsonField1: number;
  jsonField2: number;
  jsonField3: number;
  jsonField4: number;
  
  // Global
  sp: number;
  animTime: number;
  isReducedMotion: boolean;
  pulseOffset: number;
};

export const getSmartClassroomFrame = (
  sp: number,
  time: number,
  reducedMotion: boolean
): SmartClassroomFrame => {
  // 1. Sensors establish (0.00 -> 0.15)
  const sensorIntro = rangeProgress(sp, 0.00, 0.12);
  const samplingIndicator = rangeProgress(sp, 0.05, 0.15);

  // 2. Data Flow: Staggered packet movement along wires (0.12 -> 0.32)
  const dht11Pulse = rangeProgressCubic(sp, 0.12, 0.24);
  const ldrPulse = rangeProgressCubic(sp, 0.18, 0.30);
  const dataFlowActive = rangeProgress(sp, 0.12, 0.32);

  // 3. ESP32 Logic Processing: Subtle register activation (0.26 -> 0.45)
  const processingActive = rangeProgress(sp, 0.26, 0.45);

  // 4. Fire Threshold (0.40 -> 0.60)
  // Temp rises 24 -> 32. 
  // At exactly 32.0, buzzer activates.
  const tempStage1Progress = rangeProgress(sp, 0.40, 0.55);
  const tempStage1 = lerp(24.0, 32.0, tempStage1Progress);
  
  // 5. Motor Threshold (0.62 -> 0.78)
  // Temp continues 32 -> 35.4
  const tempStage2Progress = rangeProgress(sp, 0.62, 0.72);
  const tempStage2 = lerp(32.0, 35.4, tempStage2Progress);
  
  const currentTemp = sp < 0.4 ? 24.0 : sp < 0.62 ? tempStage1 : tempStage2;

  // CAUSAL ACTIVATIONS:
  // Buzzer starts scaling up intensity only when temp hits 32 (sp >= 0.55)
  const isFireAlert = currentTemp >= 31.9;
  const buzzerIntensity = rangeProgressCubic(sp, 0.55, 0.62);

  // Pulse travels ESP32 -> L293D -> Motor (0.65 -> 0.76)
  const espToDriverPulse = rangeProgressCubic(sp, 0.65, 0.71);
  const driverToMotorPulse = rangeProgressCubic(sp, 0.70, 0.76);
  
  // Motor starts scaling up intensity only when temp hits 35 (sp >= 0.71)
  const isMotorRunning = currentTemp >= 34.9;
  const motorDriveVoltage = rangeProgress(sp, 0.71, 0.82);

  // Deterministic Fan Rotation based on continuous integration of speed over time
  // Since we can't integrate statefully, we'll map animTime and multiply by the voltage multiplier.
  // When voltage is 0, it stops. When voltage is 1, it rotates at full speed.
  const motorRotationAngle = reducedMotion
    ? (motorDriveVoltage > 0 ? 45 : 0) // Fixed offset for reduced motion
    : (time * 360 * motorDriveVoltage); // Continuous rotation matching drive voltage

  // 6. Emergency Override Command (0.75 -> 0.88)
  const overrideActive = rangeProgress(sp, 0.75, 0.86);
  const isOverridden = overrideActive > 0.3;

  // 7. Progressive JSON Telemetry Stream (0.84 -> 0.96)
  const jsonField1 = rangeProgress(sp, 0.84, 0.88); // temp
  const jsonField2 = rangeProgress(sp, 0.87, 0.91); // fire
  const jsonField3 = rangeProgress(sp, 0.90, 0.94); // motor
  const jsonField4 = rangeProgress(sp, 0.93, 0.98); // override

  // Subtle ambient pulse along wires when active
  const pulseOffset = reducedMotion ? 0 : (time * 1.5) % 1.0;

  return {
    sensorIntro,
    samplingIndicator,
    dht11Pulse,
    ldrPulse,
    dataFlowActive,
    processingActive,
    currentTemp,
    isFireAlert,
    buzzerIntensity,
    isMotorRunning,
    motorDriveVoltage,
    motorRotationAngle,
    espToDriverPulse,
    driverToMotorPulse,
    overrideActive,
    isOverridden,
    jsonField1,
    jsonField2,
    jsonField3,
    jsonField4,
    sp,
    animTime: time,
    isReducedMotion: reducedMotion,
    pulseOffset,
  };
};
