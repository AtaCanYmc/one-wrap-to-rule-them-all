# Schema Reference

All `WrapProject` payloads are validated at runtime with Zod in `src/schema/wrap.schema.ts`. Invalid payloads from `#wrap=` URL hashes, pasted JSON, file imports, or LLM responses are rejected before entering `useWrapStore`.

## WrapProject

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `id` | `string` | `1..64` chars |
| `title` | `string` | `1..120` chars |
| `themeId` | `ThemeIdSchema` | One of the 8 preset theme IDs |
| `customTheme` | `CustomThemeSchema` | Optional custom background, accent, and font |
| `brandKit` | `BrandKitSchema` | Optional team name and logo |
| `soundPreset` | `SoundPresetSchema` | Optional soundtrack |
| `slides` | `SlideSchema[]` | `1..20` slides |

### ThemeIdSchema

Valid values: `spotify-2027-acid`, `editorial-noir`, `vapor-sunset`, `cyber-brutalism`, `swiss-crimson`, `matcha-studio`, `terracotta-warm`, `cobalt-gold`.

### SoundPresetSchema

Valid values: `auto`, `off`, `acid-pulse`, `noir-lofi`, `vapor-synth`, `cyber-arp`, `matcha-ambient`, `golden-bossa`, `midnight-techno`, `chiptune-arcade`, `cinematic-swell`.

### CustomThemeSchema

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `bgBase` | `string` | 6-digit hex color (`/^#[0-9a-fA-F]{6}$/`) |
| `accent` | `string` | 6-digit hex color (`/^#[0-9a-fA-F]{6}$/`) |
| `fontStyle` | `enum` | `'sans' \| 'serif' \| 'mono'` |

### BrandKitSchema

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `name` | `string` | `1..60` chars |
| `logoUrl` | `string` | Optional, max `12,000` chars, must be empty, `https://`, or `data:image/(png\|jpeg\|webp\|svg+xml);base64,` |

## Slide Archetypes

Every slide shares these base fields:

- `id`: `string` (`1..64` chars)
- `durationMs`: `number` (integer `1500..30000`, default `5500`)
- `kicker`: `string` (optional, max `80` chars)

### `hero`

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `badge` | `string` | `1..80` chars |
| `title` | `string` | `1..160` chars |
| `subtitle` | `string` | `1..400` chars |

### `big-stat`

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `value` | `number` | `.finite()` |
| `unit` | `string` | `1..40` chars |
| `label` | `string` | `1..160` chars |
| `comparison` | `string` | Optional, max `400` chars |

### `comparison`

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `title` | `string` | `1..160` chars |
| `beforeLabel` | `string` | `1..60` chars |
| `beforeValue` | `string` | `1..40` chars |
| `afterLabel` | `string` | `1..60` chars |
| `afterValue` | `string` | `1..40` chars |
| `deltaLabel` | `string` | `1..40` chars |
| `beforePercent` | `number` | `.finite()`, `0..100` |
| `afterPercent` | `number` | `.finite()`, `0..100` |
| `footnote` | `string` | Optional, max `240` chars |

### `top-list`

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `title` | `string` | `1..160` chars |
| `items` | `array` | `1..5` items of `{ rank: int >= 1, title: 1..80, metric: 1..40, subtext?: 0..120 }` |

### `persona`

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `archetype` | `string` | `1..80` chars |
| `title` | `string` | `1..160` chars |
| `description` | `string` | `1..400` chars |
| `traits` | `string[]` | `1..6` items (`1..40` chars each) |
| `code` | `string` | Optional, `2..6` characters from `A-Z` and `0-9` |
| `traitScores` | `array` | Optional, `1..4` items of `{ label: 1..32, score: 0..100 }` |

### `summary`

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `title` | `string` | `1..160` chars |
| `handle` | `string` | `1..80` chars |
| `stats` | `array` | `2..6` items of `{ label: 1..40, value: 1..40 }` |
| `footerNote` | `string` | Optional, max `120` chars |

### `heatmap`

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `title` | `string` | `1..120` chars |
| `subtitle` | `string` | Optional, max `180` chars |
| `variant` | `enum` | `'calendar' \| 'weekly-hours' \| 'monthly'` (default `'calendar'`) |
| `columns` | `number` | Integer `4..53` |
| `rows` | `number` | Integer `1..31` |
| `levels` | `number[]` | `4..371` quantized integers `0..4` |
| `peakCell` | `object` | Optional `{ index: 0..370, label: 1..80 }` |
| `legendLow` | `string` | Max `24` chars (default `'Az'`) |
| `legendHigh` | `string` | Max `24` chars (default `'Çok'`) |
| `footnote` | `string` | Optional, max `140` chars |

### `sparkline`

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `title` | `string` | `1..120` chars |
| `headlineValue` | `string` | `1..32` chars |
| `unit` | `string` | Optional, max `24` chars |
| `points` | `number[]` | `3..90` `.finite()` values |
| `startLabel` | `string` | Max `24` chars |
| `endLabel` | `string` | Max `24` chars |
| `peakLabel` | `string` | Optional, max `64` chars |
| `deltaBadge` | `string` | Optional, max `24` chars |
| `fillArea` | `boolean` | Default `true` |
| `smooth` | `boolean` | Default `true` |

### `quiz`

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `question` | `string` | `1..160` chars |
| `options` | `string[]` | `2..4` items (`1..60` chars each) |
| `correctIndex` | `number` | Integer `0..3`, zero-based index into `options` |
| `revealValue` | `string` | `1..60` chars |
| `revealNote` | `string` | Optional, max `200` chars |

## TemplatePackSchema (`.onewrap.json`)

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `format` | `literal` | `'onewrap-pack'` |
| `version` | `literal` | `1` |
| `name` | `string` | `1..80` chars |
| `themeId` | `ThemeIdSchema` | One of the 8 preset theme IDs |
| `customTheme` | `CustomThemeSchema` | Optional |
| `brandKit` | `BrandKitSchema` | Optional |
| `soundPreset` | `SoundPresetSchema` | Optional soundtrack |
| `slides` | `SlideSchema[]` | `1..20` slides |
