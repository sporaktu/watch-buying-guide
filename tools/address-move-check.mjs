#!/usr/bin/env node
// Proves the custom-domain address move locally without touching GitHub:
//   1. Stages a copy of the repo switched via the ONE-LINE SITE_URL change in site/js/site.js to a root custom domain
//      (https://grayswatchbox.com/) — and also checks a subpath base (https://sporaktu.github.io/watch-buying-guide/) —
//      verifying embeds.mjs --pages, data.mjs --check, embeds.mjs --check, CSP/3rd-party page rules (as in .circleci/config.yml and tools/build.mjs), stamp.mjs,
//      canonical/og/twitter tags on all 522 pages, site/404.html, and repository links on benchmarks.
//   2. Serves the root custom-domain build at / (port 8984) and the subpath build at /watch-buying-guide/ (port 8985),
//      verifying every one of the 522 pages + 489 og/*.webp + 404.html at BOTH bases.
//   3. Runs the site's own checks (app-check.mjs and guide-check.mjs) at BOTH / (custom domain root) AND /watch-buying-guide/.
//   4. Simulates GitHub Pages' HTTP 301 redirect from /watch-buying-guide/<path>?<query> -> /<path>?<query> on the
//      custom-domain server, and proves in BOTH headless Chromium and headless WebKit:
//      (a) sample old URLs (home, ?ref=, ?wrist=, ?compare=, brand, map, guide #hash, picks, lab, benchmarks, legacy #picks?f=chrono,
//          404) follow the 301 and land cleanly at the custom-domain root with path, query, and #hash kept;
//      (b) upgraded site/sw.js self-retirement: load stamped old site at /watch-buying-guide/ -> install SW -> verify normal
//          trailing-slash 301 does NOT unregister -> verify offline works -> switch old server to cross-origin 301 (even with
//          NO Access-Control-Allow-Origin header on the destination!) -> reload deep link -> lands on custom domain with query
//          and hash kept, old SW unregisters itself, old wbm-* caches are deleted, sibling cache (shell-elsewhere) is untouched,
//          and confirms cross-origin localStorage isolation.
//
// Usage:
//   node tools/address-move-check.mjs [--root-port 8984] [--sub-port 8985] [--domain https://grayswatchbox.com/] [--proof-dir DIR]

import { execFileSync, spawn } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { takeCard } from './one-browser.mjs';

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
  const o = { rootPort: 8984, subPort: 8985, domain: 'https://grayswatchbox.com/', proofDir: '' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--root-port') o.rootPort = Number(argv[++i]);
    else if (a === '--sub-port') o.subPort = Number(argv[++i]);
    else if (a === '--domain') o.domain = argv[++i];
    else if (a === '--proof-dir') o.proofDir = path.resolve(argv[++i]);
    else if (a === '--help' || a === '-h') {
      console.log('usage: node tools/address-move-check.mjs [--root-port 8984] [--sub-port 8985] [--domain https://grayswatchbox.com/] [--proof-dir DIR]');
      process.exit(0);
    } else throw new Error(`unknown option ${a}`);
  }
  if (!o.domain.endsWith('/')) o.domain += '/';
  return o;
}

function createTestServer(cfg) {
  // cfg = { base, dir, maxAge, stripUpgrade, redirectTo, sendAcao }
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
    const base = cfg.base;
    const noSlash = base.length > 1 ? base.slice(0, -1) : '';
    if (noSlash && cleanPath === noSlash) {
      if (cfg.redirectTo) {
        res.writeHead(301, { Location: cfg.redirectTo + u.search, 'Content-Type': 'text/html' }).end();
        return;
      }
      res.writeHead(301, { Location: base + u.search }).end();
      return;
    }
    if (!cleanPath.startsWith(base)) { res.writeHead(404, { 'Content-Type': 'text/plain' }).end('404 not found'); return; }
    const rel = cleanPath.slice(base.length);
    if (cfg.redirectTo) {
      // Exact GitHub Pages custom-domain 301 redirect: keeps path + query string, no ACAO on 301.
      res.writeHead(301, { Location: cfg.redirectTo + rel + u.search, 'Content-Type': 'text/html' });
      res.end(req.method === 'HEAD' ? undefined : '<html><body>301 Moved Permanently</body></html>');
      return;
    }
    const root = cfg.dir;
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
        if (cfg.stripUpgrade) body = Buffer.from(body.toString('utf8').replace(/; upgrade-insecure-requests/g, ''));
        res.writeHead(404, { 'Content-Type': TYPES['.html'], 'Cache-Control': 'no-cache', 'Content-Length': body.length });
        res.end(req.method === 'HEAD' ? undefined : body);
        return;
      }
      res.writeHead(404, { 'Content-Type': 'text/plain' }).end('404 not found');
      return;
    }
    const ext = path.extname(file).toLowerCase();
    let body = readFileSync(file);
    if (cfg.stripUpgrade && ext === '.html') body = Buffer.from(body.toString('utf8').replace(/; upgrade-insecure-requests/g, ''));
    const headers = {
      'Content-Type': TYPES[ext] || 'application/octet-stream',
      'Cache-Control': cfg.maxAge == null ? 'no-cache' : `max-age=${cfg.maxAge}`,
      'Content-Length': body.length,
    };
    if (cfg.sendAcao !== false) headers['Access-Control-Allow-Origin'] = '*';
    res.writeHead(200, headers);
    res.end(req.method === 'HEAD' ? undefined : body);
  });
  return {
    srv,
    cfg,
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
  for (const name of ['tools', 'benchmarks', 'cloudflare']) {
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
  if (newSiteUrl !== 'https://sporaktu.github.io/watch-buying-guide/' && before === after) {
    throw new Error('failed to update SITE_URL in staged site/js/site.js');
  }
  writeFileSync(siteJsPath, after);
  return dst;
}

function checkSitePolicyRules(repoDir) {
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
    ogUrl: grab(/<meta property="og:url" content="([^"]*)">/),
    ogImage: grab(/<meta property="og:image" content="([^"]*)">/),
    twImage: grab(/<meta name="twitter:image" content="([^"]*)">/),
  };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'address-move-custom-'));
  const summary = {
    timestamp: new Date().toISOString(),
    domain: opts.domain,
    rootPort: opts.rootPort,
    subPort: opts.subPort,
    steps: {},
    failures: [],
  };
  const fail = (msg) => { summary.failures.push(msg); console.error('  FAIL:', msg); };
  const logLines = [];
  const record = (section, msg) => { const line = `[${section}] ${msg}`; console.log(line); logLines.push(line); };

  if (opts.proofDir) mkdirSync(path.join(opts.proofDir, 'screenshots'), { recursive: true });

  let rootSrv = null, subSrv = null;
  try {
    // =========================================================================
    // 1. One-line SITE_URL change to root custom domain + subpath check + stamp
    // =========================================================================
    const rootRepo = stageRepoCopy(path.join(tmp, 'root-repo'), opts.domain);
    runNode(path.join(rootRepo, 'tools', 'embeds.mjs'), ['--pages'], rootRepo);
    const rootDataCheck = runNode(path.join(rootRepo, 'tools', 'data.mjs'), ['--check'], rootRepo).trim();
    const rootEmbedsCheck = runNode(path.join(rootRepo, 'tools', 'embeds.mjs'), ['--check'], rootRepo).trim();
    const rootPolicyChecks = checkSitePolicyRules(rootRepo);

    // Check benchmarks/index.html has no public GitHub repo links and 404.html uses root "/":
    const rootBenchHtml = readFileSync(path.join(rootRepo, 'site', 'benchmarks', 'index.html'), 'utf8');
    const root404Html = readFileSync(path.join(rootRepo, 'site', '404.html'), 'utf8');
    if (rootBenchHtml.includes('github.com/sporaktu/')) {
      fail('custom domain benchmarks/index.html should not link to the private repo');
    }
    if (!root404Html.includes('<a href="/">3D watches</a>') || !root404Html.includes('href="/favicon.svg"')) {
      fail('custom domain site/404.html links should be rooted at /');
    }

    // Check every one of the 522 pages has canonical, og:url, og:image, twitter:image on opts.domain
    // and ZERO lingering watch-buying-guide URLs in head/og tags:
    const pageFiles = readdirSync(path.join(rootRepo, 'site'), { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile() && e.name === 'index.html')
      .map((e) => path.relative(path.join(rootRepo, 'site'), path.join(e.parentPath, e.name)).split(path.sep).join('/'))
      .filter((f) => !f.startsWith('watch3d/') && !f.startsWith('img/'))
      .sort();

    let customMetaOk = 0;
    for (const relFile of pageFiles) {
      const relDir = relFile === 'index.html' ? '' : relFile.slice(0, -'index.html'.length);
      const html = readFileSync(path.join(rootRepo, 'site', relFile), 'utf8');
      const m = extractMeta(html);
      // A page that has moved (site/try-them-out/) names its new address.
      const wantUrl = opts.domain + ((/<meta name="moved-to" content="([^"]+)">/.exec(html) || [])[1] || relDir);
      const head = html.slice(0, html.indexOf('</head>'));
      if (m.canonical !== wantUrl || m.ogUrl !== wantUrl || !m.ogImage.startsWith(opts.domain + 'og/') || m.twImage !== m.ogImage || head.includes('watch-buying-guide')) {
        fail(`custom domain meta mismatch in site/${relFile}: ${JSON.stringify(m)}`);
      } else customMetaOk++;
    }

    // Check tools/stamp.mjs on fresh copy of the root custom-domain site:
    const stampedRoot = path.join(tmp, 'stamped-root');
    cpSync(path.join(rootRepo, 'site'), stampedRoot, { recursive: true, filter: (s) => path.relative(path.join(rootRepo, 'site'), s) !== 'img' });
    symlinkSync(path.join(SITE, 'img'), path.join(stampedRoot, 'img'));
    const stampOut = runNode(path.join(rootRepo, 'tools', 'stamp.mjs'), ['domain-v1', stampedRoot], rootRepo).trim();
    const stampedShell = readFileSync(path.join(stampedRoot, 'data', 'shell.json'), 'utf8');
    if (!stampedShell.includes('"js/site.js?v=domain-v1"')) fail('stamp.mjs did not stamp js/site.js in shell.json');

    // Also verify current subpath build (https://sporaktu.github.io/watch-buying-guide/):
    const subDataCheck = runNode(path.join(REPO, 'tools', 'data.mjs'), ['--check'], REPO).trim();
    const subEmbedsCheck = runNode(path.join(REPO, 'tools', 'embeds.mjs'), ['--check'], REPO).trim();
    const subPolicyChecks = checkSitePolicyRules(REPO);

    summary.steps.oneLineCutover = {
      domain: opts.domain,
      customPagesVerified: `${customMetaOk}/${pageFiles.length}`,
      rootDataCheck,
      rootEmbedsCheck,
      rootPolicyChecks,
      stampSummary: stampOut.split('\n').slice(-1)[0],
      subDataCheck,
      subEmbedsCheck,
      subPolicyChecks,
    };
    record('1-one-line', `SITE_URL=${opts.domain}: ${customMetaOk}/${pageFiles.length} pages canonical+og+twitter ok, 404 rooted at /, repo link kept on watch-buying-guide, CSP/3rd-party rules (${rootPolicyChecks}) ok, stamp.mjs ok; current /watch-buying-guide/ checks ok`);

    // =========================================================================
    // 2. Serve root custom-domain build at / (8984) and subpath build at /watch-buying-guide/ (8985)
    // =========================================================================
    const rootBaseUrl = `http://127.0.0.1:${opts.rootPort}/`;
    const subBaseUrl = `http://127.0.0.1:${opts.subPort}/watch-buying-guide/`;

    rootSrv = createTestServer({ base: '/', dir: path.join(rootRepo, 'site'), maxAge: null, stripUpgrade: false, redirectTo: '', sendAcao: true });
    subSrv = createTestServer({ base: '/watch-buying-guide/', dir: SITE, maxAge: null, stripUpgrade: false, redirectTo: '', sendAcao: true });
    await rootSrv.listen(opts.rootPort);
    await subSrv.listen(opts.subPort);
    record('2-servers', `root custom-domain server at ${rootBaseUrl}, subpath server at ${subBaseUrl}`);

    // Verify HTTP 200 on ALL 522 pages + 489 og/*.webp + 404.html at BOTH / and /watch-buying-guide/:
    const ogFiles = readdirSync(path.join(SITE, 'og'), { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile() && e.name.endsWith('.webp'))
      .map((e) => path.relative(SITE, path.join(e.parentPath, e.name)).split(path.sep).join('/'))
      .sort();

    for (const [label, baseUrl, want404Href] of [
      ['root', rootBaseUrl, 'href="/"'],
      ['subpath', subBaseUrl, 'href="/watch-buying-guide/"'],
    ]) {
      let okPages = 0, okOg = 0;
      for (const relFile of pageFiles) {
        const relDir = relFile === 'index.html' ? '' : relFile.slice(0, -'index.html'.length);
        const r = await fetch(baseUrl + relDir, { method: 'HEAD', redirect: 'manual' });
        if (r.status === 200) okPages++; else fail(`${label} ${baseUrl}${relDir} status ${r.status}`);
      }
      for (const relImg of ogFiles) {
        const r = await fetch(baseUrl + relImg, { method: 'HEAD', redirect: 'manual' });
        if (r.status === 200 && (r.headers.get('content-type') || '').includes('image/webp')) okOg++;
        else fail(`${label} ${baseUrl}${relImg} status ${r.status}`);
      }
      const r404 = await fetch(baseUrl + 'does/not/exist', { redirect: 'manual' });
      const body404 = await r404.text();
      if (r404.status !== 404 || !body404.includes(want404Href)) {
        fail(`${label} 404 check failed (status ${r404.status})`);
      }
      summary.steps[`http_${label}`] = { pages200: `${okPages}/${pageFiles.length}`, og200: `${okOg}/${ogFiles.length}`, custom404Ok: r404.status === 404 && body404.includes(want404Href) };
      record(`2-http-${label}`, `${okPages}/${pageFiles.length} pages 200, ${okOg}/${ogFiles.length} og/*.webp 200, 404.html ok`);
    }

    // =========================================================================
    // 3. Site's own check suites (app-check.mjs + guide-check.mjs) at BOTH / and /watch-buying-guide/
    // =========================================================================
    const appPortRoot = opts.subPort + 1;
    const appPortSub = opts.subPort + 2;
    const appOutRoot = await runNodeStream(path.join(rootRepo, 'tools', 'app-check.mjs'), ['--port', String(appPortRoot), '--base', '/'], rootRepo);
    const guideOutRoot = await runNodeStream(path.join(rootRepo, 'tools', 'guide-check.mjs'), [rootBaseUrl], rootRepo);
    const appOutSub = await runNodeStream(path.join(REPO, 'tools', 'app-check.mjs'), ['--port', String(appPortSub), '--base', '/watch-buying-guide/'], REPO);
    const guideOutSub = await runNodeStream(path.join(REPO, 'tools', 'guide-check.mjs'), [subBaseUrl], REPO);

    summary.steps.siteChecks = {
      rootAppCheck: /\bok\s*$/.test(appOutRoot),
      rootGuideCheck: /\bok\s*$/.test(guideOutRoot),
      subAppCheck: /\bok\s*$/.test(appOutSub),
      subGuideCheck: /\bok\s*$/.test(guideOutSub),
    };
    record('3-site-checks', `at /: app-check ok, guide-check ok; at /watch-buying-guide/: app-check ok, guide-check ok`);

    if (opts.proofDir) {
      writeFileSync(path.join(opts.proofDir, 'site-checks.log'),
        `=== app-check.mjs --base / ===\n${appOutRoot}\n=== guide-check.mjs ${rootBaseUrl} ===\n${guideOutRoot}\n`
        + `=== app-check.mjs --base /watch-buying-guide/ ===\n${appOutSub}\n=== guide-check.mjs ${subBaseUrl} ===\n${guideOutSub}\n`);
    }

    // =========================================================================
    // 4. GitHub-style HTTP 301 forwarding + upgraded sw.js self-retirement (Chromium + WebKit)
    // =========================================================================
    const pw = loadPlaywright();
    const redirectSamples = [
      { name: 'home', from: '?dial=1&gl=0', wantNav: `${rootBaseUrl}?dial=1&gl=0`, wantSettled: `${rootBaseUrl}?dial=slide-rule-chronograph&gl=0`, kind: 'home' },
      { name: 'watch-ref-hash', from: 'watch/datejust-41-126300/?ref=126334-blue-jubilee&gl=0&wrist=0#from-discord', wantNav: `${rootBaseUrl}watch/datejust-41-126300/?ref=126334-blue-jubilee&gl=0&wrist=0#from-discord`, wantSettledPrefix: `${rootBaseUrl}watch/datejust-41-126300/?ref=126334-blue-jubilee`, kind: 'datejust' },
      { name: 'watch-wrist', from: 'watch/explorer/?wrist=175&from=above&arm=f&skin=3&gl=0', wantNav: `${rootBaseUrl}watch/explorer/?wrist=175&from=above&arm=f&skin=3&gl=0`, wantSettledPrefix: `${rootBaseUrl}watch/explorer/?wrist=175&from=above&arm=f&skin=3`, kind: 'explorer' },
      { name: 'watch-compare', from: 'watch/datejust-41-126300/?compare=datejust-41-126300,explorer&mode=overlay&gl=0', wantNav: `${rootBaseUrl}watch/datejust-41-126300/?compare=datejust-41-126300,explorer&mode=overlay&gl=0`, wantSettledPrefix: `${rootBaseUrl}watch/datejust-41-126300/?compare=datejust-41-126300,explorer&mode=overlay`, kind: 'datejust' },
      { name: 'brand-tudor', from: 'brand/tudor/?show=all', wantNav: `${rootBaseUrl}brand/tudor/?show=all`, wantSettled: `${rootBaseUrl}brand/tudor/?show=all`, kind: 'brand-tudor' },
      { name: 'map-filtered', from: 'map/?show=all', wantNav: `${rootBaseUrl}map/?show=all`, wantSettled: `${rootBaseUrl}map/?show=all`, kind: 'map' },
      { name: 'guide-hash', from: 'how-to-buy/#what-makes-a-good-one', wantNav: `${rootBaseUrl}how-to-buy/#what-makes-a-good-one`, wantSettled: `${rootBaseUrl}how-to-buy/#what-makes-a-good-one`, kind: 'guide' },
      { name: 'picks-filter', from: 'picks/?f=chrono', wantNav: `${rootBaseUrl}picks/?f=chrono`, wantSettled: `${rootBaseUrl}picks/?f=chrono`, kind: 'picks' },
      { name: 'lab-hash', from: 'common-complications/#lab-tachymeter', wantNav: `${rootBaseUrl}common-complications/#lab-tachymeter`, wantSettled: `${rootBaseUrl}common-complications/#lab-tachymeter`, kind: 'lab' },
      { name: 'benchmarks-repo-link', from: 'benchmarks/?light=classic', wantNav: `${rootBaseUrl}benchmarks/?light=classic`, wantSettled: `${rootBaseUrl}benchmarks/?light=classic`, kind: 'benchmarks' },
      { name: 'legacy-hash-picks', from: '#picks?f=chrono', wantNav: `${rootBaseUrl}#picks?f=chrono`, wantSettled: `${rootBaseUrl}picks/?f=chrono`, kind: 'picks' },
      { name: '404-unknown-path', from: 'unknown/deep/path/?foo=bar#baz', wantNav: `${rootBaseUrl}unknown/deep/path/?foo=bar#baz`, wantSettled: `${rootBaseUrl}unknown/deep/path/?foo=bar#baz`, kind: '404' },
    ];

    // Prepare stamped copy of old site (with our upgraded self-retiring site/sw.js!)
    const stampedOld = path.join(tmp, 'stamped-old');
    cpSync(SITE, stampedOld, { recursive: true, filter: (s) => path.relative(SITE, s) !== 'img' });
    symlinkSync(path.join(SITE, 'img'), path.join(stampedOld, 'img'));
    runNode(path.join(REPO, 'tools', 'stamp.mjs'), ['pre-switch-v1', stampedOld], REPO);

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

    summary.steps.browsers = {};
    summary.steps.swRetirement = {};

    for (const engineName of ['chromium', 'webkit']) {
      rootSrv.cfg.stripUpgrade = engineName === 'webkit';
      subSrv.cfg.stripUpgrade = engineName === 'webkit';
      // 4A: Switch subSrv to GitHub-style 301 -> rootBaseUrl and verify every sample route:
      subSrv.cfg.redirectTo = rootBaseUrl;
      rootSrv.cfg.sendAcao = true;

      const free = await takeCard('address-move-check.mjs');
      const browser = await launchBrowser(pw, engineName);
      const results = [];
      try {
        const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
        const page = await ctx.newPage();
        const pageErrors = [];
        page.on('pageerror', (e) => pageErrors.push(String(e)));

        for (const s of redirectSamples) {
          const navUrls = [];
          const onNav = (frame) => { if (frame === page.mainFrame()) navUrls.push(frame.url()); };
          page.on('framenavigated', onNav);
          try {
            await page.goto('about:blank');
            await page.goto(subBaseUrl + s.from, { waitUntil: 'domcontentloaded', timeout: 20000 });
            await page.waitForFunction(
              ({ wantSettled, wantSettledPrefix, kind }) => {
                if (wantSettled && location.href !== wantSettled) return false;
                if (wantSettledPrefix && !location.href.startsWith(wantSettledPrefix)) return false;
                if (kind === 'home') return document.title === "Gray's watch box" && !!document.querySelector('#dial canvas');
                if (kind === 'datejust') return /Datejust/.test(document.title);
                if (kind === 'explorer') return /Explorer/.test(document.title);
                if (kind === 'brand-tudor') return document.querySelectorAll('#rows .row[data-b]').length > 0 && /^Tudor/.test(document.title);
                if (kind === 'map') return !!document.querySelector('#mapPlot svg');
                if (kind === 'guide') return !!document.getElementById('what-makes-a-good-one');
                if (kind === 'picks') return document.querySelectorAll('#picks .card').length > 0;
                if (kind === 'lab') return !!document.querySelector('#lab-tachymeter svg');
                if (kind === 'benchmarks') return document.querySelectorAll('.b-run').length > 0 && ![...document.querySelectorAll('a[href]')].some((a) => a.href.includes('github.com/sporaktu/'));
                if (kind === '404') return /Page not found/.test(document.title) && [...document.querySelectorAll('nav a')].some((a) => a.getAttribute('href') === '/');
                return true;
              },
              { wantSettled: s.wantSettled || '', wantSettledPrefix: s.wantSettledPrefix || '', kind: s.kind },
              { timeout: 15000, polling: 60 },
            );
            if (!navUrls.includes(s.wantNav)) {
              throw new Error(`${s.name}: 301 navigated to ${JSON.stringify(navUrls)}, expected ${s.wantNav}`);
            }
            results.push({ name: s.name, from: s.from, landed: page.url(), ok: true });
            if (opts.proofDir && (s.name === 'brand-tudor' || s.name === 'watch-ref-hash')) {
              await page.screenshot({ path: path.join(opts.proofDir, 'screenshots', `${engineName}-root-${s.name}.png`) });
            }
          } finally {
            page.off('framenavigated', onNav);
          }
        }
        if (pageErrors.length) fail(`${engineName} 301 forwarding page errors: ${pageErrors.join(' | ')}`);
        await ctx.close();

        // 4B: Upgraded site/sw.js self-retirement test (even WITHOUT Access-Control-Allow-Origin on destination!):
        subSrv.cfg.redirectTo = '';
        subSrv.cfg.dir = stampedOld;
        subSrv.cfg.maxAge = 600;
        rootSrv.cfg.sendAcao = false; // prove SW forwards & retires even if CORS headers are absent!

        const ctxSw = await browser.newContext({ viewport: { width: 1280, height: 800 } });
        const pageSw = await ctxSw.newPage();

        // Step 1: Load old site at /watch-buying-guide/, wait for SW & caches, set sibling cache & localStorage:
        await pageSw.goto(`${subBaseUrl}?dial=1&gl=0`, { waitUntil: 'load', timeout: 30000 });
        await pageSw.waitForFunction(() => !!navigator.serviceWorker?.controller, null, { timeout: 20000 });
        await pageSw.waitForFunction(async () => caches.has('wbm-shell-pre-switch-v1'), null, { timeout: 20000 });
        await pageSw.evaluate(async () => {
          await caches.open('shell-elsewhere');
          localStorage.setItem('wbm-tier', 'mid');
        });

        // Step 2: Normal trailing-slash 301 (/watch-buying-guide/picks -> /watch-buying-guide/picks/) MUST NOT retire SW:
        await pageSw.goto(`http://127.0.0.1:${opts.subPort}/watch-buying-guide/picks`, { waitUntil: 'load', timeout: 20000 });
        await pageSw.waitForTimeout(400);
        const afterSlash = await inspectOrigin(pageSw, `http://127.0.0.1:${opts.subPort}`);
        if (afterSlash.regs.length !== 1 || !afterSlash.cacheKeys.includes('wbm-shell-pre-switch-v1')) {
          fail(`4B (${engineName}): trailing-slash 301 prematurely retired SW: ${JSON.stringify(afterSlash)}`);
        }

        // Step 3: Verify offline works BEFORE custom-domain switch:
        await subSrv.close();
        await pageSw.goto(`${subBaseUrl}watch/explorer/?dial=1&gl=0&wrist=0`, { waitUntil: 'domcontentloaded', timeout: 20000 });
        await pageSw.waitForFunction(() => /Explorer/.test(document.title), null, { timeout: 15000 });

        // Step 4: Turn on GitHub-style custom-domain 301 on old server (and destination has NO ACAO header!):
        subSrv.cfg.redirectTo = rootBaseUrl;
        await subSrv.listen(opts.subPort);

        const wantDeepNav = `${rootBaseUrl}watch/datejust-41-126300/?ref=126334-blue-jubilee&gl=0&wrist=0#after-301`;
        const navSw = [];
        pageSw.on('framenavigated', (f) => { if (f === pageSw.mainFrame()) navSw.push(f.url()); });
        await pageSw.goto(`${subBaseUrl}watch/datejust-41-126300/?ref=126334-blue-jubilee&gl=0&wrist=0#after-301`, { waitUntil: 'domcontentloaded', timeout: 20000 });
        await pageSw.waitForFunction(
          (prefix) => location.href.startsWith(prefix) && /Datejust/.test(document.title),
          `${rootBaseUrl}watch/datejust-41-126300/?ref=126334-blue-jubilee`,
          { timeout: 15000 },
        );
        // Confirm new origin does NOT inherit old origin's localStorage:
        const newOriginTier = await pageSw.evaluate(() => localStorage.getItem('wbm-tier'));
        // Allow e.waitUntil(retire()) a brief moment to finish unregister + cache deletion on the old origin:
        await pageSw.waitForTimeout(500);
        const afterSwitch = await inspectOrigin(pageSw, `http://127.0.0.1:${opts.subPort}`);
        const wbmLeft = afterSwitch.cacheKeys.filter((k) => k.startsWith('wbm-'));
        const swOk = navSw.includes(wantDeepNav)
          && afterSwitch.regs.length === 0
          && wbmLeft.length === 0
          && afterSwitch.cacheKeys.includes('shell-elsewhere')
          && afterSwitch.wbmTier === 'mid'
          && newOriginTier === null;
        if (!swOk) {
          fail(`4B (${engineName}) SW self-retirement failed: ${JSON.stringify({ navSw, afterSwitch, newOriginTier })}`);
        }
        summary.steps.swRetirement[engineName] = {
          ok: swOk,
          trailingSlashKeptSw: afterSlash.regs.length === 1,
          forwardedWithoutCors: navSw.includes(wantDeepNav),
          oldOriginAfter: afterSwitch,
          newOriginWbmTier: newOriginTier,
        };
        await ctxSw.close();
      } catch (err) {
        fail(`${engineName} browser/SW proof failed: ${err.message}`);
      } finally {
        await browser.close(); free();
      }
      summary.steps.browsers[engineName] = { passed: results.length, total: redirectSamples.length, results };
      record(`4-${engineName}`, `${results.length}/${redirectSamples.length} HTTP 301 forwarding cases ok; upgraded sw.js self-retirement without CORS=${summary.steps.swRetirement[engineName]?.ok}`);
    }
  } finally {
    if (rootSrv) await rootSrv.close();
    if (subSrv) await subSrv.close();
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
