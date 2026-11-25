# Changelog

All notable changes to Echo are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## [1.0.0] - 2026-11-25

First public release, live at [echo-music.me](https://echo-music.me).

### Added

1. Transfer of playlists, liked songs, saved albums and followed artists between two Spotify accounts, in the original order.
2. Bring your own Spotify app: each person pastes only their Client ID, kept in an encrypted cookie, and signs in with Authorization Code and PKCE. No client secret and no database.
3. Guided setup screen with the Redirect URI to copy and the four dashboard steps.
4. Choose screen with a cover grid, filters, library chips, skip existing playlists and custom cover copy.
5. Transfer runner in the browser with rate limit handling, cancellation, per stage counts and a final report.
6. Demo mode with sample accounts.
7. Landing page with an animated full width waveform, draggable ticker, smooth scrolling and a reduced motion variant.

[1.0.0]: https://github.com/opaulosouza/echo/releases/tag/v1.0.0
