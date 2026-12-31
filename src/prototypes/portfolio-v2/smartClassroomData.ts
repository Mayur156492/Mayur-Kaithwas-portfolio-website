export type HardwareStateId = 'nominal' | 'fire' | 'ventilation' | 'override';

export interface HardwareStateSpec {
  id: HardwareStateId;
  label: string;
  tempLabel: string;
  buzzerOn: boolean;
  motorOn: boolean;
  overrideOn: boolean;
  headline: string;
  status: string;
}

export interface HardwareModuleSpec {
  id: 'esp32' | 'dht11' | 'ldr' | 'l293d' | 'motor' | 'buzzer';
  code: string;
  name: string;
  rail: '3.3V Logic' | 'Isolation Bridge' | '9V Actuator';
  pinout: string;
  position: [number, number, number];
  pillOffsetY: number;
  summary: string;
}

export const HARDWARE_STATES: HardwareStateSpec[] = [
  {
    id: 'nominal',
    label: '26°C Nominal',
    tempLabel: '26.4°C · 48% RH',
    buzzerOn: false,
    motorOn: false,
    overrideOn: false,
    headline: '26.4°C NOMINAL // 3.3V LOGIC SAMPLING AT 500MS',
    status: 'Ambient temperature is below both setpoints (Fire 30°C / Motor 35°C). ESP32 Core 0 polls DHT11 & LDR every 500ms while the 9V actuator rail remains de-energized.',
  },
  {
    id: 'fire',
    label: '32°C Fire Alert',
    tempLabel: '32.1°C · ALARM',
    buzzerOn: true,
    motorOn: false,
    overrideOn: false,
    headline: '32.1°C FIRE THRESHOLD // BUZZER ON · MOTOR OFF',
    status: 'Independent threshold separation: crossing 30°C trips the GPIO 18 piezoelectric alarm immediately to alert occupants, while keeping the 9V exhaust motor off until 35°C.',
  },
  {
    id: 'ventilation',
    label: '37°C Ventilation',
    tempLabel: '37.2°C · EXHAUST',
    buzzerOn: true,
    motorOn: true,
    overrideOn: false,
    headline: '37.2°C MOTOR THRESHOLD // L293D DRIVING 9V EXHAUST',
    status: 'Exceeding 35°C asserts L293D IN1/IN2 high. The dual H-bridge switches the isolated 9V rail to spin up the DC ventilation fan while clamping back-EMF away from the MCU.',
  },
  {
    id: 'override',
    label: 'Manual Override',
    tempLabel: '26.4°C · OVERRIDE',
    buzzerOn: true,
    motorOn: false,
    overrideOn: true,
    headline: 'MANUAL OVERRIDE // IMMEDIATE EVACUATION ALERT',
    status: 'Dashboard HTTP override takes highest firmware priority—engaging the piezoelectric buzzer and alarm LED instantly regardless of ambient sensor readings.',
  },
];

export const HARDWARE_MODULES: HardwareModuleSpec[] = [
  {
    id: 'esp32',
    code: 'MCU-01',
    name: 'ESP32 NodeMCU-32S',
    rail: '3.3V Logic',
    pinout: 'Dual-Core 240MHz · Core 0 / Core 1',
    position: [-1.15, 0.14, 0.15],
    pillOffsetY: 0.72,
    summary: 'Pins deterministic 500ms safety threshold evaluation to Core 0 so bit-banged DHT11 reads never drop Core 1 Wi-Fi AsyncWebServer packets.',
  },
  {
    id: 'dht11',
    code: 'SENS-01',
    name: 'DHT11 Thermal Sensor',
    rail: '3.3V Logic',
    pinout: 'GPIO 4 · 1-Wire Digital',
    position: [-2.18, 0.14, -1.05],
    pillOffsetY: 0.76,
    summary: 'Streams digital temperature and relative humidity packets every 500ms with parity checks and 0.8°C software hysteresis to prevent relay chatter.',
  },
  {
    id: 'ldr',
    code: 'SENS-02',
    name: 'LDR Photoresistor',
    rail: '3.3V Logic',
    pinout: 'GPIO 34 · 12-Bit SAR ADC',
    position: [-2.12, 0.14, 1.25],
    pillOffsetY: 0.65,
    summary: 'Measures classroom ambient luminance via a calibrated voltage divider; crossing below 400 ADC units triggers the local lighting status indicator.',
  },
  {
    id: 'l293d',
    code: 'DRV-01',
    name: 'L293D Dual H-Bridge',
    rail: 'Isolation Bridge',
    pinout: 'IN1/IN2 (3.3V) → OUT1/OUT2 (9V)',
    position: [0.42, 0.14, 0.12],
    pillOffsetY: 0.66,
    summary: 'Electrically separates the 3.3V logic rail from the 9V inductive actuator rail, paired with 100µF decoupling capacitors and 1N4007 flyback protection.',
  },
  {
    id: 'motor',
    code: 'ACT-01',
    name: '9V DC Ventilation Motor',
    rail: '9V Actuator',
    pinout: 'L293D OUT1/OUT2 · Isolated 9V',
    position: [1.92, 0.14, -0.82],
    pillOffsetY: 0.96,
    summary: 'High-torque exhaust fan driven solely from the isolated 9V supply when temperature reaches or exceeds the 35°C Motor Threshold.',
  },
  {
    id: 'buzzer',
    code: 'ALT-01',
    name: 'Piezo Safety Buzzer',
    rail: '9V Actuator',
    pinout: 'GPIO 18 · Audible + LED',
    position: [1.82, 0.14, 1.18],
    pillOffsetY: 0.72,
    summary: 'Fires locally at ≥ 30°C or on dashboard Manual Override, guaranteeing evacuation alerts remain active even if external Wi-Fi drops.',
  },
];
