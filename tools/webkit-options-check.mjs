#!/usr/bin/env node
// Checks that changing versions in Configure never freezes WebKit (iPhone 15 profile) on any watch family or standalone
// configurable watch. Runs on the real watch page by clicking real Configure radio choices across every non-size axis,
// and fails if the watch does not update and paint a new frame within the timeout (default 8 s per change).
//
//   node tools/webkit-options-check.mjs [--port N] [--site <dir>] [--timeout <ms>] [watch-id,...]
//
// Note: runs in Playwright's WebKit (WPE WebKit on Linux) with the iPhone 15 profile, not a real iPhone.

import { createServer } from 'node:http';
import { readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TOOLS = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_SITE = path.join(TOOLS, '..', 'site');

// Every Configure family (plus every Datejust size and Tudor Royal sizes with day-date / mother-of-pearl) and every
// standalone watch with about.options.
const DEFAULT_WATCHES = [
  'datejust-41-126300',
  'datejust-36-126233',
  'lady-datejust-28-279174',
  'explorer',
  'oyster-perpetual-36',
  'oyster-perpetual-41-opus56',
  'gmt-master-ii',
  'yacht-master',
  'ranger-79950',
  'tudor-royal-36',
  'tudor-royal-gold',
  'black-bay-58-gmt',
  'black-bay-chrono',
  'black-bay-one-41',
  'black-bay-pro-opaline',
  'tissot-prx-40-quartz',
  'anordain-model-1-porcelain',
  'anordain-model-1-plum-fume',
  'brew-metric',
  'citizen-tsuyosa',
  'explorer-ii-226570',
  'nomos-ludwig-38-enamel',
  'portugieser-automatic-42',
  'seiko-5-srpd',
];

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.ico': 'image/x-icon', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2',
  '.woff': 'font/woff', '.glb': 'model/gltf-binary', '.ktx2': 'image/ktx2', '.hdr': 'application/octet-stream',
  '.bin': 'application/octet-stream', '.wasm': 'application/wasm',
};

function loadPlaywright() {
  const roots = [
    process.env.WKPW,
    '/home/gray/.npm/_npx/9833c18b2d85bc59',
    process.env.PW,
    TOOLS,
  ].filter(Boolean);
  for (const r of roots) {
    try { return createRequire(path.join(r, 'x.js'))('playwright'); } catch { /* try next */ }
  }
  throw new Error('playwright not found; set WKPW to a folder with playwright installed');
}

function startServer(root, port) {
  return new Promise((resolve, reject) => {
    const srv = createServer((req, res) => {
      let rel;
      try { rel = decodeURIComponent(new URL(req.url.replace(/^\/+/, '/'), 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
      let file = path.join(root, rel);
      if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
      try {
        if (statSync(file).isDirectory()) file = path.join(file, 'index.html');
        statSync(file);
      } catch { res.writeHead(404).end('not found'); return; }
      const ext = path.extname(file).toLowerCase();
      let body = readFileSync(file);
      // WebKit honours CSP upgrade-insecure-requests on http://127.0.0.1 and fails TLS; strip it only on this local test server.
      if (ext === '.html') body = Buffer.from(body.toString('utf8').replace(/; upgrade-insecure-requests/g, ''));
      res.writeHead(200, { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'Content-Length': body.length });
      res.end(req.method === 'HEAD' ? undefined : body);
    });
    srv.on('error', reject);
    srv.listen(port, '127.0.0.1', () => resolve(srv));
  });
}

const args = process.argv.slice(2);
let port = 8981, site = DEFAULT_SITE, timeout = 8000;
const picks = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--port') port = Number(args[++i]);
  else if (args[i] === '--site') site = path.resolve(args[++i]);
  else if (args[i] === '--timeout') timeout = Number(args[++i]);
  else if (args[i] === '--help' || args[i] === '-h') {
    console.log('usage: node tools/webkit-options-check.mjs [--port N] [--site <dir>] [--timeout <ms>] [watch-id,...]');
    process.exit(0);
  } else picks.push(...args[i].split(',').filter(Boolean));
}
const watches = picks.length ? picks : DEFAULT_WATCHES;
const { webkit, devices } = loadPlaywright();

const server = await startServer(site, port);
const base = `http://127.0.0.1:${port}/`;
const launchOpts = { headless: true };
if (process.env.WK) launchOpts.executablePath = process.env.WK;

let failed = 0;
const failures = [];

async function withTimeout(promise, ms, label) {
  let t;
  const race = new Promise((_, rej) => { t = setTimeout(() => rej(new Error(`timeout after ${ms} ms (${label})`)), ms); });
  try { return await Promise.race([promise, race]); } finally { clearTimeout(t); }
}

async function openConfigure(page) {
  const already = await page.evaluate(() => {
    const p = document.querySelector('#dialOptsPanel');
    return !!(p && !p.hidden && p.offsetWidth > 0);
  });
  if (already) return true;
  // Click Configure in the footer bar, in the classic controls, or inside the More menu.
  const clicked = await page.evaluate(() => {
    const findBtn = (root, text) => [...root.querySelectorAll('button')].find((b) => !b.hidden && b.offsetWidth > 0 && b.textContent.trim().startsWith(text));
    const direct = findBtn(document, 'Configure');
    if (direct) { direct.click(); return 'direct'; }
    const more = findBtn(document, 'More');
    if (more) { more.click(); return 'more'; }
    return '';
  });
  if (clicked === 'more') {
    await page.waitForTimeout(150);
    await page.evaluate(() => {
      const btn = [...document.querySelectorAll('.r-menu button, button')].find((b) => !b.hidden && b.offsetWidth > 0 && b.textContent.trim().startsWith('Configure'));
      if (btn) btn.click();
    });
  }
  await page.waitForFunction(() => {
    const p = document.querySelector('#dialOptsPanel');
    return !!(p && !p.hidden && p.querySelectorAll('.wo-row').length > 0);
  }, null, { timeout: 5000 });
  return true;
}

const browser = await webkit.launch(launchOpts);
try {
  for (const id of watches) {
    const ctx = await browser.newContext({ ...devices['iPhone 15'], serviceWorkers: 'block' });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(String(e && e.message || e)));
    const steps = [];
    let watchBad = false;

    try {
      const tLoad = Date.now();
      await withTimeout(page.goto(`${base}watch/${id}/?wrist=0`, { waitUntil: 'domcontentloaded', timeout: 30000 }), 30000, 'goto');
      await withTimeout(page.waitForFunction(() => {
        const s = document.getElementById('dialStage');
        return !!(s && s.classList.contains('full') && s.dataset.watch3dReport);
      }, null, { timeout: 30000, polling: 100 }), 30000, 'initial watch render');
      const loadMs = Date.now() - tLoad;

      await withTimeout(openConfigure(page), 6000, 'open Configure');

      // Enumerate non-Size axes that have at least 2 visible choices.
      const axes = await page.evaluate(() => {
        const panel = document.querySelector('#dialOptsPanel');
        return [...panel.querySelectorAll('.wo-row')].map((row, rowIndex) => {
          const name = (row.querySelector('.wo-axis')?.textContent || '').trim();
          const btns = [...row.querySelectorAll('button[role="radio"]')].filter((b) => !b.hidden);
          return { rowIndex, name, count: btns.length };
        }).filter((a) => a.name.toLowerCase() !== 'size' && a.count > 1);
      });

      if (!axes.length) {
        console.log(`skip ${id.padEnd(28)} (no multi-choice non-Size axis; loaded in ${loadMs} ms)`);
        continue;
      }

      const readModel = () => page.evaluate(() => {
        const urlRef = new URLSearchParams(location.search).get('ref') || (location.pathname.match(/reimagined-[a-z0-9-]+/) || [''])[0];
        const rep = JSON.parse(document.getElementById('dialStage')?.dataset.watch3dReport || '{}');
        const capRef = document.getElementById('dialName')?.textContent.match(/Reference\s+([^:\s]+)/)?.[1] || '';
        return { urlRef, label: urlRef || rep.model || capRef || 'default' };
      });

      for (const axis of axes) {
        const before = await readModel();

        // Pick an unchecked visible choice in this axis (preferring mother-of-pearl, yellow/two-tone gold, fluted, jubilee).
        const pick = await page.evaluate((rowIndex) => {
          const rows = [...document.querySelectorAll('#dialOptsPanel .wo-row')];
          const row = rows[rowIndex];
          if (!row) return null;
          const btns = [...row.querySelectorAll('button[role="radio"]')].filter((b) => !b.hidden);
          const unchecked = btns.filter((b) => b.getAttribute('aria-checked') !== 'true');
          if (!unchecked.length) return null;
          const textOf = (b) => b.textContent || b.getAttribute('aria-label') || '';
          const prefs = [/pearl/i, /yellow gold/i, /fluted/i, /jubilee/i, /gold|rolesor|two-tone/i];
          const choice = prefs.map((re) => unchecked.find((b) => re.test(textOf(b)))).find(Boolean) || unchecked[0];
          const idx = btns.indexOf(choice);
          choice.scrollIntoView({ block: 'center', behavior: 'instant' });
          choice.click();
          return { idx, label: textOf(choice).trim().replace(/\s+/g, ' ').slice(0, 32) };
        }, axis.rowIndex);

        if (!pick) continue;
        const t0 = Date.now();
        // Wait for watch3d.js modelled() -> mark() to update ?ref= (or the path, for a made-up version) AFTER handle.setModel() resolves and renders a frame,
        // then wait for two animation frames to verify WebKit's main thread and compositor are responsive.
        await withTimeout((async () => {
          await page.waitForFunction((prevUrlRef) => {
            return (new URLSearchParams(location.search).get('ref') || (location.pathname.match(/reimagined-[a-z0-9-]+/) || [''])[0]) !== prevUrlRef;
          }, before.urlRef, { timeout, polling: 50 });
          await page.evaluate(() => new Promise((y) => requestAnimationFrame(() => requestAnimationFrame(() => y(true)))));
        })(), timeout, `${id} ${axis.name} -> ${pick.label}`);
        const ms = Date.now() - t0;
        const after = await readModel();
        steps.push(`${axis.name}:${before.label}->${after.label} (${ms} ms)`);
      }

      if (errs.length) {
        watchBad = true;
        failures.push(`${id}: pageerror: ${errs[0]}`);
      }
      console.log(`${watchBad ? 'FAIL' : 'ok  '} ${id.padEnd(28)} load ${String(loadMs).padStart(4)} ms | ${steps.join(', ')}`);
    } catch (err) {
      watchBad = true;
      const msg = String(err && err.message || err).split('\n')[0];
      failures.push(`${id}: ${msg}`);
      console.log(`FAIL ${id.padEnd(28)} ${msg}${steps.length ? ' | before fail: ' + steps.join(', ') : ''}`);
    } finally {
      if (watchBad) failed++;
      // Close with a bounded wait so a frozen WebKit web process cannot hang the whole suite.
      await Promise.race([ctx.close().catch(() => {}), new Promise((y) => setTimeout(y, 2000))]);
    }
  }
} finally {
  await Promise.race([browser.close().catch(() => {}), new Promise((y) => setTimeout(y, 3000))]);
  server.close();
}

if (failed) {
  console.error(`\nFAILED: ${failed}/${watches.length} watches failed:\n  - ${failures.join('\n  - ')}`);
  process.exit(1);
}
console.log(`\nok (${watches.length}/${watches.length} watches passed in WebKit iPhone 15 profile)`);
