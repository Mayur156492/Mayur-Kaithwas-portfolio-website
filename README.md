# Mayur Kaithwas — Engineering Portfolio & Systems Showcase

An interactive, high-performance portfolio showcasing systems engineering, computer vision, AI pipelines, and embedded hardware architectures by **Mayur Kaithwas**.

---

## 🚀 Key Features & Highlights

- **Interactive System Simulations**: Live vector & canvas animations demonstrating real-time pipelines:
  - **CityFlow**: Adaptive traffic control & emergency corridor pathfinding (A* & predictive queue modeling).
  - **OptiTriage**: Non-contact remote photoplethysmography (rPPG) vitals extraction from facial video feeds.
  - **SmartClassroom**: Edge IoT telemetry, multi-sensor thresholds, and automated actuation logic.
- **Deep-Dive Case Studies**: End-to-end breakdown of architecture, mathematical formulations, hardware specs, and telemetry metrics.
- **Interactive Systems Graph**: Interactive relationship diagram connecting core competencies, projects, and underlying tech stacks.
- **Ultra-Responsive Aesthetics**: Built with a sleek dark aesthetic, dynamic micro-interactions, responsive typography, and accessibility-first motion reduction options.

---

## 🛠️ Tech Stack

- **Framework**: [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- **Bundler & Tooling**: [Vite](https://vitejs.dev/)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/) + Custom Glassmorphism System
- **Animation & Motion**: Custom parametric interpolation models & Lucide Icons

---

## 📂 Project Structure

```text
Mayur-portfolio/
├── public/                 # Static assets (Favicon, OpenGraph previews, photography)
├── src/
│   ├── components/         # Modular UI components
│   │   ├── About/          # Background, philosophy, and experience
│   │   ├── Contact/        # Contact endpoints and communication channels
│   │   ├── Footer/         # Global footer
│   │   ├── Hero/           # Interactive landing hero & intro statements
│   │   ├── Introduction/   # Summary statement & technical competencies
│   │   ├── Navigation/     # Sticky navigation & routing header
│   │   ├── Projects/       # Interactive project showcases & simulation canvas
│   │   └── Systems/        # Interactive node architecture visualizer
│   ├── data/               # Project case studies & system graph metadata
│   ├── hooks/              # Reusable React hooks (scroll tracking, motion direction)
│   ├── models/             # Mathematical simulation models & animation choreography
│   ├── pages/              # Primary view pages (Home, CaseStudy)
│   ├── types/              # Centralized TypeScript definitions and schemas
│   ├── utils/              # Interpolation, math helpers, and geometry utilities
│   ├── App.tsx             # Main client router & shell component
│   ├── index.css           # Global Tailwind & design system theme rules
│   └── main.tsx            # Application entry point
├── package.json            # Dependencies & build scripts
├── tsconfig.json           # TypeScript configuration
└── vite.config.ts          # Vite bundler configuration
```

---

## 💻 Getting Started

### Prerequisites
- Node.js (v18+ recommended)
- npm or bun

### Installation

1. **Clone repository**:
   ```bash
   git clone https://github.com/Mayur156492/Mayur-portfolio.git
   cd Mayur-portfolio
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start local development server**:
   ```bash
   npm run dev
   ```

4. **Build for production**:
   ```bash
   npm run build
   ```

5. **Typecheck & Lint**:
   ```bash
   npm run lint
   ```

---

## Portfolio v2 design tools

- **Astryx** is available for evaluating React components. With Node.js 22.13 or later, run `npm exec -- astryx component --list` from this repository. See [Astryx](https://github.com/meta/astryx).
- **Hallmark** and **Unslop** are local Codex skills for design review. Install them in a new checkout with `npx skills add Nutlope/hallmark --skill hallmark` and `npx skills add heydamir/unslop --skill unslop`. See [Hallmark](https://github.com/Nutlope/hallmark) and [Unslop](https://github.com/heydamir/unslop).
- **Hairline UI** and **21st.dev** are registered in `.codex/config.toml`. Hairline UI needs no account. To authorize 21st.dev, run `codex mcp login 21st-dev` from this repository and complete the browser sign-in. See [Hairline UI](https://hairlineui.com/ui/mcp) and [21st.dev](https://21st.dev/mcp).

## 📄 License
This project is licensed under the [Apache-2.0 License](LICENSE).
