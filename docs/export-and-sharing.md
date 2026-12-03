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

## 4. Client-Side MP4 Export (`src/engine/exportMp4.ts`)

- Loaded via dynamic `import()` from `TopBar.tsx` and `QuickEditorDrawer.tsx` (`exportMp4` lazy chunk, keeping `mp4-muxer` out of the main bundle).
- Renders every slide at `1080x1920` and `60` fps on Canvas 2D, including `BackgroundMesh`, top progress bars, all 6 slide archetypes, and optional `brandKit.name` watermark.
- Encodes H.264 via WebCodecs `VideoEncoder` (`avc1.640028` with `avc1.420028` fallback, `6_000_000` bps) into `mp4-muxer` (`ArrayBufferTarget`, `fastStart: 'in-memory'`).
- Closes each `VideoFrame` immediately after `encoder.encode(...)` and yields when `encoder.encodeQueueSize > 8`.
