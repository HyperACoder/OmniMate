# OmniMate

**Care, connected.** OmniMate is a local-first care organizer for health records, appointments, wellbeing check-ins, and private journaling. It is a responsive web app and installable PWA for desktop and mobile browsers.

## Features

- Organize records, appointments, journal entries, and companion conversations in the current browser profile.
- Review selectable PDF text with page references; image-only files are marked as needing OCR.
- Optionally connect an OpenAI-compatible provider such as local Ollama. AI is not enabled by default.
- No account, no sign-in and no server-side storage: the app opens straight to your own space.

Every record — appointments, journal entries, uploaded reports, conversations — lives in this browser's IndexedDB. Nothing is uploaded, synced or sent anywhere unless you explicitly ask a configured AI provider for a reply or a grammar fix. OmniMate does not claim HIPAA compliance or replace professional medical advice.

## Requirements

- Node.js 22+
- pnpm 10.18.0

No database and no platform keys are needed.

## Local development

1. Install dependencies with `pnpm install`.
2. Optionally copy `.env.example` to `.env` to change the port or host.
3. Start the app with `pnpm dev` and open `http://localhost:3000`.

The development and production scripts are cross-platform; use PowerShell environment syntax on Windows (for example, `$env:PORT=3001`) or standard shell environment syntax on macOS/Linux.

## How it works

The server (`server/_core/index.ts`) serves the built app and answers `GET /api/health`. It binds to `127.0.0.1` by default, so nothing on the network can reach your copy; set `HOST=0.0.0.0` to share it on purpose. Every other `/api` path returns a JSON 404 — the old sign-in and API routes no longer exist.

The client keeps app data in IndexedDB (`client/src/lib/localStore.ts`) and installs as a PWA whose service worker caches the app shell, so it keeps working offline. There is no account or sign-in flow; the app opens directly to local data on this device.

## Security posture

The browser receives no credentials at all: there is no platform config script, no session cookie and no API key in the bundle. `pnpm test` includes `server/localFirst.test.ts`, which fails if a sign-in path, a database client or a third-party script creeps back in.

- Every reply carries a strict Content-Security-Policy (`server/_core/securityHeaders.ts`): no inline scripts, no framing (`frame-ancestors 'none'`, `X-Frame-Options: DENY`), `object-src 'none'`, `nosniff`, a short referrer policy and a restrictive Permissions-Policy. HTML and API replies are `Cache-Control: no-store`.
- The browser may call the app origin and loopback AI providers (`http://localhost:*`, `http://127.0.0.1:*`); set `AI_PROVIDER_ORIGIN` for one more provider origin. Provider API keys belong in a server-side adapter, never in browser settings.
- The production static handler refuses dotfiles, `.map` files and key material (`.pem`, `.key`, `.crt`, `.p12`, `.pfx`); the Vite dev server denies the same paths and binds to loopback.
- No session cookie exists any more: nothing to steal, and nothing to expire.
- A browser debug collector that could save console, network and form-field data locally is not included.
- `.gitignore` and `.dockerignore` exclude env files, key material, database dumps and the platform metadata file.

If a key was ever pasted into a browser-exposed place before this change, rotate it where it was issued — removing it from the source does not un-leak it.

## Commands

- `pnpm dev` — run the Express and Vite development server.
- `pnpm build` / `pnpm start` — build and serve the production app.
- `pnpm check` — TypeScript check.
- `pnpm test` — run tests.

GitHub Actions runs type checking, tests, and a production build on pushes and pull requests.
