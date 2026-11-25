# Security policy

Echo handles access tokens for people's Spotify accounts, so security reports are taken seriously.

## Supported versions

Only the latest version on the `main` branch receives fixes.

## Reporting a vulnerability

Please do not open a public issue for security problems.

Use GitHub's private vulnerability reporting instead: open the **Security** tab of this repository and choose **Report a vulnerability**. Include:

1. What you found and where (file, route or flow).
2. Steps to reproduce it.
3. What an attacker could do with it.

You should get a first answer within a week. Once a fix is ready, the report is credited in the release notes unless you prefer to stay anonymous.

## How Echo protects your accounts

1. **No passwords.** People sign in on Spotify's own page through OAuth. Echo never sees a password.
2. **Tokens never reach the browser's JavaScript.** Access and refresh tokens live in an encrypted, `httpOnly` cookie (iron-session), `sameSite=lax`, `secure` in production.
3. **No database and no tracking.** Nothing about a person or their library is stored on the server. Signing out deletes the cookie, and the session expires on its own after 24 hours.
4. **CSRF protection.** Every route that changes data checks the `Origin` header. The OAuth flow uses a random `state` value kept in a short lived encrypted cookie.
5. **Least privilege.** The old account is asked only for read scopes. Write scopes are requested only from the new account.
6. **Input validation.** Route bodies, query strings and Spotify responses are validated with Zod. Cover images are only downloaded from Spotify's own image hosts.
7. **Security headers.** `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` and `Cross-Origin-Opener-Policy` are set for every page, and the `X-Powered-By` header is disabled.
