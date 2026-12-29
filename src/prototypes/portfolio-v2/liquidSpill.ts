import * as T from 'three';
import { palette } from './palette';

const strokeCount = 12;
const lifetime = 1.4;

// Displace the rendered scene in screen space so silhouettes and reflections
// travel together. Stroke coordinates use viewport height for uniform radii.
const fragment = `
  varying vec2 screenUv;
  uniform sampler2D sceneColor;
  uniform vec4 strokes[${strokeCount}];
  uniform vec2 impulses[${strokeCount}];
  uniform float time;
  uniform float aspect;
  uniform bool hasWake;
  uniform vec3 wakeColor;

  void main() {
    vec2 point = screenUv * vec2(aspect, 1.0);
    vec2 displacement = vec2(0.0);
    float sheen = 0.0;
    if (hasWake) {
      for (int i = 0; i < ${strokeCount}; i++) {
        float age = time - impulses[i].x;
        if (age >= ${lifetime} || impulses[i].y == 0.0) continue;
        vec2 start = strokes[i].xy * vec2(aspect, 1.0);
        vec2 end = strokes[i].zw * vec2(aspect, 1.0);
        vec2 segment = end - start;
        float lengthSquared = dot(segment, segment);
        vec2 direction = segment * inversesqrt(max(lengthSquared, 0.0001));
        vec2 nearest = start + segment * clamp(dot(point - start, segment) / max(lengthSquared, 0.0001), 0.0, 1.0);
        vec2 delta = point - nearest - direction * age * .055;
        float radius = .06 + age * .067;
        float r = length(delta) / radius;
        float fade = 1.0 - smoothstep(0.05, ${lifetime}, age);
        float envelope = exp(-r * r * 1.45) * fade * impulses[i].y;
        vec2 normal = delta / max(radius, .01);
        vec2 curl = vec2(-normal.y, normal.x);
        float side = dot(delta, vec2(-direction.y, direction.x));
        float twist = sin(r * 3.7 - age * 4.5) * (.32 + .68 * smoothstep(-.02, .02, side));
        displacement += envelope * (.142 * direction + .084 * curl * twist + .041 * normal * sin(r * 5.3 - age * 6.0));
        sheen += envelope * (.34 + .48 * max(0.0, twist));
      }
    }
    displacement /= 1.0 + length(displacement) * 7.0;
    vec2 sampleUv = clamp(screenUv - displacement / vec2(aspect, 1.0), vec2(0.0), vec2(1.0));
    vec4 color = texture2D(sceneColor, sampleUv);
    // The offscreen image is premultiplied by blending on transparent black.
    // Tint the wake before output encoding.
    float tint = min(sheen * .13, .20);
    vec3 spill = color.rgb * (1.0 - tint * .4) + wakeColor * tint;
    float alpha = color.a + tint * (1.0 - color.a);
    gl_FragColor = vec4(spill / max(alpha, .0001), alpha);
    #include <colorspace_fragment>
    gl_FragColor.rgb *= gl_FragColor.a;
  }
`;

export function createLiquidSpill(renderer: T.WebGLRenderer) {
  const target = new T.WebGLRenderTarget(1, 1, { samples: 2 });
  const composite = new T.Scene();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const geometry = new T.PlaneGeometry(2, 2);
  const strokes = Array.from({ length: strokeCount }, () => new T.Vector4());
  const impulses = strokes.map(() => new T.Vector2());
  const uniforms = {
    sceneColor: { value: target.texture },
    strokes: { value: strokes },
    impulses: { value: impulses },
    time: { value: 0 },
    aspect: { value: 1 },
    hasWake: { value: false },
    wakeColor: { value: new T.Color(palette.brass) },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: 'varying vec2 screenUv; void main() { screenUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: fragment,
    depthTest: false,
    depthWrite: false,
  });
  const quad = new T.Mesh(geometry, material);
  quad.frustumCulled = false;
  composite.add(quad);
  let slot = 0;
  let until = 0;
  return {
    stroke(from: T.Vector2, to: T.Vector2, time: number, force: number) {
      strokes[slot].set(from.x * .5 + .5, from.y * .5 + .5, to.x * .5 + .5, to.y * .5 + .5);
      impulses[slot].set(time, force);
      slot = (slot + 1) % strokeCount;
      until = time + lifetime;
    },
    resize(width: number, height: number) {
      const ratio = renderer.getPixelRatio();
      target.setSize(Math.round(width * ratio), Math.round(height * ratio));
      uniforms.aspect.value = width / height;
    },
    render(scene: T.Scene, sceneCamera: T.Camera, time: number) {
      uniforms.time.value = time;
      uniforms.hasWake.value = time < until;
      renderer.setRenderTarget(target);
      renderer.render(scene, sceneCamera);
      renderer.setRenderTarget(null);
      renderer.render(composite, camera);
      return uniforms.hasWake.value;
    },
    dispose() {
      target.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}
