---
name: onewrap
description: Scan local Claude Code and Codex session logs offline and open a 9:16 OneWrap story in the browser.
---

# OneWrap Local Agent Skill

Run the local CLI bridge to turn your `~/.claude/projects/**/*.jsonl` and `~/.codex/sessions/**/*.jsonl` history into a shareable 9:16 OneWrap story without uploading raw logs:

```bash
npx onewrap
```

## Options

- `--year 2026`: Filter sessions by year.
- `--url https://atacanymc.github.io/one-wrap-to-rule-them-all/`: Override the target OneWrap instance URL (e.g., `http://localhost:5173/`).
- `--no-open`: Print the `#wrap=` URL to stdout without opening the browser.
