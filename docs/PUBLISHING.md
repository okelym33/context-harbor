# Publishing and OSS application preparation

[繁體中文](PUBLISHING.zh-TW.md)

## Publish to GitHub

1. Sign into GitHub and create an empty public repository named `context-harbor`. Do not pre-generate a README, license or `.gitignore`.
2. In this project's folder, run the commands below. Replace the URL and configure your own Git identity if Git requests one.

```sh
git init -b main
git add .
git commit -m "Initial release of Context Harbor"
git remote add origin https://github.com/YOUR_USERNAME/context-harbor.git
git push -u origin main
```

If the folder already has Git metadata, skip `git init`. No account credentials or identity were configured by the project generator. Do not paste tokens into source files or command URLs.

3. Set a description: “Offline, task-focused context packs for coding agents, with explicit budgets and audit manifests.” Suggested topics: `developer-tools`, `llm`, `codex`, `cli`, `context`.
4. Replace README clone placeholders with the actual repository URL. Enable private vulnerability reporting in repository settings. Confirm all CI matrix jobs pass on GitHub.
5. Try the tool on a real public repository, check its pack manually, and publish a reproducible example without secrets. Gather genuine bug reports and iterate.
6. When ready, tag a release and publish release notes. npm package-name availability has **not** been checked; nothing has been published to npm.

## Codex for Open Source

Checked on 2026-10-22 against the [official program page](https://developers.openai.com/community/codex-for-oss). It invites core maintainers and widely used public projects; projects important to the ecosystem may also explain their role. Benefits and selection depend on OpenAI review. A newly created repository does not guarantee acceptance. Read the current page and linked terms again before applying.

Use truthful evidence. Never invent users, stars, downloads, contributor counts, security audits or historical maintenance. This project currently provides an initial implementation and tests; community adoption is not established.

Application worksheet — complete after actual use:

- Public repository URL: **[fill in]**
- Your maintainer role and write access: **[fill in]**
- Real users or downstream projects, with verifiable links: **[fill in]**
- Maintainer problem solved: preparing reviewable, task-focused repository context offline.
- Existing implementation: Git discovery, whole-file budgets, common-secret masking, JSON audit manifest, English/Traditional Chinese interface and docs.
- Proposed use of Codex: investigate reported bugs, expand cross-platform regression cases, review contributions and maintain bilingual documentation.
- Evidence of actual Codex use and outcomes: **[fill in with real issues/PRs]**
- Next maintenance milestone and requested support: **[fill in]**

Suggested description, which does not claim adoption: “I am developing Context Harbor, an early-stage MIT-licensed offline CLI that prepares budgeted repository context for coding agents with inspectable inclusion and omission metadata. I plan to use Codex for regression testing, issue investigation and ongoing maintenance.”

The worksheet is a draft, not an application submission or promise of eligibility. Describe actual project status when applying.
