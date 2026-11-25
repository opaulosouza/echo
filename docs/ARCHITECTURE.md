# Architecture

Echo is a **modular monolith**: one Next.js app holds the landing page, the wizard and a small API, but the code inside is split into layers with strict import rules. This document explains the layers, how a transfer runs, and the tradeoffs behind each decision.

## Layers

```mermaid
flowchart TB
  subgraph Browser
    UI["features/: landing and wizard (React)"]
    Client["features/transfer/api-client.ts"]
    Runner["core/transfer/TransferRunner"]
  end
  subgraph Server["Next.js server"]
    Routes["app/api/*: thin route handlers"]
    Http["server/http: errors, Zod, Origin check"]
    Factory["server/gateway-factory.ts"]
    Spotify["server/spotify: OAuth, HTTP client, mappers, gateway"]
    Demo["server/demo: DemoMusicGateway"]
    Session["server/session: encrypted cookie"]
  end
  Core["core/: domain, ports, transfer logic"]
  Contracts["shared/contracts.ts: Zod schemas"]

  UI --> Runner
  Runner -->|TransferExecutor port| Client
  Client -->|fetch| Routes
  Routes --> Http
  Routes --> Factory
  Factory --> Session
  Factory -->|MusicGateway port| Spotify
  Factory -->|MusicGateway port| Demo
  Spotify --> SpotifyAPI[("Spotify Web API")]
  Client -.-> Contracts
  Routes -.-> Contracts
  Runner -.-> Core
  Spotify -.-> Core
  Demo -.-> Core
```

| Layer                | Folder                           | Knows about            | Rules                                                                                                   |
| -------------------- | -------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------- |
| Domain and use cases | `src/core`                       | nothing outside itself | No Next.js, React, `fetch` or Spotify DTOs. Enforced by `no-restricted-imports` in `eslint.config.mjs`. |
| Contracts            | `src/shared`                     | `core` types, Zod      | Request and response schemas shared by client and server.                                               |
| Adapters             | `src/server`                     | `core`, `shared`       | Every file imports `server-only`, so it can never end up in the browser bundle.                         |
| UI                   | `src/features`, `src/components` | `core`, `shared`       | Cannot import `src/server`. Also enforced by ESLint.                                                    |
| Routing              | `src/app`                        | everything             | Pages and route handlers only wire things together.                                                     |

## Ports and adapters

There are two ports, both in `core`:

1. **`MusicGateway`** (`core/ports/music-gateway.ts`) is one connected account: read the profile and library, create playlists, add tracks, upload covers, save to the library. It has two adapters:
   1. `SpotifyMusicGateway`, which talks to the real Web API.
   2. `DemoMusicGateway`, an in memory account with deterministic sample data and simulated writes.

   `gateway-factory.ts` reads the session and returns the right adapter for the source or the destination. Route handlers never know which one they got.

2. **`TransferExecutor`** (`core/transfer/transfer-executor.ts`) is everything the transfer runner needs from the outside world. In the browser it is implemented by `EchoApiClient`, which calls one small API route per step. In tests it is a fake.

Because the runner only depends on a port, the whole transfer logic (ordering, batching, skipping, rate limit waits, cancellation, reporting) is tested without a server, a browser or Spotify.

## How a transfer runs

```mermaid
sequenceDiagram
  participant W as Wizard (browser)
  participant R as TransferRunner
  participant C as EchoApiClient
  participant A as API routes
  participant G as MusicGateway
  participant S as Spotify

  W->>R: run(plan)
  R->>C: listDestinationPlaylists()
  C->>A: GET /api/destination/playlists
  A->>G: listPlaylists()
  G->>S: GET /me/playlists (paginated)
  loop each playlist you own
    R->>C: getSourcePlaylistTracks(id, offset)
    C->>A: GET /api/source/playlists/[id]/tracks
    R->>C: createDestinationPlaylist(draft)
    C->>A: POST /api/destination/playlists
    A->>G: createPlaylist()
    G->>S: POST /me/playlists
    loop batches of 100 tracks
      R->>C: addTracksToDestinationPlaylist()
      C->>A: POST /api/destination/playlists/[id]/tracks
      A->>G: addTracksToPlaylist()
      G->>S: POST /playlists/{id}/items
    end
  end
  loop batches of 40, oldest first
    R->>C: saveToDestinationLibrary(uris)
    C->>A: PUT /api/destination/library
    A->>G: saveToLibrary()
    G->>S: PUT /me/library?uris=...
  end
  R-->>W: progress events, then the final report
```

Every request is short, so the whole flow fits serverless limits. The only longer call is `GET /api/source/library`, which reads every page of the source library and sets `maxDuration = 60`.

## Error handling

Errors are typed in `core/domain/errors.ts`:

| Code                  | HTTP | When                                                                                          |
| --------------------- | ---- | --------------------------------------------------------------------------------------------- |
| `NOT_CONFIGURED`      | 503  | Spotify credentials are missing on the server.                                                |
| `NOT_CONNECTED`       | 401  | The route needs an account that is not connected.                                             |
| `SESSION_EXPIRED`     | 401  | A token refresh failed.                                                                       |
| `ACCOUNT_NOT_ALLOWED` | 403  | Spotify refused the account, usually the 5 user limit of development mode.                    |
| `RATE_LIMITED`        | 429  | Spotify asked to wait longer than the server is willing to wait. Carries `retryAfterSeconds`. |
| `VALIDATION`          | 400  | Bad input, or a request blocked by the `Origin` check.                                        |
| `UPSTREAM`            | 502  | Spotify failed, or answered with something unexpected.                                        |
| `ABORTED`             | 409  | The transfer was cancelled.                                                                   |

The server serializes them as `{ error: { code, message, retryAfterSeconds? } }`. The API client validates that body with the same Zod schema and rebuilds an `AppError`, so the runner handles server errors exactly like local ones.

Retries happen at two levels:

1. **Server**, in `SpotifyHttpClient`: a `429` with `Retry-After` up to 10 seconds is retried internally; `5xx` and network errors get a short exponential backoff; a `401` triggers one token refresh.
2. **Browser**, in `TransferRunner`: a `RATE_LIMITED` error up to 120 seconds makes the runner wait (with an injectable `sleep`) and try again. Anything longer stops the transfer with a clear message.

When a playlist fails for a non fatal reason, the runner records it and moves on. Session, permission and long rate limit errors stop the run.

## Anticorruption layer

Spotify's API changed in February 2026: `tracks` became `items`, `track` became `item`, and several endpoints moved. The mappers in `server/spotify/mappers.ts` parse every response with tolerant Zod schemas that accept both shapes, drop malformed items instead of crashing, and return plain domain types. Nothing outside `server/spotify` ever sees a Spotify DTO.

Version specific behavior is isolated in the adapter too. For example, `PUT /me/library` does not officially list artist URIs, so `SpotifyMusicGateway.saveToLibrary` tries it first and falls back to the legacy follow endpoint only for artists.

## Session

`iron-session` stores the connected accounts in one encrypted cookie: profile, access token, refresh token and expiry. Tokens are refreshed on the server, a minute before they expire or after a `401`, and the cookie is updated in the same response. The OAuth `state` lives in a separate cookie scoped to `/api/auth` that expires after 10 minutes and is deleted as soon as the callback reads it.

Each user brings their own Spotify app, because a Spotify app in development mode serves only 5 users. The user pastes the Client ID once; it is sealed in a third cookie, `echo_app`, that lasts a year. Login uses Authorization Code with PKCE: the code verifier travels in the OAuth state cookie and the token requests send only `client_id`, so no client secret exists anywhere. Each connected account remembers the Client ID it was authorized with, which is the one used to refresh its tokens. A database was considered and rejected: the Client ID is needed before login, when Echo does not yet know who the user is, so there is nothing to look it up by.

## Decisions and tradeoffs

| Decision                                                  | Why                                                                                                                      | Cost                                                                             |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| Modular monolith instead of separate frontend and backend | One deploy, one repo, shared types and schemas, no CORS. The layers keep the boundaries a split would give.              | Front and back scale together, which is fine for this workload.                  |
| Runner in the browser, small API routes                   | Works on serverless platforms with short time limits. Progress is real, not polled. Cancelling is just an `AbortSignal`. | The tab must stay open during a transfer.                                        |
| No database                                               | Nothing personal to leak, nothing to back up, simpler privacy story.                                                     | Transfers cannot resume after the tab is closed.                                 |
| Session in an encrypted cookie                            | Stateless, works on any host.                                                                                            | Cookie size limits how much can be stored, so only accounts and tokens go there. |
| Demo gateway as a real adapter                            | The whole app can be explored without Spotify credentials, and it proves the port abstraction works.                     | Sample data has to be kept realistic.                                            |
| Zod everywhere at the edges                               | Environment, request bodies and Spotify responses are validated where they enter the system.                             | A little runtime cost per request.                                               |

## Testing

1. `core`: plan ordering, copy versus follow, progress units, every runner path (success, partial failure, skips, short and long rate limits, cancellation).
2. `server/spotify`: HTTP client status handling, mappers for both API shapes, pagination, item by item fallback, artist fallback, cover download rules.
3. `server/demo`, `server/http`, `server/config`: demo data, error serialization, `Origin` checks, environment validation.
4. `features/transfer`: the API client against a mocked `fetch`, and the selection and report helpers.

Run `npm run test:coverage` for the full report.
