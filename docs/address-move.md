# Moving the site to a new address (runbook)

This runbook covers moving **Gray's watch box** from `https://sporaktu.github.io/watch-buying-guide/` to `https://sporaktu.github.io/grays-watch-box/` (or to a custom domain) while keeping every shared link, Discord/iMessage preview card, and offline/installed copy working.

---

## 1. Facts from GitHub's documentation

### Does renaming a repository forward old GitHub Pages project site URLs?

**No.** GitHub's [Renaming a repository](https://docs.github.com/en/repositories/creating-and-managing-repositories/renaming-a-repository) documentation states:

> When you rename a repository, all existing information, **with the exception of project site URLs**, is automatically redirected to the new name, including: Issues, Wikis, Stars, Followers.

After renaming `sporaktu/watch-buying-guide` to `sporaktu/grays-watch-box`, GitHub Pages moves the site to `https://sporaktu.github.io/grays-watch-box/` and leaves `https://sporaktu.github.io/watch-buying-guide/` returning `404` unless a separate stand-in repository is published under the old name.

### Can a new repository be created under the old name, and what breaks?

**Yes — and doing so permanently disables GitHub's automatic web and git redirects from the old repository name.** From [Renaming a repository](https://docs.github.com/en/repositories/creating-and-managing-repositories/renaming-a-repository):

> **Warning:** If you create a new repository under your account in the future, do not reuse the original name of the renamed repository. If you do, redirects to the renamed repository will no longer work.

The moment you create the stand-in `sporaktu/watch-buying-guide` repository:

1. **GitHub web redirects break.** Old links to `https://github.com/sporaktu/watch-buying-guide/pull/<n>`, `/issues/<n>`, or `/blob/main/...` stop redirecting to `sporaktu/grays-watch-box` and return `404` on the stand-in repository. The stand-in repo's `README.md` (written by `tools/old-address.mjs`) tells anyone visiting `https://github.com/sporaktu/watch-buying-guide` where the real repo moved.
2. **Git remote redirects break for open worktrees and workers.** Any checkout, worktree, or running worker whose `origin` remote is still `git@github.com:sporaktu/watch-buying-guide.git` (or the HTTPS equivalent) will stop transparently reaching `grays-watch-box`. `git fetch` will pull the stand-in repo's unrelated history, and `git push` would push main-repo branches into the stand-in redirect repo.
3. **The fix:** All local worktrees under `/home/gray/orca/workspaces/watch-buying-guide/*` share one git config at `/home/gray/Projects/watch-buying-guide/.git/config`, so **one command updates `origin` for every worktree at once**:

   ```sh
   git -C /home/gray/Projects/watch-buying-guide remote set-url origin git@github.com:sporaktu/grays-watch-box.git
   ```

   Run that immediately after renaming — **before** creating the stand-in repo — and pause or drain any active agents/workers first. Any standalone clone on another machine needs the same `git remote set-url origin git@github.com:sporaktu/grays-watch-box.git` (plus `gh repo set-default sporaktu/grays-watch-box` if you use a default repo with `gh`).

### What a custom domain does instead

Relevant GitHub Docs:
- [About custom domains and GitHub Pages](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/about-custom-domains-and-github-pages)
- [Managing a custom domain for your GitHub Pages site](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)
- [Configuring a publishing source for your GitHub Pages site](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
- [Securing your GitHub Pages site with HTTPS](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https)
- [Verifying your custom domain for GitHub Pages](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-your-github-pages-site)

If the owner buys a custom domain (for example `https://grayswatchbox.com/`) and attaches it to the existing `sporaktu/watch-buying-guide` repository **without renaming the repo**:

- GitHub Pages serves the site at the custom domain root (`https://grayswatchbox.com/`) and automatically answers requests to `https://sporaktu.github.io/watch-buying-guide/<path>?<query>` with an **HTTP 301 Permanent Redirect** to `https://grayswatchbox.com/<path>?<query>` (empirically verified against live GitHub Pages project sites, e.g. `mrdoob.github.io/three.js/examples/?q=test` -> `301 https://threejs.org/examples/?q=test`).
- No stand-in repo is needed, and GitHub web/git/PR redirects are never disturbed.
- Because this repository deploys via a custom GitHub Actions workflow (`.github/workflows/pages.yml`), GitHub **does not create a `CNAME` file and ignores any `CNAME` file in the repo**. Configure the domain in **Settings → Pages → Custom domain** (or via the Pages REST API), verify the domain first to prevent subdomain takeover, set DNS (`A`/`AAAA`/`ALIAS`/`ANAME` for an apex domain, `CNAME` to `sporaktu.github.io.` for `www` or a subdomain), and enable **Enforce HTTPS** once the Let's Encrypt certificate provisions (up to an hour).
- In this repository, switching to a custom domain is the exact same **one-line edit** in `site/js/site.js` (`SITE_URL = 'https://grayswatchbox.com/'`) plus `node tools/embeds.mjs --pages`. When `SITE_URL` is not a `*.github.io/<repo>/` address, `REPO_URL` stays pointed at the current repository automatically.
- **Two tradeoffs to keep in mind for a custom domain:**
  1. Changing from `sporaktu.github.io` to a custom domain changes the browser **origin**, so existing visitors' `localStorage` (`wbm-*`) preferences and `IndexedDB` (`watch3d-pictures`) do not carry over (whereas moving from `sporaktu.github.io/watch-buying-guide/` to `sporaktu.github.io/grays-watch-box/` stays on the same origin and preserves both).
  2. GitHub's note in [Renaming a repository](https://docs.github.com/en/repositories/creating-and-managing-repositories/renaming-a-repository) (*"we recommend using a custom domain... This ensures that the site's URL isn't impacted by renaming the repository"*) protects the *custom domain* across a rename, **not** old `sporaktu.github.io/watch-buying-guide/` links. If you configure a custom domain *and* later rename the repo, old `sporaktu.github.io/watch-buying-guide/` links still need a stand-in repo forwarding to the custom domain.

---

## 2. How the repo and stand-in site are set up

### One setting in the main repo (`site/js/site.js`)

`site/js/site.js` is the single place that defines `SITE_URL`, `SITE_NAME`, and `REPO_URL`. Runtime routing, asset paths, `site/manifest.webmanifest` (`"./"`), and `site/sw.js` (`new URL('./', self.location)`) are all relative to wherever the site is served. Stored settings (`localStorage`/`sessionStorage` `wbm-*`), Cache Storage names (`wbm-shell-*`, `wbm-photos`, `wbm-meta`, `wbm-3d`), IndexedDB (`watch3d-pictures`), and internal JS identifiers stay untouched.

To move the site to any new address (a renamed GitHub Pages repo or a custom domain):

1. Change the single `SITE_URL` line in `site/js/site.js`. (If you move to a custom domain *and* rename the repo, also update the fallback in `REPO_URL`.)
2. Run `node tools/embeds.mjs --pages` (regenerates all 522 pages' `og:url`, `og:image`, `twitter:image`, `<link rel="canonical">`, `site/benchmarks/index.html`'s repo link, and `site/404.html`; `site/js/benchmarks.js` imports `REPO_URL` directly from `site/js/site.js`). No OG `.webp` images need re-rendering.
3. Verify with `node tools/data.mjs --check && node tools/embeds.mjs --check`.

### Stand-in site (`tools/old-address.mjs`)

`tools/old-address.mjs` generates the static stand-in folder to push to the recreated `sporaktu/watch-buying-guide` repo:

- **522 real HTTP 200 pages** (home, `how-to-buy/`, `picks/`, `try-them-out/`, `brands/`, `map/`, `benchmarks/`, all 75 `watch/<id>/`, all 440 `brand/<slug>/`): each preserves its `<title>`, `<meta name="description">`, and Open Graph / Twitter tags with `og:url`, `og:image`, `twitter:image`, and `<link rel="canonical">` pointing at the new address, and forwards immediately via inline script (strict SHA-256 CSP) plus `<noscript><meta http-equiv="refresh" content="0;url=...">`, keeping `?query` (`?ref=`, `?wrist=`, `?compare=`, etc.) and `#hash` (including legacy single-page hashes like `#picks?f=chrono`).
- **`404.html`**: forwards any other path under `/watch-buying-guide/` to the matching path under the new address with query and hash preserved, stripping leading slashes to block open redirects.
- **`sw.js`**: replaces the old offline service worker, removes only entries under `/watch-buying-guide/` from `wbm-*` caches (deleting empty `wbm-*` caches while leaving other `sporaktu.github.io` sites and any `/grays-watch-box/` caches untouched), unregisters itself, and reloads open old-site tabs into the redirect page. The redirect script in every stand-in HTML page also unregisters any old `/watch-buying-guide/` service worker and clears its `wbm-*` entries before navigating away.
- **Old `og/*.webp` copies (489 files, ~10.7 MB; ~16 MB total stand-in folder)**: kept on purpose. Already-posted Discord embeds store the original `og:image` URL and re-fetch it when Discord's image proxy expires or a reader clicks "Open original". Keeping copies is 1.6% of GitHub Pages' 1 GB limit and guarantees old chat previews do not lose their image, while all newly unfurled old links pull fresh `og:image` URLs from the new address. Pass `--no-og` only if you intentionally want to omit them.
- **`.nojekyll` and `README.md`**: skips Jekyll so GitHub Pages deploys fast and verbatim, and points GitHub visitors to the renamed repository.

---

## 3. Cutover plan (exact ordered commands)

### Downtime window and how we keep it to seconds

Old links (`https://sporaktu.github.io/watch-buying-guide/...`) return `404` only between **renaming the repo** and **the stand-in Pages deployment going live**.

To keep that dead window as short as possible:
- Do all generation, verification, and git commits **before** renaming the repository (zero downtime during prep).
- Push the pre-committed 1-line `SITE_URL` update and push the pre-committed stand-in repo back-to-back within ~5 seconds of the rename.
- **Recommended (safest, ~30–90 seconds dead window):** wait until `https://sporaktu.github.io/grays-watch-box/og/home.webp` returns `200`, then turn on Pages for the stand-in repo (already pushed, `.nojekyll` skips Jekyll, deploys in ~20–45 s). Nobody and no Discord crawler is ever redirected to a `404` on the new URL.
- **Fastest parallel option (~20–45 seconds dead window):** enable Pages on the stand-in repo immediately after pushing it (Step 1.4), overlapping both Pages deployments. Small risk (~5–15 s) that the stand-in finishes before `grays-watch-box` and briefly forwards a visitor to a `404` on the new URL.
- Note: GitHub Pages serves `Cache-Control: max-age=600` (10 minutes). Warm edge caches may keep serving old pages briefly during the transition (cushioning popular URLs) and may take up to 10 minutes to age out on every POP.

### Phase 0 — Prepare locally (zero downtime)

Run from `/home/gray/Projects/watch-buying-guide` once the prep PR (`sporaktu/address-move`) has been reviewed and merged to `main`:

```sh
# 1. Make sure no other workers are actively pushing to origin, and sync main.
cd /home/gray/Projects/watch-buying-guide
git checkout main
git pull --ff-only origin main

# 2. Build and pre-commit the stand-in repository locally (NOT pushed yet).
STANDIN=/tmp/watch-buying-guide-standin
rm -rf "$STANDIN"
node tools/old-address.mjs \
  --from https://sporaktu.github.io/watch-buying-guide/ \
  --to https://sporaktu.github.io/grays-watch-box/ \
  --out "$STANDIN"
git -C "$STANDIN" init -b main
git -C "$STANDIN" add -A
git -C "$STANDIN" commit -m "Forward watch-buying-guide Pages URLs to grays-watch-box"

# 3. Make the ONE-LINE address change in the main repo and pre-commit locally (NOT pushed yet).
node -e "
  const fs = require('node:fs');
  const p = 'site/js/site.js';
  const s = fs.readFileSync(p, 'utf8').replace(
    'https://sporaktu.github.io/watch-buying-guide/',
    'https://sporaktu.github.io/grays-watch-box/'
  );
  fs.writeFileSync(p, s);
"
node tools/embeds.mjs --pages
node tools/data.mjs --check
node tools/embeds.mjs --check
git add site/js/site.js site/404.html site/index.html site/how-to-buy/index.html \
  site/picks/index.html site/try-them-out/index.html site/brands/index.html \
  site/map/index.html site/benchmarks/index.html site/watch site/brand
git commit -m "Move site address to https://sporaktu.github.io/grays-watch-box/"
```

Double-check `git diff HEAD~1 -- site/js/site.js site/404.html site/benchmarks/index.html` and `git status` before starting Phase 1.

### Phase 1 — Cutover (run straight through)

```sh
# 1. Rename the main repository (T = 0s).
gh repo rename grays-watch-box -R sporaktu/watch-buying-guide --yes

# 2. Immediately update origin BEFORE creating the stand-in repo
#    (updates all 51 local worktrees sharing /home/gray/Projects/watch-buying-guide/.git/config).
git -C /home/gray/Projects/watch-buying-guide remote set-url origin git@github.com:sporaktu/grays-watch-box.git

# 3. Push the pre-committed 1-line address commit to trigger pages.yml on grays-watch-box,
#    and update the repo's homepage metadata.
git -C /home/gray/Projects/watch-buying-guide push origin main
gh repo edit sporaktu/grays-watch-box --homepage https://sporaktu.github.io/grays-watch-box/

# 4. Create the stand-in repository under the old name and push the pre-committed stand-in files.
gh repo create sporaktu/watch-buying-guide \
  --public \
  --description "Redirect stand-in for https://sporaktu.github.io/grays-watch-box/ (repo moved to sporaktu/grays-watch-box)" \
  --homepage https://sporaktu.github.io/grays-watch-box/ \
  --disable-issues \
  --disable-wiki \
  --source /tmp/watch-buying-guide-standin \
  --remote origin \
  --push

# 5. Wait for grays-watch-box Pages deploy to finish and answer 200 (usually ~30-60s).
#    (Skip this wait only if you prefer the parallel option noted above.)
until [ "$(curl -s -o /dev/null -w '%{http_code}' "https://sporaktu.github.io/grays-watch-box/og/home.webp?cb=$(date +%s)")" = "200" ]; do
  echo "waiting for grays-watch-box Pages..."
  sleep 3
done

# 6. Enable GitHub Pages on the stand-in repo (branch main, root /, skips Jekyll via .nojekyll).
gh api -X POST repos/sporaktu/watch-buying-guide/pages \
  -f build_type=legacy \
  -f 'source[branch]=main' \
  -f 'source[path]=/'

# 7. Wait for the stand-in Pages deploy to answer 200, then enforce HTTPS.
until [ "$(curl -s -o /dev/null -w '%{http_code}' "https://sporaktu.github.io/watch-buying-guide/sw.js?cb=$(date +%s)")" = "200" ]; do
  echo "waiting for stand-in Pages..."
  sleep 3
done
gh api -X PUT repos/sporaktu/watch-buying-guide/pages -F https_enforced=true
```

Optional hygiene after Phase 1: check any standalone clones on other machines (`git remote -v`) and update `origin` to `git@github.com:sporaktu/grays-watch-box.git`.

---

## 4. How to verify the live cutover worked

Run these checks right after Phase 1 finishes (using `?cb=` to bypass any warm Fastly edge cache):

```sh
# 1. Pages API status on both repos (check html_url and https_enforced: true).
gh api repos/sporaktu/grays-watch-box/pages
gh api repos/sporaktu/watch-buying-guide/pages

# 2. New site answers 200 with canonical and og tags pointing to grays-watch-box.
curl -sS "https://sporaktu.github.io/grays-watch-box/watch/explorer/?cb=$(date +%s)" \
  | grep -E 'rel="canonical"|og:url|og:image|twitter:image'

# 3. Old site answers 200 (NOT 404 or 301) with preview tags and canonical pointing to grays-watch-box.
curl -sS -D - "https://sporaktu.github.io/watch-buying-guide/watch/explorer/?cb=$(date +%s)" \
  | head -n 35

# 4. Old OG preview image still answers 200 image/webp.
curl -sI "https://sporaktu.github.io/watch-buying-guide/og/watch/explorer.webp?cb=$(date +%s)" \
  | grep -iE '^HTTP/|content-type'

# 5. Old sw.js is the self-unregistering stand-in worker.
curl -sS "https://sporaktu.github.io/watch-buying-guide/sw.js?cb=$(date +%s)" | head -n 25

# 6. Unknown path on old site returns 404 with forwarding 404.html.
curl -sS -D - "https://sporaktu.github.io/watch-buying-guide/no-such-page/?cb=$(date +%s)" | head -n 25
```

Then verify manually in a real browser (and on a phone that previously visited or installed the old site):
1. Open `https://sporaktu.github.io/watch-buying-guide/watch/datejust-41-126300/?ref=126334-blue-jubilee#check` — confirm it lands on `https://sporaktu.github.io/grays-watch-box/watch/datejust-41-126300/?ref=126334-blue-jubilee#check`, loads the right watch/reference, and preserves saved `localStorage` preferences.
2. Open `https://sporaktu.github.io/watch-buying-guide/#picks?f=chrono` — confirm it lands on `https://sporaktu.github.io/grays-watch-box/picks/?f=chrono`.
3. In DevTools → Application on `https://sporaktu.github.io`, confirm no service worker remains registered for `/watch-buying-guide/` and only `/grays-watch-box/` has an active worker.
4. Paste one old link (e.g. `https://sporaktu.github.io/watch-buying-guide/watch/explorer/`) and one new link into a private Discord channel or iMessage thread and confirm the title, description, and 3D watch image render properly; check an older Discord message posted *before* the move to confirm its image still loads.

---

## 5. Rollback plan (exact commands to return to today's state)

### Note on `gh` token permissions

`gh repo delete` requires the `delete_repo` scope (the current token has `repo`, `read:org`, `gist`, `admin:public_key`, not `delete_repo`). Either run `gh auth refresh -h github.com -s delete_repo` first, or delete the stand-in `sporaktu/watch-buying-guide` repository in the GitHub web UI (**Settings → Danger Zone → Delete this repository**).

### Exact rollback steps

```sh
# 1. Delete the stand-in repository to free the name "watch-buying-guide".
#    (If gh reports missing delete_repo scope, run `gh auth refresh -h github.com -s delete_repo`
#     or delete sporaktu/watch-buying-guide in GitHub Settings -> Danger Zone.)
gh repo delete sporaktu/watch-buying-guide --yes

# 2. Rename the main repository back to watch-buying-guide.
gh repo rename watch-buying-guide -R sporaktu/grays-watch-box --yes

# 3. Point local origin back to watch-buying-guide (updates all 51 shared worktrees).
cd /home/gray/Projects/watch-buying-guide
git remote set-url origin git@github.com:sporaktu/watch-buying-guide.git

# 4. Revert the 1-line address-move commit on main and push so pages.yml redeploys
#    to https://sporaktu.github.io/watch-buying-guide/.
git checkout main
git pull --ff-only origin main
# Verify HEAD is the "Move site address to https://sporaktu.github.io/grays-watch-box/" commit:
git log -n 2 --oneline
git revert --no-edit HEAD
node tools/data.mjs --check
node tools/embeds.mjs --check
git push origin main

# 5. Restore repo homepage metadata and verify live Pages.
gh repo edit sporaktu/watch-buying-guide --homepage https://sporaktu.github.io/watch-buying-guide/
until [ "$(curl -s -o /dev/null -w '%{http_code}' "https://sporaktu.github.io/watch-buying-guide/index.html?cb=$(date +%s)")" = "200" ]; do
  sleep 3
done
gh api repos/sporaktu/watch-buying-guide/pages
curl -sS "https://sporaktu.github.io/watch-buying-guide/?cb=$(date +%s)" | grep -E 'rel="canonical"|og:url'
```

### What cannot be undone (or lingers after rollback)

- **Links already shared under `grays-watch-box`:** Any link to `https://sporaktu.github.io/grays-watch-box/...` shared during the cutover will return `404` once renamed back (GitHub does not redirect project Pages URLs on the rollback rename either), unless you publish a temporary reverse stand-in repo at `sporaktu/grays-watch-box`.
- **Platform preview caches:** Discord, iMessage, Slack, or search engines that crawled an old or new link *during* the cutover window keep their cached embed (including any transient `404` during the dead window) until their cache expires or the link is re-shared.
- **Unregistered service workers on visitors who visited during the cutover:** Visitors who hit the stand-in site had their `/watch-buying-guide/` service worker unregistered and their `wbm-*` caches cleared. On rollback, they will re-install `sw.js` automatically on their next online visit, but will not have offline access until then. (Their `localStorage` settings and `watch3d-pictures` IndexedDB stayed intact on `sporaktu.github.io` throughout.)
- **Any branches accidentally pushed to the stand-in repo before `origin` was updated:** Deleting the stand-in repo discards anything pushed there — confirm `git remote set-url` ran before creating the stand-in repo (or check `git ls-remote` on the stand-in repo before deleting it).
- **Local remote URLs on other machines:** Any separate clone updated to `grays-watch-box` during the cutover still redirects via GitHub back to `watch-buying-guide` (as long as no new `grays-watch-box` repo is created), though setting `origin` back to `watch-buying-guide` is cleaner.

---

## 6. What could not be proved locally without doing the real thing

Local tests (`tools/address-move-check.mjs`) verified the one-line cutover, custom-domain dry run, all 522 old addresses + `404.html` + `sw.js` + 489 old `og/*.webp` copies, Chromium and WebKit forwarding with query/hash and no-JS meta refresh, service-worker unregistration and cache cleanup (including same-origin coexistence), and the new site's own `app-check.mjs` and `guide-check.mjs` suites at `/grays-watch-box/`.

The following can only be observed on GitHub's live infrastructure during the real cutover:

1. **Exact GitHub Pages behavior in the seconds right after `gh repo rename`:** whether GitHub immediately serves the previous workflow artifact at `https://sporaktu.github.io/grays-watch-box/` or returns `404` until `pages.yml` finishes, and whether `build_type: workflow` + `https_enforced: true` stay active without re-saving Settings → Pages.
2. **Fastly CDN edge propagation time:** GitHub Pages sends `Cache-Control: max-age=600`, so some CDN edge caches may serve stale pre-cutover responses on `watch-buying-guide` for up to 10 minutes after the stand-in deploys.
3. **Live Discord and Apple iMessage (`LinkPresentation`) unfurlers:** local tests proved HTTP 200 status, exact HTML/OG/Twitter/canonical tags, and reachable `image/webp` `og:image` targets on both old and new addresses, but could not run Discord's or Apple's live crawlers against `127.0.0.1` — including Discord's proxy re-validation of already-posted embeds and how iMessage displays the subtitle when `og:url` points to the new address.
4. **Real iOS Safari Home Screen Web App and Android Chrome WebAPK:** local tests used headless Chromium and WPE WebKit on Linux, not a physical iPhone or Android device. On real iOS, a Home Screen PWA launched on `/watch-buying-guide/` that redirects out of scope to `/grays-watch-box/` is expected to open the new URL in iOS's in-app Safari view bar rather than staying trapped in the old standalone shell, until the user re-adds the new address to Home Screen.
5. **Orca workspace display metadata:** updating `origin` in `/home/gray/Projects/watch-buying-guide/.git/config` fixes git operations across all 51 worktrees, but the local directory path (`/home/gray/Projects/watch-buying-guide`) and Orca's UI repo label stay named `watch-buying-guide` unless separately renamed in Orca.
