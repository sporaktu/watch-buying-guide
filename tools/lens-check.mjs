#!/usr/bin/env node
// Checks what a domed crystal does to hard light (docs/watch3d-wrist-view.md, "The crystal as a lens"), with the stage put on an empty page (headless Chromium):
//   1. a flat crystal has none of it, in any light: the Explorer's shaders stay as they are,
//   2. the Farer Resolute III has it in the sun: part of the dial in shade and the rest at full light, moving as the sun moves,
//   3. one pattern for each lamp that is hard enough: one in the sun, two under the desk lamp, three in the office; none under cloud,
//   4. going back to day leaves no trace: the same picture to the pixel as before,
//   5. the watches that write shader text of their own, and those whose crystal is not round, take it without an error.
//
//   node tools/lens-check.mjs http://127.0.0.1:8000/ [watch ids… | all]      SHOTS=/some/folder: a picture of every watch in the sun
// With watch ids (or all of them) only those are opened in the sun, and each is listed with what its crystal does.

import { mkdirSync, writeFileSync, readdirSync } from 'node:fs';
const lib = await import(new URL('watch3d-browser.mjs', import.meta.url).href);
const FLAT = 'explorer', DOMED = 'farer-resolute-iii', OTHERS = ['horage-supersede-dual-time', 'horage-supersede', 'jlc-reverso-small', 'patek-6119', 'timex-marlin', 'cartier-tank-16-5', 'cartier-tank-24-4', 'serpenti-tubogas'];

await lib.run(async () => {
  const [url, ...asked] = process.argv.slice(2); if (!url) throw new lib.UsageError('usage: node tools/lens-check.mjs <site-url> [watch ids… | all]');
  const base = url.replace(/\/?$/, '/'), { SHOTS } = process.env; if (SHOTS) mkdirSync(SHOTS, { recursive: true });
  const ids = asked[0] === 'all' ? readdirSync(new URL('../site/watch3d/watches/', import.meta.url), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name) : asked;
  return lib.withPage({ width: 900, height: 700 }, async (page) => {
    const reasons = [], ev = (x) => page.evaluate(x); let checked = 0;
    const holds = (what, ok, saw = '') => { checked++; if (!ok) { reasons.push(what); console.log('FAIL', what, saw === '' ? '' : JSON.stringify(saw)); } };
    const faults = () => page.messages.filter((m) => /error|exception/i.test(m.kind) || /shader|WebGL.*(INVALID|error)|not valid/i.test(m.text)).filter((m) => !/favicon|GPU stall/.test(m.text)).map((m) => m.text.slice(0, 300));
    const open = async (watch) => {
      await page.goto(`${base}watch3d/kit/wrist-light.js`);      // an address with nothing of its own on it
      const said = await ev(`(async () => {
        for (const k of Object.keys(localStorage)) localStorage.removeItem(k);
        document.head.innerHTML = '<style>html,body{margin:0;height:100%;background:#e9e6e0;overflow:hidden}#s{position:fixed;inset:0}#s canvas{width:100%!important;height:100%!important;display:block}#s>:not(canvas){display:none!important}</style>'; document.body.innerHTML = '<div id="s"></div>';
        const T = await import('/watch3d/vendor/three.module.js'), add = T.Object3D.prototype.add;      // the stage hands out no scene: it is the one a lamp is put in
        T.Object3D.prototype.add = function (...all) { if (this.isScene && all.some((o) => o && o.isDirectionalLight)) window.SCENE = this; return add.apply(this, all); };
        const { mount } = await import('/watch3d/kit/stage.js');
        window.long = () => { const all = new Set(); SCENE.traverse((o) => [].concat(o.material || []).forEach((m) => { if (m.defines && 'DOME_LENS' in m.defines) all.add(m); })); return all; };
        try { window.H = await mount(document.getElementById('s'), { watch: ${JSON.stringify(watch)}, time: '10:08:30', date: '2026-12-30' }); await H.setWrist(true); await H.setWristLook({ scene: 'studio' }); return ''; } catch (e) { return String(e && e.stack || e); }
      })()`);
      if (said) throw new Error(`${watch} did not open: ${said}`);
      await page.frames(4, 60);
    };
    const look = async (l) => { await ev(`H.setWristLook(${JSON.stringify(l)})`); await page.frames(4, 60); await lib.sleep(250); return ev(`({ dome: H.wrist.dome, long: long().size })`); };
    const picture = async (name) => { const shot = await page.screenshot(); if (SHOTS && name) writeFileSync(`${SHOTS}/${name}.png`, shot); return lib.readPng(shot); };
    const apart = (a, b) => { let any = 0, darker = 0, most = 0; const { px: p, channels: c } = a, q = b.px; for (let i = 0; i < p.length; i += c) { const d = p[i] + p[i + 1] + p[i + 2] - q[i] - q[i + 1] - q[i + 2]; if (d) any++; most = Math.max(most, Math.abs(d)); if (d < -60) darker++; } return { any, most, darker }; };
    /** The same picture with the lens taken out of the shaders. */
    const without = async () => { await ev(`(() => { for (const m of long()) { m.defines = { ...m.defines }; delete m.defines.DOME_LENS; m.needsUpdate = true; } })()`); await look({ bright: 5 }); await look({ bright: 'usual' }); return picture(); };      // the stage draws again only when something moved

    if (ids.length) {
      for (const id of ids) {
        const before = faults().length; await open(id); const { dome, long } = await look({ lit: 'sun', sun: null }); if (SHOTS) await picture(id);
        holds(`${id}: no error`, faults().length === before, faults().slice(before)); holds(`${id}: the shaders have it only under a dome`, (long > 0) === !!dome, { long, dome });
        console.log(`${id}: ${dome ? `falls ${dome.drop.toFixed(2)} mm${dome.round ? '' : ', not round'}, sun ${dome.lamps[0] ? `${dome.lamps[0].high} degrees over the dial, leaves ${dome.lamps[0].least} to ${dome.lamps[0].most}` : 'too low for the dial'}` : 'flat'}`);
      }
    } else {
      await open(FLAT); for (const lit of ['sun', 'desk', 'golden']) { const s = await look({ lit, sun: null }); holds(`${FLAT}, ${lit}: none of it`, s.dome === null && s.long === 0, s); }

      await open(DOMED); const day = await picture(), s0 = await ev('long().size'); holds(`${DOMED}, day: none of it`, s0 === 0, s0);
      const sun = await look({ lit: 'sun', sun: null }), [a, ...rest] = sun.dome ? sun.dome.lamps : [];
      holds(`${DOMED}, sun: one pattern, part shade and part full light`, !!a && rest.every((x) => !x) && a.least < 0.35 && a.most > 0.9 && a.most < 1.8 && sun.long > 3, sun);
      const lit = await picture(`${DOMED}-sun`), bare = await without(), d = apart(lit, bare); holds(`${DOMED}, sun: seen in the picture as shade on the dial`, d.darker > 3000, d);
      await look({ lit: 'overcast' }); const turned = await look({ lit: 'sun', sun: '52,20' }), b = turned.dome && turned.dome.lamps[0];
      holds(`${DOMED}: turns and rises with the sun`, !!a && !!b && Math.abs(a.way - b.way) > 25 && b.high > a.high + 5 && b.least > a.least, { a, b });
      for (const [l, n] of [['desk', 2], ['office', 3], ['golden', 1], ['overcast', 0], ['shade', 0]]) { const s = await look({ lit: l, sun: null }), seen = s.dome && s.long ? s.dome.lamps.filter(Boolean).length : 0; holds(`${DOMED}, ${l}: ${n} lamps with a pattern`, seen === n, s); }
      const back = await look({ lit: 'day' }), again = apart(await picture(), day); holds(`${DOMED}, day again: the shaders and the picture as before`, back.long === 0 && again.any <= 40 && again.most <= 4, { long: back.long, ...again });      // this watch's own noise: up to 14 points by 3 levels with no lens in between

      for (const id of OTHERS) { await open(id); const s = await look({ lit: 'sun', sun: null }); await picture(`${id}-sun`); holds(`${id}, sun: has it`, !!s.dome && s.long > 0, s); }
      holds('no error in all of it', faults().length === 0, faults());
    }
    console.log(reasons.length ? `${reasons.length} of ${checked} failed` : `all ${checked} hold`); return reasons.length ? 1 : 0;
  });
});
