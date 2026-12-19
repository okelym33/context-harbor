# Contributing

[繁體中文](CONTRIBUTING.zh-TW.md)

Use Node.js 22+ and Git. There are no dependencies to install.

1. Fork and clone the repository; create a branch for one focused change.
2. Run `npm test` and `npm run check`.
3. Add behavior tests for ranking, budgets, redaction or discovery changes. Use synthetic secrets only.
4. Update both English and Traditional Chinese documentation when behavior changes.
5. Open a pull request describing the problem, behavior change and validation.

Useful first contributions: additional synthetic redaction edge cases, localized error messages, documentation corrections, and tests for unusual filenames. Discuss architectural additions before implementing them. Do not add network calls, telemetry or automatic execution of repository content without a design discussion.

Be respectful and specific. Critique ideas, never people. Do not share private code or credentials in issues. For possible disclosure flaws, follow [SECURITY.md](SECURITY.md).
