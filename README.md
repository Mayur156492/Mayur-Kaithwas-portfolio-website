# Mayur Kaithwas — Systems & Interactive Engineering Portfolio

An interactive 3D engineering portfolio showcasing deterministic simulations, browser-edge signal processing, embedded safety hardware, and spatial WebGL interfaces built by **Mayur Kaithwas**.

---

## Highlights

- **Persistent 3D Architectural Stage:** Studio-lit React Three Fiber scene featuring an Obsidian, Smoked-Glass & Brushed-Brass Monolith with scroll-choreographed strata separation, drag-to-orbit, and selective Bloom/Vignette post-processing.
- **7 Interactive 3D Case Studies:**
  - **01 · Stratum** — Seeded financial network evolution, role fingerprinting, and deterministic replay.
  - **02 · Punarnirman** — Phased urban redevelopment simulation under baseline, +15%, and +25% cost shocks.
  - **03 · OptiTriage** — Contactless browser-edge rPPG vital extraction and Signal Quality Index (SQI) gating.
  - **04 · CityFlow Command** — Congestion forecasting, anomaly isolation, and dynamic A* emergency corridors.
  - **05 · Smart Classroom** — Hardware-isolated 3.3V/9V ESP32 thermal safety bench and L293D motor control.
  - **06 · PulseFlow** — Adaptive priority queue scheduling benchmarked against strict FIFO under burst loads.
  - **07 · C++ Diagnostic** — Compiler AST signature matching and inline fix synthesis for VS Code.
- **Single-Canvas 3D Exhibit Reel:** Shared WebGL2 scissor-clipped exhibit renderer on desktop and compact offscreen-blitted card canvases on mobile for 90Hz touch scrolling.
- **Editorial Typography & Tactile Micro-Interactions:** `Newsreader` + `Instrument Sans` + `IBM Plex Mono`, weighted Lenis smooth scroll, GSAP ScrollTrigger choreography, synthesized Web Audio feedback, and reduced-motion fallbacks.

---

## Tech Stack

- **Framework:** [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) + [Vite 6](https://vitejs.dev/)
- **3D & Shaders:** [Three.js](https://threejs.org/), [React Three Fiber](https://r3f.docs.pmnd.rs/), [@react-three/drei](https://drei.docs.pmnd.rs/), [@react-three/postprocessing](https://react-postprocessing.docs.pmnd.rs/)
- **Motion & Scroll:** [GSAP + ScrollTrigger](https://gsap.com/), [Lenis](https://lenis.darkroom.engineering/)
- **Styling & Icons:** CSS Modules, [Tailwind CSS v4](https://tailwindcss.com/), [Lucide React](https://lucide.dev/)

---

## Project Structure

```text
Mayur-portfolio/
├── public/
│   ├── textures/                # Shared PBR micro-surface maps (basalt, brass, frosted glass)
│   ├── favicon.svg              # Obsidian & Brushed-Brass M emblem
│   ├── og-preview.jpg           # OpenGraph social preview
│   └── _redirects               # SPA fallback routing
├── src/
│   ├── config/
│   │   └── contact.ts           # Public contact endpoints
│   ├── prototypes/portfolio-v2/
│   │   ├── audio/               # Procedural Web Audio micro-sound synthesizer & toggle
│   │   ├── scenes/              # 7 interactive 3D project scenes + shared ExhibitReelCanvas
│   │   ├── stage/               # Persistent PortfolioStage, ObsidianMonolith, CameraRig, Preloader
│   │   ├── HomepagePreview.tsx  # Homepage Hero, About, 7-Exhibit Focus Reel & Channel Ledger Footer
│   │   ├── PortfolioPreview.tsx # SPA router, View Transitions & persistent brand shell
│   │   └── *Story.tsx           # 7 scroll-driven 4-chapter interactive case studies
│   ├── index.css                # Global obsidian/brass base styles & reduced-motion rules
│   └── main.tsx                 # Application entry point
├── package.json
├── tsconfig.json
├── vercel.json
└── vite.config.ts
```

---

## Getting Started

```bash
git clone https://github.com/Mayur156492/Mayur-Kaithwas-portfolio-website.git
cd Mayur-Kaithwas-portfolio-website
npm install
npm run dev
```

### Scripts

- `npm run dev` — Start local Vite dev server on `http://localhost:3000/`
- `npm run build` — Build production bundle to `dist/`
- `npm run preview` — Preview production build locally
- `npm run lint` — TypeScript typecheck (`tsc --noEmit`)
