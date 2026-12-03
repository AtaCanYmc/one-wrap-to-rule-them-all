# Export and Sharing

OneWrap keeps all sharing and media generation client-side.

## 1. URL Hash Sharing (`src/utils/shareUrl.ts`)

- `encodeWrapToHash(project)` serializes `WrapProject` to JSON and compresses it with `lz-string` (`compressToEncodedURIComponent`) into `#wrap=...`.
- `decodeWrapFromHash(hash)` enforces `MAX_HASH_LENGTH = 32_768` characters and `MAX_JSON_LENGTH = 131_072` bytes before `JSON.parse`, then validates with `WrapProjectSchema.safeParse`.
- `App.tsx` listens for `hashchange` events and calls `useWrapStore.getState().syncFromHash()`.
- `index.html` sets `<meta name="referrer" content="no-referrer" />`.

## 2. 2x Summary Card PNG (`src/engine/scenes/SummarySlide.tsx`)

- Uses `html-to-image` (`toPng(cardRef.current, { pixelRatio: 2, cacheBust: true })`) to export the summary bento card.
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
