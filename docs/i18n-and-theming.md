# i18n and Theming

## Adding a UI and Sample Language

OneWrap ships 9 languages (`tr`, `en`, `de`, `fr`, `es`, `it`, `ru`, `zh`, `ja`) with zero runtime i18n dependencies.

1. Add the 2-letter code to `Locale` and `LOCALES` in `src/i18n/types.ts`.
2. Create `src/i18n/locales/<lang>.ts` exporting a default `Messages` object.
3. Import and register it in `TRANSLATIONS` in `src/i18n/translations.ts`.
4. Create `src/i18n/samples/<lang>.ts` exporting a default `SampleLocalePack` object (`src/data/sampleTypes.ts`).
5. Import and register it in `SAMPLE_PACKS` in `src/data/sampleWraps.ts`.
6. The landing page copy in `src/i18n/landingCopy.ts` exists in Turkish and English, and other languages fall back to English. Add a `LandingCopy` object there to translate it.
7. Run `make typecheck` to confirm every `Messages` and `SampleLocalePack` key is present.

## Adding a Theme Preset

![Theme preset, background rhythm, and brand kit controls](screenshots/studio-design.png)

1. Add the new ID to `ThemeIdSchema` in `src/schema/wrap.schema.ts`.
2. Add the matching `ThemeConfig` entry to `THEMES` in `src/schema/themes.ts` (`bgBase`, `meshColors`, `accent`, `accentText`, `textPrimary`, `textMuted`, `cardBg`, `cardBorder`, `fontDisplay`, `fontBody`, `badgeStyle`).
3. If the theme uses a serif or monospace display font, update the `activeFont` fallback in `src/components/editor/QuickEditorDrawer.tsx`.

## Custom Theme Resolution

`resolveTheme(themeId, customTheme)` in `src/schema/themes.ts` merges `CustomTheme` (`bgBase`, `accent`, `fontStyle`) onto the base preset and computes `accentText` (`#090910` or `#f8fafc`) from the perceived luminance of `customTheme.accent`.
