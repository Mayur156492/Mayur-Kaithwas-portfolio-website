import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { scrollStore } from '../scrollStore';

/**
 * Scroll-driven CatmullRomCurve3 camera rail with Aristide-style damped
 * velocity breathing and pointer parallax.
 */
export function CameraRig() {
  const { camera, size } = useThree();
  const isNarrow = size.width < 820;

  const { posCurve, lookCurve } = useMemo(() => {
    const pos = new THREE.CatmullRomCurve3(
      isNarrow
        ? [
            new THREE.Vector3(0.0, 0.4, 9.8),
            new THREE.Vector3(-0.7, 1.4, 8.6),
            new THREE.Vector3(0.8, 0.5, 9.4),
            new THREE.Vector3(-0.5, -0.4, 10.6),
            new THREE.Vector3(0.0, 0.2, 11.4),
          ]
        : [
            new THREE.Vector3(-0.35, 0.35, 8.3),   // Hero: monolith framed heroically on right-center
            new THREE.Vector3(-2.1, 1.65, 7.1),    // About: oblique elevated exploded view
            new THREE.Vector3(1.5, 0.55, 8.6),     // Selected Work: deep architectural backdrop
            new THREE.Vector3(-1.1, -0.55, 9.6),   // Project Index: low monumental angle
            new THREE.Vector3(0.0, 0.15, 10.4),    // Contact Footer: calm centered distance
          ],
      false,
      'catmullrom',
      0.5,
    );

    const look = new THREE.CatmullRomCurve3(
      isNarrow
        ? [
            new THREE.Vector3(0.0, -0.1, 0),
            new THREE.Vector3(0.0, 0.2, 0),
            new THREE.Vector3(0.0, -0.2, 0),
            new THREE.Vector3(0.0, -0.35, 0),
            new THREE.Vector3(0.0, 0.0, 0),
          ]
        : [
            new THREE.Vector3(-0.95, 0.05, 0),     // Offsets monolith right so left H1 breathes
            new THREE.Vector3(0.45, 0.15, 0),      // Shifts monolith subtly behind about layout
            new THREE.Vector3(0.0, -0.15, -0.4),
            new THREE.Vector3(0.2, -0.2, -0.4),
            new THREE.Vector3(0.0, 0.15, 0),
          ],
      false,
      'catmullrom',
      0.5,
    );

    return { posCurve: pos, lookCurve: look };
  }, [isNarrow]);

  const smoothProgress = useRef(0);
  const smoothLook = useRef(new THREE.Vector3(-0.95, 0.05, 0));
  const targetPos = useRef(new THREE.Vector3());
  const targetLook = useRef(new THREE.Vector3());
  const pointerSmooth = useRef(new THREE.Vector2());

  useFrame((_state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = THREE.MathUtils.clamp(scrollStore.progress, 0, 1);

    smoothProgress.current = THREE.MathUtils.damp(smoothProgress.current, t, 5.2, delta);
    pointerSmooth.current.x = THREE.MathUtils.damp(pointerSmooth.current.x, scrollStore.pointerX, 4.5, delta);
    pointerSmooth.current.y = THREE.MathUtils.damp(pointerSmooth.current.y, scrollStore.pointerY, 4.5, delta);

    posCurve.getPointAt(smoothProgress.current, targetPos.current);
    lookCurve.getPointAt(smoothProgress.current, targetLook.current);

    // Subtle pointer parallax + Aristide velocity depth push
    const parallaxScale = isNarrow ? 0.22 : 0.62;
    const velocityPush = scrollStore.smoothVelocity * 0.45;
    targetPos.current.x += pointerSmooth.current.x * parallaxScale;
    targetPos.current.y += pointerSmooth.current.y * (parallaxScale * 0.55);
    targetPos.current.z += Math.abs(velocityPush) * 0.55;

    camera.position.x = THREE.MathUtils.damp(camera.position.x, targetPos.current.x, 5.5, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetPos.current.y, 5.5, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetPos.current.z, 5.5, delta);

    smoothLook.current.x = THREE.MathUtils.damp(smoothLook.current.x, targetLook.current.x, 5.5, delta);
    smoothLook.current.y = THREE.MathUtils.damp(smoothLook.current.y, targetLook.current.y, 5.5, delta);
    smoothLook.current.z = THREE.MathUtils.damp(smoothLook.current.z, targetLook.current.z, 5.5, delta);

    camera.lookAt(smoothLook.current);

    if (camera instanceof THREE.PerspectiveCamera) {
      const desiredFov = (isNarrow ? 42 : 34) + Math.abs(scrollStore.smoothVelocity) * 2.4;
      camera.fov = THREE.MathUtils.damp(camera.fov, desiredFov, 5, delta);
      camera.updateProjectionMatrix();
    }
  });

  return null;
}
