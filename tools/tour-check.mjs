#!/usr/bin/env node
// Checks the short tour a visitor gets the first time a watch is on the wrist (site/js/tour.js, started by site/js/room.js). In
// headless Chromium, as a new visitor, with real mouse and key events, it fails unless
//   1. nothing shows without a wrist; on the wrist the tour comes once the watch is drawn, opens no menu, and takes the focus;
//   2. at five window sizes each step points at a button that is in sight, covers neither it nor an open Configure at the side, lies
//      whole in the window, and has buttons of 44 px or more;
//   3. Skip, Done and Escape each mark it seen: the next visit has no tour and doesn't fetch its file;
//   4. the arrow keys go through the steps and leave the watch as it is; what a step says is announced;
//   5. a step's own menu puts the tour aside, and closing it brings the next step; full screen puts it aside too;
//   6. Show the tour, in More, brings it back;
//   7. tour=0 in the address keeps it away, and stays in the address; shot=1 has none;
//   8. storage that is blocked throws nothing, and the tour comes once in a visit;
//   9. there is none in a comparison, on a wrist opened out of one, or on a Picks card;
//  10. its words have a contrast of 4.5 to 1 in light and dark, and it doesn't move for a reader who asked for less motion.
//
//   node tools/tour-check.mjs http://127.0.0.1:8000/      (settings: see tools/watch3d-browser.mjs)

const lib = await import(new URL('watch3d-browser.mjs', import.meta.url).href);
const WATCH = 'datejust-41-126300', TIME = 'time=10:09:36&date=2026-12-30', WORN = `wrist=1&seed=usual&${TIME}`;
const SIZES = [[1440, 900], [1280, 720], [390, 844, true], [320, 640, true], [844, 390, true]];

await lib.run(async () => {
  const [url] = process.argv.slice(2);
  if (!url) throw new lib.UsageError('usage: node tools/tour-check.mjs <site-url>');
  const base = url.replace(/\/?$/, '/'), reasons = [];
  const check = (ok, words, why = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${words}${ok || !why ? '' : ` (${why})`}`); if (!ok) reasons.push(words); };

  const tools = (page) => {
    const ev = (x) => page.evaluate(x);
    const until = async (x, ms = 20000) => { for (const t = Date.now(); Date.now() - t < ms; await lib.sleep(80)) { try { if (await ev(`!!(${x})`)) return true; } catch { /* loading */ } } return false; };
    const press = async (x) => {
      const p = await ev(`(() => { const e = ${x}; if (!e || !e.offsetWidth) return null; const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`);
      if (!p) throw new Error(`nothing to press: ${x}`);
      for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x: p[0], y: p[1], button: 'left', clickCount: 1 });
      await page.frames(3, 250);
    };
    const key = async (k, code) => { for (const type of ['rawKeyDown', 'keyUp']) await page.send('Input.dispatchKeyEvent', { type, key: k, code: k.length === 1 ? `Key${k.toUpperCase()}` : k, windowsVirtualKeyCode: code }); await page.frames(3, 250); };
    const visit = async (address, ready = true) => { await page.goto(base + address); if (!ready) return; const s = await page.waitForWatch(); if (!s.ready) throw new Error(`${address}: ${s.why}`); };
    return {
      ev, until, press, key, visit,
      size: async (w, h, touch) => { await page.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: !!touch }); await page.send('Emulation.setTouchEmulationEnabled', { enabled: !!touch, maxTouchPoints: 1 }); },
      worn: () => until(`document.documentElement.dataset.worn === 'yes' && document.querySelector('.w3-wrist .w3-save')`),
      comes: () => until(`document.querySelector('.tour:not([hidden])')`),
      /** Waits well past the time it would come, then says whether it is there. */
      stays: async (ms = 4000) => { await lib.sleep(ms); return ev(`!document.querySelector('.tour') || document.querySelector('.tour').hidden`); },
      seen: () => ev(`localStorage.getItem('wbm-tour-seen')`),
      forget: () => ev(`localStorage.clear(); sessionStorage.clear()`),
      title: () => ev(`document.querySelector('.tour:not([hidden]) h2')?.firstChild.textContent || ''`),
      foot: (id) => `document.querySelector('.r-low [data-id="${id}"]')`,
    };
  };
  const NEXT = `document.querySelector('.tour-next')`, SKIP = `document.querySelector('.tour-skip')`;
  const errors = (page, where) => { const bad = page.messages.filter((m) => m.kind !== 'warning'); check(!bad.length, `no errors, ${where}`, bad.map((m) => m.text).join('; ').slice(0, 300)); };

  await lib.withPage({ width: 1440, height: 900, tour: true }, async (page) => {
    const t = tools(page), { ev } = t;
    // 1. A first visit
    await t.visit(`watch/${WATCH}/?wrist=0&seed=usual&${TIME}`);
    check(await t.stays(), 'a watch by itself has no tour');
    await t.key('w', 87); await t.worn();
    let early = false; for (const from = Date.now(); Date.now() - from < 20000 && !await ev(`!!document.querySelector('.tour')`); await lib.sleep(40)) { /* waiting */ }
    early = await ev(`(() => { const s = document.getElementById('dialStage'); return s.classList.contains('loading') || !!s.dataset.ld; })()`);
    check(await t.title() === 'Change the watch', 'put on the wrist, the tour comes', await t.title()); check(!early, 'and not before the watch is drawn');
    check(await ev(`document.activeElement === document.querySelector('.tour')`), 'the focus is on it');
    check(await ev(`(() => { const e = document.querySelector('.tour'), by = (a) => document.getElementById(e.getAttribute(a)); return e.getAttribute('role') === 'dialog' && by('aria-labelledby').textContent.includes('step 1 of 3') && by('aria-describedby').textContent.length > 20 && !!e.querySelector('[aria-live="polite"] h2'); })()`), 'it has a name, a description and a place that is read out as it changes');
    // 4. Keys
    const watch = await ev('location.pathname');
    await t.key('ArrowRight', 39); check(await t.title() === 'Change the arm', 'the right arrow goes on'); await t.key('ArrowLeft', 37); check(await t.title() === 'Change the watch', 'the left arrow goes back');
    check(await ev('location.pathname') === watch, 'and the watch stays');
    await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 }); await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    check(await ev(`document.activeElement === ${NEXT}`), 'Tab reaches Next', await ev('document.activeElement.className'));
    await t.key('Escape', 27); check(!await t.title() && await t.seen() !== null, 'Escape ends it and marks it seen'); check(await ev(`document.documentElement.dataset.worn`) === 'yes', 'and does nothing else');
    // 3. The second visit
    await t.visit(`watch/${WATCH}/?${WORN}`); await t.worn();
    check(await t.stays(), 'the second visit has none'); check(await ev(`!performance.getEntriesByType('resource').some((r) => /\\/tour[.-]/.test(r.name))`), 'and fetches nothing for it');
    // 6. More
    await t.press(t.foot('more')); await t.press(`[...document.querySelectorAll('.r-menu .r-opt')].find((b) => b.textContent.trim() === 'Show the tour')`);
    check(await t.comes() && await t.title() === 'Change the watch', 'Show the tour, in More, brings it back');
    await t.press(SKIP); check(!await t.title() && await ev(`document.activeElement === ${t.foot('more')}`), 'Skip ends it, and the focus goes back to More', await ev('document.activeElement.className'));
    // 2. Every step, at every size
    for (const [w, h, touch] of SIZES) {
      await t.size(w, h, touch); await t.visit(`watch/${WATCH}/?${WORN}`); await t.forget(); await t.visit(`watch/${WATCH}/?${WORN}`); await t.worn();
      if (!await t.comes()) { check(false, `${w} by ${h}: the tour comes`); continue; }
      for (let n = 1; n <= 3; n++) {
        await page.frames(3, 300);
        const s = await ev(`(() => {
          const box = (e) => e.getBoundingClientRect(), apart = (a, b) => a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom, el = document.querySelector('.tour'), c = box(el);
          const rings = [...document.querySelectorAll('.tour-ring:not([hidden])')].map(box), at = rings.map((r) => { const b = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('.r-pick, .r-low button'); return b ? b.dataset.id || 'picker' : ''; });
          const open = ['#roomScene', '#roomCamera', '.w3-wrist', '.wl', '.r-menu'].filter((q) => [...document.querySelectorAll(q)].some((e) => e.offsetWidth));
          return { at, open, clear: rings.every((r) => apart(r, c)), side: (() => { const p = document.querySelector('.watch-opts'); if (!p || !p.offsetWidth) return true; const b = box(p); return b.width > innerWidth * 0.8 || apart(b, c); })(), row: innerWidth >= 600 || innerHeight < 441 || [...document.querySelectorAll('.r-bar-ref, .r-bar-cost')].every((e) => getComputedStyle(e).visibility === 'hidden' || apart(box(e), c)), whole: c.left >= 0 && c.top >= 0 && c.right <= innerWidth && c.bottom <= innerHeight, wide: el.scrollWidth <= el.clientWidth, small: [...el.querySelectorAll('button')].filter((b) => b.offsetWidth && (b.offsetWidth < 44 || b.offsetHeight < 44)).length, says: el.querySelector('p').textContent };
        })()`);
        const want = [['picker'], ['wrist-set', 'more'], ['scene', 'more']][n - 1], ok = want.includes(s.at[0]) && s.at.every(Boolean) && (s.at[0] !== 'more' || /under More/.test(s.says));
        check(ok && s.clear && s.side && s.row && s.whole && s.wide && !s.small && !s.open.length, `${w} by ${h}, step ${n}: points at ${s.at.join(' and ') || 'nothing'}, clear of it and of Configure, whole, and nothing is open`, JSON.stringify(s));
        if (n < 3) await t.press(NEXT);
      }
      await t.press(NEXT); check(!await ev(`!!document.querySelector('.tour, .tour-ring, .tour-hand')`) && await t.seen() !== null, `${w} by ${h}: Done ends it and marks it seen`);
    }
    await t.visit(`watch/${WATCH}/?${WORN}`); await t.worn(); check(await t.stays(), 'after Done the next visit has none');
    // 5. The menus and full screen
    await t.size(1440, 900); await t.forget(); await t.visit(`watch/${WATCH}/?${WORN}`); await t.worn(); await t.comes();
    await t.press(`document.querySelector('.r-bar .r-pick-b')`); check(!await t.title(), 'the list puts it aside'); await t.press(`document.querySelector('.r-bar .r-pick-b')`); check(await t.title() === 'Change the watch', 'and closed again, the same step is there', await t.title());
    await t.press(`document.querySelector('.r-bar .r-pick [aria-label^="Next"]')`); await page.waitForWatch(); await page.frames(3, 600); check(await t.title() === 'Change the watch' && await ev('location.pathname') !== watch, 'the next watch comes with the step still there');
    await t.press(NEXT); await t.press(t.foot('wrist-set')); check(!await t.title(), 'Wrist settings puts it aside'); await t.press(t.foot('wrist-set')); check(await t.title() === 'Change the room', 'and closed, the next step comes', await t.title());
    await t.key('f', 70); await lib.sleep(500); check(await ev(`document.documentElement.dataset.full`) === 'yes' && !await t.title(), 'full screen puts it aside'); await t.key('f', 70); await lib.sleep(500); check(await t.title() === 'Change the room', 'and out of it the step is back', await t.title());
    await t.press(t.foot('scene')); check(!await t.title() && await t.seen() !== null, 'opening Scene at the last step ends it'); await t.press(t.foot('scene')); check(!await t.title(), 'for good');
    // 10. Contrast and motion
    for (const scheme of ['light', 'dark']) {
      await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
      await t.forget(); await t.visit(`watch/${WATCH}/?${WORN}`); await t.worn(); await t.comes(); await t.press(NEXT); await t.press(NEXT);
      const low = await ev(`(() => {
        const rgb = (c) => c.match(/[\\d.]+/g).map(Number), lum = (c) => { const [r, g, b] = rgb(c).map((v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
        const el = document.querySelector('.tour'), back = getComputedStyle(el).backgroundColor, out = rgb(back).length === 4 ? ['the card can be seen through'] : []; el.querySelector('.tour-skip').hidden = false;
        for (const e of el.querySelectorAll('h2, p, button')) { const s = getComputedStyle(e), b = rgb(s.backgroundColor).length === 4 ? back : s.backgroundColor, [x, y] = [lum(s.color), lum(b)].sort((p, q) => q - p), k = (x + 0.05) / (y + 0.05); if (k < 4.5) out.push(e.textContent + ' ' + k.toFixed(2)); }
        return out; })()`);
      check(!low.length, `${scheme}: every word has 4.5 to 1 on its card`, low.join('; ')); check(await ev(`getComputedStyle(document.querySelector('.tour')).animationName`) === 'none', `${scheme}: nothing moves with reduced motion`);
    }
    await page.send('Emulation.setEmulatedMedia', { features: [] });
    // 7. The address
    await t.forget(); await t.visit(`watch/${WATCH}/?${WORN}&tour=0`); await t.worn(); check(await t.stays() && await t.seen() === null, 'tour=0 keeps it away, and marks nothing'); check(/[?&]tour=0/.test(await ev('location.search')), 'tour=0 stays in the address');
    await t.visit(`watch/${WATCH}/?${WORN}&shot=1`); check(await t.stays(), 'a picture (shot=1) has none');
    // 9. Comparisons and cards
    const pair = `compare=${WATCH},explorer`;
    await t.visit(`?${pair}&${TIME}`); check(await t.stays(), 'a comparison has none');
    await t.visit(`watch/${WATCH}/?${WORN}&back=${encodeURIComponent(pair)}`); await t.worn(); check(await t.stays(), 'a wrist opened out of a comparison has none');
    await t.press(t.foot('more')); check(!await ev(`[...document.querySelectorAll('.r-opt')].some((b) => b.textContent.includes('tour'))`), 'nor has its More menu');
    await t.visit('picks/', false); await t.until(`document.querySelector('.btn3d[data-watch3d]')`); await ev(`document.querySelector('.btn3d[data-watch3d]').click()`); check(await t.until(`document.querySelector('.photo.is-3d')`, 60000) && await t.stays(), 'a Picks card has none');
    errors(page, 'with storage');
  });

  // 8. Blocked storage
  await lib.withPage({ width: 1440, height: 900, tour: true }, async (page) => {
    const t = tools(page);
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new DOMException('Storage blocked', 'SecurityError'); } });` });
    await t.visit(`watch/${WATCH}/?${WORN}`); await t.worn(); check(await t.comes(), 'blocked storage: it comes'); await t.press(SKIP);
    await t.key('w', 87); await lib.sleep(1500); await t.key('w', 87); await t.worn(); check(await t.stays(), 'blocked storage: once in a visit');
    errors(page, 'with storage blocked');
  });
  return lib.finish(reasons);
});
