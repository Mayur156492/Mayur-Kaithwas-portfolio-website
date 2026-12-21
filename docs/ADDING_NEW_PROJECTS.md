# Adding New Projects to the Portfolio

All portfolio projects, homepage showcase chapters, navigation project counts, and case-study pages are driven by a **single typed registry** in `src/data/projects.ts`.

You do **not** need to edit `HomePage.tsx`, `ProjectSection.tsx`, `CaseStudyPage.tsx`, `TopNavBar.tsx`, or `App.tsx` to add a new project.

---

## 1. Where to Add a Project

Open `src/data/projects.ts` and add a new object to the `RAW_PROJECTS` array.

The registry automatically:
- Sorts projects by `displayOrder`
- Populates `simulationStates` from `visualization?.simulationStates ?? []`
- Validates duplicate `id` and `slug` values in development mode (`validateProjectRegistry`)

## 2. Choosing a Unique Slug

- Use lowercase kebab-case (e.g., `edge-vision-sentinel`, `neural-packet-router`).
- The `slug` becomes the canonical URL: `/projects/<slug>`.
- Both `id` and `slug` must be unique across `RAW_PROJECTS`.

## 3. Placing Images & Assets

Place project images inside `public/projects/<slug>/`:

```text
public/
  projects/
    edge-vision-sentinel/
      thumbnail.webp
      hero.webp
```

Reference them in `projects.ts` with root-relative paths:
- `thumbnailImage: '/projects/edge-vision-sentinel/thumbnail.webp'`
- `heroImage: '/projects/edge-vision-sentinel/hero.webp'`

## 4. Metadata & Technologies

Required core fields:
- `id`, `slug`, `title`, `subtitle`, `category`, `year`
- `featured` (`true` to appear in the homepage showcase; `false` for archive/direct URL only)
- `displayOrder` (numeric sort order)
- `shortDescription`, `fullDescription`
- `tags`, `keyTechnologies`

Optional fields (rendered gracefully if omitted):
- `number`, `tagline`, `role`, `timeline`, `accentColor`, `ambientWash`
- `githubUrl`, `liveDemoUrl`, `systemPipeline`, `metricsDisclaimer`

## 5. Optional Custom Visualizations

Not every project needs an interactive simulation.

- **Media / Pipeline Fallback (No custom code needed):**
  Omit `visualization.id` (or provide `visualization: { fallbackImage: '...', fallbackAlt: '...', fallbackCaption: '...' }`). `ProjectVisualizationRenderer` will automatically render a clean preview frame or pipeline summary.
- **Custom Interactive Visualization:**
  1. Create `src/components/Projects/MyProjectVisualization.tsx` accepting `ProjectVisualizationProps` (from `src/components/Projects/visualizationRegistry.tsx`).
  2. Add `'my-project'` to `VisualizationId` in `src/types/project.ts`.
  3. Register `'my-project': MyProjectVisualization` in `VISUALIZATION_REGISTRY` inside `src/components/Projects/visualizationRegistry.tsx`.
  4. Set `visualization: { id: 'my-project', simulationStates: [...] }` on your project entry in `src/data/projects.ts`.

## 6. Reusable Case-Study Sections

Inside `caseStudy`, include only the sections relevant to your project:

- `overview`: `{ summary, context?, scope? }`
- `problem`: `{ headline, challenges: [{ title, description }] }`
- `goals`: `{ headline?, items: string[] }`
- `architecture`: `{ headline, description, nodes?, pipeline?, specifications? }`
  - Supply `nodes` (`ArchitectureNode[]`: `id`, `step`, `label`, `layer`, `summary`, `responsibility`, `inputs`, `outputs`, `connectsTo`, `decision`) to power the interactive **Architecture Schematic** & contextual node inspector automatically.
  - If `nodes` is omitted and only `pipeline` is supplied, `ArchitectureSchematic` automatically converts `pipeline` stages into interactive nodes.
- `technicalApproach`: `{ headline, points: [{ title, detail }] }`
- `implementation`: `{ headline, modules: [{ name, technology, details }], codeSnippet? }`
- `keyFeatures`: `{ headline?, items: [{ title, description }] }`
- `challenges`: `{ headline, items: [{ title, impact, solution }] }`
- `results`: `{ headline?, metrics?: [{ label, value, note? }], outcomes?: string[] }`
- `limitations`: `string[]`
- `futureImprovements`: `string[]`
- `keyLearnings`: `string[]`

The case-study table of contents and page sections are generated dynamically from the sections present. Detailed narratives can be placed either inline under `caseStudy` in `src/data/projects.ts` or in `src/data/caseStudies.ts` (which is lazy-loaded only when a visitor opens a case study).

## 7. Example Fourth Project Entry

Paste this into `RAW_PROJECTS` in `src/data/projects.ts`:

```ts
{
  id: 'edge-telemetry-bus',
  slug: 'edge-telemetry-bus',
  number: '04',
  title: 'EDGE TELEMETRY BUS',
  subtitle: 'ZERO-COPY RING BUFFER & BINARY PROTOCOL FOR EMBEDDED TELEMETRY',
  tagline: 'DETERMINISTIC SUB-MILLISECOND TELEMETRY TRANSPORT',
  category: 'Systems Programming / Embedded Networking',
  year: '2026',
  role: 'Systems Engineer',
  featured: true,
  displayOrder: 4,
  accentColor: '#6C8CFF',
  shortDescription:
    'A lock-free ring buffer and framed binary protocol for streaming high-frequency microcontroller telemetry over UART and WebSockets.',
  fullDescription:
    'Edge Telemetry Bus eliminates JSON serialization overhead on constrained microcontrollers by packing sensor frames into CRC-validated binary packets and decoding them in a browser Web Worker.',
  thumbnailImage: '/projects/edge-telemetry-bus/preview.webp',
  githubUrl: 'https://github.com/Mayur156492',
  tags: ['Rust', 'C++', 'Binary Protocol', 'WebSockets', 'Web Workers'],
  keyTechnologies: ['Embedded C++', 'COBS Framing', 'CRC-16', 'TypeScript', 'Web Workers'],
  systemPipeline: [
    'SENSOR DMA CAPTURE',
    'LOCK-FREE RING BUFFER',
    'COBS + CRC-16 FRAMING',
    'BROWSER WORKER DECODER',
  ],
  visualization: {
    fallbackImage: '/projects/edge-telemetry-bus/preview.webp',
    fallbackAlt: 'Edge Telemetry Bus packet framing architecture',
    fallbackCaption: 'Deterministic binary framing pipeline from DMA capture to browser worker.',
  },
  caseStudy: {
    overview: {
      summary: 'High-throughput binary telemetry transport for resource-constrained hardware.',
    },
    goals: {
      items: [
        'Eliminate heap allocations in microcontroller interrupt handlers.',
        'Maintain sub-millisecond frame decoding in the browser.',
      ],
    },
    results: {
      metrics: [
        { label: 'Payload Overhead', value: '3 bytes / frame' },
        { label: 'Throughput', value: '12,000 frames/sec' },
      ],
    },
    keyLearnings: [
      'Fixed-size ring buffers prevent fragmentation on long-running embedded nodes.',
    ],
  },
}
```

## 8. Testing & Deployment Checklist

1. Run TypeScript checks:
   ```powershell
   npm run lint
   ```
2. Run production build:
   ```powershell
   npm run build
   ```
3. Start dev server (`npm run dev`) and verify:
   - Homepage displays the new project chapter.
   - `/projects/<slug>` renders the case study and preview/visualization.
   - Direct browser refresh on `/projects/<slug>` works.
   - **Static Hosting Note:** Because the app uses client-side History API routing (`/projects/:slug`), configure your host to rewrite unknown paths to `/index.html` (e.g., Vercel `rewrites` in `vercel.json`, Netlify `/* /index.html 200` in `_redirects`, or Nginx `try_files $uri /index.html;`).
