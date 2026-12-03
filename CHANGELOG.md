# Changelog

## 0.1.0 (2026-12-03)

- Initial MVP: 9:16 `StoryPlayer`, 4 themes (`spotify-2027-acid`, `editorial-noir`, `vapor-sunset`, `cyber-brutalism`), 5 slide archetypes (`hero`, `big-stat`, `top-list`, `persona`, `summary`), `lz-string` URL hash sharing, `html-to-image` 2x PNG export, and PWA support.
- Security hardening: `#wrap=` hash and JSON size caps, Zod field length and `.finite()` bounds, sanitized PNG download filenames, and `no-referrer` policy.
- Player and PWA upgrades: clickable progress bar segments, slide counter HUD, `R` restart and `Escape` drawer shortcuts, `hashchange` live sync, opaque PNG summary cards, and `/icon.svg` PWA manifest icon.
- v0.2.0–v0.3.0: `comparison` slide archetype, Web Audio transition SFX & beat-sync, Prompt-to-Wrap endpoint, lazy 1080x1920 60fps MP4 export (`WebCodecs` + `mp4-muxer`), 9-language UI i18n, local CSV/JSON & WhatsApp `.txt` importers, and Custom Theme Builder.
- v0.4.0: Dynamic 1200x630 OG Card PNG generator (`exportOgCard.ts`), Brand / Team Kits (`brandKit` logo + corporate palettes), and full 9-language runtime UI locale switcher.
- Editor & Integrations: 4-step `QuickEditorDrawer` stepper, 8 theme presets (`swiss-crimson`, `matcha-studio`, `terracotta-warm`, `cobalt-gold`), localized sample packs across 9 languages, `QuickSourceModal` for public GitHub Wrapped (`githubWrap.ts`), WhatsApp `.txt` guide + dropzone, BYOK OpenAI-compatible `/chat/completions` support, and GitHub Pages auto-deploy workflow (`pages.yml`).
- v0.6.0: Drag-and-drop and keyboard slide reordering, per-slide visual form editors (`SlideFormEditor.tsx`), 1.5s–15s duration slider, and 20-step Undo/Redo history in `useWrapStore`.
- v0.7.0: Client-side data connectors (`src/utils/connectors.ts`) for Spotify `StreamingHistory*.json`, Goodreads & Letterboxd CSVs, Strava CSV & Apple Health `.xml` exports, plus optional in-memory GitHub GraphQL PAT mode (`githubWrap.ts`).
