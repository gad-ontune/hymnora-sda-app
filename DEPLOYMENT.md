# Deploying Hymnora SDA

Two services, one repository:

| Piece | Host | Root directory | Public URL (once deployed) |
| --- | --- | --- | --- |
| Web app | Vercel | `frontend` | `https://<project>.vercel.app` |
| API | Render | `backend-v2` | `https://<service>.onrender.com` |

Deploy the API first: the web app needs its URL.

## 1. API on Render

The repository ships a [`render.yaml`](./render.yaml) blueprint. In Render choose **New → Blueprint**, point it at this repository, and apply it.

Environment variables to fill in after the blueprint creates the service:

| Key | Value |
| --- | --- |
| `CORS_ORIGINS` | The Vercel URL, e.g. `https://hymnora-sda-app.vercel.app` |
| `API_PUBLIC_URL` | The Render URL, e.g. `https://hymnora-sda-api.onrender.com` |
| `YOUTUBE_API_KEY` | Your YouTube Data API key (optional; reels and sermon video stay linked without it) |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Push credentials (`npm run vapid:new` generates a pair) |
| `SEED_DEMO_PASSWORD` | Password for the seeded demo accounts |

The start command runs the migrations, the seed and a content check before booting, so a fresh instance has the demo content plus the full hymnal and Bible (the importers only run when those tables are missing). Render's free plan has an ephemeral disk: data written at runtime is lost when the service redeploys. Attach a persistent disk (paid plan) and point `DATABASE_FILE` at it if the data must survive.

Health check: `GET /api/health`.

## 2. Web app on Vercel

From `frontend/`:

```bash
npx vercel link          # create/select the project
npx vercel env add NEXT_PUBLIC_API_URL production     # the Render URL
npx vercel env add BACKEND_URL production             # the same Render URL, used by the /api rewrite
npx vercel env add NEXT_PUBLIC_SITE_URL production    # https://<project>.vercel.app, for metadata and the sitemap
npx vercel --prod
```

Or import the repository in the Vercel dashboard, set **Root Directory** to `frontend`, and add the two variables above for Production, Preview and Development.

`NEXT_PUBLIC_API_URL` is what the browser calls directly. `BACKEND_URL` is what `next.config.ts` rewrites `/api/*` to, so server-rendered fetches work too. `NEXT_PUBLIC_SITE_URL` is the canonical origin used by metadata, `robots.txt` and the sitemap.

## 3. After the first deploy

1. Set `CORS_ORIGINS` on Render to the final Vercel origin and redeploy the API.
2. Open the web app, share a location on **Churches**, and confirm tiles and pins load.
3. Sign in with the seeded editor account and confirm **Events → Add an event** publishes.

## Local production check

```bash
cd frontend && npm run build && npm start
cd backend-v2 && npm run build && npm start
```
