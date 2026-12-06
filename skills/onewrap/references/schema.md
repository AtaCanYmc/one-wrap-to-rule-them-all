# OneWrap `WrapProject` Schema Reference

Matches `src/schema/wrap.schema.ts` (Zod v4).

## Top-Level `WrapProject`

- `id`: `string` (1–64 chars)
- `title`: `string` (1–120 chars)
- `theme`: one of:
  `spotify-2027-acid`, `editorial-noir`, `vapor-sunset`, `cyber-brutalism`, `swiss-crimson`, `matcha-studio`, `terracotta-warm`, `cobalt-gold`
- `soundPreset` *(optional)*: `auto` | `off` | `acid-pulse` | `noir-lofi` | `vapor-synth` | `cyber-arp` | `matcha-ambient` | `golden-bossa` | `midnight-techno` | `chiptune-arcade` | `cinematic-swell`
- `slides`: array of 1–20 slide objects

## Slide Archetypes

Every slide requires `id` (`string`) and `type`, and accepts optional `durationMs` (`1500`–`30000`, default `5500`) and `kicker` (`string`).

1. **`hero`**: `badge`, `title`, `subtitle`
2. **`big-stat`**: `value` (number), `unit`, `label`, optional `comparison`
3. **`comparison`**: `title`, `beforeLabel`, `beforeValue`, `afterLabel`, `afterValue`, `deltaLabel`, `beforePercent` (0–100), `afterPercent` (0–100), optional `footnote`
4. **`top-list`**: `title`, `items` (1–5 of `{ rank, title, metric, subtext? }`)
5. **`persona`**: `archetype`, optional `code` (2–6 uppercase alphanumeric), `title`, `description`, `traits` (1–6 strings), optional `traitScores` (1–4 of `{ label, score }`)
6. **`summary`**: `title`, `handle`, `stats` (2–6 of `{ label, value }`), optional `footerNote`
7. **`heatmap`**: `title`, optional `subtitle`, `variant` (`calendar` | `weekly-hours` | `monthly`), `columns` (4–53), `rows` (1–31), `levels` (array of 0–4 ints), optional `peakCell` (`{ index, label }`), `legendLow`, `legendHigh`, optional `footnote`
8. **`sparkline`**: `title`, `headlineValue`, optional `unit`, `points` (3–90 numbers), `startLabel`, `endLabel`, optional `peakLabel`, optional `deltaBadge`
9. **`quiz`**: `question`, `options` (2–4 strings), `correctIndex` (0–3), optional `revealText`
