import * as T from 'three';
import { changedNodes, connections, newConnection, nodes } from './network';
import { surfaceFragment, surfaceVertex } from './liquidSurface';
import { createLiquidSpill } from './liquidSpill';
import { palette } from './palette';

export function createScene(
  host: HTMLElement,
  onContextLost: () => void,
  exploration?: { onInspect: (node: number) => void },
  presentation?: { onFirstFrame: () => void; closeUp?: boolean },
) {
  const renderer = new T.WebGLRenderer({ alpha: true, powerPreference: 'low-power' });
  const spill = createLiquidSpill(renderer);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(33, 1, .1, 40);
  const world = new T.Group();
  scene.add(world, new T.HemisphereLight(palette.stone, palette.charcoal, 2.4));
  const key = new T.DirectionalLight(palette.stone, 2.8);
  key.position.set(-3, 6, 3);
  scene.add(key);
  const floor = exploration && new T.GridHelper(84, 84, palette.metal, palette.mutedInk);
  if (floor) {
    floor.position.y = -1.35;
    floor.material.transparent = true;
    floor.material.opacity = .25;
    scene.add(floor);
    scene.fog = new T.FogExp2(palette.black, .043);
  }
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.append(renderer.domElement);

  const neutral = new T.Color(palette.metal);
  const accent = new T.Color(palette.brass);
  const inspectionColor = new T.Color(palette.stone);
  const waves = Array.from({ length: 8 }, () => new T.Vector4(0, 0, -10, 0));
  const headings = waves.map(() => new T.Vector2());
  const uniforms = {
    waves: { value: waves }, headings: { value: headings }, time: { value: 0 }, layer: { value: .66 },
    ink: { value: new T.Color(palette.charcoal) }, paper: { value: new T.Color(palette.stone) },
    accent: { value: accent },
  };
  const glassGeo = new T.PlaneGeometry(6.45, 4.15);
  const outlineGeo = new T.EdgesGeometry(glassGeo);
  const outlineMat = new T.LineBasicMaterial({ color: palette.inset, transparent: true, opacity: .56 });
  const top = new T.Mesh(glassGeo, new T.ShaderMaterial({
    uniforms, vertexShader: surfaceVertex, fragmentShader: surfaceFragment,
    transparent: true, depthWrite: false, side: T.DoubleSide,
  }));
  top.rotation.x = -Math.PI / 2;
  top.position.y = .34;
  const lower = new T.Mesh(glassGeo, top.material.clone());
  lower.material.uniforms = { ...uniforms, layer: { value: .47 } };
  lower.rotation.copy(top.rotation);
  lower.position.y = -.57;
  for (const panel of [lower, top]) {
    panel.add(new T.LineSegments(outlineGeo, outlineMat));
    world.add(panel);
  }

  const nodeGeo = new T.BoxGeometry(.36, .23, .34);
  const edgeGeo = new T.CylinderGeometry(.018, .018, 1, 5);
  const points = nodes.map(([x, z, layer]) => new T.Vector3(x, layer ? .51 : -.4, z));
  const blocks = points.map(point => {
    const block = new T.Mesh(nodeGeo, new T.MeshStandardMaterial({ color: neutral, roughness: .4 }));
    block.position.copy(point);
    world.add(block);
    return block;
  });
  const edges = connections.map(([a, b]) => {
    const vector = points[b].clone().sub(points[a]);
    const edge = new T.Mesh(edgeGeo, new T.MeshStandardMaterial({ color: neutral, roughness: .59 }));
    edge.position.copy(points[a]).lerp(points[b], .5);
    edge.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), vector.clone().normalize());
    edge.scale.y = vector.length();
    world.add(edge);
    return edge;
  });

  const born = performance.now();
  let frame = 0;
  let progress = 0;
  let scrollTarget = 0;
  let selected = 0;
  let blend = 0;
  let inspected: number | null = null;
  let lastTime = born;
  let lastWave = -1;
  let lastStroke = -1;
  let slot = 0;
  let visible = true;
  let disposed = false;
  let firstFrame = true;
  let sized = false;
  let waveUntil = 0;
  const ray = new T.Raycaster();
  const pointer = new T.Vector2();
  const previousPointer = new T.Vector2();
  const orbit = new T.Vector2();
  const orbitTarget = new T.Vector2();
  const hit = new T.Vector3();
  const previousHit = new T.Vector3();
  const plane = new T.Plane(new T.Vector3(0, 1, 0), -.34);
  const elapsed = () => (performance.now() - born) / 1000;

  function render(now: number) {
    frame = 0;
    if (!sized) return;
    const seconds = (now - born) / 1000;
    const delta = Math.min(.05, (now - lastTime) / 1000);
    lastTime = now;
    uniforms.time.value = seconds;
    blend = T.MathUtils.damp(blend, selected, 12, delta);
    progress = T.MathUtils.damp(progress, scrollTarget, 12, delta);
    orbit.x = T.MathUtils.damp(orbit.x, orbitTarget.x, 8, delta);
    orbit.y = T.MathUtils.damp(orbit.y, orbitTarget.y, 8, delta);
    const entrance = T.MathUtils.smoothstep(seconds, 0, .85);
    world.scale.setScalar(.91 + entrance * .09);
    world.position.y = -.32 * (1 - entrance);
    const framing = presentation?.closeUp ? T.MathUtils.lerp(.62, 1, T.MathUtils.smoothstep(progress, 0, .68)) : 1;
    const distance = Math.max(1, 1.45 / camera.aspect) * framing;
    const orbitWeight = 1 - progress;
    camera.position.set(
      (T.MathUtils.lerp(3.9, 0, progress) + orbit.x * .45 * orbitWeight) * distance,
      (T.MathUtils.lerp(5.8, 9.3, progress) + orbit.y * .3 * orbitWeight) * distance,
      T.MathUtils.lerp(7.5, .12, progress) * distance,
    );
    // Keep the near edge of the glass inside the wide stage.
    const framingOffset = T.MathUtils.smoothstep(camera.aspect, 1.4, 2.4) * -.28;
    camera.lookAt(0, framingOffset * orbitWeight, 0);

    blocks.forEach((node, index) => {
      node.material.color.copy(neutral).lerp(accent, changedNodes.has(index) ? blend : 0);
      if (index === inspected) node.material.color.copy(inspectionColor);
      const size = index === inspected ? 1.25 : 1;
      node.scale.setScalar(size * (.76 + .24 * T.MathUtils.smoothstep(seconds, index * .035, .42 + index * .035)));
    });
    edges.forEach((edge, index) => {
      const [a, b] = connections[index];
      edge.material.color.copy(neutral).lerp(accent, changedNodes.has(a) && changedNodes.has(b) ? blend : 0);
      edge.visible = seconds > .19 + index * .028 && (index !== newConnection || blend > .06);
    });
    const spillActive = spill.render(scene, camera, seconds);
    if (firstFrame) {
      firstFrame = false;
      presentation?.onFirstFrame();
    }
    const settling = Math.abs(blend - selected) > .002
      || Math.abs(progress - scrollTarget) > .002
      || orbit.distanceToSquared(orbitTarget) > .0001;
    if (seconds < .9 || seconds < waveUntil || spillActive || settling) invalidate();
  }

  function invalidate() {
    if (!disposed && visible && !frame) frame = requestAnimationFrame(render);
  }

  function pulse(x: number, z: number, strength: number, headingX = 0, headingY = 0) {
    const time = elapsed();
    waves[slot].set(x, -z, time, strength);
    headings[slot].set(headingX, headingY);
    slot = (slot + 1) % waves.length;
    waveUntil = time + 1.7;
    invalidate();
  }

  function interact(event: PointerEvent) {
    const time = elapsed();
    const moving = event.type === 'pointermove';
    if (moving && (event.pointerType === 'touch' || time - lastStroke < .038)) return;
    const bounds = host.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    pointer.set((event.clientX - bounds.left) / bounds.width * 2 - 1, 1 - (event.clientY - bounds.top) / bounds.height * 2);
    const distanceFromPrevious = pointer.distanceTo(previousPointer);
    const continuous = moving && lastStroke >= 0 && time - lastStroke < .18 && distanceFromPrevious < .47;
    if (!continuous || distanceFromPrevious > .01) {
      const force = continuous ? T.MathUtils.clamp(distanceFromPrevious * 6, .38, 1) : .67;
      spill.stroke(continuous ? previousPointer : pointer, pointer, time, force);
      previousPointer.copy(pointer);
      lastStroke = time;
      invalidate();
    }
    if (moving) {
      orbitTarget.copy(pointer);
      invalidate();
    }
    ray.setFromCamera(pointer, camera);
    if (!ray.ray.intersectPlane(plane, hit) || Math.abs(hit.x) > 3.22 || Math.abs(hit.z) > 2.08) {
      lastWave = -1;
      return;
    }
    if (moving && time - lastWave < .065) return;
    const dx = hit.x - previousHit.x;
    const dy = previousHit.z - hit.z;
    const distance = Math.hypot(dx, dy);
    if (moving && lastWave >= 0 && time - lastWave < .24 && distance > .028) {
      const speed = distance / (time - lastWave);
      pulse(hit.x, hit.z, T.MathUtils.clamp(speed * .115, .42, .86), dx / distance, dy / distance);
    } else if (!moving || lastWave < 0 || time - lastWave >= .24) {
      pulse(hit.x, hit.z, moving ? .48 : .85);
    } else {
      return;
    }
    previousHit.copy(hit);
    lastWave = time;
  }

  function resetPointer() {
    lastWave = -1;
    lastStroke = -1;
    orbitTarget.set(0, 0);
    invalidate();
  }

  function pickNode(event: MouseEvent) {
    if (!exploration) return;
    const bounds = host.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    pointer.set((event.clientX - bounds.left) / bounds.width * 2 - 1, 1 - (event.clientY - bounds.top) / bounds.height * 2);
    ray.setFromCamera(pointer, camera);
    const result = ray.intersectObjects(blocks, false)[0];
    if (result) exploration.onInspect(blocks.indexOf(result.object as typeof blocks[number]));
  }

  const resize = new ResizeObserver(() => {
    const { clientWidth: width, clientHeight: height } = host;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, width < 560 ? 1.5 : 1.75));
    renderer.setSize(width, height, false);
    spill.resize(width, height);
    sized = true;
    invalidate();
  });
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) invalidate();
    else { cancelAnimationFrame(frame); frame = 0; }
  });
  resize.observe(host);
  intersection.observe(host);
  host.addEventListener('pointermove', interact);
  host.addEventListener('pointerdown', interact);
  host.addEventListener('pointerleave', resetPointer);
  if (exploration) host.addEventListener('click', pickNode);
  renderer.domElement.addEventListener('webglcontextlost', onContextLost);
  invalidate();

  return {
    snapshot(index: number) {
      if (index === selected) return;
      selected = index;
      pulse(1.65, -.13, 1.35);
    },
    scroll(value: number) {
      scrollTarget = value;
      invalidate();
    },
    inspect(node: number | null) {
      inspected = node;
      invalidate();
    },
    dispose() {
      disposed = true;
      resize.disconnect();
      intersection.disconnect();
      cancelAnimationFrame(frame);
      host.removeEventListener('pointermove', interact);
      host.removeEventListener('pointerdown', interact);
      host.removeEventListener('pointerleave', resetPointer);
      if (exploration) host.removeEventListener('click', pickNode);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      scene.traverse(object => {
        if (object instanceof T.Mesh && object.material instanceof T.MeshStandardMaterial) object.material.dispose();
      });
      for (const geometry of [glassGeo, outlineGeo, nodeGeo, edgeGeo]) geometry.dispose();
      for (const material of [top.material, lower.material, outlineMat]) material.dispose();
      floor?.geometry.dispose();
      floor?.material.dispose();
      spill.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
