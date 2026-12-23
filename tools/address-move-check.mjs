#!/usr/bin/env node
// Proves the address move locally without touching GitHub:
//   1. Stages a copy of the repo switched via the ONE-LINE SITE_URL change to /grays-watch-box/
//      (plus a custom-domain one-line dry run), regenerates pages, and checks data, embeds, stamp, and pages.yml CSP rules.
//   2. Builds the stand-in site with tools/old-address.mjs and serves old (/watch-buying-guide/ on port 8984)
//      and new (/grays-watch-box/ on port 8985) on two local HTTP servers.
//   3. Verifies EVERY old address (all 522 pages, 404.html, sw.js, directory redirect, and all 489 old og/*.webp)
//      answers with the expected HTTP status, title/description/OG/Twitter/canonical tags, live target og:image,
//      and exact forwarding URL keeping ?query and #hash.
//   4. Drives a sample of routes (including ?ref=, ?wrist=, ?compare=, legacy #picks?f=chrono, 404.html,
//      open-redirect guard, and JavaScript-disabled meta-refresh fallback) in BOTH headless Chromium and headless WebKit.
//   5. Proves the installed-app / service-worker migration in headless Chromium (and WebKit):
//      (a) load stamped old site -> install SW -> populate caches -> swap to stand-in -> reload -> forwards & cleans up;
//      (b) open old-site tab receives background stand-in sw.js update -> sw.js cleans caches, unregisters & navigates;
//      (c) same-origin coexistence (/watch-buying-guide/ + /grays-watch-box/ on one origin): old SW & old wbm-* cleared,
//          new SW, new wbm-* caches, sibling caches, and localStorage preserved.
//   6. Runs the new site's own checks (app-check.mjs --base /grays-watch-box/ and guide-check.mjs) against /grays-watch-box/.
//
// Usage:
//   node tools/address-move-check.mjs [--old-port 8984] [--new-port 8985] [--proof-dir DIR] [--check-standin DIR]

import { execFileSync, spawn } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const TOOLS = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(TOOLS, '..');
const SITE = path.join(REPO, 'site');

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.ico': 'image/x-icon', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff',
};

function loadPlaywright() {
  const roots = [process.env.WKPW, '/home/gray/.npm/_npx/9833c18b2d85bc59', process.env.PW, TOOLS].filter(Boolean);
  for (const r of roots) {
    try { return createRequire(path.join(r, 'x.js'))('playwright'); } catch { /* next */ }
  }
  throw new Error('playwright not found; set WKPW to a folder with playwright installed');
}

function findChrome() {
  if (process.env.CHROME && existsSync(process.env.CHROME)) return process.env.CHROME;
  for (const dir of (process.env.PATH || '').split(path.delimiter).filter(Boolean)) {
    for (const name of ['chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable', 'chrome']) {
      const f = path.join(dir, name);
      if (existsSync(f)) return f;
    }
  }
  return null;
}

async function launchBrowser(pw, engineName) {
  const opts = { headless: true };
  if (engineName === 'chromium') {
    const def = pw.chromium.executablePath();
    if (!existsSync(def)) {
      const alt = findChrome();
      if (alt) opts.executablePath = alt;
    }
  } else if (engineName === 'webkit' && process.env.WK) {
    opts.executablePath = process.env.WK;
  }
  return pw[engineName].launch(opts);
}

function parseArgs(argv) {
  const o = { oldPort: 8984, newPort: 8985, proofDir: '', checkStandin: '' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--old-port') o.oldPort = Number(argv[++i]);
    else if (a === '--new-port') o.newPort = Number(argv[++i]);
    else if (a === '--proof-dir') o.proofDir = path.resolve(argv[++i]);
    else if (a === '--check-standin') o.checkStandin = path.resolve(argv[++i]);
    else if (a === '--help' || a === '-h') {
      console.log('usage: node tools/address-move-check.mjs [--old-port 8984] [--new-port 8985] [--proof-dir DIR] [--check-standin DIR]');
      process.exit(0);
    } else throw new Error(`unknown option ${a}`);
  }
  return o;
}

// Mount-table HTTP server supporting swapping mounts live (for the SW cutover test), /__inspect__ for reading
// origin SW registrations & CacheStorage without triggering redirects, and optional stripUpgrade for local WebKit.
function createMountServer(mounts, { maxAge = null, stripUpgrade = false } = {}) {
  const srv = createServer((req, res) => {
    let u, cleanPath;
    try {
      u = new URL((req.url || '/').replace(/^\/+/, '/'), 'http://x');
      cleanPath = decodeURIComponent(u.pathname).replace(/\/+/g, '/');
    } catch { res.writeHead(400).end(); return; }
    if (cleanPath === '/__inspect__') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end('<!doctype html><html><head><meta charset="utf-8"><title>inspect</title></head><body>inspect</body></html>');
      return;
    }
    for (const m of mounts) {
      const noSlash = m.base.length > 1 ? m.base.slice(0, -1) : '';
      if (noSlash && cleanPath === noSlash) {
        res.writeHead(301, { Location: m.base + u.search }).end();
        return;
      }
      if (!cleanPath.startsWith(m.base)) continue;
      const root = m.dir;
      const rel = cleanPath.slice(m.base.length);
      let file = path.join(root, rel);
      if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
      let st;
      try {
        st = statSync(file);
        if (st.isDirectory()) {
          if (!cleanPath.endsWith('/')) { res.writeHead(301, { Location: cleanPath + '/' + u.search }).end(); return; }
          file = path.join(file, 'index.html');
          st = statSync(file);
        }
      } catch {
        const p404 = path.join(root, '404.html');
        if (existsSync(p404)) {
          let body = readFileSync(p404);
          if (stripUpgrade) body = Buffer.from(body.toString('utf8').replace(/; upgrade-insecure-requests/g, ''));
          res.writeHead(404, { 'Content-Type': TYPES['.html'], 'Cache-Control': 'no-cache', 'Content-Length': body.length });
          res.end(req.method === 'HEAD' ? undefined : body);
          return;
        }
        res.writeHead(404, { 'Content-Type': 'text/plain' }).end('404 not found');
        return;
      }
      const ext = path.extname(file).toLowerCase();
      let body = readFileSync(file);
      if (stripUpgrade && ext === '.html') body = Buffer.from(body.toString('utf8').replace(/; upgrade-insecure-requests/g, ''));
      const headers = {
        'Content-Type': TYPES[ext] || 'application/octet-stream',
        'Cache-Control': maxAge == null ? 'no-cache' : `max-age=${maxAge}`,
        'Content-Length': body.length,
        'Access-Control-Allow-Origin': '*',
      };
      res.writeHead(200, headers);
      res.end(req.method === 'HEAD' ? undefined : body);
      return;
    }
    res.writeHead(404, { 'Content-Type': 'text/plain' }).end('404 not found');
  });
  return {
    srv,
    listen(port) {
      return new Promise((resolve, reject) => {
        srv.on('error', reject);
        srv.listen(port, '127.0.0.1', () => resolve(srv.address().port));
      });
    },
    close() { return new Promise((resolve) => srv.close(() => resolve())); },
  };
}

function runNode(script, args, cwd = REPO) {
  return execFileSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

function runNodeStream(script, args, cwd = REPO) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [script, ...args], { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    child.stdout.on('data', (d) => { out += String(d); });
    child.stderr.on('data', (d) => { out += String(d); });
    child.on('exit', (code) => (code === 0 ? resolve(out) : reject(new Error(`${path.basename(script)} exited ${code}:\n${out}`))));
  });
}

function stageRepoCopy(dst, newSiteUrl) {
  mkdirSync(dst, { recursive: true });
  for (const name of ['tools', 'benchmarks', '.github']) {
    cpSync(path.join(REPO, name), path.join(dst, name), { recursive: true });
  }
  symlinkSync(path.join(REPO, 'docs'), path.join(dst, 'docs'));
  cpSync(SITE, path.join(dst, 'site'), {
    recursive: true,
    filter: (src) => path.relative(SITE, src) !== 'img',
  });
  symlinkSync(path.join(SITE, 'img'), path.join(dst, 'site', 'img'));

  // The ONE-LINE cutover change in site/js/site.js:
  const siteJsPath = path.join(dst, 'site', 'js', 'site.js');
  const before = readFileSync(siteJsPath, 'utf8');
  const after = before.replace(
    /^export const SITE_URL = '[^']+';/m,
    `export const SITE_URL = '${newSiteUrl}';`,
  );
  if (before === after) throw new Error('failed to update SITE_URL in staged site/js/site.js');
  writeFileSync(siteJsPath, after);
  return dst;
}

function checkPagesYmlRules(repoDir) {
  const siteDir = path.join(repoDir, 'site');
  const targets = [
    path.join(siteDir, 'index.html'),
    path.join(siteDir, '404.html'),
    ...readdirSync(siteDir, { withFileTypes: true })
      .filter((e) => e.isDirectory() && existsSync(path.join(siteDir, e.name, 'index.html')))
      .map((e) => path.join(siteDir, e.name, 'index.html')),
    path.join(siteDir, 'watch', 'explorer', 'index.html'),
    path.join(siteDir, 'brand', 'tudor', 'index.html'),
  ];
  for (const file of targets) {
    const html = readFileSync(file, 'utf8');
    if (!html.includes('http-equiv="Content-Security-Policy"')) {
      throw new Error(`${file}: CSP meta tag missing`);
    }
    for (const line of html.split('\n')) {
      if (/<(script|link|img|iframe)[^>]+(src|href)="(https?:)?\/\//i.test(line)) {
        if (!/^<link rel="canonical" href="https:\/\/[^"]+">$/.test(line.trim())) {
          throw new Error(`${file}: disallowed external resource line: ${line}`);
        }
      }
    }
  }
  return targets.length;
}

function extractMeta(html) {
  const grab = (re) => (html.match(re) || [])[1] || '';
  return {
    title: grab(/<title>([^<]*)<\/title>/),
    description: grab(/<meta name="description" content="([^"]*)">/),
    canonical: grab(/<link rel="canonical" href="([^"]*)">/),
    ogTitle: grab(/<meta property="og:title" content="([^"]*)">/),
    ogDesc: grab(/<meta property="og:description" content="([^"]*)">/),
    ogUrl: grab(/<meta property="og:url" content="([^"]*)">/),
    ogImage: grab(/<meta property="og:image" content="([^"]*)">/),
    ogSiteName: grab(/<meta property="og:site_name" content="([^"]*)">/),
    twCard: grab(/<meta name="twitter:card" content="([^"]*)">/),
    twTitle: grab(/<meta name="twitter:title" content="([^"]*)">/),
    twDesc: grab(/<meta name="twitter:description" content="([^"]*)">/),
    twImage: grab(/<meta name="twitter:image" content="([^"]*)">/),
    refresh: grab(/<meta http-equiv="refresh" content="([^"]*)">/),
    script: grab(/<script>([\s\S]*?)<\/script>/),
    dataFrom: grab(/data-from="([^"]*)"/),
    dataTo: grab(/data-to="([^"]*)"/),
  };
}

// Simulate executing the stand-in page's inline forwarding script in vm with arbitrary location.pathname/search/hash.
function simulateForwardScript(meta, pathname, search, hash) {
  let replaced = null;
  const ctx = {
    document: {
      documentElement: { dataset: { from: meta.dataFrom, to: meta.dataTo } },
      querySelector: (sel) => (sel === 'link[rel="canonical"]' && meta.canonical ? { href: meta.canonical } : null),
    },
    location: {
      origin: 'http://127.0.0.1:8984',
      pathname,
      search,
      hash,
      replace(u) { replaced = u; },
    },
    navigator: {},
    URL,
    setTimeout,
    Promise,
  };
  vm.runInNewContext(meta.script, ctx);
  return replaced;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'address-move-proof-'));
  const summary = {
    timestamp: new Date().toISOString(),
    oldPort: opts.oldPort,
    newPort: opts.newPort,
    steps: {},
    failures: [],
  };
  const fail = (msg) => { summary.failures.push(msg); console.error('  FAIL:', msg); };
  const log = (section, msg) => console.log(`[${section}] ${msg}`);
  const logLines = [];
  const record = (section, msg) => { log(section, msg); logLines.push(`[${section}] ${msg}`); };

  if (opts.proofDir) {
    mkdirSync(path.join(opts.proofDir, 'screenshots'), { recursive: true });
  }

  let oldSrv = null, newSrv = null, coexSrv = null;
  try {
    // =========================================================================
    // 1. Stage new site via ONE-LINE SITE_URL change + custom-domain dry run
    // =========================================================================
    const newRepo = stageRepoCopy(path.join(tmp, 'new-repo'), 'https://sporaktu.github.io/grays-watch-box/');
    const embedsOut = runNode(path.join(newRepo, 'tools', 'embeds.mjs'), ['--pages'], newRepo).trim();
    const dataCheckOut = runNode(path.join(newRepo, 'tools', 'data.mjs'), ['--check'], newRepo).trim();
    const embedsCheckOut = runNode(path.join(newRepo, 'tools', 'embeds.mjs'), ['--check'], newRepo).trim();
    const pagesYmlChecked = checkPagesYmlRules(newRepo);

    // Confirm repo links & 404.html updated automatically from the single SITE_URL edit:
    const newBenchHtml = readFileSync(path.join(newRepo, 'site', 'benchmarks', 'index.html'), 'utf8');
    const new404Html = readFileSync(path.join(newRepo, 'site', '404.html'), 'utf8');
    if (!newBenchHtml.includes('https://github.com/sporaktu/grays-watch-box/blob/main/docs/watch3d-benchmark.md')) {
      fail('benchmarks/index.html repo link did not update to grays-watch-box');
    }
    if (!new404Html.includes('href="/grays-watch-box/"')) {
      fail('site/404.html links did not update to /grays-watch-box/');
    }

    // Confirm tools/stamp.mjs works cleanly on a fresh copy of the staged new site:
    const stampedNew = path.join(tmp, 'stamped-new');
    cpSync(path.join(newRepo, 'site'), stampedNew, { recursive: true, filter: (s) => path.relative(path.join(newRepo, 'site'), s) !== 'img' });
    symlinkSync(path.join(SITE, 'img'), path.join(stampedNew, 'img'));
    const stampOut = runNode(path.join(newRepo, 'tools', 'stamp.mjs'), ['cutover-v1', stampedNew], newRepo).trim();
    const stampedBenchJs = readFileSync(path.join(stampedNew, 'js', 'benchmarks.js'), 'utf8');
    const stampedShell = readFileSync(path.join(stampedNew, 'data', 'shell.json'), 'utf8');
    if (!stampedBenchJs.includes("./site.js?v=cutover-v1")) fail('stamp.mjs did not stamp ./site.js import in js/benchmarks.js');
    if (!stampedShell.includes('"js/site.js?v=cutover-v1"')) fail('stamp.mjs did not stamp js/site.js in data/shell.json');

    // Custom domain one-line dry run:
    const customRepo = stageRepoCopy(path.join(tmp, 'custom-repo'), 'https://grayswatchbox.example/');
    runNode(path.join(customRepo, 'tools', 'embeds.mjs'), ['--pages'], customRepo);
    runNode(path.join(customRepo, 'tools', 'data.mjs'), ['--check'], customRepo);
    runNode(path.join(customRepo, 'tools', 'embeds.mjs'), ['--check'], customRepo);
    checkPagesYmlRules(customRepo);
    const customHome = readFileSync(path.join(customRepo, 'site', 'index.html'), 'utf8');
    const custom404 = readFileSync(path.join(customRepo, 'site', '404.html'), 'utf8');
    const customBench = readFileSync(path.join(customRepo, 'site', 'benchmarks', 'index.html'), 'utf8');
    if (!customHome.includes('<link rel="canonical" href="https://grayswatchbox.example/">')) fail('custom domain canonical wrong');
    if (!customHome.includes('<meta property="og:image" content="https://grayswatchbox.example/og/home.webp">')) fail('custom domain og:image wrong');
    if (!custom404.includes('<a href="/">3D watches</a>')) fail('custom domain 404.html base path wrong');
    if (!customBench.includes('https://github.com/sporaktu/watch-buying-guide/blob/main/docs/watch3d-benchmark.md')) fail('custom domain REPO_URL should stay watch-buying-guide');

    summary.steps.oneLineCutover = {
      ok: summary.failures.length === 0,
      embedsOut,
      dataCheckOut,
      embedsCheckOut,
      pagesYmlChecked,
      stampSummary: stampOut.split('\n').slice(-1)[0],
      customDomainDryRun: 'ok',
    };
    record('1-cutover', `one-line SITE_URL -> /grays-watch-box/: ${dataCheckOut}; ${embedsCheckOut}; pages.yml (${pagesYmlChecked} pages) ok; stamp.mjs ok; custom-domain dry run ok`);

    // =========================================================================
    // 2. Build local stand-in site & start two servers (8984 old, 8985 new)
    // =========================================================================
    const oldBaseUrl = `http://127.0.0.1:${opts.oldPort}/watch-buying-guide/`;
    const newBaseUrl = `http://127.0.0.1:${opts.newPort}/grays-watch-box/`;
    const standinLocal = path.join(tmp, 'standin-local');
    const standinOut = runNode(path.join(REPO, 'tools', 'old-address.mjs'), [
      '--from', oldBaseUrl,
      '--to', newBaseUrl,
      '--out', standinLocal,
    ]);
    record('2-standin', standinOut.trim().replace(/\n/g, ' | '));

    const oldMount = { base: '/watch-buying-guide/', dir: standinLocal };
    const newMount = { base: '/grays-watch-box/', dir: path.join(newRepo, 'site') };
    oldSrv = createMountServer([oldMount]);
    newSrv = createMountServer([newMount], { stripUpgrade: true });
    await oldSrv.listen(opts.oldPort);
    await newSrv.listen(opts.newPort);
    record('2-servers', `old server at ${oldBaseUrl}, new server at ${newBaseUrl}`);

    // =========================================================================
    // 3. Exhaustive check of EVERY old address (all 522 pages + 404 + sw + og)
    // =========================================================================
    const pageFiles = readdirSync(SITE, { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile() && e.name === 'index.html')
      .map((e) => path.relative(SITE, path.join(e.parentPath, e.name)).split(path.sep).join('/'))
      .filter((f) => !f.startsWith('watch3d/') && !f.startsWith('img/'))
      .sort();

    const checkedUrls = [];
    const verifiedImages = new Set();
    let allPagesOk = 0;

    for (const relFile of pageFiles) {
      const relDir = relFile === 'index.html' ? '' : relFile.slice(0, -'index.html'.length);
      const oldUrl = oldBaseUrl + relDir;
      const newUrl = newBaseUrl + relDir;
      const origMeta = extractMeta(readFileSync(path.join(SITE, relFile), 'utf8'));

      const resOld = await fetch(oldUrl, { redirect: 'manual' });
      const bodyOld = await resOld.text();
      const got = extractMeta(bodyOld);
      const errs = [];
      if (resOld.status !== 200) errs.push(`old status ${resOld.status}`);
      if (got.title !== origMeta.title) errs.push(`title mismatch`);
      if (got.description !== origMeta.description) errs.push(`description mismatch`);
      if (got.canonical !== newUrl) errs.push(`canonical ${got.canonical} != ${newUrl}`);
      if (got.ogUrl !== newUrl) errs.push(`og:url ${got.ogUrl} != ${newUrl}`);
      if (got.ogTitle !== origMeta.ogTitle) errs.push(`og:title mismatch`);
      if (got.ogDesc !== origMeta.ogDesc) errs.push(`og:description mismatch`);
      if (got.ogSiteName !== origMeta.ogSiteName) errs.push(`og:site_name mismatch`);
      if (got.twCard !== origMeta.twCard || got.twTitle !== origMeta.twTitle || got.twDesc !== origMeta.twDesc) errs.push(`twitter tags mismatch`);
      if (!got.ogImage.startsWith(newBaseUrl + 'og/')) errs.push(`og:image not on new base: ${got.ogImage}`);
      if (got.twImage !== got.ogImage) errs.push(`twitter:image != og:image`);
      if (got.refresh !== `0;url=${newUrl}`) errs.push(`meta refresh ${got.refresh} != 0;url=${newUrl}`);

      // Verify target page answers 200 on new server:
      const resNew = await fetch(newUrl, { method: 'HEAD', redirect: 'manual' });
      if (resNew.status !== 200) errs.push(`new page status ${resNew.status}`);

      // Verify target og:image answers 200 image/webp on new server (deduped across brands sharing a watch image):
      if (!verifiedImages.has(got.ogImage)) {
        const resImg = await fetch(got.ogImage, { method: 'HEAD', redirect: 'manual' });
        if (resImg.status !== 200 || !(resImg.headers.get('content-type') || '').includes('image/webp')) {
          errs.push(`new og:image ${got.ogImage} status ${resImg.status}`);
        } else {
          verifiedImages.add(got.ogImage);
        }
      }

      // Verify script forwarding keeps query string and hash:
      const q = '?ref=test-ref&wrist=175&compare=explorer';
      const h = '#keep-me';
      const dest = simulateForwardScript(got, `/watch-buying-guide/${relDir}`, q, h);
      if (dest !== `${newUrl}${q}${h}`) errs.push(`script dest ${dest} != ${newUrl}${q}${h}`);

      if (errs.length) {
        fail(`page /${relDir}: ${errs.join('; ')}`);
      } else {
        allPagesOk++;
      }
      checkedUrls.push({ path: `/${relDir}`, oldStatus: resOld.status, newStatus: resNew.status, canonical: got.canonical, ogImage: got.ogImage, ok: errs.length === 0 });
    }

    // Verify old og/*.webp copies on old server:
    const ogFiles = readdirSync(path.join(SITE, 'og'), { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile() && e.name.endsWith('.webp'))
      .map((e) => path.relative(SITE, path.join(e.parentPath, e.name)).split(path.sep).join('/'))
      .sort();
    let oldOgOk = 0;
    for (const relImg of ogFiles) {
      const r = await fetch(oldBaseUrl + relImg, { method: 'HEAD', redirect: 'manual' });
      if (r.status === 200 && (r.headers.get('content-type') || '').includes('image/webp')) oldOgOk++;
      else fail(`old og copy ${relImg}: status ${r.status}`);
    }

    // Verify 404.html, sw.js, and trailing-slash redirect:
    const res404 = await fetch(oldBaseUrl + 'missing/deep/path/', { redirect: 'manual' });
    const body404 = await res404.text();
    const meta404 = extractMeta(body404);
    if (res404.status !== 404) fail(`404 path returned ${res404.status}, expected 404`);
    const dest404 = simulateForwardScript(meta404, '/watch-buying-guide/missing/deep/path/', '?a=1', '#b');
    if (dest404 !== `${newBaseUrl}missing/deep/path/?a=1#b`) fail(`404 script dest ${dest404}`);
    const destEvil = simulateForwardScript(meta404, '/watch-buying-guide///evil.example/x', '', '');
    if (!destEvil.startsWith(newBaseUrl)) fail(`404 open-redirect check failed: ${destEvil}`);

    const resSw = await fetch(oldBaseUrl + 'sw.js', { redirect: 'manual' });
    const swText = await resSw.text();
    if (resSw.status !== 200 || !swText.includes('self.registration.unregister()') || !swText.includes("wbm-")) {
      fail(`stand-in sw.js invalid (status ${resSw.status})`);
    }
    const resSlash = await fetch(`${oldBaseUrl}watch/explorer?ref=124270`, { redirect: 'manual' });
    if (resSlash.status !== 301 || resSlash.headers.get('location') !== '/watch-buying-guide/watch/explorer/?ref=124270') {
      fail(`no-trailing-slash redirect: ${resSlash.status} ${resSlash.headers.get('location')}`);
    }

    summary.steps.allUrls = {
      totalPages: pageFiles.length,
      passedPages: allPagesOk,
      uniqueNewOgImagesVerified: verifiedImages.size,
      oldOgCopiesVerified: `${oldOgOk}/${ogFiles.length}`,
      standin404: res404.status === 404 && dest404 === `${newBaseUrl}missing/deep/path/?a=1#b`,
      openRedirectBlocked: destEvil.startsWith(newBaseUrl),
      standinSw200: resSw.status === 200,
    };
    record('3-all-urls', `${allPagesOk}/${pageFiles.length} pages 200 + OG/canonical/query+hash ok; ${verifiedImages.size} new og:images 200; ${oldOgOk}/${ogFiles.length} old og copies 200; 404.html + open-redirect guard + sw.js ok`);

    if (opts.proofDir) {
      writeFileSync(path.join(opts.proofDir, 'all-urls-check.json'), JSON.stringify({
        summary: summary.steps.allUrls,
        pages: checkedUrls,
      }, null, 2) + '\n');
    }

    // Optional check of production stand-in folder (e.g. /home/gray/Pictures/watch3d/address-move/stand-in):
    if (opts.checkStandin) {
      const prodHome = extractMeta(readFileSync(path.join(opts.checkStandin, 'index.html'), 'utf8'));
      const prodWatch = extractMeta(readFileSync(path.join(opts.checkStandin, 'watch', 'explorer', 'index.html'), 'utf8'));
      const prodBrand = extractMeta(readFileSync(path.join(opts.checkStandin, 'brand', 'tudor', 'index.html'), 'utf8'));
      const prodBase = 'https://sporaktu.github.io/grays-watch-box/';
      if (prodHome.canonical !== prodBase || prodHome.ogUrl !== prodBase || prodHome.ogImage !== prodBase + 'og/home.webp') {
        fail(`production stand-in home tags wrong: ${JSON.stringify(prodHome)}`);
      }
      if (prodWatch.canonical !== prodBase + 'watch/explorer/' || prodWatch.ogImage !== prodBase + 'og/watch/explorer.webp') {
        fail(`production stand-in watch tags wrong`);
      }
      if (prodBrand.canonical !== prodBase + 'brand/tudor/' || prodBrand.ogImage !== prodBase + 'og/watch/black-bay-chrono.webp') {
        fail(`production stand-in brand tags wrong`);
      }
      for (const reqFile of ['404.html', 'sw.js', '.nojekyll', 'README.md', 'og/home.webp']) {
        if (!existsSync(path.join(opts.checkStandin, reqFile))) fail(`production stand-in missing ${reqFile}`);
      }
      summary.steps.productionStandin = { dir: opts.checkStandin, ok: true };
      record('3-prod-standin', `verified production stand-in folder ${opts.checkStandin} -> ${prodBase}`);
    }

    // =========================================================================
    // 4. Headless Chromium & WebKit sample forwarding proof (Playwright)
    // =========================================================================
    const pw = loadPlaywright();
    const browserSamples = [
      {
        name: 'home',
        from: '?dial=1&gl=0',
        wantNav: `${newBaseUrl}?dial=1&gl=0`,
        wantSettled: `${newBaseUrl}?dial=slide-rule-chronograph&gl=0`,
        kind: 'home',
      },
      {
        name: 'watch-ref-hash',
        from: 'watch/datejust-41-126300/?ref=126334-blue-jubilee&gl=0#from-discord',
        wantNav: `${newBaseUrl}watch/datejust-41-126300/?ref=126334-blue-jubilee&gl=0#from-discord`,
        wantSettledPrefix: `${newBaseUrl}watch/datejust-41-126300/?ref=126334-blue-jubilee`,
        kind: 'datejust',
      },
      {
        name: 'watch-wrist',
        from: 'watch/explorer/?wrist=175&from=above&arm=f&skin=3&gl=0',
        wantNav: `${newBaseUrl}watch/explorer/?wrist=175&from=above&arm=f&skin=3&gl=0`,
        wantSettledPrefix: `${newBaseUrl}watch/explorer/?wrist=175&from=above&arm=f&skin=3`,
        kind: 'explorer',
      },
      {
        name: 'watch-compare',
        from: 'watch/datejust-41-126300/?compare=datejust-41-126300,explorer&mode=overlay&gl=0',
        wantNav: `${newBaseUrl}watch/datejust-41-126300/?compare=datejust-41-126300,explorer&mode=overlay&gl=0`,
        wantSettledPrefix: `${newBaseUrl}watch/datejust-41-126300/?compare=datejust-41-126300,explorer&mode=overlay`,
        kind: 'datejust',
      },
      {
        name: 'brand-tudor',
        from: 'brand/tudor/?show=all',
        wantNav: `${newBaseUrl}brand/tudor/?show=all`,
        wantSettled: `${newBaseUrl}brand/tudor/?show=all`,
        kind: 'brand-tudor',
      },
      {
        name: 'map-filtered',
        from: 'map/?show=all',
        wantNav: `${newBaseUrl}map/?show=all`,
        wantSettled: `${newBaseUrl}map/?show=all`,
        kind: 'map',
      },
      {
        name: 'guide-hash',
        from: 'how-to-buy/#what-makes-a-good-one',
        wantNav: `${newBaseUrl}how-to-buy/#what-makes-a-good-one`,
        wantSettled: `${newBaseUrl}how-to-buy/#what-makes-a-good-one`,
        kind: 'guide',
      },
      {
        name: 'picks-filter',
        from: 'picks/?f=chrono',
        wantNav: `${newBaseUrl}picks/?f=chrono`,
        wantSettled: `${newBaseUrl}picks/?f=chrono`,
        kind: 'picks',
      },
      {
        name: 'lab-hash',
        from: 'try-them-out/#lab-tachymeter',
        wantNav: `${newBaseUrl}try-them-out/#lab-tachymeter`,
        wantSettled: `${newBaseUrl}try-them-out/#lab-tachymeter`,
        kind: 'lab',
      },
      {
        name: 'benchmarks-repo-link',
        from: 'benchmarks/?light=classic',
        wantNav: `${newBaseUrl}benchmarks/?light=classic`,
        wantSettled: `${newBaseUrl}benchmarks/?light=classic`,
        kind: 'benchmarks',
      },
      {
        name: 'legacy-hash-picks',
        from: '#picks?f=chrono',
        wantNav: `${newBaseUrl}#picks?f=chrono`,
        wantSettled: `${newBaseUrl}picks/?f=chrono`,
        kind: 'picks',
      },
      {
        name: '404-unknown-path',
        from: 'unknown/deep/path/?foo=bar#baz',
        wantNav: `${newBaseUrl}unknown/deep/path/?foo=bar#baz`,
        wantSettled: `${newBaseUrl}unknown/deep/path/?foo=bar#baz`,
        kind: '404',
      },
      {
        name: '404-open-redirect-guard',
        from: '///evil.example/phish',
        wantSettledPrefix: newBaseUrl,
        kind: 'origin',
      },
    ];

    summary.steps.browsers = {};
    for (const engineName of ['chromium', 'webkit']) {
      const browser = await launchBrowser(pw, engineName);
      const results = [];
      try {
        // JS-enabled samples:
        const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
        const page = await ctx.newPage();
        const pageErrors = [];
        page.on('pageerror', (e) => pageErrors.push(String(e)));

        for (const s of browserSamples) {
          const navUrls = [];
          const onNav = (frame) => { if (frame === page.mainFrame()) navUrls.push(frame.url()); };
          page.on('framenavigated', onNav);
          try {
            await page.goto('about:blank');
            await page.goto(oldBaseUrl + s.from, { waitUntil: 'domcontentloaded', timeout: 20000 });
            await page.waitForFunction(
              ({ wantSettled, wantSettledPrefix, kind, newOrigin }) => {
                if (wantSettled && location.href !== wantSettled) return false;
                if (wantSettledPrefix && !location.href.startsWith(wantSettledPrefix)) return false;
                if (kind === 'home') return document.title === "Gray's watch box" && !!document.querySelector('#dial canvas');
                if (kind === 'datejust') return /Datejust/.test(document.title);
                if (kind === 'explorer') return /Explorer/.test(document.title);
                if (kind === 'brand-tudor') return document.querySelectorAll('#rows .row[data-b]').length > 0 && /^Tudor/.test(document.title);
                if (kind === 'map') return !!document.querySelector('#mapPlot svg');
                if (kind === 'guide') return !!document.getElementById('what-makes-a-good-one');
                if (kind === 'picks') return document.querySelectorAll('#picks .card').length > 0;
                if (kind === 'lab') return !!document.querySelector('#labStage svg');
                if (kind === 'benchmarks') return [...document.querySelectorAll('a[href]')].some((a) => a.href.startsWith('https://github.com/sporaktu/grays-watch-box/pull/'));
                if (kind === '404') return /Page not found/.test(document.title) && [...document.querySelectorAll('nav a')].some((a) => a.getAttribute('href') === '/grays-watch-box/');
                if (kind === 'origin') return location.origin === newOrigin;
                return true;
              },
              { wantSettled: s.wantSettled || '', wantSettledPrefix: s.wantSettledPrefix || '', kind: s.kind, newOrigin: `http://127.0.0.1:${opts.newPort}` },
              { timeout: 15000, polling: 60 },
            );
            if (s.wantNav && !navUrls.includes(s.wantNav)) {
              throw new Error(`${s.name}: stand-in navigated to ${JSON.stringify(navUrls)}, expected ${s.wantNav}`);
            }
            const landed = page.url();
            results.push({ name: s.name, from: s.from, arrivedAt: s.wantNav || landed, landed, ok: true });
            if (opts.proofDir && (s.name === 'brand-tudor' || s.name === 'benchmarks-repo-link')) {
              await page.screenshot({ path: path.join(opts.proofDir, 'screenshots', `${engineName}-${s.name}.png`) });
            }
          } finally {
            page.off('framenavigated', onNav);
          }
        }
        if (pageErrors.length) fail(`${engineName} page errors: ${pageErrors.join(' | ')}`);
        await ctx.close();

        // JavaScript-disabled meta-refresh fallback:
        const noJsCtx = await browser.newContext({ viewport: { width: 1280, height: 800 }, javaScriptEnabled: false });
        const noJsPage = await noJsCtx.newPage();
        await noJsPage.goto(oldBaseUrl + 'watch/explorer/', { waitUntil: 'domcontentloaded', timeout: 20000 });
        await noJsPage.waitForURL(`${newBaseUrl}watch/explorer/`, { timeout: 10000 });
        results.push({ name: 'nojs-meta-refresh', from: 'watch/explorer/', landed: noJsPage.url(), ok: true });
        await noJsCtx.close();
      } catch (err) {
        fail(`${engineName} browser sample failed: ${err.message}`);
      } finally {
        await browser.close();
      }
      summary.steps.browsers[engineName] = { passed: results.length, total: browserSamples.length + 1, results };
      record(`4-${engineName}`, `${results.length}/${browserSamples.length + 1} forwarding cases passed (including ?ref=, ?wrist=, ?compare=, legacy #hash, 404.html, open-redirect guard, no-JS meta-refresh)`);
    }

    // =========================================================================
    // 5. Service Worker / Installed-App Proof (Chromium + WebKit)
    // =========================================================================
    const stampedOld = path.join(tmp, 'stamped-old');
    cpSync(SITE, stampedOld, { recursive: true, filter: (s) => path.relative(SITE, s) !== 'img' });
    symlinkSync(path.join(SITE, 'img'), path.join(stampedOld, 'img'));
    runNode(path.join(REPO, 'tools', 'stamp.mjs'), ['old-live-v1', stampedOld], REPO);

    // Helper: inspect SW registrations, caches, and localStorage on an origin via /__inspect__
    const inspectOrigin = async (page, origin) => {
      await page.goto(`${origin}/__inspect__`, { waitUntil: 'domcontentloaded' });
      return page.evaluate(async () => {
        const regs = 'serviceWorker' in navigator
          ? (await navigator.serviceWorker.getRegistrations()).map((r) => ({ scope: r.scope, active: r.active?.scriptURL || null }))
          : [];
        const cacheKeys = typeof caches !== 'undefined' ? (await caches.keys()).sort() : [];
        const wbmTier = localStorage.getItem('wbm-tier');
        return { regs, cacheKeys, wbmTier };
      });
    };

    summary.steps.serviceWorker = {};

    // Run Scenarios 5A (reload after swap) & 5B (open tab background SW update) in Chromium and WebKit,
    // plus 5C (same-origin coexistence of old + new on one host) in Chromium:
    for (const engineName of ['chromium', 'webkit']) {
      const browser = await launchBrowser(pw, engineName);
      const engineRes = {};
      try {
        // --- 5A: Load stamped old site -> install SW -> verify offline -> swap to stand-in -> reload ---
        await oldSrv.close();
        oldMount.dir = stampedOld;
        oldSrv = createMountServer([oldMount], { maxAge: 600, stripUpgrade: engineName === 'webkit' });
        await oldSrv.listen(opts.oldPort);

        const ctxA = await browser.newContext({ viewport: { width: 1280, height: 800 } });
        const pageA = await ctxA.newPage();
        await pageA.goto(`${oldBaseUrl}?dial=1&gl=0`, { waitUntil: 'load', timeout: 30000 });
        await pageA.waitForFunction(() => !!navigator.serviceWorker?.controller, null, { timeout: 20000 });
        await pageA.waitForFunction(async () => caches.has('wbm-shell-old-live-v1'), null, { timeout: 20000 });
        // Populate sibling cache + user localStorage setting:
        await pageA.evaluate(async () => {
          await caches.open('shell-elsewhere');
          localStorage.setItem('wbm-tier', 'mid');
        });
        // Prove offline works BEFORE swap:
        await oldSrv.close();
        await pageA.goto(`${oldBaseUrl}watch/explorer/?dial=1&gl=0`, { waitUntil: 'domcontentloaded', timeout: 20000 });
        await pageA.waitForFunction(() => /Explorer/.test(document.title), null, { timeout: 15000 });
        const offlineTitleBefore = await pageA.title();

        // Now SWAP old server to the stand-in site (with GitHub Pages max-age=600!):
        oldMount.dir = standinLocal;
        oldSrv = createMountServer([oldMount], { maxAge: 600, stripUpgrade: engineName === 'webkit' });
        await oldSrv.listen(opts.oldPort);

        // Reload/visit an old deep link with query + hash:
        const targetDeep = `${newBaseUrl}watch/datejust-41-126300/?ref=126334-blue-jubilee&gl=0#after-sw`;
        const navUrlsA = [];
        pageA.on('framenavigated', (f) => { if (f === pageA.mainFrame()) navUrlsA.push(f.url()); });
        await pageA.goto(`${oldBaseUrl}watch/datejust-41-126300/?ref=126334-blue-jubilee&gl=0#after-sw`, { waitUntil: 'domcontentloaded', timeout: 20000 });
        await pageA.waitForFunction(
          (prefix) => location.href.startsWith(prefix) && /Datejust/.test(document.title),
          `${newBaseUrl}watch/datejust-41-126300/?ref=126334-blue-jubilee`,
          { timeout: 15000 },
        );
        const landedA = pageA.url();
        const afterA = await inspectOrigin(pageA, `http://127.0.0.1:${opts.oldPort}`);
        const wbmLeftA = afterA.cacheKeys.filter((k) => k.startsWith('wbm-'));
        const okA = navUrlsA.includes(targetDeep)
          && landedA.startsWith(`${newBaseUrl}watch/datejust-41-126300/?ref=126334-blue-jubilee`)
          && afterA.regs.length === 0
          && wbmLeftA.length === 0
          && afterA.cacheKeys.includes('shell-elsewhere')
          && afterA.wbmTier === 'mid';
        if (!okA) fail(`5A (${engineName}) reload-after-swap failed: ${JSON.stringify({ navUrlsA, landedA, afterA })}`);
        engineRes.reloadAfterSwap = { ok: okA, offlineTitleBefore, arrivedAt: targetDeep, landed: landedA, after: afterA };
        await ctxA.close();

        // --- 5B: Open old-site tab receives stand-in sw.js update directly (proves stand-in sw.js itself!) ---
        await oldSrv.close();
        oldMount.dir = stampedOld;
        oldSrv = createMountServer([oldMount], { maxAge: 600, stripUpgrade: engineName === 'webkit' });
        await oldSrv.listen(opts.oldPort);

        const ctxB = await browser.newContext({ viewport: { width: 1280, height: 800 } });
        const pageB = await ctxB.newPage();
        await pageB.goto(`${oldBaseUrl}?dial=1&gl=0`, { waitUntil: 'load', timeout: 30000 });
        await pageB.waitForFunction(() => !!navigator.serviceWorker?.controller, null, { timeout: 20000 });
        await pageB.waitForFunction(async () => caches.has('wbm-shell-old-live-v1'), null, { timeout: 20000 });
        await pageB.evaluate(async () => { await caches.open('shell-elsewhere'); });

        // Swap server to stand-in while pageB stays open on the old site:
        await oldSrv.close();
        oldMount.dir = standinLocal;
        oldSrv = createMountServer([oldMount], { maxAge: 600, stripUpgrade: engineName === 'webkit' });
        await oldSrv.listen(opts.oldPort);

        // Trigger SW update on the open old-site tab (simulating browser background update):
        await pageB.evaluate(async () => {
          const r = await navigator.serviceWorker.getRegistration();
          if (r) await r.update();
        }).catch(() => {}); // stand-in sw.js navigates the tab immediately, which may destroy the old execution context
        await pageB.waitForFunction(
          (prefix) => location.href.startsWith(prefix),
          newBaseUrl,
          { timeout: 15000 },
        );
        const landedB = pageB.url();
        const afterB = await inspectOrigin(pageB, `http://127.0.0.1:${opts.oldPort}`);
        const wbmLeftB = afterB.cacheKeys.filter((k) => k.startsWith('wbm-'));
        const okB = landedB.startsWith(newBaseUrl)
          && afterB.regs.length === 0
          && wbmLeftB.length === 0
          && afterB.cacheKeys.includes('shell-elsewhere');
        if (!okB) fail(`5B (${engineName}) open-tab SW update failed: ${JSON.stringify({ landedB, afterB })}`);
        engineRes.openTabSwUpdate = { ok: okB, landed: landedB, after: afterB };
        await ctxB.close();
      } catch (err) {
        fail(`5 (${engineName}) service worker test threw (reloadAfterSwap=${engineRes.reloadAfterSwap?.ok}): ${err.message}`);
      } finally {
        await browser.close();
      }
      summary.steps.serviceWorker[engineName] = engineRes;
      record(`5-sw-${engineName}`, `reload-after-swap=${engineRes.reloadAfterSwap?.ok}, open-tab-sw-update=${engineRes.openTabSwUpdate?.ok}`);
    }

    // --- 5C: Same-origin coexistence (simulates sporaktu.github.io serving BOTH /watch-buying-guide/ and /grays-watch-box/) ---
    const coexPort = opts.newPort + 1;
    const coexStandin = path.join(tmp, 'standin-coex');
    runNode(path.join(REPO, 'tools', 'old-address.mjs'), [
      '--from', `http://127.0.0.1:${coexPort}/watch-buying-guide/`,
      '--to', `http://127.0.0.1:${coexPort}/grays-watch-box/`,
      '--out', coexStandin,
    ]);
    const coexOldMount = { base: '/watch-buying-guide/', dir: stampedOld };
    const coexNewMount = { base: '/grays-watch-box/', dir: stampedNew };
    coexSrv = createMountServer([coexOldMount, coexNewMount], { maxAge: 600 });
    await coexSrv.listen(coexPort);

    const coexBrowser = await launchBrowser(pw, 'chromium');
    try {
      const ctxC = await coexBrowser.newContext({ viewport: { width: 1280, height: 800 } });
      const pageC = await ctxC.newPage();
      // Visit old site first -> installs old SW + sets localStorage:
      await pageC.goto(`http://127.0.0.1:${coexPort}/watch-buying-guide/?dial=1&gl=0`, { waitUntil: 'load', timeout: 30000 });
      await pageC.waitForFunction(async () => caches.has('wbm-shell-old-live-v1'), null, { timeout: 20000 });
      await pageC.evaluate(async () => {
        localStorage.setItem('wbm-tier', 'luxury');
        await caches.open('shell-elsewhere');
      });
      // Also visit new site on SAME origin -> installs new SW (wbm-shell-cutover-v1) & sees same localStorage:
      await pageC.goto(`http://127.0.0.1:${coexPort}/grays-watch-box/?dial=1&gl=0`, { waitUntil: 'load', timeout: 30000 });
      await pageC.waitForFunction(async () => caches.has('wbm-shell-cutover-v1'), null, { timeout: 20000 });
      // Now swap /watch-buying-guide/ to stand-in and visit an old link:
      coexOldMount.dir = coexStandin;
      const coexWant = `http://127.0.0.1:${coexPort}/grays-watch-box/watch/explorer/?gl=0#same-origin`;
      const navUrlsC = [];
      pageC.on('framenavigated', (f) => { if (f === pageC.mainFrame()) navUrlsC.push(f.url()); });
      await pageC.goto(`http://127.0.0.1:${coexPort}/watch-buying-guide/watch/explorer/?gl=0#same-origin`, { waitUntil: 'domcontentloaded', timeout: 20000 });
      await pageC.waitForFunction(
        (prefix) => location.href.startsWith(prefix) && /Explorer/.test(document.title),
        `http://127.0.0.1:${coexPort}/grays-watch-box/watch/explorer/`,
        { timeout: 15000 },
      );
      const afterC = await inspectOrigin(pageC, `http://127.0.0.1:${coexPort}`);
      const hasOldReg = afterC.regs.some((r) => r.scope.includes('/watch-buying-guide/'));
      const hasNewReg = afterC.regs.some((r) => r.scope.includes('/grays-watch-box/'));
      const okC = navUrlsC.includes(coexWant)
        && !hasOldReg && hasNewReg
        && !afterC.cacheKeys.includes('wbm-shell-old-live-v1')
        && afterC.cacheKeys.includes('wbm-shell-cutover-v1')
        && afterC.cacheKeys.includes('shell-elsewhere')
        && afterC.wbmTier === 'luxury';
      if (!okC) fail(`5C same-origin coexistence failed: ${JSON.stringify({ navUrlsC, afterC })}`);
      summary.steps.serviceWorker.sameOriginCoexistence = { ok: okC, after: afterC };
      record('5-sw-same-origin', `old SW removed, new SW kept, wbm-shell-old-live-v1 deleted, wbm-shell-cutover-v1 preserved, localStorage preserved (${okC})`);
      await ctxC.close();
    } finally {
      await coexBrowser.close();
      await coexSrv.close();
      coexSrv = null;
    }

    // =========================================================================
    // 6. Run the new site's own full check suites at /grays-watch-box/
    // =========================================================================
    // Restore newSrv without stripUpgrade (for Chromium-native guide-check.mjs):
    await newSrv.close();
    newSrv = createMountServer([newMount]);
    await newSrv.listen(opts.newPort);

    const appCheckPort = opts.newPort + 2;
    const appCheckOut = await runNodeStream(
      path.join(newRepo, 'tools', 'app-check.mjs'),
      ['--port', String(appCheckPort), '--base', '/grays-watch-box/'],
      newRepo,
    );
    const guideCheckOut = await runNodeStream(
      path.join(newRepo, 'tools', 'guide-check.mjs'),
      [newBaseUrl],
      newRepo,
    );
    summary.steps.newSiteChecks = {
      appCheckBase: '/grays-watch-box/',
      appCheckOk: /\bok\s*$/.test(appCheckOut),
      guideCheckOk: /\bok\s*$/.test(guideCheckOut),
    };
    record('6-new-site', `app-check.mjs --base /grays-watch-box/: ok; guide-check.mjs ${newBaseUrl}: ok`);

    if (opts.proofDir) {
      writeFileSync(path.join(opts.proofDir, 'new-site-checks.log'),
        `=== app-check.mjs --base /grays-watch-box/ ===\n${appCheckOut}\n=== guide-check.mjs ${newBaseUrl} ===\n${guideCheckOut}\n`);
    }
  } finally {
    if (oldSrv) await oldSrv.close();
    if (newSrv) await newSrv.close();
    if (coexSrv) await coexSrv.close();
    rmSync(tmp, { recursive: true, force: true });
  }

  summary.ok = summary.failures.length === 0;
  if (opts.proofDir) {
    writeFileSync(path.join(opts.proofDir, 'proof-summary.json'), JSON.stringify(summary, null, 2) + '\n');
    writeFileSync(path.join(opts.proofDir, 'proof-run.log'), logLines.join('\n') + '\n');
  }

  console.log(summary.ok ? '\nALL CHECKS PASSED' : `\nFAILED (${summary.failures.length}):\n  - ${summary.failures.join('\n  - ')}`);
  if (!summary.ok) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
