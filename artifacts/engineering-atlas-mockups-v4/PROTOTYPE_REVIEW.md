# Interactive Atlas Hero prototype

Open `/__atlas-mockups?variant=c&clean=1` on the Vite dev server. Variant A remains available at `/__atlas-mockups?variant=a&clean=1` for comparison. Omit `clean=1` to use the comparison controls.

## Review sequence

1. Start in Overview and check whether the three exhibits and the project selector read together.
2. Select CityFlow. The camera shifts above the city grid so the central arterial is visible.
3. Simulate a blockage. J-05 is marked, traffic on the central lanes stops crossing the junction, and the cyan route draws along the south bypass through J-08.
4. Reset the simulation or open the existing CityFlow case study.

The demonstration uses the existing CityFlow model and junction coordinates for a scripted incident. The SVG gives a static route diagram with the same controls and status for fallback visitors. The other exhibits open with their captions and case-study links.

## Captures

- [Variant A and Variant C at CityFlow](a-c-comparison.png)
- [Overview, 1440 × 900](c-desktop-overview.png)
- [Initial CityFlow route, 1440 × 900](c-desktop-cityflow.png)
- [J-05 blockage, 1440 × 900](c-desktop-blocked.png)
- [J-08 reroute, 1440 × 900](c-desktop-rerouted.png)
- [J-08 reroute, 1024 × 768](c-compact-rerouted.png)
- [SVG reroute, 390 × 844](c-mobile-rerouted.png)

## Original verification

Headless Chrome 159 on Windows passed the Overview, CityFlow, blockage, reroute, reset and rapid exhibit-switch sequence. The desktop run used the keyboard to simulate the blockage and verified the CTA reached `/projects/cityflow-command`. Both earlier mockup variants rendered.

| Viewport | Canvas | Result |
|---|---:|---|
| 1440 × 900 | 1 | CityFlow fits after the camera adjustment. Case-study button ends at 745 px. |
| 1024 × 768 | 1 | Case-study button ends at 685 px. No horizontal overflow. |
| 390 × 844 and 360 × 800 | 0 | SVG displays the reroute with zero WebGL context calls, zero exhibition controller requests and no horizontal overflow. |
| 1440 × 900, reduced motion | 0 | SVG updates directly to the bypass with zero WebGL context calls or exhibition controller requests. |

TypeScript, the production build and the source diff check passed. The compiled JavaScript excludes the prototype route and controller. Main JavaScript remains 172.99 kB gzip and the production Atlas controller remains 142.35 kB gzip. Prototype CSS is scoped to the dev route, and emitted production CSS is 10.10 kB gzip. This run used software WebGL and did not benchmark GPU frame time for the prototype.

## Mobile 3D revision

Variant C now uses the same scene geometry, lights, exhibit controls and CityFlow sequence on supported touch devices. It fits the camera to the narrower stage, caps the touch render resolution at 1.25×, and lets visitors scroll vertically or pinch to zoom over the canvas. The SVG remains available for reduced motion, unavailable WebGL2 and renderer failures. This revision is scoped to the dev-only prototype.

- [Mobile 3D overview, 390 × 844](mobile-3d-overview.png)
- [Mobile 3D reroute, 390 × 844](mobile-3d-rerouted.png)

Chrome device emulation at 390 × 844 and 360 × 800 used touch input to select CityFlow, trigger the blockage, see the bypass and reset. Both sizes used one canvas and fit the viewport without horizontal overflow. Enabling reduced motion on touch switched to the SVG, and clearing it restored one canvas. Fresh reduced-motion loads created zero WebGL contexts. With WebGL2 forced unavailable, the SVG and route controls worked without fetching the renderer. This was tested in Chrome emulation. Physical-phone frame rate remains unmeasured.

A vertical swipe starting on the canvas scrolled the page at both phone sizes. Lint and build passed, and the production assets matched the preceding checkpoint byte for byte.

## Overview composition revision

The Overview camera now looks down onto a single exhibition platform. Colored traces join the three project models to the central hub, and nameplates identify each exhibit before visitors select it. The platform and nameplates appear in Overview and disappear in each focused exhibit view so they leave room for the CityFlow route and other project details.

- [Revised desktop Overview, 1440 × 900](overview-platform-desktop.png)
- [Original desktop Overview, 1440 × 900](c-desktop-overview.png)
- [Revised mobile Overview, 390 × 844](overview-platform-mobile.png)

Chrome checks at 1440 × 900, 1024 × 768, 390 × 844 and 360 × 800 selected all three exhibits and returned to Overview with one canvas and no horizontal overflow. Lint and the production build passed. Built production assets match the previous checkpoint byte for byte.

## OptiTriage signal-quality simulation

Open `/__atlas-mockups?variant=c&node=optitriage&clean=1` on the dev server. **Add signal noise** turns the monitor trace and gate indicator amber, marks the reading withheld and clears the example pulse value. **Reset signal** restores the clean trace and sample. The SVG fallback uses the same synthetic waveform and before-and-after state. The example value is illustrative, and the demo uses zero camera requests.

- [Desktop clean signal](optitriage-desktop-clean.png)
- [Desktop reading withheld](optitriage-desktop-noisy.png)
- [Mobile 3D reading withheld](optitriage-mobile-noisy.png)
- [Reduced-motion signal diagram](optitriage-mobile-reduce-noisy.png)

Chrome checked keyboard activation and reset, touch at 390 × 844 and 360 × 800, 1440 × 900 and 1024 × 768 desktop layouts, exhibit switching and the case-study route. It also verified the SVG and controls with mobile reduced motion and with WebGL2 forced unavailable. CityFlow still completed the reroute after leaving OptiTriage. Lint and the production build passed, and emitted production assets match the previous checkpoint byte for byte.

## Smart Classroom temperature simulation

Open `/__atlas-mockups?variant=c&node=smart-classroom&clean=1` on the dev server. **Raise temperature** starts a simulated DHT11-to-ESP32 sequence at 24.0 °C. The first step reaches 32.0 °C and activates the buzzer. The second reaches 35.4 °C and starts the fan motor while the buzzer stays active. The 3D board lights the active outputs and spins the fan. The static schematic highlights the same sensor and actuator paths. **Reset simulation** returns both outputs to idle.

- [Desktop idle](smart-classroom-desktop-idle.png)
- [Desktop buzzer active](smart-classroom-desktop-warning.png)
- [Desktop buzzer and motor active](smart-classroom-desktop-motor.png)
- [Mobile 3D with both outputs active](smart-classroom-mobile-motor.png)
- [Reduced-motion schematic with both outputs active](smart-classroom-mobile-reduce-motor.png)

Chrome exercised the temperature sequence and reset at desktop layouts of 1440 × 900 and 1024 × 768 and touch layouts of 390 × 844 and 360 × 800. The desktop run verified exhibit switching, the case-study link, and the CityFlow and OptiTriage controls. Reduced motion and forced WebGL2 unavailability both kept the schematic controls working at 390 × 844. TypeScript and the production build passed, and the emitted production assets match the previous checkpoint byte for byte.
