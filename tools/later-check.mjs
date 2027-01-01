#!/usr/bin/env node
// The movement behind a glass back is drawn a moment after the first picture (site/watch3d/kit/later.js). This looks at what that must never
// do: show a back whose movement is not all there, or change the front.
//
//   node tools/later-check.mjs [<watch id> ...]            plain node, no browser: how many parts of each version wait, and which are kept in the
//                                                          first picture (kit/later-kept.js); fails on a kept name that no version has
//   node tools/later-check.mjs <site-url> [<watch id>[@<reference>] ...]  headless Chromium, with the time running as for a reader. Fails unless
//     1. the front is the same picture before the movement has come and after;
//     2. it comes by itself while the front shows, and says so (handle.movement.ready);
//     3. no picture is ever drawn from behind without all of it: a tap on Case back at once or up to a second later, a jump there, a page that
//        opens there, a drag, another watch or model shown from the back, and the views from behind on the wrist;
//     4. a rotor taken off or put back before it has come is as it should be.
//   Settings: see tools/watch3d-browser.mjs.
import path from 'node:path';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), W = path.join(ROOT, 'site/watch3d'), args = process.argv.slice(2);

if (!/^https?:/.test(args[0] || '')) {
  const { makeRenderer } = await import('./bake/node-page.mjs'), S = await import('./bake/shapes.js'), T = await import(path.join(W, 'vendor/three.module.js'));
  const { makeMaterials } = await import(path.join(W, 'kit/materials.js')), { partsOf } = await import(path.join(W, 'kit/later.js')), { KEPT } = await import(path.join(W, 'kit/later-kept.js'));
  const camera = new T.PerspectiveCamera(); camera.position.set(0, 0, 150); let bad = 0;
  for (const id of args.length ? args : [...new Set([...readdirSync(path.join(W, 'watches')), ...Object.keys(KEPT)])].sort()) {
    const mod = await import(path.join(W, 'watches', id, 'index.js')), unseen = new Set(Array.isArray(KEPT[id]) ? KEPT[id] : []), counts = new Map();
    for (const v of S.versionsOf(mod.about)) {
      const built = await S.buildAt(mod, v, { makeMaterials, renderer: makeRenderer(), camera, frozen: true });
      built.group.traverse((o) => unseen.delete(o.name));
      const n = partsOf(built.group, id).length; counts.set(n, [...(counts.get(n) || []), v.key]); try { built.dispose?.(); } catch { /* nothing to free here */ }
    }
    const says = [...counts].map(([n, k]) => (counts.size > 1 ? `${n} (${k.length > 3 ? `${k.length} versions` : k.join(', ')})` : n)).join('; ');
    if (says !== '0' || KEPT[id]) console.log(`${unseen.size ? 'FAIL' : 'ok  '} ${id}: ${says} parts wait${KEPT[id] === true ? ', none may: its movement shows from the front' : KEPT[id] ? `, kept: ${KEPT[id].join(', ')}` : ''}${unseen.size ? `; no part is called ${[...unseen].join(', ')}` : ''}`);
    if (unseen.size) bad++;
  }
  process.exit(bad ? 1 : 0);
}

const lib = await import('./watch3d-browser.mjs');
await lib.run(async () => {
  const [url, ...ids] = args, base = url.replace(/\/?$/, '/'), reasons = [], watches = ids.length ? ids : ['farer-resolute-iii', 'octo-finissimo', 'gs-birch'];
  const check = (ok, words, why = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${words}${why ? ` (${why})` : ''}`); if (!ok) reasons.push(words); };
  await lib.withPage({ width: 900, height: 900 }, async (page) => {
    await page.goto(`${base}watch3d/kit/stage.js`);   // a file the published site has too (kit/later.js is joined to others there, and the page for a missing file lets no script run)
    await page.evaluate(`(${inPage})(${JSON.stringify(base)})`);
    for (const id of watches) {
      const [watch, model] = id.split('@');
      const one = (name, opts = {}) => page.evaluate(`LATER.open(${JSON.stringify(watch)}, ${JSON.stringify({ model, ...opts })}).then(() => LATER.${name})`).then((r) => JSON.parse(r));
      const clean = (r, words) => check(!r.bad && r.whole && r.behind && r.pictures > 0, `${id}: ${words}`, `${r.pictures} pictures from behind${r.bad ? `, ${r.bad} without all of the movement` : ''}${r.behind ? '' : ', but the camera is not there'}${r.whole ? '' : ', and it never came'}`);
      let r = await one('front()');
      if (!r.waited) { check(false, `${id}: its movement waits`); continue; }
      check(r.over === 0, `${id}: the front is the same before and after it comes`, `${r.over} pixels differ by more than 1 of 255, ${r.any} at all`);
      r = await one(`front(['wearer', 'above'])`, { wrist: true }); check(r.over === 0, `${id}: so is the watch on the wrist`, `${r.over} pixels differ by more than 1 of 255, ${r.any} at all`);
      r = await one('comes()'); check(r.came === true && r.whole && !r.coming, `${id}: it comes by itself`, `${r.ms} ms after the first picture`);
      for (const ms of [0, 50, 300, 1000]) clean(await one(`act(${ms}, (H) => H.setView('back'))`), `Case back pressed after ${ms} ms`);
      clean(await one(`act(0, (H) => H.setView('back', true))`), 'the back at once');
      clean(await one(`act(0, (H) => H.setView('back', true), false)`), 'the back at once, in a single picture');
      clean(await one(`act(0, (H) => H.setView('back', true))`, { opens: 'back' }), 'a page that opens on the back');
      clean(await one(`act(0, (H) => H.setCamera('200,10,120', true))`, { opens: '200,10,120' }), 'a page that opens with a camera behind the watch');
      clean(await one(`act(0, (H) => { H.setRotor('hidden'); H.setView('back'); })`), 'the rotor taken off at once, then the back');
      clean(await one(`act(0, async (H) => { H.setRotor('hidden'); H.setRotor('free'); H.setView('back'); })`), 'the rotor taken off and put back at once, then the back');
      clean(await one(`act(0, async (H) => { H.setView('back', true); await H.show(${JSON.stringify(watch)}${model ? `, { model: ${JSON.stringify(model)} }` : ''}); H.setView('back', true); H.start(); })`), 'the watch shown anew from the back');
      clean(await one(`act(0, async (H) => { const o = H.options, all = o ? o.models.map((m) => m.ref) : []; H.setView('back', true); if (all.length > 1) await H.setModel(all.find((x) => x !== H.model)); H.setView('back', true); })`), 'another model from the back');
      clean(await one(`act(0, (H) => H.setWrist(true, 'handback'))`, { wrist: true }), 'on the wrist, then Case back');
      clean(await one(`act(0, async () => {})`, { wrist: true, wristStop: 'handback' }), 'a page that opens on the wrist, on Case back');
      // a real pointer: across the watch's front and round to its back
      await page.evaluate(`LATER.open(${JSON.stringify(watch)}, ${JSON.stringify({ model })}).then(() => LATER.watch())`);
      const to = (type, x) => page.send('Input.dispatchMouseEvent', { type, x, y: 250, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
      await to('mousePressed', 60); for (let x = 60; x <= 860; x += 40) await to('mouseMoved', x); await to('mouseReleased', 860);
      clean(JSON.parse(await page.evaluate('LATER.told(1500)')), 'dragged round to the back at once');
    }
  });
  if (reasons.length) { console.log(`${reasons.length} of them failed`); return 1; }
  console.log('OK'); return 0;
});

/** Runs in the page: window.LATER. */
async function inPage(base) {
  document.documentElement.innerHTML = '<head><style>html,body{margin:0;height:100%;background:#17181a}#s{position:fixed;inset:0}</style></head><body><div id="s"></div></body>';
  const { mount } = await import(`${base}watch3d/kit/stage.js`), wait = (ms) => new Promise((y) => setTimeout(y, ms));
  // Every picture, as it is drawn: the draws into the page's own canvas that are not held to a corner of it. What holds when the script that drew it ends is what it shows.
  let H = null, seen = { pictures: 0, bad: 0 }, noted = false;
  const note = () => { noted = false; if (!H || !H.movement.seen) return; seen.pictures++; if (!H.movement.whole) seen.bad++; };
  for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
    const was = WebGL2RenderingContext.prototype[k];
    WebGL2RenderingContext.prototype[k] = function (...a) { if (!noted && this.getParameter(this.FRAMEBUFFER_BINDING) === null && !this.isEnabled(this.SCISSOR_TEST)) { noted = true; queueMicrotask(note); } return was.apply(this, a); };
  }
  const still = Date, AT = new Date(2026, 10, 26, 10, 8, 30).getTime();
  window.LATER = {
    async open(watch, opts) {
      if (H) H.dispose(); H = null; seen = { pictures: 0, bad: 0 };
      H = await mount(document.getElementById('s'), { watch, light: 'case', fullscreen: false, ...opts });
    },
    watch() { seen = { pictures: 0, bad: 0 }; H.start(); },
    async told(ms) { await wait(ms); return JSON.stringify({ ...seen, whole: H.movement.whole, behind: H.movement.seen }); },
    async act(ms, go, running = true) { seen = { pictures: 0, bad: 0 }; if (running) H.start(); if (ms) await wait(ms); await go(H); return LATER.told(1800); },
    async comes() { const t = performance.now(); H.start(); const came = await Promise.race([H.movement.ready, wait(15000)]), ms = Math.round(performance.now() - t); await wait(100); return JSON.stringify({ came, ms, whole: H.movement.whole, coming: H.report.coming }); },
    /** The front before and after, with the clock standing still. */
    async front(VIEWS = ['front', 'hero']) {
      window.Date = class extends still { constructor(...a) { if (a.length) super(...a); else super(AT); } static now() { return AT; } };
      try {
        const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), waited = !H.movement.whole; let over = 0, any = 0;
        const picture = (view) => { H.setView(view, true); c.width = H.canvas.width; c.height = H.canvas.height; x.drawImage(H.canvas, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; };
        // Chromium without a window now and then loses a part from a picture, on any watch and wherever the movement is, and smooths the outline of the
        // watch in one of two ways, changing between them when it likes. So each view is taken many times and the pictures are sorted into kinds that are
        // alike. One kind has to have come before and after: 4 times or more on one side, and twice or more on the other.
        const apart = (a, b, by) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) > by || Math.abs(a[i + 1] - b[i + 1]) > by || Math.abs(a[i + 2] - b[i + 2]) > by) n++; return n; };
        const take = async (view, kinds) => { for (let n = 0; n < 31; n++) { const a = picture(view), k = kinds.find((k) => !apart(k.a, a, 1)); if (k) k.n++; else kinds.push({ a, n: 1 }); await wait(20); } };
        for (const v of VIEWS) await take(v, []);      // once round first: the wrist's light keeps something of the view before
        const before = VIEWS.map(() => []), after = VIEWS.map(() => []), least = VIEWS.map(() => [Infinity, 0]);
        for (let n = 0; n < 2; n++) for (let k = 0; k < VIEWS.length; k++) await take(VIEWS[k], before[k]);
        const held = !H.movement.whole; H.movement.now(); if (!held) throw new Error('the movement came while the front was being looked at');
        for (let n = 0; n < 4 && least.some((l) => l[0]); n++) for (let k = 0; k < VIEWS.length; k++) {
          await take(VIEWS[k], after[k]);
          for (const a of before[k]) for (const b of after[k]) if (Math.min(a.n, b.n) > 1 && Math.max(a.n, b.n) > 3) { const d = apart(a.a, b.a, 1); if (d < least[k][0]) least[k] = [d, apart(a.a, b.a, 0)]; }
        }
        for (const [o, a] of least) { over += o; any += a; } if (!Number.isFinite(over)) throw new Error('no two pictures of a view were alike');
        return JSON.stringify({ waited, over, any });
      } finally { window.Date = still; }
    },
  };
}
