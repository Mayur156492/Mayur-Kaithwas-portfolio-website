import React, { useState, useEffect, useRef, useMemo } from 'react';
import { ProjectEntry, ProjectMeta } from '../../types/index';
import { Play, Pause, ChevronRight, ChevronLeft, Cpu } from 'lucide-react';
import { clamp, lerp } from '../../utils/interpolation';
import { getSmartClassroomFrame } from '../../models/SmartClassroomModel';

interface SmartClassroomVisualizationProps {
  project: ProjectEntry | ProjectMeta;
  scrollProgress?: number;
  activeStateIndex?: number;
  onStateChange?: (index: number) => void;
  onRequestStage?: (index: number) => void;
  interactive?: boolean;
  isReducedMotion?: boolean;
  compactFooter?: boolean;
}

type HardwareModuleId = 'dht11' | 'ldr' | 'esp32' | 'buzzer' | 'l293d' | 'motor';

interface HardwareModuleMeta {
  id: HardwareModuleId;
  shortLabel: string;
  title: string;
  rail: string;
  pin: string;
  rule: string;
}

const HARDWARE_MODULES: HardwareModuleMeta[] = [
  {
    id: 'dht11',
    shortLabel: 'DHT11',
    title: 'DHT11 Temp & Humidity',
    rail: '3.3V LOGIC',
    pin: 'GPIO 4 (1-Wire)',
    rule: 'Samples temperature & RH every 500ms',
  },
  {
    id: 'ldr',
    shortLabel: 'LDR',
    title: 'LDR Photoresistor',
    rail: '3.3V ADC',
    pin: 'GPIO 34 (12-bit SAR)',
    rule: 'Ambient classroom luminosity divider',
  },
  {
    id: 'esp32',
    shortLabel: 'ESP32',
    title: 'ESP32 Dual-Core MCU',
    rail: '3.3V CMOS',
    pin: 'Core 0 Logic / Core 1 Wi-Fi',
    rule: 'Fire >= 30°C -> Buzzer; Motor >= 35°C -> L293D',
  },
  {
    id: 'buzzer',
    shortLabel: 'BUZZER',
    title: 'Piezo Alarm Buzzer',
    rail: '3.3V GPIO',
    pin: 'GPIO 18 (Digital Out)',
    rule: 'Engages on Fire >= 30°C or Dashboard Override',
  },
  {
    id: 'l293d',
    shortLabel: 'L293D',
    title: 'L293D Dual H-Bridge IC',
    rail: '3.3V / 9.0V ISOLATED',
    pin: 'IN1 / IN2 + Flyback Clamp',
    rule: 'Electrically isolates motor back-EMF from MCU',
  },
  {
    id: 'motor',
    shortLabel: 'MOTOR',
    title: 'DC Ventilation Motor',
    rail: '9.0V EXT RAIL',
    pin: 'L293D OUT1 / OUT2',
    rule: 'Activates exhaust ventilation at >= 35°C',
  },
];

export const SmartClassroomVisualization: React.FC<SmartClassroomVisualizationProps> = ({
  project,
  scrollProgress,
  activeStateIndex: controlledIndex,
  onStateChange,
  onRequestStage,
  interactive = true,
  isReducedMotion = false,
  compactFooter = false,
}) => {
  const [internalState, setInternalState] = useState(controlledIndex ?? 1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [selectedModule, setSelectedModule] = useState<HardwareModuleId>('esp32');

  const containerRef = useRef<HTMLDivElement>(null);
  const isVisibleRef = useRef(false);
  const animTimeRef = useRef(0);
  const targetSpRef = useRef(0);
  const displaySpRef = useRef(0);
  const fanAngleRef = useRef(0);
  const isReducedMotionRef = useRef(isReducedMotion);
  const scheduleRenderRef = useRef<(() => void) | null>(null);
  const fanBladesRef = useRef<SVGGElement>(null);
  const dhtTempTextRef = useRef<SVGTSpanElement>(null);
  const dhtPulseRef = useRef<SVGCircleElement>(null);
  const ldrPulseRef = useRef<SVGCircleElement>(null);
  const buzzerPulseRef = useRef<SVGCircleElement>(null);
  const buzzerRingRef = useRef<SVGCircleElement>(null);
  const buzzerCoreRef = useRef<SVGCircleElement>(null);
  const motorPulseRef = useRef<SVGCircleElement>(null);
  const onStateChangeRef = useRef(onStateChange);
  const onRequestStageRef = useRef(onRequestStage);
  const lastReportedStageRef = useRef<number | null>(null);

  const totalStates = project.simulationStates.length;

  const isScrollDriven = typeof scrollProgress === 'number' && !Number.isNaN(scrollProgress);
  const standaloneStage = clamp(controlledIndex ?? internalState, 1, Math.max(1, totalStates));
  const sp = isScrollDriven
    ? clamp(scrollProgress, 0, 1)
    : totalStates > 1
    ? clamp((standaloneStage - 1) / (totalStates - 1), 0, 1)
    : 0;

  const currentStageIndex = isScrollDriven
    ? Math.min(totalStates, Math.floor(sp * (totalStates - 0.001)) + 1)
    : standaloneStage;

  useEffect(() => {
    onStateChangeRef.current = onStateChange;
  }, [onStateChange]);

  useEffect(() => {
    onRequestStageRef.current = onRequestStage;
  }, [onRequestStage]);

  useEffect(() => {
    if (!isScrollDriven && controlledIndex !== undefined) {
      setInternalState(clamp(controlledIndex, 1, Math.max(1, totalStates)));
    }
  }, [controlledIndex, isScrollDriven, totalStates]);

  useEffect(() => {
    if (isScrollDriven && onStateChangeRef.current && lastReportedStageRef.current !== currentStageIndex) {
      lastReportedStageRef.current = currentStageIndex;
      onStateChangeRef.current(currentStageIndex);
    }
  }, [currentStageIndex, isScrollDriven]);

  const goToStage = (target: number) => {
    const clampedTarget = clamp(target, 1, Math.max(1, totalStates));
    if (isScrollDriven) {
      onRequestStageRef.current?.(clampedTarget);
      return;
    }
    setInternalState(clampedTarget);
    onStateChangeRef.current?.(clampedTarget);
  };

  useEffect(() => {
    if (!isPlaying || totalStates <= 1) return;
    const interval = setInterval(() => {
      if (isScrollDriven) {
        const nextStage = currentStageIndex >= totalStates ? 1 : currentStageIndex + 1;
        onRequestStageRef.current?.(nextStage);
      } else {
        setInternalState((prev) => {
          const next = prev >= totalStates ? 1 : prev + 1;
          onStateChangeRef.current?.(next);
          return next;
        });
      }
    }, 3500);
    return () => clearInterval(interval);
  }, [isPlaying, totalStates, isScrollDriven, currentStageIndex]);

  const stateData =
    project.simulationStates[currentStageIndex - 1] || project.simulationStates[0];

  const frame = useMemo(
    () => getSmartClassroomFrame(sp, 0, isReducedMotion),
    [sp, isReducedMotion]
  );

  useEffect(() => {
    targetSpRef.current = sp;
    if (isReducedMotionRef.current || isScrollDriven) {
      displaySpRef.current = sp;
    }
    scheduleRenderRef.current?.();
  }, [sp, isScrollDriven]);

  useEffect(() => {
    isReducedMotionRef.current = isReducedMotion;
    if (isReducedMotion) {
      displaySpRef.current = targetSpRef.current;
    }
    scheduleRenderRef.current?.();
  }, [isReducedMotion]);

  // Persistent single IntersectionObserver-gated RAF loop (never restarts on stage change)
  useEffect(() => {
    const applyImperative = (delta: number) => {
      if (!isReducedMotionRef.current) {
        const diff = targetSpRef.current - displaySpRef.current;
        if (Math.abs(diff) > 0.0005) {
          displaySpRef.current += diff * (1 - Math.exp(-5.0 * delta));
        } else {
          displaySpRef.current = targetSpRef.current;
        }
        animTimeRef.current = (animTimeRef.current + delta) % 1000;
      } else {
        displaySpRef.current = targetSpRef.current;
      }

      const t = animTimeRef.current;
      const f = getSmartClassroomFrame(displaySpRef.current, t, isReducedMotionRef.current);

      // Smoothly ramping temperature readout in DHT11 SVG module
      if (dhtTempTextRef.current) {
        dhtTempTextRef.current.textContent = `${f.currentTemp.toFixed(1)}°C`;
      }

      // Smooth piezo buzzer core radius transition
      if (buzzerCoreRef.current) {
        buzzerCoreRef.current.setAttribute('r', lerp(12, 15.5, f.buzzerIntensity).toFixed(2));
      }

      // 1. Continuous DHT11 -> ESP32 signal pulse (M 160 100 -> 290 100 -> 290 170 -> 320 170)
      if (dhtPulseRef.current && !isReducedMotionRef.current) {
        const p = (t * 0.55) % 1.0;
        let cx = 160;
        let cy = 100;
        if (p < 0.55) {
          cx = lerp(160, 290, p / 0.55);
          cy = 100;
        } else if (p < 0.85) {
          cx = 290;
          cy = lerp(100, 170, (p - 0.55) / 0.3);
        } else {
          cx = lerp(290, 320, (p - 0.85) / 0.15);
          cy = 170;
        }
        dhtPulseRef.current.setAttribute('cx', cx.toFixed(1));
        dhtPulseRef.current.setAttribute('cy', cy.toFixed(1));
      }

      // 2. Continuous LDR -> ESP32 signal pulse (M 160 260 -> 290 260 -> 290 220 -> 320 220)
      if (ldrPulseRef.current && !isReducedMotionRef.current) {
        const p = (t * 0.48 + 0.45) % 1.0;
        let cx = 160;
        let cy = 260;
        if (p < 0.6) {
          cx = lerp(160, 290, p / 0.6);
          cy = 260;
        } else if (p < 0.82) {
          cx = 290;
          cy = lerp(260, 220, (p - 0.6) / 0.22);
        } else {
          cx = lerp(290, 320, (p - 0.82) / 0.18);
          cy = 220;
        }
        ldrPulseRef.current.setAttribute('cx', cx.toFixed(1));
        ldrPulseRef.current.setAttribute('cy', cy.toFixed(1));
      }

      // 3. Alarm signal pulse & acoustic ring when fire alert or override is active
      const alarmActive = f.isFireAlert || f.isOverridden;
      if (buzzerPulseRef.current) {
        if (alarmActive && !isReducedMotionRef.current) {
          const p = (t * 1.1) % 1.0;
          let cx = 460;
          let cy = 170;
          if (p < 0.35) {
            cx = lerp(460, 520, p / 0.35);
            cy = 170;
          } else if (p < 0.7) {
            cx = 520;
            cy = lerp(170, 100, (p - 0.35) / 0.35);
          } else {
            cx = lerp(520, 600, (p - 0.7) / 0.3);
            cy = 100;
          }
          buzzerPulseRef.current.setAttribute('cx', cx.toFixed(1));
          buzzerPulseRef.current.setAttribute('cy', cy.toFixed(1));
          buzzerPulseRef.current.setAttribute('opacity', '1');
        } else {
          buzzerPulseRef.current.setAttribute('opacity', '0');
        }
      }

      if (buzzerRingRef.current) {
        if (alarmActive && !isReducedMotionRef.current) {
          const ringPhase = (t * 1.3) % 1.0;
          buzzerRingRef.current.setAttribute('r', lerp(14, 30, ringPhase).toFixed(1));
          buzzerRingRef.current.setAttribute('opacity', (1 - ringPhase).toFixed(2));
        } else {
          buzzerRingRef.current.setAttribute('opacity', '0');
        }
      }

      // 4. Motor drive signal pulse + smooth integrated fan rotation (spin-up & spin-down)
      if (motorPulseRef.current) {
        if (f.motorDriveVoltage > 0.05 && !isReducedMotionRef.current) {
          const p = (t * 1.0) % 1.0;
          const cx = p < 0.65 ? lerp(460, 540, p / 0.65) : lerp(640, 680, (p - 0.65) / 0.35);
          const cy = p < 0.65 ? 235 : 245;
          motorPulseRef.current.setAttribute('cx', cx.toFixed(1));
          motorPulseRef.current.setAttribute('cy', cy.toFixed(1));
          motorPulseRef.current.setAttribute('opacity', clamp(f.motorDriveVoltage, 0, 1).toFixed(2));
        } else {
          motorPulseRef.current.setAttribute('opacity', '0');
        }
      }

      if (fanBladesRef.current) {
        if (isReducedMotionRef.current) {
          fanAngleRef.current = f.isMotorRunning ? 45 : 0;
        } else if (f.motorDriveVoltage > 0.01) {
          fanAngleRef.current = (fanAngleRef.current + delta * 360 * f.motorDriveVoltage) % 360;
        }
        fanBladesRef.current.setAttribute(
          'transform',
          `translate(40, 40) rotate(${fanAngleRef.current.toFixed(1)})`
        );
      }
    };

    let animId: number | null = null;
    let lastTime = performance.now();

    const loop = (time: number) => {
      if (!isVisibleRef.current || isReducedMotionRef.current) {
        animId = null;
        return;
      }
      const delta = Math.min(0.05, Math.max(0, (time - lastTime) * 0.001));
      lastTime = time;
      applyImperative(delta);
      animId = requestAnimationFrame(loop);
    };

    scheduleRenderRef.current = () => {
      if (!isVisibleRef.current) return;
      if (isReducedMotionRef.current) {
        if (animId !== null) {
          cancelAnimationFrame(animId);
          animId = null;
        }
        applyImperative(0);
      } else if (animId === null) {
        lastTime = performance.now();
        animId = requestAnimationFrame(loop);
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisibleRef.current = entry.isIntersecting;
        if (entry.isIntersecting) {
          lastTime = performance.now();
          if (isReducedMotionRef.current) {
            applyImperative(0);
          } else if (animId === null) {
            animId = requestAnimationFrame(loop);
          }
        } else if (animId !== null) {
          cancelAnimationFrame(animId);
          animId = null;
        }
      },
      { threshold: 0.05 }
    );

    if (containerRef.current) observer.observe(containerRef.current);
    applyImperative(0);

    return () => {
      scheduleRenderRef.current = null;
      observer.disconnect();
      if (animId !== null) cancelAnimationFrame(animId);
    };
  }, []);

  const {
    currentTemp,
    isFireAlert,
    buzzerIntensity,
    isMotorRunning,
    isOverridden,
  } = frame;

  const alarmActive = isFireAlert || isOverridden;
  const activeMeta =
    HARDWARE_MODULES.find((m) => m.id === selectedModule) || HARDWARE_MODULES[2];

  const getModuleStatus = (id: HardwareModuleId): { label: string; color: string } => {
    if (id === 'dht11') {
      return currentTemp >= 30
        ? { label: `${currentTemp.toFixed(1)}°C HIGH`, color: '#F87171' }
        : { label: `${currentTemp.toFixed(1)}°C NOMINAL`, color: '#34D399' };
    }
    if (id === 'ldr') return { label: '620 LUX', color: '#F59E0B' };
    if (id === 'esp32') {
      return alarmActive
        ? { label: 'ALERT ACTIVE', color: '#F87171' }
        : { label: 'SAMPLING 500ms', color: '#F59E0B' };
    }
    if (id === 'buzzer') {
      return isFireAlert
        ? { label: 'FIRE ALARM ON', color: '#F87171' }
        : isOverridden
        ? { label: 'OVERRIDE ON', color: '#F59E0B' }
        : { label: 'STANDBY', color: '#A1A8B8' };
    }
    if (id === 'l293d') {
      return isMotorRunning
        ? { label: 'H-BRIDGE DRIVING', color: '#34D399' }
        : { label: 'ISOLATED IDLE', color: '#F59E0B' };
    }
    return isMotorRunning
      ? { label: 'EXHAUST RUNNING', color: '#34D399' }
      : { label: 'MOTOR OFF', color: '#A1A8B8' };
  };

  const selectedStatus = getModuleStatus(selectedModule);

  return (
    <div
      ref={containerRef}
      className="w-full h-full flex flex-col justify-between bg-[#0A0C10] border border-[#222631] relative overflow-hidden select-none"
    >
      {/* Telemetry Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[#222631] bg-[#0C0F14] font-mono text-xs">
        <div className="flex items-center gap-2.5">
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              alarmActive
                ? 'bg-[#F87171]'
                : isMotorRunning
                ? 'bg-[#34D399]'
                : 'bg-[#F59E0B]'
            }`}
            aria-hidden="true"
          />
          <span className="text-[#F4F5F8] font-semibold tracking-wider">
            ESP32 IOT ECOSYSTEM
          </span>
          <span className="text-[#444653]" aria-hidden="true">|</span>
          <span className="text-[#F59E0B] font-medium">{stateData?.badge || 'SENSORS'}</span>
        </div>

        <div className="flex items-center gap-3 text-[#A1A8B8]">
          <span className="font-telemetry text-[10px] uppercase tracking-wider">
            STAGE {String(currentStageIndex).padStart(2, '0')}/
            {String(totalStates).padStart(2, '0')}
          </span>
          <div className="flex gap-1" role="group" aria-label="Simulation stages">
            {project.simulationStates.map((s, sIdx) => {
              const activeRatio = clamp(
                (sp - sIdx * (1 / totalStates)) / (1 / totalStates),
                0,
                1
              );
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => goToStage(s.id)}
                  className="w-3.5 h-1.5 bg-[#1a1c1e] relative overflow-hidden cursor-pointer"
                  title={`Stage ${s.id}: ${s.name}`}
                  aria-label={`Jump to stage ${s.id}: ${s.name}`}
                  aria-current={s.id === currentStageIndex ? 'step' : undefined}
                >
                  <div
                    className="h-full w-full bg-[#F59E0B] origin-left transition-transform duration-300 ease-out"
                    style={{ transform: `scaleX(${activeRatio})` }}
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Interactive Hardware Schematic Canvas */}
      <div className="relative flex-1 min-h-[300px] md:min-h-[360px] p-3 md:p-4 flex flex-col justify-between gap-2 bg-[#080A0E] overflow-hidden">
        <div className="absolute inset-0 bg-tech-grid opacity-20 pointer-events-none" />

        {/* Interactive Schematic SVG */}
        <div className="relative z-10 flex-1 flex items-center justify-center">
          <svg
            viewBox="0 0 780 385"
            className="w-full h-full max-h-[360px]"
            preserveAspectRatio="xMidYMid meet"
            role="img"
            aria-label="Smart Classroom ESP32 IoT schematic showing DHT11 and LDR sensors, ESP32 microcontroller, piezo buzzer, L293D driver IC, and isolated 9V DC fan motor"
          >
            {/* Connecting Signal & Power Buses */}
            {/* DHT11 -> ESP32 GPIO 4 */}
            <path
              d="M 160 100 L 290 100 L 290 170 L 320 170"
              fill="none"
              stroke={currentTemp >= 30 ? '#F87171' : '#F59E0B'}
              strokeOpacity="0.65"
              strokeWidth="2.5"
              style={{ transition: 'stroke 280ms ease' }}
            />
            {/* LDR -> ESP32 GPIO 34 */}
            <path
              d="M 160 260 L 290 260 L 290 220 L 320 220"
              fill="none"
              stroke="#F59E0B"
              strokeOpacity="0.45"
              strokeWidth="2.5"
            />
            {/* ESP32 GPIO 18 -> Piezo Buzzer */}
            <path
              d="M 460 170 L 520 170 L 520 100 L 600 100"
              fill="none"
              stroke={alarmActive ? '#F87171' : '#2a2d35'}
              strokeWidth={alarmActive ? '3.5' : '2.5'}
              style={{ transition: 'stroke 280ms ease, stroke-width 280ms ease' }}
            />
            {/* ESP32 Logic -> L293D Driver */}
            <path
              d="M 460 220 L 510 220 L 510 235 L 540 235"
              fill="none"
              stroke={isMotorRunning ? '#34D399' : '#2a2d35'}
              strokeWidth="2.5"
              style={{ transition: 'stroke 280ms ease' }}
            />
            {/* L293D -> DC Fan Motor */}
            <path
              d="M 640 245 L 680 245"
              fill="none"
              stroke={isMotorRunning ? '#34D399' : '#2a2d35'}
              strokeWidth="3.5"
              style={{ transition: 'stroke 280ms ease' }}
            />
            {/* Isolated 9V External Rail */}
            <path
              d="M 590 345 L 590 280"
              fill="none"
              stroke="#F59E0B"
              strokeWidth="2"
              strokeDasharray="4,4"
            />
            <text x="590" y="364" textAnchor="middle" className="font-mono text-[8.5px] fill-[#F59E0B]">
              EXT 9V DC RAIL (ISOLATED)
            </text>

            {/* Imperatively Animated Signal Pulses (zero React setState/frame) */}
            {!isReducedMotion && (
              <g>
                <circle
                  ref={dhtPulseRef}
                  cx="160"
                  cy="100"
                  r="4"
                  fill={currentTemp >= 30 ? '#F87171' : '#F59E0B'}
                />
                <circle ref={ldrPulseRef} cx="160" cy="260" r="3.5" fill="#F59E0B" />
                <circle ref={buzzerPulseRef} cx="460" cy="170" r="4" fill="#F87171" opacity="0" />
                <circle ref={motorPulseRef} cx="460" cy="235" r="4" fill="#34D399" opacity="0" />
              </g>
            )}

            {/* MODULE 1: DHT11 Sensor */}
            <g
              transform="translate(55, 60)"
              onClick={() => setSelectedModule('dht11')}
              className="cursor-pointer"
            >
              <rect
                width="105"
                height="80"
                fill="#0E1015"
                stroke={selectedModule === 'dht11' ? '#F59E0B' : currentTemp >= 30 ? '#F87171' : '#2a2d35'}
                strokeWidth={selectedModule === 'dht11' ? '2.2' : '1.5'}
                rx="2"
              />
              <rect x="0" y="0" width="105" height="20" fill="#181510" />
              <text x="52" y="14" textAnchor="middle" className="font-mono text-[9px] fill-[#F4F5F8] font-bold">
                DHT11 SENSOR
              </text>
              <text x="12" y="43" className="font-mono text-[9px] fill-[#A1A8B8]">
                TEMP:{' '}
                <tspan
                  ref={dhtTempTextRef}
                  className={currentTemp >= 30 ? 'fill-[#F87171] font-bold' : 'fill-[#34D399]'}
                >
                  {currentTemp.toFixed(1)}°C
                </tspan>
              </text>
              <text x="12" y="63" className="font-mono text-[9px] fill-[#A1A8B8]">
                HUMID: <tspan className="fill-[#F59E0B]">48.0% RH</tspan>
              </text>
              <circle
                cx="94"
                cy="10"
                r="2.5"
                fill={currentTemp >= 30 ? '#F87171' : '#34D399'}
                className={isReducedMotion ? undefined : 'animate-pulse'}
              />
            </g>

            {/* MODULE 2: LDR Sensor */}
            <g
              transform="translate(55, 220)"
              onClick={() => setSelectedModule('ldr')}
              className="cursor-pointer"
            >
              <rect
                width="105"
                height="80"
                fill="#0E1015"
                stroke={selectedModule === 'ldr' ? '#F59E0B' : '#2a2d35'}
                strokeWidth={selectedModule === 'ldr' ? '2.2' : '1.5'}
                rx="2"
              />
              <rect x="0" y="0" width="105" height="20" fill="#181510" />
              <text x="52" y="14" textAnchor="middle" className="font-mono text-[9px] fill-[#F4F5F8] font-bold">
                LDR SENSOR
              </text>
              <text x="12" y="45" className="font-mono text-[9px] fill-[#A1A8B8]">
                ADC: <tspan className="fill-[#F4F5F8]">1840 / 4095</tspan>
              </text>
              <text x="12" y="65" className="font-mono text-[9px] fill-[#A1A8B8]">
                LIGHT: <tspan className="fill-[#F59E0B]">620 LUX</tspan>
              </text>
            </g>

            {/* MODULE 3: ESP32 Microcontroller Core */}
            <g
              transform="translate(320, 118)"
              onClick={() => setSelectedModule('esp32')}
              className="cursor-pointer"
            >
              <rect
                width="140"
                height="152"
                fill="#07080B"
                stroke={selectedModule === 'esp32' ? '#F59E0B' : '#F59E0B88'}
                strokeWidth={selectedModule === 'esp32' ? '2.4' : '1.8'}
                rx="3"
              />
              <rect x="0" y="0" width="140" height="24" fill="#1A140A" />
              <text x="70" y="16" textAnchor="middle" className="font-mono text-[10px] fill-[#F59E0B] font-bold">
                ESP32 MCU CORE
              </text>
              <text x="12" y="45" className="font-mono text-[8px] fill-[#A1A8B8]">
                LOGIC: 3.3V CMOS
              </text>
              <text x="12" y="65" className="font-mono text-[8px] fill-[#A1A8B8]">
                FIRE SETPOINT: <tspan className="fill-[#F4F5F8]">30.0°C</tspan>
              </text>
              <text x="12" y="84" className="font-mono text-[8px] fill-[#A1A8B8]">
                MOTOR SETPOINT: <tspan className="fill-[#F4F5F8]">35.0°C</tspan>
              </text>
              <text x="12" y="106" className="font-mono text-[8px] fill-[#A1A8B8]">
                FIRE FLAG:{' '}
                <tspan className={isFireAlert ? 'fill-[#F87171] font-bold' : 'fill-[#34D399]'}>
                  {isFireAlert ? 'HIGH (ALARM)' : 'LOW (SAFE)'}
                </tspan>
              </text>
              <text x="12" y="126" className="font-mono text-[8px] fill-[#A1A8B8]">
                MOTOR PIN:{' '}
                <tspan className={isMotorRunning ? 'fill-[#34D399] font-bold' : 'fill-[#A1A8B8]'}>
                  {isMotorRunning ? 'HIGH (RUN)' : 'LOW (STOP)'}
                </tspan>
              </text>
              <circle
                cx="126"
                cy="12"
                r="3"
                fill="#F59E0B"
                className={isReducedMotion ? undefined : 'animate-pulse'}
              />
            </g>

            {/* MODULE 4: Piezo Buzzer */}
            <g
              transform="translate(600, 60)"
              onClick={() => setSelectedModule('buzzer')}
              className="cursor-pointer"
            >
              <rect
                width="115"
                height="82"
                fill="#0E1015"
                stroke={selectedModule === 'buzzer' ? '#F59E0B' : alarmActive ? '#F87171' : '#2a2d35'}
                strokeWidth={selectedModule === 'buzzer' || alarmActive ? '2' : '1.5'}
                rx="2"
              />
              <rect x="0" y="0" width="115" height="20" fill="#181510" />
              <text x="57" y="14" textAnchor="middle" className="font-mono text-[9px] fill-[#F4F5F8] font-bold">
                PIEZO BUZZER
              </text>
              {/* Expanding Acoustic Alarm Ring */}
              <circle
                ref={buzzerRingRef}
                cx="57"
                cy="48"
                r="14"
                fill="none"
                stroke="#F87171"
                strokeWidth="1.5"
                opacity="0"
              />
              <circle
                ref={buzzerCoreRef}
                cx="57"
                cy="48"
                r={lerp(12, 15, buzzerIntensity)}
                fill={alarmActive ? '#F87171' : '#1a1c1e'}
                stroke="#2a2d35"
                strokeWidth="2"
                style={{ transition: 'fill 260ms ease' }}
              />
              <text
                x="57"
                y="75"
                textAnchor="middle"
                className={`font-mono text-[8px] font-bold ${
                  isFireAlert ? 'fill-[#F87171]' : isOverridden ? 'fill-[#F59E0B]' : 'fill-[#A1A8B8]'
                }`}
              >
                {isFireAlert ? 'FIRE WARNING ON' : isOverridden ? 'OVERRIDE ON' : 'STANDBY (OFF)'}
              </text>
            </g>

            {/* MODULE 5: L293D Isolated Motor Driver IC */}
            <g
              transform="translate(540, 200)"
              onClick={() => setSelectedModule('l293d')}
              className="cursor-pointer"
            >
              <rect
                width="100"
                height="80"
                fill="#07080B"
                stroke={selectedModule === 'l293d' ? '#F59E0B' : isMotorRunning ? '#34D399' : '#2a2d35'}
                strokeWidth={selectedModule === 'l293d' ? '2.2' : '1.5'}
                rx="2"
              />
              <rect x="0" y="0" width="100" height="18" fill="#181510" />
              <text x="50" y="13" textAnchor="middle" className="font-mono text-[8px] fill-[#34D399] font-bold">
                L293D DRIVER IC
              </text>
              <text x="10" y="38" className="font-mono text-[7px] fill-[#A1A8B8]">
                IN1 / IN2: H-BRIDGE
              </text>
              <text x="10" y="54" className="font-mono text-[7px] fill-[#A1A8B8]">
                VCC1: 3.3V LOGIC
              </text>
              <text x="10" y="70" className="font-mono text-[7px] fill-[#F59E0B]">
                VCC2: 9.0V ISOLATED
              </text>
            </g>

            {/* MODULE 6: DC Ventilation Motor */}
            <g
              transform="translate(680, 205)"
              onClick={() => setSelectedModule('motor')}
              className="cursor-pointer"
            >
              <circle
                cx="40"
                cy="40"
                r="34"
                fill="#0E1015"
                stroke={selectedModule === 'motor' ? '#F59E0B' : isMotorRunning ? '#34D399' : '#2a2d35'}
                strokeWidth={selectedModule === 'motor' || isMotorRunning ? '2.4' : '1.5'}
              />
              <g ref={fanBladesRef} transform="translate(40, 40) rotate(0)">
                <line
                  x1="-23"
                  y1="0"
                  x2="23"
                  y2="0"
                  stroke={isMotorRunning ? '#34D399' : '#444653'}
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                <line
                  x1="0"
                  y1="-23"
                  x2="0"
                  y2="23"
                  stroke={isMotorRunning ? '#34D399' : '#444653'}
                  strokeWidth="5"
                  strokeLinecap="round"
                />
              </g>
              <text
                x="40"
                y="88"
                textAnchor="middle"
                className={`font-mono text-[8px] font-bold ${
                  isMotorRunning ? 'fill-[#34D399]' : 'fill-[#A1A8B8]'
                }`}
              >
                {isMotorRunning ? 'FAN MOTOR: RUN' : 'FAN MOTOR: OFF'}
              </text>
            </g>
          </svg>
        </div>

        {/* Interactive Hardware Module Inspector Bar */}
        <div className="relative z-10 border border-[#222428] bg-[#07080B]/95 p-2.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1" role="group" aria-label="Inspect Smart Classroom hardware modules">
              {HARDWARE_MODULES.map((m) => {
                const isSelected = m.id === selectedModule;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedModule(m.id)}
                    aria-pressed={isSelected}
                    className={`font-telemetry text-[9px] px-2 py-1 border uppercase tracking-wider transition-colors ${
                      isSelected
                        ? 'border-[#F59E0B] bg-[#F59E0B]/15 text-[#F4F5F8] font-bold'
                        : 'border-[#222428] bg-[#0E1015] text-[#A1A8B8] hover:text-[#F4F5F8] hover:border-[#444653]'
                    }`}
                  >
                    {m.shortLabel}
                  </button>
                );
              })}
            </div>

            <span
              className="font-telemetry text-[10px] font-bold uppercase tracking-wider"
              style={{ color: selectedStatus.color }}
            >
              {selectedStatus.label}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[#222428] font-telemetry text-[10px]">
            <div className="flex items-center gap-2 text-[#F4F5F8]">
              <Cpu className="w-3 h-3 text-[#F59E0B] shrink-0" aria-hidden="true" />
              <span className="font-semibold">{activeMeta.title}</span>
              <span className="text-[#444653]" aria-hidden="true">|</span>
              <span className="text-[#F59E0B]">{activeMeta.rail}</span>
            </div>
            <span className="font-sans text-[11px] text-[#A1A8B8]">{activeMeta.rule}</span>
          </div>
        </div>

        {/* Live HTTP Telemetry JSON Bar */}
        <div className="relative z-10 bg-[#07080B]/95 px-3 py-2 border border-[#222428] font-telemetry text-[10px] flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[#858999] shrink-0">HTTP JSON:</span>
            <span className="text-[#F59E0B] truncate">
              {`{"temp": ${currentTemp.toFixed(1)}, "hum": 48.0, "lux": 620, "fire": ${isFireAlert}, "motor": ${isMotorRunning}, "override": ${isOverridden}}`}
            </span>
          </div>
          <span className="text-[9px] text-[#34D399] shrink-0">200 OK · ESPAsyncWebServer</span>
        </div>
      </div>

      {/* Bottom State Details & Playback Controls */}
      <div className={`${compactFooter ? 'px-4 py-3' : 'p-4 md:p-5'} border-t border-[#222631] bg-[#0C0F14]`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {compactFooter ? (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-telemetry text-[10px]">
              <span className="inline-flex items-center gap-1.5">
                <span className="text-[#858999]">TEMP:</span>
                <span className="font-bold text-[#F59E0B]">{currentTemp.toFixed(1)} °C</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="text-[#858999]">BUZZER:</span>
                <span className={isFireAlert ? 'font-bold text-[#F87171]' : 'text-[#A1A8B8]'}>
                  {isFireAlert ? 'ACTIVE' : 'OFF'}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="text-[#858999]">MOTOR:</span>
                <span className={isMotorRunning ? 'font-bold text-[#34D399]' : 'text-[#A1A8B8]'}>
                  {isMotorRunning ? 'RUN' : 'OFF'}
                </span>
              </span>
            </div>
          ) : (
            <div className="max-w-xl">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-telemetry text-xs text-[#F59E0B] font-bold">
                  STAGE {String(currentStageIndex).padStart(2, '0')}:
                </span>
                <span className="font-display text-sm font-semibold text-[#F4F5F8]">
                  {stateData.name}
                </span>
              </div>
              <p className="font-sans text-xs text-[#A1A8B8] leading-relaxed">
                {stateData.details}
              </p>
            </div>
          )}

          {interactive && (
            <div className="flex items-center gap-2 self-end md:self-auto font-mono text-xs">
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  goToStage(currentStageIndex - 1);
                }}
                disabled={currentStageIndex === 1}
                className="p-2 border border-[#222428] bg-[#07080B] text-[#A1A8B8] hover:text-[#F4F5F8] disabled:opacity-30 transition-colors"
                title="Previous Stage"
                aria-label="Previous simulation stage"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setIsPlaying((prev) => !prev)}
                aria-pressed={isPlaying}
                aria-label={
                  isPlaying
                    ? 'Pause automatic stage progression'
                    : 'Auto-play simulation stages'
                }
                className="px-3 py-2 border border-[#222428] bg-[#07080B] text-[#F4F5F8] hover:text-[#F59E0B] hover:border-[#F59E0B] transition-colors flex items-center gap-1.5 text-[11px] uppercase tracking-wider"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>PAUSE</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>AUTO</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  goToStage(currentStageIndex + 1);
                }}
                disabled={currentStageIndex === totalStates}
                className="p-2 border border-[#222428] bg-[#07080B] text-[#A1A8B8] hover:text-[#F4F5F8] disabled:opacity-30 transition-colors"
                title="Next Stage"
                aria-label="Next simulation stage"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
