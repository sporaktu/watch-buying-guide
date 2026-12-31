# Moving the site to a custom domain (runbook)

> Historical record: the site has since moved to Cloudflare hosting (built and deployed by `.circleci/config.yml`), so the GitHub Pages and GitHub Actions workflow steps below no longer apply.

This runbook covers moving **Gray's watch box** from `https://sporaktu.github.io/watch-buying-guide/` to a custom domain registered at Cloudflare (for example `https://grayswatchbox.com/` — replace `grayswatchbox.com` below with the confirmed domain if different) while keeping the repository named `sporaktu/watch-buying-guide` so GitHub Pages forwards every old link automatically.

Steps marked **[Owner only]** require the Cloudflare dashboard or the owner's GitHub personal account settings. Steps marked **[Devy]** can be run from the repository checkout with repo push/admin access.

---

## 1. Facts established first (GitHub Docs + live checks)

### Does GitHub Pages forward old `sporaktu.github.io/watch-buying-guide/...` links once a custom domain is set?

- **What GitHub's docs explicitly say:** GitHub's [Managing a custom domain for your GitHub Pages site](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site) and [About custom domains and GitHub Pages](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/about-custom-domains-and-github-pages) explicitly document automatic redirects between apex (`example.com`) and `www` (`www.example.com`), and [Securing your GitHub Pages site with HTTPS](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https) documents automatic `http://` → `https://` redirects. GitHub's docs state that configuring a custom domain *"points the default domain for your GitHub Pages site to a custom domain"*, though they do not include a dedicated sentence spelling out the exact HTTP status code for `github.io/<repo>/` → custom domain.
- **Live empirical verification (very high confidence):** Tested directly against live GitHub Pages project sites with custom domains:
  - `https://mrdoob.github.io/three.js/` → `HTTP/2 301` → `location: https://threejs.org/`
  - `https://mrdoob.github.io/three.js/examples/?q=watch&ref=126334` → `HTTP/2 301` → `location: https://threejs.org/examples/?q=watch&ref=126334`
  - `https://mrdoob.github.io/three.js/build/three.module.js` → `HTTP/2 301` → `location: https://threejs.org/build/three.module.js`
  - `https://twbs.github.io/bootstrap/docs/5.3/getting-started/introduction/?a=1&b=2` → `HTTP/2 301` → `location: http://getbootstrap.com/docs/5.3/getting-started/introduction/?a=1&b=2`
  - `https://jekyll.github.io/jekyll/docs/pages/?foo=bar` → `HTTP/2 301` → `location: http://jekyllrb.com/docs/pages/?foo=bar`
- **Takeaway:** GitHub Pages automatically returns `HTTP/2 301` from `https://sporaktu.github.io/watch-buying-guide/<path>?<query>` to `https://<domain>/<path>?<query>`, keeping the full path and query string (and browsers keep `#hash` across HTTP 301). **No stand-in repository is needed.** Notice also that `threejs.org` redirects directly to `https://` while `getbootstrap.com` and `jekyllrb.com` redirect to `http://` when **Enforce HTTPS** is off — so **Enforce HTTPS must be enabled** on GitHub Pages so the 301 lands straight on `https://<domain>/...` in one hop.

### Do link-preview crawlers (Discord, iMessage, Slack) follow that HTTP 301?

- **Newly pasted old links:** Yes. Discord (`Discordbot`), Apple iMessage (`LinkPresentation` on the sender's device), and Slack (`Slackbot-LinkExpanding`) all follow standard HTTP `301` redirects on the page URL and read `<title>`, `og:*`, and `twitter:*` tags from the destination `200` page at `https://<domain>/...`. Because the destination pages point `og:image` and `twitter:image` directly at `https://<domain>/og/...` (which answers `200 OK` with no redirect), newly shared old links unfurl cleanly.
- **Already-posted links in older chats:** iMessage saves preview thumbnails inside the sent message, so old iMessage bubbles stay intact. Discord caches previews and images through its image proxy (`images-ext-*.discordapp.net`) using the `og:image` URL recorded when the message was posted; if Discord's proxy later expires and re-fetches `https://sporaktu.github.io/watch-buying-guide/og/...`, GitHub returns `301` → `https://<domain>/og/...` (`200 image/webp`). Most HTTP image proxies follow 301s, though some embed fetchers are stricter about redirected images; this can only be confirmed live on Discord after cutover.

### If the repo is later renamed, does the old `github.io/watch-buying-guide/` path still forward?

**No — keep the repository name `sporaktu/watch-buying-guide`.** GitHub's [Renaming a repository](https://docs.github.com/en/repositories/creating-and-managing-repositories/renaming-a-repository) docs state:

> When you rename a repository, all existing information, **with the exception of project site URLs**, is automatically redirected to the new name.

GitHub recommends a custom domain before renaming so the *custom domain* stays unaffected across a rename — it does **not** preserve the old `sporaktu.github.io/watch-buying-guide/` URL. If you renamed the repo later, `sporaktu.github.io/watch-buying-guide/` would detach from this repo and return `404` while GitHub only redirected `sporaktu.github.io/<new-repo-name>/` to the custom domain. Keeping the repo name `watch-buying-guide` keeps GitHub's 301 from `sporaktu.github.io/watch-buying-guide/` working permanently and avoids breaking any git remotes, worktrees, or GitHub PR/issue links.

---

## 2. Existing visitors: service worker, installed apps, and stored settings

### Service worker & installed apps on `sporaktu.github.io/watch-buying-guide/`

Once the custom domain is turned on, GitHub Pages serves only HTTP `301` redirects at `https://sporaktu.github.io/watch-buying-guide/...` (including for `sw.js`). We can no longer deploy a replacement `sw.js` to the old origin after the switch, and browsers treat a `301` on `sw.js` as a failed update rather than an unregistration.

- **Visitors still on today's older `site/sw.js` (who do not revisit before the switch):**
  - **Online:** Today's `site/sw.js` (`fetch(e.request.url); if (r.redirected) return fetch(e.request);`) **does forward them** to `https://<domain>/...` (proved locally in both headless Chromium and WebKit), *provided* the custom domain keeps GitHub Pages' `Access-Control-Allow-Origin: *` header (another reason to keep Cloudflare Proxy OFF / Grey Cloud).
  - **Offline / old installed PWA offline:** Their older worker stays registered on `sporaktu.github.io/watch-buying-guide/` and serves the frozen cached copy from `wbm-shell-*` until they visit online (which forwards them) or uninstall the old app.
  - **Old installed PWA online:** Opening the old app icon forwards to `https://<domain>/...`, which is outside the old app's origin/scope, so Chrome/iOS Safari opens it in an in-app browser sheet with an address bar rather than native standalone mode until the user installs the app fresh from the new domain.
- **What this PR fixes *before* the switch (`site/sw.js`):**
  - `site/sw.js` now fetches navigations with `redirect: 'manual'`. On any `opaqueredirect` (HTTP 301), it immediately passes the redirect straight to the browser — **working even without CORS headers on the destination** — and runs a background `HEAD` probe to `index.html` (`redirect: 'manual'`).
  - If `index.html` answers `200` (a normal missing-trailing-slash redirect such as `/picks` → `/picks/`), nothing is touched.
  - If `index.html` itself answers `opaqueredirect` (meaning the site has moved to another origin), `site/sw.js` deletes all entries under `ROOT` from `wbm-*` caches (deleting empty `wbm-*` caches while leaving any other `sporaktu.github.io` site untouched) and calls **`self.registration.unregister()`**.
  - **Operational tip:** Merge this PR to `main` *before* enabling the custom domain (ideally a day or more earlier if there is no rush) so returning visitors pick up the self-retiring `site/sw.js` while the site is still on `github.io`.

### Stored settings (`localStorage` and `IndexedDB`)

- **Stored settings will NOT carry over to the custom domain.** Browsers isolate `localStorage` (`wbm-tier`, `wbm-pf`, `wbm-map`, `wbm-news`, `wbm-dial-pin`, `wbm-dial-seen`, `wbm-tour-seen`, `wbm-wrist-*`, `wbm-3d-quality`, `wbm-3d-room`), `sessionStorage`, `IndexedDB` (`watch3d-pictures`), and `CacheStorage` strictly by origin (`https://sporaktu.github.io` vs `https://<domain>`).
- **Can anything cheap move them?** No, not cleanly. Once GitHub Pages returns HTTP `301` for `sporaktu.github.io/watch-buying-guide/`, no JavaScript ever executes on the old origin again to read `localStorage` and pass it across origins. Building a temporary cross-origin migration page or URL-token handoff before the switch would delay cutover, leak preferences into URLs/history, still miss anyone who arrives after the 301 switch, and cannot cheaply transfer `IndexedDB` textures. Because every stored item is lightweight convenience state or an automatically regenerated cache/GPU probe, a clean slate on the new domain is the right tradeoff.

---

## 3. One-line address setting in the repository

`site/js/site.js` is the single setting for the site's published address (`SITE_URL`), name (`SITE_NAME`), and GitHub repository (`REPO_URL`). Everything at runtime (`site/go.js`, `site/js/util.js`, `site/manifest.webmanifest` with `"./"`, and `site/sw.js` with `new URL('./', self.location)`) is already relative and works at both `/` (custom domain root) and `/watch-buying-guide/` (project-site subpath).

When `SITE_URL` is changed to a custom domain such as `'https://grayswatchbox.com/'`:
- `REPO_URL` stays `'https://github.com/sporaktu/watch-buying-guide/'` automatically (because the repo is not renamed).
- Running `node tools/embeds.mjs --pages` updates all 522 pages' `og:url`, `og:image`, `twitter:image`, `<link rel="canonical">`, and `site/404.html` (rooting 404 links at `/`) in under a second with no image re-renders.

---

## 4. Exact Cloudflare DNS records (and why Proxy must stay OFF)

Reference: [Managing a custom domain for your GitHub Pages site](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site) and [Securing your GitHub Pages site with HTTPS](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https).

Replace `<domain>` with the registered domain (e.g. `grayswatchbox.com`). Remove any default parked `A`, `AAAA`, or `CNAME` records on `@` or `www` first.

| Type | Name | Target / Content | Proxy status | Purpose |
|---|---|---|---|---|
| `TXT` | `_github-pages-challenge-sporaktu` | *(token shown by GitHub Account Settings → Pages)* | DNS only | Account-level domain verification (keep permanently) |
| `A` | `@` | `185.199.108.153` | **DNS only (Grey Cloud)** | Apex IPv4 → GitHub Pages |
| `A` | `@` | `185.199.109.153` | **DNS only (Grey Cloud)** | Apex IPv4 → GitHub Pages |
| `A` | `@` | `185.199.110.153` | **DNS only (Grey Cloud)** | Apex IPv4 → GitHub Pages |
| `A` | `@` | `185.199.111.153` | **DNS only (Grey Cloud)** | Apex IPv4 → GitHub Pages |
| `AAAA` | `@` | `2606:50c0:8000::153` | **DNS only (Grey Cloud)** | Apex IPv6 → GitHub Pages |
| `AAAA` | `@` | `2606:50c0:8001::153` | **DNS only (Grey Cloud)** | Apex IPv6 → GitHub Pages |
| `AAAA` | `@` | `2606:50c0:8002::153` | **DNS only (Grey Cloud)** | Apex IPv6 → GitHub Pages |
| `AAAA` | `@` | `2606:50c0:8003::153` | **DNS only (Grey Cloud)** | Apex IPv6 → GitHub Pages |
| `CNAME` | `www` | `sporaktu.github.io` | **DNS only (Grey Cloud)** | `www.<domain>` → GitHub Pages (automatically redirects to apex) |

- **CAA check:** If the zone has any `CAA` records, make sure `0 issue "letsencrypt.org"` is present (or have no `CAA` records at all).
- **Important:** The `www` `CNAME` points strictly to `sporaktu.github.io` — **do not** include `/watch-buying-guide`.
- **Why Cloudflare Proxy MUST be OFF (Grey Cloud / DNS only) — permanently:**
  1. **Certificate issuance and 90-day renewals:** GitHub Pages checks that DNS points directly to GitHub's IPs and obtains/renews a Let's Encrypt certificate via HTTP-01 challenge every 90 days. With Cloudflare Proxy ON (Orange Cloud), DNS resolves to Cloudflare's edge IPs instead of GitHub's, so GitHub's DNS check and Let's Encrypt provisioning/renewals fail (causing SSL 525 outages every 90 days even if temporarily disabled for initial setup).
  2. **Headers and CDN:** GitHub Pages already serves through Fastly's global CDN and sends `Access-Control-Allow-Origin: *` (needed by older installed `sw.js` clients to follow the 301 redirect cleanly). Leaving Cloudflare as DNS Only avoids double-CDN caching surprises and Cloudflare "Flexible" SSL redirect loops.

---

## 5. Zero-downtime cutover order

This order keeps the existing `https://sporaktu.github.io/watch-buying-guide/` site live with zero downtime during DNS setup and avoids ever pointing `og:image`/`canonical` at an uncertified domain.

### Step 1 — Verify the domain on the GitHub account **[Owner only]**

Reference: [Verifying your custom domain for GitHub Pages](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages). Do this **before** adding the `A`/`AAAA`/`CNAME` records so no other GitHub account can claim the domain.

1. In GitHub **personal account settings** (click profile avatar → **Settings**, *not* repository settings) → **Code, planning, and automation → Pages** → **Add a domain**.
2. Enter `<domain>` (e.g. `grayswatchbox.com`) and click **Add domain**.
3. **[Owner only — Cloudflare dashboard]** Go to **DNS → Records** for `<domain>` and add the `TXT` record GitHub shows (`Name`: `_github-pages-challenge-sporaktu`, `Content`: the token GitHub displays).
4. Verify propagation from any terminal:
   ```sh
   dig _github-pages-challenge-sporaktu.grayswatchbox.com +nostats +nocomments +nocmd TXT
   ```
5. Back in GitHub account **Settings → Pages**, click **Verify**. **Keep the `TXT` record permanently** in Cloudflare DNS.

### Step 2 — Merge the prep PR and let `site/sw.js` deploy **[Devy]**

1. Review and merge PR #223 (`sporaktu/address-move`) into `main`. (`SITE_URL` is still `https://sporaktu.github.io/watch-buying-guide/`, so nothing breaks.)
2. Confirm `.github/workflows/pages.yml` finishes green on `main`. Every visitor who loads the site from now until Step 4 picks up the self-retiring `site/sw.js`.

### Step 3 — Add Cloudflare DNS records (Grey Cloud / DNS only) **[Owner only]**

1. In Cloudflare dashboard → **DNS → Records** for `<domain>`, remove any default parked `@` or `www` records.
2. Add the 4 `A` records, 4 `AAAA` records on `@`, and the `CNAME` record for `www` → `sporaktu.github.io` from Section 4, all with **Proxy status = DNS only (Grey Cloud)**.
3. Verify DNS propagation before touching GitHub repo settings:
   ```sh
   dig grayswatchbox.com +noall +answer A
   dig grayswatchbox.com +noall +answer AAAA
   dig www.grayswatchbox.com +noall +answer CNAME
   ```
   *(The live site on `sporaktu.github.io/watch-buying-guide/` is still completely unaffected during Steps 1–3.)*

### Step 4 — Attach the custom domain in GitHub Pages and enforce HTTPS **[Owner or Devy with repo admin]**

> **Actions workflow note:** Because this repo deploys via `.github/workflows/pages.yml` (`build_type: "workflow"`), GitHub **does not create a `CNAME` file in the repo and ignores any `CNAME` file**. Always set the custom domain through Repo Settings or the Pages REST API ([Configuring a publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)).

1. In GitHub repo `sporaktu/watch-buying-guide` → **Settings → Pages → Custom domain**, type `grayswatchbox.com` and click **Save** (or via API: `gh api -X PUT repos/sporaktu/watch-buying-guide/pages -f cname=grayswatchbox.com`).
   - Because DNS is already propagated from Step 3, GitHub's DNS check runs immediately and queues the Let's Encrypt certificate for both `grayswatchbox.com` and `www.grayswatchbox.com`.
   - Wait for the certificate to finish provisioning (typically 1–5 minutes; GitHub Docs note up to an hour; if stuck after ~15 min, click **Remove**, re-enter the domain, and click **Save** to restart provisioning).
   - *Note:* During these brief few minutes while the TLS cert provisions, `http://grayswatchbox.com/` responds, and the site already renders cleanly at `/` because all runtime links, assets, `manifest.webmanifest`, and `sw.js` are relative!
2. Once the TLS check mark appears, check **Enforce HTTPS** in **Settings → Pages** (or `gh api -X PUT repos/sporaktu/watch-buying-guide/pages -F https_enforced=true`).
3. Confirm `https://grayswatchbox.com/` responds `HTTP/2 200` with a valid certificate before Step 5:
   ```sh
   curl -sI https://grayswatchbox.com/ | head -n 15
   ```

### Step 5 — One-line `SITE_URL` update and deploy **[Devy]**

```sh
cd /home/gray/Projects/watch-buying-guide
git checkout main
git pull --ff-only origin main

# Change ONE LINE in site/js/site.js to the confirmed custom domain (keep trailing "/"):
node -e "
  const fs = require('node:fs');
  const p = 'site/js/site.js';
  const s = fs.readFileSync(p, 'utf8').replace(
    'https://sporaktu.github.io/watch-buying-guide/',
    'https://grayswatchbox.com/'
  );
  fs.writeFileSync(p, s);
"

# Regenerate canonical/og/twitter tags on all 522 pages and site/404.html, then check:
node tools/embeds.mjs --pages
node tools/data.mjs --check
node tools/embeds.mjs --check

# Review the diff (site/js/site.js, site/404.html, and canonical/og/twitter lines only):
git diff -- site/js/site.js site/404.html site/benchmarks/index.html

git add site/js/site.js site/404.html site/index.html site/how-to-buy/index.html \
  site/picks/index.html site/common-complications/index.html site/brands/index.html \
  site/map/index.html site/benchmarks/index.html site/watch site/brand
git commit -m "Switch site URL to https://grayswatchbox.com/"
git push origin main

# Update GitHub repository homepage link:
gh repo edit sporaktu/watch-buying-guide --homepage https://grayswatchbox.com/
```

Wait for `.github/workflows/pages.yml` on `main` to finish (`gh run watch` or `gh run list -w pages.yml -L 3`).

---

## 6. Checks after cutover

Run these once Step 5's `pages.yml` run finishes:

```sh
# 1. Pages API reports custom domain + https_enforced: true.
gh api repos/sporaktu/watch-buying-guide/pages

# 2. Old github.io URLs return HTTP/2 301 directly to https://<domain>/ keeping path and query.
curl -sI "https://sporaktu.github.io/watch-buying-guide/" | grep -iE '^(HTTP/|location:)'
curl -sI "https://sporaktu.github.io/watch-buying-guide/watch/datejust-41-126300/?ref=126334-blue-jubilee" | grep -iE '^(HTTP/|location:)'
curl -sI "https://sporaktu.github.io/watch-buying-guide/og/watch/explorer.webp" | grep -iE '^(HTTP/|location:)'

# 3. www redirects to apex over HTTPS, and http redirects to https.
curl -sI "https://www.grayswatchbox.com/watch/explorer/" | grep -iE '^(HTTP/|location:)'
curl -sI "http://grayswatchbox.com/" | grep -iE '^(HTTP/|location:)'

# 4. New pages answer 200 with canonical + og + twitter tags on the custom domain, and Access-Control-Allow-Origin: *.
curl -sI "https://grayswatchbox.com/watch/explorer/" | grep -iE '^(HTTP/|access-control-allow-origin:|strict-transport-security:)'
curl -sS "https://grayswatchbox.com/watch/explorer/?cb=$(date +%s)" \
  | grep -E 'rel="canonical"|og:url|og:image|twitter:image'

# 5. Custom 404 returns 404 with links rooted at "/".
curl -sS -D - "https://grayswatchbox.com/no-such-page" | head -n 30
```

Then verify in a real browser and chat apps:
1. Open `https://sporaktu.github.io/watch-buying-guide/watch/datejust-41-126300/?ref=126334-blue-jubilee#check` — confirm it redirects to `https://grayswatchbox.com/watch/datejust-41-126300/?ref=126334-blue-jubilee#check`, loads the right reference, and installs the new service worker at scope `/`.
2. Open `https://sporaktu.github.io/watch-buying-guide/#picks?f=chrono` — confirm it lands on `https://grayswatchbox.com/picks/?f=chrono`.
3. Paste an old `sporaktu.github.io/watch-buying-guide/watch/explorer/` link and a new `grayswatchbox.com/watch/explorer/` link in Discord, iMessage, and Slack — confirm title, description, and 3D watch image preview render. Check an older pre-cutover Discord message to confirm its preview image still renders.

---

## 7. Rollback plan (return to today's state)

Because the repository was never renamed and no stand-in repo was created, rollback is fast and clean:

1. **[Owner or Devy with repo admin]** Remove the custom domain from GitHub Pages:
   - In GitHub repo `sporaktu/watch-buying-guide` → **Settings → Pages → Custom domain**, click **Remove** (or via API: `gh api -X PUT repos/sporaktu/watch-buying-guide/pages -f cname=""`).
2. **[Devy]** Revert the Step 5 `SITE_URL` commit on `main` and push so `pages.yml` redeploys `og:*`, `canonical`, and `site/404.html` pointing back to `https://sporaktu.github.io/watch-buying-guide/`:
   ```sh
   cd /home/gray/Projects/watch-buying-guide
   git checkout main
   git pull --ff-only origin main
   git log -n 2 --oneline   # confirm HEAD is the "Switch site URL to https://grayswatchbox.com/" commit
   git revert --no-edit HEAD
   node tools/data.mjs --check
   node tools/embeds.mjs --check
   git push origin main
   gh repo edit sporaktu/watch-buying-guide --homepage https://sporaktu.github.io/watch-buying-guide/
   ```
3. **[Owner only — Cloudflare dashboard]** Remove the `A`, `AAAA`, and `www` `CNAME` records from Cloudflare DNS so the domain does not point at an unclaimed GitHub Pages endpoint (keep the `_github-pages-challenge-sporaktu` `TXT` record if you plan to re-attach the domain later).
4. **[Devy]** Verify `https://sporaktu.github.io/watch-buying-guide/` returns `HTTP/2 200` with `https_enforced: true` and `og:url` back on `sporaktu.github.io/watch-buying-guide/`.

### What lingers after rollback

- **Browser 301 caches:** Browsers cache `HTTP 301 Moved Permanently` aggressively; anyone who visited `sporaktu.github.io/watch-buying-guide/` while the custom domain was active may need a hard refresh / browser cache clear before their browser stops redirecting (explicitly noted in GitHub's [Troubleshooting custom domains](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/troubleshooting-custom-domains-and-github-pages)).
- **Links shared under the custom domain** stop resolving once the custom domain and DNS records are removed.
- **Unregistered service workers:** Visitors whose self-retiring `sw.js` unregistered itself during the cutover simply re-install `sw.js` automatically on their next online visit to `sporaktu.github.io/watch-buying-guide/`.

---

## 8. What could not be proved locally without doing the real thing

Local verification (`tools/address-move-check.mjs`) proved the one-line `SITE_URL` change to `/` (`https://grayswatchbox.com/`), all 522 pages + 489 `og/*.webp` + `404.html` at both `/` and `/watch-buying-guide/`, `app-check.mjs` and `guide-check.mjs` at both `/` and `/watch-buying-guide/`, HTTP 301 forwarding with query/hash preservation in headless Chromium and WebKit, and `site/sw.js` self-retirement without CORS on the destination.

The following still require the live cutover to observe directly:

1. **Exact DNS propagation and Let's Encrypt certificate provisioning time** for the owner's actual Cloudflare domain (typically 1–5 minutes, up to an hour per GitHub Docs), and verifying Cloudflare DNS has no conflicting parked or `CAA` records.
2. **GitHub Pages' live 301 target scheme during the brief pre-HTTPS window** (before **Enforce HTTPS** is checked, GitHub's 301 uses `http://`; once checked, it switches to `https://`, as seen live on `threejs.org`).
3. **Live Discord, Slack, and Apple iMessage crawlers** following GitHub's 301 on newly shared old links and Discord's image proxy re-fetching old `og:image` URLs across a 301.
4. **Real iOS Safari Home Screen Web App and Android Chrome WebAPK behavior** when an installed `sporaktu.github.io/watch-buying-guide/` app follows the cross-origin 301 to the custom domain (tested locally in headless Chromium and Linux WPE WebKit, not physical phones).
