# Context Harbor

**Give your coding agent a focused view of a repository, with a budget you can audit.**

[繁體中文](README.zh-TW.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Design](docs/DESIGN.md)

Context Harbor is a small, offline CLI that selects complete text files for a coding task, masks common secret patterns, and explains every inclusion and omission in a JSON manifest. No API keys. No network calls. No runtime dependencies.

**Status: v0.1.0, early-stage.** This is a working first release, not an established community project. Secret masking is heuristic; always review artifacts before sharing them.

## Try it in one minute

Requires **Node.js 22+**. Git is optional, but required for Git ignore handling and changed-file mode.

```sh
git clone https://github.com/okelym33/context-harbor.git
cd context-harbor
npm test
npm run demo
node src/cli.js --help --lang en
```

No `npm install` is needed. Run the CLI directly from this checkout, or install it locally:

```sh
npm install --global .
context-harbor pack /path/to/repository --task "authentication" --max-chars 24000
```

Windows PowerShell example (use `npm.cmd` if PowerShell blocks `npm.ps1`):

```powershell
node .\src\cli.js pack "C:\path\to\repository" --task "authentication" --max-chars 24000 --lang en
```

## What it does

| Capability | Behavior |
| --- | --- |
| Task ranking | Path matches rank above content matches; README and project metadata receive a baseline boost. |
| Explicit budget | The Markdown document, including headings and fences, never exceeds `--max-chars`. Files are included whole or skipped. |
| Git-aware discovery | Includes tracked and untracked files, honoring Git ignore rules for untracked files. `--changed` narrows this to current changes. |
| Reviewable omissions | JSON records reasons such as `budget`, `binary`, `sensitive-filename`, and `too-large`. |
| Common-secret masking | Masks common provider tokens, private-key blocks, bearer tokens, and password/API-key assignments. |
| Local operation | Reads local files; never executes repository code, follows symlinks, calls an LLM, or uploads anything. |
| Two interface languages | `--lang en` and `--lang zh-TW` localize help, summaries, common errors and document introductions. Code content and JSON schema keys remain unchanged. |

## Recipes

```sh
# Save a complete pack plus audit manifest as JSON
node src/cli.js pack . --task "redaction" --format json --output context-pack.json

# Review file selection without exposing file contents
node src/cli.js pack . --dry-run

# Prepare a review of current work, including untracked files
node src/cli.js pack . --changed --task "fix authentication" --max-chars 16000

# Omit additional content
node src/cli.js pack . --exclude "test/**" --exclude "**/*.snap"

# Traditional Chinese interface and document introduction
node src/cli.js pack . --task "redaction" --lang zh-TW
```

Output defaults to stdout; diagnostics go to stderr, so JSON remains parseable. `--output` creates a new file and refuses to overwrite an existing path. Its parent directory must exist. Use `--format json` to retain the manifest; Markdown output contains the document only. `--dry-run` still reads and scans files, but emits metadata only. Paths and task text remain in metadata, so inspect those too.

Add `.contextharbor.json` at the repository root for shared exclusions:

```json
{
  "exclude": ["private/**", "**/*.snap", "docs/archive/**"]
}
```

Patterns are case-sensitive, root-relative, use `/` separators, and support `*`, `**`, and `?`. A directory pattern also matches its descendants. Negation and full `.gitignore` syntax are not supported here; real Git ignore rules are handled by Git. The config only supports `exclude`.

## Understand the audit

```json
{
  "path": "src/auth.js",
  "status": "included",
  "redactions": 1,
  "score": 35,
  "chars": 83,
  "sha256": "<hash of the redacted file text>"
}
```

`summary.redactions` counts matches across scanned candidate files, including candidates later omitted by the budget. SHA-256 describes sanitized content, not the original secret-bearing file. No absolute repository path, timestamps or random identifiers are included. Identical input and options produce identical output.

`--max-chars` counts JavaScript UTF-16 code units, **not model tokens**. The budget applies to `document`, not JSON serialization or metadata. There is no claim of model-specific token savings or improved answer quality.

## Scope and limits

- Requires the repository root when Git is detected. Git discovery errors fail the operation; without Git or outside a repository, it walks the directory and skips known dependency/build directories. Filesystem mode does **not** interpret `.gitignore`.
- Only UTF-8 text is accepted. Files larger than 256,000 bytes are skipped by default. No truncation, dependency-graph analysis, semantic embeddings, remote clones, or historical diffs.
- Filename filters and regexes can miss secrets or mask harmless examples. This is **not a security boundary or a full secret scanner**. Use a dedicated scanner and human review before publication.
- Repository files may contain prompt injection. The document labels them untrusted, but does not make them safe for autonomous execution. The tool never executes their instructions.
- Use a trusted, stable checkout. Concurrent hostile filesystem changes during reads are outside the threat model. Windows file permissions follow the parent ACL; POSIX output mode is requested as `0600`.
- Discovery is not streaming; very large monorepos can require substantial memory. Ranking uses the path and first 12,000 characters of each sanitized file. Non-English tasks work best when their terms appear verbatim in files or paths.

## Inspiration and differences

[Repomix](https://github.com/yamadashy/repomix) demonstrates demand for repository-to-LLM packaging. [GitHub's growth report](https://github.blog/news-insights/octoverse/what-the-fastest-growing-tools-reveal-about-how-software-is-being-built/) describes strong growth in AI developer tools. Context Harbor is an independent implementation with a narrower focus: task keyword ranking, whole-file budget selection, deterministic audit metadata, and zero runtime dependencies. It does not claim feature parity, superiority, or affiliation. No upstream implementation was copied.

## Development and publishing

```sh
npm test
npm run check
npm pack --dry-run
```

GitHub Actions runs tests on Windows and Ubuntu with Node 22 and 24. See [publishing and OSS preparation](docs/PUBLISHING.md) for repository setup, a truthful application worksheet, and a release checklist. This project is not affiliated with OpenAI. A new repository alone does not establish eligibility for the Codex for Open Source program.

Licensed under [MIT](LICENSE).
