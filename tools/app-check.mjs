#!/usr/bin/env node
// Checks the installable app: the manifest, its icons, and the service worker (site/sw.js) across deploys and offline.
//
//   node tools/app-check.mjs [--port N] [--base /path/] [--build]   (default port 8790, base /; --build checks tools/build.mjs dist output)
//
// It makes three copies of site/, stamped as versions check-1, check-2 and check-3 with tools/stamp.mjs, each with a
// line added to js/main.js, js/picks.js and js/brands.js that writes the version into the page. It serves them in turn
// from one address with the caching Pages uses (max-age=600), and stops the server to go offline. The steps:
//   1. check-1, a first visit to the home page: the worker installs and takes the page; the manifest and icons; Chrome
//      finds nothing stopping an install. Then the picks and a search.
//   2. Offline: every page of the site opens from the cache and draws what it is for, those never opened before too, and
//      a watch's and a brand's page; the search, and a photo seen in step 1.
//   3. Back online, a check-1 brand page is opened. check-2 is deployed while it is open, and the worker updates. Then the
//      page draws the search for the first time: still all check-1. A page open across a deploy keeps its version.
//   4. The next page opened: it and every script are check-2, never the old ones.
//   5. Offline again: check-2 from the cache, and check-1's cache is gone. A 3D file fetched in step 1 and the same in check-2
//      is still there, as check-2's.
//   6. check-3 is deployed and a page opened at once, before the browser has the new worker: still all check-3.
// Steps 1, 3, 4 and 6 must also leave nothing in the console. Prints each step, then "ok" or FAIL with the reasons.
import { spawn } from 'node:child_process';
import { cpSync, mkdtempSync, appendFileSync, readdirSync, rmSync, symlinkSync, utimesSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { run, sleep, withPage, UsageError } from './watch3d-browser.mjs';

const TOOLS = path.dirname(fileURLToPath(import.meta.url)), SITE = path.join(TOOLS, '..', 'site');
const BIG = ['img']; // linked, not copied: stamp.mjs must never write to what is linked

async function main() {
  const args = process.argv.slice(2);
  let port = 8790, basePath = '/', useBuild = false;
  while (args[0] && args[0].startsWith('--')) {
    if (args[0] === '--port') { port = Number(args[1]); args.splice(0, 2); }
    else if (args[0] === '--base') { basePath = args[1]; args.splice(0, 2); }
    else if (args[0] === '--build') { useBuild = true; args.splice(0, 1); }
    else throw new UsageError(`unknown option ${args[0]}`);
  }
  if (!basePath.startsWith('/')) basePath = '/' + basePath;
  if (!basePath.endsWith('/')) basePath += '/';
  if (args.length || !(port > 0)) throw new UsageError('usage: node tools/app-check.mjs [--port N] [--base /path/] [--build]');

  const tmp = mkdtempSync(path.join(os.tmpdir(), 'app-check-'));
  let server = null;
  const bad = [];
  const probe3d = useBuild ? 'watch3d/kit/stage.js' : 'watch3d/kit/geo.js';
  const stamped = (v) => (useBuild ? `b-${v}` : v);
  const s1 = stamped('check-1'), s2 = stamped('check-2'), s3 = stamped('check-3');
  try {
    // ---- The three versions.
    const dirs = {};
    const start = Date.now() / 1000 - 100;
    for (const [n, v] of ['check-1', 'check-2', 'check-3'].entries()) {
      const d = dirs[v] = path.join(tmp, v);
      if (useBuild) {
        const src = path.join(tmp, `src-${v}`);
        cpSync(SITE, src, { recursive: true, filter: (p) => !BIG.includes(path.relative(SITE, p)) });
        for (const b of BIG) symlinkSync(path.join(SITE, b), path.join(src, b));
        for (const f of ['main', 'picks', 'brands', 'lab', 'map']) appendFileSync(path.join(src, 'js', f + '.js'), `\ndocument.documentElement.dataset.check${f[0].toUpperCase() + f.slice(1)} = '${v}';\n`);
        await new Promise((resolve, reject) => spawn(process.execPath, [path.join(TOOLS, 'build.mjs'), '--site', src, '--out', d, '--version', v], { stdio: 'ignore' })
          .on('exit', (c) => (c ? reject(new Error('build.mjs failed')) : resolve())));
      } else {
        cpSync(SITE, d, { recursive: true, filter: (src) => !BIG.includes(path.relative(SITE, src)) });
        for (const b of BIG) symlinkSync(path.join(SITE, b), path.join(d, b));
        await new Promise((resolve, reject) => spawn(process.execPath, [path.join(TOOLS, 'stamp.mjs'), v, d], { stdio: 'ignore' })
          .on('exit', (c) => (c ? reject(new Error('stamp.mjs failed')) : resolve())));

        for (const f of ['main', 'picks', 'brands', 'lab', 'map']) appendFileSync(path.join(d, 'js', f + '.js'), `\ndocument.documentElement.dataset.check${f[0].toUpperCase() + f.slice(1)} = '${v}';\n`);
      }
      // Each deploy's files dated 20 s apart, as real deploys are, so the server never takes one for another's.
      for (const e of readdirSync(d, { recursive: true, withFileTypes: true })) if (e.isFile()) utimesSync(path.join(e.parentPath, e.name), start + n * 20, start + n * 20);
    }

    const serve = async (v) => {
      await stop();
      server = spawn(process.execPath, [path.join(TOOLS, 'serve.mjs'), '--max-age', '600', '--base', basePath, dirs[v], String(port)], { stdio: ['ignore', 'pipe', 'inherit'] });
      await new Promise((resolve, reject) => {
        server.stdout.on('data', (b) => { if (String(b).includes('serving')) resolve(); });
        server.on('exit', (c) => reject(new Error(`the server stopped (${c}); is port ${port} free?`)));
      });
    };
    const stop = async () => {
      if (!server) return;
      const s = server; server = null;
      s.removeAllListeners('exit');
      const gone = new Promise((resolve) => s.on('exit', resolve));
      s.kill(); await gone;
    };

    const base = `http://127.0.0.1:${port}${basePath}`, url = `${base}?dial=1&gl=0`;
    // Each page, and what is on it once it has drawn.
    const DRAWN = {
      '?dial=1&gl=0': '#dial canvas', 'how-to-buy/': '#guide h3', 'picks/': '#picks .card', 'common-complications/': '#lab-date svg.lab-dial', 'brands/': '#rows .row[data-b]', 'map/': '#mapPlot svg', 'headquarters/': '#hqList h2',
      'benchmarks/': 'main h2', 'side-projects/': '.project h2 a', 'legal/': 'main h3', 'watch/explorer/?dial=1&gl=0&wrist=0': '#dial canvas', 'brand/tudor/': '#rows .row[data-b]',
    };
    await withPage({ width: 1440, height: 900, scale: 1 }, async (page) => {
      const until = async (expr, what, ms = 20000) => {
        const end = Date.now() + ms;
        for (;;) {
          let v; try { v = await page.evaluate(expr); } catch { /* mid-navigation */ }
          if (v) return v;
          if (Date.now() > end) { bad.push(`timed out waiting for ${what}`); return null; }
          await sleep(200);
        }
      };
      const versions = () => page.evaluate(`(() => { const h = document.documentElement.dataset; return { page: document.querySelector('meta[name="version"]').content, main: h.checkMain || '', picks: h.checkPicks || '', brands: h.checkBrands || '', lab: h.checkLab || '', map: h.checkMap || '' }; })()`);
      const show = async (path, what) => {
        await page.goto(base + path);
        return until(`document.querySelectorAll(${JSON.stringify(DRAWN[path])}).length`, what || `/${path}`);
      };
      const search = async (q) => {
        await page.evaluate(`(() => { const i = document.getElementById('railQ'); i.focus(); i.value = ${JSON.stringify(q)}; i.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
        return until(`document.querySelectorAll('#railRes .fg-h').length`, `search results for "${q}"`, 10000);
      };
      const caches = () => page.evaluate('caches.keys()');
      const expect = (step, got, want) => {
        const wrong = Object.entries(want).filter(([k, v]) => got[k] !== v);
        if (wrong.length) bad.push(`${step}: ${wrong.map(([k, v]) => `${k} is ${got[k] || 'unset'}, not ${v}`).join('; ')}`);
      };
      let mark = 0;
      const quiet = (step) => {
        const errs = page.messages.slice(mark).filter((m) => m.kind === 'error' || m.kind === 'uncaught' || m.kind === 'request');
        for (const m of errs) bad.push(`${step}: console ${m.kind}: ${m.text}`);
        mark = page.messages.length;
      };
      const skip = () => { mark = page.messages.length; };
      const log = (step, text) => console.log(`${step.padEnd(28)} ${text}`);

      // 1. A first visit.
      await serve('check-1');
      await page.goto(url);
      await until('!!navigator.serviceWorker.controller', 'the worker to take the page');
      await until(`caches.has('wbm-shell-${s1}')`, 'the check-1 cache');
      const cards = await show('picks/');
      const found = await search('seiko');
      const img = await page.evaluate(`(async () => { const i = document.querySelector('#picks .card img'); i.scrollIntoView(); for (let n = 0; n < 50 && !(i.complete && i.naturalWidth); n++) await new Promise(r => setTimeout(r, 100)); return i.currentSrc.split('/').pop(); })()`);
      const file3d = (v) => page.evaluate(`fetch(new URL('${probe3d}?v=${stamped(v)}', ${JSON.stringify(url)})).then((r) => r.text()).then((t) => t.trimEnd().split('\\n//v=').pop(), String)`);   // the version it ends with
      const kept1 = await file3d('check-1');
      await sleep(1000); // the photo and the 3D file reach the cache behind the page
      // A kept 3D file that is damaged: cut short, it is never used; wrong in another way, the next spelling load.js asks under gets the server's.
      const hurt = (size) => page.evaluate(`(async () => {
        const c = await caches.open('wbm-3d'), k = (await c.keys()).find((q) => q.url.includes(${JSON.stringify(probe3d)})), was = await c.match(k), headers = new Headers(was.headers);
        ${size ? "headers.set('x-size', '1');" : ''}
        await c.put(k, new Response(${size ? "'x'" : "''"}, { headers }));
        const ask = async (slash) => (await (await fetch(new URL(slash + '${probe3d}?v=${s1}', ${JSON.stringify(url)}))).text()).trimEnd().split('\\n//v=').pop();
        const got = [await ask(''), await ask('.//')]; await new Promise((r) => setTimeout(r, 500));
        return [...got, await ask('')].join(' ');
      })()`);
      const short = await hurt(false), wrong = await hurt(true);
      if (short !== `${s1} ${s1} ${s1}`) bad.push(`1 a kept 3D file cut short: ${short}`);
      if (wrong !== `x ${s1} ${s1}`) bad.push(`1 a kept 3D file gone wrong: ${wrong}`);
      const v1 = await versions();
      expect('1 first visit', v1, { page: s1, main: 'check-1', picks: 'check-1' });
      const app = await page.evaluate(`(async () => {
        const at = document.querySelector('link[rel="manifest"]').href, m = await (await fetch(at)).json();   // the page is in a folder of its own
        const icons = [];
        for (const i of m.icons) { const r = await fetch(new URL(i.src, at)); const b = r.ok && i.type === 'image/png' ? await createImageBitmap(await r.blob()) : null; icons.push({ src: i.src, ok: r.ok, size: b ? b.width + 'x' + b.height : i.sizes, sizes: i.sizes, purpose: i.purpose }); }
        return { name: m.name, start: m.start_url, display: m.display, icons, link: !!document.querySelector('link[rel="manifest"]') };
      })()`);
      for (const i of app.icons) if (!i.ok || (i.sizes !== 'any' && i.size !== i.sizes)) bad.push(`1 manifest icon ${i.src}: ${JSON.stringify(i)}`);
      if (!app.link || app.display !== 'standalone' || !app.icons.some((i) => i.purpose === 'maskable')) bad.push(`1 manifest: ${JSON.stringify(app)}`);
      const inst = (await page.send('Page.getInstallabilityErrors', {})).installabilityErrors || [];
      if (inst.length) bad.push(`1 installability: ${JSON.stringify(inst)}`);
      log('1 first visit', `${JSON.stringify(v1)}, ${cards} cards, ${found} result groups, photo ${img}, caches ${JSON.stringify(await caches())}`);
      log('  manifest', `${app.name}, ${app.display}, icons ${app.icons.map((i) => `${i.src} ${i.size} ${i.purpose}`).join(', ')}; installability errors ${inst.length}`);
      quiet('1 first visit');
      // Another site on the same origin (sporaktu.github.io) with a cache of its own: the worker must leave it alone.
      await page.evaluate(`caches.open('shell-elsewhere').then(() => true)`);

      // 2. Offline.
      await stop();
      const opened = [];
      for (const p of Object.keys(DRAWN)) {
        await show(p, `/${p} offline`);
        const v = await versions();
        expect(`2 offline /${p}`, v, { page: s1, ...(p === 'benchmarks/' ? {} : { main: 'check-1' }) });
        opened.push('/' + p);
      }
      const cards2 = await show('picks/', 'the picks offline');
      const v2 = await versions();
      const found2 = await search('seiko');
      const img2 = await page.evaluate(`(async () => { const i = document.querySelector('#picks .card img'); i.scrollIntoView(); for (let n = 0; n < 50 && !(i.complete && i.naturalWidth); n++) await new Promise(r => setTimeout(r, 100)); return i.complete && i.naturalWidth > 0; })()`);
      Object.assign(v2, await versions());
      expect('2 offline', v2, { page: s1, main: 'check-1', picks: 'check-1' });
      if (!img2) bad.push('2 offline: the first pick\'s photo did not load from the cache');
      log('2 offline', `opened ${opened.join(' ')}`);
      log('  the picks', `${JSON.stringify(v2)}, ${cards2} cards, ${found2} result groups, photo ${img2 ? 'shown' : 'MISSING'}`);
      skip();

      // 3. A deploy while a page is open.
      await serve('check-1');
      const rows = await show('brand/tudor/');
      await until(`document.documentElement.dataset.checkMap`, 'the map');
      skip();
      await serve('check-2');
      await page.evaluate(`navigator.serviceWorker.getRegistration().then(r => r.update()).then(() => true)`);
      await until(`caches.has('wbm-shell-${s2}')`, 'the check-2 cache');
      await until(`navigator.serviceWorker.getRegistration().then(r => !!r.active && !r.installing && !r.waiting)`, 'the check-2 worker to take over');
      const found3 = await search('seiko');
      const v3 = await versions();
      expect('3 deploy, old page', v3, { page: s1, main: 'check-1', picks: 'check-1', brands: 'check-1', map: 'check-1' });
      log('3 deploy, old page', `${JSON.stringify(v3)}, ${rows} rows, ${found3} result groups, caches ${JSON.stringify(await caches())}`);
      quiet('3 deploy, old page');

      // 4. A reload after the deploy.
      await show('brand/tudor/', 'a brand after the deploy');
      await until(`document.documentElement.dataset.checkMap`, 'the map after the deploy');
      const v4 = await versions();
      expect('4 reload', v4, { page: s2, main: 'check-2', picks: 'check-2', brands: 'check-2', map: 'check-2' });
      log('4 reload', JSON.stringify(v4));
      quiet('4 reload');

      // 5. Offline again.
      await stop();
      const cards5 = await show('picks/', 'the picks offline after the deploy');
      const v5 = await versions();
      await sleep(500);
      const keys5 = await caches();
      const kept5 = await file3d('check-2');
      if (kept1 !== s1 || kept5 !== s2) bad.push(`5 offline: the 3D file was of version ${kept1} in step 1 and is ${kept5} now`);
      expect('5 offline', v5, { page: s2, main: 'check-2', picks: 'check-2' });
      if (keys5.includes(`wbm-shell-${s1}`) || !keys5.includes(`wbm-shell-${s2}`) || !keys5.includes('shell-elsewhere')) bad.push(`5 offline: caches ${JSON.stringify(keys5)}`);
      log('5 offline', `${JSON.stringify(v5)}, ${cards5} cards, a 3D file of check-1 now ${kept5}, caches ${JSON.stringify(keys5)}`);
      skip();

      // 6. A deploy, and a reload before the new worker is in.
      await serve('check-3');
      await show('picks/', 'the picks after the second deploy');
      const v6 = await versions();
      expect('6 deploy and reload', v6, { page: s3, main: 'check-3', picks: 'check-3' });
      log('6 deploy and reload', JSON.stringify(v6));
      quiet('6 deploy and reload');
    });
  } finally {
    if (server) server.kill();
    rmSync(tmp, { recursive: true, force: true });
  }
  console.log(bad.length ? 'FAIL\n  ' + bad.join('\n  ') : 'ok');
  if (bad.length) process.exitCode = 1;
}

run(main);
