import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { scrollStore } from '../scrollStore';
import { computeTowerPhase } from './ObsidianTower';

/**
 * Igloo-inspired Exterior-to-Interior Architectural Camera Rail:
 * - Phase 1 (Hero): Dramatic low-angle exterior view of the Obsidian Tower rising
 *   out of dark volcanic basalt terrain, with free drag-to-orbit around the monument.
 * - Phase 2 (Scroll Dive): Smoothly ascends and arcs straight DOWN through the
 *   glowing brass Crown Oculus into the tower shaft.
 * - Phase 3 (Interior Descent): Glides vertically down the 22m brutalist cathedral
 *   shaft through Floor 03 (#about) -> Floor 02 (#work) -> Ground Exit Vault (#contact).
 */
export function CameraRig() {
  const { camera, size } = useThree();
  const isNarrow = size.width < 820;

  const {
    extPosCurve,
    extLookCurve,
    intPosCurve,
    intLookCurve,
  } = useMemo(() => {
    // EXTERIOR CURVE: Low Hero framing -> Soar up toward summit -> Dive straight into Crown Oculus (0, 7.2, 0)
    const extPos = new THREE.CatmullRomCurve3(
      isNarrow
        ? [
            new THREE.Vector3(1.8, 3.3, 18.2),
            new THREE.Vector3(0.9, 6.4, 9.8),
            new THREE.Vector3(0.2, 9.2, 3.6),
            new THREE.Vector3(0.0, 7.55, 0.28),
          ]
        : [
            new THREE.Vector3(3.8, 3.35, 17.6),  // Hero: generous sky headroom for glowing Crown Oculus + volcanic peaks
            new THREE.Vector3(1.4, 6.8, 8.8),    // Ascending toward summit buttresses
            new THREE.Vector3(0.25, 9.6, 3.1),   // Banking over the glowing brass crown oculus
            new THREE.Vector3(0.0, 7.45, 0.22),  // Diving straight into the open crown portal
          ],
      false,
      'catmullrom',
      0.5,
    );

    const extLook = new THREE.CatmullRomCurve3(
      isNarrow
        ? [
            new THREE.Vector3(0.0, 3.2, 0.0),
            new THREE.Vector3(0.0, 4.4, 0.0),
            new THREE.Vector3(0.0, 5.4, 0.0),
            new THREE.Vector3(0.0, 2.2, 0.0),
          ]
        : [
            new THREE.Vector3(-2.55, 3.65, 0.0), // Offsets Tower cleanly onto right stage with crown headroom
            new THREE.Vector3(-0.85, 4.7, 0.0),
            new THREE.Vector3(0.0, 5.6, 0.0),
            new THREE.Vector3(0.0, 2.0, 0.0),    // Looking down inside the open crown throat
          ],
      false,
      'catmullrom',
      0.5,
    );

    // INTERIOR CURVE: Emerge beneath Crown Oculus (y=0) -> Floor 03 (#about) -> Floor 02 (#work) -> Ground Exit Vault (#contact, y=-19.6)
    const intPos = new THREE.CatmullRomCurve3(
      isNarrow
        ? [
            new THREE.Vector3(0.0, -1.6, 2.6),
            new THREE.Vector3(0.0, -4.1, 3.1),
            new THREE.Vector3(0.35, -10.8, 2.8),
            new THREE.Vector3(-0.3, -16.4, 2.8),
            new THREE.Vector3(0.0, -19.55, 3.1),
          ]
        : [
            new THREE.Vector3(-0.4, -2.2, 3.2),   // Entering beneath the glowing top Crown Oculus
            new THREE.Vector3(-1.35, -4.6, 3.6),  // Floor 03 (#about): wide chamber angle looking up to Crown Oculus skylight
            new THREE.Vector3(0.55, -10.8, 3.2),  // Floor 02 (#work upper): gliding past mezzanine ribs
            new THREE.Vector3(-0.45, -16.4, 3.2), // Floor 02 (#work lower): descending toward ground vault
            new THREE.Vector3(0.0, -19.55, 3.2),  // Floor 01 (#contact): framed squarely on glowing brass Exit Archway
          ],
      false,
      'catmullrom',
      0.5,
    );

    const intLook = new THREE.CatmullRomCurve3(
      isNarrow
        ? [
            new THREE.Vector3(0.0, -3.2, -3.0),
            new THREE.Vector3(0.0, -4.3, -3.5),
            new THREE.Vector3(0.0, -11.4, -3.5),
            new THREE.Vector3(0.0, -17.2, -3.8),
            new THREE.Vector3(0.0, -19.75, -4.7),
          ]
        : [
            new THREE.Vector3(0.85, -1.8, -2.4),
            new THREE.Vector3(1.25, -2.05, -2.2), // Tilts slightly up into the soaring fluted shaft & Crown Oculus beam
            new THREE.Vector3(0.0, -11.2, -3.6),
            new THREE.Vector3(0.0, -17.0, -3.8),
            new THREE.Vector3(0.0, -19.65, -4.75), // Centered squarely on the warm Ground Exit Doorway
          ],
      false,
      'catmullrom',
      0.5,
    );

    return {
      extPosCurve: extPos,
      extLookCurve: extLook,
      intPosCurve: intPos,
      intLookCurve: intLook,
    };
  }, [isNarrow]);

  const smoothDive = useRef(0);
  const smoothInterior = useRef(0);
  const wasInside = useRef(false);
  const smoothLook = useRef(new THREE.Vector3(isNarrow ? 0 : -2.45, 3.35, 0));
  const targetPos = useRef(new THREE.Vector3());
  const targetLook = useRef(new THREE.Vector3());
  const pointerSmooth = useRef(new THREE.Vector2());
  const orbitSmooth = useRef(new THREE.Vector2());
  const flyIn = useRef(scrollStore.entered ? 1 : 0);

  useFrame((_state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const { inside, diveT, interiorT } = computeTowerPhase(scrollStore.scrollY, scrollStore.progress);

    // Smooth entrance pullback out of volcanic mist when preloader clears
    const targetFly = scrollStore.entered ? 1 : 0;
    flyIn.current = THREE.MathUtils.damp(flyIn.current, targetFly, 2.6, delta);
    const flyOffset = 1 - flyIn.current;

    smoothDive.current = THREE.MathUtils.damp(smoothDive.current, diveT, 5.4, delta);
    smoothInterior.current = THREE.MathUtils.damp(smoothInterior.current, interiorT, 5.4, delta);
    pointerSmooth.current.x = THREE.MathUtils.damp(pointerSmooth.current.x, scrollStore.pointerX, 4.5, delta);
    pointerSmooth.current.y = THREE.MathUtils.damp(pointerSmooth.current.y, scrollStore.pointerY, 4.5, delta);
    orbitSmooth.current.x = THREE.MathUtils.damp(orbitSmooth.current.x, scrollStore.heroOrbitYaw, 4.5, delta);
    orbitSmooth.current.y = THREE.MathUtils.damp(orbitSmooth.current.y, scrollStore.heroOrbitPitch, 4.5, delta);

    if (!inside) {
      extPosCurve.getPointAt(THREE.MathUtils.clamp(smoothDive.current, 0, 1), targetPos.current);
      extLookCurve.getPointAt(THREE.MathUtils.clamp(smoothDive.current, 0, 1), targetLook.current);

      // Interactive drag-orbit around the exterior Tower (fades smoothly to 0 as you dive into the crown!)
      const orbitWeight = 1 - THREE.MathUtils.smoothstep(smoothDive.current, 0.05, 0.55);
      if (orbitWeight > 0.001) {
        const yaw = orbitSmooth.current.x * 0.72 * orbitWeight;
        const cosY = Math.cos(yaw);
        const sinY = Math.sin(yaw);
        const ox = targetPos.current.x;
        const oz = targetPos.current.z;
        targetPos.current.x = ox * cosY + oz * sinY;
        targetPos.current.z = -ox * sinY + oz * cosY;
        targetPos.current.y += orbitSmooth.current.y * 2.4 * orbitWeight;
      }

      const parallaxScale = isNarrow ? 0.25 : 0.75;
      targetPos.current.x += pointerSmooth.current.x * parallaxScale * orbitWeight;
      targetPos.current.y += pointerSmooth.current.y * (parallaxScale * 0.45) * orbitWeight + flyOffset * 1.4;
      targetPos.current.z += flyOffset * 6.5;
    } else {
      intPosCurve.getPointAt(THREE.MathUtils.clamp(smoothInterior.current, 0, 1), targetPos.current);
      intLookCurve.getPointAt(THREE.MathUtils.clamp(smoothInterior.current, 0, 1), targetLook.current);

      const parallaxScale = isNarrow ? 0.14 : 0.38;
      targetPos.current.x += pointerSmooth.current.x * parallaxScale;
      targetPos.current.y += pointerSmooth.current.y * (parallaxScale * 0.5);
    }

    // Instant snap at the exact masked dark crown threshold so the camera never streaks through solid rock!
    if (inside !== wasInside.current) {
      wasInside.current = inside;
      camera.position.copy(targetPos.current);
      smoothLook.current.copy(targetLook.current);
    } else {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, targetPos.current.x, 6.2, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, targetPos.current.y, 6.2, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, targetPos.current.z, 6.2, delta);

      smoothLook.current.x = THREE.MathUtils.damp(smoothLook.current.x, targetLook.current.x, 6.2, delta);
      smoothLook.current.y = THREE.MathUtils.damp(smoothLook.current.y, targetLook.current.y, 6.2, delta);
      smoothLook.current.z = THREE.MathUtils.damp(smoothLook.current.z, targetLook.current.z, 6.2, delta);
    }

    camera.lookAt(smoothLook.current);

    if (camera instanceof THREE.PerspectiveCamera) {
      const baseFov = inside ? (isNarrow ? 56 : 52) : (isNarrow ? 44 : 36);
      const desiredFov = baseFov + Math.abs(scrollStore.smoothVelocity) * 2.2;
      camera.fov = THREE.MathUtils.damp(camera.fov, desiredFov, 5, delta);
      camera.updateProjectionMatrix();
    }
  });

  return null;
}
