# onewrap-cli

Scans local Claude Code and Codex session logs and opens them as a 9:16 story in [OneWrap](https://github.com/AtaCanYmc/one-wrap-to-rule-them-all).

```bash
npx onewrap-cli
```

Requires Node.js 18 or newer. Logs are read on your machine. The story reaches the browser inside the `#wrap=` URL fragment, which is not sent to the web server.

## What it reads

- `~/.claude/projects/**/*.jsonl`
- `~/.codex/sessions/**/*.jsonl`

## Options

| Option | Description | Default |
| :--- | :--- | :--- |
| `--year <YYYY>` | Include sessions from this year | Current year |
| `--dir <path>` | Scan a different directory of `.jsonl` files | The two paths above |
| `--share-safe` | Leave project folder names out of the slides | Off |
| `--out <file>` | Write the story JSON to a file | None |
| `--url <origin>` | Open a different OneWrap instance | Hosted app |
| `--no-open` | Print the link without opening a browser | Off |
| `--help`, `-h` | Show help | |

Use `--share-safe` before posting a link. Anyone who has the link can read the story in it.

## Example

Save last year's story and print its link:

```bash
npx onewrap-cli --year 2025 --share-safe --out wrap.json --no-open
```

## License

MIT
