# Stats backend: optional upgrade

**The games already have live worldwide stats and visitor counts.** They use the free, no-account [Abacus](https://jasoncameron.dev/abacus/) counter API. Abacus stores only anonymous counters and allows 30 requests per 10 s per visitor IP; unused keys expire after 6 months.

Move to your own Cloudflare Worker if traffic grows, if you want control over the data, or if Abacus ever goes away. It's free for this kind of traffic (Workers + D1 free tier). The worker exposes the same API, so the games need no code changes: you only edit one config value.

## Counters in use
- `hub-visits`: total visits to the /webgames hub (one per browser per day).
- `hub-day-<N>`: the same visits, bucketed by day number (day 1 = 2026-12-03, the visitor's local date). The hub's 7-day chart reads the last 7 of these. Daily buckets are just more counters, so neither backend needs a schema change.
- `<game>-visits`: one per browser per day per game.
- `site-visits`: whole-site count for ryanbrosius.com (main site footer, `js/visits.js` in the `Ryan-Brosius.github.io` repo).
- `<game>-<day>-<bucket>` and similar: anonymous score buckets for worldwide stats.

If the backend is unreachable or `statsBackend` is empty, the hub shows "visits: —" and hides the chart, and the main site footer shows "visits: —".

## Steps (about 10 minutes)
1. Create a free Cloudflare account (dash.cloudflare.com) if you don't have one.
2. Install the CLI and log in:
   ```
   npm install -g wrangler
   wrangler login
   ```
3. Create the database and copy the `database_id` it prints into `wrangler.toml`:
   ```
   cd backend
   wrangler d1 create games-stats
   ```
4. Create the table:
   ```
   wrangler d1 execute games-stats --remote --file=schema.sql
   ```
5. Deploy:
   ```
   wrangler deploy
   ```
   It prints a URL like `https://ryanbrosius-games-stats.<you>.workers.dev`.
6. Test it: `curl -X POST https://<that-url>/hit/test-key` should return `{"value":1}`.
7. Switch every game at once: in `webgames/site-config.js` set
   ```js
   statsBackend: { type: 'worker', base: 'https://ryanbrosius-games-stats.<you>.workers.dev' }
   ```
   Then commit and push the `webgames` repo.

Counts start from zero on the new backend. To carry the old totals over, read them from Abacus (`https://abacus.jasoncameron.dev/get/ryanbrosius.com/<key>`) and insert them with `wrangler d1 execute games-stats --remote --command "INSERT INTO counters VALUES ('<key>', <n>)"`.

## Privacy
The worker stores only `key -> number`. It never stores IPs, cookies or user IDs. CORS allows only ryanbrosius.com and localhost:8080.

## Ads
AdSense needs a privacy policy page before approval: re-add a simple one when signing up.
