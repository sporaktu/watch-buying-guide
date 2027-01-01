#!/usr/bin/env node
// Checks the menus of the 3D view (site/js/room.js, site/js/side-menu.js and the comparison's, watch3d/kit/compare.js): Scene,
// Camera, Configure, Wrist settings and the list of watches. In headless Chromium, with real mouse and key events, it
//   1. opens each of them from each other one and fails unless exactly one is open, by its button and in the window;
//   2. shuts each with its close button and with Escape, and reads that Configure is open again after a reload;
//   3. changes the watch with Scene open, and comes to the wrist with Wrist settings left open: still one;
//   4. presses every room, light, angle and zoom in the two menus and fails when the picture stays the same, or the one pressed
//      is not the one marked;
//   5. looks under each menu for a part of the watch (on a desktop none may cover it);
//   6. measures the bar's words against what is really behind them, in every room, by day and at night: 4.5 to 1 at least;
//   7. does 1 and 4 in the comparison, and 1 on a phone, where Configure is in sight at once and every button is 44 px or more.
//
//   node tools/menus-check.mjs http://127.0.0.1:8000/ [desktop|rooms|compare|phone ...]      (settings: see tools/watch3d-browser.mjs)

const lib = await import(new URL('watch3d-browser.mjs', import.meta.url).href);
const PARTS = ['desktop', 'rooms', 'compare', 'phone'], WATCH = 'datejust-41-126300', OTHER = 'explorer', TIME = 'time=10:09:36&date=2026-12-30';

await lib.run(async () => {
  const [url, ...asked] = process.argv.slice(2);
  if (!url || asked.some((a) => !PARTS.includes(a))) throw new lib.UsageError(`usage: node tools/menus-check.mjs <site-url> [${PARTS.join('|')} ...]`);
  const base = url.replace(/\/?$/, '/'), does = (part) => !asked.length || asked.includes(part), reasons = [];
  const check = (ok, words) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${words}`); if (!ok) reasons.push(words); };

  await lib.withPage({ width: 1440, height: 900 }, async (page) => {
    const ev = (x) => page.evaluate(x), settle = (more = 450) => page.frames(4, more);
    const until = async (x, words, ms = 60000) => { for (const t = Date.now(); Date.now() - t < ms;) { try { if (await ev(`!!(${x})`)) return true; } catch { /* loading */ } await lib.sleep(100); } check(false, `timed out: ${words}`); return false; };
    const size = async (w, h, touch = false) => {
      await page.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: touch });
      await page.send('Emulation.setTouchEmulationEnabled', { enabled: touch, maxTouchPoints: 1 }); await settle();
    };
    const click = async (sel) => {
      const p = await ev(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find((x) => x.offsetWidth); if (!e) return null; e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`);
      if (!p) { check(false, `there is no ${sel} to press`); return false; }
      for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x: p[0], y: p[1], button: 'left', clickCount: 1 });
      await settle(); return true;
    };
    const key = async (k) => {
      const code = k === 'Escape' ? 27 : k.toUpperCase().charCodeAt(0), text = k.length === 1 ? { text: k } : {};
      await page.send('Input.dispatchKeyEvent', { type: text.text ? 'keyDown' : 'rawKeyDown', key: k, windowsVirtualKeyCode: code, ...text });
      await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, windowsVirtualKeyCode: code }); await settle();
    };
    const load = async (address, ready) => { await page.goto(base + address + (address.includes('?') ? '&' : '?') + 'wrist=0'); const s = await page.waitForWatch(); check(s.ready, `${address} shows its watch${s.ready ? '' : `: ${s.why}`}`); await until(ready || `document.querySelector('.r-low [data-id="scene"]')?.offsetWidth`, 'the bar'); await settle(1500); };

    // The menus of the single view: where each is, and the button that opens it.
    const MENUS = { configure: ['.watch-opts', '.r-low [data-id="configure"]'], scene: ['#roomScene', '.r-low [data-id="scene"]'], camera: ['#roomCamera', '.r-low [data-id="camera"]'], arm: ['.w3-wrist', '.r-low [data-id="wrist-set"]'], list: ['.wl', '.r-pick-b'] };
    const CMP = { scene: ['#cmpScene', '.cmp-foot .cmp-side-b:nth-child(1)'], camera: ['#cmpCamera', '.cmp-foot .cmp-side-b:nth-child(2)'], configure: ['.cmp .watch-opts', '.cmp-tile .cmp-opt'] };
    /** What is open: by what a reader sees at the menu's own middle, and by what its button says. */
    const seen = (of) => ev(`(() => { const of = ${JSON.stringify(of)}, sees = [], says = []; for (const id in of) {
      const e = [...document.querySelectorAll(of[id][0])].find((x) => x.offsetWidth && x.checkVisibility({ visibilityProperty: true, opacityProperty: true }));
      if (e) { const b = e.getBoundingClientRect(), hit = document.elementFromPoint(b.x + b.width / 2, b.y + Math.min(b.height / 2, 24)); if (hit && e.contains(hit)) sees.push(id); }
      if ([...document.querySelectorAll(of[id][1])].some((x) => x.getAttribute('aria-expanded') === 'true')) says.push(id); }
      return { sees: sees.join('+'), says: says.join('+') }; })()`);
    const only = async (of, id, how) => { const s = await seen(of); check(s.sees === id && s.says === id, `${how}: ${id ? `${id} is open and nothing else` : 'nothing is open'}${s.sees === id && s.says === id ? '' : ` (seen: ${s.sees || 'nothing'}; the buttons say: ${s.says || 'nothing'})`}`); };
    /** Every menu from every other one. */
    const pairs = async (of, ids, where) => {
      for (const a of ids) for (const b of ids) if (a !== b) {
        if ((await seen(of)).says !== a) await click(of[a][1]);
        await click(of[b][1]); await only(of, b, `${where}, ${a} and then ${b}`);
      }
    };
    /** Hides everything that lies over the watch's picture, for a picture of it alone. */
    const bare = async (body) => {
      await ev(`(() => { const s = document.createElement('style'); s.id = 'bare'; s.textContent = 'body *{visibility:hidden!important;transition:none!important}canvas.watch3d,.cmp canvas{visibility:visible!important}'; document.head.append(s); })()`);
      await page.frames(3, 60); try { return await body(); } finally { await ev(`document.getElementById('bare').remove()`); }
    };
    const picture = () => bare(async () => lib.readPng(await page.screenshot()));
    /** Presses each of a menu's tiles in turn, from the last: each must change the picture, and be the one marked. */
    const presses = async (menu, tiles, where, marked = true) => {
      const names = await ev(`[...document.querySelectorAll(${JSON.stringify(`${menu} ${tiles}`)})].filter((x) => x.offsetWidth).map((x, i) => { x.dataset.nr = i; return x.textContent.trim(); })`);
      check(names.length > 1, `${where} has choices: ${names.join(', ')}`);
      const start = await ev(`[...document.querySelectorAll(${JSON.stringify(`${menu} ${tiles}`)})].filter((x) => x.offsetWidth).findIndex((x) => x.getAttribute('aria-pressed') === 'true')`);
      const order = names.map((_, i) => (i + start + 1) % names.length); if (!marked) order.splice(0, order.length, 0, 2, 1);   // the one in use comes last; of zoom in, zoom out and reset, reset comes after zoom in
      let before = await picture();
      for (const i of order) {
        await click(`${menu} ${tiles}[data-nr="${i}"]`); await settle(1300);
        const after = await picture(), d = lib.diffStats(before, after), on = await ev(`[...document.querySelectorAll(${JSON.stringify(`${menu} ${tiles}[aria-pressed="true"]`)})].filter((x) => x.offsetWidth).map((x) => x.textContent.trim()).join('+')`);
        check(d.over8 > 0.2 && (!marked || on === names[i]), `${where}: ${names[i]} changes the picture (${d.over8.toFixed(1)}% of it)${marked ? ` and is marked${on === names[i] ? '' : ` (marked: ${on || 'none'})`}` : ''}`);
        before = after;
      }
    };
    /** The share of a menu's place that has a part of the watch in it. Only where the room is black. */
    const under = async (sel) => {
      const b = await ev(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find((x) => x.offsetWidth).getBoundingClientRect(); return { x: e.x, y: e.y, width: e.width, height: e.height }; })()`);
      const img = await bare(async () => lib.readPng(await page.screenshot(b))); let n = 0;
      for (let i = 0; i < img.px.length; i += img.channels) if (img.px[i] + img.px[i + 1] + img.px[i + 2] > 180) n++;
      return (n / (img.width * img.height)) * 100;
    };
    /** The least contrast of each button's word in the bar with any point really behind it. */
    const contrast = async (where, bar = '.r-low') => {
      const list = await ev(`[...document.querySelectorAll('${bar} button')].filter((x) => x.offsetWidth).map((x) => { const word = x.querySelector('.r-w'), b = (word && word.offsetWidth > 2 ? word : x).getBoundingClientRect(), c = getComputedStyle(x).color.match(/[\\d.]+/g).map(Number); return { words: x.textContent.trim(), c, x: b.x, y: b.y, width: b.width, height: b.height }; })`);
      await ev(`(() => { const s = document.createElement('style'); s.id = 'blank'; s.textContent = '${bar} button,${bar} button *{color:transparent!important;stroke:transparent!important;fill:transparent!important;transition:none!important}'; document.head.append(s); })()`); await page.frames(3, 60);
      const lum = (r, g, b) => { const f = (v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
      const least = [];
      for (const b of list) {
        const img = lib.readPng(await page.screenshot({ x: b.x, y: b.y, width: b.width, height: b.height })), l = lum(...b.c); let low = 99;
        for (let i = 0; i < img.px.length; i += img.channels) { const m = lum(img.px[i], img.px[i + 1], img.px[i + 2]); low = Math.min(low, (Math.max(l, m) + 0.05) / (Math.min(l, m) + 0.05)); }
        least.push([low, b.words]);
      }
      await ev(`document.getElementById('blank').remove()`); least.sort((a, b) => a[0] - b[0]);
      check(least[0][0] >= 4.5, `${where}: the least contrast in the bar is ${least[0][0].toFixed(1)} to 1 (${least[0][1]}), of ${least.length} buttons`);
    };
    const night = async (yes) => { if (await ev(`document.querySelector('#roomScene [data-hour] [aria-pressed="true"], #roomScene [data-section="stage-light"] [aria-pressed="true"]')?.getAttribute('aria-keyshortcuts') === 'N'`) !== yes) { await key('n'); await settle(1500); } };

    if (does('desktop')) {
      await load(`watch/${WATCH}/?${TIME}`); const own = ['configure', 'scene', 'camera', 'list'];
      await only(MENUS, 'configure', 'as the page loads'); await contrast('the dark room');
      await pairs(MENUS, own, 'watch only');
      for (const id of ['scene', 'camera', 'list', 'configure']) { if ((await seen(MENUS)).says !== id) await click(MENUS[id][1]); await settle(900); const n = await under(MENUS[id][0]); check(n === 0, `${id} lies over no part of the watch (${n.toFixed(2)}%)`); }
      for (const id of ['scene', 'camera']) {
        await click(MENUS[id][1]); await click(`${MENUS[id][0]} button[aria-label^="Close"]`); await only(MENUS, '', `${id} and its close button`);
        await key(id === 'scene' ? 's' : 'v'); await only(MENUS, id, `the key for ${id}`); await key('Escape'); await only(MENUS, '', `${id} and Escape`);
      }
      await load(`watch/${WATCH}/?${TIME}`); await only(MENUS, 'configure', 'after a reload');
      await key('s'); await key('ArrowRight'); await until(`!location.pathname.includes('${WATCH}')`, 'the next watch'); await page.waitForWatch(); await settle(1500); await only(MENUS, 'scene', 'the next watch, with Scene open');
      await load(`watch/${WATCH}/?${TIME}`); await key('s'); await presses('#roomScene', '[data-light] .sm-tile', 'watch only, the two lights'); await presses('#roomScene', '[data-hour] .sm-tile', 'watch only, Scene');
      await key('v'); await presses('#roomCamera', '[data-section="where"] .sm-tile', 'watch only, Camera'); await presses('#roomCamera', '[data-section="move"] .sm-tile', 'watch only, Zoom', false);
      await load(`watch/${WATCH}/`); await key('v');
      // The case's lights glide over the metal while the watch stands still: 1 to 2% of the picture changes much, and 7 to 10% when it turns.
      const turning = async () => { const a = await picture(); await lib.sleep(1200); return lib.diffStats(a, await picture()).over24 > 4; }, turn = '#roomCamera .sm-moves .sm-tile:last-child', says = () => ev(`document.querySelector('${turn}').textContent.includes('Stop')`);
      for (let i = 0; i < 2; i++) { const was = await says(); await click(turn); await settle(1200); const now = await says(), moves = await turning(); check(now === !was && moves === now, `Turn ${was ? 'stops' : 'starts'} the watch (it ${moves ? 'turns' : 'stands still'}, and the button says ${now ? 'Stop' : 'Turn'})`); }
      await load(`watch/${WATCH}/?light=classic&${TIME}`); await contrast('the pale light of light=classic'); await click('.r-low [data-id="camera"]'); await contrast('the same with Camera open');
      await load(`watch/${WATCH}/?${TIME}`); await click('.r-low [data-id="full"]'); await until(`!document.querySelector('.r-low [data-id="full"]').offsetWidth`, 'full screen');
      await pairs(MENUS, ['configure', 'scene', 'camera'], 'full screen'); await key('s'); await key('Escape');
      check(await ev(`!document.querySelector('.r-low [data-id="full"]').offsetWidth || !!document.fullscreenElement`), 'full screen: Escape shuts the menu and stays in full screen'); await only(MENUS, '', 'full screen, and Escape');
    }
    if (does('rooms')) {
      const worn = `[...document.querySelectorAll('.r-low [data-id="wrist-set"]')].some((b) => b.offsetWidth)`;
      await load(`watch/${WATCH}/?${TIME}&seed=usual`); await ev(`sessionStorage.setItem('wbm-wrist-open', '1')`); await key('w'); await until(worn, 'the wrist'); await settle(2500);
      await only(MENUS, 'configure', 'on the wrist, with Wrist settings left open');
      await pairs(MENUS, Object.keys(MENUS), 'on the wrist');
      check(await ev(`!document.querySelector('.w3-wrist [data-scene]')`), 'Wrist settings has no room in it');
      if ((await seen(MENUS)).says !== 'arm') await click(MENUS.arm[1]); await click('.w3-wrist .r-x'); await only(MENUS, '', 'Wrist settings and its close button');
      await key('s'); await settle(1000); const plain = await ev(`[...document.querySelectorAll('#roomScene [data-scene]')].filter((b) => !b.querySelector('img')?.naturalWidth).map((b) => b.dataset.scene)`); check(!plain.length, `every room has its picture (site/watch3d/scenes/)${plain.length ? `, but not ${plain.join(', ')}` : ''}`);
      await presses('#roomScene', '[data-scene]', 'on the wrist, Scene'); await presses('#roomScene', '[data-section="stage-light"] button', 'on the wrist, Light');
      await key('v'); await presses('#roomCamera', '[data-section="where"] .sm-tile', 'on the wrist, Camera'); await presses('#roomCamera', '[data-section="move"] .sm-tile', 'on the wrist, Zoom', false);
      await key('s');
      for (const id of await ev(`[...document.querySelectorAll('#roomScene [data-scene]')].map((b) => b.dataset.scene)`)) { await click(`#roomScene [data-scene="${id}"]`); await settle(1500); for (const dark of [false, true]) { await night(dark); await contrast(`${id}, ${dark ? 'night' : 'day'}`); } }
    }
    if (does('compare')) {
      await size(1440, 900); await page.goto(`${base}watch/${WATCH}/?compare=${WATCH},${OTHER}&${TIME}`);
      await until(`document.querySelectorAll('.cmp-tile.up').length === 2 && document.querySelector('.cmp').report().seats.every((s) => s.ready)`, 'the comparison'); await settle(1500);
      await contrast('the comparison', '.cmp-foot'); await pairs(CMP, Object.keys(CMP), 'the comparison');
      await key('s'); await presses('#cmpScene', '[data-light] .sm-tile', 'the comparison, the two lights'); await presses('#cmpScene', '[data-hour] .sm-tile', 'the comparison, Scene'); await key('v'); await presses('#cmpCamera', '[data-section="where"] .sm-tile', 'the comparison, Camera');
      await key('Escape'); await only(CMP, '', 'the comparison, and Escape'); check(await ev(`!!document.querySelector('.cmp')`), 'Escape shut the menu and not the comparison');
    }
    if (does('phone')) {
      for (const [w, h] of [[390, 844], [320, 640], [844, 390]]) {
        await size(w, h, true); await load(`watch/${WATCH}/?${TIME}`, `document.querySelector('.r-low [data-id="configure"]')?.offsetWidth`); const where = `${w} x ${h}`;
        await only(MENUS, 'configure', `${where}, as the page loads`); await contrast(where);
        const low = await ev(`[...document.querySelectorAll('.r-low button')].filter((b) => b.offsetWidth).map((b) => { const r = b.getBoundingClientRect(); return [b.dataset.id || 'wrist', r.width, r.height, r.right]; })`);
        check(low.every(([, bw, bh, right]) => bw >= 43.5 && bh >= 43.5 && right <= w + 0.5), `${where}: every button is 44 px or more and in the window (${low.map(([id, bw, bh]) => `${id} ${Math.round(bw)}x${Math.round(bh)}`).join(', ')})`);
        const ids = low.map((b) => b[0]), at = (id) => (ids.includes(id) ? ids.indexOf(id) : 99); check(at('configure') < Math.min(at('scene'), at('camera'), 90), `${where}: Configure comes before the others`);
        if (await ev(`['scene','camera'].every((id) => document.querySelector('.r-low [data-id="' + id + '"]').offsetWidth)`)) {
          await pairs(MENUS, ['configure', 'scene', 'camera'], where);
          for (const id of ['configure', 'scene']) { if ((await seen(MENUS)).says !== id) await click(MENUS[id][1]); await click(MENUS.list[1]); await only(MENUS, 'list', `${where}, ${id} and then the list`); await key('Escape'); }   // it lies over the bar here
        }
        else { await click('.r-low [data-id="scene"]'); await only(MENUS, 'scene', where); await key('v'); await settle(); const s = await seen(MENUS); check(s.sees === 'camera', `${where}: Camera by its key, and nothing else (${s.sees})`); }
      }
      await size(390, 844, true); await load(`watch/${WATCH}/?${TIME}&seed=usual`); await key('w'); await until(`document.querySelector('.r-low [data-id="wrist-set"]').offsetWidth`, 'the wrist'); await settle(2500);
      await only(MENUS, 'configure', 'on the wrist on a phone'); await pairs(MENUS, ['configure', 'scene', 'camera', 'arm'], 'on the wrist on a phone');
    }
    for (const m of page.messages) check(false, `the page said: ${m.kind} ${m.text.slice(0, 300)}`);
  });
  return lib.finish(reasons);
});
