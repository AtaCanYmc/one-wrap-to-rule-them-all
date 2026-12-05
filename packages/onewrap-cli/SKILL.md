---
name: onewrap
description: Scan local Claude Code and Codex session logs offline using parallel workers and open a 9:16 OneWrap story in the browser.
---

# OneWrap Local Agent Skill

Run the standalone CLI to turn your `~/.claude/projects/**/*.jsonl` and `~/.codex/sessions/**/*.jsonl` history into a shareable 9:16 OneWrap story without uploading raw logs:

```bash
npx onewrap-cli
```

## Options

- `--year 2026`: Filter sessions by year.
- `--url https://atacanymc.github.io/one-wrap-to-rule-them-all/`: Override the target OneWrap instance URL.
- `--dir <path>`: Scan a custom directory of `.jsonl` files.
- `--out <file.json>`: Save the generated `WrapProject` JSON to disk.
- `--share-safe`: Omit project folder names from generated slides.
- `--no-open`: Print the `#wrap=` URL to stdout without opening the browser.
