import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { ArrowDown } from 'lucide-react';
import gsap from 'gsap';

interface HeroSectionProps {
  onExploreWork: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onExploreWork }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const portraitRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let animationFrameId: number;
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (!gl) return;

    function syncSize() {
      if (!canvas || !canvas.parentElement) return;
      const w = canvas.parentElement.clientWidth || window.innerWidth;
      const h = canvas.parentElement.clientHeight || window.innerHeight;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    }

    syncSize();
    const resizeObserver = new ResizeObserver(() => syncSize());
    if (canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement);
    }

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
      
      // Technical dark background #08090A
      vec3 bgColor = vec3(0.031, 0.035, 0.039);
      
      // Subtle organic grain
      float grain = hash(uv + u_time * 0.01) * 0.03;
      
      // Faint technical engineering grid
      vec2 gridUv = uv * vec2(u_resolution.x / u_resolution.y, 1.0) * 36.0;
      vec2 grid = abs(fract(gridUv - 0.5) - 0.5);
      float line = min(grid.x, grid.y);
      float gridPattern = 1.0 - smoothstep(0.0, 0.025, line);
      
      // Mouse-responsive radiant glow
      float dist = distance(uv, mouse);
      float glow = smoothstep(0.55, 0.0, dist) * 0.07;
      vec3 accentColor = vec3(0.42, 0.55, 1.0); // #6C8CFF
      
      vec3 color = bgColor;
      color = mix(color, vec3(0.07, 0.08, 0.11), gridPattern * 0.12);
      color += accentColor * glow;
      color += grain;
      
      gl_FragColor = vec4(color, 1.0);
    }`;

    function createShader(type: number, src: string) {
      if (!gl) return null;
      const s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    }

    const vertexShader = createShader(gl.VERTEX_SHADER, vs);
    const fragmentShader = createShader(gl.FRAGMENT_SHADER, fs);
    if (!vertexShader || !fragmentShader) return;

    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vertexShader);
    gl.attachShader(prog, fragmentShader);
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );

    const pos = gl.getAttribLocation(prog, 'a_position');
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uRes = gl.getUniformLocation(prog, 'u_resolution');
    const uMouse = gl.getUniformLocation(prog, 'u_mouse');

    let mouse = { x: canvas.width / 2, y: canvas.height / 2 };
    let isVisible = true;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const handleMouseMove = (event: MouseEvent) => {
      if (!isVisible) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width && rect.height) {
        const nx = (event.clientX - rect.left) / rect.width;
        const ny = 1.0 - (event.clientY - rect.top) / rect.height;
        mouse.x = nx * canvas.width;
        mouse.y = ny * canvas.height;
      }
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    function drawSingleFrame(t: number) {
      if (!gl || !canvas) return;
      gl.viewport(0, 0, canvas.width, canvas.height);
      if (uTime) gl.uniform1f(uTime, t * 0.001);
      if (uRes) gl.uniform2f(uRes, canvas.width, canvas.height);
      if (uMouse) gl.uniform2f(uMouse, mouse.x, mouse.y);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    function render(t: number) {
      if (!isVisible) return;
      drawSingleFrame(t);
      if (!prefersReducedMotion) {
        animationFrameId = requestAnimationFrame(render);
      }
    }

    // IntersectionObserver to pause loop when Hero is out of viewport
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          isVisible = entry.isIntersecting;
          if (isVisible && !prefersReducedMotion) {
            cancelAnimationFrame(animationFrameId);
            animationFrameId = requestAnimationFrame(render);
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
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      observer.disconnect();
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  // Phase 1: Coordinated GSAP Hero Entrance Choreography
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

      tl.from('.hero-identity', {
        y: 14,
        opacity: 0,
        duration: 0.65,
        clearProps: 'transform,opacity',
      }, 0.05)
        .from('.hero-line', {
          yPercent: 105,
          duration: 0.9,
          stagger: 0.1,
          ease: 'power4.out',
          clearProps: 'transform',
        }, 0.12)
        .call(
          () => {
            portraitEl?.classList.add('visible');
          },
          [],
          0.24
        )
        .from('.hero-copy', {
          y: 18,
          opacity: 0,
          duration: 0.75,
          clearProps: 'transform,opacity',
        }, 0.42)
        .from('.hero-cta', {
          y: 14,
          opacity: 0,
          duration: 0.65,
          clearProps: 'transform,opacity',
        }, 0.55)
        .from('.hero-scroll-indicator', {
          y: 8,
          opacity: 0,
          duration: 0.6,
          clearProps: 'transform,opacity',
        }, 0.72);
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
      className="relative min-h-[92vh] md:min-h-screen flex items-center justify-center px-6 md:px-16 pt-28 md:pt-32 pb-20 overflow-hidden border-b border-[#222428]"
    >
      {/* WebGL Technical Shader Background */}
      <div className="absolute inset-0 w-full h-full z-0 pointer-events-none opacity-70">
        <canvas
          ref={canvasRef}
          id="shader-canvas-hero"
          className="w-full h-full block"
        />
      </div>

      <div className="max-w-[1440px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 relative z-10 items-center">
        {/* Left Column: Typography & Positioning */}
        <div className="lg:col-span-8 flex flex-col justify-center">
          {/* Identity Tag */}
          <div className="hero-identity inline-flex flex-wrap items-center gap-3 font-mono text-xs text-[#8e909f] uppercase tracking-widest mb-6">
            <span className="w-1.5 h-1.5 bg-[#6C8CFF]"></span>
            <span className="text-white font-medium">MAYUR KAITHWAS</span>
            <span className="text-[#444653]">|</span>
            <span>DEVELOPER // SYSTEMS + AI</span>
          </div>

          <h1 className="font-display font-bold text-white text-fluid-hero tracking-tighter mb-8 leading-[0.92]">
            <span className="block overflow-hidden">
              <span className="hero-line block">I BUILD</span>
            </span>
            <span className="block overflow-hidden">
              <span className="hero-line block text-white">INTELLIGENT</span>
            </span>
            <span className="block overflow-hidden">
              <span className="hero-line block text-white">SYSTEMS.</span>
            </span>
          </h1>

          <p className="hero-copy font-sans text-lg md:text-[19px] text-[#8e909f] max-w-xl leading-[1.65] mb-10 font-normal">
            Developer with a systems-oriented mindset, exploring the intersection of artificial intelligence, embedded hardware, and rigorous engineering to solve complex, real-world problems.
          </p>

          <div className="hero-cta flex flex-wrap items-center gap-4">
            <button
              id="hero-explore-work-btn"
              onClick={onExploreWork}
              className="button-outline font-mono text-xs px-8 py-4 uppercase tracking-widest flex items-center gap-3 group"
            >
              <span>EXPLORE WORK</span>
              <ArrowDown className="w-3.5 h-3.5 text-[#6C8CFF] group-hover:translate-y-0.5 transition-transform" />
            </button>

            <a
              id="hero-github-link"
              href="https://github.com/Mayur156492"
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-xs px-6 py-4 border border-[#222428] text-[#8e909f] hover:text-white hover:border-[#444653] transition-colors uppercase tracking-widest"
            >
              GITHUB ↗
            </a>
          </div>
        </div>

        {/* Right Column: Approved Editorial Portrait */}
        <div className="lg:col-span-4 flex justify-start lg:justify-end">
          <div
            ref={portraitRef}
            className="clip-reveal relative w-full max-w-[360px] aspect-[3/4] border border-[#222428] bg-[#121416] p-2"
          >
            <div className="relative w-full h-full overflow-hidden bg-[#08090A]">
              <img
                src="/portrait.jpg"
                alt="Portrait of Mayur Kaithwas"
                className="w-full h-full object-cover object-center filter grayscale contrast-125 opacity-90 transition-transform duration-700 hover:scale-105"
              />

              {/* Technical HUD Badges */}
              <div className="absolute top-4 left-4 flex flex-col gap-1">
                <span className="font-mono text-[9px] text-[#8e909f] uppercase tracking-widest bg-[#08090A]/80 px-2 py-1 border border-[#222428] backdrop-blur-sm">
                  ID: MAYUR.K
                </span>
              </div>

              <div className="absolute bottom-4 right-4 flex flex-col items-end gap-1 text-right">
                <span className="font-mono text-[10px] text-[#e2e2e5] uppercase tracking-widest bg-[#08090A]/80 px-2.5 py-1 border border-[#222428] backdrop-blur-sm">
                  SYS.ENG
                </span>
                <span className="font-mono text-[10px] text-[#6C8CFF] uppercase tracking-widest bg-[#08090A]/80 px-2.5 py-1 border border-[#222428] backdrop-blur-sm">
                  v2.0.4
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Scroll indicator */}
      <div className="hero-scroll-indicator absolute bottom-8 left-6 md:left-16 flex items-center gap-3 text-[#8e909f]">
        <div className="w-1.5 h-1.5 bg-[#6C8CFF] rounded-full animate-ping"></div>
        <span className="font-mono text-[10px] uppercase tracking-widest">
          SCROLL TO EXPLORE ARCHITECTURE
        </span>
      </div>
    </section>
  );
};
