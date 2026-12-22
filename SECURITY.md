# Security policy

Security fixes target the current version on `main`. Install updates from the project repository or its official Chrome Web Store listing once available.

## Reporting a vulnerability

Please use [GitHub’s private vulnerability reporting form](https://github.com/Sakshamg16/real-youtube/security/advisories/new) if it is available. If GitHub does not show that option, open an issue titled “Request for a private security contact” without technical details. Wait for the maintainer to provide a private channel.

In private, include the extension version, Chrome version, the impact and the smallest safe reproduction you can provide. Sanitize any examples. Never share cookies, access tokens, private video links or another person’s data.

## What we protect

The extension runs on signed-in YouTube pages. Treat the DOM, image URLs and settings as untrusted inputs. Verify the destination and video ID, avoid HTML injection, keep executable code in the package and avoid collecting viewing data. Check [the privacy statement](PRIVACY.md) when proposing a change.

Maintainers should protect GitHub and Chrome Web Store accounts with two-step verification and review every packaged file before release.
