# Architecture

## Module Boundaries

OneWrap separates rendering primitives from application state and interactive controls:

- `src/schema/`: Zod validation schemas (`wrap.schema.ts`) and static theme tokens (`themes.ts`).
- `src/data/`: Built-in sample `WrapProject` datasets (`sampleWraps.ts`).
- `src/utils/`: URL hash compression, decompression, and clipboard helpers (`shareUrl.ts`).
- `src/store/`: Zustand store (`useWrapStore.ts`) managing active project, slide index, playback state, and `window.history.replaceState` hash synchronization.
- `src/engine/`: Pure presentation layer (`BackgroundMesh.tsx` and `src/engine/scenes/*`). Scenes accept only `slide` and `theme` props and never import `src/store/` or `src/components/`.
- `src/components/`: Interactive shell (`StoryPlayer.tsx`, `TopBar.tsx`, `QuickEditorDrawer.tsx`).

```mermaid
flowchart TD
    App["App.tsx"] --> TopBar["TopBar.tsx"]
    App --> Player["StoryPlayer.tsx"]
    App --> Drawer["QuickEditorDrawer.tsx"]
    TopBar --> Store["useWrapStore.ts"]
    Player --> Store
    Drawer --> Store
    Store --> Share["shareUrl.ts"]
    Store --> Schema["wrap.schema.ts"]
    Player --> Mesh["BackgroundMesh.tsx"]
    Player --> Renderer["SlideRenderer.tsx"]
    Renderer --> Scenes["Scene Components"]
    Mesh --> Themes["themes.ts"]
    Scenes --> Themes
```

## Runtime Data Flow

1. On initial load, `useWrapStore` calls `decodeWrapFromHash(window.location.hash)`. If a valid `#wrap=` payload is present, it hydrates `project`; otherwise it falls back to `SAMPLE_WRAPS[0]`.
2. `App.tsx` registers a `hashchange` listener calling `syncFromHash` so pasting or navigating to a new `#wrap=` hash updates the active story without a full page reload.
3. `StoryPlayer.tsx` drives slide progression with `requestAnimationFrame`, incrementing `progress` by `delta / activeSlide.durationMs` and advancing via `nextSlide()` when `progress >= 1`.
4. `SlideRenderer.tsx` switches on `slide.type` inside `AnimatePresence` to mount the matching scene component.

```mermaid
sequenceDiagram
    participant User
    participant Browser
    participant Store as useWrapStore
    participant Player as StoryPlayer
    participant Summary as SummarySlide

    User->>Browser: Opens #wrap=... URL
    Browser->>Store: decodeWrapFromHash(hash)
    Store->>Store: Validate with WrapProjectSchema
    Store->>Player: Render activeSlide + theme
    User->>Summary: Clicks PNG export
    Summary->>Summary: toPng(cardRef, pixelRatio 2)
    Summary->>Browser: Download sanitized onewrap-<id>.png
```

## Trust Boundaries and Hardening

- **URL Hash Decoding (`src/utils/shareUrl.ts`)**: Rejects compressed payloads exceeding `32,768` characters (`MAX_HASH_LENGTH`) and decompressed JSON strings exceeding `131,072` bytes (`MAX_JSON_LENGTH`) before `JSON.parse`.
- **Schema Bounds (`src/schema/wrap.schema.ts`)**: Enforces `.finite()` on numeric stats, `.max()` lengths on all strings, and `.max(20)` on `slides` to prevent oversized DOM trees or counter animations.
- **File Download Sanitization (`src/engine/scenes/SummarySlide.tsx`)**: Strips non-alphanumeric characters from `slide.id` (`[^a-zA-Z0-9_-]`, max 40 chars) before assigning `link.download`.
- **Referrer Policy (`index.html`)**: Sets `<meta name="referrer" content="no-referrer" />`.

## Planned Export Pipeline

`mp4-muxer` is installed as a dependency for the upcoming `v0.2.0` browser-based `WebCodecs` video encoder. Because `src/engine/scenes/*` has no Zustand or DOM drawer dependencies, each scene can be rendered at fixed 1080x1920 frame steps into an offscreen canvas/encoder pipeline.
