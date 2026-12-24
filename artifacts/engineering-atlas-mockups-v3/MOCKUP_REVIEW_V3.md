# Engineering Atlas — v3 Composition & Industrial Design Review

**Repository:** `D:\Mayur-portfolio`  
**Branch:** `feature/engineering-atlas-3d` (HEAD `783f91c`)  
**Preview Route (dev-only):** `http://localhost:3000/__atlas-mockups?variant=a`  
**Scope:** Strictly isolated inside `src/prototypes/atlas-mockups/`. Zero production Hero, HomePage, project registry, case study, simulation, or global token files were modified.

---

## 1. Summary of v3 Refinements (v2 → v3)

### Priority 1 — Camera Framing & Exhibit Isolation (`exhibitionGeometry.ts`)
- **Wider spatial separation:** Positioned exhibits at CityFlow `(-4.7, 0, 2.5)`, OptiTriage `(5.1, 0, 1.1)`, Smart Classroom `(-0.2, 0, -5.5)` around a compact sculpted central core (`height ~1.53`).
- **CityFlow (`mockup-a-v3-1920-cityflow.png`):** Elevated camera to `(-9.8, 6.0, 8.2)` so the entire `5.15 × 5.15` city platform sits with comfortable margins, the central core is never cropped, and the central intersection anomaly ring is clearly exposed.
- **OptiTriage (`mockup-a-v3-1920-optitriage.png`):** Pulled back to `(9.5, 4.6, 6.2)` so the entire octagonal platform sits comfortably inside the frame with zero bottom clipping.
- **Smart Classroom (`mockup-a-v3-1920-smart-classroom.png`):** Tightened framing to `(-0.45, 3.85, -1.05)` with zero background exhibit distractions.
- **Overview (`mockup-a-v3-1920-overview.png`):** Pulled back and recentered to `(0.25, 9.8, 16.4)` looking at `(0.1, 0.2, -0.55)` so all three exhibits (CityFlow left, OptiTriage right, Smart Classroom rear-center) sit cleanly inside the frame with zero left-edge cropping.

### Priority 2 — Responsive Stage Composition (`MockupAEditorialAtlas.tsx`)
- Replaced fixed breakpoint heights with a viewport-height-aware clamp: `lg:h-[clamp(360px,50vh,580px)]`.
- Moved the interaction hint (`CLICK EXHIBIT OR SELECT BELOW`) to the bottom-right corner of the 3D stage to prevent top-edge pill crowding at `1024px`.
- Adjusted selector button padding/tracking (`px-2.5 xl:px-3`, `text-[10px] xl:text-[11px]`, `whitespace-nowrap`) so `03 SMART CLASSROOM` renders in full without truncation at `1024×768`.
- **Empirical above-the-fold verification (`caseStudyVisibleAboveFold`):**
  - `1920 × 1080`: **Pass** (CTA bottom `887px / 1080px`, `0` overflow, `0` truncation)
  - `1440 × 900`: **Pass** (CTA bottom `752px / 900px`, `0` overflow, `0` truncation)
  - `1280 × 800`: **Pass** (CTA bottom `677px / 800px`, `0` overflow, `0` truncation — v2 vertical clipping fully resolved)
  - `1024 × 768`: **Pass** (CTA bottom `651px / 768px`, `0` overflow, `0` truncation — v2 label truncation fully resolved)

### Priority 3 — Smart Classroom Industrial Design (`exhibitionGeometry.ts`)
- Tightened the testbench footprint from `4.6 × 3.6` to `3.85 × 2.85` with a recessed matte workbay (`3.46 × 2.46`), eliminating empty corner tray space.
- Added a recessed PCB mounting cradle and **4 visible copper standoffs** elevating the ESP32 board.
- Replaced fragile 1px hairline wires with **3D extruded physical bus channels** (anodized dark-slate sleeves with raised amber signal rails) linking DHT11 → ESP32, LDR → ESP32, ESP32 → L293D, and L293D → DC Motor/Fan.

### Priority 4 — OptiTriage Laboratory Refinement (`exhibitionGeometry.ts`)
- Rebuilt all four radial signal-processing modules as **multi-part layered enclosures** (anodized lower chassis, stepped slate upper cap, metallic coaxial connector port stubs facing the optical turret, and restrained emerald status bars).
- Added physical extruded emerald bus channels connecting each module to the central optical turret, plus a machined signal-bridge pillar and conduit linking the turret directly to the brushed-metal-trimmed oscilloscope display.

### Priority 5 — CityFlow Architectural Refinement (`exhibitionGeometry.ts`, `exhibitionMaterials.ts`)
- Added an instanced layer of **recessed horizontal architectural facade bands** across mid/tall towers alongside the brushed-metal rooftop penthouses.
- Widened the central intersection plaza slightly and paired the animated anomaly ring with a crisp inner marker so intersection telemetry is immediately visible.
- Tuned the emergency priority corridor material (`#00A8C6` diffuse + `#00E5FF` emissive at `0.92`) to retain recognizable cyan identity under ACES tone mapping.

---

## 2. Saved v3 Screenshots (`artifacts/engineering-atlas-mockups-v3/`)

| File | Viewport | State | Overflow | WebGL Canvas | Above-Fold CTA |
|---|---:|---|---:|---:|---:|
| `mockup-a-v3-1920-cityflow.png` | `1920 × 1080` | CityFlow Command | None | `1` | Yes (`887px`) |
| `mockup-a-v3-1920-optitriage.png` | `1920 × 1080` | OptiTriage | None | `1` | Yes |
| `mockup-a-v3-1920-smart-classroom.png` | `1920 × 1080` | Smart Classroom | None | `1` | Yes |
| `mockup-a-v3-1920-overview.png` | `1920 × 1080` | All 3 Exhibits Overview | None | `1` | Yes |
| `mockup-a-v3-1440x900-cityflow.png` | `1440 × 900` | CityFlow Command | None | `1` | Yes (`752px`) |
| `mockup-a-v3-1280x800-cityflow.png` | `1280 × 800` | CityFlow Command | None | `1` | Yes (`677px`) |
| `mockup-a-v3-1024x768-cityflow.png` | `1024 × 768` | CityFlow Command | None | `1` | Yes (`651px`) |
| `mockup-a-v3-tablet-768x1024.png` | `768 × 1024` | Static SVG Fallback | None | `0` | N/A (stacked) |
| `mockup-a-v3-mobile-390x844.png` | `390 × 844` | Static SVG Fallback | None | `0` | N/A (stacked) |

---

## 3. Honest Remaining Limitations

1. **Subtle peripheral background presence:** In `mockup-a-v3-1920-cityflow.png` and `mockup-a-v3-1920-optitriage.png`, a small edge of the neighboring exhibit (Smart Classroom in the far background) remains visible near the top border of the frame. It no longer collides with the OptiTriage oscilloscope silhouette or crowds the CityFlow HUD, and actually reinforces that all three exhibits share one continuous spatial floor—though if complete solo isolation is preferred in Phase 1, subtle fog falloff (`FogExp2` density `0.028`) can fade distant exhibits further.
2. **Overview upper headroom:** In `mockup-a-v3-1920-overview.png`, all three exhibits now fit cleanly without cropping, leaving ~22% quiet dark backdrop above Smart Classroom (acceptable for the top-left HUD pill, though a slight downward camera-target shift in Phase 1 could fill an extra 5–8% vertically).
3. **Tablet/Mobile vertical stacking:** At `768×1024` and `390×844`, the Case Study button sits naturally just below the initial fold under the static SVG blueprint + 2×2 selector grid, which is standard for stacked mobile Hero flows with zero overflow or WebGL cost.

---

## 4. Validation Summary

- `npm run lint` (`tsc --noEmit`): **Pass (0 errors)**
- `npm run build`: **Pass** (main entry chunk unchanged; zero v3 mockup code in `dist/assets/*.js`)
- `git diff --check`: **Pass**
- **Scope check:** Zero production Hero, HomePage, project registry, case study, simulation, or global token modifications; nothing committed or pushed.
