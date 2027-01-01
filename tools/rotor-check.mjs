#!/usr/bin/env node
// Checks that a reader can turn the rotor of an automatic watch, park it out of the way and take it off (site/watch3d/kit/rotor.js, The
// rotor in site/watch3d/kit/stage.js, and the Camera menu). In headless Chromium, with real pointer and key events, it fails unless
//   1. a drag that begins on the rotor turns it about its bearing by as much as the pointer went round, and the address says where it was left;
//   2. a drag that begins elsewhere on the back turns the watch, and leaves the rotor alone; so does one begun where the rotor was, once it is off;
//   3. Camera has Free, Out of the way and Hidden for a watch that can do them: each changes the picture, is marked, and is in the address;
//   4. chosen from the front, they turn the watch to its back; with the keyboard they work as with the pointer;
//   5. an address, and a copied link, open the watch as they say; the next watch keeps it; a watch with no rotor shows no such choice;
//   6. on a phone one finger turns the rotor and two fingers zoom; every choice is 44 px or more;
//   7. left alone, the picture is what it was: with ?rotor=free and with nothing in the address the two are the same.
// What the movements themselves give for it is looked at by tools/movement-rotor.mjs, in plain node.
//
//   node tools/rotor-check.mjs http://127.0.0.1:8000/ [<dir for pictures>]      (settings: see tools/watch3d-browser.mjs)
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const lib = await import(new URL('watch3d-browser.mjs', import.meta.url).href);
const WATCH = 'farer-resolute-iii', PARKS = 'sinn-104', NONE = 'datejust-41-126300', TIME = 'time=10:09:36&date=2026-12-30';

await lib.run(async () => {
  const [url, dir, ...more] = process.argv.slice(2);
  if (!url || more.length) throw new lib.UsageError('usage: node tools/rotor-check.mjs <site-url> [<dir for pictures>]');
  const base = url.replace(/\/?$/, '/'), reasons = []; if (dir) mkdirSync(dir, { recursive: true });
  const check = (ok, words, why = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${words}${ok || !why ? '' : ` (${why})`}`); if (!ok) reasons.push(words); return ok; };

  await lib.withPage({ width: 1440, height: 900 }, async (page) => {
    const ev = (x) => page.evaluate(x), settle = (ms = 500) => page.frames(4, ms);
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__copied = ''; try { delete Navigator.prototype.share; Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.__copied = t; } } }); } catch { /* as it is */ }` });
    const open = async (address) => { await page.goto(base + address); const s = await page.waitForWatch(); if (!s.ready) throw new Error(`${address}: ${s.why}`); await settle(1800); };
    const says = () => ev(`new URLSearchParams(location.search).get('rotor')`);
    const until = async (x, ms = 30000) => { for (const t = Date.now(); Date.now() - t < ms; await lib.sleep(80)) if (await ev(`!!(${x})`)) return true; return false; };
    /** The watch alone, without what lies over it. */
    const picture = async (name) => {
      await ev(`(() => { const s = document.createElement('style'); s.id = 'bare'; s.textContent = 'body *{visibility:hidden!important;transition:none!important}canvas.watch3d{visibility:visible!important}'; document.head.append(s); })()`);
      await page.frames(3, 60); const png = await page.screenshot(); await ev(`document.getElementById('bare').remove()`);
      if (dir && name) writeFileSync(path.join(dir, `${name}.png`), png); return lib.readPng(png);
    };
    const shot = async (name) => { if (dir) writeFileSync(path.join(dir, `${name}.png`), await page.screenshot()); };
    const click = async (sel) => {
      const p = await ev(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find((x) => x.offsetWidth); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`);
      if (!p) { check(false, `there is a ${sel} to press`); return; }
      for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x: p[0], y: p[1], button: 'left', clickCount: 1 });
      await settle();
    };
    const TILE = { free: '#roomCamera [data-rotor] .sm-tile:nth-child(1)', clear: '#roomCamera [data-rotor] .sm-tile:nth-child(2)', hidden: '#roomCamera [data-rotor] .sm-tile:nth-child(3)' };
    const marked = () => ev(`[...document.querySelectorAll('#roomCamera [data-rotor] .sm-tile')].filter((x) => x.offsetWidth && x.getAttribute('aria-pressed') === 'true').map((x) => x.textContent.trim()).join('+')`);
    const offered = () => ev(`[...document.querySelectorAll('#roomCamera [data-rotor] .sm-tile')].filter((x) => x.offsetWidth).map((x) => x.textContent.trim()).join(', ')`);
    const camera = async () => { if (await ev(`[...document.querySelectorAll('.r-low [data-id="camera"]')].find((x) => x.offsetWidth)?.getAttribute('aria-expanded') !== 'true'`)) await click('.r-low [data-id="camera"]'); };
    const much = (a, b) => lib.diffStats(a, b).over8;
    /** Where the bearing is in the window and how far the rotor reaches: from two pictures of it half a turn apart, which between them have it everywhere. */
    const bearing = async (watch, rest) => {
      await open(`watch/${watch}/?wrist=0&view=back&rotor=0&${TIME}${rest}`); const a = await picture();
      await open(`watch/${watch}/?wrist=0&view=back&rotor=180&${TIME}${rest}`); const b = await picture(), rows = new Map(), cols = new Map();
      for (let y = 0; y < a.height; y++) for (let x = 0; x < a.width; x++) {
        const i = (y * a.width + x) * a.channels; if (Math.abs(a.px[i] - b.px[i]) + Math.abs(a.px[i + 1] - b.px[i + 1]) + Math.abs(a.px[i + 2] - b.px[i + 2]) > 60) { rows.set(y, (rows.get(y) || 0) + 1); cols.set(x, (cols.get(x) || 0) + 1); }
      }
      const ends = (m) => { const k = [...m].filter(([, n]) => n > 4).map(([v]) => v); return [Math.min(...k), Math.max(...k)]; }, [x0, x1] = ends(cols), [y0, y1] = ends(rows), by = await ev('devicePixelRatio');
      return { x: (x0 + x1) / 2 / by, y: (y0 + y1) / 2 / by, r: Math.min(x1 - x0, y1 - y0) / 2 / by, far: Math.max(x1 - x0, y1 - y0) / 2 / by };   // seen at a slant, it is an oval
    };
    /** Presses at one place on a circle round the bearing, goes round it, and lets go: with the mouse, or with a finger. Degrees clockwise from the right. */
    const round = async (c, far, from, by, finger = false) => {
      const at = (d) => [c.x + far * c.r * Math.cos(d * Math.PI / 180), c.y + far * c.r * Math.sin(d * Math.PI / 180)], n = 24;
      const send = (kind, [x, y]) => (finger ? page.send('Input.dispatchTouchEvent', { type: { down: 'touchStart', move: 'touchMove', up: 'touchEnd' }[kind], touchPoints: kind === 'up' ? [] : [{ x, y, id: 1 }] })
        : page.send('Input.dispatchMouseEvent', { type: { down: 'mousePressed', move: 'mouseMoved', up: 'mouseReleased' }[kind], x, y, button: 'left', buttons: kind === 'up' ? 0 : 1, clickCount: 1 }));
      await send('down', at(from)); for (let i = 1; i <= n; i++) { await send('move', at(from + by * i / n)); await lib.sleep(16); } await send('up', at(from + by)); await settle(400);
    };
    const apart = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);

    // 7 and 1: as it was, and by hand
    await open(`watch/${WATCH}/?wrist=0&view=back&${TIME}`); const still = await picture('free'); check(await says() === null, 'with nothing in the address, nothing is said of the rotor', await says());
    await open(`watch/${WATCH}/?wrist=0&view=back&rotor=free&${TIME}`); { const d = much(still, await picture()); check(d < 0.02, `rotor=free is the picture there was (${d.toFixed(3)}% differs)`); }
    const c = await bearing(WATCH, ''); console.log(`     the bearing is at ${c.x.toFixed(0)}, ${c.y.toFixed(0)}, and the rotor reaches ${c.r.toFixed(0)} px`);
    // it stands at 180, its weight to the side it covered in the second picture: that is found by trying the four sides
    const sides = []; for (const from of [0, 90, 180, 270]) { await open(`watch/${WATCH}/?wrist=0&view=back&rotor=180&${TIME}`); const a = await picture(); await round(c, 0.6, from, 80); const now = await says(); if (now !== '180') { sides.push([from, +now, much(a, await picture(`by-hand-${from}`))]); break; } }
    if (check(sides.length > 0, 'a drag on the rotor turns it')) {
      const [from, now, d] = sides[0]; check(Math.abs(apart(now, 180) - 80) < 4 && d > 0.3, `by as far as the pointer went round: 80 degrees (from 180 to ${now}; ${d.toFixed(1)}% of the picture)`);
      const left = await picture(); await open(`watch/${WATCH}/?wrist=0&view=back&rotor=${now}&${TIME}`); { const e = much(left, await picture()); check(e < 0.5, `and its address opens it there again (${e.toFixed(2)}% differs)`); }
      const before = await picture(); await round(c, 1.3 * c.far / c.r, from + 90, 40); check(await says() === String(now) && much(before, await picture('watch-turned')) > 3, 'a drag beside it turns the watch, and the rotor stays', await says());
    }

    // 3, 4: the Camera menu, from the front
    await open(`watch/${WATCH}/?wrist=0&view=front&${TIME}`); await camera();
    check(await offered() === 'Free, Out of the way, Hidden' && await marked() === 'Free', 'Camera has Free, Out of the way and Hidden, and Free is marked', `${await offered()}; marked ${await marked()}`);
    let was = await picture(); await click(TILE.clear); await settle(1800); { const now = await picture('clear'); check(await says() === 'clear' && await ev(`new URLSearchParams(location.search).get('view')`) === 'back' && await marked() === 'Out of the way' && much(was, now) > 5, 'Out of the way, from the front, turns the watch to its back and parks the rotor', `${await ev('location.search')}; marked ${await marked()}`); was = now; }
    await shot('menu');
    await ev(`document.querySelector(${JSON.stringify(TILE.hidden)}).focus()`);
    for (const type of ['keyDown', 'keyUp']) await page.send('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, ...(type === 'keyDown' ? { text: '\r' } : {}) });
    await settle(1500); { const now = await picture('hidden'); check(await says() === 'hidden' && await marked() === 'Hidden' && much(was, now) > 1, 'Hidden, with the Enter key, takes it off', `${await says()}; marked ${await marked()}`); was = now; }
    await round(c, 0.6, 90, 60); check(await says() === 'hidden' && much(was, await picture()) > 3, 'and a drag where it was turns the watch', await says());
    // 5: a link, the next watch, and watches that can do less
    await ev(`document.querySelector('.r-low [data-id="more"]').click()`); await ev(`document.querySelector('.r-menu .share-lbl').closest('button').click()`); await until('window.__copied');
    { const link = await ev('window.__copied'); check(link && new URL(link).searchParams.get('rotor') === 'hidden', 'a copied link says so', link); }
    await open(`watch/${PARKS}/?wrist=0&view=back&rotor=hidden&${TIME}`); await camera(); check(await offered() === 'Free, Out of the way' && await marked() === 'Out of the way', 'where the movement is not finished under it, hidden is out of the way, and Hidden is not offered', `${await offered()}; marked ${await marked()}`);
    await open(`watch/${NONE}/?wrist=0&rotor=clear&${TIME}`); await camera(); check(await offered() === '' && !await ev(`[...document.querySelectorAll('#roomCamera [data-rotor]')].some((x) => x.offsetWidth)`), 'a watch with no rotor in sight shows no such choice', await offered());
    await open(`watch/${WATCH}/?wrist=0&view=back&rotor=clear&${TIME}`); { const at = await ev('location.pathname'); await ev(`[...document.querySelectorAll('button[aria-label="Next watch"]')].find((b) => b.getClientRects().length).click()`); await until(`location.pathname !== ${JSON.stringify(at)}`); await settle(1500);
      await ev(`history.back()`); await until(`location.pathname === ${JSON.stringify(at)}`); await page.waitForWatch(); await settle(2000); check(await says() === 'clear', 'another watch and back again: it is still out of the way', await says()); }
    // let go, it hangs again; and a tap pushes it while time runs
    await open(`watch/${WATCH}/?wrist=0&view=back&rotor=clear`); await camera(); await click(TILE.free); await settle(3000); check(await says() === null && await marked() === 'Free', 'Free lets it go again', await says());

    // 6: a phone
    await page.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 });
    const p = await bearing(WATCH, ''); { const a = await picture(); await round(p, 0.6, sides.length ? sides[0][0] : 90, 70, true); const now = await says(); check(now !== '180' && now !== null && Math.abs(apart(+now, 180) - 70) < 5 && much(a, await picture('phone-by-hand')) > 0.5, `on a phone a finger turns it (from 180 to ${now})`); }
    { const was_ = await says(), a = await picture(), f = (g) => [{ x: p.x - g, y: p.y + p.r * 0.5, id: 1 }, { x: p.x + g, y: p.y + p.r * 0.5, id: 2 }];
      await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [f(20)[0]] }); await page.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: f(20) });
      for (let i = 1; i <= 16; i++) { await page.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: f(20 + 4 * i) }); await lib.sleep(16); } await page.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await settle(700);
      check(await says() === was_ && much(a, await picture('phone-zoomed')) > 3, 'and two fingers zoom, and leave it as it was', `${was_}, then ${await says()}`); }
    await open(`watch/${WATCH}/?wrist=0&view=back&rotor=clear&${TIME}`); await camera(); await ev(`document.querySelector('#roomCamera [data-rotor]').scrollIntoView({ block: 'center' })`); await settle(600); await shot('phone-menu');
    const small = await ev(`[...document.querySelectorAll('#roomCamera [data-rotor] .sm-tile')].filter((x) => x.offsetWidth).map((x) => x.getBoundingClientRect()).filter((b) => b.width < 44 || b.height < 44).length`); check(small === 0 && await offered() === 'Free, Out of the way, Hidden', 'the three are there, each 44 px or more', `${small} smaller; ${await offered()}`);

    const bad = page.messages.filter((m) => m.kind !== 'warning'); check(!bad.length, 'no errors', bad.map((m) => m.text).join('; ').slice(0, 300));
  });
  console.log(reasons.length ? `\nFAILED: ${reasons.length}` : '\nAll passed.');
  return reasons.length ? 1 : 0;
});
