# AIS search collector

This Cloudflare Worker accepts search and result-click events from `search.js`, validates and redacts common identifiers, then stores events in a private Cloudflare D1 database. Both production and staging are accepted, and each row records `site_origin`. Search results still load from the GitHub `search-index` branch. The collector no longer writes to Google Sheets, so no external service account needs access to the private sheet.

## Create the database

The remote D1 database `kore-docs-search-analytics` is already created and its ID is configured in `wrangler.jsonc`. From this folder, authenticate Wrangler and apply the schema (the SQL is safe to run against the existing table):

```powershell
npx wrangler login
npx wrangler d1 execute kore-docs-search-analytics --remote --file .\migrations\0001_create_search_events.sql
```

The schema stores the same eight fields as the spreadsheet's `Raw Events` tab. Queries are sanitized before storage. Do not enable public database access.

## Worker deployment

```powershell
npx wrangler deploy
```

The Worker is deployed as `worker-ais` at `https://worker-ais.pratik-gokhe.workers.dev/`. It accepts requests only from `https://docs.kore.ai` and `https://koreai-ai-for-service-dev.mintlify.app`, and applies an approximate rate limit of 300 events per minute per origin per Cloudflare location. The public collector has no read or export route.

## Export CSV for Google Sheets

Run the query using your authenticated Wrangler session. The export files are ignored by Git because they contain visitor queries:

```powershell
npx wrangler d1 execute kore-docs-search-analytics --remote --command "SELECT timestamp_utc, event, search_id, product, query, result_count, result_paths_or_clicked_path, site_origin FROM search_events ORDER BY id" --json > .\search-events-export.json
node .\export-events.mjs .\search-events-export.json .\search-events.csv
```

In the private sheet, select `Raw Events!A5`, then use **File → Import → Upload** and choose `search-events.csv`. Import at the selected cell so the existing dashboard formulas keep reading columns A–H. The CSV includes the header and `Site origin`. Export/import is manual; the sheet remains private and does not need external sharing.

## Enable docs tracking

`search.js` now points to `worker-ais`. Deploy the docs change to `ai-for-service-dev` to begin collecting events. Tracking is best-effort and does not block existing GitHub index search or result rendering.
