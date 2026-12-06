# Security Policy

## Reporting a Vulnerability

If you discover a security issue (for example, URL validation bypass, XSS/DOM injection vector, or CSP issue), please **do not** open a public issue with exploit details.

Instead, report it privately via GitHub Security Advisories on this repository or contact the maintainer directly.

## Security Model

- Only `https://` image URLs are accepted (`http:`, `javascript:`, `data:` are rejected).
- All DOM nodes are constructed via `document.createElement` without `innerHTML`.
- Images are loaded with `referrerPolicy="no-referrer"`.
- No user data is collected or sent to third-party servers.
