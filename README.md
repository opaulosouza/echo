<p align="center">
  <img src="docs/brand.png" alt="Echo" width="240">
</p>

<h1 align="center">Echo</h1>

<p align="center">
  Move your Spotify library to a new account. Free, open source, nothing stored.
</p>

<p align="center">
  <a href="https://echo-music.me"><strong>Open Echo at echo-music.me</strong></a>
</p>

<p align="center">
  <a href="https://github.com/opaulosouza/echo/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/opaulosouza/echo/actions/workflows/ci.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-A80D15.svg"></a>
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-0B0B0C.svg">
  <img alt="TypeScript strict" src="https://img.shields.io/badge/TypeScript-strict-3178C6.svg">
</p>

![Echo landing page](docs/screenshots/landing.png)

Echo copies your playlists, liked songs, saved albums and followed artists from one Spotify account to another. You sign in with Spotify's own login, pick what to bring, and watch it move. Your old account is never changed.

It is also a reference project: a Next.js 16 modular monolith with ports and adapters, strict TypeScript, Zod at every boundary, encrypted cookie sessions, tests and CI.

| Set up                                                            | Choose                                                    | Transfer                                                 |
| ----------------------------------------------------------------- | --------------------------------------------------------- | -------------------------------------------------------- |
| ![Pasting your own Spotify Client ID](docs/screenshots/setup.png) | ![Picking playlists in Echo](docs/screenshots/choose.png) | ![A transfer in progress](docs/screenshots/transfer.png) |

## Contents

1. [Features](#features)
2. [How login works](#how-login-works)
3. [Architecture](#architecture)
4. [Set up Spotify](#set-up-spotify)
5. [Run it locally](#run-it-locally)
6. [Deploy on Vercel](#deploy-on-vercel)
7. [Known limitations](#known-limitations)
8. [Roadmap](#roadmap)

## Features

1. **Playlists** you own or collaborate on are recreated with the same name, description, visibility, track order and custom cover.
2. **Playlists by other people** are followed on the new account, so they keep updating.
3. **Liked songs and saved albums** are saved from oldest to newest, so "date added" still makes sense.
4. **Followed artists** come along, so recommendations work from day one.
5. **Safe to run twice:** playlists that already exist on the new account (same name) are skipped.
6. **Live progress** with a final report: what was copied, followed, skipped, and anything Spotify refused.
7. **Cancel any time.** What was already copied stays.
8. **Demo mode** with sample accounts, for exploring the app without Spotify credentials.
9. **Accessible and motion aware:** keyboard friendly, visible focus, live status for screen readers, and a calmer version of every animation when the system asks for reduced motion.

## How login works

There are no Echo accounts, no Google sign in and no sign up. **Logging in is "Log in with Spotify"**, once for the old account and once for the new one.

1. Each person uses their own free Spotify developer app and pastes only its **Client ID** into Echo. It is kept in an encrypted cookie on that device.
2. Echo sends you to Spotify's official authorization page. Your password never reaches Echo.
3. Spotify sends back a one time code, which the server exchanges for access tokens with PKCE (Authorization Code with Proof Key). No client secret is ever needed or stored.
4. The tokens are stored **only** in an encrypted, `httpOnly` cookie in your browser. The JavaScript running on the page cannot read them.
5. There is no database. No library data, no personal data and no tokens are stored on the server or written to logs.
6. **Sign out** deletes the cookie. The session also expires on its own after 24 hours.

The second login uses `show_dialog=true`, so Spotify always shows the account picker. If it shows the old account again, tap **"Not you?"** and sign in with the new one. Echo refuses to use the same account on both sides.

## Architecture

Echo is a **modular monolith**: the landing page, the wizard and the API live in one Next.js app, split into layers with import rules that ESLint enforces.

```mermaid
flowchart LR
  subgraph Browser
    UI["Wizard UI"] --> Runner["TransferRunner (core)"]
    Runner -->|TransferExecutor port| Client["Typed API client"]
  end
  subgraph Server["Next.js server"]
    Routes["Thin API routes"] --> Factory["Gateway factory"]
    Factory -->|MusicGateway port| Spotify["Spotify adapter"]
    Factory -->|MusicGateway port| Demo["Demo adapter"]
    Factory --> Session["Encrypted cookie session"]
  end
  Client -->|fetch, one small request per step| Routes
  Spotify --> API[("Spotify Web API")]
```

```
src/
  core/          pure domain: types, typed errors, ports, transfer plan and runner
  server/        adapters: env, session, Spotify (OAuth, HTTP client, mappers, gateway), demo, HTTP helpers
  shared/        Zod contracts used by client and server
  features/      landing sections and the transfer wizard, with its typed API client and hooks
  components/ui/ Button, GlassNav, EchoLoader, Marquee and friends
  app/           pages and route handlers, kept thin
```

**Why a modular monolith?** One deploy, one set of types and schemas for the client and the server, and no CORS, while the layers keep the boundaries that a split frontend and backend would give. The transfer runs **in the browser** and calls one short API route per step, so it fits serverless time limits, shows real progress and can be cancelled with an `AbortSignal`.

A transfer, step by step:

```mermaid
sequenceDiagram
  participant B as Browser (TransferRunner)
  participant S as Echo API
  participant P as Spotify
  B->>S: list destination playlists
  S->>P: GET /me/playlists
  loop each playlist you own
    B->>S: read tracks (pages of 200)
    S->>P: GET /playlists/{id}/items
    B->>S: create playlist
    S->>P: POST /me/playlists
    B->>S: add tracks (batches of 100)
    S->>P: POST /playlists/{id}/items
  end
  loop liked songs, albums, artists, followed playlists
    B->>S: save (batches of 40, oldest first)
    S->>P: PUT /me/library?uris=...
  end
  S-->>B: typed errors, rate limit hints
  B-->>B: final report
```

The full write up, including error handling, retries and tradeoffs, is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Set up Spotify

Every person who uses Echo brings their own free Spotify developer app, because Spotify allows only 5 users per app in development mode. The transfer page walks through it, and it takes about three minutes. The rules since February 2026:

1. **The app owner needs Spotify Premium.** If the subscription lapses, the app stops working.
2. **Up to 5 people** can use each app, and each one must be added by hand in User Management.
3. **Redirect URIs cannot use `localhost`.** Use the loopback address `127.0.0.1` instead.

Step by step:

1. Open the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard) and choose **Create app**.
2. Give it a name and description. Under **Redirect URIs**, add:
   1. `http://127.0.0.1:3000/api/auth/callback` for local development.
   2. `https://your-domain.com/api/auth/callback` for your deployment.
3. Under **Which API/SDKs are you planning to use?**, select **Web API**, accept the terms and save.
4. Open **User Management** and add the name and Spotify email of the new account. The owner, your old account, is already in.
5. Open the app **Settings**, copy the **Client ID** and paste it on the Echo transfer page. Echo never asks for the client secret.

## Run it locally

Requirements: Node 22.13 or newer.

```bash
git clone https://github.com/opaulosouza/echo.git
cd echo
nvm use
npm install
cp .env.example .env.local
```

Edit `.env.local`:

| Variable         | Required | Description                                                                                        |
| ---------------- | -------- | -------------------------------------------------------------------------------------------------- |
| `APP_URL`        | No       | Public URL of the app. Defaults to `http://127.0.0.1:3000`, or to the production domain on Vercel. |
| `SESSION_SECRET` | Yes      | At least 32 characters. Generate one with `openssl rand -base64 32`.                               |

Then start the app and open <http://127.0.0.1:3000> (not `localhost`, or Spotify will reject the redirect):

```bash
npm run dev
```

The transfer page asks for your Client ID on the first visit. To explore without Spotify, pick **Explore with sample data**: two sample accounts where every write is simulated.

### Scripts

| Script                                    | What it does                                     |
| ----------------------------------------- | ------------------------------------------------ |
| `npm run dev`                             | Development server on `127.0.0.1:3000`           |
| `npm run build` / `npm start`             | Production build and server                      |
| `npm run lint`                            | ESLint, including the layer rules                |
| `npm run typecheck`                       | Route type generation and `tsc --noEmit`         |
| `npm test` / `npm run test:coverage`      | Vitest, with an optional coverage report         |
| `npm run format` / `npm run format:check` | Prettier with the Tailwind plugin                |
| `npm run check`                           | Format check, lint, typecheck and tests, like CI |

## Deploy on Vercel

1. Push the repository to GitHub and import it in [Vercel](https://vercel.com/new).
2. Add the environment variables: `SESSION_SECRET`, and `APP_URL` if you use a custom domain.
3. Deploy. Each user adds `https://your-domain/api/auth/callback` to the Redirect URIs of their own Spotify app.

Any host that runs Next.js 16 on Node 22 works the same way. The library route uses `maxDuration = 60`, so very large libraries need a plan that allows 60 second functions.

## Known limitations

1. **Each person needs their own Spotify app**, because of the 5 user limit in development mode, and the app owner needs Premium.
2. **Other people's playlists are followed, not copied.** Spotify only returns the tracks of playlists you own or collaborate on.
3. **Local files cannot be transferred.** They are skipped and counted in the report.
4. **Followed artists may fail.** Spotify's February 2026 changes removed the old follow endpoint and do not list artists as a library type. Echo tries both and reports what Spotify refuses.
5. **Covers larger than 256 KB are skipped.** Spotify limits cover uploads, and Echo does not recompress images. Automatic mosaic covers are never copied.
6. **Keep the tab open.** The transfer runs in your browser, so closing the tab stops it. What was already copied stays, and running again skips existing playlists.
7. **Date added is approximate within a batch.** Items saved in the same batch of 40 can share the same date.
8. **Podcasts and audiobooks** saved in your library are not transferred yet.

## Roadmap

1. Resume an interrupted transfer.
2. Saved shows, episodes and audiobooks.
3. Preview mode that lists changes before writing anything.
4. Export and import a library backup as JSON.
5. End to end tests with Playwright against the demo mode.
6. Duplicate detection by content, not only by playlist name.

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) and the [code of conduct](CODE_OF_CONDUCT.md). Report security problems privately as described in [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) © Paulo Souza. Echo is an independent open source project, not affiliated with Spotify.
