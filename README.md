# Trajectory

A personal command centre for the grind → freedom run: a visual milestone arc, a content pipeline, a milestone tracker, and an idea backlog. Single-user, self-hosted, no backend — state lives in the browser via `localStorage`.

## Stack
- Vite + React 18 + TypeScript
- `lucide-react` for icons
- IBM Plex Mono (loaded from Google Fonts)
- No runtime dependencies beyond React — purely static once built

## Run locally
```bash
npm install
npm run dev      # http://localhost:5173
```

## Build
```bash
npm run build    # type-checks, then emits static files to ./dist
npm run preview  # serve the production build on :4173
```

## Deploy on the mini PC

### Option A — Docker (drops straight into Dokploy / Swarm)
```bash
docker build -t trajectory .
docker run -d --name trajectory -p 8080:80 trajectory
```
Then point a Cloudflare Tunnel / your reverse proxy at port 8080. The image is nginx serving the static `dist` with SPA fallback.

In Dokploy: add an **Application**, source = this repo (or the Dockerfile), no env vars needed, expose port 80. Add a domain (e.g. `trajectory.bkos.dev`) and let the tunnel handle ingress.

### Option B — any static host
`npm run build` and serve `./dist` with any static file server. There is no server-side component.

## Data & persistence
- Everything is stored under the `localStorage` key `trajectory-state-v1`, scoped to the browser/device you use it from.
- On first load it seeds with the starting roadmap (milestones, pipeline cards, backlog). **Reset** in the top-right wipes back to that seed.
- Because it's `localStorage`, data does **not** sync across devices. If you want that later, swap `src/storage.ts` for a small API hitting a Postgres table — the rest of the app talks only to that module, so it's a clean cut (mirrors the `fs_nodes` pattern in BK-OS).

## Layout
```
src/
  App.tsx                 state + tab routing + derived cockpit
  storage.ts              localStorage load/save/clear
  seed.ts                 starting roadmap (dates stamped relative to first run)
  types.ts                shared types + constants
  lib/trajectory.ts       date↔position math, ascent curve, month ticks
  components/
    Nav.tsx               sliding-pill tabs
    Cockpit.tsx           derived stat strip
    TrajectoryView.tsx    mini arc (click to expand)
    TrajectoryMap.tsx     fullscreen draggable timeline w/ date axis
    PipelineView.tsx      content kanban
    MilestonesView.tsx    progress sliders
    BacklogView.tsx       idea capture
    icons.ts              shared icon map
```

## The trajectory map
Click the arc (Trajectory tab → "Expand to edit") for the fullscreen timeline:
- **Drag any node left/right** to reschedule it — its date updates live against the axis.
- Date axis runs across the bottom; the dashed line marks **today**.
- Select a node to edit title, note, date, progress, icon, accent, or remove it.
- **Add milestone** drops a new node mid-span; **horizon** (top-left) sets the far end of the arc.

The curve shape is intentional: flat through the long grind, steep at the leap.
