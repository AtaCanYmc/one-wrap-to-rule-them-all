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
| `slides` | `SlideSchema[]` | `1..20` slides |

### ThemeIdSchema

Valid values: `spotify-2027-acid`, `editorial-noir`, `vapor-sunset`, `cyber-brutalism`, `swiss-crimson`, `matcha-studio`, `terracotta-warm`, `cobalt-gold`.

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

### `summary`

| Field | Type | Constraints |
| :--- | :--- | :--- |
| `title` | `string` | `1..160` chars |
| `handle` | `string` | `1..80` chars |
| `stats` | `array` | `2..6` items of `{ label: 1..40, value: 1..40 }` |
| `footerNote` | `string` | Optional, max `120` chars |
