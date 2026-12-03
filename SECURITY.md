# Security Policy

## Supported Versions

| Version | Supported |
| :--- | :--- |
| 0.1.x | Yes |

## Client-Side Threat Model

OneWrap runs entirely in the browser without a backend database. The primary untrusted input surface is the `#wrap=` URL hash parameter and pasted JSON in `QuickEditorDrawer`.

Built-in mitigations:

- `src/utils/shareUrl.ts` enforces a `32,768` character limit on compressed hashes and a `131,072` byte limit on decompressed JSON before parsing.
- `src/schema/wrap.schema.ts` enforces finite numbers, string length bounds, and a maximum of `20` slides per project.
- `src/engine/scenes/SummarySlide.tsx` sanitizes `slide.id` before using it in `link.download`.
- `index.html` sets `<meta name="referrer" content="no-referrer" />`.

## Reporting a Vulnerability

Report security issues privately via GitHub Security Advisories rather than opening a public issue. We aim to acknowledge reports within 48 hours.
