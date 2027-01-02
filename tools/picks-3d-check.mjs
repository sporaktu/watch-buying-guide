#!/usr/bin/env node
// Checks the "View in 3D" button on the Picks cards (site/js/card3d.js): nothing 3D before the press; press, swap back,
// a second card, a version of a family in another size, the pick's own window, the keyboard, page scrolling by wheel and
// by finger, pausing out of view, lost graphics, a file that fails, a redrawn list, and a pick with no power reserve.
//
//   node tools/picks-3d-check.mjs [--port N] [--site <dir>] [--shots <dir>] [desktop|tablet|phone|webkit|every ...]
//
// `every` presses the button on each real pick that has a 3D watch and waits for that watch to show. SHARE=1/4 does the
// first quarter of them. It is not one of the default parts.
// All four other parts by default. It serves site/ itself, with five test picks put first in data/picks.json as it is sent, so
// it needs nothing of the real picks. --shots also saves pictures and the measures there, of real picks (see REAL).
// Needs Playwright, as tools/webkit-options-check.mjs does: WKPW is a folder that has it, WK the WebKit to run, CHROME the
// Chromium. The webkit part is Playwright's WebKit with the iPhone 15 profile, not a real iPhone.
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { takeCard } from './one-browser.mjs';
import { readPng } from './watch3d-browser.mjs';

const TOOLS = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2), PARTS = ['desktop', 'tablet', 'phone', 'webkit'];
let port = 8993, site = path.join(TOOLS, '..', 'site'), shots = '';
const parts = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--port') port = Number(args[++i]);
  else if (args[i] === '--site') site = path.resolve(args[++i]);
  else if (args[i] === '--shots') shots = path.resolve(args[++i]);
  else if (PARTS.includes(args[i]) || args[i] === 'every') parts.push(args[i]);
  else { console.error('usage: node tools/picks-3d-check.mjs [--port N] [--site <dir>] [--shots <dir>] [desktop|tablet|phone|webkit ...]'); process.exit(2); }
}
if (!parts.length) parts.push(...PARTS);
if (shots) mkdirSync(shots, { recursive: true });

// Picks of the site that have a 3D watch, for the pictures while data/picks.json has no watch3d of its own for them.
const REAL = {
  'tudor-black-bay-58-gmt': { watch3d: 'black-bay-58-gmt' },
  'tudor-black-bay-chrono-flamingo-blue': { watch3d: 'black-bay-chrono', watch3dRef: 'M79360N-0024' },
  formex: { watch3d: 'formex-essence-39-white' },
};
const WIDER = '126233-0017';   // a 36 mm Datejust, asked of the 41 mm one
function picks() {
  const d = JSON.parse(readFileSync(path.join(site, 'data', 'picks.json'), 'utf8'));
  for (const p of d.picks) if (!p.watch3d && REAL[p.key]) Object.assign(p, REAL[p.key]);
  const base = d.picks.find((p) => p.img && p.tier !== 'step-up' && !d.how[p.key]) || d.picks[0];
  const test = (key, more) => ({ ...structuredClone(base), key, brand: 'Test', model: key, tags: [], ...more });
  const quartz = test('t-quartz', { watch3d: 'tissot-prx-40-quartz', specs: { ...base.specs, battery: 'About 3 years' } });
  delete quartz.reserveH;
  d.picks.unshift(test('t-one', { watch3d: 'black-bay-58-gmt', model: 'one "&" only' }), test('t-two', { watch3d: 'formex-essence-39-white' }),
    test('t-family', { watch3d: 'datejust-41-126300', watch3dRef: WIDER }), quartz, test('t-money', { tier: 'nolimit', watch3d: 'patek-5172g' }));
  return JSON.stringify(d);
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2' };
const server = createServer((req, res) => {
  const rel = decodeURIComponent(new URL(req.url.replace(/^\/+/, '/'), 'http://x').pathname);
  let file = path.join(site, rel);
  if (!file.startsWith(site)) { res.writeHead(403).end(); return; }
  try { if (statSync(file).isDirectory()) file = path.join(file, 'index.html'); statSync(file); } catch { res.writeHead(404).end('not found'); return; }
  let body = rel === '/data/picks.json' ? Buffer.from(picks()) : readFileSync(file);
  // WebKit takes upgrade-insecure-requests at its word on http://127.0.0.1, so it is left out here.
  if (file.endsWith('.html')) body = Buffer.from(body.toString('utf8').replace(/; upgrade-insecure-requests/g, ''));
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
const near = (a, b, d = 0.6) => Math.abs(a - b) <= d;
const measures = {};

const SOURCE_SITE = path.join(TOOLS, '..', 'site');
const BUNDLED = !existsSync(path.join(site, 'js', 'card3d.js'));
const CARD3D_REL = BUNDLED
  ? `js/c/${readdirSync(path.join(site, 'js', 'c')).find((f) => /^card3d-[A-Z0-9]+\.js$/.test(f))}`
  : 'js/card3d.js';
const VIEWER_REL = BUNDLED
  ? `assets/${readdirSync(path.join(site, 'assets')).find((f) => /^viewer-[0-9a-f]+\.js$/.test(f))}`
  : 'watch3d.js';

// The reasons a card gives are the ones the watch's own page gives (checked in source, and verified present in dist/ bundles too).
{
  const table = (f) => { const s = readFileSync(path.join(SOURCE_SITE, ...f.split('/')), 'utf8'); return [(/FAILED = '([^']*)'/.exec(s) || [])[1], ...[...s.matchAll(/^\s*(W[1-8]): '([^']*)',$/gm)].map((m) => [m[1], m[2]])]; };
  const a = table('watch3d.js'), b = table('js/card3d.js');
  let same = JSON.stringify(a) === JSON.stringify(b) && a.length === 9;
  if (same && BUNDLED) {
    const vText = readFileSync(path.join(site, VIEWER_REL), 'utf8');
    const cText = readFileSync(path.join(site, CARD3D_REL), 'utf8');
    same = [a[0], ...a.slice(1).map(([, msg]) => msg)].every((msg) => vText.includes(msg) && cText.includes(msg));
  }
  ok(same, 'the reasons W1 to W8 read the same on a card and on the watch’s page');
}

const photo = (key, root = '#picks') => `${root} .card[data-key="${key}"] .photo`;
const btn = (key) => `${photo(key)} > .btn3d`;
async function open(context, query = '') {
  const page = await context.newPage(), asked = [], errors = [];
  page.on('request', (r) => asked.push(new URL(r.url()).pathname));
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errors.push(m.text()); });
  await page.goto(`${BASE}picks/${query}`);
  await page.waitForSelector('#pickGrid .card');
  await page.waitForLoadState('networkidle');
  return { page, asked, errors };
}
const is = (page, sel, cls, timeout = 90000) => page.waitForFunction(([s, c]) => { const e = document.querySelector(s); return e && e.classList.contains(c); }, [sel, cls], { timeout });
const box = (page, sel) => page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }, sel);
/** The live stage as it stands. */
const stage = (page) => page.evaluate(async (rel) => {
  const h = (await import(new URL(`../${rel}`, location.href).href)).stageNow();
  if (!h) return null;
  const p = h.canvas.parentElement.querySelector('canvas') === h.canvas;
  return { id: h.about.id, model: h.model, running: h.running, turning: h.turning, quality: h.quality, own: p, label: h.canvas.getAttribute('aria-label'), touch: getComputedStyle(h.canvas).touchAction,
    canvases: document.querySelectorAll('.photo canvas').length };
}, CARD3D_REL);
/** The watch as drawn: the box of what isn't the white ground, and its pixels, to tell a zoom from a turn from nothing. */
async function drawn(page, key) {
  const { width, height, channels: n, px: data } = readPng(await page.locator(`${photo(key)} canvas`).screenshot());
  let x0 = width, x1 = 0, y0 = height, y1 = 0;
  for (let y = 6; y < height - 6; y++) for (let x = 6; x < width - 6; x++) {   // the focus ring runs along the edge
    if (y > height * 0.85 && x < width * 0.4) continue;   // the button
    const i = (y * width + x) * n;
    if (data[i] + data[i + 1] + data[i + 2] < 690) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  }
  return { w: x1 - x0, h: y1 - y0, width, height, data, n };
}
/** The share of the picture that differs between two of them. */
const differs = (a, b) => { let d = 0; for (let i = 0; i < a.data.length; i += a.n) if (Math.abs(a.data[i] - b.data[i]) > 40) d++; return d / (a.width * a.height); };
/** The same for the middle of the picture, between the mark at the top and the button at the bottom, which change with focus and the pointer. */
const middle = (p) => { const row = p.width * p.n, y0 = Math.round(p.height * 0.2), y1 = Math.round(p.height * 0.8); return { ...p, height: y1 - y0, data: p.data.subarray(y0 * row, y1 * row) }; };
const press = async (page, key) => { await page.locator(btn(key)).scrollIntoViewIfNeeded(); await page.click(btn(key)); };
const focused = (page) => page.evaluate(() => document.activeElement && (document.activeElement.getAttribute('aria-label') || document.activeElement.textContent));
const toggleText = (page, key) => page.locator(btn(key)).innerText();
const renderer = (page) => page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'); const x = g && g.getExtension('WEBGL_debug_renderer_info'); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : 'none'; });
const lose = (page) => page.evaluate(() => document.querySelector('.photo canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());

/** What every browser and size must do. */
async function common(name, context, touch) {
  const { page, asked, errors } = await open(context);
  const say = (yes, what, more) => ok(yes, `${name}: ${what}`, more);
  console.log(`${name}: drawn by ${await renderer(page)}`);
  say(!asked.some((p) => /watch3d|watches(?:-[0-9a-f]+)?\.js|card3d/.test(p)), 'nothing of the 3D watch is fetched before the press');
  const b = await box(page, btn('t-one')), f = await box(page, photo('t-one')), card = await box(page, '#picks .card[data-key="t-one"]');
  say(!touch || b.h >= 44, 'the button is tall enough to press', `${b.h}px`);
  say(near(b.x, f.x) && b.x + b.w <= f.x + f.w, 'the button is inside the picture');
  say(await page.locator(btn('t-one')).getAttribute('aria-label') === 'View in 3D: Test one "&" only', 'the button’s spoken name has the watch in it');
  say(await page.locator('#picks .card:not(:has([data-watch3d])) .btn3d').count() === 0, 'a card with no 3D watch has no button');

  await press(page, 't-one');
  await is(page, photo('t-one'), 'is-3d');
  let s = await stage(page), g = await box(page, photo('t-one')), c = await box(page, '#picks .card[data-key="t-one"]');
  say(s.id === 'black-bay-58-gmt' && s.running, 'the press shows the watch, running', `quality ${s.quality}`);
  say(near(g.w, f.w, 0.1) && near(g.h, f.h, 0.1) && near(c.h, card.h, 0.1), 'the picture and the card keep their size', `${f.w} x ${f.h}`);
  say(await toggleText(page, 't-one') === 'Show photo' && await focused(page) === 'Show photo: Test one "&" only', 'the button now says Show photo and still has the focus', await focused(page));
  say(/pan-y/.test(s.touch), 'a finger going up or down is the page’s', s.touch);
  say(await page.locator(`${photo('t-one')} [role="status"]`).innerText() === '3D watch shown. Drag to rotate it.', 'a screen reader is told');
  await page.waitForTimeout(1600);
  say((await stage(page)).turning, 'it turns by itself');
  if (shots && !touch) await page.locator(photo('t-one')).screenshot({ path: path.join(shots, `check-${name}-live.png`) });

  await press(page, 't-two');
  await page.evaluate(() => { window.__first = document.querySelector('.photo canvas') && document.querySelector('.photo canvas').getContext('webgl2'); });
  await is(page, photo('t-two'), 'is-3d');
  s = await stage(page);
  say(s.id === 'formex-essence-39-white' && s.canvases === 1, 'a second card’s press shows that watch, and there is one canvas', `${s.id}, ${s.canvases}`);
  say(await toggleText(page, 't-one') === 'View in 3D' && !(await page.locator(photo('t-one')).getAttribute('class')).includes('is-'), 'the first card is a photo again');

  const gl = await page.evaluateHandle(() => document.querySelector('.photo canvas').getContext('webgl2'));
  await page.click(btn('t-two'));
  await page.waitForFunction((x) => x.isContextLost(), gl, { timeout: 3000 }).catch(() => {});
  say(await gl.evaluate((x) => x.isContextLost()) && !(await stage(page)) && await page.locator('.photo canvas').count() === 0, 'Show photo frees the graphics memory');
  say(await page.locator(`${photo('t-two')} img`).isVisible() && await toggleText(page, 't-two') === 'View in 3D', 'and the photo is back');

  await press(page, 't-family');
  await is(page, photo('t-family'), 'is-3d');
  s = await stage(page);
  say(s.id === 'datejust-36-126233' && s.model === WIDER, 'a version of another size of the family is the one shown', `${s.id} ${s.model}`);
  say(await page.locator('#picks .card[data-key="t-family"] .page3d a').getAttribute('href') === `/watch/datejust-41-126300/?ref=${WIDER}`, 'the link to its 3D page names the version');

  // Two presses while the first watch is still loading: the last one asked for is the one that comes.
  await page.evaluate((keys) => { for (const k of keys) document.querySelector(k).click(); }, [btn('t-one'), btn('t-two')]);
  await is(page, photo('t-two'), 'is-3d');
  await page.waitForTimeout(500);
  s = await stage(page);
  say(s.id === 'formex-essence-39-white' && s.canvases === 1, 'two quick presses end with the last one, alone');

  const q = '#picks .card[data-key="t-quartz"]';
  say(await page.locator(`${q} .reserve`).count() === 0 && !/undefined|NaN/.test(await page.locator(q).innerText()) && /Battery\s*About 3 years/.test(await page.locator(q).innerText()), 'a pick with no power reserve has a battery line and no reserve bar');
  await page.click('#pfilter [data-k="long"]');
  await page.waitForTimeout(200);
  say(await page.locator(q).count() === 0 && await page.locator('#picks .card').count() > 0, 'and is not under 65+ hour reserve');
  say(!(await stage(page)), 'a filter that redraws the cards closes the live one');
  await page.click('#pfilter [data-k="all"]');
  await press(page, 't-quartz');
  await is(page, photo('t-quartz'), 'is-3d');
  say((await stage(page)).id === 'tissot-prx-40-quartz', 'a quartz card shows its watch', (await stage(page)).id);

  say(await page.locator('#picks .card[data-key="t-money"]').count() === 0, 'a Money no object card is not in All');
  await page.click('#pfilter [data-k="nolimit"]');
  await page.waitForTimeout(200);
  await press(page, 't-money');
  await is(page, photo('t-money'), 'is-3d');
  say((await stage(page)).id === 'patek-5172g', 'under Money no object it shows its watch', (await stage(page)).id);

  // The mark of a cool movement (site/js/cool.js): only on a pick that has one, opens the 3D watch turned to it, and turns it back.
  const mark = `${photo('t-money')} > .cool3d`, m = await box(page, mark), pic = await box(page, photo('t-money')), tall = (await box(page, '#picks .card[data-key="t-money"]')).h;
  const on = () => page.locator(mark).getAttribute('aria-pressed'), told = () => page.locator(`${photo('t-money')} [role="status"]`).innerText();
  say(await page.locator('.cool3d').count() > 0 && await page.evaluate(() => [...document.querySelectorAll('.cool3d')].every((e) => e.parentElement.querySelector('.btn3d') && e.closest('.card').querySelector('.cool-why'))), 'every mark of a cool movement has a 3D watch to open and says why on the card');
  say((!touch || m.h >= 44) && m.x + m.w <= pic.x + pic.w + 1, 'the mark is inside the picture and tall enough to press', `${m.h}px`);
  say(/^Cool movement: /.test(await page.locator(mark).getAttribute('aria-label')) && await on() === 'false', 'its spoken name has its words and the watch in it');
  await page.click(mark); await page.waitForTimeout(1600);
  const back = await drawn(page, 't-money');
  say(await on() === 'true' && /levers move/.test(await told()), 'on a live card the mark turns the watch and says why', await told());
  await page.click(mark); await page.waitForTimeout(1600);
  const front = differs(middle(back), middle(await drawn(page, 't-money')));
  say(await on() === 'false' && front > 0.1, 'pressed again it turns the watch back', `${(100 * front).toFixed(1)}% differs`);
  await page.click(btn('t-money'));
  await page.waitForFunction((q) => !document.querySelector(q).classList.contains('is-3d'), photo('t-money'));   // the photo again, before the next press
  await page.locator(mark).focus(); await page.keyboard.press('Enter');
  await is(page, photo('t-money'), 'is-3d'); await page.waitForTimeout(2500);   // longer than the slow turn's first wait
  const off = differs(middle(back), middle(await drawn(page, 't-money')));
  say(await on() === 'true' && /levers move/.test(await told()) && off < 0.05, 'on a photo, by keyboard, it opens the watch already turned to its movement, and holds it there', `${(100 * off).toFixed(1)}% differs; ${await told()}`);
  say(near((await box(page, '#picks .card[data-key="t-money"]')).h, tall, 0.1), 'and the card keeps its height');
  await page.click(btn('t-money'));
  await page.waitForFunction((q) => !document.querySelector(q).classList.contains('is-3d'), photo('t-money'));
  say(await on() === 'false', 'Show photo lets the mark go');
  await page.click('#pfilter [data-k="all"]');

  // The graphics taken away: started again by itself twice, then the reason and the two buttons.
  await press(page, 't-one');
  await is(page, photo('t-one'), 'is-3d');
  for (const n of [1, 2]) { await lose(page); await is(page, photo('t-one'), 'is-loading'); await is(page, photo('t-one'), 'is-3d'); say(true, `lost graphics come back by themselves, time ${n}`, `quality ${(await stage(page)).quality}`); }
  await lose(page);
  await is(page, photo('t-one'), 'is-failed');
  const why = await page.locator('.live3d-fail p').innerText();
  say(/\(W4\)\.$/.test(why), 'a third time in a minute gives the reason', why);
  const [fp, fb] = [await box(page, photo('t-one')), await box(page, '.live3d-fail .btn3d')];
  say(near(fp.h, f.h, 0.1) && fb.x + fb.w <= fp.x + fp.w + 0.6 && await page.evaluate(() => { const e = document.querySelector('.live3d-fail'); return e.scrollHeight <= e.clientHeight; }), 'the reason fits the picture');
  if (shots) await page.locator('#picks .card[data-key="t-one"]').screenshot({ path: path.join(shots, `failure-${name}.png`) });
  await page.click('.live3d-fail .btn3d');
  await is(page, photo('t-one'), 'is-3d');
  say(await focused(page) === 'Show photo: Test one "&" only', 'Try again brings the watch, and the focus stays on the card');
  await page.click(btn('t-one'));
  // Losing the graphics on purpose is all the console should have to say.
  say(!errors.length, 'no errors on the page', errors.slice(0, 3).join(' | '));
  await page.close();
}

async function desktop(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
  await common('desktop', context, false);
  const { page } = await open(context), say = (yes, what, more) => ok(yes, `desktop: ${what}`, more);
  const look = () => drawn(page, 't-one');

  // The keyboard alone.
  await page.locator(btn('t-one')).focus();
  await page.keyboard.press('Enter');
  await is(page, photo('t-one'), 'is-3d');
  await page.keyboard.press('Tab');
  say(await page.evaluate(() => document.activeElement.tagName) === 'CANVAS', 'Tab goes from the button to the watch', await focused(page));
  say(await page.evaluate(() => document.activeElement.getAttribute('aria-keyshortcuts')) === '+ - 0 Space', 'the watch’s keys are zoom, reset and turn');
  await page.keyboard.press('n'); await page.keyboard.press('f');
  say(!(await page.evaluate(async (rel) => (await import(new URL(`../${rel}`, location.href).href)).stageNow().night, CARD3D_REL)) && !(await page.evaluate(() => document.querySelector('html[data-full="yes"]'))), 'N and F do nothing in a card');
  await page.waitForTimeout(1200);
  await page.keyboard.press(' ');
  await page.waitForTimeout(300);
  say(!(await stage(page)).turning, 'Space stops the turning');
  const c0 = await look();
  await page.keyboard.press('-'); await page.keyboard.press('-');
  await page.waitForTimeout(700);
  const c1 = await look();
  say(c1.w < c0.w * 0.95, 'the minus key zooms out', `${c0.w} to ${c1.w}px wide`);

  // The wheel scrolls the page; with Ctrl it zooms.
  const b = await box(page, photo('t-one'));
  await page.mouse.move(b.x + b.w / 2, b.y + b.h / 2);
  const y0 = await page.evaluate(() => scrollY);
  await page.mouse.wheel(0, 120);
  await page.waitForTimeout(500);
  const y1 = await page.evaluate(() => scrollY);
  say(y1 - y0 > 60 && near((await look()).w, c1.w, 3), 'the wheel over the watch scrolls the page and zooms nothing', `${y1 - y0}px`);
  await page.keyboard.down('Control'); await page.mouse.wheel(0, 240); await page.keyboard.up('Control');
  await page.waitForTimeout(500);
  const c2 = await look();
  say(c2.w < c1.w * 0.95 && await page.evaluate(() => scrollY) === y1, 'Ctrl and the wheel zoom the watch and not the page');
  await page.locator(`${photo('t-one')} canvas`).press('0');   // back to its full size: small, it is too little of the picture to tell by
  await page.waitForTimeout(1500);
  const c3 = await look();
  say(near(c3.w, c0.w, 6), 'the 0 key puts the view back', `${c2.w} to ${c3.w}px wide`);
  const d = await box(page, photo('t-one'));
  await page.mouse.move(d.x + d.w / 2, d.y + d.h / 2); await page.mouse.down(); await page.mouse.move(d.x + d.w / 2 + 90, d.y + d.h / 2, { steps: 6 }); await page.mouse.up();
  await page.waitForTimeout(400);
  { const m = differs(await look(), c3); say(m > 0.05, 'a drag turns the watch', `${(m * 100).toFixed(1)}% of the picture differs`); }

  // Out of view it pauses, and goes on when it is back; a window over the page pauses it too.
  await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  await page.waitForFunction(async (rel) => !(await import(new URL(`../${rel}`, location.href).href)).stageNow().running, CARD3D_REL, { timeout: 5000 }).then(() => say(true, 'far out of view it pauses'), () => say(false, 'far out of view it pauses'));
  await page.locator(photo('t-one')).scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  say((await stage(page)).running, 'back in view it runs');
  await page.click(`${photo('t-two')} .zoom`);
  await page.waitForTimeout(200);
  say(!(await stage(page)).running, 'under a window over the page it pauses');

  // The pick's own window.
  const own = '#shot .photo', ob = await box(page, own);
  await page.click(`${own} > .btn3d`);
  await is(page, own, 'is-3d');
  const oc = await box(page, own), s = await stage(page);
  say(s.running && s.canvases === 1 && near(oc.h, ob.h, 0.1) && near(oc.w, ob.w, 0.1), 'the pick’s own window shows it too, at the photo’s size', `${oc.w} x ${oc.h}`);
  say(!(await page.locator(photo('t-one')).getAttribute('class')).includes('is-'), 'and the card under it is a photo again');
  if (shots) await page.locator('#shot').screenshot({ path: path.join(shots, 'window-3d.png') });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  say(!(await stage(page)), 'closing the window frees it');

  // A file that does not arrive, on a page that has none of them yet.
  await page.close();
  const { page: bare } = await open(context), file = /\/watches\/formex-essence-39-white\//;
  await bare.route(file, (r) => r.fulfill({ status: 404, body: 'no' }));
  await press(bare, 't-two');
  await is(bare, photo('t-two'), 'is-failed', 60000);
  say(/\(W5\)\.$/.test(await bare.locator('.live3d-fail p').innerText()), 'a file that is not there gives W5');
  if (shots) await bare.locator('#picks .card[data-key="t-two"]').screenshot({ path: path.join(shots, 'failure-W5.png') });
  await bare.unroute(file);
  await bare.click('.live3d-fail .btn3d');
  await is(bare, photo('t-two'), 'is-3d');
  say(true, 'and Try again shows the watch once it is');
  await bare.route(`**/${CARD3D_REL}*`, (r) => r.abort());
  await bare.reload();
  await bare.waitForSelector(btn('t-family'));
  await press(bare, 't-family');
  await bare.waitForURL(/\/watch\/datejust-41-126300\/\?ref=/, { timeout: 10000 }).then(() => say(true, 'with no card3d.js the button opens the watch’s page'), () => say(false, 'with no card3d.js the button opens the watch’s page', bare.url()));
  await context.close();
}

/** A finger, by the browser's own events, so that its scrolling is the real one. */
async function finger(page, x, y, dx, dy) {
  const cdp = await page.context().newCDPSession(page), send = (type, px, py) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: px, y: py }] });
  await send('touchStart', x, y);
  for (let i = 1; i <= 10; i++) { await send('touchMove', x + dx * i / 10, y + dy * i / 10); await page.waitForTimeout(16); }
  await send('touchEnd');
  await page.waitForTimeout(500);
}
async function small(browser, name, width, height, scale) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  await common(name, context, true);
  const { page } = await open(context), say = (yes, what, more) => ok(yes, `${name}: ${what}`, more);
  say(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'the page is no wider than the screen');
  await press(page, 't-one');
  await is(page, photo('t-one'), 'is-3d');
  for (const when of ['', ' after a tap on it']) {
    const b = await box(page, photo('t-one')), y0 = await page.evaluate(() => scrollY);
    await finger(page, b.x + b.w / 2, b.y + b.h * 0.6, 0, -140);
    const y1 = await page.evaluate(() => scrollY);
    say(y1 - y0 > 70, `a swipe up that starts on the watch scrolls the page${when}`, `${Math.round(y1 - y0)}px`);
    await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y0);
    await page.touchscreen.tap(b.x + b.w / 2, b.y + b.h / 2);
    await page.waitForTimeout(400);
  }
  const c0 = await drawn(page, 't-one'), b = await box(page, photo('t-one')), y0 = await page.evaluate(() => scrollY);   // the picture first: taking it can scroll
  await finger(page, b.x + b.w * 0.08, b.y + b.h / 2, 120, 4);   // from the ground beside the watch: on its bezel, the finger would turn that
  const turned = differs(await drawn(page, 't-one'), c0);
  say(turned > 0.05 && Math.abs(await page.evaluate(() => scrollY) - y0) < 2, 'a swipe sideways turns the watch and leaves the page', `${(turned * 100).toFixed(1)}% of the picture differs`);
  await context.close();
}

/** The pictures for the report, of real picks, and what one live card costs. */
async function pictures(browser, name, options) {
  const context = await browser.newContext({ ...options, serviceWorkers: 'block' });
  const { page } = await open(context);
  for (const key of Object.keys(REAL)) {
    const card = `#picks .card[data-key="${key}"]`;
    await page.evaluate((k) => { location.href = `?pick=${k}`; }, key);
    await page.waitForSelector(card);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3200);   // the mark on a card that was jumped to fades
    await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'start', behavior: 'instant' }), card);
    await page.mouse.move(0, 0);
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(shots, `${name}-${key}-photo.png`) });
    const heap = () => page.evaluate(() => (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null));
    const before = await heap(), t0 = Date.now();
    await press(page, key);
    await is(page, photo(key), 'is-3d');
    const ms = Date.now() - t0;
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    await page.evaluate((s) => document.querySelector(s).scrollIntoView({ block: 'start', behavior: 'instant' }), card);
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(shots, `${name}-${key}-3d.png`) });
    const frames = await page.evaluate(() => new Promise((done) => { const t = []; const f = (n) => { t.push(n); if (t.length < 181) requestAnimationFrame(f); else { const d = t.slice(1).map((x, i) => x - t[i]).sort((a, b) => a - b); done({ median: +d[90].toFixed(1), p95: +d[171].toFixed(1), worst: +d[179].toFixed(1) }); } }; requestAnimationFrame(f); }));
    const report = await page.evaluate(async (rel) => { const h = (await import(new URL(`../${rel}`, location.href).href)).stageNow(), c = h.canvas; return { quality: h.quality, canvas: `${c.width}x${c.height}`, ...Object.fromEntries(['triangles', 'drawCalls', 'geometries', 'textures'].map((k) => [k, h.report[k]])) }; }, CARD3D_REL);
    measures[`${name} ${key}`] = { pressToShownMs: ms, frameMs: frames, heapMB: [before, await heap()], ...report };
    await page.click(btn(key));
    await page.waitForTimeout(300);
    measures[`${name} ${key}`].heapAfterMB = await heap();
  }
  await context.close();
}

/** Each real pick with a 3D watch, reached by its own link: the button is there and brings that watch. */
async function every(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
  const { page, errors } = await open(context);
  console.log(`every: drawn by ${await renderer(page)}`);
  const [n, of] = (process.env.SHARE || '1/1').split('/').map(Number);
  const all = JSON.parse(picks()).picks.filter((p) => p.watch3d && !p.key.startsWith('t-'));
  for (const p of all.slice(Math.floor((n - 1) * all.length / of), Math.floor(n * all.length / of))) {
    try {
      await page.goto(`${BASE}picks/?pick=${p.key}`);
      await page.waitForSelector(btn(p.key), { timeout: 15000 });
      await press(page, p.key);
      await is(page, photo(p.key), 'is-3d');
      const s = await stage(page);
      const right = p.watch3dRef ? s.model === p.watch3dRef : s.id === p.watch3d;
      ok(right, `every: ${p.key} shows ${p.watch3d}`, `${s.id} ${s.model || ''}`);
    } catch (err) { ok(false, `every: ${p.key}`, String(err).split('\n')[0]); }
  }
  ok(errors.length === 0, 'every: nothing in the console', errors.slice(0, 3).join(' | '));
  await context.close();
}

const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, TABLET = { viewport: { width: 820, height: 1180 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
async function part(name) {
  if (name === 'webkit') {
    const browser = await webkit.launch({ headless: true, ...(process.env.WK ? { executablePath: process.env.WK } : {}) });
    try { await common('webkit iPhone 15', await browser.newContext({ ...devices['iPhone 15'], serviceWorkers: 'block' }), true); } finally { await browser.close(); }
    return;
  }
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME || '/usr/bin/chromium', args: ['--headless=new', '--enable-gpu', '--enable-precise-memory-info'] });
  try {
    if (name === 'every') { await every(browser); return; }
    if (name === 'desktop') await desktop(browser);
    if (name === 'tablet') await small(browser, 'tablet', 820, 1180, 2);
    if (name === 'phone') await small(browser, 'phone', 390, 844, 3);
    if (shots) await pictures(browser, name, { desktop: { viewport: { width: 1440, height: 900 } }, tablet: TABLET, phone: PHONE }[name]);
  } finally { await browser.close(); }
}
for (const p of parts) {
  const free = await takeCard('picks-3d-check.mjs');
  try { await part(p); } catch (err) { ok(false, `${p}: stopped`, String(err && err.stack || err).split('\n').slice(0, 4).join(' ')); } finally { free(); }
}
if (shots) writeFileSync(path.join(shots, `measures-${parts.join('-')}.json`), JSON.stringify(measures, null, 1));
server.close();
console.log(`${checks - failed} of ${checks} checks pass`);
process.exit(failed ? 1 : 0);
