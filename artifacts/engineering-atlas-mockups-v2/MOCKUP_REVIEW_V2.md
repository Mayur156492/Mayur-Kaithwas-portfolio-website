# Engineering Atlas — Visual Clarity Redesign Review (v2)

**Repository:** `D:\Mayur-portfolio`  
**Branch:** `feature/engineering-atlas-3d` (HEAD `783f91c`)  
**Preview Route (dev-only):** `http://localhost:3000/__atlas-mockups?variant=a`  
**Scope:** Visual prototype redesign restricted to `src/prototypes/atlas-mockups/` only. Zero production components, registry files, simulations, or global design tokens were modified.

---

## 1. What Changed from v1 to v2

The v1 prototype relied on `#0E1015` near-black geometry against `#07080B` background with neon wireframes, causing the 3D structures to disappear into the dark canvas.

**v2 redesigns the Atlas as an Illuminated Architectural Engineering Exhibition:**

### A. Materials (`exhibitionMaterials.ts`)
- **Stage separation:** Lifted the internal exhibition stage backdrop to `#0B0F18` with a matte `#0D111A` floor plane receiving soft contact shadows, separating the 3D exhibit clearly from the surrounding `#07080B` page ground.
- **Readable multi-tone solid surfaces:** Replaced near-black blocks with physically readable architectural graphite (`#1C2333`), anodized slate trim (`#2F3B52`), two-tier architectural concrete/slate buildings (`#52627A` and `#39475E`), brushed alloy (`#7B8CA3`), matte PCB green-charcoal (`#1B2D2A`), and metallic copper header pins (`#C78D46`).
- **Controlled project illumination:** Used restrained emissive materials (`emissiveIntensity: 0.85–1.35`) strictly on functional telemetry elements in canonical tokens (`#00E5FF` CityFlow, `#34D399` OptiTriage, `#F59E0B` Smart Classroom)—zero bloom, zero glossy plastic, zero ambient particle clouds.

### B. Studio Lighting & Contact Shadows (`ExhibitionAtlasController.ts`)
- **4-point architectural studio rig:**
  1. `HemisphereLight('#D6E4FF', '#192234', 1.2)` — lifts top faces cleanly so no roof or deck ever crushes to black.
  2. Warm-white key `DirectionalLight('#F8FAFC', 2.15)` with **`PCFSoftShadowMap` (`1024×1024`)** — creates crisp lit top faces, shaded side faces, and grounded contact shadows across every tower, board, and plinth.
  3. Cool fill `DirectionalLight('#93C5FD', 0.9)` — keeps shadow-side geometry legible.
  4. Back rim `DirectionalLight('#6C8CFF', 0.65)` — separates architectural silhouettes from the backdrop.
- **Dynamic focused accent `PointLight`:** Moves and tints smoothly (`#00E5FF`, `#34D399`, `#F59E0B`, `#6C8CFF`) to illuminate the currently selected exhibit.
- **Tone mapping:** Enabled `ACESFilmicToneMapping` (`exposure: 1.18`) for smooth highlight rolloff on brushed metal and clean midtone separation.

### C. Recognizable Physical Exhibits (`exhibitionGeometry.ts`)
1. **CityFlow Command — Living Smart City (`mockup-a-v2-1920-cityflow.png`):**
   - Two-tier solid graphite/slate plinth (`5.1 × 5.1`), recessed asphalt road deck, crossing arterial avenues, and one **highlighted cyan Emergency Priority Corridor**.
   - 30+ multi-height architectural towers across two distinct slate material tiers (`InstancedMesh`) with brushed-metal rooftop penthouses, all casting real soft shadows.
   - Moving instanced cyan vehicle telemetry units and a central intersection anomaly ring.
2. **OptiTriage — Medical Signal Laboratory (`mockup-a-v2-1920-optitriage.png`):**
   - Octagonal laboratory deck with a **central brushed-metal optical rPPG sensing turret**, recessed glass lens, and emerald capture ring.
   - Physical dark-slate **oscilloscope display monitor** behind the sensor rendering a live 3D emerald ECG/rPPG waveform.
   - Four machined radial signal-processing modules with emerald status indicators and a calibration ring.
3. **Smart Classroom — Physical Embedded Systems (`mockup-a-v2-1920-smart-classroom.png`):**
   - Physical **ESP32 microcontroller PCB** with brushed-metal RF shield can, USB port, and 24 instanced metallic copper GPIO header pins.
   - Recognizable peripheral hardware: **DHT11 sensor module**, **LDR optical dome sensor**, **L293D motor-driver IC**, and a **brushed-metal DC motor with a rotating 4-blade fan rotor** and amber actuation ring.
   - Physical wiring traces connecting sensors → ESP32 → L293D → Motor with traveling amber telemetry pulses.

### D. Composition & Framing (`MockupAEditorialAtlas.tsx`)
- Preserved Mockup A's 5/7 asymmetric editorial split (left Geist headline + CTAs untouched; right illuminated Atlas stage + synchronized `00–03` DOM selector + contextual Case Study bar).
- Tightened camera presets so each selected exhibit fills ~65–75% of the right viewport with clear depth separation and zero accidental cropping across `1920×1080`, `1280×800`, and `1024×768`.

---

## 2. Saved v2 Screenshots (`artifacts/engineering-atlas-mockups-v2/`)

| File | Viewport | State | Overflow | WebGL Canvas |
|---|---:|---|---:|---:|
| `mockup-a-v2-1920-cityflow.png` | `1920 × 1080` | CityFlow Command (Initial) | None | `1` |
| `mockup-a-v2-1920-optitriage.png` | `1920 × 1080` | OptiTriage Selected | None | `1` |
| `mockup-a-v2-1920-smart-classroom.png` | `1920 × 1080` | Smart Classroom Selected | None | `1` |
| `mockup-a-v2-1920-overview.png` | `1920 × 1080` | All 3 Exhibits Overview | None | `1` |
| `mockup-a-v2-1280x800-cityflow.png` | `1280 × 800` | CityFlow Command | None | `1` |
| `mockup-a-v2-1024x768-cityflow.png` | `1024 × 768` | CityFlow Command | None | `1` |
| `mockup-a-v2-tablet-768x1024.png` | `768 × 1024` | Static SVG Blueprint Fallback | None | `0` |
| `mockup-a-v2-mobile-390x844.png` | `390 × 844` | Static SVG Blueprint Fallback | None | `0` |

---

## 3. Ready for Review

All three exhibits are now immediately identifiable without reading captions, read as solid illuminated engineering models with real shadows and material separation, and preserve Mockup A's editorial clarity, keyboard accessibility, and zero-WebGL tablet/mobile fallback. Waiting for approval before planning Phase 1 production integration.
