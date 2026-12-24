# Importers and Data Sources

Step 1 (`Data`) in `QuickEditorDrawer.tsx` opens source flows in `QuickSourceModal.tsx`. API connectors fetch public data from the browser. Uploaded files are parsed locally. Each connector returns a `WrapProject` validated with `WrapProjectSchema`.

## 1. GitHub Wrapped (`src/utils/githubWrap.ts`)

`fetchGithubWrap(rawUsername, themeId)` strips any leading `@`, validates the handle against `/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/`, and executes three parallel `GET` requests with `AbortSignal.timeout(10_000)`:

- `https://api.github.com/users/{username}`
- `https://api.github.com/users/{username}/repos?per_page=100&sort=updated`
- `https://api.github.com/users/{username}/events/public?per_page=100`

Limits and behavior:

- Unauthenticated GitHub REST API requests are limited to `60` requests per hour per IP (`403` surfaces a rate-limit message; `404` surfaces a user-not-found message).
- Optional **GitHub GraphQL PAT Mode**: When an in-memory Personal Access Token (`pat`) is provided, `fetchGithubWrap` queries `https://api.github.com/graphql` for 365-day contribution totals, a quantized 53×7 `heatmap` slide, top committed repositories (`commitContributionsByRepository`), longest streak, and `viewer`-scoped public vs private repo counts, merged with REST language and star stats. The PAT is cleared when the modal closes.
- Generates a 6-slide `WrapProject` (`hero`, `big-stat`, `comparison`, `top-list`, `persona`, `summary`) and populates `brandKit` with `@login` and `avatar_url`.

## 2. npm Wrapped (`src/utils/npmWrap.ts`)

`fetchNpmWrap(rawInput, themeId, locale, mode)` accepts a maintainer handle or one package name:

- Maintainer handles may start with `~` or `@`. The connector removes that prefix and validates the remaining username.
- Package mode accepts unscoped and scoped package names such as `izmir-open-data-js` and `@scope/pkg`.
- Maintainer mode searches the npm registry and fetches annual download counts for up to 20 results. Individual package download failures do not discard the other results.
- Package mode fetches package metadata, last-year downloads, and last-month daily counts. Requests use a 10-second timeout.
- The six slides summarize annual downloads, momentum, leading packages or daily peaks, and a derived package persona.

The connector calls the public npm registry search and metadata APIs, along with `api.npmjs.org` download statistics. It does not use a backend or API key.

## 3. PyPI Wrapped (`src/utils/pypiWrap.ts`)

`fetchPyPIWrap(rawInput, themeId, locale)` accepts a package name or a comma/newline-separated list of up to 20 names. Names are trimmed, deduplicated, lowercased, and normalized according to PEP 503 by replacing runs of hyphens, underscores, and periods with a hyphen.

- Package metadata comes from `pypi.org/pypi/{name}/json`.
- Recent download counts are requested from `pypistats.org` as best-effort data. A failed stats request does not fail metadata import.
- When download statistics are unavailable, the wrap uses release and package metadata metrics. PyPI's deprecated `downloads` value is not treated as a download count.
- Each package request has a 10-second timeout. Metadata requests run concurrently; partial package failures are tolerated when another package succeeds.

The six slides summarize the package or portfolio, download or release counts, Python classifiers, releases, and package metadata.

## 4. Discogs Wrapped (`src/utils/discogsWrap.ts`, `src/utils/connectors.ts`)

`fetchDiscogsWrap(rawUsername, themeId, locale)` fetches public collection data from `api.discogs.com`. It validates usernames against `/^[a-zA-Z0-9._-]{1,50}$/`, requests up to three sequential pages of 100 releases, and applies a 10-second timeout to each request. The browser request does not set a custom `User-Agent` header.

- `404` reports an unknown user. `401` or `403` explains that the collection is private and points to CSV import. `429` reports the API rate limit.
- Public API items and CSV rows map to `DiscogsReleaseRecord` before the shared builder computes collection totals, formats, artists, labels, pressing years, and decades.
- Artist disambiguation suffixes such as `(2)` are removed from display names.
- The output has six slides: collection overview, total or yearly additions, format or year comparison, leading artists, collector persona, and summary.

Discogs collection CSV imports use the standard file importer and its 20 MB limit. Detection requires `Artist`, `Title`, and `Format`, plus at least one of `Catalog#`, `release_id`, or `Date Added`. The CSV parser handles quoted commas, escaped quotes, and embedded line breaks, so values such as `"LP, Album"` remain in one column. For a private collection, export the collection CSV from Discogs and upload it in the Discogs source dialog.

## 5. Dev.to (`src/utils/devtoWrap.ts`)

`fetchDevtoWrap(rawUsername, themeId, locale)` fetches up to 100 published articles from `https://dev.to/api/articles?username=<username>&per_page=100` with a 10-second timeout. It computes total reactions, comments, reading minutes, top tags, and most-reacted articles.

## 6. Medium Export (`src/utils/mediumWrap.ts`)

`parseMediumExportFiles(files, themeId, locale)` reads uploaded `posts/*.html` files from a Medium data export in the browser. It extracts titles, publish dates, word counts, and estimated reading times using `DOMParser` without server uploads.

## 7. AI Chat Wrapped (`src/utils/aiChatImporters.ts`, `src/utils/zipReader.ts`)

`importFileToWrap(file, themeId, locale)` detects ChatGPT `conversations.json`, Claude conversation exports, and Gemini Takeout activity JSON, either as `.json` or directly inside `.zip` archives via `extractJsonFilesFromZip` (25 MB uncompressed cap). Parsing runs in the browser.

- Derives conversation and message counts, word totals, 7×24 activity heatmaps, active-day streaks, monthly trends, model usage breakdown, estimated API cost, "The Receipts" micro-habit counters (`please`, `thanks`, `sorry`, `questions`, `pushback`, `allCaps`, `assistantAgree`), a pre-reveal `quiz` slide, and a 4-letter archetype code.
- Generated slides contain aggregate values and sanitized topic labels, never raw user or assistant message excerpts.
- The Ask Your AI flow copies a prompt specifying the `WrapProject` format. Pasted output is parsed and validated before it enters the project.

## 8. WhatsApp `.txt` Parser (`src/utils/whatsappWrap.ts`)

`parseWhatsAppExport(text, filename, themeId, locale)` processes exported `.txt` chat logs locally in the browser:

- Enforces `MAX_IMPORT_BYTES = 20 MB` via `importFileToWrap`.
- Normalizes Unicode BiDi markers (`\u200E`, `\u202F`) and matches iOS `[date, time]`, Android `date, time -`, and ISO `YYYY-MM-DD` headers, including 12-hour `AM/PM` conversion, two-pass `DMY`/`MDY`/`YMD` detection, and multi-line message continuations.
- Separates media placeholders (`<Media omitted>`, `medya dahil edilmedi`, etc.) into a dedicated media count and excludes deleted messages and URLs from word/emoji extraction.
- Generates 8–12 aggregate story slides (never emitting raw message quotes): hero with date span, message traffic & tempo, 2-person duel or group leaderboard, longest active-day streak & median reply time, 7×24 weekly rhythm heatmap, day/night & weekday/weekend splits, monthly trend (or 24-hour density) sparkline, top emojis, top words, data-driven chat archetype, and a 6-stat summary card.

## 9. Specialized & Generic File Importers (`src/utils/importers.ts`, `src/utils/connectors.ts`)

`importFileToWrap(file, themeId, locale)` handles `.csv`, `.json`, and `.xml` files. Standard imports have a `20 MB` limit; AI chat JSON exports have a separate `25 MB` limit.

- **Spotify Extended History (`StreamingHistory*.json`)**: Detects `artistName`/`trackName`/`msPlayed` or `master_metadata_*` arrays and computes listening hours, top 5 artists, top track, and seasonal peak.
- **Goodreads & Letterboxd CSVs**: Auto-detects Goodreads (`Book Id` + `Author`) and Letterboxd (`Letterboxd URI` or `Name`/`Year`/`Rating`) exports.
- **Strava CSV & Apple Health `.xml`**: Extracts total distance, elevation gain, activity breakdown, and longest active day streak.
- **Discogs Collection CSV**: Uses the source-specific parser described above before generic CSV conversion.
- **Generic CSV / JSON**: Auto-detects `,` vs `;` delimiters, normalizes US/EU decimals, and caps generic CSV rows at `10,000`.

## 10. Prompt-to-Wrap BYOK (`src/utils/promptToWrap.ts`)

`generateWrapFromPrompt(prompt, currentThemeId, byok)` supports three modes in order:

1. **BYOK OpenAI-Compatible Modal**: When an API key is provided (or `Base URL` targets `localhost` / `127.0.0.1`), sends a `POST` request to `{baseUrl}/chat/completions` with `response_format: { type: 'json_object' }` and `AbortSignal.timeout(30_000)`.
   - `Base URL` must use `https://` or `http://localhost` / `http://127.0.0.1`.
   - `API Key` is held in React component state only and is never written to `localStorage` or `#wrap=` URL hashes.
2. **Environment Endpoint**: If `VITE_LLM_API_URL` is configured (and not the `.env.example` placeholder), sends `{ prompt, model, themeId }` to that URL.
3. **Local Heuristic Fallback**: When no key or endpoint is configured, extracts numbers, percentages, and phrases locally into a valid `WrapProject`.
