# Contributing

## Prerequisites

- Node.js 22.12 or newer
- npm

## Local Setup

```bash
npm ci
npm run dev
```

## Auto-Merge

`.github/workflows/auto-merge.yml` squash-merges a pull request into `main` when every check has passed and one of these is true:

- The repository owner opened it and it has the `automerge` label.
- Dependabot opened it and it contains only minor and patch updates.

Major updates, drafts, forks, and changes under `.github/` always need a manual merge. Release pull requests are also merged by hand, because merging one publishes a release.

## Architectural Rules

1. Keep `src/engine/` pure and free of Zustand or UI drawer imports. Scene components accept `slide`, `theme`, and an optional `locale` prop.
2. Validate all `WrapProject` and slide payloads through `src/schema/wrap.schema.ts`.
3. Keep URL sharing client-side via `lz-string` in `src/utils/shareUrl.ts`. Do not send user wrap data to external servers.

## Commit Format

This repository uses [Conventional Commits](https://www.conventionalcommits.org/):

| Prefix | Usage |
| :--- | :--- |
| `feat:` | New feature, theme, or slide archetype |
| `fix:` | Bug fix or security hardening |
| `docs:` | Documentation or translation updates |
| `refactor:` | Code restructuring without behavior change |
| `chore:` | Dependencies, build config, or CI maintenance |

## Pull Request Checklist

Run both checks before opening a pull request. CI runs the same two.

```bash
npm test
npm run build
```

If you changed layout or dialogs, run the browser tests against that build:

```bash
npx playwright install chromium
npm run test:e2e
```

If you changed `README.md`, update `docs/translations/README.tr.md` to match.
