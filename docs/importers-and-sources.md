# Importers and Data Sources

Step 1 (`Data`) in `QuickEditorDrawer.tsx` opens `QuickSourceModal.tsx` for four client-side input pipelines.

## 1. GitHub Wrapped (`src/utils/githubWrap.ts`)

`fetchGithubWrap(rawUsername, themeId)` strips any leading `@`, validates the handle against `/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/`, and executes three parallel `GET` requests with `AbortSignal.timeout(10_000)`:

- `https://api.github.com/users/{username}`
- `https://api.github.com/users/{username}/repos?per_page=100&sort=updated`
- `https://api.github.com/users/{username}/events/public?per_page=100`

Limits and behavior:

- Unauthenticated GitHub REST API requests are limited to `60` requests per hour per IP (`403` surfaces a rate-limit message; `404` surfaces a user-not-found message).
- Only public repositories and public events are read.
- Generates a 6-slide `WrapProject` (`hero`, `big-stat`, `comparison`, `top-list`, `persona`, `summary`) and populates `brandKit` with `@login` and `avatar_url`.

## 2. WhatsApp `.txt` Parser (`src/utils/importers.ts`)

`parseWhatsAppExport(text, filename, themeId)` processes exported `.txt` chat logs locally in the browser:

- Enforces `MAX_IMPORT_BYTES = 5 MB`.
- Matches both `[date, HH:MM(:SS) AM/PM] Sender: message` and `date, HH:MM - Sender: message` formats.
- Skips media/deleted placeholder lines (`omitted`, `medya dahil edilmedi`, `silindi`, `deleted`).
- Builds a 24-hour activity histogram, calculates daytime (`06:00-18:00`) vs nighttime (`18:00-06:00`) percentages, and extracts the top 5 words (`>= 4` Unicode letters, excluding Turkish and English stopwords).

## 3. CSV / JSON Importer (`src/utils/importers.ts`)

`parseTabularImport(text, filename, themeId)` handles `.csv` and `.json` files up to `5 MB`:

- **JSON**: Accepts either a full `WrapProject` object directly or a non-empty array of row objects (`[{...}]`).
- **CSV**: Auto-detects `,` vs `;` delimiters from the header line, supports quoted cells, and caps in-browser parsing at `10,000` rows.
- **Number Parsing**: Normalizes both US (`1,250.50`) and EU (`1.250,50`) decimals and strips currency symbols.
- Computes absolute totals, first-half vs second-half `comparison` metrics, and top 5 categories.

## 4. Prompt-to-Wrap BYOK (`src/utils/promptToWrap.ts`)

`generateWrapFromPrompt(prompt, currentThemeId, byok)` supports three modes in order:

1. **BYOK OpenAI-Compatible Modal**: When an API key is provided (or `Base URL` targets `localhost` / `127.0.0.1`), sends a `POST` request to `{baseUrl}/chat/completions` with `response_format: { type: 'json_object' }` and `AbortSignal.timeout(30_000)`.
   - `Base URL` must use `https://` or `http://localhost` / `http://127.0.0.1`.
   - `API Key` is held in React component state only and is never written to `localStorage` or `#wrap=` URL hashes.
2. **Environment Endpoint**: If `VITE_LLM_API_URL` is configured (and not the `.env.example` placeholder), sends `{ prompt, model, themeId }` to that URL.
3. **Local Heuristic Fallback**: When no key or endpoint is configured, extracts numbers, percentages, and phrases locally into a valid `WrapProject`.
