# Importers and Data Sources

Step 1 (`Data`) in `QuickEditorDrawer.tsx` provides a compact 2-column grid of source buttons (`GitHub`, `WhatsApp`, `Metin (AI)`, `Spotify`, `Kitap / Film`, `Strava / Health`, and `CSV / JSON`) backed by `QuickSourceModal.tsx`.

## 1. GitHub Wrapped (`src/utils/githubWrap.ts`)

`fetchGithubWrap(rawUsername, themeId)` strips any leading `@`, validates the handle against `/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/`, and executes three parallel `GET` requests with `AbortSignal.timeout(10_000)`:

- `https://api.github.com/users/{username}`
- `https://api.github.com/users/{username}/repos?per_page=100&sort=updated`
- `https://api.github.com/users/{username}/events/public?per_page=100`

Limits and behavior:

- Unauthenticated GitHub REST API requests are limited to `60` requests per hour per IP (`403` surfaces a rate-limit message; `404` surfaces a user-not-found message).
- Optional **GitHub GraphQL PAT Mode**: When an in-memory Personal Access Token (`pat`) is provided, `fetchGithubWrap` queries `https://api.github.com/graphql` for 365-day contribution totals, a quantized 53×7 `heatmap` slide, longest streak, and public vs private repo counts. The PAT is cleared when the modal closes.
- Generates a 6-slide `WrapProject` (`hero`, `big-stat`, `comparison`, `top-list`, `persona`, `summary`) and populates `brandKit` with `@login` and `avatar_url`.

## 2. WhatsApp `.txt` Parser (`src/utils/importers.ts`)

`parseWhatsAppExport(text, filename, themeId)` processes exported `.txt` chat logs locally in the browser:

- Enforces `MAX_IMPORT_BYTES = 20 MB`.
- Matches both `[date, HH:MM(:SS) AM/PM] Sender: message` and `date, HH:MM - Sender: message` formats.
- Skips media/deleted placeholder lines (`omitted`, `medya dahil edilmedi`, `silindi`, `deleted`).
- Builds a 24-hour activity histogram (`sparkline` slide), calculates daytime (`06:00-18:00`) vs nighttime (`18:00-06:00`) percentages, and extracts the top 5 words (`>= 4` Unicode letters, excluding Turkish and English stopwords).

## 3. Specialized & Generic File Importers (`src/utils/importers.ts`, `src/utils/connectors.ts`)

`importFileToWrap(file, themeId)` handles `.csv`, `.json`, and `.xml` files up to `20 MB`:

- **Spotify Extended History (`StreamingHistory*.json`)**: Detects `artistName`/`trackName`/`msPlayed` or `master_metadata_*` arrays and computes listening hours, top 5 artists, top track, and seasonal peak.
- **Goodreads & Letterboxd CSVs**: Auto-detects Goodreads (`Book Id` + `Author`) and Letterboxd (`Letterboxd URI` or `Name`/`Year`/`Rating`) exports.
- **Strava CSV & Apple Health `.xml`**: Extracts total distance, elevation gain, activity breakdown, and longest active day streak.
- **Generic CSV / JSON**: Auto-detects `,` vs `;` delimiters, normalizes US/EU decimals, and caps generic CSV rows at `10,000`.

## 4. Prompt-to-Wrap BYOK (`src/utils/promptToWrap.ts`)

`generateWrapFromPrompt(prompt, currentThemeId, byok)` supports three modes in order:

1. **BYOK OpenAI-Compatible Modal**: When an API key is provided (or `Base URL` targets `localhost` / `127.0.0.1`), sends a `POST` request to `{baseUrl}/chat/completions` with `response_format: { type: 'json_object' }` and `AbortSignal.timeout(30_000)`.
   - `Base URL` must use `https://` or `http://localhost` / `http://127.0.0.1`.
   - `API Key` is held in React component state only and is never written to `localStorage` or `#wrap=` URL hashes.
2. **Environment Endpoint**: If `VITE_LLM_API_URL` is configured (and not the `.env.example` placeholder), sends `{ prompt, model, themeId }` to that URL.
3. **Local Heuristic Fallback**: When no key or endpoint is configured, extracts numbers, percentages, and phrases locally into a valid `WrapProject`.
