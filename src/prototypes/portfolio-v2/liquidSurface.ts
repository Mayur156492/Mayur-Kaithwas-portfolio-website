export const surfaceVertex = `
  varying vec2 surface;
  void main() {
    surface = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const surfaceFragment = `
  varying vec2 surface;
  uniform vec4 waves[8];
  uniform vec2 headings[8];
  uniform float time;
  uniform float layer;
  uniform vec3 ink;
  uniform vec3 paper;
  uniform vec3 accent;

  void main() {
    vec2 slope = vec2(0.0);
    float crest = 0.0;
    for (int i = 0; i < 8; i++) {
      vec4 wave = waves[i];
      float age = clamp(time - wave.z, 0.0, 2.4);
      vec2 offset = surface - wave.xy;
      vec2 heading = headings[i];
      float directional = length(heading);
      float along = dot(offset, heading);
      vec2 wake = offset + heading * (age * .42 - along * .24);
      float distanceFromSource = length(wake);
      float phase = distanceFromSource - age * 2.7;
      float envelope = exp(-phase * phase * 6.0) * exp(-age * 2.2) * wave.w;
      envelope *= 1.0 - directional * smoothstep(-.1, .8, along) * .77;
      slope += wake / max(distanceFromSource, 0.14) * sin(phase * 19.0) * envelope;
      crest += abs(envelope * cos(phase * 19.0));
    }

    vec2 refracted = surface + slope * 0.48;
    float sweep = exp(-pow((refracted.x + refracted.y * .62 + .8) * .73, 2.0));
    float glint = exp(-pow((refracted.x - refracted.y * .63 - 1.4) * 2.2, 2.0));
    vec2 lines = abs(fract(refracted * 2.0 + .5) - .5);
    float grid = 1.0 - smoothstep(.012, .048, min(lines.x, lines.y));
    vec3 glass = mix(ink, paper, .035 + .17 * sweep + .09 * glint + .038 * grid);
    glass += mix(paper, accent, .17) * min(crest * .13, .34);
    gl_FragColor = vec4(glass, layer);
    #include <colorspace_fragment>
  }
`;
