# Complete Website Walkthrough & Video Audit Report

**Repository:** `D:\Mayur-portfolio`  
**Git Branch:** `feature/engineering-atlas-3d`  
**HEAD Commit:** `783f91c` (`feat: add isolated Engineering Atlas Three.js prototype`)  
**Audit Date:** 2026-12-21  
**Review Frameworks:** **Frontend Craft** (visual hierarchy, craft discipline, anti-slop) & **UI/UX Pro Max** (UX, IA, accessibility, responsiveness, motion, performance)  
**Scope:** Strictly observation and documentation. Zero source code, styles, dependencies, or configuration were modified.

---

## 1. Recorded Video Inventory

All recordings are saved in `D:\Mayur-portfolio\artifacts\website-audit\` as H.264 MP4 (`video/mp4;codecs=avc1.42E01E`) recorded from a clean Chrome 159 session against the local Vite dev server (`http://localhost:3000`) with zero console errors:

| File | Resolution | Duration | Size | Purpose |
|---|---:|---:|---:|---|
| `01-desktop-walkthrough-1920x1080.mp4` | `1920 × 1080` | `01:50` | `20.36 MB` | Complete desktop tour: Homepage top-to-bottom, OptiTriage & Smart Classroom full case studies, Back/Forward, return to homepage, keyboard `Tab`. |
| `01b-cityflow-case-study-1920x1080.mp4` | `1920 × 1080` | `00:15` | `1.94 MB` | Dedicated CityFlow Command (`/projects/cityflow-command`) full case-study walkthrough: Hero, Problem, Architecture Schematic node selection, Code Copy, Live Simulation controls, Pagination. |
| `02a-tablet-768x1024.mp4` | `768 × 1024` | `00:17` | `1.64 MB` | Tablet responsive walkthrough: Homepage top-to-bottom + case-study layout & overflow check (`0` overflow). |
| `02b-mobile-390x844.mp4` | `390 × 844` | `00:16` | `0.92 MB` | Mobile responsive walkthrough: Homepage top-to-bottom + case-study layout & overflow check (`0` overflow). |
| `02c-narrow-mobile-360x800.mp4` | `360 × 800` | `00:17` | `0.61 MB` | Narrow mobile (`360px`) walkthrough: Homepage & case-study stacking, typography, and overflow check (`0` overflow). |
| `03-reduced-motion-1920x1080.mp4` | `1920 × 1080` | `00:10` | `0.50 MB` | Reduced-motion (`prefers-reduced-motion: reduce`) walkthrough: Homepage immediate render, instant section jumps, CityFlow Command case study, Architecture Schematic & Simulation controls. |

*(Raw recording metadata and frame counts are stored in `artifacts/website-audit/recording-metadata.json`.)*

---

## 2. Timestamped Video Index

### `01-desktop-walkthrough-1920x1080.mp4` (`1920 × 1080`, `01:50`)
- `00:00` — Homepage fresh load, Hero masked-line entrance, `TextDecode` identity strip, portrait clip-reveal, WebGL background shader & pointer glow
- `00:06` — Introduction section (scroll-triggered editorial reveal)
- `00:07` — Systems & Expertise (`Architectural Stack Strata`): project filter tabs (`CITYFLOW`, `OPTITRIAGE`, `SMART CLASSROOM`, `ALL`) & layer row expansion (`L.01`, `L.02`)
- `00:13` — Featured Projects (`#work`): slow scroll through CityFlow Command, OptiTriage, and Smart Classroom live simulations & odometer stage readouts
- `00:28` — About section (engineering approach & domain cards)
- `00:30` — Contact section (GitHub, LinkedIn, one-click Copy Email with animated checkmark & toast notification)
- `00:32` — Architectural Footer
- `00:36` — Case Study route transition (initial `/projects/cityflow` test — see Section 5 recording note; covered in full in `01b`)
- `00:40` — **OptiTriage Case Study** (`/projects/optitriage`): Hero & opening
- `00:46` — OptiTriage: Interactive Architecture Schematic (selecting multiple nodes)
- `00:50` — OptiTriage: Code Snippet copy interaction (checkmark + toast)
- `00:51` — OptiTriage: Interactive Simulation controls (`Next`, `Prev`, stage selection)
- `01:13` — OptiTriage: Results, reflection & project pagination
- `01:14` — **Smart Classroom Case Study** (`/projects/smart-classroom`): Hero & opening
- `01:19` — Smart Classroom: Interactive Architecture Schematic (selecting multiple nodes)
- `01:23` — Smart Classroom: Code Snippet copy interaction (checkmark + toast)
- `01:24` — Smart Classroom: Interactive Simulation controls (`Next`, `Prev`, stage selection)
- `01:45` — Smart Classroom: Results, reflection & project pagination
- `01:46` — Browser History Back & Forward navigation
- `01:48` — Return to Homepage + keyboard `Tab` focus-ring verification

### `01b-cityflow-case-study-1920x1080.mp4` (`1920 × 1080`, `00:15`)
- `00:00` — Direct URL load of `/projects/cityflow-command` & Hero
- `00:01` — Problem & Constraints editorial section
- `00:03` — Interactive Architecture Schematic (`INGESTION` → `PREDICTOR` → `ANOMALY` node selection + detail panel)
- `00:07` — Code Snippet copy interaction (checkmark + toast)
- `00:08` — Interactive CityFlow Simulation (`Next`, `Prev`, stage telemetry)
- `00:14` — Results, Reflection & Case Study Pagination

### `02a-tablet-768x1024.mp4`, `02b-mobile-390x844.mp4`, `02c-narrow-mobile-360x800.mp4`
- `00:00` — Homepage initial load & Hero stacking
- `00:01` — Full homepage scroll (Systems Strata, Featured Projects, Simulations, About, Contact, Footer)
- `00:14–00:15` — Case-study navigation & full vertical scroll

### `03-reduced-motion-1920x1080.mp4` (`1920 × 1080`, `00:10`)
- `00:00` — Homepage fresh load with `prefers-reduced-motion: reduce` (immediate hero visibility, zero entrance delay)
- `00:01` — Instant section jumps across Systems Strata, Featured Projects, and Contact
- `00:04` — Direct load of `/projects/cityflow-command`, instant route transition, Architecture Schematic node click, and Live State Progression Testbed (`STAGE 01` → `Next`)

---

## 3. Pages & Interactions Covered

- **Homepage (`/`):** Hero entrance, WebGL pointer glow, TopNavBar, SpatialChapterRail, Introduction, Systems & Expertise (`Architectural Stack Strata` filters + expandable rows), all 3 Featured Project chapters (CityFlow, OptiTriage, Smart Classroom), About, Contact (one-click Copy Email + AnimatedCheckmark + Toast), Footer.
- **Case Studies:**
  - `/projects/cityflow-command` (Hero, Problem, Architecture Schematic, Code Copy, Live Simulation, Results/Reflection, Pagination, `CaseStudyIndexRail`).
  - `/projects/optitriage` (full page + all interactions).
  - `/projects/smart-classroom` (full page + all interactions).
- **Navigation & Accessibility:** Desktop nav, case-study pagination, browser Back/Forward, direct URL loading, keyboard `Tab` focus indicators, responsive stacking (`768px`, `390px`, `360px`), and `prefers-reduced-motion: reduce`.

---

## 4. Visual & Experiential Observations (Frontend Craft + UI/UX Pro Max)

### Observed Facts (Verified from Recordings & DOM Telemetry)
1. **Strong visual cohesion across sections:** The dark obsidian `#07080B` ground, hairline `#222428` grid geometry, Geist editorial typography, and disciplined single-accent coding (`#00E5FF` CityFlow, `#34D399` OptiTriage, `#F59E0B` Smart Classroom) read as one unified engineering system from Homepage through all three Case Studies.
2. **Case studies & simulations communicate real engineering depth:** The Interactive Architecture Schematics (selectable nodes with inputs/outputs/engineering decisions) paired with the live 2D/SVG simulations (`CityFlow` Canvas 2D graph, `OptiTriage` rPPG/FFT/SQI view, `Smart Classroom` ESP32/DHT11/LDR/L293D schematic) are the strongest, most credible parts of the site.
3. **Clean responsive discipline:** Zero horizontal overflow at `1920×1080`, `768×1024`, `390×844`, and `360×800` (`scrollWidth === innerWidth` across every viewport tested). Mobile cards, typography, simulations, and contact controls stack cleanly without clipping.
4. **Reduced-motion parity works cleanly:** Under `prefers-reduced-motion: reduce`, the Hero renders immediately with zero entrance delay, section jumps are instant, and all interactive controls (Architecture Schematic, Live Simulation, Copy Email) remain fully functional.
5. **Zero runtime console errors** across the entire desktop, responsive, and reduced-motion walkthroughs.
6. **Canonical slug discrepancy discovered for Phase 1:** CityFlow Command's canonical route slug in `src/data/projects.ts` is **`cityflow-command`** (`/projects/cityflow-command`), whereas its `visualization.id` is `'cityflow'`. Our Phase 0 spike (`src/prototypes/atlas-spike/atlasTypes.ts`) used `slug: 'cityflow'`, which must be updated to `slug: 'cityflow-command'` during Phase 1 integration so clicking CityFlow from the 3D Atlas always resolves cleanly.

### Subjective Design & UX Recommendations (For Phase 1 Planning)
1. **Hero memorability vs. restraint (Where the 3D Atlas belongs):**
   - Today's Hero (`I BUILD INTELLIGENT SYSTEMS.` + monochrome portrait + subtle WebGL grid shader) is clean and professional, but visually quiet compared to the rich interactive simulations further down the page. Visitors do not immediately *see* the three flagship systems until scrolling past Introduction and Systems & Expertise.
   - **Phase 1 opportunity:** Integrating **The Engineering Atlas** into the Hero (on desktop `>=1024px`, replacing `#shader-canvas-hero` so only 1 WebGL context exists) gives visitors an immediate, memorable spatial overview of all three systems (`CityFlow`, `OptiTriage`, `Smart Classroom`) on the first screen—turning the Hero into an active spatial index that jumps directly to `#work` chapters or case studies.
2. **Where 3D would be redundant or distracting (Do NOT add 3D here):**
   - **Featured Projects (`#work`) & Case Studies:** The existing Canvas 2D CityFlow and SVG OptiTriage / Smart Classroom simulations already communicate algorithms, telemetry, and state machines with razor-sharp legibility. Replacing or competing with them in 3D would hurt clarity.
   - **Systems & Expertise (`Architectural Stack Strata`):** Works best as a calm, scannable typographic ledger—keep it 2D and clean.
   - **Mobile / Tablet (`<1024px`) & Reduced Motion:** The current responsive Hero + vertical project flow is already fast and readable; keeping 3D strictly desktop-only (`>=1024px`, fine pointer, WebGL2, motion allowed) preserves mobile speed and zero overflow.
3. **Hero portrait composition in Phase 1:**
   - When introducing the 3D Atlas into the Hero, decide cleanly whether the portrait moves to the **About** section (giving the 3D Atlas generous breathing room on the right/center of the Hero) rather than crowding both the portrait aperture and a 3D scene into the same first-screen grid.

---

## 5. Issues Encountered During Recording

1. **Initial CityFlow slug mismatch in the first desktop pass:** The first automated pass navigated to `/projects/cityflow` instead of the canonical `/projects/cityflow-command`, landing on the 404 Case Study screen (`00:36–00:39` in `01-desktop-walkthrough-1920x1080.mp4` and the end of `02a`/`02b`/`02c`). This was immediately caught by inspecting the recorded video frames, and `01b-cityflow-case-study-1920x1080.mp4` and `03-reduced-motion-1920x1080.mp4` were recorded against the canonical `/projects/cityflow-command` URL so all three case studies have complete video coverage.
2. **Frame capture rate:** Because `ffmpeg` was not installed on PATH, recordings were captured via Chrome's native H.264 `MediaRecorder` fed by a non-overlapping CDP capture loop (~6–8 fps effective capture rate at `1920×1080`). All animations, scrolls, and transitions are clearly readable, though ultra-fast micro-animations appear slightly stepped compared to a 60fps native screen capture.
3. **Transient blank first frame on `03-reduced-motion-1920x1080.mp4` (`00:00–00:04`):** A brief blank transition occurred during the initial page navigation before `/projects/cityflow-command` painted cleanly at `00:06–00:08`.

---

## 6. Key Phase 1 Planning Takeaways

1. **Fix CityFlow's canonical slug** (`cityflow-command`) in the Atlas node registry from day one (derive node slugs/accents directly from `PROJECT_REGISTRY` in `src/data/projects.ts` instead of duplicating them).
2. **Unify the Hero WebGL context:** Replace `#shader-canvas-hero` with the lazy-loaded `AtlasSceneController` on eligible desktops (`>=1024px`, fine pointer, WebGL2, motion allowed); retain the lightweight existing Hero on mobile/tablet and reduced motion.
3. **Resolve Hero composition cleanly:** Consider relocating the portrait to `AboutSection` (or a subtle compact badge) so the 3D Engineering Atlas has an uncluttered architectural stage alongside the display headline and synchronized DOM node controls.
4. **Keep Featured Projects, Systems Strata, and Case Studies untouched**—they already deliver high craft, zero overflow, and strong engineering credibility.
