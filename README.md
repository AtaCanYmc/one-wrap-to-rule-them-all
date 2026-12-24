<div align="center">

<img src="public/icon.svg" alt="" width="72" height="72">

# OneWrap

Turn your data into a 9:16 year in review. Files are read in your browser.

[**Open the app**](https://atacanymc.com.tr/one-wrap-to-rule-them-all/) · [Watch the launch video](https://youtu.be/94YSZx--yq4) · [Docs](docs/README.md) · English | [Türkçe](docs/translations/README.tr.md)

[![CI](https://github.com/AtaCanYmc/one-wrap-to-rule-them-all/actions/workflows/ci.yml/badge.svg)](https://github.com/AtaCanYmc/one-wrap-to-rule-them-all/actions/workflows/ci.yml)
[![Pages](https://github.com/AtaCanYmc/one-wrap-to-rule-them-all/actions/workflows/pages.yml/badge.svg)](https://github.com/AtaCanYmc/one-wrap-to-rule-them-all/actions/workflows/pages.yml)
[![npm](https://img.shields.io/npm/v/onewrap-cli?label=onewrap-cli)](https://www.npmjs.com/package/onewrap-cli)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

![OneWrap: your year in data, one link](docs/screenshots/social-preview.png)

</div>

OneWrap reads a GitHub profile, a WhatsApp chat, a Spotify history, an AI chat export, or your own JSON and builds an animated story from it. You can edit every slide, then export an MP4 or share the whole story as a link.

- **No account and no upload.** Uploaded files are parsed locally. Public profiles are requested directly from their provider.
- **The link is the storage.** A story is compressed into the `#wrap=` part of the URL, which browsers do not send to servers.
- **Real exports.** 1080×1920 MP4 at 60 fps, PNG ZIP, 4:5 PDF carousel, and OG card, all rendered on your device.

## Contents

- [Quick start](#quick-start)
- [Scenes](#scenes)
- [Data sources](#data-sources)
- [Studio](#studio)
- [Exports and sharing](#exports-and-sharing)
- [Privacy](#privacy)
- [How it works](#how-it-works)
- [Development](#development)
- [Documentation](#documentation)
- [Contributing](#contributing)

## Quick start

**In the browser.** Open [the app](https://atacanymc.com.tr/one-wrap-to-rule-them-all/), type a GitHub username, and press **Unwrap**.

**From your coding agent logs.** Scan local Claude Code and Codex sessions and open the result in OneWrap. Requires Node.js 18 or newer.

```bash
npx onewrap-cli --share-safe
```

**As an agent skill.** Works with Claude Code, Codex, Cursor, and Antigravity.

```bash
npx skills add AtaCanYmc/one-wrap-to-rule-them-all
```

## Scenes

Nine scene types, eight themes. These previews come from the same renderer that produces the video and PNG exports.

<table>
  <tr>
    <td align="center"><img src="public/previews/slide-hero.webp" width="150" alt="Hero"><br><b>Hero</b><br><sub><code>hero</code></sub></td>
    <td align="center"><img src="public/previews/slide-big-stat.webp" width="150" alt="Big stat"><br><b>Big stat</b><br><sub><code>big-stat</code></sub></td>
    <td align="center"><img src="public/previews/slide-heatmap.webp" width="150" alt="Heatmap"><br><b>Heatmap</b><br><sub><code>heatmap</code></sub></td>
    <td align="center"><img src="public/previews/slide-comparison.webp" width="150" alt="Comparison"><br><b>Comparison</b><br><sub><code>comparison</code></sub></td>
    <td align="center"><img src="public/previews/slide-top-list.webp" width="150" alt="Top list"><br><b>Top list</b><br><sub><code>top-list</code></sub></td>
  </tr>
  <tr>
    <td align="center"><img src="public/previews/slide-sparkline.webp" width="150" alt="Sparkline"><br><b>Sparkline</b><br><sub><code>sparkline</code></sub></td>
    <td align="center"><img src="public/previews/slide-quiz.webp" width="150" alt="Quiz"><br><b>Quiz</b><br><sub><code>quiz</code></sub></td>
    <td align="center"><img src="public/previews/slide-persona.webp" width="150" alt="Persona"><br><b>Persona</b><br><sub><code>persona</code></sub></td>
    <td align="center"><img src="public/previews/slide-summary.webp" width="150" alt="Summary"><br><b>Summary</b><br><sub><code>summary</code></sub></td>
  </tr>
</table>

Field limits for every scene are in the [schema reference](docs/schema-reference.md).

## Data sources

| Source | Input | Where the data goes |
| :--- | :--- | :--- |
| GitHub | Username, optional access token | Browser to GitHub API |
| npm | Maintainer handle or package name | Browser to npm registry |
| PyPI | Up to 20 package names | Browser to PyPI and pypistats.org |
| Discogs | Username or collection CSV | Browser to Discogs API, or browser only for CSV |
| Dev.to | Username | Browser to dev.to API |
| WhatsApp | Exported chat `.txt` | Browser only |
| ChatGPT, Claude, Gemini | Export as `.zip` or `.json` | Browser only |
| Claude Code, Codex | Local `.jsonl` logs through `onewrap-cli` | Your machine only |
| Spotify, Strava, Apple Health | `.json`, `.csv`, or `.xml` export | Browser only |
| Goodreads, Letterboxd | `.csv` export | Browser only |
| Medium | Exported `posts/*.html` | Browser only |
| Text prompt | Free text, optional model endpoint | Browser only, or the endpoint you configure |

Limits, detection rules, and computed metrics are in [Importers and data sources](docs/importers-and-sources.md).

## Studio

![Slide list and live preview in the OneWrap studio](docs/screenshots/studio-slides.png)

1. **Data.** Load a sample, connect a source, or resume a draft saved in this browser.
2. **Design.** Choose a theme, set your own colors and font, add a logo, and pick a soundtrack.
3. **Slides.** Reorder, retime, and edit slides in the form or directly on the stage.
4. **Export.** Turn on Share-Safe, check the Reels, TikTok, and Shorts safe zones, and export.

<details>
<summary>Keyboard and touch controls</summary>

| Input | Action |
| :--- | :--- |
| Tap left 30% / right 70% | Previous / next slide |
| Hold | Pause until released |
| `←` / `→` | Previous / next slide |
| `Space` | Play or pause |
| `R` | Restart |
| `G` | Toggle safe-zone guides |
| `Escape` | Close the open panel or dialog |

</details>

## Exports and sharing

| Output | Format |
| :--- | :--- |
| Video | 1080×1920 MP4, 60 fps, optional audio. Falls back to WebM without WebCodecs H.264. |
| Slide images | 1080×1920 PNG files in a ZIP |
| LinkedIn carousel | 4:5 PDF with a QR code on the last page |
| Social card | 1200×630 PNG |
| Summary card | 2× PNG, with native sharing on mobile |
| Share link | `#wrap=` URL with the full story inside |
| Embed | `<iframe>` using `?embed=1` |
| Template | `.onewrap.json` with theme and slides |

Encoder settings and fallbacks are in [Export and sharing](docs/export-and-sharing.md).

## Privacy

- A `#wrap=` link is compressed, not encrypted. Anyone with the link can read the story.
- Share-Safe mode masks emails, URLs, currency amounts, phone numbers, handles, and brand details in exports and links.
- WhatsApp and AI chat stories contain aggregates such as counts and most-used words, never message excerpts.
- Two optional features send data elsewhere, and both are off by default: a self-hosted [short-link worker](edge/shortlink/worker.ts) and a model endpoint for Prompt-to-Wrap.

Report vulnerabilities through the process in [SECURITY.md](SECURITY.md).

## How it works

```mermaid
flowchart LR
    A["File, profile, or #wrap= link"] --> B["Parser"]
    B --> C{"Zod schema"}
    C -->|valid| D["Studio state"]
    C -->|invalid| X["Rejected"]
    D --> E["Story player"]
    D --> F["Export renderer"]
    D --> G["#wrap= link"]
```

| Path | Responsibility |
| :--- | :--- |
| `src/schema/` | Zod schemas and theme tokens |
| `src/engine/` | Scenes, audio, and exporters. No UI or store imports. |
| `src/utils/` | Source connectors, importers, and URL encoding |
| `src/store/` | Zustand state |
| `src/components/` | Landing page, player, and studio |
| `src/i18n/` | Nine interface languages and their sample stories |
| `packages/onewrap-cli/` | CLI published to npm |
| `edge/shortlink/` | Optional Cloudflare Worker |

A minimal story:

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

## Development

Requires Node.js 22.12 or newer.

```bash
git clone https://github.com/AtaCanYmc/one-wrap-to-rule-them-all.git
cd one-wrap-to-rule-them-all
npm ci
npm run dev
```

| Command | Purpose |
| :--- | :--- |
| `npm test` | Unit tests |
| `npm run build` | Type check and production build |
| `npm run test:e2e` | Playwright tests against the built `dist/` |
| `npm run test:integration` | Live API tests, configured in `.env` |
| `npm run preview` | Serve the production build |

No environment variables are required. Optional ones are listed in [.env.example](.env.example). `make help` lists the same tasks as Make targets.

Pushes to `main` deploy to GitHub Pages. In a fork, set **Settings > Pages > Source** to **GitHub Actions** first.

## Documentation

| Guide | Covers |
| :--- | :--- |
| [Architecture](docs/architecture.md) | Module boundaries, data flow, and trust boundaries |
| [Schema reference](docs/schema-reference.md) | Every field and limit in a story |
| [Importers and data sources](docs/importers-and-sources.md) | Supported inputs and how they are parsed |
| [Export and sharing](docs/export-and-sharing.md) | Video, image, PDF, link, and embed output |
| [i18n and theming](docs/i18n-and-theming.md) | Adding a language or theme |
| [CLI](packages/onewrap-cli/README.md) | `onewrap-cli` options |
| [llms.txt](public/llms.txt) | Product and schema notes for AI tools |

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. Use [Discussions](https://github.com/AtaCanYmc/one-wrap-to-rule-them-all/discussions) for ideas and [Issues](https://github.com/AtaCanYmc/one-wrap-to-rule-them-all/issues) for bugs and data source requests. Shipped work is in the [changelog](CHANGELOG.md).

<a href="https://www.producthunt.com/products/onewrap?embed=true&amp;utm_source=badge-featured&amp;utm_medium=badge&amp;utm_campaign=badge-onewrap"><img alt="OneWrap on Product Hunt" width="250" height="54" src="https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1346262&amp;theme=neutral&amp;t=1796574569845"></a>

## License

[MIT](LICENSE)
