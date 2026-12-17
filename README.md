# Don't Haze My Baby — Third-party Live AQI Dashboard (Option B)

This version uses **only the third-party World Air Quality Index (WAQI) API** for the in-page live dashboard. It does not connect to or display Malaysia DOE/APIMS data.

## What the dashboard does

- Defaults to Penang.
- Lets visitors select a Malaysian state / federal territory.
- Requests the nearest available WAQI station to a representative city coordinate.
- Displays AQI, station name, timestamp and provider attribution returned by WAQI.
- Refreshes automatically every 15 minutes while the page is open and supports manual refresh.
- Shows an unavailable state instead of inventing a reading when no station/data is returned.

**Coverage warning:** the selected area's result comes from the nearest WAQI station to a representative coordinate. It may not be within that state's administrative boundary, and station availability varies. For a production release, verify the chosen station for each location.

## Project files

- `index.html` — campaign website
- `style.css` — responsive styling
- `script.js` — website interactions and dashboard
- `worker/index.js` — Cloudflare Worker proxy (keeps the API token off the public website)
- `wrangler.toml` — Worker configuration

## Step 1 — Request a WAQI API token

1. Visit https://aqicn.org/data-platform/token/
2. Register / sign in and request a token.
3. Read the API documentation: https://aqicn.org/api/
4. Read the terms: https://aqicn.org/api/tos/

**Important WAQI usage conditions:** a valid token is required and API quotas apply. Attribution to the World Air Quality Index Project and the originating EPA/provider is mandatory. WAQI's terms state that public usage by a non-profit organisation requires prior notification by email. Contact WAQI and obtain any required confirmation before publishing the public campaign website.

Never put the token in `index.html`, `script.js`, or a public GitHub repository.

## Step 2 — Deploy the Cloudflare Worker

You need a Cloudflare account and Node.js/npm installed.

Install Wrangler:
```bash
npm install -g wrangler
```

Sign in:
```bash
npx wrangler login
```

From the root of this project, add your API token as a secret:
```bash
npx wrangler secret put WAQI_TOKEN
```
Paste the token when prompted.

Deploy:
```bash
npx wrangler deploy
```

Wrangler prints a Worker URL similar to:
`https://dont-haze-my-baby-waqi.YOUR-SUBDOMAIN.workers.dev`

Test it:
`https://YOUR-WORKER-URL/api/air?area=Penang`

A successful response is JSON with `aqi`, `station`, `updated`, and `provider`. If the nearest station has no current AQI, the Worker returns an error rather than a fake value.

## Step 3 — Connect your website to the Worker

Open `script.js`. Find:
```js
const AIR_API_BASE = "";
```

Replace it with your Worker URL:
```js
const AIR_API_BASE = "https://dont-haze-my-baby-waqi.YOUR-SUBDOMAIN.workers.dev";
```

Save the file.

## Step 4 — Publish on GitHub Pages

1. Create a GitHub repository, e.g. `dont-haze-my-baby`.
2. Upload `index.html`, `style.css`, `script.js`, `README.md`, `wrangler.toml`, and the `worker` folder.
3. Open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select `main` and `/(root)`, then save.
6. Open the GitHub Pages URL after deployment finishes.

GitHub Pages hosts the front end; Cloudflare Worker securely calls WAQI. Both are required for the live card.

## Data interpretation

The displayed value is the WAQI / US AQI scale, not Malaysia DOE's API scale. The categories used here are:
- 0–50 Good
- 51–100 Moderate
- 101–150 Unhealthy for Sensitive Groups
- 151–200 Unhealthy
- 201–300 Very Unhealthy
- 301+ Hazardous

Do not compare WAQI AQI numbers directly with Malaysia DOE API numbers as if they were the same index.

## Source and attribution

- World Air Quality Index API: https://aqicn.org/api/
- WAQI API terms: https://aqicn.org/api/tos/
- WAQI token request: https://aqicn.org/data-platform/token/

The Worker passes through the originating provider name returned in the WAQI response. Keep the attribution text visible in the website footer and near the reading.

## Safety note

This is an awareness tool, not a medical device or medical advice. Readings can be delayed or unavailable and do not guarantee conditions at a specific home, school or childcare centre. Follow current public-health guidance and seek medical help for concerning symptoms.


## Malaysia-wide interactive AQI map

The website now includes an interactive Leaflet map centred on Malaysia. It displays the WAQI air-quality map overlay and lets visitors zoom from the national view into Peninsular Malaysia, Sabah and Sarawak. The WAQI map tiles are proxied through the same Cloudflare Worker, so the WAQI token is not placed in `script.js`.

After replacing the website files in GitHub Pages:

1. Open your Cloudflare Worker `dont-haze-my-baby-api`.
2. Confirm the `WAQI_TOKEN` secret is configured under Settings → Variables and secrets.
3. Open the Worker editor and replace its code with the updated `worker/index.js` from this package, then Deploy.
4. The website's `script.js` is already configured to use `https://dont-haze-my-baby-api.joshuayixun.workers.dev`.
5. Refresh the GitHub Pages website. The map should load with Malaysia in view; users can zoom in and toggle the live AQI layer.

The map uses WAQI's `usepa-aqi` map tiles. The separate state selector continues to use the Worker `/api/air` endpoint. These readings use the WAQI / U.S. AQI scale, not Malaysia DOE's API scale.

**Token security:** If your WAQI token has been shown in a screenshot, message, or public repository, generate a replacement token and update the Cloudflare `WAQI_TOKEN` secret. Never paste the token into `script.js` or commit it to GitHub.

**Usage terms:** WAQI requires attribution to WAQI and the originating data provider. Its terms also require prior notification by email for public non-profit usage. Contact WAQI and confirm permission before publicly launching the campaign map.
