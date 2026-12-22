# FieldNode — Irrigation Monitoring Demo

Mobile-first React (Vite + TypeScript) web app for monitoring farm irrigation pumps in Morocco's Oriental region. Reads a static JSON feed over HTTP (no backend required) and falls back cleanly to an embedded 4-unit synthetic dataset (`exemple intégré`) when no feed is reachable.

> **Note:** All readings, signals, and SMS messages shown in this demo are synthetic (`Données démo — synthétiques`).

## Features

- **Carte (Map View)**: Full-height Leaflet map centered on the Oriental region (`[34.3, -2.6]`, zoom 9) with **OpenStreetMap** and **Satellite** tile layer toggle, status-coded markers (green online, amber warning <24h, red pulsing critical/high <24h, grey offline), rich farm popups, and a **Ma position** geolocation button with dashed polylines and nearest-first Haversine distances.
- **Unités (Farmer View)**: Per-unit selector buttons, today's volume readout, live flow (`L/min`), water temp (`°C`), pump `ON`/`OFF` state, today's critical/high alert banner, Recharts 48-hour flow line chart, 7-day daily litres bar chart, and **Dernier signal** card with SMS preview (`sms_fr` or `sms_dar` when Darija is selected).
- **Admin (Fleet Overview)**: Fleet summary (`X/Y en ligne`, total litres today), clickable units table that opens the corresponding unit view, and a latest-30 signals log with severity filter buttons (`Tous`, `critical`, `high`, `medium`, `low`). Expands to a two-column layout at `>= 900px`.
- **Sites (local demonstration workspace)**: Draw farm boundaries on the map, enter a site name/crop, estimate area, and assign one demo unit. Saved boundaries also appear on the main map. Review site metadata, synthetic readings/signals and cautious operator checks. The command simulator is collapsed under a separate bench-test disclosure rather than shown as normal farmer controls. Farm areas, demo device states, reviewed signals and command history persist in this browser's `localStorage` only.
- **Safety boundary**: The bench command simulator has no command API and sends no pump/valve/light/camera controls over the network. All farm polygons and assigned readings are demo-only; the assigned unit's synthetic feed is not a measurement from that drawn field. `Ma position` is the user's browser location and is not automatically a farm location.
- **i18n**: French (`fr`, default), Arabic (`ar`, automatic `RTL` layout), and Latin-script Darija (`dar`), persisted in `localStorage`. All timestamps render in `Africa/Casablanca`.
- **Visibility-Aware Polling**: Refetches `fleet.json` and `signals.json` every 30 seconds while the tab is visible, pauses when hidden, and keeps last known data on errors with an offline banner.

## Local Development

```bash
npm ci
npm run dev
```

Open `http://localhost:3000` in your browser.

## Configuring `VITE_FEED_BASE`

Create a `.env` file in the project root (see `.env.example`):

```env
# Point to your GitHub Pages static feed:
VITE_FEED_BASE="https://<you>.github.io/fieldnode-feed/data"

# Or point to the local Python preview feed:
# VITE_FEED_BASE="http://localhost:8000/data"
```

Local feed preview command:

```bash
python3 fieldnode-demo/feed/serve_feed.py
```

When `VITE_FEED_BASE` uses the default placeholder URL or is unreachable, `src/feedClient.ts` automatically displays the embedded 4-unit Oriental demo dataset (`FN-001` Zaio red dry-run, `FN-002` Berkane greenhouse frost, `FN-003` Ahfir healthy citrus/olives, `FN-004` Oujda offline) labelled `exemple intégré`.

## Data Contract

All network requests go exclusively through `src/feedClient.ts`:

- `getMeta()` → `GET {VITE_FEED_BASE}/meta.json`
- `getFleet()` → `GET {VITE_FEED_BASE}/fleet.json`
- `getUnit(id)` → `GET {VITE_FEED_BASE}/units/{id}.json`
- `getSignals()` → `GET {VITE_FEED_BASE}/signals.json`

To connect FieldNode to a real backend API later, only `src/feedClient.ts` needs to change.

## Building & Deploying `dist/`

```bash
npm run build
```

Deploy the generated `dist/` folder directly to any static host:

- **Cloudflare Workers static assets** (current demo host): set `VITE_FEED_BASE` at build time, run `npm run build`, then `npx wrangler deploy` using `wrangler.jsonc`. The deployed app is a static asset Worker; it has no device-control or ingest API.
- **Vercel**: Set build command `npm run build`, output directory `dist`, and configure `VITE_FEED_BASE` in Project Environment Variables.
- **Netlify**: Set build command `npm run build`, publish directory `dist`, and configure `VITE_FEED_BASE` in Site Environment Variables.
- **AI Studio Publish**: Configure `VITE_FEED_BASE` if pointing at an external feed, then publish the built static bundle.

The `fieldnode.aferd.tech` custom domain is not yet attached; the Cloudflare account used for the current deploy did not expose the `aferd.tech` DNS zone. The `workers.dev` URL remains the accessible demo.
