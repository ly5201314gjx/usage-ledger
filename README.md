# Usage Ledger

> A quiet, precise token ledger for Paseo and OpenCode.

Usage Ledger turns model responses into a searchable personal analytics desk. It records every assistant response, keeps input/output/reasoning/cache usage separate, and gives you a small, elegant dashboard that works on desktop, mobile, and as an installable PWA.

![Usage Ledger dashboard](docs/dashboard-preview.svg)

## Why This Exists

Most token dashboards answer only “how much?”. Usage Ledger answers the useful questions:

- Which model used the most today?
- What did yesterday actually cost in tokens?
- Which hours created the biggest context load?
- How much was input, output, reasoning, or cache?
- Which individual response created the spike?

The data source is the local OpenCode-compatible API exposed by Paseo. The dashboard stores only normalized token metadata, never prompt or response content.

## Features

- Per-response records with model, session, completion time, input, output, reasoning, and cache tokens.
- China-timezone date and hour aggregation.
- Model filtering and arbitrary date ranges.
- Daily and hourly trend views.
- Paginated request ledger.
- Clickable trend bars that work on touch screens.
- Responsive light UI with installable PWA support.
- Cloudflare Worker + D1 persistence.
- Idempotent ingestion by assistant message ID.
- No API key or conversation content stored in the database.

## Architecture

```text
Paseo / OpenCode
        |
        | local polling of /session and /session/:id/message
        v
  paseo-token-watcher
        |
        | authenticated token metadata
        v
Cloudflare Worker ---- D1 (token_records)
        |
        v
  Usage Ledger PWA
```

## Deploy The Dashboard

Requirements: Node.js 20+, a Cloudflare account, and Wrangler.

```bash
npm install -g wrangler
wrangler login
wrangler d1 create usage-ledger
```

Copy the returned database ID into `wrangler.toml`, then initialize the schema:

```bash
wrangler d1 execute usage-ledger --remote --file schema.sql
```

Create the three secrets. Do not commit them:

```bash
wrangler secret put DASHBOARD_PASSWORD
wrangler secret put DASHBOARD_SECRET
wrangler secret put INGEST_SECRET
```

Deploy:

```bash
wrangler deploy
```

## Configure The Watcher

Copy `watcher/paseo-token-watcher.mjs` to a local directory outside this repository and set:

```powershell
$env:USAGE_LEDGER_URL = "https://your-worker.workers.dev/api/ingest"
$env:USAGE_LEDGER_INGEST_SECRET = "the-same-ingest-secret"
$env:PASEO_PORTS = "2540,10084"
node .\paseo-token-watcher.mjs
```

The watcher is intentionally local. It sends token metadata only, uses message IDs for idempotency, and tolerates a stopped or restarted Paseo instance.

## Local Development

```bash
cp .dev.vars.example .dev.vars
wrangler dev
```

For a local D1 database:

```bash
wrangler d1 execute usage-ledger --local --file schema.sql
```

## Security Notes

- Never commit `DASHBOARD_PASSWORD`, `DASHBOARD_SECRET`, `INGEST_SECRET`, Cloudflare API tokens, or GitHub tokens.
- The dashboard password protects the read interface; the ingestion secret protects writes.
- D1 stores token metadata only. It does not store prompts, responses, files, or provider credentials.
- Rotate any credential that has appeared in a chat, terminal transcript, screenshot, or public repository.

## Project Layout

```text
src/index.js                    Worker, API, dashboard, PWA assets
schema.sql                      D1 schema and indexes
watcher/paseo-token-watcher.mjs Paseo/OpenCode local collector
wrangler.toml                   Local deployment configuration
wrangler.example.toml           Safe configuration template
```

## License

MIT. See [LICENSE](LICENSE).
