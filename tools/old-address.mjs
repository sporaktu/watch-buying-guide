#!/usr/bin/env node
// Generates a small static stand-in site for the old GitHub Pages address after a repo rename,
// so every shared link, chat preview card, and installed offline copy keeps working.
//
// Outputs under --out:
//   index.html, <page>/index.html, watch/<id>/index.html, brand/<slug>/index.html
//       Real 200 HTML pages for every address in site/, keeping each page's title, description,
//       and Open Graph / Twitter tags (with og:url, og:image, twitter:image and rel=canonical
//       pointing at --to), forwarding immediately via script + meta refresh while keeping
//       ?query and #hash, and cleaning up any old service worker before leaving.
//   404.html
//       Forwards any other path under --from to the matching path under --to (same query/hash),
//       with open-redirect protection.
//   sw.js
//       Replaces the old offline service worker, removes cached files under the old address from
//       wbm-* caches (leaving other sites and any new-address caches untouched), unregisters itself,
//       and reloads any still-open old-site tabs into the redirect page.
//   og/**/*.webp, favicon.ico, favicon.svg, icons/apple-touch-icon.png
//       Copies of old preview pictures (~12 MB) so already-posted Discord/chat embeds that still
//       reference the old image URL do not break when their image proxy re-fetches (skip with --no-og).
//   .nojekyll, README.md
//       Disables Jekyll on GitHub Pages and points GitHub web visitors at the renamed repository.
//
// Usage:
//   node tools/old-address.mjs --to <new-base-url> --out <dir> [--from <old-base-url>] [--repo <new-repo-url>] [--site <dir>] [--no-og]
//
// Example:
//   node tools/old-address.mjs \
//     --from https://sporaktu.github.io/watch-buying-guide/ \
//     --to https://sporaktu.github.io/grays-watch-box/ \
//     --out /home/gray/Pictures/watch3d/address-move/stand-in

import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE_NAME, SITE_URL, REPO_URL } from '../site/js/site.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_SITE = path.join(ROOT, 'site');
const DEFAULT_FROM = 'https://sporaktu.github.io/watch-buying-guide/';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function usage(msg) {
  if (msg) console.error(`error: ${msg}\n`);
  console.error('usage: node tools/old-address.mjs --to <new-base-url> --out <dir> [--from <old-base-url>] [--repo <new-repo-url>] [--site <dir>] [--no-og]');
  process.exit(2);
}

function normBaseUrl(raw, label) {
  let u;
  try { u = new URL(raw); } catch { usage(`${label} must be a full http(s) URL, got ${JSON.stringify(raw)}`); }
  if (!/^https?:$/.test(u.protocol)) usage(`${label} must use http or https, got ${JSON.stringify(raw)}`);
  if (u.search || u.hash) usage(`${label} must not contain a query string or hash: ${JSON.stringify(raw)}`);
  if (!u.pathname.endsWith('/')) u.pathname += '/';
  return u.href;
}

function parseArgs(argv) {
  const opts = { from: DEFAULT_FROM, to: '', out: '', repo: '', site: DEFAULT_SITE, copyOg: true };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--from') opts.from = argv[++i] || '';
    else if (a === '--to') opts.to = argv[++i] || '';
    else if (a === '--out') opts.out = argv[++i] || '';
    else if (a === '--repo') opts.repo = argv[++i] || '';
    else if (a === '--site') opts.site = path.resolve(argv[++i] || '');
    else if (a === '--no-og') opts.copyOg = false;
    else if (a === '--help' || a === '-h') usage();
    else usage(`unknown option ${a}`);
  }
  if (!opts.to) usage('--to is required');
  if (!opts.out) usage('--out is required');
  opts.from = normBaseUrl(opts.from, '--from');
  opts.to = normBaseUrl(opts.to, '--to');
  if (opts.from === opts.to) usage('--from and --to must be different addresses');
  opts.out = path.resolve(opts.out);
  if (opts.out === ROOT || opts.out === opts.site || opts.out.startsWith(opts.site + path.sep)) {
    usage(`refusing to write stand-in site inside ${opts.site} or repository root`);
  }
  if (opts.repo) {
    opts.repo = normBaseUrl(opts.repo, '--repo');
  } else {
    const gh = /^https:\/\/([^/.]+)\.github\.io\/([^/]+)\/$/.exec(opts.to);
    opts.repo = gh ? `https://github.com/${gh[1]}/${gh[2]}/` : REPO_URL;
  }
  return opts;
}

// Identical inline script across all stand-in pages and 404.html so one strict CSP sha256 hash covers every file.
const FORWARD_SCRIPT = `(() => {
  const root = document.documentElement;
  const from = root.dataset.from || '/';
  const to = root.dataset.to;
  const canon = document.querySelector('link[rel="canonical"]');
  let dest;
  if (canon && canon.href) {
    dest = canon.href + location.search + location.hash;
  } else {
    let rel = location.pathname;
    if (rel.startsWith(from)) rel = rel.slice(from.length);
    else if (from.endsWith('/') && rel + '/' === from) rel = '';
    rel = rel.replace(/^\\/+/, '');
    dest = to + rel + location.search + location.hash;
  }
  const go = () => { location.replace(dest); };
  const sw = navigator.serviceWorker;
  if (!sw || !sw.getRegistrations) { go(); return; }
  const oldRoot = new URL(from, location.origin).href;
  const cleanup = (async () => {
    const regs = await sw.getRegistrations();
    const mine = regs.filter((r) => r.scope === oldRoot || r.scope.startsWith(oldRoot));
    if (!mine.length) return;
    if (typeof caches !== 'undefined') {
      for (const name of await caches.keys()) {
        if (!name.startsWith('wbm-')) continue;
        const c = await caches.open(name);
        const keys = await c.keys();
        await Promise.all(keys.filter((k) => k.url.startsWith(oldRoot)).map((k) => c.delete(k)));
        if ((await c.keys()).length === 0) await caches.delete(name);
      }
    }
    await Promise.all(mine.map((r) => r.unregister().catch(() => {})));
  })().catch(() => {});
  Promise.race([cleanup, new Promise((r) => setTimeout(r, 3500))]).then(go);
})();`;

const SCRIPT_HASH = createHash('sha256').update(FORWARD_SCRIPT).digest('base64');

const STANDIN_STYLE = 'body{margin:0;padding:2rem 1.25rem;background:#e7e7e2;color:#18181a;font:16px/1.55 system-ui,-apple-system,sans-serif}main{max-width:36rem;margin:10vh auto;padding:1.75rem 2rem;background:#fbfbf8;border:1.5px solid #18181a}h1{margin:0 0 .5rem;font-size:1.35rem;font-weight:600;letter-spacing:-.01em}p{margin:.5rem 0 0;color:#5d5d59}a{color:#24408e;word-break:break-all}';

function cspFor(toUrl) {
  const upgrade = toUrl.startsWith('https://') ? '; upgrade-insecure-requests' : '';
  return `default-src 'none'; script-src 'sha256-${SCRIPT_HASH}'; style-src 'unsafe-inline'; img-src 'self'; base-uri 'none'; form-action 'none'${upgrade}`;
}

function rewriteOgBlock(rawOg, { relDir, to, knownBases, siteDir, file }) {
  const newPageUrl = to + relDir;
  const lines = rawOg.split('\n').map((l) => l.trim()).filter(Boolean);
  const out = [];
  for (const line of lines) {
    if (/^<link\b[^>]*\brel="canonical"/i.test(line)) continue;
    if (/property="og:url"/.test(line)) {
      out.push(`<meta property="og:url" content="${esc(newPageUrl)}">`);
      continue;
    }
    const imgMatch = line.match(/^(<meta\s+(?:property="og:image"|name="twitter:image")\s+content=")([^"]+)(">)$/);
    if (imgMatch) {
      const origUrl = imgMatch[2];
      let relImg = null;
      for (const b of knownBases) {
        if (origUrl.startsWith(b)) { relImg = origUrl.slice(b.length); break; }
      }
      if (!relImg) {
        const m = origUrl.match(/\/(og\/[^"?#]+)$/);
        if (m) relImg = m[1];
      }
      if (!relImg || !existsSync(path.join(siteDir, relImg))) {
        throw new Error(`${file}: could not map image URL ${JSON.stringify(origUrl)} to a file under site/`);
      }
      out.push(`${imgMatch[1]}${esc(to + relImg)}${imgMatch[3]}`);
      continue;
    }
    out.push(line);
  }
  return out.join('\n');
}

function buildRedirectPage({ fromPath, to, relDir, titleTag, descTag, ogTagsBlock }) {
  const dest = to + relDir;
  const csp = cspFor(to);
  return `<!doctype html>
<html lang="en" data-from="${esc(fromPath)}" data-to="${esc(to)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${titleTag}
${descTag}
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta http-equiv="Content-Security-Policy" content="${esc(csp)}">
<link rel="canonical" href="${esc(dest)}">
${ogTagsBlock}
<script>${FORWARD_SCRIPT}</script>
<noscript><meta http-equiv="refresh" content="0;url=${esc(dest)}"></noscript>
<style>${STANDIN_STYLE}</style>
</head>
<body>
<main>
  <h1>${esc(SITE_NAME)} has moved</h1>
  <p>This page is now at <a id="dest" href="${esc(dest)}">${esc(dest)}</a>.</p>
</main>
</body>
</html>
`;
}

function build404Page({ fromPath, to }) {
  const csp = cspFor(to);
  return `<!doctype html>
<html lang="en" data-from="${esc(fromPath)}" data-to="${esc(to)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(SITE_NAME)} has moved</title>
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta http-equiv="Content-Security-Policy" content="${esc(csp)}">
<script>${FORWARD_SCRIPT}</script>
<noscript><meta http-equiv="refresh" content="0;url=${esc(to)}"></noscript>
<style>${STANDIN_STYLE}</style>
</head>
<body>
<main>
  <h1>${esc(SITE_NAME)} has moved</h1>
  <p>The site is now at <a id="dest" href="${esc(to)}">${esc(to)}</a>.</p>
</main>
</body>
</html>
`;
}

function buildStandinSw(toUrl) {
  return `// Stand-in service worker for the moved address.
// Replaces the old offline worker, deletes cached files under this old address from wbm-* caches
// (leaving other sites on the same origin and any caches for the new address untouched), unregisters
// itself, and navigates any still-open old-site tabs straight to the new address.
const OLD_ROOT = new URL('./', self.location).href;
const NEW_BASE = ${JSON.stringify(toUrl)};

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    await self.clients.claim();
    for (const name of await caches.keys()) {
      if (!name.startsWith('wbm-')) continue;
      const cache = await caches.open(name);
      const keys = await cache.keys();
      await Promise.all(keys.filter((k) => k.url.startsWith(OLD_ROOT)).map((k) => cache.delete(k)));
      if ((await cache.keys()).length === 0) await caches.delete(name);
    }
    const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    await self.registration.unregister();
    for (const client of clients) {
      if (client.url.startsWith(OLD_ROOT) && 'navigate' in client) {
        const rel = client.url.slice(OLD_ROOT.length).replace(/^\\/+/, '');
        client.navigate(NEW_BASE + rel).catch(() => client.navigate(client.url).catch(() => {}));
      }
    }
  })());
});
`;
}

function buildReadme({ from, to, repo }) {
  const ssh = repo.replace(/^https:\/\/github\.com\/([^/]+)\/([^/]+)\/$/, 'git@github.com:$1/$2.git');
  return `# ${SITE_NAME} has moved

This repository exists only to forward old GitHub Pages links from ${from} to ${to} and keep previously shared link previews working.

- **New live site:** ${to}
- **Main repository:** ${repo}

If you have an existing local clone or worktree whose \`origin\` remote still points here, point it at the renamed repository:

\`\`\`sh
git remote set-url origin ${ssh}
\`\`\`
`;
}

function cleanOutDir(dir) {
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
    return;
  }
  for (const entry of readdirSync(dir)) {
    if (entry === '.git') continue;   // keep an existing git repo intact if regenerating
    rmSync(path.join(dir, entry), { recursive: true, force: true });
  }
}

function collectPages(siteDir) {
  const pages = readdirSync(siteDir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && e.name === 'index.html')
    .map((e) => path.relative(siteDir, path.join(e.parentPath, e.name)).split(path.sep).join('/'))
    .filter((f) => !f.startsWith('watch3d/') && !f.startsWith('img/'))
    .sort();
  // If a sitemap.xml exists, verify every page URL in it is covered.
  const sitemapPath = path.join(siteDir, 'sitemap.xml');
  if (existsSync(sitemapPath)) {
    const xml = readFileSync(sitemapPath, 'utf8');
    const seen = new Set(pages.map((f) => f.slice(0, -'index.html'.length)));
    for (const [, loc] of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
      const m = loc.match(/^https?:\/\/[^/]+\/[^/]+\/(.*)$/);
      const rel = m ? m[1].replace(/index\.html$/, '') : '';
      if (rel && !seen.has(rel.endsWith('/') ? rel : rel + '/')) {
        throw new Error(`site/sitemap.xml lists ${loc}, which has no matching index.html in site/`);
      }
    }
  }
  return pages;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const fromPath = new URL(opts.from).pathname;
  const knownBases = [...new Set([opts.from, SITE_URL, opts.to])];
  const pages = collectPages(opts.site);
  if (!pages.length) throw new Error(`no index.html pages found in ${opts.site}`);

  cleanOutDir(opts.out);

  let watches = 0, brands = 0, topPages = 0;
  for (const relFile of pages) {
    const relDir = relFile === 'index.html' ? '' : relFile.slice(0, -'index.html'.length);
    const html = readFileSync(path.join(opts.site, relFile), 'utf8');
    const titleMatch = html.match(/<title>[^<]*<\/title>/);
    const descMatch = html.match(/<meta name="description" content="[^"]*">/);
    const ogMatch = html.match(/<!-- og:start -->\s*([\s\S]*?)\s*<!-- og:end -->/);
    if (!titleMatch || !descMatch || !ogMatch) {
      throw new Error(`site/${relFile}: missing <title>, <meta name="description">, or <!-- og:start --> block`);
    }
    const ogTagsBlock = rewriteOgBlock(ogMatch[1], {
      relDir,
      to: opts.to,
      knownBases,
      siteDir: opts.site,
      file: `site/${relFile}`,
    });
    const outHtml = buildRedirectPage({
      fromPath,
      to: opts.to,
      relDir,
      titleTag: titleMatch[0],
      descTag: descMatch[0],
      ogTagsBlock,
    });
    const outPath = path.join(opts.out, relFile);
    mkdirSync(path.dirname(outPath), { recursive: true });
    writeFileSync(outPath, outHtml);
    if (relDir.startsWith('watch/')) watches++;
    else if (relDir.startsWith('brand/')) brands++;
    else topPages++;
  }

  writeFileSync(path.join(opts.out, '404.html'), build404Page({ fromPath, to: opts.to }));
  writeFileSync(path.join(opts.out, 'sw.js'), buildStandinSw(opts.to));
  writeFileSync(path.join(opts.out, '.nojekyll'), '');
  writeFileSync(path.join(opts.out, 'README.md'), buildReadme({ from: opts.from, to: opts.to, repo: opts.repo }));

  // Copy old OG preview pictures (and icons) so already-shared chat embeds referencing old image URLs keep loading.
  let copiedOg = 0, copiedOgBytes = 0;
  if (opts.copyOg) {
    const ogSrc = path.join(opts.site, 'og');
    for (const e of readdirSync(ogSrc, { recursive: true, withFileTypes: true })) {
      if (!e.isFile() || !e.name.endsWith('.webp')) continue;
      const src = path.join(e.parentPath, e.name);
      const rel = path.relative(opts.site, src);
      const dst = path.join(opts.out, rel);
      mkdirSync(path.dirname(dst), { recursive: true });
      copyFileSync(src, dst);
      copiedOg++;
      copiedOgBytes += readFileSync(src).length;
    }
    for (const icon of ['favicon.ico', 'favicon.svg', 'icons/apple-touch-icon.png']) {
      const src = path.join(opts.site, icon);
      if (!existsSync(src)) continue;
      const dst = path.join(opts.out, icon);
      mkdirSync(path.dirname(dst), { recursive: true });
      copyFileSync(src, dst);
    }
  }

  console.log(
    `wrote stand-in site to ${opts.out}\n`
    + `  from:  ${opts.from}\n`
    + `  to:    ${opts.to}\n`
    + `  pages: ${pages.length} (${topPages} top/section, ${watches} watch, ${brands} brand) + 404.html + sw.js\n`
    + `  media: ${opts.copyOg ? `${copiedOg} og/*.webp (${(copiedOgBytes / (1024 * 1024)).toFixed(1)} MB) + favicons` : 'skipped (--no-og)'}`
  );
}

main();
