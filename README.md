# OneWrap

[![CI](https://github.com/atacan/one-wrap-to-rule-them-all/actions/workflows/ci.yml/badge.svg)](https://github.com/atacan/one-wrap-to-rule-them-all/actions/workflows/ci.yml)

**Languages:** English | [Türkçe](docs/translations/README.tr.md)

Client-side kinetic story engine and PWA for turning structured JSON datasets into 9:16 interactive recaps with compressed URL sharing.

## Table of Contents

- [Architecture](#architecture)
- [Quick Start](#quick-start)
- [Project Structure](#project-structure)
- [Themes & Slide Types](#themes--slide-types)
- [Verification](#verification)

## Architecture

The rendering engine (`src/engine/`) is decoupled from UI controls and Zustand state (`src/store/`). Each scene receives validated slide data and theme tokens as props so scenes can be reused in future canvas or WebCodecs export pipelines.

```mermaid
flowchart LR
    URL["URL Hash (#wrap=...)"] -->|"lz-string decode + Zod"| Store["useWrapStore (Zustand)"]
    Samples["sampleWraps.ts"] --> Store
    Store --> Player["StoryPlayer (9:16)"]
    Player --> Renderer["SlideRenderer"]
    Renderer --> Scenes["Hero / BigStat / TopList / Persona / Summary"]
    Summary["SummarySlide"] -->|"html-to-image"| PNG["PNG Export"]
```

## Quick Start

```bash
npm install
npm run dev
```

Build for production (generates `dist/`, `manifest.webmanifest`, and `sw.js`):

```bash
npm run build
```

## Project Structure

```text
src/
├── schema/
│   ├── wrap.schema.ts          # Zod schemas for slides and WrapProject
│   └── themes.ts               # Theme tokens (Acid 2027, Editorial Noir, Vapor Sunset, Cyber Brutalism)
├── data/
│   └── sampleWraps.ts          # Built-in demo datasets
├── utils/
│   └── shareUrl.ts             # lz-string URL hash encode/decode helpers
├── store/
│   └── useWrapStore.ts         # Active project, playback state, and hash sync
├── engine/
│   ├── BackgroundMesh.tsx      # Animated theme-driven gradient mesh
│   └── scenes/                 # Pure scene components + SlideRenderer
├── components/
│   ├── player/StoryPlayer.tsx  # 9:16 story viewport, progress bars, touch/keyboard controls
│   ├── editor/QuickEditorDrawer.tsx # Live JSON editor, theme/sample switcher
│   └── topbar/TopBar.tsx       # Header controls and share button
└── App.tsx
```

## Themes & Slide Types

| Slide Type | Purpose |
| :--- | :--- |
| `hero` | Opening title, badge, and subtitle |
| `big-stat` | Animated counter, unit, and comparison note |
| `top-list` | Ranked list (up to 5 items) with metrics |
| `persona` | Archetype badge, description, and trait chips |
| `summary` | Bento summary card with 2x PNG export |

## Verification

```bash
npm run build
```

Runs `tsc -b && vite build` and outputs the production bundle plus PWA service worker.
