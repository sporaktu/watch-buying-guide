#!/usr/bin/env node
// Checks what the arm wears on the wrist, and its hair, on the real watch page with real presses and keys (headless Chromium):
//   1. an address with nothing said has the gray T-shirt and the usual hair, on both arms,
//   2. every sleeve can be put on, has at least five colors, each with a name of its own, and each goes in the address; a
//      cuff can be pulled only where there is one,
//   3. a cuff goes over a thin watch and stops at the case of a thick one, and the page says which,
//   4. the hair slider moves with the keys, says its value in words and goes in the address,
//   5. what was chosen is still there on another visit,
//   6. addresses from before there were styles (?shirt= a garment, ?sleeve=) show what they showed, with the cuff pushed back,
//   7. on a phone Configure comes before Wrist settings, and the settings leave the watch the room they did.
//
//   node tools/sleeve-check.mjs http://127.0.0.1:8000/      SHOTS=/some/folder: a picture of each sleeve and of the phone's menu

import { mkdirSync, writeFileSync } from 'node:fs';
const lib = await import(new URL('watch3d-browser.mjs', import.meta.url).href), { STYLES, CUFFS } = await import(new URL('../site/watch3d/kit/wrist-look.js', import.meta.url).href);
const THIN = 'nomos-ludwig-38-enamel', THICK = 'black-bay-chrono', MOST = 457;      // MOST: how high the settings stood on a 390 x 844 phone before there were styles, px
const OLD = [['tee', 'short', 'short', 'gray'], ['tee', 'long', 'long', 'gray'], ['tee', '', 'short', 'gray'], ['polo', 'short', 'short', 'green'], ['polo', 'long', 'long', 'green'], ['oxford', 'short', 'short', 'oxford'], ['oxford', '', 'long', 'oxford'],
  ['dress', 'long', 'dress', 'white'], ['suit', '', 'suit', 'navy'], ['none', '', 'none', '']];

await lib.run(async () => {
  const [url] = process.argv.slice(2); if (!url) throw new lib.UsageError('usage: node tools/sleeve-check.mjs <site-url>');
  const base = url.replace(/\/?$/, '/'), { SHOTS } = process.env; if (SHOTS) mkdirSync(SHOTS, { recursive: true });
  return lib.withPage({ width: 1440, height: 900 }, async (page) => {
    const reasons = [], ev = (x) => page.evaluate(x); let checked = 0;
    const same = (what, is, want) => { checked++; if (JSON.stringify(is) !== JSON.stringify(want)) { reasons.push(`${what}: ${JSON.stringify(is)}, not ${JSON.stringify(want)}`); console.log('FAIL', reasons.at(-1)); } };
    const until = async (x, what, ms = 30000) => { for (const t = Date.now(); Date.now() - t < ms; await lib.sleep(60)) if (await ev(`!!(${x})`)) return; throw new Error(`never came: ${what}`); };
    const said = (k) => `(() => { let got = ''; const orig = navigator.clipboard && navigator.clipboard.writeText; try { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t) => { got = t; return Promise.resolve(); } } }); } catch (e) {} const b = document.getElementById('dialCopy'), stop = (e) => e.stopPropagation(); b.addEventListener('click', stop); b.click(); b.removeEventListener('click', stop); try { if (orig) Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: orig } }); } catch (e) {} return got ? new URL(got).searchParams.get('${k}') : new URLSearchParams(location.search).get('${k}'); })()`;
    const button = (name) => `[...document.querySelectorAll('.w3-wrist button')].find(b => b.getAttribute('aria-label') === ${JSON.stringify(name)})`;
    const press = async (x) => {
      const p = await ev(`(() => { const e = ${x}; if (!e) return null; e.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' }); const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; })()`);
      if (!p) throw new Error(`not on the page: ${x}`);
      for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x: p[0], y: p[1], button: 'left', clickCount: 1 });
      await page.frames(2, 40);
    };
    const key = async (k, code) => { for (const type of ['rawKeyDown', 'keyUp']) await page.send('Input.dispatchKeyEvent', { type, key: k, code: k, windowsVirtualKeyCode: code }); await page.frames(2, 30); };
    const open = async (id, words, clean = true) => {
      if (clean) await ev(`(() => { try { for (const k of Object.keys(localStorage)) if (k.startsWith('wbm-wrist')) localStorage.removeItem(k); } catch (e) {} })()`);
      await page.goto(`${base}watch/${id}/?${words}`); const s = await page.waitForWatch(); if (!s.ready) throw new Error(`${id} did not show: ${s.why}`);
      await until(`document.querySelector('.w3-wrist input[type=range]') && new URLSearchParams(location.search).get('wrist')`, 'the wrist'); await page.frames(2, 60);
    };
    /** What the settings show: the sleeve, its color, the cuff in words, the hair. */
    const now = () => ev(`(() => { const on = (g) => { const b = document.querySelector('.w3-wrist [role="group"][aria-label="' + g + '"] button[aria-pressed="true"]'); return b ? b.getAttribute('aria-label').replace(/^.*?: /, '') : ''; };
      const line = (g) => { const e = document.querySelector('.w3-wrist [role="group"][aria-label="' + g + '"]'); return [...e.querySelectorAll('[role="status"] *')].filter(x => !x.classList.contains('w3-not')).map(x => x.textContent.trim()).join(); }, s = document.querySelector('.w3-wrist input[type=range]');
      return { sleeve: on('Sleeve'), color: on('Color'), cuff: line('Cuff'), hair: Number(s.value), words: s.getAttribute('aria-valuetext') }; })()`);
    const shot = async (name) => { if (SHOTS) { await lib.sleep(800); writeFileSync(`${SHOTS}/${name}.png`, await page.screenshot()); } };
    const settings = async () => { if (await ev(`!!document.querySelector('.w3-wrist .w3-styles')?.offsetWidth`)) return; const foot = (w) => `[...document.querySelectorAll('.r-low button, .r-menu button')].find(b => b.offsetWidth && b.textContent.trim().startsWith('${w}'))`; if (!await ev(`!!(${foot('Wrist settings')})`)) await press(foot('More')); await press(foot('Wrist settings')); await until(`document.querySelector('.w3-wrist .w3-styles')?.offsetWidth`, 'Wrist settings open'); };

    await page.goto(base + '?wrist=0');
    for (const arm of ['m', 'f']) { await open(THIN, `wrist=1&seed=usual&arm=${arm}`); same(`nothing said, ${arm}`, await now(), { sleeve: 'Short sleeve', color: 'Heather gray', cuff: 'No cuff', hair: 30, words: 'Light' }); same(`nothing said, ${arm}: hair goes unsaid`, await ev(said('hair')), null); }

    await open(THIN, 'wrist=1&seed=usual'); await settings();
    for (const [id, style] of Object.entries(STYLES)) {
      await press(button(`Sleeve: ${style.name}`)); same(`${style.name} is on`, [(await now()).sleeve, await ev(said('shirt'))], [style.name, id]);
      const names = await ev(`[...document.querySelectorAll('.w3-wrist [role="group"][aria-label="Color"] button')].map(b => b.getAttribute('aria-label'))`), cloths = Object.entries(style.cloths);
      same(`${style.name}: colors by name`, names, cloths.map(([, c]) => `Color: ${c.name}`)); if (id !== 'none') same(`${style.name}: five colors or more, no two of one name`, names.length >= 5 && new Set(names).size === names.length, true);
      for (const [cloth, c] of cloths) { await press(button(`Color: ${c.name}`)); same(`${style.name}, ${c.name}`, [(await now()).color, await ev(said('cloth'))], [c.name, cloth]); }
      for (const [cuff, c] of Object.entries(CUFFS)) { await press(button(`Cuff: ${c.said}`)); same(`${style.name}: ${c.said}`, [await ev(`${button(`Cuff: ${c.said}`)}.disabled`), await ev(said('cuff')), (await now()).cuff], style.cuffed ? [false, cuff, c.said] : [true, null, 'No cuff']); }
      await shot(id); console.log(`${style.name}: ${cloths.length} colors`);
    }
    for (const [id, words] of [[THIN, 'Covering the watch'], [THICK, 'Stops at the case']]) { await open(id, 'wrist=1&seed=usual&shirt=dress&cuff=over'); same(`a dress cuff pulled over ${id}`, (await now()).cuff, words); }

    await open(THIN, 'wrist=1&seed=usual&shirt=suit&cloth=glen&cuff=over'); await settings();
    await ev(`document.querySelector('.w3-wrist input[type=range]').focus()`);
    const steps = []; await key('Home', 36); steps.push([(await now()).words, await ev(said('hair'))]); for (let i = 0; i < 11; i++) await key('ArrowRight', 39); steps.push([(await now()).words, await ev(said('hair'))]); await key('End', 35); steps.push([(await now()).words, await ev(said('hair'))]);
    same('the hair slider by the keys', steps, [['None', '0'], ['Medium', '55'], ['Heavy', '100']]);
    const band = `(() => { const on = (g) => { const b = document.querySelector('.w3-wrist [aria-label="' + g + '"] [aria-pressed="true"]'); return b ? b.getAttribute('aria-label') : ''; }; return [on('Wedding band'), on('Band wear')]; })()`, worn = button('Wedding band: Worn');
    await press(button('Wedding band: Rose gold')); same('a band is new until asked', [...await ev(band), await ev(said('wear'))], ['Wedding band: Rose gold', 'Wedding band: New', null]);
    await press(worn); same('a worn band', [...await ev(band), await ev(said('wear'))], ['Wedding band: Rose gold', 'Wedding band: Worn', 'worn']);
    await press(button('Wedding band: None')); same('no band, no wear', await ev(`${worn}.disabled`), true); await press(button('Wedding band: Rose gold'));
    await press(button('Save this arm'));
    await open(THIN, 'wrist=1&ring=gold&wear=worn', false); same('a link to a worn band', await ev(band), ['Wedding band: Yellow gold', 'Wedding band: Worn']);
    await open(THIN, 'wrist=1&ring=gold', false); same('a link with a band and no word of its wear', await ev(band), ['Wedding band: Yellow gold', 'Wedding band: New']);
    await open(THIN, 'wrist=1', false); same('another visit', await now(), { sleeve: 'Suit jacket', color: 'Gray glen check', cuff: 'Covering the watch', hair: 100, words: 'Heavy' });
    await open(THIN, 'wrist=1&seed=usual&hair=wrong&shirt=wrong&cloth=wrong&cuff=wrong'); same('words that mean nothing', [(await now()).sleeve, (await now()).hair], ['Short sleeve', 30]);

    for (const [shirt, sleeve, style, cloth] of OLD) {
      await open(THIN, `wrist=193&from=far&shirt=${shirt}${sleeve ? `&sleeve=${sleeve}` : ''}`); const s = STYLES[style];
      same(`old address ${shirt} ${sleeve}`, await now(), { sleeve: s.name, color: cloth ? s.cloths[cloth].name : '', cuff: s.cuffed ? 'Pushed back' : 'No cuff', hair: 30, words: 'Light' });
    }

    for (const [w, h] of [[390, 844], [360, 640]]) {
      await page.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true }); await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
      await open(THIN, 'wrist=1&seed=usual&shirt=fleece'); const order = await ev(`(() => { const b = [...document.querySelectorAll('.r-low button, .r-menu button')].map(b => b.textContent.trim()); return [b.findIndex(t => t.startsWith('Configure')), b.findIndex(t => t.startsWith('Wrist settings'))]; })()`);
      same(`${w}x${h}: Configure before Wrist settings`, order[0] >= 0 && order[0] < order[1], true);
      await settings(); const box = await ev(`(() => { const p = document.querySelector('.w3-wrist'), b = p.getBoundingClientRect(), row = document.querySelector('.w3-styles .w3-swatches').getBoundingClientRect(), on = document.querySelector('.w3-styles [aria-pressed="true"]').getBoundingClientRect();
        return { high: Math.round(b.height), all: p.scrollHeight <= p.clientHeight + 1, inside: b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight, seen: on.left >= row.left - 1 && on.right <= row.right + 1, low: [...p.querySelectorAll('.w3-choice button, .w3-choice input')].filter(e => e.getBoundingClientRect().height < 44).map(e => e.getAttribute('aria-label')) }; })()`);
      console.log(`${w}x${h}: Wrist settings ${box.high} px high`); same(`${w}x${h}: the settings`, { ...box, high: box.high <= MOST }, { high: true, all: true, inside: true, seen: true, low: [] }); await shot(`phone-${w}`);
    }
    for (const m of page.messages) if (m.kind !== 'warning') reasons.push(`the page said: ${m.text.slice(0, 200)}`);
    console.log(`${checked} things looked at`); return lib.finish(reasons);
  });
});
