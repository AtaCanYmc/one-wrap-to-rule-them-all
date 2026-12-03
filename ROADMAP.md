# Roadmap

This roadmap tracks implemented milestones and planned technical work for OneWrap.

## v0.1.0 — Core Engine and MVP (Completed)

- [x] Zod schemas for `WrapProject` and 5 slide archetypes (`hero`, `big-stat`, `top-list`, `persona`, `summary`) in `src/schema/wrap.schema.ts`
- [x] 4 theme presets (`spotify-2027-acid`, `editorial-noir`, `vapor-sunset`, `cyber-brutalism`) and `BackgroundMesh`
- [x] 9:16 `StoryPlayer` with clickable progress bars, left/right tap navigation, hold-to-pause, slide counter HUD, and keyboard shortcuts (`ArrowLeft`, `ArrowRight`, `Space`, `R`)
- [x] `lz-string` URL hash compression (`#wrap=...`), `hashchange` live sync, and decompression size caps
- [x] `SummarySlide` 2x PNG export via `html-to-image` with opaque theme background and sanitized download filenames
- [x] `QuickEditorDrawer` with live JSON validation, sample switcher, theme picker, slide add/remove, and `Escape` close
- [x] PWA manifest, `icon.svg`, and Workbox service worker via `vite-plugin-pwa`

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

## v0.5.0 — Source Modals, GitHub Wrapped, and Pages (Completed)

- [x] **4-Step Editor Drawer**: Split `QuickEditorDrawer` into `Data`, `Design`, `Slides`, and `Export` steps
- [x] **GitHub Wrapped**: Fetch public user, repository, and event stats via GitHub REST API (`src/utils/githubWrap.ts`)
- [x] **Guided Source Modals**: Dedicated `<dialog>` modals for GitHub, WhatsApp `.txt` export steps, CSV/JSON format guide, and OpenAI-compatible BYOK (`QuickSourceModal.tsx`)
- [x] **Localized Sample Packs & 8 Themes**: Per-language sample wraps across all 9 locales plus `swiss-crimson`, `matcha-studio`, `terracotta-warm`, and `cobalt-gold`
- [x] **GitHub Pages Auto-Deploy**: `.github/workflows/pages.yml` with dynamic `--base` path support

## v0.6.0 — Visual Slide Editor and Reordering (Completed)

- [x] **Drag-and-Drop Slide Reordering**: Reorder slides in Step 3 (`Slides`) via pointer/keyboard without editing raw JSON
- [x] **Per-Slide Visual Form Editors**: Dedicated form fields for `hero`, `big-stat`, `comparison`, `top-list`, `persona`, and `summary`
- [x] **Duration Slider**: Adjust `durationMs` (1.5s to 15s) per slide with live preview
- [x] **Undo / Redo History**: Bounded 20-step history stack in `useWrapStore`

## v0.7.0 — Extended Client-Side Data Connectors (Completed)

- [x] **Spotify Extended History Parser**: Parse `StreamingHistory*.json` locally for top artists, tracks, listening hours, and seasonal peaks
- [x] **Reading & Film Parsers**: Client-side CSV importers for Goodreads and Letterboxd exports
- [x] **Fitness Activity Parser**: Parse Strava / Apple Health CSV/XML exports for distance, elevation, and active streak slides
- [x] **GitHub GraphQL PAT Mode**: Optional in-memory personal access token for 365-day contribution heatmaps and private repo totals

## v0.8.0 — Audio-Muxed Video and Batch Export (Completed)

- [x] **Audio Track in MP4 Export**: Mux synthesized Web Audio transitions or a user-selected local audio track into `mp4-muxer` (`aac` / `opus`)
- [x] **OffscreenCanvas Worker Export**: Move 1080x1920 60fps Canvas rendering and `VideoEncoder` into a Web Worker to keep the main thread responsive
- [x] **WebM / GIF Fallback**: Provide MediaRecorder WebM export for browsers without WebCodecs H.264 support
- [x] **Batch Slide PNG ZIP**: Export every slide as an individual 1080x1920 PNG in a single `.zip` archive

## v0.9.0 — Bundle Optimization and Automated Testing (Completed)

- [x] **Code-Splitting & Lazy Locales**: Dynamic-import non-active locale/sample packs and split `framer-motion` / `zod` chunks to keep the main entry bundle under 250 kB
- [x] **Unit Test Suite (Vitest)**: Cover `shareUrl.ts`, `importers.ts`, `githubWrap.ts`, `promptToWrap.ts`, and `wrap.schema.ts` edge cases
- [x] **Visual & Responsive E2E (Playwright)**: Automated checks at `320px`, `375px`, and `1280px` verifying zero horizontal overflow, dialog focus/dismiss, and PNG/OG export

## v1.0.0 — Embeddable Player and Template Packs (Completed)

- [x] **Embed Mode (`?embed=1`)**: Chromeless 9:16 `StoryPlayer` for blogs, portfolios, and Notion/iframe embeds
- [x] **Portable Theme & Template Packs**: Import/export standalone `.onewrap.json` theme and slide presets
- [x] **Optional Short-Link Backend**: Edge-function URL shortener (`edge/shortlink/worker.ts`) for wraps that exceed comfortable URL hash lengths

## Planned

| Geliştirme | Kategori | Kullanıcı Etkisi | Uygulama Eforu |
| --- | --- | --- | --- |
| Share-Safe Gizlilik Modu (isim/tutar maskeleme) | Gizlilik & Paylaşım | Çok Yüksek | Düşük |
| Social Safe-Zone Önizleme Maskesi (Reels/TikTok) | Video Kalitesi | Yüksek | Düşük |
| QR Kod + 4:5 LinkedIn PDF Carousel Export | Dağıtım & Büyüme | Yüksek | Orta |
| heatmap & sparkline Slayt Arketipleri | Görsel Kalite | Çok Yüksek | Orta |
| Multi-Source Fusion (birden fazla kaynağı birleştirme) | Veri & Hikaye | Yüksek | Orta |
| IndexedDB Taslaklar + Inline Tıkla-Düzenle | Editör UX | Yüksek | Yüksek |
| Web Audio Prosedürel Arka Plan Ritimleri | Ses & Atmosfer | Orta-Yüksek | Orta-Yüksek |
