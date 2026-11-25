# Contributing to Echo

Thanks for taking the time to help. This guide explains how to run the project, how the code is organized and what a good pull request looks like.

## Running the project

1. Install Node 22 (`nvm use` reads `.nvmrc`).
2. Install dependencies: `npm install`.
3. Copy the environment file: `cp .env.example .env.local`, then set `SESSION_SECRET` (`openssl rand -base64 32`).
4. Start the dev server: `npm run dev`, then open <http://127.0.0.1:3000>.

The demo mode with sample accounts is enough for most UI and logic work. To test against real accounts, create your own Spotify app as described in the [README](README.md#set-up-spotify) and paste its Client ID on the transfer page.

## Checks

Run everything CI runs before opening a pull request:

```bash
npm run check   # format check, lint, typecheck and tests
npm run build
```

`npm run test:coverage` writes an HTML report to `coverage/`.

## Where code goes

Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) first. In short:

1. **`src/core`** holds the domain and the transfer logic. It must stay pure: no Next.js, React, `fetch` or Spotify DTOs. ESLint fails the build if `core` imports from outer layers.
2. **`src/server`** holds adapters: Spotify, demo data, session and HTTP helpers. Every file imports `server-only`.
3. **`src/shared/contracts.ts`** defines the API with Zod schemas used by both client and server.
4. **`src/features`** holds UI and the typed API client. It must not import from `src/server`.
5. **`src/app`** only wires routes and pages. Route handlers validate input, get a gateway and call one method.

## Style

1. TypeScript strict mode, including `noUncheckedIndexedAccess`.
2. Prettier formats the code; run `npm run format`.
3. Prefer clear names over comments.
4. Animate only `transform` and `opacity`, and always provide a `prefers-reduced-motion` fallback.
5. In UI text and docs, avoid dashes between words: write "open source", not the hyphenated form.

## Commits and pull requests

1. Use [Conventional Commits](https://www.conventionalcommits.org): `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`.
2. Keep commits small, with a one line message.
3. Add or update tests for any change in `core` or `server`.
4. Fill in the pull request template, including screenshots for visual changes.

## Reporting bugs and ideas

Use the issue templates. For security problems, follow [SECURITY.md](SECURITY.md) instead of opening an issue.
