# Roadmap

This roadmap tracks implemented milestones and planned technical work for OneWrap.

## v0.1.0 — Core Engine and MVP (Completed)

- [x] Zod schemas for `WrapProject` and 5 slide archetypes (`hero`, `big-stat`, `top-list`, `persona`, `summary`) in `src/schema/wrap.schema.ts`
- [x] 4 theme presets (`spotify-2027-acid`, `editorial-noir`, `vapor-sunset`, `cyber-brutalism`) and `BackgroundMesh`
- [x] 9:16 `StoryPlayer` with clickable progress bars, left/right tap navigation, hold-to-pause, slide counter HUD, and keyboard shortcuts (`ArrowLeft`, `ArrowRight`, `Space`, `R`)
- [x] `lz-string` URL hash compression (`#wrap=...`), `hashchange` live sync, and decompression size caps
- [x] `SummarySlide` 2x PNG export via `html-to-image` with opaque theme background and sanitized download filenames
- [x] `QuickEditorDrawer` with live JSON validation, sample switcher, theme picker, slide add/remove, and `Escape` close
- [x] PWA manifest, `/icon.svg`, and Workbox service worker via `vite-plugin-pwa`

## v0.2.0 — AI Input and Browser Video Export (Completed)

- [x] **Prompt-to-Wrap Endpoint**: Convert free-form user text into a validated `WrapProject` JSON payload using `.env.example` configuration (`VITE_LLM_API_URL`, `VITE_LLM_MODEL`)
- [x] **Client-Side MP4 Export**: Render `src/engine/` scenes at 1080x1920 60fps using `WebCodecs` and `mp4-muxer`
- [x] **Web Audio Layer**: Optional transition sound effects and beat-synced timing hooks
- [x] **Comparison Slide**: Add a `comparison` slide archetype for percentage and before/after metrics

## v0.3.0 — Client-Side Data Parsers (Completed)

- [x] **CSV / JSON Importer**: Parse bank statements or tabular exports locally in the browser without server uploads
- [x] **Chat Export Parser**: Extract message counts, active hours, and top words from WhatsApp `.txt` exports
- [x] **Custom Theme Builder**: Allow users to customize background, accent, and typography tokens

## v0.4.0 — Sharing and Team Kits (Completed)

- [x] **Dynamic OG Cards**: Generate shareable preview images (`1200x630 PNG`) for links
- [x] **Brand / Team Kits**: Custom logos and corporate palettes for team recaps
- [x] **Runtime UI Locale Switcher**: Toggle player and editor chrome across 9 languages (`tr`, `en`, `de`, `fr`, `es`, `it`, `ru`, `zh`, `ja`)
