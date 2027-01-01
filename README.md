# Flit Web

SvelteKit client for the Flit Core FastAPI backend: notes, vaults, tags, billing, profile, and connected apps.

Stack: SvelteKit 2 + TypeScript 5 + vanilla CSS (`src/css/`). Production build uses `@sveltejs/adapter-static` (SPA fallback `200.html`).

## Setup

```sh
npm install
cp .env.example .env
```

Configure as needed (see `.env.example`):

| Variable                  | Purpose                                                                                    |
| ------------------------- | ------------------------------------------------------------------------------------------ |
| `VITE_API_BASE_URL`       | Dev API origin (default `http://localhost:8000`). Production uses same origin as the page. |
| `VITE_LOG_PROFILE`        | `debug` / `test` / `deploy` log verbosity                                                  |
| `VITE_TURNSTILE_SITE_KEY` | Cloudflare Turnstile site key (create-account mode / forgot-password)                      |
| `VITE_GOOGLE_CLIENT_ID`   | Google Sign-In web client ID                                                               |
| `VITE_SITE_ORIGIN`        | Canonical origin for SEO / sitemap                                                         |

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

## Deploy static build into Flit Core

Production output is the `build/` directory (`adapter-static`). Copy it into the backend repo so Core can serve the SPA from `webapp_build/` (Flit Core `WEBAPP_BUILD_DIR`; see [flit_core `config.py`](https://github.com/Flit-PKM/flit_core/blob/main/src/config.py)).

With `flit_core` as a sibling of this repo:

```sh
npm run ci:check   # optional, recommended before shipping assets
npm run build
rm -rf ../flit_core/webapp_build
cp -r build ../flit_core/webapp_build
```

Restart Flit Core if it is already running. If `webapp_build/` is missing, Core disables the SPA at `/` and logs a warning.

When `static/images/flit_app_logo.svg` changes, also copy it to `flit_core/src/flit_mcp/oauth/static/flit_logo.svg` (see Flit Core README).

Agent-oriented conventions live in [AGENTS.md](AGENTS.md) and child `AGENTS.md` files under `src/`.
