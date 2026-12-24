# Security Policy

## Supported Versions

| Version | Supported |
| :--- | :--- |
| Latest release | Yes |
| Older releases | No |

The hosted app always runs the latest `main` build.

## Client-Side Threat Model

OneWrap runs in the browser without a backend database. Untrusted input arrives through the `#wrap=` URL hash, pasted JSON, imported files, and responses from public APIs.

A `#wrap=` link is compressed, not encrypted. Anyone with the link can read its contents.

Built-in mitigations:

- `src/utils/shareUrl.ts` enforces a `32,768` character limit on compressed hashes and a `131,072` byte limit on decompressed JSON before parsing.
- `src/schema/wrap.schema.ts` enforces finite numbers, string length bounds, and a maximum of `20` slides per project.
- `src/engine/scenes/SummarySlide.tsx` sanitizes `slide.id` before using it in `link.download`.
- `index.html` sets `<meta name="referrer" content="no-referrer" />`.

## Reporting a Vulnerability

Report security issues privately through [GitHub Security Advisories](https://github.com/AtaCanYmc/one-wrap-to-rule-them-all/security/advisories/new) rather than a public issue. Include the affected URL or input and the steps to reproduce it. We aim to acknowledge reports within 48 hours.
