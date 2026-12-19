# Design

[繁體中文](DESIGN.zh-TW.md)

The implementation uses Node built-ins only. `src/pack.js` exports `createPack(options)`; `src/cli.js` handles CLI parsing, language selection and output creation.

Pipeline: discover → filter → bounded UTF-8 read → redact → rank → select whole files → emit document and manifest.

1. Git discovery uses argument arrays with `execFileSync`, never a shell command string. Filenames are NUL-delimited. Without Git/repository metadata, a directory walker skips standard dependency/build directories.
2. Built-in exclusions omit `.env*`, common credential filenames, key containers, lockfiles, known generated outputs and dependency/build directories. User exclusions apply on top. Git-ignored files are absent from discovery and therefore absent from the manifest.
3. Each path component is checked for symlinks. Reads are bounded to `maxFileBytes + 1`; invalid UTF-8 and NUL bytes cause omission. Stable trusted filesystems are assumed.
4. Redaction precedes hashing and ranking. The metadata contains counts, never original matched secret values. Path names are not redacted.
5. A task word contributes 30 points for a path match and 5 for a match in the first 12,000 sanitized characters. README, AGENTS and selected project manifests receive 8 baseline points. Unique words require at least two letters/numbers/underscore/hyphen. Ties use ordinal path order, independent of system locale.
6. Greedy selection tries each ranked file and skips files that do not fit. Smaller files later in the list may still fit. There is no claim of globally optimal selection. Markdown fences adapt to embedded backticks.
7. Document framing counts toward the UTF-16 budget. JSON serialization and manifest metadata do not. Markdown headings retain the stable `File` label in both languages; document introductions and task labels are localized. Schema keys and reason codes are language independent.

`createPack` options: `root`, `task`, `maxChars`, `maxFileBytes`, `changed`, `exclude`, `lang`. Returned fields: `schemaVersion`, `lang`, `mode`, `task`, `budget`, `summary`, `manifest`, `document`.

Future work, not implemented: streaming discovery, dependency-aware selection, model tokenizers, full locale coverage for OS error messages, and benchmarking with real maintainer tasks. Before adding features, collect feedback on this narrower workflow.
