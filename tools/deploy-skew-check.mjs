#!/usr/bin/env node
// Checks post-deploy rollout skew against local Cloudflare Workers Static Assets (`wrangler dev`):
// two builds (A and B) behind a local proxy that serves Build B's HTML while transiently returning
// Build A's 404 (with real cloudflare/_headers, including 1-year immutable on /assets/* and /js/*)
// for one request to a newly hashed bundle, then switches completely to Build B.
//
//   node tools/deploy-skew-check.mjs [--port N]   (default port 8935; uses N+1 and N+2 for backends)
//
// Cases:
//   1. /garage/ with Build A's SW controlling: 3 consecutive 404s on new assets/garage-*.js -> SW retries across 1/3/8 s -> truck draws.
//   2. /watch/explorer/ with Build A's SW controlling: 1-shot 404 on new assets/viewer-*.js -> SW retries -> watch draws.
//   3. /watch/explorer/ without SW: 1-shot 404 on new watch3d/kit/c-*.js?v= -> load.js retries across 307 -> watch draws.
//   4. /garage/ WITHOUT SW: 3 consecutive 404s (1-year immutable) on new assets/garage-*.js -> multi-try
//      cache: 'reload' (1/3/8 s) recovers once (never twice), draws truck, and heals browser HTTP cache for next nav.
//   5. /garage/ WITHOUT SW: persistent 404 on assets/garage-*.js -> replaces "Loading" with a short line + Reload button.
//   6. /garage/ WITHOUT SW: 1-shot 404 (1-year immutable) on new assets/garage-*.css -> retries past HTTP cache -> sheet loads.
//   7. /watch/explorer/ WITHOUT SW: 2 consecutive 404s (1-year immutable) on new assets/viewer-*.js -> go.js recovers once -> watch draws;
//      and persistent 404 -> #dialWait shows a short line + Reload button.
//   8. /picks/ WITHOUT SW: 1-shot 404 (1-year immutable) on new js/main-*.js -> go.js recovers once -> cards draw, never twice.
//   9. /benchmarks/ WITHOUT SW: 1-shot 404 on js/benchmarks-*.js -> recovers; persistent 404 -> replaces "Loading the builds…".
//  10. /watch/explorer/ WITHOUT SW under 16 s 50/50 flip-flop rollout (alternating Build A/B on watch3d chunks + index.html):
//      per-file retries keep the loading dial up and render the 3D watch without reloading or falling back to flat dial.

import { execFileSync, spawn } from 'node:child_process';
import {
  cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync,
} from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CARD, guarded, takeCard } from './one-browser.mjs';
import { renderMode, run, sleep, UsageError } from './watch3d-browser.mjs';

const TOOLS = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(TOOLS, '..');
const SITE = path.join(REPO, 'site');
const WRANGLER = path.join(REPO, 'node_modules', '.bin', 'wrangler');

function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  for (const name of ['chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable', 'chrome']) {
    for (const dir of (process.env.PATH || '').split(path.delimiter).filter(Boolean)) {
      const f = path.join(dir, name);
      if (existsSync(f)) return f;
    }
  }
  throw new UsageError('no chromium or chrome on PATH; set CHROME=/path/to/the/browser');
}

function buildCopy(tmp, name, version, mutate) {
  const src = path.join(tmp, `src-${name}`);
  cpSync(SITE, src, { recursive: true, filter: (p) => path.relative(SITE, p) !== 'img' });
  symlinkSync(path.join(SITE, 'img'), path.join(src, 'img'));
  if (mutate) mutate(src);
  const dist = path.join(tmp, `dist-${name}`);
  execFileSync(process.execPath, [
    path.join(TOOLS, 'build.mjs'), '--site', src, '--out', dist, '--version', version, '--no-fetch-rates',
  ], { cwd: REPO, stdio: 'ignore' });
  // On plain HTTP 127.0.0.1, CSP upgrade-insecure-requests upgrades 307 redirects to https://127.0.0.1 (no TLS);
  // live grayswatchbox.com is already HTTPS, so strip only that directive from test HTML to mirror live HTTPS.
  for (const rel of ['watch/explorer/index.html', 'garage/index.html', 'index.html', 'picks/index.html', 'benchmarks/index.html']) {
    const f = path.join(dist, rel);
    writeFileSync(f, readFileSync(f, 'utf8').replace(/;\s*upgrade-insecure-requests/i, ''));
  }
  const cfg = path.join(tmp, `wrangler-${name}.jsonc`);
  writeFileSync(cfg, JSON.stringify({
    name: 'grayswatchbox',
    compatibility_date: '2026-12-24',
    assets: { directory: dist, html_handling: 'auto-trailing-slash', not_found_handling: '404-page' },
  }));
  return { dist, cfg };
}

async function startWrangler(cfg, port) {
  const child = spawn(WRANGLER, [
    'dev', '--config', cfg, '--port', String(port), '--ip', '127.0.0.1',
    '--inspector-port', String(port + 1000), '--show-interactive-dev-session=false',
  ], { cwd: REPO, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
  await new Promise((resolve, reject) => {
    let out = '';
    const timer = setTimeout(() => reject(new Error(`wrangler on ${port} timed out:\n${out}`)), 30000);
    const on = (b) => {
      out += String(b);
      if (out.includes(`http://127.0.0.1:${port}`) || out.includes('Ready on')) { clearTimeout(timer); resolve(); }
    };
    child.stdout.on('data', on);
    child.stderr.on('data', on);
    child.on('exit', (c) => { clearTimeout(timer); reject(new Error(`wrangler exited ${c}:\n${out}`)); });
  });
  await sleep(300);
  return {
    async stop() {
      child.removeAllListeners('exit');
      const gone = new Promise((r) => child.on('exit', r));
      try { process.kill(-child.pid, 'SIGTERM'); } catch { try { child.kill('SIGTERM'); } catch { /* already gone */ } }
      await Promise.race([gone, sleep(3000)]);
      try { process.kill(-child.pid, 'SIGKILL'); } catch { try { child.kill('SIGKILL'); } catch { /* already gone */ } }
    },
  };
}

function startProxy(port, routeFn) {
  const logs = [];
  const server = http.createServer((req, res) => {
    const targetPort = routeFn(req);
    if (targetPort < 0) { res.writeHead(404, { 'content-type': 'text/plain' }).end('no sw'); return; }
    const pReq = http.request({
      host: '127.0.0.1',
      port: targetPort,
      path: req.url,
      method: req.method,
      headers: { ...req.headers, host: `127.0.0.1:${port}` },
    }, (pRes) => {
      const hdrs = { ...pRes.headers };
      if (hdrs['content-security-policy']) {
        hdrs['content-security-policy'] = hdrs['content-security-policy'].replace(/;\s*upgrade-insecure-requests/i, '');
      }
      logs.push({ url: req.url, targetPort, status: pRes.statusCode, cc: hdrs['cache-control'] || '' });
      res.writeHead(pRes.statusCode, hdrs);
      pRes.pipe(res);
    });
    pReq.on('error', (e) => res.writeHead(502).end(String(e)));
    req.pipe(pReq);
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve({
    logs,
    clear() { logs.length = 0; },
    stop: () => new Promise((r) => server.close(r)),
  })));
}

async function withBrowser(body) {
  const render = renderMode();
  const chrome = findChrome(), free = render.mode === 'software' ? () => {} : await takeCard('deploy-skew-check.mjs');
  const profile = mkdtempSync(path.join(os.tmpdir(), `${CARD}-`));
  const child = spawn(chrome, [
    '--headless=new', '--no-sandbox', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
    '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--window-size=1400,900', ...render.flags, 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'], cwd: profile, env: { ...process.env, TMPDIR: '.' }, detached: true });
  const browser = guarded(child, profile), gone = new Promise((r) => child.on('exit', r));
  let ws;
  try {
    const wsUrl = await new Promise((resolve, reject) => {
      let text = '';
      const timer = setTimeout(() => reject(new Error('DevTools timed out:\n' + text)), 30000);
      child.stderr.on('data', (c) => {
        text += c;
        const m = text.match(/DevTools listening on (ws:\/\/\S+)/);
        if (m) { clearTimeout(timer); resolve(m[1]); }
      });
      child.on('exit', (c) => { clearTimeout(timer); reject(new Error(`chrome exited ${c}:\n${text}`)); });
    });
    ws = new WebSocket(wsUrl);
    await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
    let nextId = 0;
    const waiting = new Map();
    const listeners = new Set();
    const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
      const id = ++nextId;
      waiting.set(id, { resolve, reject, method });
      ws.send(JSON.stringify({ id, method, params, sessionId }));
    });
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id && waiting.has(m.id)) {
        const w = waiting.get(m.id);
        waiting.delete(m.id);
        if (m.error) w.reject(new Error(`${w.method}: ${m.error.message}`)); else w.resolve(m.result);
      } else for (const fn of listeners) fn(m);
    };
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const call = (method, params) => send(method, params, sessionId);
    for (const d of ['Runtime', 'Page', 'Network']) await call(`${d}.enable`, {});

    const evaluate = async (expression) => {
      const r = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text);
      return r.result.value;
    };
    const waitLoad = () => new Promise((resolve) => {
      const fn = (m) => { if (m.method === 'Page.loadEventFired' && m.sessionId === sessionId) { listeners.delete(fn); resolve(); } };
      listeners.add(fn);
    });
    const goto = async (url) => {
      const done = waitLoad();
      const r = await call('Page.navigate', { url });
      if (r.errorText) throw new Error(`navigate ${url}: ${r.errorText}`);
      await Promise.race([done, sleep(20000)]);
    };
    const until = async (expr, ms = 15000) => {
      const end = Date.now() + ms;
      while (Date.now() < end) {
        try { const v = await evaluate(expr); if (v) return v; } catch { /* mid-navigation */ }
        await sleep(200);
      }
      return null;
    };
    return await body({ evaluate, goto, until });
  } finally {
    if (ws && ws.readyState === WebSocket.OPEN) {
      try { ws.send(JSON.stringify({ id: 0, method: 'Browser.close' })); } catch { /* closing */ }
    }
    await Promise.race([gone, sleep(4000)]);
    browser.end(); free();
  }
}

async function main() {
  const args = process.argv.slice(2);
  let port = 8935;
  while (args[0] && args[0].startsWith('--')) {
    if (args[0] === '--port') { port = Number(args[1]); args.splice(0, 2); }
    else throw new UsageError(`unknown option ${args[0]}`);
  }
  if (args.length || !(port > 0)) throw new UsageError('usage: node tools/deploy-skew-check.mjs [--port N]');
  if (!existsSync(WRANGLER)) throw new UsageError('wrangler not installed (run npm ci)');

  const portA = port + 1, portB = port + 2;
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'deploy-skew-'));
  const bad = [];
  let wA = null, wB = null, proxy = null;
  try {
    const bA = buildCopy(tmp, 'A', 'skew-a');
    const bB = buildCopy(tmp, 'B', 'skew-b', (src) => {
      const append = (rel, code) => writeFileSync(path.join(src, rel), readFileSync(path.join(src, rel), 'utf8') + '\n' + code + '\n');
      append('garage/page.js', 'window.__skewGarageRuns = (window.__skewGarageRuns || 0) + 1;');
      append('garage/garage.css', '/* skew-b-css */ #status{min-height:1px}');
      append('watch3d.js', 'window.__skewViewerRuns = (window.__skewViewerRuns || 0) + 1;');
      append('js/main.js', 'window.__skewMainRuns = (window.__skewMainRuns || 0) + 1;');
      append('js/benchmarks.js', 'window.__skewBenchRuns = (window.__skewBenchRuns || 0) + 1;');
      append('watch3d/kit/materials.js', 'export const __skewMatB = 1;');
    });

    const garageHtmlB = readFileSync(path.join(bB.dist, 'garage', 'index.html'), 'utf8');
    const watchHtmlB = readFileSync(path.join(bB.dist, 'watch', 'explorer', 'index.html'), 'utf8');
    const benchHtmlB = readFileSync(path.join(bB.dist, 'benchmarks', 'index.html'), 'utf8');
    const garageJsB = garageHtmlB.match(/src="\.\.\/(assets\/garage-[^"]+\.js)"/)[1];
    const garageCssB = garageHtmlB.match(/href="\.\.\/(assets\/garage-[^"]+\.css)"/)[1];
    const viewerJsB = watchHtmlB.match(/src="\.\.\/\.\.\/(assets\/viewer-[^"]+\.js)"/)[1];
    const mainJsB = watchHtmlB.match(/type="module" src="\.\.\/\.\.\/(js\/main-[^"]+\.js)"/)[1];
    const benchJsB = benchHtmlB.match(/type="module" src="\.\.\/(js\/benchmarks-[^"]+\.js)"/)[1];
    const chunksA = new Set(readdirSync(path.join(bA.dist, 'watch3d', 'kit')));

    wA = await startWrangler(bA.cfg, portA);
    wB = await startWrangler(bB.cfg, portB);

    let route = () => portA;
    proxy = await startProxy(port, (req) => route(req));
    const base = `http://127.0.0.1:${port}`;
    const log = (step, text) => console.log(`${step.padEnd(32)} ${text}`);

    // 1. /garage/ with Build A's SW controlling, 3 consecutive 404s on new assets/garage-*.js (1 s + 3 s + 8 s = 12 s)
    await withBrowser(async (page) => {
      route = () => portA;
      await page.goto(`${base}/?wrist=0`);
      await page.until(`caches.has('wbm-shell-b-skew-a')`, 15000);
      await sleep(500);
      let hits = 3;
      route = (req) => (req.url.includes(garageJsB) && hits > 0 ? (hits--, portA) : portB);
      proxy.clear();
      await page.goto(`${base}/garage/`);
      const ready = await page.until(`window.__garage?.ready === true`, 22000);
      const runs = await page.evaluate(`window.__skewGarageRuns || 0`);
      const page404s = await page.evaluate(`performance.getEntriesByType('resource').filter(r => r.responseStatus >= 400).length`);
      const seen404 = proxy.logs.filter((l) => l.url.includes(garageJsB) && l.status === 404).length;
      const seen200 = proxy.logs.filter((l) => l.url.includes(garageJsB) && l.status === 200).length;
      if (!ready || runs !== 1 || page404s !== 0 || seen404 !== 3 || seen200 < 1) {
        bad.push(`1 /garage/ with SW: ready=${!!ready}, runs=${runs}, page404s=${page404s}, 404s=${seen404}, 200s=${seen200}`);
      }
      log('1 /garage/ (with SW, 3x 404)', `ready=${!!ready}, runs=${runs}, page404s=${page404s}, 404=${seen404} -> 200=${seen200}`);
    });

    // 2. /watch/explorer/ with Build A's SW controlling, 1-shot 404 on new assets/viewer-*.js
    await withBrowser(async (page) => {
      route = () => portA;
      await page.goto(`${base}/?wrist=0`);
      await page.until(`caches.has('wbm-shell-b-skew-a')`, 15000);
      await sleep(500);
      let hits = 1;
      route = (req) => (req.url.includes(viewerJsB) && hits > 0 ? (hits--, portA) : portB);
      proxy.clear();
      await page.goto(`${base}/watch/explorer/?wrist=0`);
      const showing = await page.until(`(() => { const s = document.getElementById('dialStage'); return !!(s && s.classList.contains('full') && !s.classList.contains('loading') && document.querySelector('canvas.watch3d')); })()`, 20000);
      const runs = await page.evaluate(`window.__skewViewerRuns || 0`);
      const page404s = await page.evaluate(`performance.getEntriesByType('resource').filter(r => r.responseStatus >= 400).length`);
      const seen404 = proxy.logs.filter((l) => l.url.includes(viewerJsB) && l.status === 404).length;
      const seen200 = proxy.logs.filter((l) => l.url.includes(viewerJsB) && l.status === 200).length;
      if (!showing || runs !== 1 || page404s !== 0 || seen404 !== 1 || seen200 < 1) {
        bad.push(`2 /watch/explorer/ viewer 404 (with SW): showing=${!!showing}, runs=${runs}, page404s=${page404s}, 404s=${seen404}, 200s=${seen200}`);
      }
      log('2 /watch/explorer/ (with SW)', `showing=${!!showing}, runs=${runs}, page404s=${page404s}, 404=${seen404} -> 200=${seen200}`);
    });

    // 3. /watch/explorer/ WITHOUT SW, 1-shot 404 on a new watch3d/kit/c-*.js?v= chunk (isolated from SW)
    await withBrowser(async (page) => {
      let hits = 1, hitChunk = '';
      route = (req) => {
        if (req.url.startsWith('/sw.js')) return -1;
        const m = req.url.match(/\/watch3d\/kit\/(c-[^?]+\.js)/);
        if (m && !chunksA.has(m[1]) && hits > 0) { hits--; hitChunk = m[1]; return portA; }
        return portB;
      };
      proxy.clear();
      await page.goto(`${base}/watch/explorer/?wrist=0`);
      const showing = await page.until(`(() => { const s = document.getElementById('dialStage'); return !!(s && (s.dataset.watch3dFail || (s.classList.contains('full') && !s.classList.contains('loading') && document.querySelector('canvas.watch3d')))); })()`, 25000);
      const fail = await page.evaluate(`document.getElementById('dialStage')?.dataset.watch3dFail || null`);
      const hasSW = await page.evaluate(`!!navigator.serviceWorker?.controller`);
      const ok = !!showing && !fail && !hasSW;
      const seen404 = hitChunk ? proxy.logs.filter((l) => l.url.includes(hitChunk) && l.status === 404).length : 0;
      const seen200 = hitChunk ? proxy.logs.filter((l) => l.url.includes(hitChunk) && l.status === 200).length : 0;
      if (!ok || seen404 !== 1 || seen200 < 1) {
        bad.push(`3 /watch/explorer/ watch3d 404 (no SW): ok=${ok}, hasSW=${hasSW}, chunk=${hitChunk}, 404s=${seen404}, 200s=${seen200}, fail=${fail}`);
      }
      log('3 /watch/ watch3d (no SW)', `ok=${ok}, sw=${hasSW}, ${hitChunk} 404=${seen404} -> 200=${seen200}`);
    });

    // 4. /garage/ WITHOUT SW, 3 consecutive 404s stamped with real 1-year immutable header -> 3 tries (1/3/8 s) recover & heal cache
    await withBrowser(async (page) => {
      let hits = 3;
      route = (req) => (req.url.includes(garageJsB) && hits > 0 ? (hits--, portA) : portB);
      proxy.clear();
      await page.goto(`${base}/garage/`);
      const ready1 = await page.until(`window.__garage?.ready === true`, 22000);
      const runs1 = await page.evaluate(`window.__skewGarageRuns || 0`);
      const hit404s = proxy.logs.filter((l) => l.url === `/${garageJsB}` && l.status === 404);
      const healedCanonical = proxy.logs.some((l) => l.url === `/${garageJsB}` && l.status === 200);
      // Navigate to /garage/ a second time (normal navigation, NO SW): canonical HTTP cache entry must be healed (0 404s, 0 retries)
      proxy.clear();
      await page.goto(`${base}/garage/`);
      const ready2 = await page.until(`window.__garage?.ready === true`, 12000);
      const runs2 = await page.evaluate(`window.__skewGarageRuns || 0`);
      const secondPage404s = await page.evaluate(`performance.getEntriesByType('resource').filter(r => r.responseStatus >= 400).length`);
      if (!ready1 || runs1 !== 1 || hit404s.length !== 3 || !hit404s[0]?.cc.includes('31536000') || !healedCanonical || !ready2 || runs2 !== 1 || secondPage404s !== 0) {
        bad.push(`4 /garage/ no-SW multi-404: ready1=${!!ready1}, runs1=${runs1}, 404s=${hit404s.length}, 404cc=${JSON.stringify(hit404s[0]?.cc)}, healed=${healedCanonical}, ready2=${!!ready2}, runs2=${runs2}, second404s=${secondPage404s}`);
      }
      log('4 /garage/ (no SW, 3x 404)', `ready1=${!!ready1}, runs=${runs1}, 404s=${hit404s.length}, healed=${healedCanonical}, nav2=${!!ready2}(runs=${runs2}, 404s=${secondPage404s})`);
    });

    // 5. /garage/ WITHOUT SW, persistent 404 on assets/garage-*.js -> replaces "Loading" with short line + Reload button
    await withBrowser(async (page) => {
      route = (req) => (req.url.includes(garageJsB) ? portA : portB);
      await page.goto(`${base}/garage/`);
      const gotPrompt = await page.until(`(() => { const s = document.getElementById('status'); return !!(s && !s.hidden && s.querySelector('button') && /reload/i.test(s.textContent)); })()`, 22000);
      const statusText = await page.evaluate(`document.getElementById('status')?.textContent || ''`);
      if (!gotPrompt) bad.push(`5 /garage/ fallback prompt: status=${JSON.stringify(statusText)}`);
      log('5 /garage/ reload prompt', `ok=${!!gotPrompt}, status=${JSON.stringify(statusText)}`);
    });

    // 6. /garage/ WITHOUT SW, 1-shot 404 (1-year immutable) on assets/garage-*.css -> retries past HTTP cache -> sheet loads
    await withBrowser(async (page) => {
      let hits = 1;
      route = (req) => (req.url.includes(garageCssB) && hits > 0 ? (hits--, portA) : portB);
      proxy.clear();
      await page.goto(`${base}/garage/`);
      const ok = await page.until(`(() => [...document.querySelectorAll('link[rel="stylesheet"]')].every(l => { try { return !!(l.sheet && l.sheet.cssRules.length > 0); } catch { return false; } }))()`, 10000);
      const hit404 = proxy.logs.some((l) => l.url === `/${garageCssB}` && l.status === 404 && l.cc.includes('31536000'));
      const healed = proxy.logs.some((l) => l.url === `/${garageCssB}` && l.status === 200);
      if (!ok || !hit404 || !healed) bad.push(`6 /garage/ CSS retry (no SW): ok=${!!ok}, hit404=${hit404}, healed=${healed}`);
      log('6 /garage/ CSS (no SW)', `ok=${!!ok}, 404=${hit404} -> healed200=${healed}`);
    });

    // 7. /watch/explorer/ WITHOUT SW: (a) 2 consecutive 404s on assets/viewer-*.js recover once; (b) persistent 404 shows Reload
    await withBrowser(async (page) => {
      let hits = 2;
      route = (req) => (req.url.startsWith('/sw.js') ? -1 : req.url.includes(viewerJsB) && hits > 0 ? (hits--, portA) : portB);
      proxy.clear();
      await page.goto(`${base}/watch/explorer/?wrist=0`);
      const showing = await page.until(`(() => { const s = document.getElementById('dialStage'); return !!(s && s.classList.contains('full') && !s.classList.contains('loading') && document.querySelector('canvas.watch3d')); })()`, 25000);
      const runs = await page.evaluate(`window.__skewViewerRuns || 0`);
      const seen404 = proxy.logs.filter((l) => l.url === `/${viewerJsB}` && l.status === 404).length;
      const healed = proxy.logs.some((l) => l.url === `/${viewerJsB}` && l.status === 200);
      if (!showing || runs !== 1 || seen404 !== 2 || !healed) bad.push(`7a /watch/ viewer retry (no SW): showing=${!!showing}, runs=${runs}, 404s=${seen404}, healed=${healed}`);
      log('7a /watch/ viewer (no SW, 2x)', `showing=${!!showing}, runs=${runs}, 404s=${seen404}, healed=${healed}`);
    });
    await withBrowser(async (page) => {
      route = (req) => (req.url.startsWith('/sw.js') ? -1 : req.url.includes(viewerJsB) ? portA : portB);
      await page.goto(`${base}/watch/explorer/?wrist=0`);
      const gotPrompt = await page.until(`(() => { const w = document.getElementById('dialWait'); return !!(w && w.querySelector('button') && /reload/i.test(w.textContent)); })()`, 22000);
      const text = await page.evaluate(`document.getElementById('dialWait')?.textContent || ''`);
      if (!gotPrompt) bad.push(`7b /watch/ reload prompt: dialWait=${JSON.stringify(text)}`);
      log('7b /watch/ reload prompt', `ok=${!!gotPrompt}, dialWait=${JSON.stringify(text)}`);
    });

    // 8. /picks/ WITHOUT SW: 1-shot 404 (1-year immutable) on js/main-*.js -> recovers once, cards render, never twice
    await withBrowser(async (page) => {
      let hits = 1;
      route = (req) => (req.url.startsWith('/sw.js') ? -1 : req.url.includes(mainJsB) && hits > 0 ? (hits--, portA) : portB);
      proxy.clear();
      await page.goto(`${base}/picks/`);
      const cards = await page.until(`document.querySelectorAll('#picks .card').length`, 12000);
      const runs = await page.evaluate(`window.__skewMainRuns || 0`);
      const healed = proxy.logs.some((l) => l.url === `/${mainJsB}` && l.status === 200);
      if (!cards || runs !== 1 || !healed) bad.push(`8 /picks/ main retry (no SW): cards=${cards}, runs=${runs}, healed=${healed}`);
      log('8 /picks/ main (no SW)', `cards=${cards}, runs=${runs}, healed=${healed}`);
    });

    // 9. /benchmarks/ WITHOUT SW: (a) 1-shot 404 recovers once; (b) persistent 404 replaces "Loading the builds…" with Reload
    await withBrowser(async (page) => {
      let hits = 1;
      route = (req) => (req.url.startsWith('/sw.js') ? -1 : req.url.includes(benchJsB) && hits > 0 ? (hits--, portA) : portB);
      proxy.clear();
      await page.goto(`${base}/benchmarks/`);
      const headings = await page.until(`document.querySelectorAll('main h2').length`, 12000);
      const runs = await page.evaluate(`window.__skewBenchRuns || 0`);
      const healed = proxy.logs.some((l) => l.url === `/${benchJsB}` && l.status === 200);
      if (!headings || runs !== 1 || !healed) bad.push(`9a /benchmarks/ retry (no SW): headings=${headings}, runs=${runs}, healed=${healed}`);
      log('9a /benchmarks/ (no SW)', `headings=${headings}, runs=${runs}, healed=${healed}`);
    });
    await withBrowser(async (page) => {
      route = (req) => (req.url.startsWith('/sw.js') ? -1 : req.url.includes(benchJsB) ? portA : portB);
      await page.goto(`${base}/benchmarks/`);
      const gotPrompt = await page.until(`(() => { const w = document.querySelector('#groups .wait'); return !!(w && w.querySelector('button') && /reload/i.test(w.textContent)); })()`, 20000);
      const text = await page.evaluate(`document.querySelector('#groups .wait')?.textContent || ''`);
      if (!gotPrompt) bad.push(`9b /benchmarks/ reload prompt: wait=${JSON.stringify(text)}`);
      log('9b /benchmarks/ reload prompt', `ok=${!!gotPrompt}, wait=${JSON.stringify(text)}`);
    });

    // 10. /watch/explorer/ WITHOUT SW under 16 s 50/50 flip-flop rollout (Build A/B alternating on watch3d chunks +
    //     index.html): per-file retries keep the loading dial up and render 3D watch without reloading or falling back to flat dial.
    await withBrowser(async (page) => {
      let n = 0;
      let start = 0;
      route = (req) => {
        if (req.url.startsWith('/sw.js')) return -1;
        if (!start && req.url.includes('/watch3d/')) start = Date.now();
        if (start && Date.now() - start < 16000) {
          if (/^\/+(?:index\.html)?$/.test(req.url.split('?')[0])) return portA;
          if (/\/watch3d\/(?:kit\/c-|watches\/)/.test(req.url)) return ++n % 2 ? portA : portB;
        }
        return portB;
      };
      proxy.clear();
      await page.goto(`${base}/watch/explorer/?light=classic&wrist=0`);
      const showing = await page.until(`(() => { const s = document.getElementById('dialStage'); return !!(s && (s.dataset.watch3dFail || (s.classList.contains('full') && !s.classList.contains('loading') && document.querySelector('canvas.watch3d')))); })()`, 45000);
      const fail = await page.evaluate(`document.getElementById('dialStage')?.dataset.watch3dFail || null`);
      const cls = await page.evaluate(`document.getElementById('dialStage')?.className || ''`);
      const reloaded = await page.evaluate(`!!sessionStorage.getItem('wbm-3d-reload')`);
      const ok = !!showing && !fail && !reloaded;
      const chunk404s = proxy.logs.filter((l) => /\/watch3d\/kit\/c-/.test(l.url) && l.status === 404).length;
      if (!ok || chunk404s < 2) bad.push(`10 /watch/ 16s flip-flop: ok=${ok}, reloaded=${reloaded}, class=${JSON.stringify(cls)}, chunk404s=${chunk404s}, fail=${fail}`);
      log('10 /watch/ 16s flip-flop', `ok=${ok}, reloaded=${reloaded}, chunk404s=${chunk404s}, class=${JSON.stringify(cls)}`);
    });
  } finally {
    if (proxy) await proxy.stop();
    if (wA) await wA.stop();
    if (wB) await wB.stop();
    rmSync(tmp, { recursive: true, force: true });
  }

  console.log(bad.length ? 'FAIL\n  ' + bad.join('\n  ') : 'ok');
  if (bad.length) process.exitCode = 1;
}

run(main);
