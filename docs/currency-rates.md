# Live US dollar figures beside non-dollar prices

Every non-USD price shown anywhere on the site (3D watch list prices, Configure, the watch list, Compare, Picks, Brands, the Brand map, Headquarters, and What's new) is followed by an approximate US dollar figure in parentheses, such as `€7,400 (≈ $7,910)`. Original prices are never altered, and amounts already in US dollars are left alone.

## How it works

1. **Same-origin rates file (`site/data/rates.json`)**: Visitors' browsers only fetch `data/rates.json` from this site, keeping `connect-src 'self'` unchanged. Each entry in `rates` is the US dollar value of 1 unit of that currency (`to: "USD"`, so `usd = amount * rates[code]`), converted from the European Central Bank's daily reference rates (no key and no account).
2. **One shared module (`site/js/usd.js`)**: Fetches `data/rates.json` once per page load (`{ cache: 'no-cache' }`), validates the file and its date, and formats every live dollar figure across both structured 3D watch prices (`site/js/watch-prices.js`, `site/watch3d.js`, `site/js/room.js`, `site/js/watch-list.js`, `site/watch3d/kit/picker.js`, `site/watch3d/kit/compare.js`) and prose fields (`site/js/picks.js`, `site/js/brands.js`, `site/js/map.js`, `site/js/hq.js`, `site/js/news.js`, `site/js/benchmarks.js`).
   - **Prose prices in JSON data** are matched strictly against unambiguous currency symbols (`€`, `£`, `¥`, `A$`, `CA$`, `HK$`, `S$`, etc.) or explicit uppercase ISO-4217 codes (`CHF`, `EUR`, `GBP`, etc.) followed by digits and optional scale words (`k`, `m`, `million`, `bn`, `billion`) — never a loose pattern that could mislabel reference numbers or words.
   - **Prose prices in static HTML pages** are marked explicitly with `<span data-price="EUR 1200">€1,200</span>` (or `data-price="JPY 396000-1089000"` / `data-price="EUR 1.2 million"`).
   - **Cross-currency "from" prices** in `site/js/watch-prices.js` (`price(ids)`) compare versions in US dollars whenever live rates are available for every currency in the watch's list, falling back to raw amount comparison when rates are absent.
   - **Existing static parenthetical estimates** right after a non-USD prose price (such as `(about $1,300)` or `(roughly $1,250)`) stay in the source JSON untouched, are hidden while live rates are active (`html.has-usd .usd-old`), and reappear as a fallback if rates are unavailable.
3. **Rounding rule**:
   - Under `$1,000`: nearest `$1` (`€665` → `≈ $711`, `€50` → `≈ $53`).
   - `$1,000` to `$19,999`: nearest `$10` (`€1,890` → `≈ $2,020`, `CHF 5,490` → `≈ $6,350`).
   - `$20,000` to `$99,999`: nearest `$100` (`€24,800` → `≈ $26,500`).
   - `$100,000` to `$999,999`: nearest `$1,000` (`€500k` → `≈ $534,000`).
   - `$1,000,000` and up: 3 significant digits shown with `million` / `billion` (`€1.2 million` → `≈ $1.28 million`, `£2bn` → `≈ $2.56 billion`).
   - Price ranges convert both ends with the same rule (`€1,750–2,050` → `≈ $1,870–2,190`, `€1.2–1.5 million` → `≈ $1.28–1.6 million`, `€500k–1.2m` → `≈ $534,000–$1.28 million`).
4. **Missing, stale, or scripts-off fallback**: If `data/rates.json` is missing, unreadable, malformed, or older than **14 calendar days** past its ECB `date` (chosen to bridge weekends, 4–5 day TARGET holidays such as Easter/Christmas, and brief offline periods while rejecting truly stale data), or if scripts are disabled, every page shows the original price alone — never `NaN`, blank parentheses, or a stale conversion.
5. **Rate date disclosure**: Every live `(≈ $…)` figure carries a hover `title` (`ECB reference rate, Dec 24, 2026`), and pages with non-USD prices show a quiet single line with the ECB rate date (inside the 3D price sources panel, and near the top of Picks, Brands, Brand map, and brand pages).
6. **Service worker and caching (`site/sw.js`, `cloudflare/_headers`)**: `data/rates.json` is excluded from `site/data/index.json` and `wbm-shell-*`. The service worker handles `data/rates.json` **network-first** (`{ cache: 'no-cache' }`), keeping the last 200 response in `wbm-rates` only as an offline fallback (and clearing it on 404). `cloudflare/_headers` sets `Cache-Control: public, max-age=0, must-revalidate` on `/data/rates.json`.
7. **Automated guard (`tools/prices-check.mjs`)**: Wired into `node tools/data.mjs --check` (and therefore every pull request). It validates `site/data/rates.json`, checks every structured currency in `watch-prices.json`, and scans all JSON data files, static HTML pages, and `site/js/lab/*.js` with a broader money pattern so any newly added non-USD price that `site/js/usd.js` would miss fails the check.

## Daily refresh (GitHub Pages now, Cloudflare after the move)

`site/data/rates.json` stays committed as a working fallback for local previews, checks, and fail-safe deploys. Live deploys never commit back to `main`.

- **Today (GitHub Pages, public repo)**: `.github/workflows/pages.yml` runs on every push to `main` and once a day on a schedule (`30 16 * * *`, after the ECB's ~16:00 CET update). The build job runs `node tools/fetch-rates.mjs` fail-safe (if the ECB feed fails or times out, it warns and keeps the committed fallback without failing the deploy). Scheduled runs skip `node tools/data.mjs --check` so unchanged commits do not repeat heavy 3D bake verification.
- **After moving to Cloudflare Workers Static Assets (private repo)**:
  1. Disable or remove `.github/workflows/pages.yml` once GitHub Pages is retired (saving all private-repo GitHub Actions minutes).
  2. `tools/build.mjs` (invoked by Cloudflare Workers Builds via `npm run build`) already detects `WORKERS_CI_COMMIT_SHA` / `CF_PAGES_COMMIT_SHA` and automatically runs `fetchRates()` into `dist/data/rates.json` fail-safe without touching `site/`. Local `node tools/build.mjs` skips network fetches unless `--fetch-rates` is passed.
  3. To refresh rates daily without spending GitHub Actions minutes, create a **Deploy Hook** in the Cloudflare Workers Builds dashboard for `grayswatchbox`, and call it once a day (`30 16 * * *`) from a minimal Cloudflare Cron Trigger Worker (free tier: 100,000 requests/day; 1 cron run/day; Cloudflare Workers Builds includes 3,000 free build minutes/month and `npm run build` takes seconds; `grayswatchbox` itself stays pure static assets with zero Worker invocations per visitor):

     ```js
     // Separate tiny Cron Trigger Worker (wrangler.jsonc: triggers.crons = ["30 16 * * *"])
     export default {
       async scheduled(_event, env) {
         const res = await fetch(env.DEPLOY_HOOK, { method: 'POST' });
         if (!res.ok) throw new Error(`Deploy hook failed: ${res.status}`);
       },
     };
     ```

     *(Alternative if you prefer keeping the schedule in GitHub Actions: a single-step workflow with no checkout and no Node that runs `curl -fsS -X POST "${{ secrets.CF_DEPLOY_HOOK }}"` on `30 16 * * 1-5` costs ~22 billed Actions minutes per month.)*

## How to add a currency

- **If the currency is already in the ECB daily feed** (all 29 non-USD ECB currencies are already in `site/data/rates.json` and `CURRENCIES` in `site/js/usd.js`):
  1. Write prices in JSON prose using its uppercase ISO-4217 code plus space (`SEK 12,000`, `NOK 8,500`) or an existing prefix in `PREFIX_TO_CODE` (`site/js/usd.js`), or set `"currency": "SEK"` in `site/data/watch-prices.json`.
  2. If you want a new shorthand prefix (for example `kr` or `NT$`), add it to `PREFIX_TO_CODE` and `DOL_PRE`/`SYM_PRE` in `site/js/usd.js` (keeping it unambiguous so it cannot collide with model names).
  3. Run `node tools/data.mjs --check`.
- **If the currency is not in the ECB feed** (for example `TWD` or `AED`):
  1. Add it to `CURRENCIES` (and `PREFIX_TO_CODE` if it uses a symbol prefix) in `site/js/usd.js`.
  2. Switch `tools/fetch-rates.mjs` to a free keyless source that includes it (see below), and add the code to `REQUIRED` in `tools/fetch-rates.mjs`.
  3. Run `node tools/fetch-rates.mjs --strict && node tools/data.mjs --check`.

## How to change the exchange-rate source

All source-specific fetch and parsing logic lives in `tools/fetch-rates.mjs`:

1. Update `ECB_URL`, `SOURCE_NAME`, and `parseEcbXml()` (or add a JSON parser returning the same `{ source, url, date, fetched, to: 'USD', rates }` shape where each `rates[code]` is USD per 1 unit of `code`).
2. Update the wording in `rateTitle()`, `rateNote()`, and `rateNoteShort()` in `site/js/usd.js` if the new source is no longer the ECB.
3. Run `node tools/fetch-rates.mjs --strict && node tools/data.mjs --check` to verify the new output and commit the updated fallback `site/data/rates.json`.
