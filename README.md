# Flit Web

SvelteKit client for the Flit Core FastAPI backend: notes, spaces, tags, billing, profile, and connected apps.

Stack: SvelteKit 2 + TypeScript 5 + vanilla CSS (`src/css/`). Production build uses `@sveltejs/adapter-static` (SPA fallback `200.html`).

## Setup

```sh
npm install
cp .env.example .env
```

Configure as needed (see `.env.example`):

| Variable                  | Purpose                                                                                          |
| ------------------------- | ------------------------------------------------------------------------------------------------ |
| `VITE_API_BASE_URL`       | API origin. Dev default `http://localhost:8000`. Production default `https://core.flit-pkm.com`. |
| `VITE_LOG_PROFILE`        | `debug` / `test` / `deploy` log verbosity                                                        |
| `VITE_TURNSTILE_SITE_KEY` | Cloudflare Turnstile site key (create-account mode / forgot-password)                            |
| `VITE_GOOGLE_CLIENT_ID`   | Google Sign-In web client ID                                                                     |
| `VITE_SITE_ORIGIN`        | Canonical origin for SEO / sitemap                                                               |

## Develop

```sh
npm run dev
```

Backend OpenAPI (source of truth for API shapes): `curl -s http://localhost:8000/openapi.json`

## Check / test / build

```sh
npm run check
npm run lint
npm run test:run          # unit tests
npm run ci:check          # check + lint + coverage
npm run build             # sitemap + Vite build
npm run preview
```

## Deploy

Production output is the `build/` directory (`adapter-static`). Woodpecker rsyncs that directory to `/var/www/flit_landing` and keeps `--exclude=blog/` until the server-managed blog is backed up and moved. The API stays on `https://core.flit-pkm.com`.

When `static/images/flit_app_logo.svg` changes, also copy it to `flit_core/src/flit_mcp/oauth/static/flit_logo.svg` (see Flit Core README).

Agent-oriented conventions live in [AGENTS.md](AGENTS.md) and child `AGENTS.md` files under `src/`.
