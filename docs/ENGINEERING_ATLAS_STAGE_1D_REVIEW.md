# Engineering Atlas Stage 1D review

The production Atlas integration is ready to checkpoint on `feature/engineering-atlas-3d`. This review builds on the Phase 0 checkpoint `783f91c` and the tested Stage 1C-B working tree. Keep both prototype routes and the visual evidence available while the remaining scope is decided.

## Verified baseline

| Check | Evidence |
|---|---|
| Active desktop performance | Foreground Brave, Chromium 159, at 1536 × 748 CSS px. Twenty active CityFlow samples over 10 seconds reported 144 FPS and 6.95–7.00 ms, all below 16.6 ms. Draw calls 105, triangles 8,182, DPR 1.25. |
| Foreground offscreen suspension | Offscreen with the document visible, RAF stopped and FPS reached zero. Returning to the Hero resumed rendering with one canvas. |
| Dynamic reduced motion | At 1536 × 448 with DevTools docked, switching to `reduce` disposed the controller, stopped RAF and showed the SVG. Clearing the preference restored one active canvas. |
| Current validation | `npm run lint`, `npm run build` and `git diff --check` passed. The production build was isolated in a scratch output directory. |
| Production bundle | Main entry 533.39 kB raw / 173.03 kB gzip. Lazy Atlas controller 566.62 kB raw / 142.35 kB gzip. The main entry references the lazy chunk and the Three.js renderer marker is in that chunk. Retired shader, prototype routes and dev telemetry markers were absent from emitted production JavaScript. The build retains Vite's 500 kB raw chunk advisory. |

The timing run applies to the CityFlow exhibit on this device. The preferences test also surfaced 155–186 ms React change-handler entries in verbose DevTools logging. That measurement covers the preference change and is separate from steady-state frame time. The console showed six extension content-script warnings, and the browser Issues panel showed one blocked CSP eval without an attributable source.

## Findings for Stage 1D

1. **Skip the probe on known fallback paths.** `src/components/Hero/atlas/atlasCapabilities.ts` calls `supportsWebGL2()` before checking the desktop width, pointer and motion gates. On a fresh fallback load it can create and release a temporary WebGL2 context even though the page shows the SVG, downloads no Three.js controller and mounts no Hero canvas. Check the early gates first. For a regression check, count WebGL context creation on fresh 390 × 844, 768 × 1024, coarse-pointer desktop and reduced-motion desktop loads, then verify an eligible desktop can still create the renderer and switch preferences.
2. **Keep the production split.** The lazy Atlas chunk is below the 160 kB gzip target. The main entry is 2.08 kB gzip above Stage 1B and 2.41 kB above the Phase 0 baseline. Keep the inline SVG for immediate fallback paint. Review any bundle changes against both baselines.
3. **Decide the role of the prototype before cleanup.** `/__atlas-spike` provides a small renderer benchmark and `/__atlas-mockups` provides a visual comparison. Production JavaScript already excludes both. Tailwind can still scan their utility classes, so measure production CSS before proposing an exclusion. Preserve `src/prototypes/` and `artifacts/` in the branch checkpoint, including the V1–V3 reports, screenshots and walkthroughs.

## Proposed implementation scope

Make the capability-gate correction first, then rerun typecheck, build, the fallback context-count regression and the foreground motion toggle. Review any route or prototype retirement as a separate decision after that result. Checkpoint Stage 1D implementation on the same Engineering Atlas branch.

## Stage 1D closeout

The production capability gate now checks width, pointer type and reduced motion before probing for WebGL2. Both dev routes remain available for visual comparison, including the next Hero prototype.

| Fresh production visit | WebGL context calls before → after | Result after |
|---|---:|---|
| Mobile, 390 × 844 | 1 → 0 | SVG, zero Hero canvases, no controller request |
| Tablet, 768 × 1024 | 1 → 0 | SVG, zero Hero canvases, no controller request |
| Coarse-pointer desktop, 1280 × 800 | 1 → 0 | SVG, zero Hero canvases, no controller request |
| Reduced-motion desktop, 1440 × 900 | 1 → 0 | SVG, zero Hero canvases, no controller request |

The fresh-load comparison used isolated headless Chrome 159.0.8154.113 on Windows with software WebGL. A pre-page hook counted WebGL context calls, including calls on detached probe canvases. At 1440 × 900 with a fine pointer and motion enabled, Chrome created the capability probe and renderer, with one mounted Hero canvas. Switching to reduced motion removed the canvas without another WebGL call. Restoring motion mounted one canvas without repeating the capability probe, and the CityFlow link reached `/projects/cityflow-command`. No JavaScript exceptions were observed.

The motion toggle also passed in foreground Brave at 1536 × 448 with DevTools docked. The document stayed visible. Reduced motion yielded a disposed renderer, stopped RAF, zero canvases and the SVG. Clearing it restored active RAF and one canvas.

TypeScript and the production build passed. Main JavaScript is 533.40 kB raw / 172.99 kB gzip. The lazy controller remains 566.62 kB raw / 142.35 kB gzip, and production CSS remains 52.92 kB raw / 10.11 kB gzip. Vite still reports its raw chunk-size advisory.
