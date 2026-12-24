# Export and Sharing

OneWrap generates all media in the browser. Sharing is also client-side unless you configure the optional short-link backend in section 6.

## 1. URL Hash Sharing (`src/utils/shareUrl.ts`)

- `encodeWrapToHash(project)` serializes `WrapProject` to JSON and compresses it with `lz-string` (`compressToEncodedURIComponent`) into `#wrap=...`.
- `decodeWrapFromHash(hash)` enforces `MAX_HASH_LENGTH = 32_768` characters and `MAX_JSON_LENGTH = 131_072` bytes before `JSON.parse`, then validates with `WrapProjectSchema.safeParse`.
- `App.tsx` listens for `hashchange` events and calls `useWrapStore.getState().syncFromHash()`.
- `index.html` sets `<meta name="referrer" content="no-referrer" />`.

## 2. 2x Summary Card PNG & Native Mobile Sharing (`src/engine/scenes/SummarySlide.tsx`)

- Uses `html-to-image` (`toPng(cardRef.current, { pixelRatio: 2, cacheBust: true })`) to export the summary bento card.
- Includes an inline 4-palette switcher (`Theme`, `Obsidian`, `Sunset`, `Ivory`) outside `cardRef` so users can customize the card look right before exporting.
- Supports `navigator.share({ files })` on mobile browsers to send the PNG directly to system share sheets (Instagram, WhatsApp, etc.), falling back to download when unsupported.
- Applies an explicit opaque `bgBase` and radial mesh background on `cardRef` so exported PNGs do not rely on transparent `backdrop-blur`.
- Sanitizes `slide.id` (`[^a-zA-Z0-9_-]`, max 40 chars) before setting `link.download`.

## 3. Dynamic OG Card (`src/engine/exportOgCard.ts`)

- Loaded via dynamic `import()` from Step 4 (`Export`) in `QuickEditorDrawer.tsx` (`exportOgCard` lazy chunk).
- Renders a `1200x630` Canvas 2D PNG using `resolveTheme(project.themeId, project.customTheme)`, `project.title`, optional `project.brandKit` name and logo, and up to 3 highlight stats.

## 4. Client-Side Video Export (`src/engine/exportMp4.ts`, `src/engine/exportWorker.ts`, `src/engine/exportWebm.ts`)

![OneWrap Export Pipeline](diagrams/export-pipeline.svg)

- Loaded via dynamic `import()` from `TopBar.tsx` and `QuickEditorDrawer.tsx` (`exportMp4` lazy chunk, keeping `mp4-muxer` out of the main bundle).
- **OffscreenCanvas Web Worker**: `exportWorker.ts` renders every slide at `1080x1920` and `60` fps on `OffscreenCanvas` via `slideCanvas.ts`, keeping the main UI thread responsive.
- **Video Encoding**: Encodes H.264 via WebCodecs `VideoEncoder` (`avc1.640028` with `avc1.420028` fallback, `6_000_000` bps) into `mp4-muxer` (`ArrayBufferTarget`, `fastStart: 'in-memory'`).
- **Audio Track Muxing (`src/engine/exportAudio.ts`)**: Optionally renders synthesized Web Audio transition SFX or a user-selected local audio file (`.mp3`, `.wav`, `.m4a`, `.ogg` with 0.5s fade-out) via `OfflineAudioContext` (48 kHz stereo), transfers PCM buffers to the Worker, and muxes AAC-LC (`mp4a.40.2`) or Opus via `AudioEncoder`.
- **WebM Fallback (`src/engine/exportWebm.ts`)**: Automatically falls back to `MediaRecorder` (`captureStream(30)` + `video/webm;codecs=vp9,opus` / `vp8,opus` / `video/webm`) on browsers without WebCodecs H.264 support.

## 5. Batch Slide PNG ZIP (`src/engine/exportSlidesZip.ts`, `src/engine/zip.ts`)

- Renders every slide in `project.slides` at its settled final frame (`1080x1920` PNG) using `slideCanvas.ts`.
- Packs `01-hero.png`, `02-big-stat.png`, ... into a standard `STORE` `.zip` archive with CRC-32 using a zero-dependency writer (`src/engine/zip.ts`).

## 6. Embed Mode (`?embed=1`), Template Packs & Short-Link Backend

- **Embed Mode (`src/utils/shareUrl.ts`, `src/App.tsx`)**: Visiting `/?embed=1#wrap=...` hides `TopBar`, `QuickEditorDrawer`, and `SafeZoneOverlay`, rendering only the chromeless 9:16 `StoryPlayer`. `copyEmbedCode()` generates a ready-to-paste `<iframe>` snippet.
- **Portable Template Packs (`src/utils/templatePack.ts`)**: Exports and imports standalone `.onewrap.json` files validated against `TemplatePackSchema`.
- **Optional Short-Link Backend (`edge/shortlink/worker.ts`)**: When `VITE_SHORTLINK_API_URL` is configured and a `#wrap=` hash exceeds `2,000` characters, `copyShareUrl()` posts the project to `/shorten` and shares `?s=<id>`; `useWrapStore.ts` hydrates `?s=` on load.
- **Social Safe-Zone Preview Mask (`src/components/player/SafeZoneOverlay.tsx`)**: Toggleable via `TopBar`, Step 4 (`Export`), or `G` key (`universal`, `reels`, `tiktok`, `shorts`). Strictly isolated to `src/components/player/` and never rendered in exported videos or PNGs.

![Reels safe-zone preview overlay](screenshots/studio-safe-zone.png)

## 7. LinkedIn 4:5 PDF Carousel with QR Code (`src/engine/exportPdfCarousel.ts`, `src/engine/qrCode.ts`)

- Renders every slide onto `1080×1350` (4:5) JPEG pages and assembles a valid PDF 1.4 document with zero external dependencies.
- Embeds a white-backed QR code (`encodeQrMatrix`, Byte mode, EC Level L) on the final page encoding the `#wrap=` share URL.

## 8. Share-Safe Privacy Split & IndexedDB Drafts (`src/utils/shareSafe.ts`, `src/utils/draftsDb.ts`)

- **Share-Safe Mode**: Toggleable in Step 4 (`Export`), automatically masking emails, URLs, currency amounts, phone numbers, long quoted snippets, `summary.handle`, and `brandKit` in exported MP4, PNG ZIP, OG Card, PDF, and `#wrap=` links without altering local playback.
- **IndexedDB Drafts**: Non-sample projects are auto-saved locally in `onewrap-drafts-db` (up to 10 recent drafts) and can be restored or deleted from Step 1 (`Data`).
