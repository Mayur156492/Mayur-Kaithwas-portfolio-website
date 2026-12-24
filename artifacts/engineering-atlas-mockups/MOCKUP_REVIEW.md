# Engineering Atlas — Hero Composition Mockup Review

**Repository:** `D:\Mayur-portfolio`  
**Branch:** `feature/engineering-atlas-3d` (HEAD `783f91c`)  
**Exploration Route (dev-only):** `/__atlas-mockups` (`?variant=a|b&node=cityflow|optitriage|smart-classroom|overview`)  
**Review Frameworks:** **Frontend Craft** & **UI/UX Pro Max**  
**Status:** Design exploration only — zero production Hero, Homepage, or registry files modified.

---

## 1. Visual Deliverables Saved in `artifacts/engineering-atlas-mockups/`

| Screenshot | Composition | Viewport | State |
|---|---|---|---|
| `mockup-a-1920-cityflow.png` | Mockup A — Editorial + Atlas | `1920 × 1080` | Initial CityFlow-focused |
| `mockup-a-1920-optitriage.png` | Mockup A — Editorial + Atlas | `1920 × 1080` | OptiTriage selected |
| `mockup-a-1920-smart-classroom.png` | Mockup A — Editorial + Atlas | `1920 × 1080` | Smart Classroom selected |
| `mockup-b-1920-cityflow.png` | Mockup B — Immersive Atlas | `1920 × 1080` | Initial CityFlow-focused |
| `mockup-b-1920-optitriage.png` | Mockup B — Immersive Atlas | `1920 × 1080` | OptiTriage selected |
| `mockup-b-1920-smart-classroom.png` | Mockup B — Immersive Atlas | `1920 × 1080` | Smart Classroom selected |
| `mockup-a-tablet-768x1024.png` | Mockup A (Preferred) — Responsive | `768 × 1024` | Static SVG Atlas Blueprint (`0` WebGL) |
| `mockup-a-mobile-390x844.png` | Mockup A (Preferred) — Responsive | `390 × 844` | Static SVG Atlas Blueprint (`0` WebGL) |

---

## 2. Layout & Composition Comparison: Mockup A vs. Mockup B

### Mockup A — **Editorial + Atlas** (Preferred Direction)
- **Structure:** 12-column asymmetric split (`lg:col-span-5` editorial column on the left; `lg:col-span-7` framed 3D Atlas viewport + synchronized 4-node selector dock + contextual Case Study readout strip on the right).
- **Portrait relocation:** Relocates the existing monochrome portrait aperture to **Section 04 (`AboutSection`)** so the Hero's right 7 columns belong exclusively to the Engineering Atlas without crowding two competing focal objects on the first screen.
- **Strengths:**
  - **Zero text-over-3D collision:** At every camera angle (Overview, CityFlow, OptiTriage, Smart Classroom), the display headline and positioning copy sit on clean obsidian `#07080B` space with uncompromised contrast and scannability.
  - **Clear visual hierarchy:** Visitors read identity + headline + CTAs first, then immediately see the framed 3D Atlas with explicit `CLICK WORLD OR SELECT BELOW` affordance and synchronized controls directly beneath the stage.
  - **Seamless transition into the rest of the site:** Matches the architectural hairline framing used in `SystemsGraph`, `ProjectSection`, and `CaseStudyPage`.
- **Weaknesses:**
  - Slightly less dramatic/cinematic on first impression than a full-bleed 3D canvas.

### Mockup B — **Immersive Atlas** (Alternative Direction)
- **Structure:** Full-bleed (`inset-0`) 3D Engineering Atlas occupying the entire Hero viewport, with a calibrated dark-obsidian left/bottom contrast scrim (`rgba(7,8,11,0.92)` → `rgba(7,8,11,0.16)`), editorial headline overlaid on the left, and a unified spatial HUD selector + readout bar anchored along the bottom edge.
- **Strengths:**
  - Maximum spatial scale and dramatic first impression; the three architectural worlds immediately fill the screen.
  - Bottom HUD dock keeps all 4 node buttons, active description, and `INSPECT ↗` CTA in one clean horizontal band.
- **Weaknesses:**
  - **Observed text/geometry competition:** In `mockup-b-1920-optitriage.png` and `mockup-b-1920-smart-classroom.png`, bright emerald rings and amber sensor truss lines sweep directly behind the left display headline (`INTELLIGENT SYSTEMS.`). Even with a dark gradient scrim, high-contrast colored wireframes behind colored display text add visual noise and risk contrast degradation at intermediate desktop widths (`1024–1280px`).
  - Requires per-viewport camera-offset tuning so focused 3D worlds stay clear of the left text block across `1024px`, `1280px`, `1440px`, and `1920px`.

---

## 3. Typography & Visual Hierarchy

- **Preserved tokens:** Exact `#07080B` obsidian ground, `#F4F5F8` primary display ink, `#A1A8B8` body copy, `#6C8CFF` architectural blueprint accent, and canonical project accents (`#00E5FF` CityFlow, `#34D399` OptiTriage, `#F59E0B` Smart Classroom) read directly from `PROJECT_REGISTRY`.
- **Type scale:** Geist display headline (`clamp(2.65rem, 5.2vw, 4.9rem)` in Mockup A; `clamp(2.8rem, 5.4vw, 5.1rem)` in Mockup B) keeps a strict 3-line lockup (`I BUILD / INTELLIGENT / SYSTEMS.`) with `-0.045em` tracking and `0.9` line-height.
- **Hierarchy order:**
  1. Identity tag + Display Headline + Positioning Copy
  2. Primary CTA (`EXPLORE WORK ↓`) & Secondary CTA (`GITHUB ↗`)
  3. Interactive Engineering Atlas stage
  4. Synchronized Node Selector (`00–03`) + Contextual Case Study link (`CASE STUDY ↗`)
  5. Bottom Scroll Indicator

---

## 4. Atlas Geometry & Materials

- **Architectural restraint:** Matte obsidian massing (`#0E1015` / `#151923`), crisp hairline `EdgesGeometry` / `LineSegments`, and restrained single-accent telemetry pulses—zero glossy PBR reflections, zero smoked-glass cards, zero decorative particle clouds.
- **Three distinct engineering worlds:**
  1. **CityFlow Command (`#00E5FF`):** Procedural isometric city grid (`InstancedMesh` towers), cyan street corridors, instanced moving traffic telemetry bars, and a central intersection anomaly ring.
  2. **OptiTriage (`#34D399`):** Octagonal signal-processing plinth, harmonic concentric emerald signal rings, instanced triage pipeline slats, and a live 3D ECG/rPPG waveform.
  3. **Smart Classroom (`#F59E0B`):** Elevated architectural room truss, central ESP32 controller hub, 16 instanced ceiling sensor nodes, converging amber signal vectors, and traveling telemetry packets.

---

## 5. Project Selection Behavior

- **Initial state:** Opens focused on **CityFlow Command** (the flagship isometric urban environment) so the most visually intricate architectural world anchors the first impression, while `00 Overview`, `02 OptiTriage`, and `03 Smart Classroom` remain one click away.
- **Dual-path discoverability:**
  - Top-right stage cue (`CLICK WORLD OR SELECT BELOW`) signals direct 3D raycast interaction.
  - Clicking any 3D world *or* any DOM button (`00–03`) smoothly tweens the GSAP camera to that world, updates `aria-pressed="true"`, highlights the active button's top accent bar, and updates the contextual readout + direct Case Study link (`/projects/cityflow-command`, `/projects/optitriage`, `/projects/smart-classroom`).
- **Canonical routing fix verified:** Slugs are pulled directly from `PROJECT_REGISTRY` (`cityflow-command`, `optitriage`, `smart-classroom`) so every Case Study CTA resolves cleanly.

---

## 6. Responsive Behavior (`1920×1080`, `768×1024`, `390×844`)

- **Desktop (`>=1024px`, fine pointer, WebGL2, motion enabled):** Renders the lazy-loaded vanilla Three.js Atlas inside the right 7-column architectural frame (Mockup A) or full-bleed stage (Mockup B).
- **Tablet (`768×1024`) & Mobile (`390×844`):** Capability gate skips the Three.js chunk (`canvasCount: 0`, zero WebGL overhead) and renders `StaticAtlasPreview`—a crisp inline SVG architectural blueprint showing the central core and all three selectable system topologies (`01 CITYFLOW`, `02 OPTITRIAGE`, `03 SMART CLASSROOM`), paired with the same 2×2 / 4-column DOM selector and direct Case Study button.
- **Overflow verification:** `0` horizontal overflow verified at `1920×1080`, `768×1024`, and `390×844`.

---

## 7. Accessibility Considerations

- **Keyboard parity:** Every project node is accessible via standard `<button>` elements inside a semantic `<nav>` with `aria-pressed`, visible `focus-visible:outline-2 focus-visible:outline-[#6C8CFF]` focus rings, and descriptive `aria-label`s on Case Study buttons.
- **Canvas opacity to assistive tech:** The WebGL `<canvas>` carries `aria-hidden="true"`, while the SVG fallback carries `role="img"` + descriptive `aria-label` and keyboard-focusable node controls.
- **Reduced motion:** Under `prefers-reduced-motion: reduce`, the capability gate skips fetching Three.js completely and renders `StaticAtlasPreview` immediately with zero entrance delay.

---

## 8. Expected Performance Implications

- **Zero main-bundle regression:** Reusing the Phase 0 lazy boundary (`React.lazy` + capability gate) keeps the initial entry chunk unchanged (`+0.00 kB` gzip) and defers the `141.51 kB` gzipped Three.js chunk to eligible desktops only.
- **Single WebGL context in Hero:** In Phase 1, mounting the Atlas on eligible desktops will **replace** the existing `#shader-canvas-hero` WebGL canvas so the Hero never holds two simultaneous WebGL contexts.
- **Offscreen & tab suspension:** Inherits `IntersectionObserver` (`threshold: 0.05`) and `document.visibilitychange` RAF suspension (`~140 fps` / `24` draw calls active, `0 fps` offscreen).

---

## 9. Recommendation: **Proceed with Mockup A — Editorial + Atlas**

**Why Mockup A is recommended for Phase 1:**
1. **Uncompromised editorial clarity:** The 5/7 asymmetric split guarantees that `I BUILD INTELLIGENT SYSTEMS.` and the primary CTAs never collide with moving cyan, emerald, or amber 3D wireframes at any desktop width (`1024px`–`1920px`).
2. **Cohesive architectural identity:** The framed spatial stage with `#6C8CFF` corner reticles, top coordinate HUD, and integrated selector dock feels native to *Spatial Blueprint & Living Telemetry* and transitions naturally into `SystemsGraph` and `ProjectSection`.
3. **Predictable responsive degradation:** Replacing the right-column 3D box with `StaticAtlasPreview` on `<1024px` and reduced motion preserves the exact layout rhythm and interaction model across every device.
4. **Clean portrait handoff:** Moving the portrait to `AboutSection` gives the Hero's Engineering Atlas proper prominence while giving `AboutSection` a strong human anchor.
