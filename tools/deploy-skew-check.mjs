#!/usr/bin/env node
// Checks post-deploy rollout skew against local Cloudflare Workers Static Assets (`wrangler dev`):
// two builds (A and B) behind a local proxy that serves Build B's HTML while transiently returning
// Build A's 404 (with real cloudflare/_headers) for one request to a newly hashed bundle, then
// switches completely to Build B.
//
//   node tools/deploy-skew-check.mjs [--port N]   (default port 8935; uses N+1 and N+2 for backends)
//
// Three cases:
//   1. /garage/ with Build A's service worker controlling: first request to new assets/garage-*.js
//      gets a transient 404 -> SW retries past HTTP cache -> truck draws on first load with 0 404s.
//   2. /watch/explorer/ with Build A's service worker controlling: first request to new
//      assets/viewer-*.js gets a transient 404 -> SW retries past HTTP cache -> 3D watch draws.
//   3. /watch/explorer/ without a service worker: first request to a new watch3d/kit/c-*.js?v=
//      chunk gets a transient 404 (max-age=600) -> load.js retries with cache: 'reload' across
//      Cloudflare's 307 slash redirect -> 3D watch draws.

import { execFileSync, spawn } from 'node:child_process';
import {
  cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync,
} from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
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
  for (const rel of ['watch/explorer/index.html', 'garage/index.html', 'index.html']) {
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
  ], { cwd: REPO, stdio: ['ignore', 'pipe', 'pipe'] });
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
      child.kill('SIGTERM');
      await Promise.race([gone, sleep(3000)]);
      try { child.kill('SIGKILL'); } catch { /* already gone */ }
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
  const profile = mkdtempSync(path.join(os.tmpdir(), 'deploy-skew-chr-'));
  const child = spawn(findChrome(), [
    '--headless=new', '--no-sandbox', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check',
    '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--window-size=1400,900', ...render.flags, 'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'], cwd: profile, env: { ...process.env, TMPDIR: '.' } });
  const gone = new Promise((r) => child.on('exit', r));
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
    const reload = async () => {
      const done = waitLoad();
      await call('Page.reload', { ignoreCache: false });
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
    return await body({ evaluate, goto, reload, until });
  } finally {
    if (ws && ws.readyState === WebSocket.OPEN) {
      try { ws.send(JSON.stringify({ id: 0, method: 'Browser.close' })); } catch { /* closing */ }
    }
    await Promise.race([gone, sleep(4000)]);
    try { child.kill('SIGKILL'); } catch { /* already gone */ }
    rmSync(profile, { recursive: true, force: true, maxRetries: 3 });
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
      append('garage/page.js', 'window.__skewGarageB = 1;');
      append('watch3d.js', 'window.__skewViewerB = 1;');
      append('watch3d/kit/materials.js', 'export const __skewMatB = 1;');
    });

    const garageHtmlB = readFileSync(path.join(bB.dist, 'garage', 'index.html'), 'utf8');
    const watchHtmlB = readFileSync(path.join(bB.dist, 'watch', 'explorer', 'index.html'), 'utf8');
    const garageJsB = garageHtmlB.match(/src="\.\.\/(assets\/garage-[^"]+\.js)"/)[1];
    const viewerJsB = watchHtmlB.match(/src="\.\.\/\.\.\/(assets\/viewer-[^"]+\.js)"/)[1];
    const chunksA = new Set(readdirSync(path.join(bA.dist, 'watch3d', 'kit')));

    wA = await startWrangler(bA.cfg, portA);
    wB = await startWrangler(bB.cfg, portB);

    let route = () => portA;
    proxy = await startProxy(port, (req) => route(req));
    const base = `http://127.0.0.1:${port}`;
    const log = (step, text) => console.log(`${step.padEnd(32)} ${text}`);

    // 1. /garage/ with Build A's SW controlling, 1-shot 404 on new assets/garage-*.js
    await withBrowser(async (page) => {
      route = () => portA;
      await page.goto(`${base}/`);
      await page.until(`caches.has('wbm-shell-b-skew-a')`, 15000);
      await sleep(500);
      let hits = 1;
      route = (req) => (req.url.includes(garageJsB) && hits > 0 ? (hits--, portA) : portB);
      proxy.clear();
      await page.goto(`${base}/garage/`);
      const ready = await page.until(`window.__garage?.ready === true`, 12000);
      const page404s = await page.evaluate(`performance.getEntriesByType('resource').filter(r => r.responseStatus >= 400).length`);
      const seen404 = proxy.logs.filter((l) => l.url.includes(garageJsB) && l.status === 404).length;
      const seen200 = proxy.logs.filter((l) => l.url.includes(garageJsB) && l.status === 200).length;
      if (!ready || page404s !== 0 || seen404 !== 1 || seen200 < 1) {
        bad.push(`1 /garage/ with SW: ready=${!!ready}, page404s=${page404s}, 404s=${seen404}, 200s=${seen200}`);
      }
      log('1 /garage/ (with SW)', `ready=${!!ready}, page404s=${page404s}, ${garageJsB} 404=${seen404} -> 200=${seen200}`);
    });

    // 2. /watch/explorer/ with Build A's SW controlling, 1-shot 404 on new assets/viewer-*.js
    await withBrowser(async (page) => {
      route = () => portA;
      await page.goto(`${base}/`);
      await page.until(`caches.has('wbm-shell-b-skew-a')`, 15000);
      await sleep(500);
      let hits = 1;
      route = (req) => (req.url.includes(viewerJsB) && hits > 0 ? (hits--, portA) : portB);
      proxy.clear();
      await page.goto(`${base}/watch/explorer/`);
      const showing = await page.until(`(() => { const s = document.getElementById('dialStage'); return !!(s && s.classList.contains('full') && !s.classList.contains('loading') && document.querySelector('canvas.watch3d')); })()`, 20000);
      const marker = await page.evaluate(`!!window.__skewViewerB`);
      const page404s = await page.evaluate(`performance.getEntriesByType('resource').filter(r => r.responseStatus >= 400).length`);
      const seen404 = proxy.logs.filter((l) => l.url.includes(viewerJsB) && l.status === 404).length;
      const seen200 = proxy.logs.filter((l) => l.url.includes(viewerJsB) && l.status === 200).length;
      if (!showing || !marker || page404s !== 0 || seen404 !== 1 || seen200 < 1) {
        bad.push(`2 /watch/explorer/ viewer 404 (with SW): showing=${!!showing}, marker=${marker}, page404s=${page404s}, 404s=${seen404}, 200s=${seen200}`);
      }
      log('2 /watch/explorer/ (with SW)', `showing=${!!showing}, page404s=${page404s}, ${viewerJsB} 404=${seen404} -> 200=${seen200}`);
    });

    // 3. /watch/explorer/ WITHOUT SW, 1-shot 404 on a new watch3d/kit/c-*.js?v= chunk
    //    (keep /sw.js absent so the test exercises watch3d/kit/load.js in isolation)
    await withBrowser(async (page) => {
      let hits = 1, hitChunk = '';
      route = (req) => {
        if (req.url.startsWith('/sw.js')) return -1;
        const m = req.url.match(/\/watch3d\/kit\/(c-[^?]+\.js)/);
        if (m && !chunksA.has(m[1]) && hits > 0) { hits--; hitChunk = m[1]; return portA; }
        return portB;
      };
      proxy.clear();
      await page.goto(`${base}/watch/explorer/`);
      const showing = await page.until(`(() => { const s = document.getElementById('dialStage'); return !!(s && (s.dataset.watch3dFail || (s.classList.contains('full') && !s.classList.contains('loading') && document.querySelector('canvas.watch3d')))); })()`, 25000);
      const fail = await page.evaluate(`document.getElementById('dialStage')?.dataset.watch3dFail || null`);
      const hasSW = await page.evaluate(`!!navigator.serviceWorker?.controller`);
      const ok = !!showing && !fail && !hasSW;
      const seen404 = hitChunk ? proxy.logs.filter((l) => l.url.includes(hitChunk) && l.status === 404).length : 0;
      const seen200 = hitChunk ? proxy.logs.filter((l) => l.url.includes(hitChunk) && l.status === 200).length : 0;
      if (!ok || seen404 !== 1 || seen200 < 1) {
        bad.push(`3 /watch/explorer/ watch3d 404 (no SW): ok=${ok}, hasSW=${hasSW}, chunk=${hitChunk}, 404s=${seen404}, 200s=${seen200}, fail=${fail}`);
      }
      log('3 /watch/explorer/ watch3d', `ok=${ok}, sw=${hasSW}, ${hitChunk} 404=${seen404} -> 200=${seen200}`);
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
