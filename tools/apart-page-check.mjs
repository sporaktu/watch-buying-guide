#!/usr/bin/env node
// Checks the views of a watch taken apart as a reader has them (docs/watch3d-apart.md), in headless Chromium with real pointer and touch
// events. What the parts are, and that none stands in another, is looked at by tools/apart-check.mjs in plain node. It fails unless
//   1. nothing of it is fetched or shown without the address's `parts`, nor with it on the wrist;
//   2. exploded: the watch comes apart by itself, the slider puts it together and takes it apart, and the whole watch is then where it was;
//   3. a part under the mouse, and one tapped, says its name and the maker's number; Names writes them on the parts;
//   4. table: the movement's parts fill the picture, a drag slides the table, and the names are there; under the wheel's pointer and under each of two
//      fingers that part and turn the same part stays;
//   5. movement: a drag on the rotor turns it, one beside it turns the movement, and Camera's Free, Out of the way and Hidden work;
//   6. on the wrist the watch is whole again and the address says so; on a phone a finger taps and slides, and no part lies under the slider,
//      on a short screen either (an iPhone's with the browser's bars showing);
//   7. the stage says how the parts are shown, and counts the triangles of that view and no other;
//   8. Take apart, the button on the foot line, opens each of the three and brings back the whole watch, as it was to the pixel: on a desktop, on a
//      phone upright and lying down (44 px and nothing over it), in full screen and from the wrist. A watch without parts has no such button, another
//      watch is whole. When the parts are refused, or nothing answers, the page says so within 20 s (60 s when refused), and its button brings them;
//   9. nothing is reported as an error.
//
//   node tools/apart-page-check.mjs http://127.0.0.1:8000/ [<dir for pictures>] [watch=<id>] [button]      (watch: the Resolute III unless said; button: 8 alone; settings: see tools/watch3d-browser.mjs)
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const lib = await import(new URL('watch3d-browser.mjs', import.meta.url).href);
const CALIBRES = { 'farer-resolute-iii': 'g101', 'farer-pembroke-iii': 'sw221', 'datejust-41-126300': '3235' }, PLAIN = 'datejust-36-126233', TIME = 'time=10:09:36&date=2026-12-30';

await lib.run(async () => {
  const words = process.argv.slice(2), just = words.at(-1) === 'button' && !!words.pop(), WATCH = (words.find((w) => w.startsWith('watch=')) || 'watch=farer-resolute-iii').slice(6), [url, dir, ...more] = words.filter((w) => !w.startsWith('watch='));
  if (!CALIBRES[WATCH]) throw new lib.UsageError(`watch= must be one of ${Object.keys(CALIBRES).join(', ')}`);
  if (!url || more.length) throw new lib.UsageError('usage: node tools/apart-page-check.mjs <site-url> [<dir for pictures>] [watch=<id>] [button]');
  const base = url.replace(/\/?$/, '/'), reasons = []; if (dir) mkdirSync(dir, { recursive: true });
  const check = (ok, words, why = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${words}${ok || !why ? '' : ` (${why})`}`); if (!ok) reasons.push(words); return ok; };

  await lib.withPage({ width: 1440, height: 900 }, async (page) => {
    const ev = (x) => page.evaluate(x), settle = (ms = 500) => page.frames(4, ms);
    const open = async (q) => { await page.goto(`${base}watch/${WATCH}/?${q}`); const s = await page.waitForWatch(); if (!s.ready) throw new Error(`${q}: ${s.why}`); await settle(600); };
    const until = async (x, ms = 40000) => { for (const t = Date.now(); Date.now() - t < ms; await lib.sleep(80)) if (await ev(`!!(${x})`)) return true; return false; };
    const shot = async (name) => { const png = await page.screenshot(); if (dir) writeFileSync(path.join(dir, `${name}.png`), png); return png; };
    const picture = async (name) => {
      await ev(`(() => { const s = document.createElement('style'); s.id = 'bare'; s.textContent = 'body *{visibility:hidden!important;transition:none!important}canvas.watch3d,#s>canvas{visibility:visible!important}'; document.head.append(s); })()`);
      await page.frames(3, 60); const png = await page.screenshot(); await ev(`document.getElementById('bare').remove()`); if (dir && name) writeFileSync(path.join(dir, `${name}.png`), png); return lib.readPng(png);
    };
    const much = (a, b) => lib.diffStats(a, b).over8;
    const way = () => ev(`document.querySelector('.apart')?.dataset.way || null`), fetched = () => ev(`performance.getEntriesByType('resource').map((r) => r.name).filter((n) => /\\/(apart|solids|${CALIBRES[WATCH]})[^/]*$/.test(n)).map((n) => n.split('/').pop()).join(' ')`);
    const slide = (v) => ev(`(() => { const s = document.querySelector('.apart-slide'); s.value = ${v * 1000}; s.dispatchEvent(new Event('input', { bubbles: true })); })()`), amount = () => ev(`document.querySelector('.apart-slide').value / 1000`);
    const mouse = (type, x, y, o = {}) => page.send('Input.dispatchMouseEvent', { type, x, y, button: 'none', ...o });
    const press = async (x, y) => { await mouse('mousePressed', x, y, { button: 'left', buttons: 1, clickCount: 1 }); await mouse('mouseReleased', x, y, { button: 'left', clickCount: 1 }); await settle(200); };
    const drag = async (x, y, dx, dy, round = null) => { await mouse('mousePressed', x, y, { button: 'left', buttons: 1, clickCount: 1 }); for (let i = 1; i <= 20; i++) { const [u, v] = round ? round(i / 20) : [x + dx * i / 20, y + dy * i / 20]; await mouse('mouseMoved', u, v, { button: 'left', buttons: 1 }); await lib.sleep(16); } const [u, v] = round ? round(1) : [x + dx, y + dy]; await mouse('mouseReleased', u, v, { button: 'left', clickCount: 1 }); await settle(500); };
    const card = () => ev(`(() => { const c = document.querySelector('.apart-card'); return c && !c.hidden ? c.innerText.replace(/\\s+/g, ' ').trim() : ''; })()`);
    const stage = () => ev(`(() => { const b = document.querySelector('.apart').getBoundingClientRect(); return [b.x, b.y, b.width, b.height]; })()`);
    const written = () => ev(`[...document.querySelectorAll('.apart-names span')].filter((s) => !s.hidden && s.offsetWidth && !s.parentNode.hidden).length`);
    /** A place with a part that says its name: looked for with the mouse over the middle of the picture. */
    const findPart = async () => { const [X, Y, W, H] = await stage(); for (let j = 1; j < 8; j++) for (let i = 1; i < 12; i++) { const x = X + W * i / 12, y = Y + H * (0.12 + 0.72 * j / 8); await mouse('mouseMoved', x, y); await page.frames(2, 40); const c = await card(); if (/part \d/.test(c)) return [x, y, c]; } return null; };

    if (!just) {
    // 1
    await open(`wrist=0&${TIME}`); await settle(1500);
    check(await way() === null && await fetched() === '', 'without `parts` in the address nothing of it is fetched or shown', await fetched());
    await open(`parts=exploded`); await settle(2500); check(await way() === null && await fetched() === '', 'nor on the wrist', await fetched());

    // 2
    await open(`wrist=0&parts=exploded`); check(await until(`document.querySelector('.apart')?.dataset.way === 'exploded'`), 'parts=exploded shows it'); const early = await amount();
    check(await until(`document.querySelector('.apart-slide').value === '1000'`, 20000) && early < 0.95, 'the watch comes apart by itself', `${early}, then ${await amount()}`); await settle(800); const far = await picture('exploded');
    await slide(0.5); await settle(500); const half = await picture('exploded-half'); await slide(0); await settle(700); const shut = await picture('exploded-together');
    check(much(far, half) > 3 && much(half, shut) > 3, 'the slider takes it apart and puts it together', `${much(far, half).toFixed(1)}%, ${much(half, shut).toFixed(1)}%`);

    // 3
    await slide(1); await settle(800); { const p = await findPart(); if (check(!!p, 'a part under the mouse says its name and the maker\'s number', await card())) { console.log(`     ${p[2]}`); check(/Shape (from|estimated)/.test(p[2]), 'and how sure its shape is', p[2]); await press(p[0], p[1]); await mouse('mouseMoved', 5, 5); await settle(300); check(/part \d/.test(await card()), 'and keeps saying it once pressed', await card()); await shot('named'); } }
    await ev(`document.querySelector('.apart-all').click()`); await settle(500); { const n = await written(); check(n > 12, `Names writes them along the watch (${n})`, `${n}`); await shot('exploded-names'); }

    // 4
    await open(`wrist=0&parts=table&${TIME}`); check(await until(`document.querySelector('.apart')?.dataset.way === 'table'`), 'parts=table shows them on the table'); await settle(1200); { const a = await picture('table'); await ev(`document.querySelector('.apart-all').click()`); await settle(500); const n = await written(); check(n > (WATCH === 'datejust-41-126300' ? 24 : 50), `its parts have their names (${n})`, `${n}`);      // most parts of the 3235 have no number, only a name, which fits beside a small one from nearer by
      await shot('table-names');
      { const p = await findPart(); if (check(!!p, 'on the table a part under the mouse says its name')) { for (let k = 0; k < 3; k++) await mouse('mouseWheel', p[0], p[1], { deltaX: 0, deltaY: -120 }); await settle(1200); await mouse('mouseMoved', p[0] + 1, p[1]); await settle(200); const c = await card(); check(c === p[2], `the wheel goes nearer to what is under it (${p[2]})`, c); } }
      const [X, Y, W, H] = await stage(); for (let k = 0; k < 5; k++) await mouse('mouseWheel', X + W / 2, Y + H / 2, { deltaX: 0, deltaY: -300 }); await settle(1500); const b = await picture(); await drag(X + W / 2, Y + H / 2, 160, 60); const c = await picture('table-near'); check(much(a, b) > 3 && much(b, c) > 3, 'the wheel goes nearer and a drag slides it', `${much(a, b).toFixed(1)}%, ${much(b, c).toFixed(1)}%`); }

    // 5
    await open(`wrist=0&parts=movement&rotor=180&${TIME}`); check(await until(`document.querySelector('.apart')?.dataset.way === 'movement'`), 'parts=movement shows the movement by itself'); await settle(1500);
    const says = () => ev(`new URLSearchParams(location.search).get('rotor')`), set = async (name) => { await ev(`document.querySelector('.r-low [data-id="camera"]')?.getAttribute('aria-expanded') === 'true' || document.querySelector('.r-low [data-id="camera"]').click()`); await settle(400); await ev(`[...document.querySelectorAll('#roomCamera [data-rotor] .sm-tile')].find((t) => t.textContent.trim() === ${JSON.stringify(name)})?.click()`); await settle(1800); };
    { const [X, Y, W, H] = await stage(), cx = X + W / 2, cy = Y + H / 2, r = Math.min(W, H) * 0.24; let hit = null;
      for (const d0 of [90, 0, 180, 270]) { const at = (k) => { const d = (d0 + 70 * k) * Math.PI / 180; return [cx + r * Math.cos(d), cy + r * Math.sin(d)]; }, a = await picture(), [x, y] = at(0); await drag(x, y, 0, 0, at); const now = await says(); if (now !== '180') { hit = [now, much(a, await picture('movement-rotor'))]; break; } }
      check(!!hit && hit[1] > 0.3, `a drag on the rotor turns it (from 180 to ${hit && hit[0]})`, 'nowhere did it move'); const s = await says(), a = await picture(); await drag(X + W * 0.06, Y + H * 0.3, 160, 0); check(await says() === s && much(a, await picture('movement-turned')) > 3, 'one beside it turns the movement'); }
    { const a = await picture(); await set('Out of the way'); const b = await picture('movement-clear'); check(await says() === 'clear' && much(a, b) > 1, 'Out of the way parks it', await says()); await set('Hidden'); const c = await picture('movement-hidden'); check(await says() === 'hidden' && much(b, c) > 0.5, 'Hidden takes it off', await says()); await set('Free'); check(await says() === null && await way() === 'movement', 'Free lets it go', await says()); }
    await ev(`[...document.querySelectorAll('#roomCamera .sm-tile, #roomCamera button')].find((t) => t.textContent.trim() === 'Front')?.click()`); await settle(1800); await picture('movement-dial-side');

    // 6
    await ev(`(() => { const b = [...document.querySelectorAll('button')].find((x) => /view on wrist/i.test(x.textContent + (x.getAttribute('aria-label') || '')) && x.getClientRects().length); b?.click(); })()`); await until(`!document.querySelector('.apart')`, 15000); await settle(1500);
    check(await way() === null && !await ev(`new URLSearchParams(location.search).get('parts')`), 'on the wrist the watch is whole again, and the address says so', await ev('location.search')); await shot('wrist');
    await page.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 });
    await open(`wrist=0&parts=exploded&${TIME}`); await until(`document.querySelector('.apart')?.dataset.way === 'exploded'`); await slide(1); await settle(1000); await shot('phone');
    { const [X, Y, W, H] = await stage(); let c = ''; for (let j = 2; j < 14 && !c; j++) for (let i = 3; i < 8 && !c; i++) { const q = [{ x: X + W * i / 10, y: Y + H * j / 18, id: 1 }]; await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: q }); await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await page.frames(3, 80); c = await card(); } check(!!c, `on a phone a tap names a part (${c})`, 'none'); await shot('phone-named');
      const b = await ev(`(() => { const r = document.querySelector('.apart-slide').getBoundingClientRect(), n = document.querySelector('.apart-all').getBoundingClientRect(); return [r.x, r.y + r.height / 2, r.width, r.height, n.height]; })()`); check(b[3] >= 44 && b[4] >= 44, 'the slider and Names are 44 px high', `${b[3]}, ${b[4]}`);
      await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: b[0] + b[2] - 12, y: b[1], id: 1 }] }); for (let i = 1; i <= 16; i++) { await page.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: b[0] + b[2] - 12 - (b[2] - 24) * 0.6 * i / 16, y: b[1], id: 1 }] }); await lib.sleep(16); } await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await settle(500); const a = await amount(); check(a > 0.25 && a < 0.55, `a finger on the slider puts it together (${a})`); await shot('phone-half'); }
    // two fingers on the table: each on a part, parting by half and turning by 25 degrees; a tap where each ends names the part it began on
    await open(`wrist=0&parts=table&${TIME}`); await until(`document.querySelector('.apart')?.dataset.way === 'table'`); await settle(1200); {
      const touch = (type, pts) => page.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id: id + 1 })) }), tap = async (x, y) => { await touch('touchStart', [[x, y]]); await touch('touchEnd', []); await page.frames(3, 80); return card(); };
      const [X, Y, W, H] = await stage(), firm = new Map(); let a, b, found;
      // on a grid of taps, and where no two of its parts will do on one twice as fine: the more parts, the smaller they lie
      for (const fine of [1, 2]) { if (a) break; found = []; for (let j = 4 * fine; j < 14 * fine; j++) for (let i = 2 * fine; i < 9 * fine; i++) { const x = X + W * i / (10 * fine), y = Y + H * j / (20 * fine), c = await tap(x, y); if (c && !/screw|link/i.test(c)) found.push([x, y, c]); }      // a part may have only a name; screws and links are many of one name
      // each to the middle of its part, across and then down: the search meets the small ones near an edge
      for (const f of found) for (const k of [0, 1, 0]) { const end = async (s) => { let n = 0; while (n < 30 && await tap(f[0] + (k ? 0 : s * (n + 3)), f[1] + (k ? s * (n + 3) : 0)) === f[2]) n += 3; return n; }; f[k] += (await end(1) - await end(-1)) / 2; }
      const pairs = found.flatMap((a, i) => found.slice(i + 1).filter((b) => b[2] !== a[2]).map((b) => [a, b, Math.hypot(a[0] - b[0], a[1] - b[1])])).filter(([, , d]) => d > 50 && d < 130).sort((a, b) => Math.hypot(a[0][0] + a[1][0] - 2 * (X + W / 2), a[0][1] + a[1][1] - 2 * (Y + H * 0.42)) - Math.hypot(b[0][0] + b[1][0] - 2 * (X + W / 2), b[0][1] + b[1][1] - 2 * (Y + H * 0.42)));
      // a pixel from a part's edge is no hold: both must be the same part 3 px to every side
      const held = async (f) => { if (!firm.has(f)) { let ok = true; for (const [u, v] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) if (ok) ok = await tap(f[0] + u, f[1] + v) === f[2] || await tap(f[0] + u, f[1] + v) === f[2]; firm.set(f, ok); } return firm.get(f); };
      for (const p of pairs) if (await held(p[0]) && await held(p[1])) { [a, b] = p; break; } }
      if (check(!!a, `on a phone the table has parts under two fingers (${new Set(found.map((f) => f[2])).size} found)`)) {
        const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, at = ([x, y], k) => { const s = 1 + 0.5 * k, r = 25 * Math.PI / 180 * k, u = x - mx, v = y - my; return [mx + s * (u * Math.cos(r) - v * Math.sin(r)) + 14 * k, my + s * (u * Math.sin(r) + v * Math.cos(r)) + 8 * k]; };
        await touch('touchStart', [a]); await touch('touchStart', [a, b]); for (let i = 1; i <= 24; i++) { await touch('touchMove', [at(a, i / 24), at(b, i / 24)]); await lib.sleep(16); } await touch('touchEnd', []); await settle(900); await shot('phone-table-turned');
        const got = [await tap(...at(a, 1)), await tap(...at(b, 1))]; check(got[0] === a[2] && got[1] === b[2], `two fingers part and turn the table and keep hold of ${a[2]} and ${b[2]}`, got.join(' and '));
      }
    }
    // the picture alone, its strip under the slider: nothing there but the ground, which has no edges
    for (const [w, h] of [[390, 664], [375, 553], [390, 844]]) for (const as of ['exploded', 'table']) {
      await page.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true }); await open(`wrist=0&parts=${as}&${TIME}`); await until(`document.querySelector('.apart[data-way]')`); if (as === 'exploded') await slide(1); await settle(1000); await shot(`phone-${w}x${h}-${as}`);
      const b = await ev(`(() => { const f = document.querySelector('.apart').getBoundingClientRect(), r = document.querySelector('.apart-bar').getBoundingClientRect(); return [f.x, r.y, f.width, f.bottom - r.y, f.height]; })()`), m = await picture(), at = (x, y, k) => m.px[(Math.round(y * 2) * m.width + Math.round(x * 2)) * m.channels + k]; let edges = 0;
      for (let y = b[1] + 1; y < b[1] + b[3] - 1; y++) for (let x = b[0] + 1; x < b[0] + b[2] - 3; x++) if ([0, 1, 2].some((k) => Math.abs(at(x, y, k) - at(x + 2, y, k)) > 12)) edges++;
      check(edges === 0, `${w} by ${h}, ${as}: no part under the slider and Names (the frame is ${Math.round(b[4])} px high)`, `${edges} places`);
    }

    // 7: what the stage says of it, which pages and tools count by
    await page.goto(`${base}watch3d/kit/stage.js`); const told = JSON.parse(await ev(`(async () => {
      document.documentElement.innerHTML = '<body><div id="s" style="position:fixed;inset:0"></div></body>'; const H = await (await import('${new URL(base).pathname}watch3d/kit/stage.js')).mount(document.getElementById('s'), { watch: '${WATCH}', fullscreen: false, parts: 'exploded' }); H.start();
      const wait = async (f) => { for (let i = 0; i < 400 && !f(); i++) await new Promise((y) => setTimeout(y, 50)); }, say = () => ({ way: H.parts && H.parts.way, amount: H.parts && H.parts.amount, triangles: H.report.triangles }), whole = H.report.triangles, out = [];
      await wait(() => H.parts && H.parts.amount === 1); out.push(say()); await H.setParts('movement'); out.push(say()); await H.setParts('table'); out.push(say()); await H.setParts(null); out.push(say()); H.dispose(); return JSON.stringify({ whole, out }); })()`));
    { const [e, m, t, none] = told.out; check(e.way === 'exploded' && e.amount === 1 && m.way === 'movement' && t.way === 'table' && none.way === null && m.triangles < e.triangles && t.triangles !== m.triangles, 'the stage says which way they are shown, and counts what is drawn', JSON.stringify(told)); }

    // 8: put together, it is the watch: both from one camera, which the page's own views are not. A twentieth of the way apart must show, or this looks at nothing.
    await page.send('Emulation.setDeviceMetricsOverride', { width: 1000, height: 800, deviceScaleFactor: 1, mobile: false }); await page.goto(`${base}watch3d/kit/stage.js`);
    await ev(`(async () => { document.documentElement.innerHTML = '<head><style>.apart{visibility:hidden}</style></head><body style="margin:0"><div id="s" style="position:fixed;inset:0"></div></body>';
      window.H = await (await import('${new URL(base).pathname}watch3d/kit/stage.js')).mount(document.getElementById('s'), { watch: '${WATCH}', fullscreen: false, time: '10:09:36', date: '2026-12-30' }); })()`);
    const CAMS = { front: '0,0,120,0,0,0', side: '90,0,120,0,0,0', above: '25,12,150,0,0,0' }, from = async (as) => { const out = {}; for (const k in CAMS) { await ev(`window.H.setCamera('${CAMS[k]}', true)`); await settle(900); out[k] = await picture(`one-camera-${as}-${k}`); } return out; };
    await from('first'); const whole = await from('whole'); await ev(`(async () => { await window.H.setParts('exploded', true); window.H.takeApart(0, true); })()`); const joined = await from('together'); await ev('window.H.takeApart(0.05, true)'); const ajar = await from('ajar');
    // and whole again it is as it was, its crystal's shade on the dial with it, even if the light was changed while it lay apart
    await ev(`(async () => { await window.H.setLight('real'); await window.H.setLight('case'); await window.H.setParts(null); })()`); const again = await from('again');
    for (const k in CAMS) { const d = much(whole[k], joined[k]), e = much(whole[k], ajar[k]), most = k === 'above' ? 1 : 0.05; check(d < most && e > most * 2, `put together it is the watch, from the ${k} (${d.toFixed(3)}% differs; ${e.toFixed(1)}% when a twentieth apart)`); }

    for (const k in CAMS) { const d = much(whole[k], again[k]); check(d < 0.05, `whole again after the parts, it is as it was, from the ${k} (${d.toFixed(3)}% differs)`); }
    }

    // 8: the button, pressed where it is seen with the mouse or a finger
    {
      let finger = false; const WAYS = { exploded: 'Exploded', movement: 'Movement', table: 'Parts on a table' };
      const size = async (w, h, touch) => { finger = touch; await page.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: touch ? 2 : 1, mobile: touch }); await page.send('Emulation.setTouchEmulationEnabled', { enabled: touch, maxTouchPoints: 2 }); };
      /** Where a button is, if it is in sight with nothing over it: [x, y of its middle, width, height]. */
      const seat = (pick) => ev(`(() => { const e = [...document.querySelectorAll('button')].find((b) => (${pick})(b) && b.offsetWidth); if (!e) return null; const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; return e.contains(document.elementFromPoint(x, y)) ? [x, y, r.width, r.height] : null; })()`);
      const LINE = `(b) => b.dataset.id === 'apart'`, words = (w) => `(b) => b.matches('.r-opt') && b.innerText.trim() === ${JSON.stringify(w)}`, main = `(b) => b.matches('.r-main')`;
      const hit = async (pick) => { const s = await seat(pick); if (!s) return null; const q = [{ x: s[0], y: s[1], id: 1 }];
        if (finger) { await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: q }); await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); } else { await mouse('mousePressed', s[0], s[1], { button: 'left', buttons: 1, clickCount: 1 }); await mouse('mouseReleased', s[0], s[1], { button: 'left', clickCount: 1 }); }
        await settle(500); return s; };
      const offers = () => ev(`[...document.querySelectorAll('.r-menu .r-opt')].map((b) => b.innerText.trim() + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')).join(', ')`), said = () => ev(`new URLSearchParams(location.search).get('parts')`);
      const choose = async (as) => { await hit(LINE); const had = await offers(); await hit(words(WAYS[as])); return await until(`document.querySelector('.apart')?.dataset.way === '${as}'`, 20000) && await said() === as && had; };
      const whole = async () => { await hit(LINE); await hit(words('Whole watch')); return await until(`!document.querySelector('.apart')`, 8000) && await said() === null; };

      for (const [name, w, h, touch] of [['desktop', 1440, 900, false], ['phone', 390, 844, true], ['phone-small', 360, 640, true], ['phone-lying', 844, 390, true]]) {
        await size(w, h, touch); await open(`wrist=0&${TIME}`); await settle(1200); await shot(`button-${name}-closed`); const before = await picture(), s = await hit(LINE);
        if (!check(!!s && s[3] >= (touch ? 44 : 40) && s[2] >= (touch ? 44 : 40), `${name}: Take apart is in sight${s ? ` (${Math.round(s[2])} by ${Math.round(s[3])} px)` : ''}`)) continue;
        { const o = await offers(); check(o === 'Exploded, Movement, Parts on a table', `${name}: it offers the three views`, o); await shot(`button-${name}-open`); await hit(LINE); if (await offers()) await ev(`document.querySelector('.r-menu .r-x').click()`); await settle(400); }
        for (const as in WAYS) { const had = await choose(as); check(!!had, `${name}: ${WAYS[as]} shows it, and the address says so`, `${await way()}, ${await ev('location.search')}`); if (as === 'exploded') await until(`document.querySelector('.apart-slide').value === '1000'`, 20000); await settle(900); await shot(`button-${name}-${as}`); if (as === 'movement') check(/Exploded\*/.test(had), `${name}: the one showing is marked`, had); }
        if (name === 'phone') { await hit(LINE); await shot('button-phone-open-apart'); await ev(`document.querySelector('.r-menu .r-x').click()`); await settle(500); }
        check(await whole(), `${name}: Whole watch puts it together`, await ev('location.search')); await settle(1500); const d = lib.diffStats(before, await picture(`button-${name}-whole`)); check(d.over8 === 0, `${name}: and it is the same picture as before`, `${d.over8.toFixed(3)}% differs`);
      }

      // the wrist: off it with the chosen view, and whole on it again
      for (const [name, w, h, touch] of [['desktop', 1440, 900, false], ['phone', 390, 844, true]]) {
        await size(w, h, touch); await open(`wrist=1&tour=0&${TIME}`); await settle(1500); await shot(`button-wrist-${name}-closed`); await hit(LINE); await shot(`button-wrist-${name}-open`); await ev(`document.querySelector('.r-menu .r-x')?.click()`); await settle(400);
        check(!!await choose('exploded') && await ev(`new URLSearchParams(location.search).get('wrist') === '0'`), `from the wrist on a ${name}: the watch by itself, taken apart`, await ev('location.search')); await until(`document.querySelector('.apart-slide')?.value === '1000'`, 20000); await settle(900); await shot(`button-wrist-${name}-exploded`);
        await hit(main); check(await until(`!document.querySelector('.apart') && document.documentElement.dataset.worn === 'yes'`, 20000) && await said() === null, `back on the wrist on a ${name} it is whole`, await ev('location.search'));
      }

      // full screen
      await size(1440, 900, false); await open(`wrist=0&${TIME}`); await settle(800); await hit(`(b) => b.dataset.id === 'full'`); if (check(await until(`document.documentElement.dataset.full === 'yes'`, 5000), 'full screen opens')) {
        await settle(900); await shot('button-full-closed'); await hit(LINE); await shot('button-full-open'); await ev(`document.querySelector('.r-menu .r-x')?.click()`); await settle(300);
        for (const as in WAYS) { check(!!await choose(as), `full screen: ${WAYS[as]}`, await ev('location.search')); await settle(1200); await shot(`button-full-${as}`); } check(await whole() && await ev(`document.documentElement.dataset.full === 'yes'`), 'full screen: Whole watch, and still in it'); }

      // another watch is whole; one without parts has no button, in the line or under More
      await open(`wrist=0&${TIME}`); await choose('movement'); await mouse('mouseMoved', 5, 300); await ev(`document.activeElement.blur()`); await page.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'ArrowRight', windowsVirtualKeyCode: 39 }); await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowRight', windowsVirtualKeyCode: 39 });
      check(await until(`!location.pathname.includes('${WATCH}')`, 30000), 'the arrow goes to the next watch'); await page.waitForWatch(); await settle(900); { const has = Object.keys(CALIBRES).some((w) => w !== WATCH) && await ev(`${JSON.stringify(Object.keys(CALIBRES))}.some((w) => location.pathname.includes(w))`); check(await way() === null && await said() === null && !!await seat(LINE) === has, `which is whole, and has ${has ? 'its own' : 'no'} Take apart`, await ev('location.href')); }
      for (const [name, w, h, touch] of [['desktop', 1440, 900, false], ['phone', 390, 844, true]]) {
        await size(w, h, touch); await page.goto(`${base}watch/${PLAIN}/?wrist=0&${TIME}`); await page.waitForWatch(); await settle(1200); const none = !await ev(`[...document.querySelectorAll('button')].some((b) => b.dataset.id === 'apart' && b.offsetWidth)`);
        await hit(`(b) => b.dataset.id === 'more'`); const o = await offers(); check(none && o && !/apart/i.test(o), `a watch without parts has no Take apart on a ${name}`, o); await shot(`button-none-${name}`);
      }

      // the parts do not arrive: refused, or asked for and never answered. The page says so, the watch stays, and the button brings them
      const note = () => ev(`document.querySelector('#dialStage .parts-note')?.innerText.replace(/\\s+/g, ' ').trim() || ''`), again = (w) => `(b) => b.matches('.parts-note button') && b.textContent === ${JSON.stringify(w)}`, files = ['*/apart-page.js*', `*/${CALIBRES[WATCH]}.js*`];
      const noted = (words, ms) => until(`/${words}/.test(document.querySelector('#dialStage .parts-note')?.textContent)`, ms), shows = (ms = 30000) => until(`document.querySelector('.apart')?.dataset.way === 'exploded'`, ms);
      const dialled = () => ev(`(() => { const p = document.querySelector('#dialStage .ld-small p'); return p && p.offsetWidth ? p.textContent : ''; })()`);
      let held = [], holding = false; page.on('Fetch.requestPaused', (p) => { if (holding) held.push(p.requestId); else page.send('Fetch.continueRequest', { requestId: p.requestId }).catch(() => {}); });
      for (const [name, w, h, touch] of [['desktop', 1440, 900, false], ['phone', 390, 844, true]]) {
        const heard = page.messages.length; await size(w, h, touch); await page.send('Network.enable');
        await open(`wrist=0&${TIME}`); await page.send('Network.setBlockedURLs', { urls: files }); await hit(LINE); await hit(words('Exploded'));
        check(/Loading the parts/.test(await dialled()), `${name}: while the parts are on their way the page says so`, await dialled());
        check(await noted('did not load', 60000) && await said() === null && await way() === null, `${name}: when the parts are refused the page says so, and the watch stays`, `${await note()} ${await ev('location.search')}`);
        const s = await seat(again('Try again')); check(!!s && s[3] >= 44, `${name}: with a button to try again`, JSON.stringify(s)); await shot(`parts-refused-${name}`);
        await page.send('Network.setBlockedURLs', { urls: [] }); await hit(again('Try again')); check(await shows() && await said() === 'exploded' && !await note(), `${name}: and then they come`, await note());

        await page.send('Network.setBypassServiceWorker', { bypass: true }); await page.send('Network.setCacheDisabled', { cacheDisabled: true }); await page.send('Fetch.enable', { patterns: files.map((urlPattern) => ({ urlPattern })) });      // else the worker or the cache answers
        /** Exploded asked for while nothing answers: whether a request of its files is being held. */
        const silent = async () => { holding = true; held = []; await open(`wrist=0&${TIME}`); await hit(LINE); await hit(words('Exploded')); for (let i = 0; i < 40 && !held.length; i++) await lib.sleep(100); return held.length > 0; };
        let kept = await silent();
        check(kept && await noted('slow to arrive', 20000) && await way() === null, `${name}: when nothing answers the page says that they are slow`, `${await note()}, ${held.length} held`); await shot(`parts-silent-${name}`);
        holding = false; await hit(again('Try again')); check(await shows() && await until(`!document.querySelector('#dialStage .parts-note')`, 5000), `${name}: and the button asks for them again`, await note());
        kept = await silent(); await lib.sleep(2500); const none = await way() === null; holding = false; const came = await shows(45000); check(kept && none && came && await until(`!document.querySelector('#dialStage .parts-note')`, 5000), `${name}: without it they are asked for again after a while`, `held ${kept}, nothing shown before ${none}, came ${came}, ${await note()}`);
        kept = await silent(); const told = await noted('slow to arrive', 20000); await hit(LINE); await hit(words('Whole watch')); await settle(600);
        check(kept && told && !await note() && !await dialled() && await said() === null, `${name}: Whole watch ends the waiting`, `${await note()} ${await dialled()}`);
        await hit(LINE); await hit(words('Exploded')); await settle(600); const on = /Loading the parts/.test(await dialled()); await hit(main); check(on && await until(`document.documentElement.dataset.worn === 'yes'`, 30000) && !await note() && !/parts/.test(await dialled()), `${name}: and so does the wrist`, `${await note()} ${await dialled()}`);
        holding = false; await page.send('Fetch.disable'); await page.send('Network.setBypassServiceWorker', { bypass: false }); await page.send('Network.setCacheDisabled', { cacheDisabled: false }); page.messages.splice(heard);
      }
    }

    const bad = page.messages.filter((m) => m.kind !== 'warning'); check(!bad.length, 'no errors', bad.map((m) => m.text).join('; ').slice(0, 400));
  });
  console.log(reasons.length ? `\nFAILED: ${reasons.length}` : '\nAll passed.');
  return reasons.length ? 1 : 0;
});
