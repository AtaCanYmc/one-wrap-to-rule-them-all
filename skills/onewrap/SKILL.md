---
name: onewrap
description: Scan local Claude Code and Codex session logs offline or turn structured data into shareable 9:16 OneWrap stories via #wrap= URL hashes.
---

# OneWrap Agent Skill

## 1. Local Coding-Agent Logs (Offline CLI)

Turn `~/.claude/projects/**/*.jsonl` and `~/.codex/sessions/**/*.jsonl` into a 9:16 OneWrap story without uploading raw logs:

```bash
npx onewrap-cli --share-safe
```

Common flags:
- `--year 2026`: Filter sessions by year.
- `--share-safe`: Omit local project folder names from generated slides.
- `--dir <path>`: Scan a custom directory of `.jsonl` files.
- `--out <file.json>`: Save the generated `WrapProject` JSON to disk.
- `--url <base-url>`: Target a custom OneWrap instance (defaults to `https://atacanymc.github.io/one-wrap-to-rule-them-all/`).
- `--no-open`: Print the `#wrap=` URL to stdout without opening a browser.

## 2. Custom Data → 9:16 Story (`#wrap=` URL)

When the user provides raw metrics, exports, or a prompt to turn into a Wrapped story:

1. Read [references/schema.md](references/schema.md) for the exact `WrapProject` fields, 8 theme IDs, and 9 slide archetypes.
2. Construct a valid `WrapProject` JSON object (1–20 slides, finite numbers, concise copy).
3. Compress the JSON string with `lz-string` (`compressToEncodedURIComponent`) and return the direct link:
   `https://atacanymc.github.io/one-wrap-to-rule-them-all/#wrap=<compressed>`
