# Changelog

## 0.1.0 (2026-12-03)

- Initial MVP: 9:16 `StoryPlayer`, 4 themes (`spotify-2027-acid`, `editorial-noir`, `vapor-sunset`, `cyber-brutalism`), 5 slide archetypes (`hero`, `big-stat`, `top-list`, `persona`, `summary`), `lz-string` URL hash sharing, `html-to-image` 2x PNG export, and PWA support.
- Security hardening: `#wrap=` hash and JSON size caps, Zod field length and `.finite()` bounds, sanitized PNG download filenames, and `no-referrer` policy.
- Player and PWA upgrades: clickable progress bar segments, slide counter HUD, `R` restart and `Escape` drawer shortcuts, `hashchange` live sync, opaque PNG summary cards, and `/icon.svg` PWA manifest icon.
