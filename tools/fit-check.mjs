#!/usr/bin/env node
// Checks that nothing the reader presses is cut off or covered, at the window sizes readers have. A 1920 x 1080 screen at 125,
// 150 or 175 per cent scaling gives the page 1536 x 864, 1280 x 720 or 1097 x 617 CSS pixels, less the browser's own bars, and
// zooming in the browser makes it smaller again. In headless Chromium, with real mouse and key events, it opens each part of the
// viewer at each size, and fails when a control's box lies outside the window or outside the panel it is in, when something
// else lies over it, when its words do not fit it, or when a panel is larger than the window. A control in something that
// scrolls is scrolled to first. On a window at least 1000 x 500 the 3D watch's own buttons must be in sight before any scrolling.
//
//   node tools/fit-check.mjs http://127.0.0.1:8000/ [part ...]     parts: page straps full fullstraps cool steel compare menu lab hq (all, if none is named)
//   SIZES=1280x720,1097x617 node tools/fit-check.mjs <site-url> full           only these sizes
//   SHARE=1/3 node tools/fit-check.mjs <site-url> page                          the first of three shares of the sizes
//   SHOTS=/some/folder node tools/fit-check.mjs <site-url>                      a picture of each part at each size, too

import { mkdirSync, writeFileSync } from 'node:fs';
const lib = await import(new URL('watch3d-browser.mjs', import.meta.url).href);

const PARTS = ['page', 'straps', 'full', 'fullstraps', 'cool', 'steel', 'compare', 'menu', 'lab', 'hq'];
const SCREENS = [[1536, 864], [1280, 720], [1097, 617], [1366, 768], [1600, 900], [1280, 800], [1024, 768]], ZOOMS = [1, 1.1, 1.25];
const BARS = [[1536, 756], [1280, 630], [1097, 540]];   // the first three with the browser's tabs and address over the page
const OTHERS = [[1920, 1080], [1440, 900], [820, 1180, true], [390, 844, true], [844, 390, true]];   // true: a touch screen
const OPTIONS = 'datejust-41-126300', STRAPS = 'portugieser-chrono';
const COOL = ['patek-5172g', 'jlc-master-control-chronograph-calendar', 'nomos-ludwig-38-enamel'];   // with a cool movement: a watch with versions, the longest name, one where only another version has it
const STEEL = ['gmt-master-ii', 'horage-supersede'];   // 904L steel: mixed materials (steel/two-tone/gold) and full 904L with cool movement

/** In the page: what is wrong with the controls in `root`, as a list of lines. first: the ones to be in sight unscrolled. */
const AUDIT = `(root, first) => {
  const W = innerWidth, H = innerHeight, wrong = [], box = (e) => e.getBoundingClientRect(), n = Math.round;
  const word = (e) => (e.getAttribute('aria-label') || e.textContent || e.id || e.className).trim().replace(/\\s+/g, ' ').slice(0, 40);
  const at = (b) => n(b.left) + ',' + n(b.top) + ' to ' + n(b.right) + ',' + n(b.bottom);
  const inside = (b, o) => b.left >= o.left - 1 && b.top >= o.top - 1 && b.right <= o.right + 1 && b.bottom <= o.bottom + 1;
  const win = { left: 0, top: 0, right: W, bottom: H };
  const shows = (e) => e.getClientRects().length && getComputedStyle(e).visibility === 'visible' && (!e.checkVisibility || e.checkVisibility()) && !e.closest('.vh');
  const all = [...root.querySelectorAll('button,a[href],select,input,summary,[role="slider"]')].filter(shows);
  const was = scrollY, dock = document.querySelector('.dock'), low = dock && dock.getClientRects().length ? box(dock).top : H;   // what the bar along the bottom leaves
  if (first) for (const e of root.querySelectorAll(first)) if (shows(e) && !inside(box(e), { ...win, bottom: low })) wrong.push('not in sight before scrolling: ' + word(e) + ' at ' + at(box(e)));
  for (const e of all) {
    if (e.closest('.wl-row')) continue;
    if (!inside(box(e), { ...win, bottom: low }) || [...(function* () { for (let p = e.parentElement; p; p = p.parentElement) yield p; })()].some(p => /auto|scroll/.test(getComputedStyle(p).overflowY + getComputedStyle(p).overflowX) && p !== document.documentElement && p !== document.body)) e.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    const b = e.tagName === 'A' ? e.getClientRects()[0] : box(e);   // a link in a text may run over two lines
    if (b.width < 2 || b.height < 2) { wrong.push('no size: ' + word(e)); continue; }
    if (!inside(b, win)) { wrong.push('outside the window: ' + word(e) + ' at ' + at(b)); continue; }
    for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
      const o = getComputedStyle(p); if (o.position === 'fixed' && o.overflow === 'visible') break;
      if (/hidden|auto|scroll|clip/.test(o.overflowX + o.overflowY) && !inside(b, box(p))) { wrong.push('cut off by ' + (p.className || p.tagName) + ': ' + word(e) + ' at ' + at(b) + ' in ' + at(box(p))); break; }
    }
    const dx = Math.min(4, b.width / 4), dy = Math.min(4, b.height / 4);
    for (const [x, y] of [[(b.left + b.right) / 2, (b.top + b.bottom) / 2], [b.left + dx, b.top + dy], [b.right - dx, b.top + dy], [b.left + dx, b.bottom - dy], [b.right - dx, b.bottom - dy]]) {
      const hit = document.elementFromPoint(x, y);
      if (hit && (e.contains(hit) || (e.labels && [...e.labels].some(l => l.contains(hit))))) continue;
      wrong.push('covered: ' + word(e) + ' at ' + n(x) + ',' + n(y) + ' by ' + (hit ? hit.tagName.toLowerCase() + '.' + (hit.className.baseVal ?? hit.className) : 'nothing')); break;
    }
    if (e.tagName === 'BUTTON' && !e.matches('.wl-btn,.dock-secs,.dock-find,.news-btn,.wl-rail *') && (e.scrollWidth > e.clientWidth + 2 || e.scrollHeight > e.clientHeight + 2)) wrong.push('words cut: ' + word(e) + ' ' + e.scrollWidth + 'x' + e.scrollHeight + ' in ' + e.clientWidth + 'x' + e.clientHeight);
  }
  if (scrollY !== was) scrollTo({ top: was, behavior: 'instant' });
  if (document.documentElement.scrollWidth > W) wrong.push('the page scrolls sideways: ' + document.documentElement.scrollWidth);
  return wrong;
}`;
/** In the page: the panel itself is in the window whole. */
const PANEL = `(e) => { if (!e || !e.getClientRects().length) return ['the panel is not open']; const b = e.getBoundingClientRect(), r = Math.round;
  return b.left < -1 || b.top < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1 ? ['panel ' + e.className + ' outside the window: ' + [b.left, b.top, b.right, b.bottom].map(r)] : []; }`;

await lib.run(async () => {
  const [url, ...named] = process.argv.slice(2);
  if (!url || named.some((p) => !PARTS.includes(p))) throw new lib.UsageError(`usage: node tools/fit-check.mjs <site-url> [${PARTS.join(' | ')} ...]`);
  const base = url.replace(/\/?$/, '/'), parts = named.length ? named : PARTS, { SIZES, SHOTS, SHARE } = process.env;
  let sizes = [...SCREENS.flatMap(([w, h]) => ZOOMS.map((z) => [Math.round(w / z), Math.round(h / z)])), ...BARS, ...OTHERS];
  if (SIZES) sizes = SIZES.split(',').map((s) => { const [w, h] = s.split('x').map(Number); return sizes.find((o) => o[0] === w && o[1] === h) || [w, h]; });
  if (SHARE) { const [i, of] = SHARE.split('/').map(Number); sizes = sizes.filter((_, k) => k % of === i - 1); }
  if (SHOTS) mkdirSync(SHOTS, { recursive: true });

  return lib.withPage({ width: 1440, height: 900 }, async (page) => {
    const reasons = []; let checked = 0;
    const ev = (x) => page.evaluate(x);
    const until = async (x, what, ms = 15000) => { for (const t = Date.now(); Date.now() - t < ms;) { if (await ev(`!!(${x})`)) return true; await lib.sleep(80); } reasons.push(`never came: ${what}`); return false; };
    const settle = () => page.frames(2, 120);
    const resize = async ([w, h, touch]) => {
      await page.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: !!touch });
      await page.send('Emulation.setTouchEmulationEnabled', { enabled: !!touch, maxTouchPoints: 1 });
      await ev('scrollTo({ top: 0, behavior: "instant" })'); await settle();
    };
    const key = async (k) => {
      const code = k === 'Escape' ? 27 : k.toUpperCase().charCodeAt(0), text = k.length === 1 ? { text: k } : {};
      await page.send('Input.dispatchKeyEvent', { type: text.text ? 'keyDown' : 'rawKeyDown', key: k, code: k, windowsVirtualKeyCode: code, ...text });
      await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: k, windowsVirtualKeyCode: code }); await settle();
    };
    const press = async (x) => {
      const p = await ev(`(() => { const e = ${x}; if (!e) return null; let b = e.getBoundingClientRect(); if (b.top < 0 || b.bottom > innerHeight - 60) { e.scrollIntoView({ block: 'center', behavior: 'instant' }); b = e.getBoundingClientRect(); } return [b.x + b.width / 2, b.y + b.height / 2]; })()`);
      if (!p) return;
      for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x: p[0], y: p[1], button: 'left', clickCount: 1 });
      await settle();
    };
    const canvas = () => ev(`document.querySelector('canvas.watch3d').focus({ preventScroll: true })`);
    /** One part at one size: its picture, then what is wrong with it. */
    async function look(name, [w, h], root, { panel, first } = {}) {
      checked++;
      if (SHOTS) writeFileSync(`${SHOTS}/${name.replace(/ /g, '-')}-${w}x${h}.png`, await page.screenshot());
      const wrong = [...(panel ? await ev(`(${PANEL})(${panel})`) : []), ...await ev(`(() => { const r = ${root}; return r ? (${AUDIT})(r, ${JSON.stringify(first || '')}) : ['not there']; })()`)];
      console.log(`${wrong.length ? 'FAIL' : 'ok  '} ${w}x${h} ${name}`);
      for (const x of wrong) console.log(`       ${x}`);
      if (wrong.length) reasons.push(`${w}x${h} ${name}: ${wrong.length} wrong, first: ${wrong[0]}`);
    }
    const PICK = `document.querySelector('#dialWatch + .wl-btn')`, LIST = `document.querySelector('.wl')`;
    const open = async (id) => {
      await page.goto(`${base}watch/${id}/?seed=usual&wrist=0`); const s = await page.waitForWatch();
      if (!s.ready) throw new Error(`${id} did not show: ${s.why}`);
      await until(`window.WBMPrices && ${PICK}`, 'the watch list'); await settle();
    };
    const PANELP = `document.querySelector('#dialOptsPanel:not([hidden])')`;
    /** Opens or closes Configure with its button or its cross. */
    const configure = async (on) => { if (await ev(`!!${PANELP}`) !== on) { if (on) await roomPress('Configure'); else await press(`${PANELP}.querySelector('.wo-x')`); } if (await ev(`!!${PANELP}`) !== on) reasons.push(`Configure did not ${on ? 'open' : 'close'}`); };
    /** Before a size: Configure as it is for a reader who has not closed it. */
    const fresh = async () => { await resize([1280, 720]); await configure(true); };
    // The room's own controls: on the line along the foot, or in More when the line is short.
    const ROOMLIST = `[...document.querySelectorAll('.r-pick-b')].find(b => b.offsetWidth)`, MENU = `document.querySelector('.r-menu')`;
    const foot = (words) => `[...document.querySelectorAll('.r-low button')].find(b => b.offsetWidth && b.textContent.trim().startsWith('${words}'))`;
    const roomPress = async (words) => {
      if (await ev(`!!(${foot(words)})`)) return press(foot(words));
      await press(foot('More')); await press(`[...document.querySelectorAll('.r-menu button')].find(b => b.textContent.trim().startsWith('${words}'))`);
    };
    const should = async (what, x) => { checked++; if (!await ev(`!!(${x})`)) { console.log(`FAIL ${what}`); reasons.push(what); } };
    /** Opens or closes Wrist settings with its button; whether they are as asked. */
    const arm = async (on) => {
      const IS = `!!document.querySelector('.w3-wrist')?.offsetWidth`;
      if (await ev(IS) !== on) { if (!on && await ev(`!!document.querySelector('.w3-wrist .r-x')?.offsetWidth`)) await press(`document.querySelector('.w3-wrist .r-x')`); else if (on || await ev(`!!(${foot('Wrist settings')})`)) await roomPress('Wrist settings'); else { await press(foot('More')); await key('Escape'); } }   // under More: opening More closes them already
      const done = await ev(IS) === on; if (!done) reasons.push(`Wrist settings did not ${on ? 'open' : 'close'}`); return done;
    };
    /** Full screen: the watch's own line along the top, thin, with the way out; and none of the site's own. */
    const line = (name, s) => should(`${s[0]}x${s[1]} ${name}: the watch's line, the way out, and no count, sections or news`, `(() => {
      const seen = (q) => [...document.querySelectorAll(q)].some(e => e.getClientRects().length), b = document.querySelector('.r-bar').getBoundingClientRect(), x = document.querySelector('.r-exit').getBoundingClientRect();
      return b.height > 0 && b.height <= 80 && x.width > 0 && x.right <= innerWidth && !seen('.r-count,.news-btn,.jump a,.mast h1,.r-find,.r-pages,.r-bar [data-nav],.wl-count'); })()`);
    const put = () => ev(`document.activeElement && document.activeElement.blur()`);

    /** Scene and Camera: each opens its own menu at the left, which is in the window whole with everything in it, and Escape shuts it (and leaves full screen on). */
    const sideMenus = async (n, s, full) => {
      for (const m of ['Scene', 'Camera']) {
        const SIDE = `document.querySelector('#room${m}:not([hidden])')`;
        await roomPress(m); await look(`${n} ${m} menu`, s, SIDE, { panel: SIDE }); await key('Escape');
        await should(`${s[0]}x${s[1]} ${n}: Escape closes the ${m} menu`, `!${SIDE}`);
        if (full) await should(`${s[0]}x${s[1]} ${n}: Escape closes the ${m} menu and leaves full screen on`, `document.documentElement.dataset.full === 'yes'`);
      }
    };

    for (const part of parts) {
      if (!['cool', 'steel', 'compare', 'menu', 'lab', 'hq'].includes(part)) {
        const full = part.startsWith('full'), sold = part === 'page' || part === 'full', IS = `document.documentElement.dataset.full === 'yes'`;
        const n = { page: 'page', straps: 'straps', full: 'full', fullstraps: 'full straps' }[part], AREA = 'document.body', first = '.r-low button,.r-bar button';
        await open(sold ? OPTIONS : STRAPS);
        for (const s of sizes) {
          if (full && await ev(IS)) { await canvas(); await key('f'); await until(`!(${IS})`, 'the page again', 4000); }
          if (sold) await fresh();
          await resize(s);
          if (full) { await canvas(); await key('f'); if (!await until(IS, 'full screen', 4000)) continue; await resize(s); }
          await put();
          await should(`${s[0]}x${s[1]} ${n}: Configure is ${sold ? '' : 'not '}open to begin with`, `!!${PANELP} === ${sold}`);
          if (full) await line(n, s);
          await look(n, s, AREA, { first: '.r-low button,.r-bar button,.wrap button:not(.wo-body *),.wrap a[href],.r-title button' });
          for (const m of ['Strap', 'More']) {
            const b = foot(m);
            if (!await ev(`!!(${b})`)) continue;
            await press(b); await look(`${n} ${m} menu`, s, MENU, { panel: MENU }); await key('Escape');
            if (full) await should(`${s[0]}x${s[1]} ${n}: Escape closes the ${m} menu and leaves full screen on`, IS);
          }
          await sideMenus(n, s, full);
          if (sold) await configure(true);   // Scene and Camera close it on a window that is not upright
          await canvas(); await key('w'); await until(foot('Back to watch'), 'the wrist'); await ev('scrollTo({ top: 0, behavior: "instant" })'); await settle();
          await look(`${n} on the wrist`, s, AREA, { first });
          await sideMenus(`${n} on the wrist`, s, full);
          if (await arm(true)) await look(`${n} wrist settings`, s, AREA); await arm(false);
          await canvas(); await key('w');
          if (!sold) continue;
          await ev('scrollTo({ top: 0, behavior: "instant" })');
          await press(ROOMLIST); await look(`${n} watch list`, s, LIST, { panel: LIST }); if (full) await line(`${n} watch list`, s); await key('Escape');
          await configure(true); await look(`${n} configure`, s, PANELP, { panel: PANELP });
          await configure(false); await put(); await look(`${n} configure closed`, s, AREA, { first });
        }
      }
      // The mark of a cool movement (site/js/cool.js): in sight or in More, doesn't move Configure, turns the watch and says why.
      if (part === 'cool') for (const id of COOL) {
        const MARK = `[...document.querySelectorAll('.r-cool')].find(b => b.offsetWidth)`, WHY = `[...document.querySelectorAll('.r-why,.r-bar-why')].some(e => e.offsetWidth && e.getBoundingClientRect().bottom <= innerHeight)`;
        const VIEW = `document.getElementById('dialView').value`, FILTER = `document.querySelector('.wl:not([hidden]) .wl-cools')`, n = `cool ${id.split('-')[0]}`;
        await open(id); const opts = await ev(`!!${PANELP}`);
        for (const s of sizes) {
          if (opts) await fresh();
          await resize(s); await put();
          await look(n, s, 'document.body', { first: '.r-low button,.r-bar button,.r-title button' });
          if (opts) await should(`${s[0]}x${s[1]} ${n}: the mark leaves Configure where it was`, `(() => { const at = () => JSON.stringify(${PANELP}.getBoundingClientRect()), was = at(), r = document.querySelector('.r-cools'); r.style.setProperty('display', 'none', 'important'); const now = at(); r.style.removeProperty('display'); return was === now; })()`);
          const seen = await ev(`!!(${MARK})`);
          if (seen) { await should(`${s[0]}x${s[1]} ${n}: the mark is 44 px tall`, `(${MARK}).offsetHeight >= 44`); await press(MARK); } else await roomPress('Cool movement');
          await until(`${VIEW} === 'back' && document.querySelector('.r-cool').getAttribute('aria-pressed') === 'true'`, `${n}: the turn to the movement`, 20000); await settle();
          if (seen) await should(`${s[0]}x${s[1]} ${n}: why is in sight`, WHY);
          await look(`${n} turned`, s, 'document.body', { first: '.r-low button,.r-bar button,.r-title button' });
          if (seen) await press(MARK); else await roomPress('Cool movement');
          await should(`${s[0]}x${s[1]} ${n}: pressed again, the three-quarter view`, `${VIEW} === 'hero'`);
          await press(ROOMLIST); await press(FILTER); await look(`${n} only`, s, LIST, { panel: LIST });
          await should(`${s[0]}x${s[1]} ${n}: every row left has the mark and why`, `(() => { const r = [...document.querySelectorAll('.wl:not([hidden]) .wl-row')].filter(e => e.offsetWidth); return r.length > 10 && r.every(e => e.querySelector('.wl-cool') && e.querySelector('.wl-why') && /Cool movement: /.test(e.getAttribute('aria-label'))); })()`);
          await press(FILTER); await key('Escape');
        }
      }
      // 904L steel (site/js/steel.js): tag on details, filter button beside Cool movements, both working together, kept in address.
      if (part === 'steel') for (const id of STEEL) {
        const SFILTER = `document.querySelector('.wl:not([hidden]) .wl-steel-f')`, CFILTER = `document.querySelector('.wl:not([hidden]) .wl-cools')`, n = `steel ${id.split('-')[0]}`;
        await open(id); const opts = await ev(`!!${PANELP}`);
        for (const s of sizes) {
          if (opts) await fresh();
          await resize(s); await put();
          await look(n, s, 'document.body', { first: '.r-low button,.r-bar button,.r-title button' });
          await press(ROOMLIST); await press(SFILTER); await look(`${n} only`, s, LIST, { panel: LIST });
          await should(`${s[0]}x${s[1]} ${n}: address has steel=904l and every row has 904L steel`, `(() => { const r = [...document.querySelectorAll('.wl:not([hidden]) .wl-row')].filter(e => e.offsetWidth); return /[?&]steel=904l(?:&|$)/.test(location.search) && r.length >= 5 && r.every(e => e.querySelector('.wl-steel') && e.querySelector('.wl-steel-why')); })()`);
          await press(CFILTER); await look(`${n} and cool`, s, LIST, { panel: LIST });
          await should(`${s[0]}x${s[1]} ${n}: combined with Cool movements`, `(() => { const r = [...document.querySelectorAll('.wl:not([hidden]) .wl-row')].filter(e => e.offsetWidth); return /[?&]steel=904l/.test(location.search) && /[?&]cool=1/.test(location.search) && r.length >= 2 && r.every(e => e.querySelector('.wl-steel') && e.querySelector('.wl-cool')); })()`);
          await press(CFILTER); await press(SFILTER); await key('Escape');
        }
      }
      if (part === 'compare') {
        const ROOT = `document.querySelector('.cmp')`;
        await resize([1280, 720]);   // how many watches Compare holds is settled as it opens: two on a phone, the last size of the part before
        await page.goto(`${base}watch/${OPTIONS}/?compare=${OPTIONS},${STRAPS}`);
        await until(`document.querySelectorAll('.cmp-tile.up').length === 2 && window.WBMPrices`, 'two watches to compare', 40000);
        for (const s of sizes) {
          await resize(s); await look('compare', s, ROOT, { panel: ROOT });
          await press(`document.querySelector('.cmp-add')`); await look('compare add a watch', s, LIST, { panel: LIST }); await key('Escape');
          await press(`document.querySelector('.cmp-tile button.cmp-opt')`); await look('compare configure', s, `document.querySelector('.cmp>.watch-opts:not([hidden])')`, { panel: `document.querySelector('.cmp>.watch-opts:not([hidden])')` });
          await press(`document.querySelector('.cmp>.watch-opts:not([hidden]) .wo-x')`);
          for (const m of ['Scene', 'Camera']) {
            const SIDE = `document.querySelector('#cmp${m}:not([hidden])')`;
            await press(`document.querySelector('.cmp-foot .cmp-side-b[aria-controls="cmp${m}"]')`); await look(`compare ${m} menu`, s, SIDE, { panel: SIDE }); await key('Escape');
            await should(`${s[0]}x${s[1]} compare: Escape closes the ${m} menu`, `!${SIDE}`);
          }
          const mode = (w) => press(`[...document.querySelectorAll('.cmp-bar .cmp-seg button')].find(b => /${w}/i.test(b.textContent))`);
          await mode('overlay|over'); await look('compare overlay', s, ROOT, { panel: ROOT }); await mode('side');
        }
        // View on wrist from Compare, and Back to comparison at every size (desktop, tablet, phone).
        await press(`document.querySelector('.cmp-tile button.cmp-wrist')`);
        await until(`${foot('Back to comparison')} && document.getElementById('dialStage').classList.contains('full') && !document.getElementById('dialStage').classList.contains('loading')`, 'the wrist from compare', 40000);
        for (const s of sizes) { await resize(s); await put(); await look('compare wrist', s, 'document.body', { first: '.r-low button,.r-bar button' }); }
        await press(foot('Back to comparison'));
        await until(`document.querySelectorAll('.cmp-tile.up').length === 2`, 'back to compare', 40000);
      }
      // The Headquarters page: the world, a country's list, a brand's card and the search, each with nothing cut off or covered.
      if (part === 'hq') {
        const ROOT = `document.getElementById('hq')`, CARD = `document.querySelector('#hqCard:not([hidden])')`, FOUND = `document.querySelector('#hqFound:not([hidden])')`;
        await page.goto(`${base}headquarters/`); await until(`document.querySelector('#hqList h2')`, 'the list of head offices'); await lib.sleep(600);
        const some = await ev(`document.querySelectorAll('.hq-lands button').length`);
        // The audit scrolls the list to look at all of it; a press starts from its top.
        const row = async (sel) => { await ev(`document.getElementById('hqList').scrollTop = 0`); await press(`document.querySelector('${sel}')`); await lib.sleep(900); };
        for (const s of sizes) {
          await resize(s); await look('hq', s, ROOT, { first: '.hq-zoom button,.hq-find input' });
          if (!some) continue;
          await row('.hq-lands button'); await look('hq country', s, ROOT);
          await row('.hq-b'); await look('hq card', s, CARD, { panel: CARD }); await press(`document.querySelector('.hq-card .hq-x')`);
          await ev(`(() => { const i = document.getElementById('hqQ'); i.focus(); i.value = 'ge'; i.dispatchEvent(new Event('input', { bubbles: true })); })()`); await settle(); await look('hq search', s, FOUND, { panel: FOUND });
          await ev(`(() => { const i = document.getElementById('hqQ'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); i.blur(); [...document.querySelectorAll('.hq-acts button')].at(-1)?.click(); })()`); await lib.sleep(900);
        }
      }
      if (part === 'lab') {   // Common complications: opening the last model draws every one above it
        await page.goto(base + 'common-complications/#lab-alarm');
        await until(`!!document.querySelector('#lab-alarm svg.lab-dial')`, 'every working model', 20000);
        for (const s of sizes) { await resize(s); await look('common complications', s, `document.getElementById('lab')`); }
      }
      if (part === 'menu') for (const [n, path] of [['menu', ''], ['menu brands', 'brands/']]) {
        await page.goto(base + (path || '?wrist=0')); await until(`document.querySelector('.rail .rs-h')`, 'the menu'); await lib.sleep(600);
        for (const s of sizes) {
          await resize(s); const dark = !path, wide = !dark && s[0] >= 1200, RAIL = `document.querySelector('.rail')`;
          if (!wide) { await press(dark ? `[...document.querySelectorAll('.r-pages,.r-find')].find(b => b.offsetWidth)` : `document.querySelector('.dock-secs')`); await lib.sleep(300); }
          await look(n, s, RAIL, { panel: RAIL });
          if (await ev(`document.querySelector('.rail-fbtn')?.getClientRects().length || 0`)) { await press(`document.querySelector('.rail-fbtn')`); await look(`${n} filters`, s, RAIL, { panel: RAIL }); await press(`document.querySelector('.rail-fbtn')`); }
          if (!wide) { await key('Escape'); await lib.sleep(300); }
        }
      }
    }
    console.log(`${checked} looks at ${sizes.length} sizes, ${reasons.length} with something wrong`);
    if (!checked) reasons.push('nothing was checked');
    return lib.finish(reasons);
  });
});
