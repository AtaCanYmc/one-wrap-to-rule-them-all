<img src="public/icon.svg" alt="OneWrap logo" width="72" height="72" />

# OneWrap

[![CI](https://github.com/AtaCanYmc/one-wrap-to-rule-them-all/actions/workflows/ci.yml/badge.svg)](https://github.com/AtaCanYmc/one-wrap-to-rule-them-all/actions/workflows/ci.yml)
[![Deploy to GitHub Pages](https://github.com/AtaCanYmc/one-wrap-to-rule-them-all/actions/workflows/pages.yml/badge.svg)](https://github.com/AtaCanYmc/one-wrap-to-rule-them-all/actions/workflows/pages.yml)
![TypeScript 5](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![Vite 6](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![PWA Ready](https://img.shields.io/badge/PWA-Ready-5A0FC8?logo=pwa&logoColor=white)

**Live Demo:** [atacanymc.github.io/one-wrap-to-rule-them-all](https://atacanymc.github.io/one-wrap-to-rule-them-all/) · **Languages:** English | [Türkçe](docs/translations/README.tr.md)

**Launch Video:** [Watch on YouTube](https://youtu.be/94YSZx--yq4)

<a href="https://www.producthunt.com/products/onewrap?embed=true&amp;utm_source=badge-featured&amp;utm_medium=badge&amp;utm_campaign=badge-onewrap" target="_blank" rel="noopener noreferrer"><img alt="OneWrap - Turn GitHub, WhatsApp &amp; AI logs into 9:16 MP4s in browser | Product Hunt" width="250" height="54" src="https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1346262&amp;theme=neutral&amp;t=1796574569845"></a>

![Your Data Wrapped](docs/screenshots/social-preview.png)

OneWrap turns exported files and public profile or package data into 9:16 story recaps. It validates projects with Zod and shares them in compressed `#wrap=` URL fragments. File imports run in the browser; public-source connectors request data directly from their providers.

## Table of Contents

- [Story Slides](#story-slides)
- [Interface](#interface)
- [Architecture](#architecture)
- [Installation](#installation)
- [Usage](#usage)
- [Data Sources](#data-sources)
- [Project Structure](#project-structure)
- [Slide Schema](#slide-schema)
- [Themes & Brand Kits](#themes--brand-kits)
- [Player Controls](#player-controls)
- [Technical FAQ](#technical-faq)
- [Verification](#verification)

## Story Slides

Eight 9:16 scene archetypes rendered across OneWrap's built-in themes:

| | | | |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/slides/slide-hero.png" width="180" alt="Hero slide"> | <img src="docs/screenshots/slides/slide-quiz.png" width="180" alt="Interactive quiz slide"> | <img src="docs/screenshots/slides/slide-big-stat.png" width="180" alt="Big stat slide"> | <img src="docs/screenshots/slides/slide-heatmap.png" width="180" alt="7x24 weekly heatmap slide"> |
| Hero | Interactive Quiz | Big Stat | 7×24 Heatmap |
| <img src="docs/screenshots/slides/slide-comparison.png" width="180" alt="Comparison slide"> | <img src="docs/screenshots/slides/slide-top-list.png" width="180" alt="Top list slide"> | <img src="docs/screenshots/slides/slide-persona.png" width="180" alt="Persona slide with 4-letter code"> | <img src="docs/screenshots/slides/slide-summary.png" width="180" alt="Summary scorecard slide"> |
| Comparison | Top List | Persona & Code | Summary Card |

## Interface

| Theme & Brand Kit | Safe-Zone Guides | Export & Sharing |
| :---: | :---: | :---: |
| ![Theme, background rhythm, custom colors, and brand kit](docs/screenshots/studio-design.png) | ![Reels safe-zone overlay](docs/screenshots/studio-safe-zone.png) | ![Audio track, template pack, embed, OG card, PNG ZIP, and MP4 export](docs/screenshots/studio-export.png) |

## Architecture

The rendering engine under `src/engine/` is isolated from UI controls under `src/components/` and Zustand state under `src/store/`. Each scene receives validated slide data, theme tokens, and an optional `locale` prop so scenes and export pipelines stay decoupled from UI state.

![OneWrap Architecture](docs/diagrams/architecture-overview.svg)

Untrusted `#wrap=...` URL hashes pass through three defensive checks in `src/utils/shareUrl.ts` and `src/schema/wrap.schema.ts` before entering state:

- Compressed hash payload cap of `32,768` characters.
- Decompressed JSON string cap of `131,072` bytes.
- Strict Zod validation enforcing finite numbers, string length bounds, and a maximum of `20` slides per project.

## Installation

### Prerequisites

- **Node.js 20+** and **npm** (required for local development, builds, and the CLI bridge)

### Setup

```bash
git clone https://github.com/AtaCanYmc/one-wrap-to-rule-them-all.git
cd one-wrap-to-rule-them-all
npm install
```

Optional environment configuration (BYOK LLM endpoint, short-link worker, or live API integration tests):

```bash
cp .env.example .env
```

Start the Vite development server:

```bash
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

## Usage

### Web Studio (4-Step Workflow)

1. **Data**: Choose a localized sample or import from GitHub, npm, PyPI, Discogs, Dev.to, Medium, AI Chat (`.json` / `.zip`), WhatsApp (`.txt`), Spotify, Goodreads, Letterboxd, Strava, or Apple Health. Edited projects are auto-saved locally in IndexedDB and can be resumed from **Saved Drafts**.
2. **Design**: Pick one of 8 theme presets, customize background/accent/font tokens, upload a Brand Kit logo, and select a procedural Web Audio soundtrack.
3. **Slides**: Drag-and-drop to reorder slides, adjust per-slide durations (`1.5s`–`15s`), edit fields in the form editor, or click the stage **Pencil** icon for inline text editing.
4. **Export & Share**:
   - Toggle **Share-Safe Privacy** to mask emails, URLs, currency amounts, handles, and `brandKit` in exported outputs.
   - Toggle **Safe-Zone Guides** (`G` key) to preview Reels, TikTok, or Shorts UI overlays.
   - Export `1080×1920` 60fps MP4 (or WebM fallback), **LinkedIn 4:5 PDF (QR)** carousel, batch PNG ZIP, `1200×630` OG card, `.onewrap.json` template pack, or `#wrap=` share link.
   - On the final summary slide, switch between 4 quick card palettes (`Theme`, `Obsidian`, `Sunset`, `Ivory`) or share the PNG directly on mobile via `navigator.share`.

### Local Agent CLI (`npx onewrap-cli`)

Scan local Claude Code (`~/.claude/projects/**/*.jsonl`) and Codex (`~/.codex/sessions/**/*.jsonl`) logs offline with parallel worker threads (extracting tools, languages, workspaces, streaks, 7×24 heatmaps, and receipts) and open the generated wrap directly in OneWrap:

```bash
npx onewrap-cli
```

Options:

```bash
npx onewrap-cli --year 2026 --share-safe --url http://localhost:5173/ --no-open
```

### Agent Skill

Install OneWrap as an agent skill (Claude Code, Antigravity, Codex, Cursor) to scan local session logs or generate `#wrap=` story links from structured data:

```bash
npx skills add AtaCanYmc/one-wrap-to-rule-them-all
```

Skill definition: [skills/onewrap/SKILL.md](skills/onewrap/SKILL.md).

### Makefile Targets

| Target | Command | Description |
| :--- | :--- | :--- |
| `install` | `npm install` | Install npm dependencies |
| `ci` | `npm ci` | Install exact dependencies from `package-lock.json` |
| `dev` | `npm run dev` | Start Vite development server |
| `typecheck` | `npx tsc --noEmit` | Run TypeScript compiler without emitting files |
| `build` | `npm run build` | Run TypeScript check and production Vite + PWA build |
| `preview` | `npm run preview` | Preview production build locally |
| `test` | `npm test` | Run the Vitest unit tests |
| `test-e2e` | `npm run test:e2e` | Run the Playwright responsive end-to-end tests |
| `test-integration` | `npm run test:integration` | Run live API integration tests, loading `.env` when present |
| `clean` | `rm -rf dist node_modules/.vite` | Remove build output and Vite cache |
| `clean-all` | `rm -rf dist node_modules` | Remove build output, Vite cache, and `node_modules` |

## Data Sources

Open **Edit > Data** to choose a source. The generated `WrapProject` is validated before it becomes the active project.

| Source | Input | Data handling |
| :--- | :--- | :--- |
| GitHub Wrapped | Public username, optional PAT | Fetches public profile and repository data from GitHub. A PAT enables additional contribution and private-repository metrics. |
| npm Wrapped | Maintainer handle or package name | Fetches package metadata and download counts from the public npm registry APIs. |
| PyPI Wrapped | One or more package names, up to 20 | Fetches package metadata from PyPI. Download statistics are best-effort; release data is used when statistics are unavailable. |
| Discogs Wrapped | Public username or collection CSV | Fetches up to 300 collection records from the public API, or parses an uploaded CSV in the browser. Use CSV for private collections. |
| Dev.to | Public username | Fetches published articles, reactions, comments, reading minutes, and top tags from `dev.to/api/articles`. |
| Medium | Exported `posts/*.html` files | Parses Medium data export HTML files in the browser for word counts, reading time, and longest stories. |
| AI Chat Wrapped | ChatGPT, Claude, or Gemini `.json`/`.zip` export; or pasted `WrapProject` JSON | Parses uploaded exports locally (including `.zip` archives) for 7×24 heatmaps, streaks, model breakdown, API cost estimate, and "The Receipts" counters without keeping message excerpts. |
| WhatsApp | Exported `.txt` conversation | Parses iOS/Android/ISO `.txt` logs locally into 8–12 aggregate slides (quiz, duel/leaderboard, streak, median reply, 7×24 heatmap, emojis, words, archetype). |
| Local Agent CLI (`npx onewrap`) | Local `~/.claude/projects` & `~/.codex/sessions` `.jsonl` logs | Scans coding agent sessions offline and opens the generated `#wrap=` URL in OneWrap. |
| File Import | Supported CSV, JSON, or XML export | Detects supported formats such as Spotify history, Goodreads, Letterboxd, Strava, and Apple Health before using the generic tabular importer. |
| Prompt-to-Wrap | Text prompt, optionally with a configured model endpoint | Uses a local fallback unless an endpoint or BYOK provider is configured. A configured provider receives the prompt. |

Uploaded files are processed locally. Public profile and registry connectors send requests from the browser to the named provider. Direct `#wrap=` sharing keeps project data in the URL fragment; an optional short-link endpoint can be configured separately.

## Project Structure

```text
.
├── public/
│   ├── icon.svg                      # 512x512 SVG app icon for PWA manifest
│   ├── og-image.svg                  # Static 1200x630 social preview card
│   ├── llms.txt                      # Agent-readable product summary
│   ├── robots.txt
│   └── sitemap.xml
├── src/
│   ├── i18n/
│   │   ├── types.ts                  # Locale, LOCALES, and Messages types
│   │   ├── translations.ts           # Barrel export + detectInitialLocale()
│   │   ├── locales/                  # Per-language UI files (tr, en, de, fr, es, it, ru, zh, ja)
│   │   └── samples/                  # Per-language sample wrap packs (tr, en, de, fr, es, it, ru, zh, ja)
│   ├── schema/
│   │   ├── wrap.schema.ts            # Zod schemas for 9 slide types, TemplatePack, CustomTheme, BrandKit, WrapProject
│   │   └── themes.ts                 # 8 theme presets, BRAND_PALETTES, and resolveTheme()
│   ├── data/
│   │   ├── sampleTypes.ts            # SampleLocalePack interface
│   │   └── sampleWraps.ts            # getSampleWraps(locale) localized demo builder
│   ├── utils/
│   │   ├── shareUrl.ts               # lz-string URL hash encode/decode helpers
│   │   ├── promptToWrap.ts           # BYOK OpenAI-compatible client + local parser fallback
│   │   ├── githubWrap.ts             # Public GitHub REST API Wrapped generator
│   │   ├── npmWrap.ts                # npm maintainer and package Wrapped generator
│   │   ├── pypiWrap.ts               # PyPI package portfolio Wrapped generator
│   │   ├── discogsWrap.ts            # Discogs API and collection CSV Wrapped builder
│   │   ├── aiChatImporters.ts        # Local ChatGPT, Claude, and Gemini export parsers
│   │   ├── whatsappWrap.ts           # WhatsApp .txt parser & 8-12 slide story builder
│   │   ├── zipReader.ts              # Zero-dependency browser .zip JSON extractor
│   │   ├── shareSafe.ts              # Share-Safe privacy masking for exported cards/videos
│   │   ├── draftsDb.ts               # IndexedDB local draft persistence
│   │   ├── connectors.ts             # Source-specific file format detection and mapping
│   │   ├── templatePack.ts           # Portable .onewrap.json theme & slide pack import/export
│   │   └── importers.ts              # Client-side CSV, JSON, XML, and WhatsApp .txt imports
│   ├── store/
│   │   └── useWrapStore.ts           # Active project, playback, sound, safe-zone, locale, and hash sync
│   ├── engine/
│   │   ├── BackgroundMesh.tsx        # Animated theme-driven gradient mesh
│   │   ├── audio.ts                  # Web Audio transition SFX + procedural soundtrack
│   │   ├── charts/chartGeometry.ts   # Pure heatmap & sparkline layout geometry
│   │   ├── slideCanvas.ts            # Shared 1080x1920 2D canvas renderer
│   │   ├── exportMp4.ts              # Video export orchestrator (Worker MP4 + WebM fallback)
│   │   ├── exportWorker.ts           # OffscreenCanvas 60fps H.264/AAC Web Worker
│   │   ├── exportAudio.ts            # OfflineAudioContext 48kHz PCM renderer
│   │   ├── exportWebm.ts             # MediaRecorder WebM fallback exporter
│   │   ├── exportSlidesZip.ts        # Batch 1080x1920 PNG ZIP exporter
│   │   ├── zip.ts                    # Zero-dependency STORE ZIP + CRC-32 writer
│   │   ├── exportOgCard.ts           # Lazy-loaded 1200x630 PNG OG card generator
│   │   ├── exportPdfCarousel.ts      # 4:5 LinkedIn PDF carousel exporter with QR code
│   │   ├── qrCode.ts                 # Zero-dependency QR matrix encoder
│   │   └── scenes/                   # 9 slide scenes (Hero..Summary, Heatmap, Sparkline, Quiz) and SlideRenderer
│   ├── components/
│   │   ├── player/StoryPlayer.tsx    # 9:16 story stage, progress bars, controls, brand pill
│   │   ├── player/SafeZoneOverlay.tsx # Preview-only Reels/TikTok/Shorts safe-zone guides
│   │   ├── modals/QuickSourceModal.tsx # Source dialogs for API connectors and local imports
│   │   ├── editor/QuickEditorDrawer.tsx # 4-step studio panel (desktop aside >=1024px, mobile modal drawer)
│   │   ├── footer/Footer.tsx         # Studio colophon & live deck telemetry rail
│   │   └── topbar/TopBar.tsx         # Sample/theme/locale selectors, sound, safe-zone, MP4, share
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── cli/
│   ├── onewrap-cli.mjs               # Offline Claude Code / Codex .jsonl CLI bridge
│   └── SKILL.md                      # Local /onewrap agent skill
├── edge/
│   └── shortlink/worker.ts           # Optional Cloudflare Worker KV short-link backend
├── docs/
│   ├── architecture.md
│   ├── schema-reference.md
│   ├── importers-and-sources.md
│   ├── export-and-sharing.md
│   ├── i18n-and-theming.md
│   └── translations/README.tr.md
├── .github/
│   ├── dependabot.yml
│   └── workflows/
│       ├── ci.yml
│       ├── pages.yml
│       └── release-please.yml
├── Makefile
└── vite.config.ts
```

## Slide Schema

All project payloads are validated against `WrapProjectSchema` in `src/schema/wrap.schema.ts`. Every slide shares `id` (`1..64` chars), `durationMs` (`1500..30000`, default `5500`), and optional `kicker` (`0..80` chars). Projects may also include optional `customTheme` (`bgBase`, `accent`, `fontStyle`) and `brandKit` (`name`, `logoUrl`).

| Slide Type | Required Fields | Optional Fields |
| :--- | :--- | :--- |
| `hero` | `badge`, `title`, `subtitle` | `kicker` |
| `big-stat` | `value` (finite number), `unit`, `label` | `kicker`, `comparison` |
| `comparison` | `title`, `beforeLabel`, `beforeValue`, `afterLabel`, `afterValue`, `deltaLabel`, `beforePercent`, `afterPercent` | `kicker`, `footnote` |
| `top-list` | `title`, `items` (1 to 5 `{ rank, title, metric }`) | `kicker`, `items[].subtext` |
| `persona` | `archetype`, `title`, `description`, `traits` (1 to 6 strings) | `kicker`, `code` (`2..6` chars), `traitScores` (`1..4` `{ label, score }`) |
| `summary` | `title`, `handle`, `stats` (2 to 6 `{ label, value }`) | `kicker`, `footerNote` |
| `heatmap` | `title`, `columns`, `rows`, `levels` | `subtitle`, `variant`, `peakCell`, legend labels, `footnote` |
| `sparkline` | `title`, `headlineValue`, `points` (3 to 90 finite numbers) | `unit`, labels, peak label, delta badge, fill and smoothing options |
| `quiz` | `question`, `options` (2 to 4), `correctIndex`, `revealValue` | `kicker`, `revealNote` |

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

## Themes & Brand Kits

![Dev Wrapped](docs/screenshots/dev-wrapped.jpg)

| Theme ID | Display Name | Base Background | Accent | Typography |
| :--- | :--- | :--- | :--- | :--- |
| `spotify-2027-acid` | Acid 2027 | `#090910` | `#c4ff3d` | Sans, black, tight tracking |
| `editorial-noir` | Editorial Noir | `#0c0c0c` | `#f5f5f4` | Serif display, sans body |
| `vapor-sunset` | Vapor Sunset | `#120818` | `#ff8e53` | Sans, extrabold |
| `cyber-brutalism` | Cyber Brutalism | `#050814` | `#00f0ff` | Monospace, uppercase |
| `swiss-crimson` | Swiss Crimson | `#110b0b` | `#ff4d3d` | Sans, black |
| `matcha-studio` | Matcha Studio | `#081410` | `#a3e635` | Sans, extrabold |
| `terracotta-warm` | Terracotta Warm | `#170e0b` | `#fb923c` | Serif display, sans body |
| `cobalt-gold` | Cobalt Gold | `#070d1f` | `#fbbf24` | Serif display, sans body |

`QuickEditorDrawer` also provides a **Custom Theme Builder** (`bgBase`, `accent`, and `sans` / `serif` / `mono` font selector), **Brand / Team Kits** (team name, 64x64 downscaled logo upload, and 3 corporate palettes), and a **1200x630 PNG OG Card** generator.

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
| `G` | Toggle Social Safe-Zone preview guides |
| `Escape` | Close mobile editor drawer or active modal |

## Technical FAQ

**Why is `src/engine/` kept free of Zustand and UI imports?**
Scenes take only `slide`, `theme`, and optional `locale` props so the same primitives power both the interactive player and the lazy-loaded `WebCodecs` + `mp4-muxer` video exporter.

**Where is shared project data stored?**
Direct `#wrap=` sharing compresses project JSON with `lz-string` into a URL fragment, which browsers do not send in HTTP requests. Uploaded files are parsed in the browser. If the optional short-link endpoint is configured, OneWrap sends the project to that endpoint. A configured BYOK or Prompt-to-Wrap endpoint also receives the submitted prompt.

**How does offline PWA support work?**
`vite-plugin-pwa` generates `sw.js` and `manifest.webmanifest` during `npm run build`, precaching the app shell and assets so previously loaded wraps, importers, and the JSON editor work offline.

## Verification

Run typechecking and the production build:

```bash
npm run build
```

Or run typechecking alone:

```bash
make typecheck
```

## Deployment (GitHub Pages)

`.github/workflows/pages.yml` automatically builds with `VITE_BASE_PATH="/<repo-name>/"` and deploys `dist/` to GitHub Pages on every push to `main`. In repository settings, set **Settings > Pages > Source** to **GitHub Actions**.

## Documentation

- [Architecture](docs/architecture.md)
- [Schema Reference](docs/schema-reference.md)
- [Importers and Data Sources](docs/importers-and-sources.md)
- [Export and Sharing](docs/export-and-sharing.md)
- [i18n and Theming](docs/i18n-and-theming.md)
- [AI-readable product and schema notes](public/llms.txt)
