export const surfaceVertex = `
  varying vec2 surface;
  void main() {
    surface = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const surfaceFragment = `
  varying vec2 surface;
  uniform float layer;
  uniform vec3 ink;
  uniform vec3 paper;

  void main() {
    float sweep = exp(-pow((surface.x + surface.y * .62 + .8) * .73, 2.0));
    float glint = exp(-pow((surface.x - surface.y * .63 - 1.4) * 2.2, 2.0));
    vec2 lines = abs(fract(surface * 2.0 + .5) - .5);
    float grid = 1.0 - smoothstep(.012, .048, min(lines.x, lines.y));
    vec3 glass = mix(ink, paper, .035 + .17 * sweep + .09 * glint + .038 * grid);
    gl_FragColor = vec4(glass, layer);
    #include <colorspace_fragment>
  }
`;
