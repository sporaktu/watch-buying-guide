#!/usr/bin/env node
// Checks the light on the wrist (docs/watch3d-wrist-view.md, "The light") on the real watch page (headless Chromium):
//   1. every light opens in every scene that offers it, says its name in the address, draws a picture of its own and leaves no error,
//   2. an address opens the light it names, with where it stands, how bright and how warm, and the page writes the same address again,
//   3. N goes to moonlight (NIGHT in wrist-light.js) out of any light in any scene and back to that light as it was left, over a reload too: ?night=1 in the address, with
//      the light to come back to in ?lit=. There the lume glows and the arm is still to be seen; by evening it hardly glows. Evening is a light like the others, ?lit=dusk,
//   4. a new moon is darker than a full one, and that darker than day; words that mean nothing are passed over,
//   5. a light a scene has not got gives way to the room's own,
//   6. a scene opens in its own day, passes over a light it has not got, and has an evening of its own for one that was begun in another scene; night goes with the watch,
//      to another scene and off the wrist, and evening does not leave the wrist,
//   7. the wrist is the same after a look at the watch in the open hand, which has a ring of its own,
//   8. nothing but lume shines without light: under every dark light, and in the night view off the wrist, no part of a watch is far brighter than a white and a
//      polished ball beside it (watch-glow.mjs), on watches whose metal, dial or rehaut brings a small room of its own; and by evening and at blue hour the watch's
//      metal goes down with the light, as the white ball does.
//
//   node tools/light-check.mjs http://127.0.0.1:8000/ [watch ids… | all]      SHOTS=/some/folder: a picture of every light in every scene
// With watch ids (or all of them) only the eighth is checked, on those.

import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { glowing } from './watch-glow.mjs';
const lib = await import(new URL('watch3d-browser.mjs', import.meta.url).href);
const OWN_ROOM = ['tudor-royal-gold', 'patek-6119', 'ug-polerouter', 'tissot-prx-40-quartz', 'land-dweller-40-127334', 'citizen-tsuyosa', 'timex-marlin', 'serpenti-tubogas'];
const WATCH = 'explorer', AT = '&time=10:08:30&date=2026-12-30';

await lib.run(async () => {
  const [url, ...asked] = process.argv.slice(2); if (!url) throw new lib.UsageError('usage: node tools/light-check.mjs <site-url> [watch ids… | all]');
  const base = url.replace(/\/?$/, '/'), { SHOTS } = process.env; if (SHOTS) mkdirSync(SHOTS, { recursive: true });
  return lib.withPage({ width: 1000, height: 800 }, async (page) => {
    const reasons = [], ev = (x) => page.evaluate(x); let checked = 0;
    const same = (what, is, want) => { checked++; if (JSON.stringify(is) !== JSON.stringify(want)) { reasons.push(`${what}: ${JSON.stringify(is)}, not ${JSON.stringify(want)}`); console.log('FAIL', reasons.at(-1)); } };
    const faults = () => page.messages.filter((m) => /error|exception/i.test(m.kind) || /shader|WebGL.*(INVALID|error)|not valid/i.test(m.text)).filter((m) => !/favicon|GPU stall/.test(m.text)).map((m) => m.text.slice(0, 300));
    const said = async (...keys) => ev(`(() => { const q = new URLSearchParams(location.search); return ${JSON.stringify(keys)}.map((k) => q.get(k)); })()`);
    const open = async (words) => {
      await ev(`(() => { try { for (const k of Object.keys(localStorage)) if (k.startsWith('wbm-wrist')) localStorage.removeItem(k); } catch (e) {} })()`);
      await page.goto(`${base}watch/${WATCH}/?wrist=193&seed=usual${words}${AT}`); const s = await page.waitForWatch(); if (!s.ready) throw new Error(`${WATCH} did not show: ${s.why}`);
      for (const t = Date.now(); Date.now() - t < 30000; await lib.sleep(60)) if (await ev(`!!document.querySelector('.w3-lights-keys button[aria-pressed="true"]')`)) break;
      await page.frames(3, 60);
    };
    /** What the Light control shows, whether or not the panel it stands in is open. */
    const now = () => ev(`(() => { const e = document.querySelector('.w3-lights'), on = e.querySelectorAll('.w3-lights-keys button[aria-pressed="true"]');
      return { on: [...on].map((b) => b.title.replace(/ \\(N\\)$/, '')).join(), rows: [...e.querySelectorAll('.w3-lights-row')].filter((r) => !r.hidden).map((r) => [r.querySelector('b').textContent, Number(r.querySelector('input').value)]) }; })()`);
    const offered = () => ev(`[...document.querySelectorAll('.w3-lights-keys button')].filter((b) => !b.hidden).map((b) => b.title.replace(/ \\(N\\)$/, ''))`);
    const press = async (title) => { await ev(`[...document.querySelectorAll('.w3-lights-keys button')].find((b) => b.getAttribute('aria-label') === ${JSON.stringify(`Light: ${title}`)}).click()`); await page.frames(4, 60); await lib.sleep(500); };
    const key = async (k, code) => { await ev(`document.querySelector('#dialStage canvas').focus()`); for (const type of ['rawKeyDown', 'keyUp']) await page.send('Input.dispatchKeyEvent', { type, key: k, code: `Key${k.toUpperCase()}`, windowsVirtualKeyCode: code }); await page.frames(4, 60); await lib.sleep(700); };
    const picture = async (name) => { const shot = await page.screenshot(); if (SHOTS) writeFileSync(`${SHOTS}/${name}.png`, shot); const { px: data, width, height, channels } = lib.readPng(shot); let sum = 0, n = 0; for (let y = 60; y < height - 80; y += 3) for (let x = 0; x < width; x += 3) { const i = (y * width + x) * channels; sum += data[i] + data[i + 1] + data[i + 2]; n += 3; } return { data, channels, width, height, mean: sum / n }; };
    const differs = (a, b) => { let n = 0; for (let i = 0; i < a.data.length; i += a.channels) if (Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]) > 12) n++; return n; };

    const dark = async (watches, LIGHTS) => {
      const lights = [...Object.keys(LIGHTS).filter((id) => LIGHTS[id].dark), 'night']; checked += watches.length * lights.length;
      for (const w of watches) { const found = await glowing(page, base, w, lights); for (const l of lights) { const some = found.filter((f) => f[0] === l).sort((a, b) => b[2] - a[2]); if (!some.length) continue; const whole = some.find((f) => !f[1]), glow = some.filter((f) => f[1]);
        reasons.push(`${w}, ${l}: ${[whole && `its metal keeps ${whole[2]} times as much of its daylight as a white ball beside it`, glow.length && `${glow.length} parts glow, ${glow[0][1]} ${glow[0][2]} times as bright as the brighter ball`].filter(Boolean).join('; ')}`); console.log('FAIL', reasons.at(-1)); }
        if (!found.length) console.log(`${w}: it goes down with the light, and nothing but its lume shines in the dark`); }
    };
    const done = () => { same('no error in all of it', faults(), []); console.log(reasons.length ? `${reasons.length} of ${checked} failed` : `all ${checked} hold`); return reasons.length ? 1 : 0; };

    await page.goto(base);
    const { LIGHTS, NIGHT } = await import(new URL('../site/watch3d/kit/wrist-light.js', import.meta.url).href), nameOf = Object.fromEntries(Object.entries(LIGHTS).map(([id, l]) => [l.said, id]));
    const named = (id) => (id === 'day' || id === NIGHT ? null : id);      // those two are in the address as nothing and as night=1
    const state = async () => [...await said('lit', 'night'), (await now()).on], words = (id, under = 'day') => [named(id === NIGHT ? under : id), id === NIGHT ? '1' : null, LIGHTS[id].said], n = () => key('n', 78);
    /** How many dots of the picture are as blue as this watch's lume when it glows. */
    const glow = (p) => { let k = 0; for (let i = 60 * p.width * p.channels; i < (p.height - 80) * p.width * p.channels; i += p.channels) if (p.data[i + 2] > 120 && p.data[i + 2] > p.data[i] + 50) k++; return k; };      // the page's own buttons are above and below
    if (asked.length) { await dark(asked[0] === 'all' ? readdirSync(new URL('../site/watch3d/watches/', import.meta.url), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name) : asked, LIGHTS); return done(); }
    const scenes = await (async () => { await open(''); return ev(`import(${JSON.stringify(`${base}watch3d/kit/wrist.js`)}).then((m) => Object.fromEntries(Object.entries(m.SCENES).map(([id, s]) => [id, { lights: s.lights, own: s.own || null }])))`); })();
    for (const [scene, { lights, own }] of Object.entries(scenes)) {      // own: the two of its lights that stand for day and evening, in a scene that is always under one of them
      await open(`&scene=${scene}`); const list = await offered(); same(`${scene}: the lights offered`, list.map((s) => nameOf[s]).sort(), [...(own ? [] : ['day', 'dusk']), ...lights].sort());
      const seen = [], mean = {}, blue = {}; let last = own[0];
      for (const title of list) {
        const id = nameOf[title]; await press(title);
        same(`${scene}, ${title}: the address and the control`, await state(), words(id, last)); last = id;
        const p = await picture(`${scene}-${id}`); mean[id] = p.mean; blue[id] = glow(p); for (const o of seen) same(`${scene}: ${title} is not ${o.title}`, differs(p, o.p) > 2000, true); seen.push({ title, p });
        same(`${scene}, ${title}: no error`, faults(), []);
      }
      same(`${scene}: new moon, full moon or blue hour, day, from dark to light`, [mean.dark < (mean.moon ?? mean.blue), (mean.moon ?? mean.blue) < mean[own ? own[0] : 'day']], [true, true]);
      same(`${scene}: the lume glows by the light of N (${blue[NIGHT]} dots)`, [LIGHTS[NIGHT].lume > 0.6, blue[NIGHT] > 90], [true, true]); if (own[1] === 'dusk') same(`${scene}: and hardly by evening (${blue.dusk})`, [LIGHTS.dusk.lume < 0.1, blue.dusk < blue[NIGHT] / 3], [true, true]);      // a garden at blue hour is as blue itself

      console.log(`${scene}: ${list.length} lights, how light the picture is: ${list.map((s) => `${nameOf[s]} ${mean[nameOf[s]].toFixed(0)}`).join(', ')}`);
    }

    const offers = new Set(Object.values(scenes).flatMap((x) => x.lights));      // a light no scene offers has no words in the address
    for (const [id, l] of Object.entries(LIGHTS)) {
      if (!l.key || !offers.has(id)) continue; const asked = { lit: id, ...(l.moves === 'since' ? { sun: '90' } : l.moves ? { sun: '33,-50' } : {}), bright: '-20', warm: '35' }, words_ = Object.entries(asked).map(([k, v]) => `&${k}=${v}`).join('');
      await open(`&scene=studio${words_}`); same(`${words_}: written again`, await said('lit', 'night', 'sun', 'bright', 'warm'), [named(id), id === NIGHT ? '1' : null, asked.sun || null, '-20', '35']);
      const rows = Object.fromEntries((await now()).rows.map(([n, v]) => [n.replace(/^(Sun|Moon|Lamp|Window)/, 'It'), v]));
      same(`${words_}: on the sliders`, rows, { ...(l.moves === 'since' ? { 'In the dark for': 90 } : l.moves === 'way' ? { 'It, which way': -50 } : l.moves ? { 'It, how high': 33, 'It, which way': -50 } : {}), Brightness: -20, Warmth: 35 });
    }
    await open('&scene=beach'); same('nothing said: day', [...await said('lit', 'night'), (await now()).on], [null, null, LIGHTS.day.said]);
    await open('&scene=beach&night=1'); same('?night=1: moonlight', await state(), words(NIGHT)); await n(); same('N out of it: day', await state(), words('day')); await n(); same('N: moonlight', await state(), words(NIGHT));
    await open('&scene=beach&lit=dusk'); same('?lit=dusk: evening', await state(), words('dusk')); await n(); same('N out of evening', await state(), words(NIGHT, 'dusk'));
    await open('&scene=beach&lit=dusk&night=1'); same('the same address again', await state(), words(NIGHT, 'dusk')); await n(); same('N: evening again', await state(), words('dusk'));
    await open('&scene=studio&lit=golden&sun=25,-60&bright=10'); await n(); same('N out of a light that was moved', [...await state(), ...await said('sun', 'bright')], [...words(NIGHT, 'golden'), null, null]);
    await n(); same('N: that light as it was left', [...await state(), ...await said('sun', 'bright')], [...words('golden'), '25,-60', '10']);
    await open('&scene=studio&lit=dark'); await n(); same('N out of a new moon', await state(), words(NIGHT, 'dark')); await n(); same('N: the new moon again', await state(), words('dark'));
    const scene = async (id) => { await ev(`document.querySelector('[data-scene="${id}"]').click()`); await lib.sleep(1500); await page.frames(4, 60); }, w = async (worn) => { await key('w', 87); for (let t = 0; t < 40 && (await ev(`!!document.querySelector('.r-low [data-id="wrist-set"]')?.offsetWidth`)) !== worn; t++) await lib.sleep(150); await lib.sleep(600); };
    await open('&scene=kyoto&lit=dusk'); await scene('garden'); same('evening, in the garden', await state(), words(scenes.garden.own[1])); await n(); await scene('office'); same('night, in the office', await state(), words(NIGHT, scenes.garden.own[1]));
    await open('&scene=kyoto&lit=dusk'); await w(false); same('evening, off the wrist: by day', await said('night'), [null]); await w(true); same('and evening again on it', await state(), words('dusk'));
    await n(); await w(false); same('night, off the wrist: night', await said('night'), ['1']); await w(true); same('and night again on it', await state(), words(NIGHT, 'dusk'));
    await w(false); await n(); same('N off the wrist: day', await said('night'), [null]); await w(true); same('and the light before the night on it', await state(), words('dusk'));
    await open('&scene=studio&lit=wrong&sun=wrong&bright=wrong&warm=wrong'); same('words that mean nothing', [...await said('lit', 'sun', 'bright', 'warm'), (await now()).on], [null, null, null, null, LIGHTS.day.said]);
    const [other, lacks] = Object.entries(scenes).filter(([, s]) => !s.own).map(([s, { lights: l }]) => [s, scenes.studio.lights.find((x) => !l.includes(x))]).find(([, x]) => x) || [];
    if (other) { await open(`&scene=${other}&lit=${lacks}`); same(`${lacks} in ${other}`, [...await said('lit'), (await now()).on], [null, LIGHTS.day.said]); }
    for (const [scene, { own, lights }] of Object.entries(scenes)) {      // a scene with a day and an evening of its own
      const day = LIGHTS[own[0]].said, on = async () => (await now()).on;
      await open(`&scene=${scene}`); same(`${scene}, nothing said`, await on(), day); await n(); same(`${scene}, N`, await on(), LIGHTS[NIGHT].said); await n(); same(`${scene}, N again`, await on(), day);
      await open(`&scene=${scene}&night=1`); same(`${scene}, ?night=1`, await on(), LIGHTS[NIGHT].said);
      const no = scenes.studio.lights.find((x) => !lights.includes(x)); if (no) { await open(`&scene=${scene}&lit=${no}`); same(`${no} in ${scene}`, await on(), day); }
    }
    await open('&scene=studio&ring=gold'); const stop = async (id) => { await ev(`[...document.querySelectorAll('#roomCamera .sm-tile')].find((b) => b.textContent.trim() === ${JSON.stringify(id)}).click()`); await lib.sleep(2500); await page.frames(4, 60); };
    await stop('In hand'); await stop('Wearer'); const once = await picture('ring-1'); await open('&scene=studio&ring=gold'); await stop('Wearer'); same('the wrist after the open hand is as it was', differs(once, await picture('ring-2')) < 60, true);
    await dark(OWN_ROOM, LIGHTS); return done();
  });
});
