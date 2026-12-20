import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import gsap from 'gsap';

interface HeroSectionProps {
  onExploreWork: () => void;
}

const HERO_TELEMETRY = [
  { label: 'SYSTEMS SHIPPED', value: '03', detail: 'AI · VISION · IOT' },
  { label: 'EXECUTION LAYER', value: 'EDGE', detail: 'WASM · WEBGL · MCU' },
  { label: 'ENGINEERING SCOPE', value: 'E2E', detail: 'SILICON TO INTERFACE' },
];

export const HeroSection: React.FC<HeroSectionProps> = ({ onExploreWork }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const portraitRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = (canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl')) as WebGLRenderingContext | null;
    if (!gl) return;

    const vs = `attribute vec2 a_position;
    varying vec2 v_texCoord;
    void main() {
      v_texCoord = a_position * 0.5 + 0.5;
      gl_Position = vec4(a_position, 0.0, 1.0);
    }`;

    const fs = `precision highp float;
    uniform float u_time;
    uniform vec2 u_resolution;
    uniform vec2 u_mouse;
    varying vec2 v_texCoord;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    void main() {
      vec2 uv = v_texCoord;
      vec2 mouse = u_mouse / u_resolution;

      // Obsidian ground #07080B
      vec3 bgColor = vec3(0.027, 0.031, 0.043);

      // Subtle organic grain
      float grain = hash(uv + u_time * 0.01) * 0.026;

      // Faint technical engineering grid
      vec2 gridUv = uv * vec2(u_resolution.x / u_resolution.y, 1.0) * 36.0;
      vec2 grid = abs(fract(gridUv - 0.5) - 0.5);
      float line = min(grid.x, grid.y);
      float gridPattern = 1.0 - smoothstep(0.0, 0.025, line);

      // Mouse-responsive radiant glow
      float dist = distance(uv, mouse);
      float glow = smoothstep(0.55, 0.0, dist) * 0.075;
      vec3 accentColor = vec3(0.42, 0.55, 1.0); // #6C8CFF

      vec3 color = bgColor;
      color = mix(color, vec3(0.07, 0.08, 0.12), gridPattern * 0.12);
      color += accentColor * glow;
      color += grain;

      gl_FragColor = vec4(color, 1.0);
    }`;

    let animationFrameId: number | null = null;
    let isContextLost = false;
    let isVisible = true;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let prefersReducedMotion = mediaQuery.matches;

    let vertexShader: WebGLShader | null = null;
    let fragmentShader: WebGLShader | null = null;
    let prog: WebGLProgram | null = null;
    let buf: WebGLBuffer | null = null;
    let uTime: WebGLUniformLocation | null = null;
    let uRes: WebGLUniformLocation | null = null;
    let uMouse: WebGLUniformLocation | null = null;

    function disposeResources() {
      if (!gl || gl.isContextLost()) return;
      if (buf) {
        gl.deleteBuffer(buf);
        buf = null;
      }
      if (prog) {
        gl.deleteProgram(prog);
        prog = null;
      }
      if (vertexShader) {
        gl.deleteShader(vertexShader);
        vertexShader = null;
      }
      if (fragmentShader) {
        gl.deleteShader(fragmentShader);
        fragmentShader = null;
      }
    }

    function createShader(type: number, src: string) {
      const s = gl!.createShader(type);
      if (!s) return null;
      gl!.shaderSource(s, src);
      gl!.compileShader(s);
      if (!gl!.getShaderParameter(s, gl!.COMPILE_STATUS)) {
        gl!.deleteShader(s);
        return null;
      }
      return s;
    }

    function initResources(): boolean {
      if (gl!.isContextLost()) return false;
      disposeResources();

      vertexShader = createShader(gl!.VERTEX_SHADER, vs);
      fragmentShader = createShader(gl!.FRAGMENT_SHADER, fs);
      if (!vertexShader || !fragmentShader) {
        disposeResources();
        return false;
      }

      prog = gl!.createProgram();
      if (!prog) {
        disposeResources();
        return false;
      }
      gl!.attachShader(prog, vertexShader);
      gl!.attachShader(prog, fragmentShader);
      gl!.linkProgram(prog);
      if (!gl!.getProgramParameter(prog, gl!.LINK_STATUS)) {
        disposeResources();
        return false;
      }
      gl!.useProgram(prog);

      buf = gl!.createBuffer();
      gl!.bindBuffer(gl!.ARRAY_BUFFER, buf);
      gl!.bufferData(
        gl!.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
        gl!.STATIC_DRAW
      );

      const pos = gl!.getAttribLocation(prog, 'a_position');
      if (pos !== -1) {
        gl!.enableVertexAttribArray(pos);
        gl!.vertexAttribPointer(pos, 2, gl!.FLOAT, false, 0, 0);
      }

      uTime = gl!.getUniformLocation(prog, 'u_time');
      uRes = gl!.getUniformLocation(prog, 'u_resolution');
      uMouse = gl!.getUniformLocation(prog, 'u_mouse');
      return true;
    }

    function drawSingleFrame(t: number) {
      if (!gl || !canvas || isContextLost || !prog) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      if (uTime) gl.uniform1f(uTime, t * 0.001);
      if (uRes) gl.uniform2f(uRes, canvas.width, canvas.height);
      if (uMouse) gl.uniform2f(uMouse, mouse.x, mouse.y);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    function render(t: number) {
      if (!isVisible || isContextLost) {
        animationFrameId = null;
        return;
      }
      drawSingleFrame(t);
      if (!prefersReducedMotion) {
        animationFrameId = requestAnimationFrame(render);
      } else {
        animationFrameId = null;
      }
    }

    function syncSize() {
      if (!canvas || !canvas.parentElement) return;
      const w = canvas.parentElement.clientWidth || window.innerWidth;
      const h = canvas.parentElement.clientHeight || window.innerHeight;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        if (prefersReducedMotion && isVisible && !isContextLost) {
          drawSingleFrame(0);
        }
      }
    }

    if (!initResources()) return;
    let mouse = { x: canvas.width / 2, y: canvas.height / 2 };
    syncSize();
    mouse = { x: canvas.width / 2, y: canvas.height / 2 };

    const resizeObserver = new ResizeObserver(() => syncSize());
    if (canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement);
    }

    const handleMouseMove = (event: MouseEvent) => {
      if (!isVisible || isContextLost) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width && rect.height) {
        const nx = (event.clientX - rect.left) / rect.width;
        const ny = 1.0 - (event.clientY - rect.top) / rect.height;
        mouse.x = nx * canvas.width;
        mouse.y = ny * canvas.height;
        if (prefersReducedMotion) {
          drawSingleFrame(0);
        }
      }
    };

    const handleReducedMotionChange = (event: MediaQueryListEvent) => {
      prefersReducedMotion = event.matches;
      if (prefersReducedMotion) {
        if (animationFrameId !== null) {
          cancelAnimationFrame(animationFrameId);
          animationFrameId = null;
        }
        if (isVisible && !isContextLost) drawSingleFrame(0);
      } else if (isVisible && !isContextLost && animationFrameId === null) {
        animationFrameId = requestAnimationFrame(render);
      }
    };

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      isContextLost = true;
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
      }
    };

    const handleContextRestored = () => {
      isContextLost = false;
      if (initResources()) {
        if (isVisible && !prefersReducedMotion && animationFrameId === null) {
          animationFrameId = requestAnimationFrame(render);
        } else if (isVisible) {
          drawSingleFrame(0);
        }
      }
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    mediaQuery.addEventListener('change', handleReducedMotionChange);
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    // IntersectionObserver to pause loop when Hero is out of viewport
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          isVisible = entry.isIntersecting;
          if (isVisible && !isContextLost) {
            if (!prefersReducedMotion && animationFrameId === null) {
              animationFrameId = requestAnimationFrame(render);
            } else if (prefersReducedMotion) {
              drawSingleFrame(0);
            }
          } else if (!isVisible && animationFrameId !== null) {
            cancelAnimationFrame(animationFrameId);
            animationFrameId = null;
          }
        });
      },
      { threshold: 0.05 }
    );

    if (canvas.parentElement) {
      observer.observe(canvas.parentElement);
    }

    render(0);

    return () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
      }
      resizeObserver.disconnect();
      observer.disconnect();
      window.removeEventListener('mousemove', handleMouseMove);
      mediaQuery.removeEventListener('change', handleReducedMotionChange);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      disposeResources();
    };
  }, []);

  // Coordinated GSAP Hero Entrance Choreography (Phase 1 preserved + Stage 3C telemetry reveal)
  useLayoutEffect(() => {
    const section = sectionRef.current;
    const portraitEl = portraitRef.current;
    if (!section) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      portraitEl?.classList.add('visible');
      return;
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: 'power3.out' },
      });

      tl.from(
        '.hero-identity',
        {
          y: 14,
          opacity: 0,
          duration: 0.65,
          clearProps: 'transform,opacity',
        },
        0.05
      )
        .from(
          '.hero-line',
          {
            yPercent: 108,
            duration: 0.92,
            stagger: 0.1,
            ease: 'power4.out',
            clearProps: 'transform',
          },
          0.12
        )
        .call(
          () => {
            portraitEl?.classList.add('visible');
          },
          [],
          0.24
        )
        .from(
          '.hero-copy',
          {
            y: 18,
            opacity: 0,
            duration: 0.72,
            clearProps: 'transform,opacity',
          },
          0.42
        )
        .from(
          '.hero-cta',
          {
            y: 14,
            opacity: 0,
            duration: 0.65,
            clearProps: 'transform,opacity',
          },
          0.54
        )
        .from(
          '.hero-telemetry-cell',
          {
            y: 12,
            opacity: 0,
            duration: 0.55,
            stagger: 0.08,
            clearProps: 'transform,opacity',
          },
          0.64
        )
        .from(
          '.hero-scroll-indicator',
          {
            y: 8,
            opacity: 0,
            duration: 0.55,
            clearProps: 'transform,opacity',
          },
          0.78
        );
    }, section);

    return () => {
      ctx.revert();
      portraitEl?.classList.remove('visible');
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="hero-section"
      className="relative min-h-[94vh] md:min-h-screen flex flex-col justify-between px-6 md:px-12 pt-28 md:pt-32 pb-10 overflow-hidden border-b border-[#222428] bg-[var(--color-bg-obsidian)]"
    >
      {/* WebGL Technical Shader Background */}
      <div className="absolute inset-0 w-full h-full z-0 pointer-events-none opacity-75">
        <canvas
          ref={canvasRef}
          id="shader-canvas-hero"
          className="w-full h-full block"
        />
      </div>

      {/* Subtle architectural top radial spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          background:
            'radial-gradient(ellipse 68% 50% at 24% 28%, rgba(108, 140, 255, 0.085), transparent 70%)',
        }}
      />

      {/* Main Editorial Composition */}
      <div className="max-w-[1440px] w-full mx-auto flex-1 flex items-center relative z-10 py-6 md:py-10">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* Left Column: Editorial Headline & Telemetry */}
          <div className="lg:col-span-8 flex flex-col justify-center">
            {/* Architectural Identity Strip */}
            <div className="hero-identity flex flex-wrap items-center gap-x-3 gap-y-2 font-telemetry text-[11px] text-[#A1A8B8] uppercase tracking-[0.14em] mb-7">
              <span className="inline-flex items-center gap-2 px-2.5 py-1 bg-[#0E1015]/90 border border-[#222428] text-[#F4F5F8]">
                <span className="w-1.5 h-1.5 bg-[#6C8CFF]" aria-hidden="true" />
                <span className="font-medium">00 // MAYUR KAITHWAS</span>
              </span>
              <span className="text-[#444653]" aria-hidden="true">/</span>
              <span>SYSTEMS ARCHITECT &amp; AI ENGINEER</span>
            </div>

            {/* Display Headline */}
            <h1 className="font-display font-bold text-[#F4F5F8] text-[clamp(3.1rem,7.4vw,6.4rem)] tracking-[-0.045em] mb-7 leading-[0.88]">
              <span className="block overflow-hidden pb-1">
                <span className="hero-line block">I BUILD</span>
              </span>
              <span className="block overflow-hidden pb-1">
                <span className="hero-line block text-[#6C8CFF]">INTELLIGENT</span>
              </span>
              <span className="block overflow-hidden pb-1">
                <span className="hero-line block text-[#F4F5F8]">
                  SYSTEMS<span className="text-[#6C8CFF]">.</span>
                </span>
              </span>
            </h1>

            {/* Positioning Copy */}
            <p className="hero-copy font-sans text-base md:text-[19px] text-[#A1A8B8] max-w-xl leading-[1.65] mb-9 font-normal">
              Developer with a systems-oriented mindset, exploring the intersection of artificial intelligence, embedded hardware, and rigorous engineering to solve complex, real-world problems.
            </p>

            {/* Primary Actions */}
            <div className="hero-cta flex flex-wrap items-center gap-4 mb-10">
              <button
                id="hero-explore-work-btn"
                type="button"
                onClick={onExploreWork}
                className="button-solid font-mono text-xs px-7 py-4 uppercase tracking-[0.14em] flex items-center gap-3 group"
              >
                <span>EXPLORE WORK</span>
                <ArrowDown
                  className="w-3.5 h-3.5 text-[#07080B] group-hover:translate-y-0.5 transition-transform"
                  aria-hidden="true"
                />
              </button>

              <a
                id="hero-github-link"
                href="https://github.com/Mayur156492"
                target="_blank"
                rel="noopener noreferrer"
                className="button-outline font-mono text-xs px-6 py-4 uppercase tracking-[0.14em] inline-flex items-center gap-2 text-[#e2e2e5]"
              >
                <span>GITHUB</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#6C8CFF]" aria-hidden="true" />
              </a>
            </div>

            {/* Compact Architectural Telemetry Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl">
              {HERO_TELEMETRY.map((item) => (
                <div
                  key={item.label}
                  className="hero-telemetry-cell border border-[#222428] bg-[#0E1015]/75 backdrop-blur-sm px-4 py-3 flex flex-col gap-1"
                >
                  <span className="font-telemetry text-[10px] text-[#858999] uppercase tracking-[0.12em]">
                    {item.label}
                  </span>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display text-lg font-bold text-[#F4F5F8] tracking-tight">
                      {item.value}
                    </span>
                    <span className="font-telemetry text-[10px] text-[#6C8CFF] uppercase tracking-wider">
                      {item.detail}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Architectural Optical Portrait Aperture */}
          <div className="lg:col-span-4 flex justify-start lg:justify-end">
            <div className="relative w-full max-w-[360px] p-3">
              {/* Architectural Corner Reticle Brackets */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-0 w-5 h-5 border-t-2 border-l-2 border-[#6C8CFF]/80"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 right-0 w-5 h-5 border-t-2 border-r-2 border-[#6C8CFF]/80"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 left-0 w-5 h-5 border-b-2 border-l-2 border-[#6C8CFF]/80"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 right-0 w-5 h-5 border-b-2 border-r-2 border-[#6C8CFF]/80"
              />

              {/* Portrait Frame */}
              <div
                ref={portraitRef}
                className="clip-reveal relative w-full aspect-[3/4] border border-[#222428] bg-[#0E1015] p-2"
              >
                <div className="relative w-full h-full overflow-hidden bg-[#07080B]">
                  <img
                    src="/portrait.jpg"
                    alt="Portrait of Mayur Kaithwas"
                    className="w-full h-full object-cover object-center filter grayscale contrast-125 opacity-92 transition-transform duration-700 hover:scale-105"
                  />

                  {/* Subtle Optical Aperture Vignette */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(to top, rgba(7,8,11,0.72) 0%, transparent 28%, transparent 78%, rgba(7,8,11,0.45) 100%)',
                    }}
                  />

                  {/* Top Aperture Telemetry */}
                  <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                    <span className="font-telemetry text-[9px] text-[#e2e2e5] uppercase tracking-[0.14em] bg-[#07080B]/85 px-2 py-1 border border-[#222428] backdrop-blur-sm">
                      ID // MAYUR.K
                    </span>
                    <span className="font-telemetry text-[9px] text-[#6C8CFF] uppercase tracking-[0.14em] bg-[#07080B]/85 px-2 py-1 border border-[#222428] backdrop-blur-sm">
                      APERTURE 01
                    </span>
                  </div>

                  {/* Bottom Aperture Readout */}
                  <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-end justify-between gap-2">
                    <span className="font-telemetry text-[9px] text-[#A1A8B8] uppercase tracking-[0.12em] bg-[#07080B]/85 px-2 py-1 border border-[#222428] backdrop-blur-sm">
                      SYS.ENG
                    </span>
                    <span className="font-telemetry text-[10px] text-[#6C8CFF] uppercase tracking-[0.14em] bg-[#07080B]/85 px-2.5 py-1 border border-[#222428] backdrop-blur-sm">
                      V2.0.4
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Scroll Telemetry Bar */}
      <div className="hero-scroll-indicator max-w-[1440px] w-full mx-auto relative z-10 pt-4 border-t border-[#222428]/70 flex items-center justify-between gap-4 font-telemetry text-[10px] uppercase tracking-[0.14em] text-[#8e909f]">
        <div className="flex items-center gap-3">
          <span className="w-1.5 h-1.5 bg-[#6C8CFF] rounded-full animate-ping" aria-hidden="true" />
          <span>SCROLL TO EXPLORE ARCHITECTURE</span>
        </div>
        <span className="hidden sm:inline text-[#858999]">SPATIAL BLUEPRINT // REV 03</span>
      </div>
    </section>
  );
};
