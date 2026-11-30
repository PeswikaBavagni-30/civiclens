# CivicLens

Report a local problem, see who is fixing it, and confirm it was really fixed.
React + Node/Express + MongoDB. An independent student project, not a government service.

![Dashboard](docs/screenshots/dashboard.png)
![Map](docs/screenshots/map.png)

## What it does
- **AI triage**: Claude suggests category and severity from the text and photo; the citizen decides. Keyword rules take over without an API key.
- **Duplicate detection**: MongoDB geospatial search (100 m) plus multilingual sentence embeddings, run locally.
- **Workflow**: submitted > verified > assigned > in progress > resolved > closed, with rejection, reopening and an audit log.
- **Three roles**: citizen, department officer, admin. Officers must upload a photo to resolve; the reporter confirms or reopens.
- **SLA deadlines** by category and severity, with automatic escalation.
- **Live updates** (Socket.IO) and optional email.
- **Map** with clustering and heatmap; **analytics** using aggregation pipelines.
- **English, Hindi, Telugu**; responsive.

## Try it (no database needed)
    cd server && npm ci && npm run demo      # in-memory database, sample data, port 5000
    cd client && npm ci && npm run dev       # http://localhost:5173

Password `Demo@12345`: `citizen@civiclens.demo`, `admin@civiclens.demo`, `roads@civiclens.demo` (officer).

## Run with your own database
Copy `server/.env.example` to `server/.env`, fill it in, then `npm run dev` in both folders.
`npm run create-admin` creates the first admin from `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
Upgrading v1 data: `npm run migrate` is a dry run; `npm run migrate -- --apply` changes data (back up first).

## Deploy to Vercel
`vercel.json` builds the client and serves the API as a function. Set `MONGO_URI` (Atlas), `JWT_SECRET`,
`CRON_SECRET`, `STORAGE=mongo`, `EMBEDDINGS=off`, `TRUST_PROXY=1` and `VITE_REALTIME=off`.
On Vercel: updates are polled every 30 s instead of pushed, deadlines are checked daily, uploads are limited
to 4 MB, and duplicates use location plus category because the embedding model is too large for a function.

API docs: `/api/docs`.

## Architecture
```mermaid
flowchart LR
  B[React client] -->|REST| A[Express API]
  A -->|Socket.IO| B
  A --> M[(MongoDB)]
  A --> C[Claude triage]
  A --> E[Local embedding model]
  A --> I[Cloudinary, MongoDB or disk]
  J[SLA job] --> M
```

## Quality
`npm test` and `npm run lint` in each folder; `npm run e2e` in `client`; `npm run eval` in `server`. CI runs the tests.

Measured on the small **synthetic** set in `server/data/eval.json` (not real reports; keyword and embedding results only):

| Check | Result |
|---|---|
| Keyword triage, category | 27/32 |
| Duplicate text, embeddings at 0.6 | precision 8/10, recall 8/10 |
| Duplicate text, word hashing fallback | precision 1/5, recall 1/10 |

The keyword list and the 0.6 threshold were not tuned on a separate set. Claude triage has not been measured yet.

## Design decisions
- Status changes are conditional updates, so two people cannot overwrite each other.
- Roles are read from the database on each request, so revoking access is immediate.
- Uploads are checked by file signature and size and get a server-chosen name.
- Public responses never include reporter identity.

## Known limits
JWT is kept in localStorage; email addresses are not verified; text search is an unindexed regex.
