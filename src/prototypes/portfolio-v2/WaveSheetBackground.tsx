/*!
 * Continuous surface adapted from Vengeance UI's Wave Grid Background.
 * https://www.vengenceui.com/components/wave-grid-background
 *
 * MIT License
 *
 * Copyright (c) 2025-2026 Ashutoshx7
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
import { useEffect, useRef } from 'react';
import * as THREE from 'three';

const rippleCount = 10;
const rippleLifetime = 3.3;

const vertexShader = /* glsl */ `
  uniform vec2 surfaceSize;
  uniform float time;
  uniform vec4 ripples[${rippleCount}];
  varying vec2 surfaceSlope;
  varying vec2 sheetPosition;

  void main() {
    sheetPosition = position.xy;
    vec2 point = position.xy * surfaceSize * 0.5;
    vec2 broadFold = vec2(0.78, 0.46);
    vec2 crossFold = vec2(-0.30, 0.91);
    float broadPhase = dot(point, broadFold) + time * 0.25;
    float crossPhase = dot(point, crossFold) - time * 0.19;
    float height = 0.22 * sin(broadPhase) + 0.11 * sin(crossPhase);
    surfaceSlope = 0.22 * cos(broadPhase) * broadFold + 0.11 * cos(crossPhase) * crossFold;

    for (int i = 0; i < ${rippleCount}; i++) {
      vec4 ripple = ripples[i];
      float age = time - ripple.z;
      if (ripple.w == 0.0 || age < 0.0 || age >= ${rippleLifetime}) continue;

      vec2 offset = point - ripple.xy;
      float distanceToCenter = length(offset);
      float ring = distanceToCenter - age * 3.3;
      float envelope = exp(-0.52 * ring * ring) * exp(-1.05 * age);
      envelope *= (1.0 - smoothstep(2.5, ${rippleLifetime}, age)) * ripple.w;
      float phase = ring * 2.0;

      height += envelope * cos(phase);
      // Differentiate the wave profile so lighting follows the smooth bend.
      vec2 direction = offset / max(distanceToCenter, 0.001);
      surfaceSlope += direction * envelope * (-1.04 * ring * cos(phase) - 2.0 * sin(phase));
    }

    gl_Position = vec4(position.xy, height * 0.1, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 graphite;
  uniform vec3 highlight;
  varying vec2 surfaceSlope;
  varying vec2 sheetPosition;

  void main() {
    vec3 normal = normalize(vec3(-surfaceSlope, 1.0));
    vec3 light = normalize(vec3(-0.8, 0.65, 0.7));
    vec3 halfway = normalize(light + vec3(0.0, 0.0, 1.0));
    float diffuse = max(dot(normal, light), 0.0);
    float reflection = pow(max(dot(normal, halfway), 0.0), 10.0);
    float wash = 1.0 - smoothstep(0.1, 1.9, length(sheetPosition - vec2(0.40, 0.30)));
    float sheen = (0.07 + 0.16 * diffuse + 0.40 * reflection) * mix(0.68, 1.0, wash);

    gl_FragColor = vec4(mix(graphite, highlight, sheen), 1.0);
    #include <colorspace_fragment>
  }
`;

export default function WaveSheetBackground({ className }: { className: string }) {
  const wrapper = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const container = wrapper.current;
    const element = canvas.current;
    const pointerSurface = container?.parentElement;
    if (!container || !element || !pointerSurface || new URLSearchParams(location.search).has('schematic')) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: element, powerPreference: 'low-power' });
    } catch {
      return;
    }

    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const scene = new THREE.Scene();
    const camera = new THREE.Camera();
    const geometry = new THREE.PlaneGeometry(2, 2, 112, 92);
    const uniforms = {
      time: { value: 0 },
      surfaceSize: { value: new THREE.Vector2(10, 10) },
      ripples: { value: Array.from({ length: rippleCount }, () => new THREE.Vector4()) },
      graphite: { value: new THREE.Color('#171717') },
      highlight: { value: new THREE.Color('#8a8a8a') },
    };
    const material = new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, depthTest: false });
    const sheet = new THREE.Mesh(geometry, material);
    sheet.frustumCulled = false;
    scene.add(sheet);

    const resize = () => {
      const width = Math.max(1, container.clientWidth);
      const height = Math.max(1, container.clientHeight);
      const scale = 10 / Math.min(width, height);
      uniforms.surfaceSize.value.set(width * scale, height * scale);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      renderer.setSize(width, height, false);
    };
    resize();
    const sizeObserver = new ResizeObserver(resize);
    sizeObserver.observe(container);

    let nextRipple = 0;
    let idleRippleAt = 0.7;
    let lastPointerRippleAt = -1;
    const lastPoint = new THREE.Vector2(Infinity, Infinity);
    const pointer = new THREE.Vector2();
    const emitRipple = (x: number, y: number, strength: number) => {
      uniforms.ripples.value[nextRipple].set(x, y, uniforms.time.value, strength);
      nextRipple = (nextRipple + 1) % rippleCount;
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (motion.matches || event.pointerType === 'touch') return;
      const bounds = container.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;

      const { x: width, y: height } = uniforms.surfaceSize.value;
      pointer.set(
        ((event.clientX - bounds.left) / bounds.width - 0.5) * width,
        (0.5 - (event.clientY - bounds.top) / bounds.height) * height,
      );
      const time = uniforms.time.value;
      if (time - lastPointerRippleAt < 0.07 || pointer.distanceToSquared(lastPoint) < 0.36) return;

      emitRipple(pointer.x, pointer.y, 0.33);
      lastPoint.copy(pointer);
      lastPointerRippleAt = time;
      idleRippleAt = time + 2.8;
    };

    const handlePointerLeave = () => lastPoint.set(Infinity, Infinity);
    pointerSurface.addEventListener('pointermove', handlePointerMove, { passive: true });
    pointerSurface.addEventListener('pointerleave', handlePointerLeave);

    let previousFrame = performance.now();
    let visible = false;
    const frame = (now: number) => {
      uniforms.time.value += Math.max(0, Math.min((now - previousFrame) / 1000, 0.05));
      previousFrame = now;
      if (uniforms.time.value >= idleRippleAt) {
        const { x: width, y: height } = uniforms.surfaceSize.value;
        emitRipple((Math.random() - 0.5) * width * 0.75, (Math.random() - 0.5) * height * 0.75, 0.18);
        idleRippleAt = uniforms.time.value + 2.7;
      }
      renderer.render(scene, camera);
      if (!element.dataset.ready) element.dataset.ready = 'true';
    };

    const updateAnimation = () => {
      const useFallback = motion.matches || renderer.getContext().isContextLost();
      if (useFallback) delete element.dataset.ready;
      previousFrame = performance.now();
      renderer.setAnimationLoop(visible && !useFallback && !document.hidden ? frame : null);
    };
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      updateAnimation();
    });
    visibilityObserver.observe(container);
    motion.addEventListener('change', updateAnimation);
    document.addEventListener('visibilitychange', updateAnimation);
    element.addEventListener('webglcontextlost', updateAnimation);
    element.addEventListener('webglcontextrestored', updateAnimation);

    return () => {
      renderer.setAnimationLoop(null);
      delete element.dataset.ready;
      visibilityObserver.disconnect();
      sizeObserver.disconnect();
      pointerSurface.removeEventListener('pointermove', handlePointerMove);
      pointerSurface.removeEventListener('pointerleave', handlePointerLeave);
      motion.removeEventListener('change', updateAnimation);
      document.removeEventListener('visibilitychange', updateAnimation);
      element.removeEventListener('webglcontextlost', updateAnimation);
      element.removeEventListener('webglcontextrestored', updateAnimation);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div ref={wrapper} className={className} aria-hidden="true">
      <canvas ref={canvas} />
    </div>
  );
}
