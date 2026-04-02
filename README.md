# GEM Analytics Dashboard

Full-stack prototype for Green Energy Management Inc. that pulls live analytics from Google Analytics 4, Facebook, and Instagram, normalizes the results into one internal structure, stores them centrally in a JSON data store, and renders them in a React dashboard.

## What is live now

- Google Analytics 4
  - `screenPageViews`
  - `totalUsers`
  - `sessions`
  - top traffic sources
- Facebook
  - followers
  - page views via `page_media_view`
  - engagements via `page_post_engagements`
- Instagram
  - followers
  - following
  - reach
  - official interaction insights when available

## What is still placeholder

- LinkedIn
  - scaffolded service
  - dashboard status shows `Pending Verification`
  - ready for page verification and Community Management API approval later
- X / Twitter
  - scaffolded placeholder only
  - dashboard status shows `Pending API Eval`

## Architecture

```text
Google Analytics 4 / Meta Graph API
        -> backend service modules
        -> normalized daily records
        -> JSON data store
        -> backend dashboard API
        -> React dashboard
```

## Storage choice

Version 1 uses a JSON store at `backend/data/dashboard-store.json`.

Why:

- lowest setup cost
- easy local development
- easy deployment to simple Node hosting
- enough structure for a prototype with daily records and snapshot history

The store file is created automatically on first run.

## Project structure

```text
frontend/
  src/
backend/
  data/
  src/
    routes/
    services/
    store/
    utils/
.env.example
README.md
```

## Environment variables

Copy `.env.example` to `.env` and fill in the secrets locally.

Required for live version 1:

- `META_PAGE_ACCESS_TOKEN`
- `META_INSTAGRAM_BUSINESS_ACCOUNT_ID`
- `GA_CLIENT_ID`
- `GA_CLIENT_SECRET`
- `GA_REFRESH_TOKEN`
- `GA_PROPERTY_ID`

Useful app settings:

- `PORT`
- `FRONTEND_ORIGIN`
- `SYNC_WINDOW_DAYS`
- `SYNC_CRON`
- `SYNC_ON_START`
- `SYNC_API_KEY`
- `REPORTING_TIMEZONE`
- `META_TOKEN_EXPIRES_AT`

Important:

- keep `.env` out of source control
- do not expose any Meta or Google tokens in the frontend
- the Meta page token from the reference expires on May 31, 2026 and must be renewed manually

## Install

```bash
npm install
```

## Run in development

Starts Express on `http://localhost:4000` and Vite on `http://localhost:5173`.

```bash
npm run dev
```

The Vite frontend proxies `/api` requests to the backend.

## Run a manual sync

```bash
npm run sync
```

Optional custom window:

```bash
npm run sync -- --days=30
```

## Scheduled sync

The backend schedules automatic syncs with `node-cron`.

Default:

```text
0 */6 * * *
```

That means every 6 hours.

Startup behavior:

- if `SYNC_ON_START` is not `false`, the backend also attempts a sync when it boots
- if one platform fails, the others still sync and the dashboard still renders

## Run as a single served app

Build the frontend and then start the backend. The backend serves the built React app and the API from one Node process.

```bash
npm run build
npm run start
```

Then open:

```text
http://localhost:4000
```

## Dashboard API

- `GET /api/health`
- `GET /api/dashboard`
- `GET /api/dashboard/summary`
- `GET /api/dashboard/timeseries`
- `GET /api/dashboard/platforms`
- `GET /api/dashboard/followers`
- `GET /api/dashboard/status`
- `POST /api/sync`

`POST /api/sync` is open by default for internal prototype use. If you set `SYNC_API_KEY`, send it as `x-sync-token`.

## Notes on normalization

Normalized record fields include:

- `date`
- `platform`
- `websitePageViews`
- `websiteUsers`
- `websiteSessions`
- `platformVisits`
- `platformEngagements`
- `followers`
- `following`
- `totalTraffic`
- `totalEngagements`
- `sourceMeta`
- `lastSyncTime`

Daily metric records and follower snapshot records are both stored. The backend aggregates those into daily, weekly, or monthly dashboard views.

Weekly rollups use the reporting calendar as Sunday through Saturday in `America/New_York` by default. You can override that with `REPORTING_TIMEZONE` if needed.

## Known version 1 behavior

- Instagram engagement prefers the official `total_interactions` account insight queried per day; if the current Meta access cannot read it, the sync falls back to current media `like_count + comments_count`, grouped by media publish date
- follower history grows over time as sync snapshots are captured; it is not backfilled historically by the current APIs
- LinkedIn and X are intentionally visible in the UI as pending integrations instead of silently omitted

## Quick setup order

1. Create `.env` from `.env.example`
2. Add the Meta token and GA4 OAuth credentials
3. Run `npm install`
4. Run `npm run sync`
5. Run `npm run dev` or `npm run build && npm run start`
