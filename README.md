# Hymnora SDA

A digital home for Seventh-day Adventist worship, media, churches, news, Bible study, events and community life.

The repository is a small monorepo:

| Path | What it is |
| --- | --- |
| `frontend/` | Next.js 16 App Router application (React 19, Tailwind CSS 4) |
| `backend-v2/` | Express 5 + TypeScript API with SQLite storage |
| `assets/` | Source material used by the content importers |

## What is in the app

- Music, mixes, videos and reels with an in-app player
- The hymn library and reader, the Bible reader, and sermon transcripts
- A church directory with a real Leaflet/OpenStreetMap map, radius search and "all churches" mode
- News, events (calendar, saved gatherings and reminders) and live streams
- Accounts, reading notes, favourites, reminders and eight visual atmospheres

## Getting started

Requirements: Node.js 22.18 or newer.

```bash
npm install
cp backend-v2/.env.example backend-v2/.env   # fill in the secrets you need
npm run dev                                 # frontend on :3000, API on :4000
```

The API creates its SQLite database on first run. Seed it with the demo content:

```bash
cd backend-v2
npm run setup        # migrate + seed + load hymns + load Bible
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

## Checks

```bash
# frontend
cd frontend && npx tsc --noEmit && npx eslint src tests && npm test

# backend
cd backend-v2 && npm run typecheck && npm test
```

## Design

Colours live as CSS variables in `frontend/src/app/globals.css` and are exposed to Tailwind through `@theme inline`. A `data-theme` attribute on `<html>` repaints the whole app, including the sidebar, the player and the soft-UI shadows. The light atmospheres use pure `#FFFFFF` surfaces; Wool adds a woven texture with a cool, all-white palette, and Sanctuary is the professional navy-and-slate set.

## Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for the Vercel (frontend) and Render (API) setup.
