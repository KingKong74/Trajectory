# Trajectory

A personal command centre for the grind → freedom run: a zoomable milestone arc, a content pipeline, an editable milestone tracker, and a foldered idea backlog. Single-user, self-hosted, with state persisted to Postgres (and a local cache so the UI keeps working if the backend blips).

## Stack
- Vite + React 18 + TypeScript frontend
- `lucide-react` for icons, IBM Plex Mono from Google Fonts
- Small Node/Express API persisting the whole app state as one JSON document in Postgres
- Packaged as a 3-container Docker Compose stack (web · api · db)

## Run locally (frontend only)
```bash
npm install
npm run dev      # http://localhost:5173 — talks to /api, proxied to localhost:4000
```
Without the API running the app falls back to the browser cache, so it still works.

## Build
```bash
npm run build    # type-checks, then emits static files to ./dist
```

## Deploy on the mini PC (Docker Compose)
```bash
cp .env.example .env          # then set a strong POSTGRES_PASSWORD
docker compose up -d --build
```
- **web** — nginx serving the built frontend and reverse-proxying `/api` to the api container. Publishes `${WEB_PORT:-8080}` on the host (the only exposed port).
- **api** — Node/Express on an internal port, talks to Postgres.
- **db** — Postgres 16 with the persistent named volume `trajectory_db`. **Not** published to the host.

Point your Cloudflare tunnel / reverse proxy at `http://localhost:<WEB_PORT>`.

### Verify
```bash
docker compose ps
curl -fsS http://localhost:8080/api/health      # {"ok":true,"db":"up"}
curl -fsS -o /dev/null -w '%{http_code}\n' http://localhost:8080/   # 200
```

### Environment (.env)
| var | meaning |
|-----|---------|
| `POSTGRES_PASSWORD` | DB password (required; use `openssl rand -base64 24`) |
| `WEB_PORT` | host port for the web container (default 8080) |
| `WRITE_TOKEN` | optional bearer token required on writes; blank by default |

## Data & persistence
- The entire app state lives in one Postgres row (`app_state`, id = 1), written as JSONB.
- The frontend talks to the DB only through `src/storage.ts` — a single storage module. It keeps a `localStorage` cache (`trajectory-state-v1`) so the UI is instant and survives a backend hiccup; the server is the source of truth on next load.
- **Reset** (top-right) re-seeds to the starting roadmap and pushes that to the server.

## Layout
```
src/
  App.tsx                 state + tab routing + remote hydration + derived cockpit
  storage.ts              single storage module: localStorage cache + /api sync
  seed.ts                 starting roadmap (majors + near-term minors, folders)
  types.ts                shared types + constants
  lib/trajectory.ts       date<->position math, ascent curve, zoom-window + adaptive ticks
  components/
    TrajectoryView.tsx    mini arc (majors only; click to expand)
    TrajectoryMap.tsx     fullscreen zoomable/pannable timeline with level-of-detail
    MilestoneEditor.tsx   shared milestone editor (map aside + Milestones modal)
    MilestonesView.tsx    milestone list with add / edit / delete
    PipelineView.tsx      content kanban
    BacklogView.tsx       foldered idea backlog
    icons.ts              shared icon map
api/
  server.js               Express API (health + state CRUD, optional write token)
  Dockerfile
Dockerfile                web image (build frontend -> nginx)
nginx.conf                SPA fallback + /api reverse proxy
docker-compose.yml        web · api · db
.env.example              DB password / web port / write token template
```

## The trajectory map
Click the arc (Trajectory tab → "Expand to edit") for the fullscreen timeline:
- **Scroll or pinch to zoom**, **drag the background to pan** along the date axis.
- **Level of detail:** big-picture *major* milestones show at every zoom; granular near-term *minor* objectives reveal as you zoom in. The date axis adapts (quarters → months → weeks → days).
- **Drag any node** left/right to reschedule it against the visible window.
- **Zoom in / out / fit** controls sit bottom-right; **horizon** (top-left) sets the far end of the arc.
- Select a node to edit title, note, date, progress, scale (major/minor), icon, accent, or remove it — the same editor is available from the Milestones tab.
