#!/usr/bin/env node
// Checks the loading dial (site/js/loading-dial.js) in every place that has one: it shows on a slow load, is gone once the watch is
// there, gives way to the failure line, stands still with reduced motion, covers no control, and is never in shooting mode.
//
//   node tools/loading-dial-check.mjs [--port N] [--site <dir>] [desktop|tablet|phone|webkit ...]
//
// All four by default. It serves site/ itself and holds back the files each place waits for. Needs Playwright, as
// tools/picks-3d-check.mjs does: WKPW is a folder that has it, WK the WebKit to run, CHROME the Chromium.
import { createServer } from 'node:http';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { takeCard } from './one-browser.mjs';

const TOOLS = path.dirname(fileURLToPath(import.meta.url)), PARTS = ['desktop', 'tablet', 'phone', 'webkit'];
const args = process.argv.slice(2), parts = [];
let port = 8994, site = path.join(TOOLS, '..', 'site');
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--port') port = Number(args[++i]);
  else if (args[i] === '--site') site = path.resolve(args[++i]);
  else if (PARTS.includes(args[i])) parts.push(args[i]);
  else { console.error('usage: node tools/loading-dial-check.mjs [--port N] [--site <dir>] [desktop|tablet|phone|webkit ...]'); process.exit(2); }
}
if (!parts.length) parts.push(...PARTS);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  let file = path.join(site, decodeURIComponent(new URL(req.url.replace(/^\/+/, '/'), 'http://x').pathname));
  if (!file.startsWith(site)) { res.writeHead(403).end(); return; }
  try { if (statSync(file).isDirectory()) file = path.join(file, 'index.html'); statSync(file); } catch { res.writeHead(404).end('not found'); return; }
  let body = readFileSync(file);
  if (file.endsWith('.html')) body = Buffer.from(body.toString('utf8').replace(/; upgrade-insecure-requests/g, ''));   // WebKit takes it at its word here
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  res.end(req.method === 'HEAD' ? undefined : body);
});
await new Promise((done, no) => { server.on('error', no); server.listen(port, '127.0.0.1', done); });
const BASE = `http://127.0.0.1:${port}/`;
function playwright() {
  for (const r of [process.env.WKPW, '/home/gray/.npm/_npx/9833c18b2d85bc59', TOOLS].filter(Boolean)) {
    try { return createRequire(path.join(r, 'x.js'))('playwright'); } catch { /* the next */ }
  }
  throw new Error('playwright not found; set WKPW to a folder with playwright installed');
}
const { chromium, webkit, devices } = playwright();
let failed = 0, checks = 0;
const ok = (yes, what, more = '') => { checks++; if (!yes) failed++; console.log(`${yes ? 'ok  ' : 'FAIL'} ${what}${more !== '' ? ` (${more})` : ''}`); };

const LOADING_DIAL_URL = existsSync(path.join(site, 'js', 'loading-dial.js'))
  ? '/js/loading-dial.js'
  : `/js/${readdirSync(path.join(site, 'js')).find((f) => /^loading-dial-[A-Z0-9]+\.js$/.test(f))}`;
const FIRST = 'datejust-41-126300';
/** Notes every dial that comes and goes, by the page's own clock, as the page can be held up while one is there. */
const WATCHER = () => {
  window.__dials = [];
  const seen = new Map(), at = () => Math.round(performance.now()), is = (n) => n.nodeType === 1 && n.classList.contains('ld');
  new MutationObserver((list) => {
    for (const m of list) {
      for (const n of m.addedNodes) if (is(n)) { const d = { cls: n.className, words: n.lastElementChild.textContent, from: at(), to: null }; seen.set(n, d); window.__dials.push(d); }
      for (const n of m.removedNodes) for (const [e, d] of seen) if ((e === n || (n.nodeType === 1 && n.contains(e))) && d.to === null) d.to = at();
    }
  }).observe(document, { childList: true, subtree: true });
};
const pause = (ms) => new Promise((done) => setTimeout(done, ms));
/** No dial is in the page, or none within two seconds: just after a load the page can be too busy to take a faded one out at once. */
const clear = (page) => page.waitForFunction(() => !document.querySelector('.ld'), null, { timeout: 2000 }).then(() => true, () => false);

async function common(name, browser, options) {
  const say = (yes, what, more) => ok(yes, `${name}: ${what}`, more), errors = [];
  const fresh = async (more = {}) => {
    const context = await browser.newContext({ ...options, serviceWorkers: 'block', ...more }), page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.addInitScript(`try { localStorage.setItem('wbm-tour-seen', '1'); } catch {}`);   // no first-visit tour (js/tour.js)
    await page.addInitScript(WATCHER);
    return { context, page };
  };
  const up = (page) => page.waitForFunction(() => { const s = document.getElementById('dialStage'), c = s.querySelector('canvas.watch3d'); return s.classList.contains('full') && !s.classList.contains('loading') && c && !c.hidden && !s.dataset.ld; }, null, { timeout: 90000 });
  /** Holds back the files that match until let go. */
  const hold = async (page, match) => {
    let open = false; const waiting = [];
    const f = async (r) => { if (!open) await new Promise((done) => waiting.push(done)); await r.continue().catch(() => {}); };
    await page.route(match, f);
    return async () => { open = true; waiting.forEach((g) => g()); await pause(50); await page.unroute(match, f).catch(() => {}); };
  };
  const dialNow = (page) => page.evaluate(() => {
    const e = [...document.querySelectorAll('.ld:not(.ld-still)')].pop();
    if (!e) return null;
    const face = e.querySelector('.ld-watch').getBoundingClientRect(), hit = document.elementFromPoint(face.x + face.width / 2, face.y + face.height / 2);
    const meets = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
    const rects = [e.querySelector('.ld-watch'), e.querySelector('.ld-crown'), e.lastElementChild].map((x) => x.getBoundingClientRect()).filter((r) => r.width);
    const top = [...document.querySelectorAll('button,a,select,input')].filter((b) => {   // the controls that can be pressed where they are
      const r = b.getBoundingClientRect(); if (!r.width || !r.height || b.matches('#dial,.zoom')) return false;
      const x = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return x && (x === b || b.contains(x)) && rects.some((q) => meets(q, r));
    }).map((b) => b.getAttribute('aria-label') || b.textContent.trim());
    return { opacity: +getComputedStyle(e).opacity, words: e.lastElementChild.textContent, small: e.classList.contains('ld-small'), calm: e.classList.contains('ld-calm'), size: Math.round(face.width), hidden: e.getAttribute('aria-hidden'),
      at: +getComputedStyle(e).getPropertyValue('--ld-at'), through: !hit || !e.contains(hit), over: top, inside: rects.every((r) => r.left >= 0 && r.right <= innerWidth + 0.5 && r.top >= 0 && r.bottom <= innerHeight + 0.5),
      moving: e.getAnimations({ subtree: true }).filter((a) => a.playState === 'running' && a.effect.getKeyframes().some((k) => k.transform && k.transform !== 'none')).length };
  });
  /** A wait made long by files held back: the dial is there meanwhile, and gone after it. */
  const place = async (page, what, match, act, done, small = false) => {
    const go = await hold(page, match);
    await act();
    await page.waitForSelector('.ld:not(.ld-still)', { state: 'attached', timeout: 15000 }).catch(() => {});
    await pause(900);
    const d = await dialNow(page);
    say(d && d.opacity === 1 && d.small === small && d.moving > 5, `${what}: the dial shows, moving`, d ? `“${d.words}”, ${d.size} px${d.small ? ', small' : ''}, track at ${d.at}` : 'none');
    if (d) say(d.through && !d.over.length && d.inside && d.hidden === 'true', `${what}: it covers no control and lets presses through`, d.over.join(', '));
    await go(); await done(); await pause(400);
    say(await clear(page) && await page.locator('[data-ld]').count() === 0, `${what}: gone once it is there`);
    return d;
  };
  /** A wait that is the page's own work: what the page noted while it was held up. */
  const worked = async (page, what, act, done, words) => {
    await page.evaluate(() => { window.__dials = []; });
    await act(); await done(); await pause(500);
    const list = await page.evaluate(() => window.__dials), d = list.find((x) => words.test(x.words));
    say(d && d.to !== null, `${what}: a dial comes before the work and goes after it`, d ? `“${d.words}”, ${d.to - d.from} ms` : JSON.stringify(list));
    say(await clear(page), `${what}: none is left`);
  };
  const said = (page) => page.evaluate(() => document.getElementById('dialSay').textContent);

  // The viewer: first load, then every way to another watch.
  const { page, context } = await fresh();
  const all = /\/watch3d\/watches\//;
  let d = await place(page, 'first load', all, () => page.goto(`${BASE}watch/${FIRST}/?wrist=0`), () => up(page));
  if (d) say(d.at < 60 && d.at >= 0, 'first load: the track is not full while files are missing', d.at);
  say(await page.evaluate(() => [...document.querySelectorAll('canvas.watch3d,#dial')].every((e) => getComputedStyle(e).opacity === '1')), 'first load: the watch is at its full strength after it');
  const click = (sel) => () => page.evaluate((s) => document.querySelector(s).click(), sel);
  await place(page, 'Next', all, click('.r-pick [aria-label^="Next"]'), () => up(page));
  say(await said(page) !== 'Loading the 3D watch', 'Next: a screen reader is told when it is there', await said(page));
  await worked(page, 'Previous, a watch whose files are here', click('.r-pick [aria-label^="Previous"]'), () => up(page), /^Loading the watch$/);
  await place(page, 'Previous', all, click('.r-pick [aria-label^="Previous"]'), () => up(page));
  // Always the same watch, from the middle of the list: one whose files are here already would be back before it is looked for.
  await place(page, 'Random', all, () => page.evaluate(() => { const was = Math.random; Math.random = () => 0.5; document.querySelector('.r-pick .r-any').click(); Math.random = was; }), () => up(page));
  await place(page, 'the Choose a watch list', all, async () => {
    await page.click('.r-pick .r-pick-b'); await page.waitForSelector('.wl:not([hidden]) [role="option"]');
    await page.evaluate(() => { const o = [...document.querySelectorAll('.wl [role="option"]')].filter((e) => e.offsetWidth && e.getAttribute('aria-selected') !== 'true'); o[o.length - 4].click(); });
  }, () => up(page));
  await worked(page, 'Back', () => page.evaluate(() => history.back()), async () => { await pause(300); await up(page); }, /^Loading the watch$/);

  // Configure and the wrist.
  await page.goto(`${BASE}watch/${FIRST}/?seed=usual&wrist=0`); await up(page); await pause(300);
  const choose = (re) => () => page.evaluate((s) => { const b = [...document.querySelectorAll('.watch-opts button')].find((e) => new RegExp(s).test(e.getAttribute('aria-label') || e.textContent) && ![e.getAttribute('aria-pressed'), e.getAttribute('aria-checked')].includes('true')); b.click(); }, re);
  const calm = () => page.waitForFunction(() => !document.querySelector('.watch-opts[aria-busy]') && !document.getElementById('dialStage').dataset.ld, null, { timeout: 60000 });
  await worked(page, 'Configure, another size', choose('^36 mm'), calm, /^Loading the watch$/);
  await worked(page, 'Configure, another bracelet', choose('^(Oyster|Jubilee)$'), calm, /^Changing the watch$/);
  const worn = (q) => () => page.waitForFunction(([k, v]) => { const u = new URLSearchParams(location.search); return +u.get('wrist') && (!k || u.get(k) === v) && !document.getElementById('dialStage').dataset.ld; }, q || ['', ''], { timeout: 90000 });
  await place(page, 'View on wrist', /\/kit\/wrist\.js/, click('.r-main:not(.r-back-cmp)'), worn());
  say(await said(page) === '3D watch shown on the wrist.', 'View on wrist: a screen reader is told', await said(page));
  // The stops are the tiles in Camera and the rooms are in Scene. Where the line is short, both are under More.
  const inMenu = async (menu, pick, arg) => {
    const button = page.locator(`.r-low button[data-id="${menu.toLowerCase()}"]`);
    if (await button.isVisible()) await button.click();
    else {
      await page.locator('.r-low button[data-id="more"]').click();
      await page.locator('.r-menu button', { hasText: new RegExp(`^${menu}`) }).click();
    }
    await page.locator(`#room${menu}`).waitFor({ state: 'visible' });
    await page.evaluate(pick, arg);
    await page.locator(`#room${menu} .sm-x`).click();
  };
  const stopAt = (words) => () => inMenu('Camera', (w) => [...document.querySelectorAll('#roomCamera .sm-grid:not([hidden]) > .sm-tile')].find((x) => x.textContent.trim() === w).click(), words);
  const anotherScene = () => inMenu('Scene', () => document.querySelector('#roomScene .sm-rooms button[data-scene]:not([aria-pressed="true"])').click());
  await worked(page, 'In hand', stopAt('In hand'), worn(['from', 'hand']), /^Putting it in the hand$/);
  await worked(page, 'Case back', stopAt('Case back'), worn(['from', 'handback']), /^Putting it in the hand$/);
  await worked(page, 'Wearer again', stopAt('Wearer'), () => page.waitForFunction(() => !new URLSearchParams(location.search).get('from') && !document.getElementById('dialStage').dataset.ld), /^Putting it on the wrist$/);
  const look = (re) => () => page.evaluate((s) => { const b = [...document.querySelectorAll('.w3-wrist button')].find((e) => new RegExp(s).test(e.getAttribute('aria-label') || '') && e.getAttribute('aria-pressed') !== 'true'); b.click(); }, re);
  await worked(page, 'another scene', anotherScene, calm, /^Changing the view$/);
  await place(page, 'another arm', /\/kit\/wrist-woman\.js/, look('^Arm: Fem'), () => page.waitForFunction(() => document.querySelector('.w3-wrist [aria-label="Arm: Feminine"]')?.getAttribute('aria-pressed') === 'true' && !document.getElementById('dialStage').dataset.ld, null, { timeout: 90000 }));
  await place(page, 'a sleeve', /\/kit\/wrist-(shirt|drape-\w+)\.js/, look('^Sleeve: Suit'), calm);
  await worked(page, 'the cuff', look('^Cuff: Cov'), calm, /^Changing the view$/);
  // The arm hair's slider: each step on the way is drawn at once, with no dial; letting go is a change like the others.
  const slid = await page.evaluate(async () => {
    window.__dials = []; const e = document.querySelector('.w3-wrist input[type="range"]'), frame = () => new Promise((r) => requestAnimationFrame(r)), way = [e.min, (+e.min + +e.max) / 2, e.max];
    for (const v of way) { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); await frame(); await frame(); }
    const passing = window.__dials.length; e.dispatchEvent(new Event('change', { bubbles: true })); await new Promise((r) => setTimeout(r, 800));
    return { passing, hair: e.value, max: e.max, words: e.getAttribute('aria-valuetext') };
  });
  say(slid.passing === 0 && slid.hair === slid.max && slid.words === 'Heavy', 'the arm hair slider: no dial on its way, and it takes effect', JSON.stringify(slid));
  await context.close();

  // Compare: a dial in each watch's place, and one at rest where its turn has not come.
  {
    const { page: cmp, context: c } = await fresh(), go = await hold(cmp, all);
    await cmp.goto(`${BASE}watch/${FIRST}/?compare=${FIRST},explorer`);
    await cmp.waitForSelector('.cmp-tile .ld:not(.ld-still)', { state: 'attached', timeout: 30000 }); await pause(700);
    const tiles = await cmp.evaluate(() => [...document.querySelectorAll('.cmp-tile')].map((t) => [...t.querySelectorAll('.ld')].map((e) => `${e.classList.contains('ld-still') ? 'at rest' : 'moving'}, ${e.lastElementChild.textContent}, ${getComputedStyle(e).opacity}`).join('+')));
    say(tiles.length === 2 && tiles[0] === 'moving, Loading the watch, 1' && tiles[1] === 'at rest, Waiting, 1', 'Compare: each watch’s place has its dial', tiles.join(' | '));
    d = await dialNow(cmp); say(d && d.through && !d.over.length, 'Compare: it covers no control', d ? d.over.join(', ') : 'none');
    await go(); await cmp.waitForFunction(() => document.querySelectorAll('.cmp-tile.up').length === 2, null, { timeout: 90000 }); await pause(400);
    say(await clear(cmp), 'Compare: gone once both are there');
    await c.close();
  }

  // A watch that cannot be built in Compare: its place goes, dial and all, and the page says so. At first, and at another size.
  {
    const no = (r) => r.fulfill({ status: 404, body: 'no' }), told = (p) => p.waitForFunction(() => /couldn’t be shown|stopped/.test(document.querySelector('.cmp').textContent), null, { timeout: 60000 }).then(() => true, () => false);
    const { page: bad, context: c } = await fresh();
    await bad.route(/\/watch3d\/watches\/explorer\//, no);
    await bad.goto(`${BASE}watch/${FIRST}/?compare=${FIRST},explorer`);
    await bad.waitForSelector('.cmp-tile.up', { timeout: 90000 }); const first = await told(bad); await pause(400);
    say(first && await clear(bad) && await bad.locator('.cmp-tile').count() === 1, 'Compare, a watch that fails: the page says so and no dial is left');
    await c.close();
    const { page: size, context: c2 } = await fresh();
    // Its files come, as Configure reads them to offer the size, but its build throws.
    await size.route(/\/watch3d\/watches\/datejust-36-126233\/index\.js/, async (r) => {
      const raw = readFileSync(path.join(site, 'watch3d/watches/datejust-36-126233/index.js'), 'utf8');
      const body = /export const build = .*;/.test(raw)
        ? raw.replace(/export const build = .*;/, "export const build = () => { throw new Error('made to fail'); };")
        : raw.replace(/export\{([^}]+)\}/, (_, list) => `const __failBuild=()=>{throw new Error('made to fail');};export{${list.replace(/\b\w+\s+as\s+build\b/, '__failBuild as build')}}`);
      await r.fulfill({ contentType: 'text/javascript', body });
    });
    await size.goto(`${BASE}watch/${FIRST}/?compare=${FIRST},explorer`);
    await size.waitForFunction(() => document.querySelectorAll('.cmp-tile.up').length === 2, null, { timeout: 90000 });
    await size.evaluate(() => [...document.querySelectorAll('.cmp-opt')].find((e) => e.offsetWidth && /Configure/.test(e.textContent)).click());
    await size.waitForSelector('.cmp button[aria-label^="36 mm"]', { state: 'attached', timeout: 20000 });
    await size.evaluate(() => document.querySelector('.cmp button[aria-label^="36 mm"]').click());
    const second = await told(size); await pause(400);
    say(second && await clear(size), 'Compare, another size that fails: the page says so and no dial is left');
    await c2.close();
  }

  // The track moves by what has really come, for every loader: with the watch's later files held back it is on its way, not full.
  {
    const chunkRefs = (id) => [...new Set([...readFileSync(path.join(site, `watch3d/watches/${id}/index.js`), 'utf8').matchAll(/kit\/(c-[A-Z0-9]+\.js)/g)].map((m) => m[1]))];
    const djChunks = new Set(chunkRefs(FIRST));
    const exChunks = chunkRefs('explorer').filter((c) => !djChunks.has(c));
    const later = exChunks.length
      ? new RegExp(`/watch3d/kit/(?:${exChunks.map((c) => c.replace(/\./g, '\\.')).join('|')})`)
      : /\/watch3d\/(watches\/explorer\/(?!index\.js)|families\/)/;
    const at = (p) => p.evaluate(() => Math.max(-1, ...[...document.querySelectorAll('.ld:not(.ld-still)')].map((e) => +getComputedStyle(e).getPropertyValue('--ld-at'))));
    const { page: next, context: c } = await fresh();
    await next.goto(`${BASE}watch/${FIRST}/?wrist=0`); await up(next);
    const go = await hold(next, later); await next.evaluate(() => document.querySelector('.r-pick [aria-label^="Next"]').click()); await pause(1200);
    const a = await at(next); say(a > 0 && a < 45, 'Next: the track shows the files that have come', a); await go(); await up(next); await c.close();
    const { page: cmp, context: c2 } = await fresh(), go2 = await hold(cmp, later);
    await cmp.goto(`${BASE}watch/${FIRST}/?compare=${FIRST},explorer`);
    await cmp.waitForSelector('.cmp-tile.up', { timeout: 90000 }).catch(() => {}); await pause(1200);
    const b = await at(cmp); say(b > 0 && b < 45, 'Compare: the track shows the files that have come', b); await go2(); await c2.close();
  }

  // A bad answer that another spelling of the address mends: the page says it is still downloading, and the watch comes.
  {
    const plain = (u) => /^\/watch3d\/watches\/.*index\.js/.test(u.pathname), no = (r) => r.fulfill({ status: 404, contentType: 'text/html', body: 'no' });
    for (const [what, url, done] of [['the viewer', `watch/${FIRST}/?wrist=0`, up], ['a Picks card', 'picks/', (p) => p.waitForSelector('.photo.is-3d', { timeout: 90000 })]]) {
      const { page: p, context: c } = await fresh();
      await p.addInitScript(() => { window.__said = []; document.addEventListener('wbm-3d-again', () => setTimeout(() => window.__said.push(...[...document.querySelectorAll('.ld p')].map((e) => e.textContent)), 0)); });
      await p.route(plain, no); await p.goto(BASE + url);
      if (what !== 'the viewer') { await p.waitForSelector('.btn3d[data-watch3d]'); await p.locator('.btn3d[data-watch3d]').first().click(); }
      const came = await done(p).then(() => true, () => false), words = await p.evaluate(() => window.__said);
      say(came && words.includes('Still downloading the watch'), `${what}, a second try: the dial says so and the watch comes`, words.join(', '));
      if (what !== 'the viewer') say(await p.evaluate(() => import('/watch3d/kit/load.js').then((l) => l.fresh(['../flat.js', '../watches/explorer/index.js'])).then((m) => typeof m.open === 'function', () => false)), 'a second try works for a loader that counts nothing, too');
      await c.close();
    }
  }

  // A Picks card, and its failure line.
  {
    const { page: picks, context: c } = await fresh();
    await picks.goto(`${BASE}picks/`); await picks.waitForSelector('.btn3d[data-watch3d]');
    const b = picks.locator('.btn3d[data-watch3d]').first(); await b.scrollIntoViewIfNeeded();
    d = await place(picks, 'a Picks card', all, () => b.click(), () => picks.waitForSelector('.photo.is-3d', { timeout: 90000 }));
    say(d && await picks.evaluate(() => matchMedia('(prefers-color-scheme:light)').matches), 'a Picks card: checked in the light');
    await b.click(); await c.close();
    const { page: bad, context: c2 } = await fresh();
    await bad.route(all, (r) => r.fulfill({ status: 404, body: 'no' }));
    await bad.goto(`${BASE}picks/`); await bad.waitForSelector('.btn3d[data-watch3d]'); await bad.locator('.btn3d[data-watch3d]').first().click();
    await bad.waitForSelector('.photo.is-failed', { timeout: 60000 }); await pause(300);
    say(await clear(bad) && /\(W5\)\.$/.test(await bad.locator('.live3d-fail p').innerText()) && await bad.locator('.live3d-fail .btn3d').isVisible(), 'a Picks card: gives way to the failure line');
    await c2.close();
  }

  // The viewer's failure line, then Try again.
  {
    const { page: bad, context: c } = await fresh();
    await bad.route(all, (r) => r.fulfill({ status: 404, body: 'no' }));
    await bad.goto(`${BASE}watch/${FIRST}/?wrist=0`); await bad.waitForSelector('.ld', { state: 'attached' });
    await bad.waitForFunction(() => document.getElementById('dialStage').dataset.watch3dFail, null, { timeout: 60000 }); await pause(300);
    const words = await bad.locator('.r-trouble').innerText();
    say(await clear(bad) && /\(W5\)/.test(words) && /Try again/.test(words), 'the viewer: gives way to the failure line', words.replace(/\s+/g, ' '));
    say(await bad.evaluate(() => getComputedStyle(document.getElementById('dial')).opacity) === '1', 'the viewer: and the flat dial is at its full strength');
    await bad.unroute(all);
    await bad.evaluate(() => [...document.querySelectorAll('.r-again button')][0].click()); await up(bad); await pause(300);
    say(await clear(bad), 'the viewer: Try again brings the watch, and no dial is left');
    await c.close();
  }

  // Reduced motion, a short wait, and shooting mode.
  {
    const { page: still, context: c } = await fresh({ reducedMotion: 'reduce' }), go = await hold(still, all);
    await still.goto(`${BASE}watch/${FIRST}/?wrist=0`); await still.waitForSelector('.ld', { state: 'attached' }); await pause(900);
    d = await dialNow(still);
    say(d && d.calm && d.moving === 0 && d.opacity === 1, 'reduced motion: the dial shows and nothing in it moves', d && `${d.moving} moving`);
    await go(); await up(still); await pause(300);
    say(await clear(still), 'reduced motion: gone once it is there');
    const peak = await still.evaluate(async (modUrl) => {
      const m = await import(modUrl), host = document.getElementById('dialStage'), x = m.loadingDial(host); let most = 0;
      x.start('Short'); const t = performance.now(), e = host.querySelector('.ld');
      while (performance.now() - t < 170) { most = Math.max(most, +getComputedStyle(e).opacity); await new Promise((r) => setTimeout(r, 15)); }
      x.stop(); return [most, host.querySelectorAll('.ld').length];
    }, LOADING_DIAL_URL);
    say(peak[0] === 0 && peak[1] === 0, 'a short wait shows nothing', peak.join(', '));
    await c.close();
    const { page: shot, context: c2 } = await fresh(), asked = [], go2 = await hold(shot, all);
    shot.on('request', (r) => asked.push(r.url()));
    await shot.goto(`${BASE}watch/${FIRST}/?full=1&shot=1&wrist=0`); await pause(1200); await go2(); await up(shot);
    say((await shot.evaluate(() => window.__dials.length)) === 0 && !asked.some((u) => /loading-dial/.test(u)), 'shooting mode never has it');
    await shot.goto(`${BASE}watch/${FIRST}/?compare=${FIRST},explorer&shot=1`);
    await shot.waitForFunction(() => document.querySelectorAll('.cmp-tile.up').length === 2, null, { timeout: 90000 });
    say((await shot.evaluate(() => window.__dials.length)) === 0, 'shooting mode never has it in Compare either');
    await c2.close();
  }
  say(!errors.length, 'no errors on the page', errors.slice(0, 3).join(' | '));
}

const SIZES = { desktop: { viewport: { width: 1440, height: 900 } }, tablet: { viewport: { width: 820, height: 1180 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } };
for (const p of parts) {
  const free = await takeCard('loading-dial-check.mjs');
  const browser = p === 'webkit' ? await webkit.launch({ headless: true, ...(process.env.WK ? { executablePath: process.env.WK } : {}) })
    : await chromium.launch({ headless: true, executablePath: process.env.CHROME || '/usr/bin/chromium', args: ['--headless=new', '--enable-gpu'] });
  try { await common(p === 'webkit' ? 'webkit iPhone 15' : p, browser, p === 'webkit' ? devices['iPhone 15'] : SIZES[p]); } catch (err) { ok(false, `${p}: stopped`, String(err && err.stack || err).split('\n').slice(0, 5).join(' ')); } finally { await browser.close(); free(); }
}
server.close();
console.log(`${checks - failed} of ${checks} checks pass`);
process.exit(failed ? 1 : 0);
