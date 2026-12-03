# Copilot Instructions

## Commands

Use Node.js 22 or newer and npm.

| Task | Command |
| --- | --- |
| Install locked dependencies | `npm ci` |
| Start the development server | `npm run dev` |
| Type-check and create the production/PWA build | `npm run build` |
| Type-check only | `make typecheck` |
| Run all unit tests | `npm test` |
| Run one unit-test file | `npm test -- src/utils/shareUrl.test.ts` |
| Run one named unit test | `npm test -- src/utils/shareUrl.test.ts -t "round-trips a valid WrapProject through URL hash"` |
| Run all browser tests | `npm run build && npm run test:e2e` |
| Run one browser test | `npm run build && npm run test:e2e -- e2e/responsive.spec.ts -g "embed mode"` |
| Preview the production build | `npm run preview` |

Vitest uses the Node environment and includes `src/**/*.test.ts`. Playwright runs Chromium tests from `e2e/` against the production preview on port 4173. There is no lint script configured in `package.json`.

## Architecture

- `src/App.tsx` composes the React app shell. Interactive controls live in `src/components/`, project and playback state live in `src/store/useWrapStore.ts`, and renderable slide data lives in `src/schema/` and `src/data/`.
- `src/schema/wrap.schema.ts` is the source of truth for `WrapProject`, themes, template packs, and the discriminated slide union. It defines eight slide types. Parse imported, generated, and shared project data with these Zod schemas before using it.
- `src/engine/` contains slide scenes and media/rendering utilities. Keep it independent of Zustand and `src/components/`. Scenes receive slide and theme data, with an optional locale where needed. The same presentation layer supports the interactive player and browser-side exports.
- `src/store/useWrapStore.ts` owns the active project, history, playback, editor state, locale, and safe-zone settings. It initializes from a validated URL hash or localized sample data and keeps project edits synchronized with the URL.
- `src/utils/` contains source adapters and sharing/import logic. Hash sharing uses `lz-string` with the `#wrap=` format; a configured short-link endpoint is an optional separate path. Do not add new project-data uploads to external services.
- `src/i18n/` holds the `Locale` type, shared message interface, nine locale dictionaries, and localized sample packs. Keep the message interface and every locale dictionary aligned when changing user-visible text.
- Media exports are browser-side. Keep heavyweight exporters lazy-loaded; the MP4 path uses a worker and WebCodecs when available, with WebM fallback support.

## Repository Conventions

- Keep UI copy and user-facing messages in natural Turkish, and update all supported locale dictionaries for changes to shared UI messages.
- Validate project and slide payloads through `src/schema/wrap.schema.ts`; update the schema and its tests when changing the data contract.
- Keep scene components free of application state and UI drawer dependencies. Put controls and editing behavior in `src/components/`.
- Preserve URL sharing as a compressed `#wrap=` hash by default. Do not transmit project data to an external server unless the user explicitly requests that behavior.
- Unit tests live beside source modules as `*.test.ts`; browser interaction and responsive tests live in `e2e/`.
- Run `npm run build` after code changes. Before a pull request, also run `make typecheck`.
- Use Conventional Commit prefixes: `feat:`, `fix:`, `docs:`, `refactor:`, or `chore:`.
