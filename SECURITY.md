# Security policy

[繁體中文](SECURITY.zh-TW.md)

The current 0.1.x line receives fixes. This project is early-stage and has not received an independent security audit.

The tool reduces accidental disclosure with filename exclusions and regex masking. It cannot detect all credentials, PII, proprietary material, prompt injection or encoded secrets. Review paths, task text, manifests and documents before sharing. Use a dedicated secret scanner where appropriate.

The supported environment is a trusted, stable local checkout. Concurrent malicious filesystem mutation is outside the threat model. Symlinks are skipped; normal reads do not execute project code. No network or telemetry is implemented.

To report a possible disclosure flaw, use the repository's GitHub **Security → Report a vulnerability** when private vulnerability reporting has been enabled by the owner. Otherwise open an issue containing only a request for a private contact channel, without vulnerability details or real secrets. Maintainers must enable private reporting before the first public release. No response-time guarantee is currently offered.
