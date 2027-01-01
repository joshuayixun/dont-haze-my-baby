# Don't Haze My Baby — complete website files

## Files
- `index.html` — website structure and Google Forms quiz call-to-action
- `style.css` — page styling and responsive layout
- `script.js` — mobile navigation, checklist, Malaysia air-quality map/dashboard
- `worker/index.js` — Cloudflare Worker proxy for WAQI
- `wrangler.toml` — Cloudflare Worker configuration

## Publish the website on GitHub Pages
1. Download and extract this ZIP.
2. Open your GitHub repository: `joshuayixun/dont-haze-my-baby`.
3. Upload/replace `index.html`, `style.css`, and `script.js` in the repository root.
4. Keep the `images` folder already in your repository. The HTML expects `images/logo.png` and `images/hero-family.jpg`.
5. Commit the changes and wait for GitHub Pages to redeploy.
6. Hard-refresh the site with Ctrl + Shift + R.

## Google Forms link
The quiz button is connected to the supplied Google Form. It opens the form in a new tab. If the form is not publicly accessible, change its sharing settings in Google Forms.

## Live air-quality service
The website JavaScript is configured to call the existing Cloudflare Worker URL. The `worker` folder is the Worker source code. Deploy/configure it separately in Cloudflare if needed. Set the WAQI token as a Cloudflare secret named `WAQI_TOKEN`; do not put the token in public website files.

## Important
This ZIP includes the website and Worker code, but not the original image assets. Keep the existing `images` folder in your GitHub repository so the logo and hero image continue to load.
