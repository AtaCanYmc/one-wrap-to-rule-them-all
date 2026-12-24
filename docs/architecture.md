# Architecture

## Module Boundaries

OneWrap separates rendering primitives from application state and interactive controls:

- `src/i18n/`: 9-language UI dictionaries (`src/i18n/locales/*.ts`), `Locale` types (`types.ts`), and `detectInitialLocale()` (`translations.ts`).
- `src/schema/`: Zod validation schemas (`wrap.schema.ts`) and theme presets, `BRAND_PALETTES`, and `resolveTheme()` (`themes.ts`).
- `src/data/`: Built-in sample `WrapProject` datasets (`sampleWraps.ts`).
- `src/utils/`: URL hash compression (`shareUrl.ts`), Prompt-to-Wrap (`promptToWrap.ts`), public GitHub, npm, PyPI, and Discogs connectors, AI chat export parsers (`aiChatImporters.ts`), and file format detection and import (`connectors.ts`, `importers.ts`).
- `src/store/`: Zustand store (`useWrapStore.ts`) managing active project, slide index, playback state, sound, locale, custom theme, brand kit, and `window.history.replaceState` hash synchronization.
- `src/engine/`: Pure presentation and export layer (`BackgroundMesh.tsx`, `audio.ts`, `charts/chartGeometry.ts`, `slideCanvas.ts`, `exportAudio.ts`, `exportMp4.ts`, `exportWorker.ts`, `exportWebm.ts`, `exportSlidesZip.ts`, `zip.ts`, `exportOgCard.ts`, and `src/engine/scenes/*` for all 9 slide types). Scenes accept only `slide`, `theme`, and optional `locale` props and never import `src/store/` or `src/components/`.
- `src/components/`: Landing page (`LandingPage.tsx`) and interactive shell (`StoryPlayer.tsx`, `SafeZoneOverlay.tsx`, `TopBar.tsx`, `Footer.tsx`, lazy-loaded `QuickEditorDrawer.tsx` 4-step studio panel, shown as a permanent `<aside>` at `>= 1024px` and a modal `<dialog>` below it, `SlideFormEditor.tsx`, and `QuickSourceModal.tsx`).

![OneWrap Architecture](diagrams/architecture-overview.svg)

## Runtime Data Flow

1. `detectInitialView()` opens the landing page unless the URL carries a story (`#wrap=`, `?s=`, `?github=`) or asks for the studio (`?studio=1`, `?embed=1`).
2. On initial load, `useWrapStore` calls `decodeWrapFromHash(window.location.hash)`. If a valid `#wrap=` payload is present, it hydrates `project`; otherwise it falls back to `SAMPLE_WRAPS[0]`.
3. `App.tsx` registers a `hashchange` listener calling `syncFromHash` and syncs `document.title` and `document.documentElement.lang`.
4. `StoryPlayer.tsx` drives slide progression with `requestAnimationFrame`, triggers `playTransitionSfx` and `useBeatSync` when sound is enabled, and renders `BrandKit` if present.
5. `SlideRenderer.tsx` switches across the nine slide types inside `AnimatePresence`.

Source imports share this flow:

```mermaid
flowchart LR
    A["Public API connector or local file"] --> B["Source parser and metrics"]
    B --> C["WrapProjectSchema.parse"]
    C --> D["Active project in useWrapStore"]
    D --> E["StoryPlayer and export tools"]
    D --> F["Compressed #wrap= URL fragment"]
```

Uploaded file parsing does not send the source file to a server. Public API connectors request source data directly from the provider. Direct `#wrap=` sharing keeps project data in a URL fragment; an optional short-link service can receive the project when configured.

## Trust Boundaries and Hardening

- **URL Hash Decoding (`src/utils/shareUrl.ts`)**: Rejects compressed payloads exceeding `32,768` characters (`MAX_HASH_LENGTH`) and decompressed JSON strings exceeding `131,072` bytes (`MAX_JSON_LENGTH`) before `JSON.parse`.
- **Schema Bounds (`src/schema/wrap.schema.ts`)**: Enforces `.finite()` on numeric stats, `.max()` lengths on all strings, `.max(20)` on `slides`, hex regex on `CustomThemeSchema`, and `https://` or base64 image validation on `BrandKitSchema.logoUrl`.
- **File Importers (`src/utils/importers.ts`, `src/utils/aiChatImporters.ts`)**: Enforces a `20 MB` standard import cap and a `25 MB` cap for AI chat JSON exports. Generic CSV imports are limited to `10,000` rows.
- **Public API Connectors (`src/utils/githubWrap.ts`, `src/utils/npmWrap.ts`, `src/utils/pypiWrap.ts`, `src/utils/discogsWrap.ts`)**: Validate source identifiers and apply request timeouts. Discogs pagination is limited to three pages of 100 releases.
- **AI Chat Exports (`src/utils/aiChatImporters.ts`)**: Generated project slides use aggregate metrics and allow-listed topic labels instead of raw message excerpts.
- **File Download Sanitization (`SummarySlide.tsx`, `TopBar.tsx`, `QuickEditorDrawer.tsx`)**: Strips non-alphanumeric characters from IDs before assigning `link.download`.
- **Referrer Policy (`index.html`)**: Sets `<meta name="referrer" content="no-referrer" />`.

## Client-Side Export Pipelines

![OneWrap Export Pipeline](diagrams/export-pipeline.svg)

- **MP4 Export (`src/engine/exportMp4.ts`)**: Dynamically imported on click in `TopBar.tsx` so `mp4-muxer` stays out of the initial bundle. Renders `1080x1920` frames at `60` fps on Canvas 2D and encodes H.264 via WebCodecs `VideoEncoder`.
- **OG Card Export (`src/engine/exportOgCard.ts`)**: Dynamically imported on click in `QuickEditorDrawer.tsx` to render a `1200x630` PNG social preview card.

## Testing & Quality

- **Unit Tests (`npm test`)**: Vitest tests cover schema and URL validation, source connectors, file importers, AI prompt parsing, export utilities, and chart geometry.
- **Responsive E2E (`npm run test:e2e`)**: Playwright checks (`e2e/responsive.spec.ts`) at `320px`, `375px`, and `1280px` for source dialogs, file imports, overflow, Escape dismissal, `?embed=1`, `SafeZoneOverlay`, and PNG / ZIP exports.
