<img src="public/icon.svg" alt="OneWrap logo" width="72" height="72" />

# OneWrap

[![CI](https://github.com/atacan/one-wrap-to-rule-them-all/actions/workflows/ci.yml/badge.svg)](https://github.com/atacan/one-wrap-to-rule-them-all/actions/workflows/ci.yml)
![TypeScript 5](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![Vite 6](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![PWA Ready](https://img.shields.io/badge/PWA-Ready-5A0FC8?logo=pwa&logoColor=white)

**Languages:** English | [Türkçe](docs/translations/README.tr.md)

Every December, every app you barely use insists on telling you your "top personality" in 9:16 neon gradients. OneWrap exists so you can do the exact same thing to your git commits, your coffee receipts, or a three-year group chat, compressed into a URL hash that never touches a server. Nobody asked for a client-side Spotify Wrapped engine for arbitrary JSON, yet here it is, complete with a PWA service worker.

## Table of Contents

- [Architecture](#architecture)
- [Quick Start](#quick-start)
- [Project Structure](#project-structure)
- [Slide Schema](#slide-schema)
- [Themes](#themes)
- [Player Controls](#player-controls)
- [Technical FAQ](#technical-faq)
- [Verification](#verification)

## Architecture

The rendering engine under `src/engine/` is isolated from UI controls under `src/components/` and Zustand state under `src/store/`. Each scene receives validated slide data and theme tokens as props so scenes can be reused in future canvas or WebCodecs export pipelines without UI dependencies.

```mermaid
flowchart LR
    URL["URL Hash (#wrap=...)"] -->|"lz-string decode + size caps"| Zod["Zod Validation (wrap.schema.ts)"]
    Samples["sampleWraps.ts"] --> Store["useWrapStore (Zustand)"]
    Editor["QuickEditorDrawer JSON"] --> Zod
    Zod --> Store
    Store --> Player["StoryPlayer (9:16)"]
    Player --> Renderer["SlideRenderer"]
    Renderer --> Scenes["Hero / BigStat / TopList / Persona / Summary"]
    Summary["SummarySlide"] -->|"html-to-image (2x PNG)"| PNG["PNG Export"]
```

Untrusted `#wrap=...` URL hashes pass through three defensive checks in `src/utils/shareUrl.ts` and `src/schema/wrap.schema.ts` before entering state:

- Compressed hash payload cap of `32,768` characters.
- Decompressed JSON string cap of `131,072` bytes.
- Strict Zod validation enforcing finite numbers, string length bounds, and a maximum of `20` slides per project.

## Quick Start

Install dependencies and start the Vite development server:

```bash
npm install
npm run dev
```

Build the production bundle and PWA service worker (`dist/`, `dist/manifest.webmanifest`, `dist/sw.js`):

```bash
npm run build
```

Preview the production build locally:

```bash
npm run preview
```

### Makefile Targets

| Target | Command | Description |
| :--- | :--- | :--- |
| `install` | `npm install` | Install npm dependencies |
| `ci` | `npm ci` | Install exact dependencies from `package-lock.json` |
| `dev` | `npm run dev` | Start Vite development server |
| `typecheck` | `npx tsc --noEmit` | Run TypeScript compiler without emitting files |
| `build` | `npm run build` | Run TypeScript check and production Vite + PWA build |
| `preview` | `npm run preview` | Preview production build locally |
| `clean` | `rm -rf dist node_modules/.vite` | Remove build output and Vite cache |
| `clean-all` | `rm -rf dist node_modules` | Remove build output, Vite cache, and `node_modules` |

## Project Structure

```text
.
├── public/
│   └── icon.svg                      # 512x512 SVG app icon for PWA manifest
├── src/
│   ├── schema/
│   │   ├── wrap.schema.ts            # Zod schemas for slides and WrapProject
│   │   └── themes.ts                 # Theme tokens and visual presets
│   ├── data/
│   │   └── sampleWraps.ts            # Built-in demo datasets
│   ├── utils/
│   │   └── shareUrl.ts               # lz-string URL hash encode/decode helpers
│   ├── store/
│   │   └── useWrapStore.ts           # Active project, playback state, and hash sync
│   ├── engine/
│   │   ├── BackgroundMesh.tsx        # Animated theme-driven gradient mesh
│   │   └── scenes/
│   │       ├── HeroSlide.tsx         # Opening title, badge, and subtitle
│   │       ├── BigStatSlide.tsx      # Animated counter, unit, and comparison note
│   │       ├── TopListSlide.tsx      # Ranked list (1 to 5 items)
│   │       ├── PersonaSlide.tsx      # Archetype badge, description, and trait chips
│   │       ├── SummarySlide.tsx      # Bento summary card with 2x PNG export
│   │       └── SlideRenderer.tsx     # Exhaustive slide type switch + transition
│   ├── components/
│   │   ├── player/StoryPlayer.tsx    # 9:16 story viewport, progress bars, controls
│   │   ├── editor/QuickEditorDrawer.tsx # Live JSON editor, theme/sample switcher
│   │   └── topbar/TopBar.tsx         # Header controls and share button
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── docs/
│   ├── architecture.md
│   └── translations/README.tr.md
├── .github/
│   ├── dependabot.yml
│   └── workflows/
│       ├── ci.yml
│       └── release-please.yml
├── Makefile
└── vite.config.ts
```

## Slide Schema

All project payloads are validated against `WrapProjectSchema` in `src/schema/wrap.schema.ts`. Every slide shares `id` (`1..64` chars), `durationMs` (`1500..30000`, default `5500`), and optional `kicker` (`0..80` chars).

| Slide Type | Required Fields | Optional Fields |
| :--- | :--- | :--- |
| `hero` | `badge`, `title`, `subtitle` | `kicker` |
| `big-stat` | `value` (finite number), `unit`, `label` | `kicker`, `comparison` |
| `top-list` | `title`, `items` (1 to 5 `{ rank, title, metric }`) | `kicker`, `items[].subtext` |
| `persona` | `archetype`, `title`, `description`, `traits` (1 to 6 strings) | `kicker` |
| `summary` | `title`, `handle`, `stats` (2 to 6 `{ label, value }`) | `kicker`, `footerNote` |

Minimal valid `WrapProject` JSON example:

```json
{
  "id": "demo-2026",
  "title": "2026 Recap",
  "themeId": "spotify-2027-acid",
  "slides": [
    {
      "id": "hero-1",
      "type": "hero",
      "durationMs": 5000,
      "badge": "2026",
      "title": "Year in review.",
      "subtitle": "Built, shipped, and documented."
    }
  ]
}
```

## Themes

| Theme ID | Display Name | Base Background | Accent | Typography |
| :--- | :--- | :--- | :--- | :--- |
| `spotify-2027-acid` | Acid 2027 | `#090910` | `#c4ff3d` | Sans, black, tight tracking |
| `editorial-noir` | Editorial Noir | `#0c0c0c` | `#f5f5f4` | Serif display, sans body |
| `vapor-sunset` | Vapor Sunset | `#120818` | `#ff8e53` | Sans, extrabold |
| `cyber-brutalism` | Cyber Brutalism | `#050814` | `#00f0ff` | Monospace, uppercase |

## Player Controls

| Input | Action |
| :--- | :--- |
| Tap left 30% of viewport | Go to previous slide |
| Tap right 70% of viewport | Go to next slide |
| Hold pointer (>180 ms) | Pause playback while held; resume on release |
| Click top progress segment | Jump directly to that slide |
| `ArrowLeft` / `ArrowRight` | Previous / next slide |
| `Space` | Toggle play / pause |
| `R` | Restart from slide 1 |
| `Escape` | Close `QuickEditorDrawer` |

## Technical FAQ

**Why is `src/engine/` kept free of Zustand and UI imports?**
Scenes take only `slide` and `theme` props so the same components can be rendered offscreen for future `WebCodecs` + `mp4-muxer` video export without dragging in editor drawers or navigation state.

**Where is shared project data stored?**
Nowhere on a server. `encodeWrapToHash` compresses the JSON with `lz-string` into the `#wrap=` URL fragment, which browsers do not send in HTTP requests. `<meta name="referrer" content="no-referrer" />` is also set in `index.html`.

**How does offline PWA support work?**
`vite-plugin-pwa` generates `sw.js` and `manifest.webmanifest` during `npm run build`, precaching the app shell and assets so previously loaded wraps and the JSON editor work offline.

## Verification

Run typechecking and the production build:

```bash
npm run build
```

Or run typechecking alone:

```bash
make typecheck
```
