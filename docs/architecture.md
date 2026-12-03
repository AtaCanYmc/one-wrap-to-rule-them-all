# Architecture

## Module Boundaries

OneWrap separates rendering primitives from application state and interactive controls:

- `src/i18n/`: 9-language UI dictionaries (`src/i18n/locales/*.ts`), `Locale` types (`types.ts`), and `detectInitialLocale()` (`translations.ts`).
- `src/schema/`: Zod validation schemas (`wrap.schema.ts`) and theme presets, `BRAND_PALETTES`, and `resolveTheme()` (`themes.ts`).
- `src/data/`: Built-in sample `WrapProject` datasets (`sampleWraps.ts`).
- `src/utils/`: URL hash compression (`shareUrl.ts`), BYOK OpenAI-compatible Prompt-to-Wrap (`promptToWrap.ts`), public GitHub Wrapped (`githubWrap.ts`), and client-side CSV/JSON/WhatsApp `.txt` parsers (`importers.ts`).
- `src/store/`: Zustand store (`useWrapStore.ts`) managing active project, slide index, playback state, sound, locale, custom theme, brand kit, and `window.history.replaceState` hash synchronization.
- `src/engine/`: Pure presentation and export layer (`BackgroundMesh.tsx`, `audio.ts`, `exportMp4.ts`, `exportOgCard.ts`, and `src/engine/scenes/*`). Scenes accept only `slide`, `theme`, and optional `locale` props and never import `src/store/` or `src/components/`.
- `src/components/`: Interactive shell (`StoryPlayer.tsx`, `TopBar.tsx`, `QuickEditorDrawer.tsx` 4-step stepper, and `QuickSourceModal.tsx` for GitHub, WhatsApp, and BYOK Prompt modals).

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
    Drawer --> Importers["importers.ts"]
    Drawer --> Prompt["promptToWrap.ts"]
    Player --> Audio["audio.ts"]
    Player --> Mesh["BackgroundMesh.tsx"]
    Player --> Renderer["SlideRenderer.tsx"]
    Renderer --> Scenes["Scene Components"]
    Mesh --> Themes["themes.ts"]
    Scenes --> Themes
```

## Runtime Data Flow

1. On initial load, `useWrapStore` calls `decodeWrapFromHash(window.location.hash)`. If a valid `#wrap=` payload is present, it hydrates `project`; otherwise it falls back to `SAMPLE_WRAPS[0]`.
2. `App.tsx` registers a `hashchange` listener calling `syncFromHash` and syncs `document.title` and `document.documentElement.lang`.
3. `StoryPlayer.tsx` drives slide progression with `requestAnimationFrame`, triggers `playTransitionSfx` and `useBeatSync` when sound is enabled, and renders `BrandKit` if present.
4. `SlideRenderer.tsx` switches on `slide.type` (`hero`, `big-stat`, `comparison`, `top-list`, `persona`, `summary`) inside `AnimatePresence`.

## Trust Boundaries and Hardening

- **URL Hash Decoding (`src/utils/shareUrl.ts`)**: Rejects compressed payloads exceeding `32,768` characters (`MAX_HASH_LENGTH`) and decompressed JSON strings exceeding `131,072` bytes (`MAX_JSON_LENGTH`) before `JSON.parse`.
- **Schema Bounds (`src/schema/wrap.schema.ts`)**: Enforces `.finite()` on numeric stats, `.max()` lengths on all strings, `.max(20)` on `slides`, hex regex on `CustomThemeSchema`, and `https://` or base64 image validation on `BrandKitSchema.logoUrl`.
- **File Importers (`src/utils/importers.ts`)**: Enforces a `5 MB` file size cap (`MAX_IMPORT_BYTES`) and caps parsed CSV rows at `10,000` in-browser.
- **File Download Sanitization (`SummarySlide.tsx`, `TopBar.tsx`, `QuickEditorDrawer.tsx`)**: Strips non-alphanumeric characters from IDs before assigning `link.download`.
- **Referrer Policy (`index.html`)**: Sets `<meta name="referrer" content="no-referrer" />`.

## Client-Side Export Pipelines

- **MP4 Export (`src/engine/exportMp4.ts`)**: Dynamically imported on click in `TopBar.tsx` so `mp4-muxer` stays out of the initial bundle. Renders `1080x1920` frames at `60` fps on Canvas 2D and encodes H.264 via WebCodecs `VideoEncoder`.
- **OG Card Export (`src/engine/exportOgCard.ts`)**: Dynamically imported on click in `QuickEditorDrawer.tsx` to render a `1200x630` PNG social preview card.
