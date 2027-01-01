import { Component, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Html, Lightformer, RoundedBox } from '@react-three/drei';
import { Bloom, EffectComposer, Noise, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { palette } from '../palette';
import { usePbrTextures } from '../stage/usePbrTextures';
import {
  HARDWARE_MODULES,
  HARDWARE_STATES,
  type HardwareModuleSpec,
  type HardwareStateId,
} from '../smartClassroomData';

export interface SmartClassroomScene3DProps {
  hardwareState?: HardwareStateId;
  darkMode?: boolean;
  chapterProgress?: number | React.RefObject<number>;
  selectedModule?: HardwareModuleSpec['id'] | null;
  interactive?: boolean;
  closeUp?: boolean;
  paused?: boolean;
  onSelectModule?: (id: HardwareModuleSpec['id']) => void;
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

export function SmartClassroomBench({
  hardwareState,
  darkMode,
  chapterProgress,
  selectedModule,
  interactive,
  closeUp,
  lightweight = false,
  dragOrbit,
  onSelectModule,
  onReady,
}: {
  hardwareState: HardwareStateId;
  darkMode: boolean;
  chapterProgress: number | React.RefObject<number>;
  selectedModule: HardwareModuleSpec['id'] | null;
  interactive: boolean;
  closeUp: boolean;
  lightweight?: boolean;
  dragOrbit: React.MutableRefObject<{ yaw: number; pitch: number }>;
  onSelectModule?: (id: HardwareModuleSpec['id']) => void;
  onReady?: () => void;
}) {
  const { camera } = useThree();
  const { basaltBump, brassRoughness } = usePbrTextures([3, 2]);
  const [hoveredId, setHoveredId] = useState<HardwareModuleSpec['id'] | null>(null);
  const readySent = useRef(false);

  const benchRef = useRef<THREE.Group>(null);
  const fanRotorRef = useRef<THREE.Group>(null);
  const buzzerWaveARef = useRef<THREE.Mesh>(null);
  const buzzerWaveBRef = useRef<THREE.Mesh>(null);
  const motorRingRef = useRef<THREE.Mesh>(null);
  const alarmLedMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const darkLedMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const trenchBarMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const pulseDhtRef = useRef<THREE.Mesh>(null);
  const pulseLdrRef = useRef<THREE.Mesh>(null);
  const pulseBridgeRef = useRef<THREE.Mesh>(null);
  const pulseMotorRef = useRef<THREE.Mesh>(null);
  const pulseBuzzerRef = useRef<THREE.Mesh>(null);

  const tmpPos = useMemo(() => new THREE.Vector3(), []);

  const stateSpec = useMemo(
    () => HARDWARE_STATES.find((s) => s.id === hardwareState) ?? HARDWARE_STATES[0],
    [hardwareState],
  );

  const {
    plinthEdges,
    dhtCurve,
    ldrCurve,
    bridgeCurve,
    motorCurve,
    buzzerCurve,
    dhtTube,
    ldrTube,
    bridgeTube,
    motorTube,
    buzzerTube,
  } = useMemo(() => {
    const plinthBox = new THREE.BoxGeometry(6.34, 0.24, 4.44);
    const edges = new THREE.EdgesGeometry(plinthBox);
    plinthBox.dispose();

    const cDht = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.18, 0.22, -0.82),
      new THREE.Vector3(-1.75, 0.34, -0.52),
      new THREE.Vector3(-1.32, 0.24, -0.18),
    ]);
    const cLdr = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.12, 0.22, 1.05),
      new THREE.Vector3(-1.72, 0.32, 0.72),
      new THREE.Vector3(-1.32, 0.24, 0.48),
    ]);
    const cBridge = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.66, 0.24, 0.14),
      new THREE.Vector3(-0.12, 0.38, 0.14),
      new THREE.Vector3(0.18, 0.25, 0.14),
    ]);
    const cMotor = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.7, 0.24, -0.05),
      new THREE.Vector3(1.24, 0.38, -0.45),
      new THREE.Vector3(1.62, 0.28, -0.78),
    ]);
    const cBuzzer = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.68, 0.24, 0.32),
      new THREE.Vector3(1.22, 0.35, 0.82),
      new THREE.Vector3(1.58, 0.26, 1.12),
    ]);

    return {
      plinthEdges: edges,
      dhtCurve: cDht,
      ldrCurve: cLdr,
      bridgeCurve: cBridge,
      motorCurve: cMotor,
      buzzerCurve: cBuzzer,
      dhtTube: new THREE.TubeGeometry(cDht, 24, 0.02, 8, false),
      ldrTube: new THREE.TubeGeometry(cLdr, 24, 0.02, 8, false),
      bridgeTube: new THREE.TubeGeometry(cBridge, 24, 0.024, 8, false),
      motorTube: new THREE.TubeGeometry(cMotor, 24, 0.024, 8, false),
      buzzerTube: new THREE.TubeGeometry(cBuzzer, 24, 0.022, 8, false),
    };
  }, []);

  useEffect(() => {
    return () => {
      plinthEdges.dispose();
      dhtTube.dispose();
      ldrTube.dispose();
      bridgeTube.dispose();
      motorTube.dispose();
      buzzerTube.dispose();
      document.body.style.cursor = '';
    };
  }, [plinthEdges, dhtTube, ldrTube, bridgeTube, motorTube, buzzerTube]);

  useEffect(() => {
    if (!interactive) return;
    document.body.style.cursor = hoveredId ? 'pointer' : '';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hoveredId, interactive]);

  const smoothYaw = useRef(0);
  const smoothPitch = useRef(0);
  const smoothChapter = useRef(0);
  const smoothMotorSpeed = useRef(stateSpec.motorOn ? 1 : 0);
  const smoothBuzzer = useRef(stateSpec.buzzerOn ? 1 : 0);
  const smoothDark = useRef(darkMode ? 1 : 0);

  const activeId = hoveredId ?? selectedModule;
  const activeModule = useMemo(
    () => HARDWARE_MODULES.find((m) => m.id === activeId) ?? null,
    [activeId],
  );

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = clock.getElapsedTime();

    if (!readySent.current) {
      readySent.current = true;
      onReady?.();
    }

    const targetChapter = typeof chapterProgress === 'number' ? chapterProgress : (chapterProgress.current ?? 0);
    smoothChapter.current = THREE.MathUtils.damp(smoothChapter.current, targetChapter, 4.8, delta);
    smoothMotorSpeed.current = THREE.MathUtils.damp(smoothMotorSpeed.current, stateSpec.motorOn ? 1 : 0, 3.6, delta);
    smoothBuzzer.current = THREE.MathUtils.damp(smoothBuzzer.current, stateSpec.buzzerOn ? 1 : 0, 5.5, delta);
    smoothDark.current = THREE.MathUtils.damp(smoothDark.current, darkMode ? 1 : 0, 5.5, delta);
    smoothYaw.current = THREE.MathUtils.damp(smoothYaw.current, dragOrbit.current.yaw, 5.5, delta);
    smoothPitch.current = THREE.MathUtils.damp(smoothPitch.current, dragOrbit.current.pitch, 5.5, delta);

    const motorVal = smoothMotorSpeed.current;
    const buzzVal = smoothBuzzer.current;
    const darkVal = smoothDark.current;

    // Spin 9V DC exhaust fan smoothly
    if (fanRotorRef.current) {
      fanRotorRef.current.rotation.y -= delta * (0.28 + motorVal * 13.5);
    }

    // Subtle airflow ring when exhaust motor is active
    if (motorRingRef.current) {
      motorRingRef.current.visible = motorVal > 0.05;
      const cycle = (t * 1.15) % 1;
      motorRingRef.current.position.y = 0.68 + cycle * 0.42;
      motorRingRef.current.scale.setScalar(0.85 + cycle * 0.35);
      const mat = motorRingRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = (1 - cycle) * 0.52 * motorVal;
    }

    // Piezoelectric expanding 3D acoustic waves
    [buzzerWaveARef.current, buzzerWaveBRef.current].forEach((wave, idx) => {
      if (!wave) return;
      wave.visible = buzzVal > 0.04;
      const cycle = (t * 1.25 + idx * 0.5) % 1;
      wave.scale.setScalar(0.32 + cycle * 1.45);
      wave.position.y = 0.44 + cycle * 0.24;
      const mat = wave.material as THREE.MeshBasicMaterial;
      mat.opacity = (1 - cycle) * 0.82 * buzzVal;
    });

    // LEDs and isolation trench energy pulse
    if (alarmLedMatRef.current) {
      const blink = 0.6 + 0.4 * Math.sin(t * (stateSpec.overrideOn ? 14 : 7.5));
      alarmLedMatRef.current.emissiveIntensity = 0.15 + buzzVal * blink * 2.4;
    }
    if (darkLedMatRef.current) {
      darkLedMatRef.current.emissiveIntensity = 0.15 + darkVal * 2.1;
    }
    if (trenchBarMatRef.current) {
      trenchBarMatRef.current.emissiveIntensity = 0.35 + Math.max(motorVal, buzzVal * 0.6) * 1.45;
    }

    // Travelling 500ms telemetry & actuation signal pulses along jumper cables
    const updatePulse = (
      mesh: THREE.Mesh | null,
      curve: THREE.CatmullRomCurve3,
      speed: number,
      phase: number,
      activeStrength: number,
    ) => {
      if (!mesh) return;
      mesh.visible = activeStrength > 0.06;
      const u = (t * speed + phase) % 1;
      curve.getPointAt(u, tmpPos);
      mesh.position.copy(tmpPos);
      mesh.scale.setScalar((0.042 + 0.015 * Math.sin(u * Math.PI)) * activeStrength);
    };

    updatePulse(pulseDhtRef.current, dhtCurve, 0.72, 0.0, 1);
    updatePulse(pulseLdrRef.current, ldrCurve, 0.64, 0.35, 0.75 + darkVal * 0.35);
    updatePulse(pulseBridgeRef.current, bridgeCurve, 0.85, 0.18, 0.45 + Math.max(motorVal, buzzVal) * 0.7);
    updatePulse(pulseMotorRef.current, motorCurve, 1.05, 0.45, motorVal);
    updatePulse(pulseBuzzerRef.current, buzzerCurve, 1.15, 0.1, buzzVal);

    // Camera choreography + drag orbit
    const cp = smoothChapter.current;
    const dist = closeUp ? 7.9 : THREE.MathUtils.lerp(9.1, 8.1, Math.sin(cp * Math.PI));
    const theta = THREE.MathUtils.lerp(-0.46, 0.52, cp) + smoothYaw.current;
    const phi = THREE.MathUtils.clamp(THREE.MathUtils.lerp(0.82, 0.54, cp) + smoothPitch.current, 0.3, 1.16);
    camera.position.set(
      Math.sin(theta) * Math.sin(phi) * dist,
      Math.cos(phi) * dist + 0.32,
      Math.cos(theta) * Math.sin(phi) * dist,
    );
    camera.lookAt(0, 0.18, 0);

    if (benchRef.current) {
      benchRef.current.position.y = Math.sin(t * 0.7) * 0.022;
    }
  });

  const makeHandlers = (id: HardwareModuleSpec['id']) =>
    interactive
      ? {
          onPointerOver: (e: { stopPropagation: () => void }) => {
            e.stopPropagation();
            setHoveredId(id);
          },
          onPointerOut: () => setHoveredId((prev) => (prev === id ? null : prev)),
          onClick: (e: { stopPropagation: () => void }) => {
            e.stopPropagation();
            onSelectModule?.(id);
          },
        }
      : {};

  return (
    <group>
      <group ref={benchRef}>
        {/* Matte Obsidian Dual-Rail PCB Workbench Plinth */}
        <RoundedBox args={[6.3, 0.22, 4.4]} radius={0.035} smoothness={3} position={[0, 0, 0]} receiveShadow>
          <meshStandardMaterial
            color="#191714"
            bumpMap={basaltBump}
            bumpScale={0.014}
            roughnessMap={basaltBump}
            roughness={0.82}
            metalness={0.2}
          />
        </RoundedBox>
        <lineSegments geometry={plinthEdges}>
          <lineBasicMaterial color={palette.brass} transparent opacity={0.38} />
        </lineSegments>

        {/* Left 3.3V Logic Zone Pad & Right 9V Actuator Zone Pad */}
        <mesh position={[-1.55, 0.114, 0]} receiveShadow>
          <boxGeometry args={[2.72, 0.01, 3.92]} />
          <meshStandardMaterial color="#12110f" roughness={0.9} metalness={0.1} />
        </mesh>
        <mesh position={[1.55, 0.114, 0]} receiveShadow>
          <boxGeometry args={[2.72, 0.01, 3.92]} />
          <meshStandardMaterial color="#14120f" roughness={0.86} metalness={0.16} />
        </mesh>

        {/* Brushed Brass Electrical Isolation Trench (3.3V || 9V) */}
        <mesh position={[0, 0.125, 0]}>
          <boxGeometry args={[0.12, 0.028, 4.06]} />
          <meshStandardMaterial
            ref={trenchBarMatRef}
            color={palette.brass}
            emissive={palette.brass}
            emissiveIntensity={0.45}
            roughnessMap={brassRoughness}
            metalness={0.88}
            roughness={0.28}
            toneMapped={false}
          />
        </mesh>

        {/* 1. ESP32 NodeMCU-32S Microcontroller Board */}
        <group position={[-1.15, 0.14, 0.15]} {...makeHandlers('esp32')}>
          <RoundedBox args={[0.96, 0.08, 1.72]} radius={0.018} smoothness={2} position={[0, 0.05, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#23201c" roughness={0.74} metalness={0.24} />
          </RoundedBox>
          {/* RF Metallic Shield Can */}
          <RoundedBox args={[0.56, 0.11, 0.62]} radius={0.016} smoothness={2} position={[0, 0.135, -0.34]} castShadow>
            <meshStandardMaterial
              color={activeId === 'esp32' ? palette.brass : '#9e9588'}
              roughnessMap={brassRoughness}
              metalness={0.9}
              roughness={0.24}
            />
          </RoundedBox>
          {/* PCB Wi-Fi Antenna End */}
          <mesh position={[0, 0.095, -0.76]}>
            <boxGeometry args={[0.48, 0.018, 0.18]} />
            <meshStandardMaterial color={palette.brass} metalness={0.85} roughness={0.28} />
          </mesh>
          {/* Dual Brass GPIO Pin Header Rails */}
          {[-0.41, 0.41].map((px, i) => (
            <mesh key={i} position={[px, 0.11, 0.06]}>
              <boxGeometry args={[0.06, 0.08, 1.48]} />
              <meshStandardMaterial color={palette.brass} roughnessMap={brassRoughness} metalness={0.88} roughness={0.26} />
            </mesh>
          ))}
          {/* USB Port Bevel */}
          <mesh position={[0, 0.11, 0.82]} castShadow>
            <boxGeometry args={[0.28, 0.09, 0.16]} />
            <meshStandardMaterial color="#b4aa9a" metalness={0.86} roughness={0.25} />
          </mesh>
          {/* Live Telemetry Status LED */}
          <mesh position={[0.24, 0.105, 0.56]}>
            <cylinderGeometry args={[0.036, 0.036, 0.03, 12]} />
            <meshStandardMaterial color={palette.brass} emissive={palette.brass} emissiveIntensity={1.55} toneMapped={false} />
          </mesh>
          {activeId === 'esp32' && (
            <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.98, 1.04, 36]} />
              <meshBasicMaterial color={palette.brass} transparent opacity={0.82} side={THREE.DoubleSide} toneMapped={false} />
            </mesh>
          )}
        </group>

        {/* 2. DHT11 Temperature & Humidity Sensor */}
        <group position={[-2.18, 0.14, -1.05]} {...makeHandlers('dht11')}>
          <RoundedBox args={[0.48, 0.44, 0.34]} radius={0.025} smoothness={2} position={[0, 0.25, 0]} castShadow>
            <meshStandardMaterial
              color={activeId === 'dht11' ? palette.brass : '#6f675b'}
              bumpMap={basaltBump}
              bumpScale={0.01}
              roughness={0.55}
              metalness={activeId === 'dht11' ? 0.72 : 0.22}
            />
          </RoundedBox>
          {/* Perforated Vent Louvers */}
          {[-0.1, 0, 0.1].map((vy, i) => (
            <mesh key={i} position={[0, 0.25 + vy, 0.175]}>
              <boxGeometry args={[0.32, 0.035, 0.018]} />
              <meshStandardMaterial color="#181613" roughness={0.9} />
            </mesh>
          ))}
          {/* Brass Sensor Legs */}
          {[-0.12, 0, 0.12].map((lx, i) => (
            <mesh key={i} position={[lx, 0.04, 0]}>
              <cylinderGeometry args={[0.016, 0.016, 0.09, 8]} />
              <meshStandardMaterial color={palette.brass} metalness={0.88} roughness={0.28} />
            </mesh>
          ))}
          {activeId === 'dht11' && (
            <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.38, 0.44, 28]} />
              <meshBasicMaterial color={palette.brass} transparent opacity={0.85} side={THREE.DoubleSide} toneMapped={false} />
            </mesh>
          )}
        </group>

        {/* 3. LDR Photoresistor + Ambient Lighting LED */}
        <group position={[-2.12, 0.14, 1.25]} {...makeHandlers('ldr')}>
          {/* Ceramic Carrier Base */}
          <RoundedBox args={[0.56, 0.08, 0.52]} radius={0.015} smoothness={2} position={[0, 0.04, 0]} castShadow>
            <meshStandardMaterial color="#2a2621" roughness={0.75} metalness={0.22} />
          </RoundedBox>
          {/* Photoresistor Optical Head */}
          <mesh position={[-0.08, 0.16, 0]} castShadow>
            <cylinderGeometry args={[0.15, 0.15, 0.14, 20]} />
            <meshStandardMaterial
              color={activeId === 'ldr' ? palette.brass : '#8d8373'}
              roughnessMap={brassRoughness}
              metalness={0.45}
              roughness={0.38}
            />
          </mesh>
          <mesh position={[-0.08, 0.235, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.05, 0.11, 18]} />
            <meshStandardMaterial color={palette.brass} metalness={0.86} roughness={0.25} />
          </mesh>
          {/* Classroom Lighting Indicator LED (reacts to Dark Mode) */}
          <mesh position={[0.18, 0.14, 0]}>
            <sphereGeometry args={[0.068, 16, 16]} />
            <meshStandardMaterial
              ref={darkLedMatRef}
              color="#f3d194"
              emissive="#f3d194"
              emissiveIntensity={0.2}
              toneMapped={false}
            />
          </mesh>
          {activeId === 'ldr' && (
            <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.42, 0.48, 28]} />
              <meshBasicMaterial color={palette.brass} transparent opacity={0.85} side={THREE.DoubleSide} toneMapped={false} />
            </mesh>
          )}
        </group>

        {/* 4. L293D Dual H-Bridge Motor Driver IC + Decoupling Caps */}
        <group position={[0.42, 0.14, 0.12]} {...makeHandlers('l293d')}>
          <RoundedBox args={[0.56, 0.16, 1.18]} radius={0.018} smoothness={2} position={[0, 0.11, 0]} castShadow>
            <meshStandardMaterial
              color={activeId === 'l293d' ? '#463b2b' : '#24211d'}
              roughness={0.56}
              metalness={0.32}
            />
          </RoundedBox>
          {/* Metallic DIP Pin Rows */}
          {[-0.31, 0.31].map((px, side) =>
            Array.from({ length: 8 }).map((_, idx) => (
              <mesh key={`${side}-${idx}`} position={[px, 0.06, -0.45 + idx * 0.128]}>
                <boxGeometry args={[0.06, 0.09, 0.036]} />
                <meshStandardMaterial color={palette.brass} metalness={0.9} roughness={0.24} />
              </mesh>
            )),
          )}
          {/* Two 100uF Electrolytic Decoupling Capacitors */}
          {[-0.78, 0.78].map((cz, i) => (
            <group key={i} position={[0, 0.14, cz]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.11, 0.11, 0.26, 16]} />
                <meshStandardMaterial color="#3c3730" roughness={0.48} metalness={0.45} />
              </mesh>
              <mesh position={[0, 0.134, 0]}>
                <cylinderGeometry args={[0.095, 0.095, 0.012, 16]} />
                <meshStandardMaterial color={palette.brass} metalness={0.88} roughness={0.26} />
              </mesh>
            </group>
          ))}
          {activeId === 'l293d' && (
            <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.88, 0.94, 36]} />
              <meshBasicMaterial color={palette.brass} transparent opacity={0.85} side={THREE.DoubleSide} toneMapped={false} />
            </mesh>
          )}
        </group>

        {/* 5. 9V DC Ventilation Motor & 6-Blade Exhaust Impeller */}
        <group position={[1.92, 0.14, -0.82]} {...makeHandlers('motor')}>
          {/* Stator Housing */}
          <mesh position={[0, 0.26, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.42, 0.46, 0.52, 24]} />
            <meshStandardMaterial
              color={activeId === 'motor' || stateSpec.motorOn ? '#6e5838' : '#3a352f'}
              roughnessMap={brassRoughness}
              metalness={0.72}
              roughness={0.34}
            />
          </mesh>
          {/* Brass Collar Ring */}
          <mesh position={[0, 0.52, 0]}>
            <torusGeometry args={[0.42, 0.032, 12, 32]} />
            <meshStandardMaterial color={palette.brass} metalness={0.9} roughness={0.22} />
          </mesh>
          {/* Spinning Rotor Hub & 6 Angled Impeller Blades */}
          <group ref={fanRotorRef} position={[0, 0.56, 0]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.14, 0.16, 0.12, 16]} />
              <meshStandardMaterial color={palette.brass} roughnessMap={brassRoughness} metalness={0.9} roughness={0.24} />
            </mesh>
            {Array.from({ length: 6 }).map((_, idx) => {
              const angle = (idx / 6) * Math.PI * 2;
              return (
                <group key={idx} rotation={[0, angle, 0]}>
                  <mesh position={[0.31, 0.01, 0]} rotation={[0.42, 0, 0]} castShadow>
                    <boxGeometry args={[0.44, 0.024, 0.13]} />
                    <meshStandardMaterial
                      color={stateSpec.motorOn ? '#e8c488' : palette.stone}
                      roughness={0.36}
                      metalness={0.58}
                    />
                  </mesh>
                </group>
              );
            })}
          </group>
          {/* Subtle Rising Exhaust Airflow Ring */}
          <mesh ref={motorRingRef} position={[0, 0.72, 0]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
            <ringGeometry args={[0.45, 0.5, 32]} />
            <meshBasicMaterial color="#e8c488" transparent opacity={0} side={THREE.DoubleSide} toneMapped={false} />
          </mesh>
          {activeId === 'motor' && (
            <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.62, 0.68, 32]} />
              <meshBasicMaterial color={palette.brass} transparent opacity={0.85} side={THREE.DoubleSide} toneMapped={false} />
            </mesh>
          )}
        </group>

        {/* 6. Piezoelectric Safety Buzzer + Alarm LED */}
        <group position={[1.82, 0.14, 1.18]} {...makeHandlers('buzzer')}>
          <mesh position={[0, 0.2, 0]} castShadow>
            <cylinderGeometry args={[0.34, 0.36, 0.38, 24]} />
            <meshStandardMaterial
              color={activeId === 'buzzer' ? '#493c2a' : '#25221e'}
              roughness={0.55}
              metalness={0.35}
            />
          </mesh>
          {/* Acoustic Emitter Port */}
          <mesh position={[0, 0.395, 0]}>
            <cylinderGeometry args={[0.11, 0.11, 0.02, 18]} />
            <meshStandardMaterial
              color={palette.brass}
              emissive={palette.brass}
              emissiveIntensity={stateSpec.buzzerOn ? 1.8 : 0.25}
              metalness={0.88}
              roughness={0.22}
              toneMapped={false}
            />
          </mesh>
          {/* Alarm LED Beside Buzzer */}
          <mesh position={[-0.46, 0.12, 0.16]}>
            <sphereGeometry args={[0.075, 16, 16]} />
            <meshStandardMaterial
              ref={alarmLedMatRef}
              color="#f2b961"
              emissive="#f2b961"
              emissiveIntensity={0.2}
              toneMapped={false}
            />
          </mesh>
          {/* Expanding Acoustic Waves */}
          <mesh ref={buzzerWaveARef} position={[0, 0.44, 0]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
            <ringGeometry args={[0.36, 0.41, 36]} />
            <meshBasicMaterial color="#e8b86d" transparent opacity={0} side={THREE.DoubleSide} toneMapped={false} />
          </mesh>
          <mesh ref={buzzerWaveBRef} position={[0, 0.44, 0]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
            <ringGeometry args={[0.36, 0.41, 36]} />
            <meshBasicMaterial color="#e8b86d" transparent opacity={0} side={THREE.DoubleSide} toneMapped={false} />
          </mesh>
          {activeId === 'buzzer' && (
            <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.52, 0.58, 32]} />
              <meshBasicMaterial color={palette.brass} transparent opacity={0.85} side={THREE.DoubleSide} toneMapped={false} />
            </mesh>
          )}
        </group>

        {/* Curved 3D Jumper Wiring Harness */}
        {[dhtTube, ldrTube, bridgeTube, motorTube, buzzerTube].map((geo, idx) => (
          <mesh key={idx} geometry={geo}>
            <meshStandardMaterial
              color={idx >= 2 ? palette.brass : '#8a8072'}
              metalness={0.75}
              roughness={0.34}
              transparent
              opacity={0.78}
            />
          </mesh>
        ))}

        {/* Animated Data & Power Signal Pulses */}
        {[pulseDhtRef, pulseLdrRef, pulseBridgeRef, pulseMotorRef, pulseBuzzerRef].map((refObj, idx) => (
          <mesh key={idx} ref={refObj} visible={false}>
            <sphereGeometry args={[1, 12, 12]} />
            <meshBasicMaterial color="#ffe0a6" toneMapped={false} />
          </mesh>
        ))}

        {/* 3D-Projected Telemetry Pill on Hovered/Selected Module */}
        {interactive && activeModule && (
          <Html
            position={[
              activeModule.position[0],
              activeModule.position[1] + activeModule.pillOffsetY,
              activeModule.position[2],
            ]}
            center
            distanceFactor={8.0}
            style={{ pointerEvents: 'none' }}
          >
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '3px 8px',
                background: 'rgba(12, 12, 11, 0.92)',
                border: '1px solid #c49a5d',
                color: '#ded7c9',
                fontFamily: "'IBM Plex Mono', monospace",
                fontSize: '10px',
                letterSpacing: '0.08em',
                whiteSpace: 'nowrap',
              }}
            >
              <span>{activeModule.name}</span>
              <span style={{ color: '#c49a5d' }}>// {activeModule.rail}</span>
            </div>
          </Html>
        )}
      </group>

      {!lightweight ? (
        <ContactShadows frames={1} resolution={256} position={[0, -0.14, 0]} opacity={0.58} scale={11} blur={2.2} far={3} color="#050504" />
      ) : (
        <mesh position={[0, -0.14, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[4.2, 28]} />
          <meshBasicMaterial color="#050504" transparent opacity={0.46} depthWrite={false} />
        </mesh>
      )}
      <gridHelper args={[26, 26, '#463f35', '#1d1a16']} position={[0, -0.82, 0]} />
    </group>
  );
}

export default function SmartClassroomScene3D({
  hardwareState = 'ventilation',
  darkMode = false,
  chapterProgress = 0,
  selectedModule = null,
  interactive = false,
  closeUp = false,
  paused = false,
  onSelectModule,
  onReady,
  fallback = null,
}: SmartClassroomScene3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [settled, setSettled] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const handleReady = () => {
    onReady?.();
    window.setTimeout(() => setSettled(true), 160);
  };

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
            dragOrbit.current.yaw = THREE.MathUtils.clamp(dragOrbit.current.yaw - dx * 0.008, -1.2, 1.2);
            dragOrbit.current.pitch = THREE.MathUtils.clamp(dragOrbit.current.pitch - dy * 0.005, -0.35, 0.38);
          } else {
            const bounds = e.currentTarget.getBoundingClientRect();
            if (!bounds.width || !bounds.height) return;
            const nx = ((e.clientX - bounds.left) / bounds.width) * 2 - 1;
            const ny = 1 - ((e.clientY - bounds.top) / bounds.height) * 2;
            dragOrbit.current.yaw = nx * 0.24;
            dragOrbit.current.pitch = -ny * 0.12;
          }
        }}
        onPointerUp={() => {
          dragging.current.active = false;
        }}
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
          shadows
          dpr={interactive ? [1, 1.75] : [1, 1.5]}
          camera={{ position: [-3.8, 5.6, 6.8], fov: 33, near: 0.1, far: 48 }}
          gl={{
            antialias: true,
            alpha: false,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.06,
          }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
              setContextLost(true);
            });
          }}
        >
          <color attach="background" args={['#11100e']} />
          <fogExp2 attach="fog" args={['#11100e', 0.044]} />

          <ambientLight intensity={darkMode ? 0.16 : 0.28} color="#ded7c9" />
          <directionalLight position={[6, 9, 5]} intensity={darkMode ? 1.55 : 2.25} color="#f5e6cf" castShadow />
          <directionalLight position={[-6, 4, -5]} intensity={darkMode ? 0.72 : 1.05} color="#a9b5c4" />

          <Environment resolution={interactive ? 256 : 128} frames={1}>
            <Lightformer form="rect" intensity={2.3} color="#f5e6cf" position={[0, 7, 2]} scale={[9, 2.5, 1]} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={2.9} color="#d8a863" position={[6, 2, 3]} scale={[3, 7, 1]} target={[0, 0, 0]} />
            <Lightformer form="rect" intensity={1.4} color="#c2cbd6" position={[-6, 2, -2]} scale={[3.5, 6, 1]} target={[0, 0, 0]} />
          </Environment>

          <Suspense fallback={null}>
            <SmartClassroomBench
              hardwareState={hardwareState}
              darkMode={darkMode}
              chapterProgress={chapterProgress}
              selectedModule={selectedModule}
              interactive={interactive}
              closeUp={closeUp}
              dragOrbit={dragOrbit}
              onSelectModule={onSelectModule}
              onReady={handleReady}
            />
          </Suspense>

          <EffectComposer multisampling={0}>
            <Bloom mipmapBlur luminanceThreshold={1.06} luminanceSmoothing={0.26} intensity={0.56} />
            <Noise opacity={0.022} />
            <Vignette eskil={false} offset={0.22} darkness={0.54} />
          </EffectComposer>
        </Canvas>
      </div>
    </SceneErrorBoundary>
  );
}
