#!/usr/bin/env node
// Checks what a domed crystal does to hard light (docs/watch3d-wrist-view.md, "The crystal as a lens"), with the stage put on an empty page (headless Chromium):
//   1. a flat crystal has none of it, in any light: the Explorer's shaders stay as they are,
//   2. the Farer Resolute III has it in the sun: part of the dial in shade and the rest at full light, moving as the sun moves,
//   3. in every light of every place the crystal bends what lights the dial there and nothing else: one pattern for each lamp or window with a width, none where the
//      light comes from the whole sky or from under the dial, and never a trace of it under a flat crystal,
//   4. going to a light without it and back leaves no trace: the same picture as before,
//   5. the edge of the lit disc is a circle at every height of the light, as the rim that throws it is round and level: only its place on the dial changes,
//   6. on a running clock, where the table is made in slices after the picture, it comes in by itself and is the same,
//   7. a date magnifier on a flat glass throws light of its own: a bright patch and a dark edge near where the light comes down through it, the rest of the dial as it is under plain
//      glass, and never more light than fell on the lens,
//   8. the watches that write shader text of their own, and those whose crystal is not round, take it without an error,
//   9. in the watch-only view the stage's own lamp has it under a dome, in the jewel box and in the real room, and nowhere else: not under a flat glass, with or without a magnifier,
//      not in the classic light and not at night.
//
//   node tools/lens-check.mjs http://127.0.0.1:8000/ [watch ids… | all]      SHOTS=/some/folder: a picture of every watch in the sun
// With watch ids (or all of them) only those are opened in the sun, each is listed with what its crystal does, and none may let out more light than it takes in.

import { mkdirSync, writeFileSync, readdirSync } from 'node:fs';
const lib = await import(new URL('watch3d-browser.mjs', import.meta.url).href), { standIn } = await import(new URL('watch3d-built.mjs', import.meta.url).href);
const FLAT = 'explorer', DOMED = 'farer-resolute-iii', MAGNIFIED = 'datejust-41-126300', OTHERS = ['horage-supersede-dual-time', 'horage-supersede', 'jlc-reverso-small', 'patek-6119', 'timex-marlin', 'cartier-tank-16-5', 'cartier-tank-24-4', 'serpenti-tubogas', 'hamilton-cushion-34', 'hamilton-cushion-30'];

await lib.run(async () => {
  const [url, ...asked] = process.argv.slice(2); if (!url) throw new lib.UsageError('usage: node tools/lens-check.mjs <site-url> [watch ids… | all]');
  const base = url.replace(/\/?$/, '/'), { SHOTS } = process.env; if (SHOTS) mkdirSync(SHOTS, { recursive: true });
  const ids = asked[0] === 'all' ? readdirSync(new URL('../site/watch3d/watches/', import.meta.url), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name) : asked;
  return lib.withPage({ width: 900, height: 700 }, async (page) => {
    const reasons = [], ev = (x) => page.evaluate(x); let checked = 0; await standIn(page, base);
    const holds = (what, ok, saw = '') => { checked++; if (!ok) { reasons.push(what); console.log('FAIL', what, saw === '' ? '' : JSON.stringify(saw)); } };
    const faults = () => page.messages.filter((m) => /error|exception/i.test(m.kind) || /shader|WebGL.*(INVALID|error)|not valid/i.test(m.text)).filter((m) => !/favicon|GPU stall/.test(m.text)).map((m) => m.text.slice(0, 300));
    const open = async (watch, { light = '', running = false } = {}) => {
      await page.goto(`${base}blank`);
      const said = await ev(`(async () => {
        for (const k of Object.keys(localStorage)) localStorage.removeItem(k);
        document.head.innerHTML = '<style>html,body{margin:0;height:100%;background:#e9e6e0;overflow:hidden}#s{position:fixed;inset:0}#s canvas{width:100%!important;height:100%!important;display:block}#s>:not(canvas){display:none!important}</style>'; document.body.innerHTML = '<div id="s"></div>';
        const T = await import('/watch3d/vendor/three.module.js'), add = T.Object3D.prototype.add;      // the stage hands out no scene: it is the one a lamp is put in
        T.Object3D.prototype.add = function (...all) { if (this.isScene && all.some((o) => o && o.isDirectionalLight)) { window.SCENE = this; this.onBeforeRender = (r, s, c) => { window.CAMERA = c; }; } return add.apply(this, all); };
        const { mount } = await import('/watch3d/kit/stage.js');
        window.long = () => { const all = new Set(); SCENE.traverse((o) => [].concat(o.material || []).forEach((m) => { if (m.defines && 'DOME_LENS' in m.defines) all.add(m); })); return all; };
        try { window.H = await mount(document.getElementById('s'), { watch: ${JSON.stringify(watch)}, ${running ? '' : "time: '10:08:30', date: '2026-12-30', "}wristLook: { seed: 'usual' }${light && `, light: '${light}'`} }); ${light ? '' : `await H.setWrist(true); await H.setWristLook({ scene: 'studio' });`} return ''; } catch (e) { return String(e && e.stack || e); }
      })()`);
      if (said) throw new Error(`${watch} did not open: ${said}`);
      await page.frames(4, 60);
    };
    const look = async (l) => { await ev(`H.setWristLook(${JSON.stringify(l)})`); for (const t = Date.now(); l.scene && Date.now() - t < 20000 && await ev(`H.wrist.scene !== ${JSON.stringify(l.scene)}`); await lib.sleep(60)) ;      // a scene with something in the hand comes when that has come
      await page.frames(4, 60); await lib.sleep(250); for (const t = Date.now(); Date.now() - t < 15000 && await ev(`!!(H.wrist.dome && H.wrist.dome.lamps.some(Boolean) && !H.wrist.dome.on)`); await lib.sleep(60)); /* its shaders are made in the background */ await page.frames(3, 60); return ev(`({ dome: H.wrist.dome, long: long().size })`); };
    /** The lit disc's edge under this watch's own crystal, with the light at some heights: the circle nearest to it, and how far off that it runs. In mm; null for a crystal that is not round. */
    const circles = () => ev(`(async () => {
      const K = await import('/watch3d/kit/dome.js'); let g = null; SCENE.traverse((o) => { if (!g && o.isGroup && /^(case|dial|head)/.test(o.name)) g = o; }); while (g && g.parent && !g.parent.isScene) g = g.parent;
      const c = g && K.read(g); if (!c || !c.round || c.flat) return null; const all = [];
      const rim = (c.low(c.corner - 0.3, 0) - c.low(c.corner - 0.1, 0)) / 0.2; if (rim > 0.42) return { rim: +rim.toFixed(2) };      // a dome that is this steep right up to its rim bends the edge itself: no circle, and rightly so
      for (const high of [20, 30, 45, 65]) {
        const { n, data } = K.trace(c, high, 0.5), W = K.WIDE * c.R, at = (x, y) => { const u = Math.max(0, Math.min(n - 2, (x + W) / 2 / W * n - 0.5)), v = Math.max(0, Math.min(n - 2, (y + W) / 2 / W * n - 0.5)), i = u | 0, j = v | 0, s = u - i, t = v - j; return (data[j * n + i] * (1 - s) + data[j * n + i + 1] * s) * (1 - t) + (data[(j + 1) * n + i] * (1 - s) + data[(j + 1) * n + i + 1] * s) * t; };
        let mid = 0, R = 0, seen = 0, spots = [], best = [0, 0]; for (let x = c.R * 0.3; x < c.W; x += 0.02) { const f = at(x - 0.12, 0) - at(x + 0.12, 0); if (f > best[0]) best = [f, x]; } R = c.W - 0.4; mid = best[1] - R;
        for (let turn = 0; turn < 6; turn++) {
          const near = [1, 1, 0.7, 0.5, 0.35, 0.35][turn]; spots = []; for (let a = -80; a <= 80; a += 2) { const C = Math.cos(a * Math.PI / 180), S = Math.sin(a * Math.PI / 180); let b = [0, 0]; for (let r = R - near; r < R + near; r += 0.02) { const f = at(mid + (r - 0.12) * C, (r - 0.12) * S) - at(mid + (r + 0.12) * C, (r + 0.12) * S); if (f > 0.3 && f * (1 - 0.8 * Math.abs(r - R) / near) > b[0]) b = [f * (1 - 0.8 * Math.abs(r - R) / near), r]; } const x = mid + b[1] * C, y = b[1] * S; if (b[0] > 0 && Math.hypot(x, y) < c.W - 0.1) spots.push([x, y]); }
          if (turn === 1) seen = spots.length; if (spots.length < 12 || spots.length < 0.7 * seen) { spots = []; break; }      // looked for closer to the circle each time, as a second arc may run beside it; one that is no circle loses its spots on the way
          let sx = 0, sxx = 0, sz = 0, sxz = 0; for (const [x, y] of spots) { const z = x * x + y * y; sx += x; sxx += x * x; sz += z; sxz += x * z; } const m = spots.length, b = (m * sxz - sx * sz) / (m * sxx - sx * sx); mid = b / 2; R = Math.sqrt((sz - b * sx) / m + mid * mid);
        }
        all.push(spots.length < 12 ? { high, none: true } : { high, R: +R.toFixed(2), pushed: +(-mid).toFixed(2), off: +(spots.reduce((s, [x, y]) => s + Math.abs(Math.hypot(x - mid, y) - R), 0) / spots.length).toFixed(3) });
      }
      return all;
    })()`);
    /** What the magnifier does at some heights of the light: how bright and how dark it gets near where the light comes down through it, how much of the dial elsewhere is not even, and all light on the dial against what plain glass lets through. */
    const patches = () => ev(`(async () => {
      const K = await import('/watch3d/kit/dome.js'); let g = null; SCENE.traverse((o) => { if (!g && o.isGroup && /^(case|dial|head)/.test(o.name)) g = o; }); while (g && g.parent && !g.parent.isScene) g = g.parent;
      const c = g && K.read(g); if (!c || !c.lens) return null; const all = [];
      for (const high of [25, 40, 60]) for (const turn of [0, 2]) {
        const { n, data } = K.trace(c, high, 0.5, turn), W = K.WIDE * c.R, cell = 2 * W / n, deep = c.top(0, 0) - c.dial, way = deep * Math.tan((90 - high) * Math.PI / 180);
        const lx = c.lens.x * Math.cos(turn) + c.lens.y * Math.sin(turn), ly = -c.lens.x * Math.sin(turn) + c.lens.y * Math.cos(turn); let near = [9, 0], far = 0, plain = 0, sum = 0, even = 0;
        for (let i = 0; i < n * n; i++) { const x = (i % n + 0.5) * cell - W, y = (Math.floor(i / n) + 0.5) * cell - W, r = Math.hypot(x, y); if (r > 0.85 * c.W) continue; const v = data[i], d = Math.hypot(x - lx + Math.min(way, 6), y - ly); sum += v; even++; if (d < c.lens.reach + 1.5) { near[0] = Math.min(near[0], v); near[1] = Math.max(near[1], v); } else if (d > c.lens.reach + 6 && x < 0.3 * c.W) { plain++; if (Math.abs(v - 1) > 0.06) far++; } }
        all.push({ high, turn, dark: +near[0].toFixed(2), bright: +near[1].toFixed(2), elsewhere: +(far / plain).toFixed(4), light: +(sum / even).toFixed(3) });
      }
      return all;
    })()`);
    const round = (id, all, drop) => { if (all && all.rim) { console.log(`${id}: its dome falls ${all.rim} in 1 at the rim, too steep for a circle`); return []; } const seen = (all || []).filter((e) => !e.none), R = seen.map((e) => e.R); holds(`${id}: the lit disc's edge is a circle, of nearly one size at every height`, seen.every((e) => e.off < 0.1) && (!R.length || Math.max(...R) - Math.min(...R) < 0.5 + 0.35 * drop), all); return seen; };
    const picture = async (name) => { const shot = await page.screenshot(); if (SHOTS && name) writeFileSync(`${SHOTS}/${name}.png`, shot); return lib.readPng(shot); };
    /** How much light the crystal leaves on the dial for what falls on it, with the light at some heights: 1 is all of it, and it can never be more. */
    const given = () => ev(`(async () => {
      const K = await import('/watch3d/kit/dome.js'); let g = null; SCENE.traverse((o) => { if (!g && o.isGroup && /^(case|dial|head)/.test(o.name)) g = o; }); while (g && g.parent && !g.parent.isScene) g = g.parent;
      const c = g && K.read(g); if (!c) return null; let area = 0; const s = 0.1; for (let x = -c.R; x < c.R; x += s) for (let y = -c.R; y < c.R; y += s) if (c.top(x, y) > -100) area += s * s;
      return [20, 30, 45, 65].map((high) => { const { n, data } = K.trace(c, high, 0.5), w = 2 * K.WIDE * c.R / n, wall = c.round ? 2 * c.R * Math.max(0, c.edge - c.bezel) / Math.tan(high * Math.PI / 180) : 0; let sum = 0; for (const v of data) sum += v; if (c.lens) return null; return +(sum * w * w / (area + wall)).toFixed(3); }).filter((v) => v !== null);
    })()`);
    const apart = (a, b) => { let any = 0, darker = 0, most = 0; const { px: p, channels: c } = a, q = b.px; for (let i = 0; i < p.length; i += c) { const d = p[i] + p[i + 1] + p[i + 2] - q[i] - q[i + 1] - q[i + 2]; if (d) any++; most = Math.max(most, Math.abs(d)); if (d < -60) darker++; } return { any, most, darker }; };
    /** A picture that two freshly drawn frames agree on: a single one can have lost a part (watch3d-browser.mjs), and two pictures are laid over each other here. The stage draws again only when something moved. */
    const steady = async (name) => { const shot = await lib.steadyShot(page, async () => { await look({ bright: 5 }); await look({ bright: 'usual' }); }, { alike: 2, label: name || 'picture' }); if (SHOTS && name) writeFileSync(`${SHOTS}/${name}.png`, shot); return lib.readPng(shot); };
    /** The same picture with the lens taken out of the shaders. */
    const without = async () => { await ev(`(() => { for (const m of long()) { m.defines = { ...m.defines }; delete m.defines.DOME_LENS; m.needsUpdate = true; } })()`); return steady(); };

    /** What lies under the glass by the middles of its faces, and does not have the lens: names. */
    const missed = () => ev(`(async () => {
      const K = await import('/watch3d/kit/dome.js'), T = await import('/watch3d/vendor/three.module.js'); let g = null; SCENE.traverse((o) => { if (!g && o.isGroup && /^(case|dial|head)/.test(o.name)) g = o; }); while (g && g.parent && !g.parent.isScene) g = g.parent;
      const c = g && K.read(g), has = long(), out = new Set(); if (!c) return []; g.updateMatrixWorld(true); const inv = new T.Matrix4().copy(g.matrixWorld).invert(), m4 = new T.Matrix4(), v = new T.Vector3(), w = new T.Vector3();
      const clear = (o) => { const m = [].concat(o.material || [])[0]; let named = false; for (let n = o; n && n !== g; n = n.parent) named ||= /crystal|glass|lens/i.test(n.name); return named && !!m && (m.transparent || m.transmission > 0); };      // the glass itself
      g.traverse((o) => {
        if (!o.isMesh || !o.geometry.attributes.position || clear(o)) return; const all = [].concat(o.material || []).filter((m) => m.isMeshStandardMaterial); if (!all.length || all.every((m) => has.has(m))) return;
        const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count; m4.multiplyMatrices(inv, o.matrixWorld);
        for (let i = 0; i + 2 < n; i += 3) { v.set(0, 0, 0); for (let k = 0; k < 3; k++) v.add(w.fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k)); v.divideScalar(3).applyMatrix4(m4); if (v.z > c.dial - 0.5 && v.z < c.high && Math.hypot(v.x, v.y) < c.W && (c.round || c.low(v.x, v.y) > -100)) { out.add(o.name || 'a part without a name'); break; } }
      });
      return [...out];
    })()`);
    /** Of the points of the picture that the lens changes, how many show nothing under the glass: seen through none of it, at any height between the dial and its top. */
    const beside = async (a, b) => {
      const spots = [], { px: p, channels: c, width } = a; for (let i = 0, k = 0; i < p.length; i += c, k++) if (k % 3 === 0 && Math.abs(p[i] - b.px[i]) + Math.abs(p[i + 1] - b.px[i + 1]) + Math.abs(p[i + 2] - b.px[i + 2]) > 12) spots.push(k % width, Math.floor(k / width));
      return ev(`(async () => {
        const K = await import('/watch3d/kit/dome.js'), T = await import('/watch3d/vendor/three.module.js'); let g = null; SCENE.traverse((o) => { if (!g && o.isGroup && /^(case|dial|head)/.test(o.name)) g = o; }); while (g && g.parent && !g.parent.isScene) g = g.parent;
        const c = K.read(g), spots = ${JSON.stringify(spots)}, inv = new T.Matrix4().copy(g.matrixWorld).invert(), eye = new T.Vector3().setFromMatrixPosition(CAMERA.matrixWorld).applyMatrix4(inv), v = new T.Vector3(); let out = 0;
        const under = (x, y) => [[0, 0], [0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35]].some(([a, b]) => (c.round ? Math.hypot(x + a, y + b) < c.W : c.low(x + a, y + b) > -100));
        for (let i = 0; i < spots.length; i += 2) { v.set((spots[i] + 0.5) / innerWidth * 2 - 1, 1 - (spots[i + 1] + 0.5) / innerHeight * 2, 0.5).unproject(CAMERA).applyMatrix4(inv).sub(eye); let any = false; for (let k = 0; k <= 8 && !any; k++) { const t = (c.dial + (c.high - c.dial) * k / 8 - eye.z) / v.z; any = under(eye.x + v.x * t, eye.y + v.y * t); } if (!any) out++; }
        return { changed: spots.length / 2, out };
      })()`);
    };

    if (ids.length) {
      for (const id of ids) {
        const before = faults().length; await open(id); const { dome, long } = await look({ lit: 'sun', sun: null }); if (SHOTS) await picture(id);
        holds(`${id}: no error`, faults().length === before, faults().slice(before)); holds(`${id}: the shaders have it only under a dome or a magnifier`, (long > 0) === !!dome, { long, dome });
        const named = await ev(`(() => { let any = false; SCENE.traverse((o) => { if (o.isMesh && /cyclops|lens/i.test(o.name) && !/shade|magnified/i.test(o.name)) any = true; }); return any; })()`); holds(`${id}: its magnifier is known`, named === !!(dome && dome.magnifier), { named, dome });
        const share = dome ? await given() : null; if (share) holds(`${id}: no more light comes out of the crystal than goes in`, share.every((v) => v < 1.04), share);
        const left = dome ? await missed() : []; holds(`${id}: all that lies under the glass has it`, left.length === 0, left);
        if (dome && !dome.round) { const b = await beside(await steady(), await without()); holds(`${id}: changes nothing beside the glass`, b.changed > 300 && b.out < 0.02 * b.changed, b); }
        const edge = dome && dome.round && !dome.flat ? round(id, await circles(), dome.drop) : [];
        console.log(`${id}: ${dome && dome.flat ? `flat, with a magnifier${dome.lamps[0] ? `, which leaves ${dome.lamps[0].least} to ${dome.lamps[0].most}` : ''}` : dome ? `falls ${dome.drop.toFixed(2)} mm${dome.round ? '' : ', not round'}, sun ${dome.lamps[0] ? `${dome.lamps[0].high} degrees over the dial, leaves ${dome.lamps[0].least} to ${dome.lamps[0].most}` : 'too low for the dial'}` : 'flat'}${edge.length ? `; its edge a circle of ${edge.map((e) => `${e.R} (off ${e.off}) at ${e.high}`).join(', ')} degrees` : ''}`);
      }
    } else {
      const { SCENES } = await import(new URL('../site/watch3d/kit/wrist.js', import.meta.url).href), { resolve } = await import(new URL('../site/watch3d/kit/wrist-light.js', import.meta.url).href), places = Object.entries(SCENES).flatMap(([scene, { lights }]) => lights.map((lit) => [scene, lit]));
      await open(FLAT); for (const [scene, lit] of places) { const s = await look({ scene, lit, sun: null }); holds(`${FLAT}, ${scene}, ${lit}: none of it`, s.dome === null && s.long === 0, s); }

      await open(DOMED); const day = (await look({ lit: 'day' }), await picture());
      const sun = await look({ lit: 'sun', sun: null }), [a, ...rest] = sun.dome ? sun.dome.lamps : [];
      holds(`${DOMED}, sun: one pattern, part shade and part full light`, !!a && rest.every((x) => !x) && a.least < 0.35 && a.most > 0.9 && a.most < 3 && sun.long > 3, sun);
      const edge = round(DOMED, await circles(), sun.dome ? sun.dome.drop : 0); holds(`${DOMED}: that circle is seen from a low sun to a high one, and slides back as it rises`, edge.length === 4 && edge.every((e, i) => !i || e.pushed < edge[i - 1].pushed), edge); console.log(`${DOMED}: ${edge.map((e) => `at ${e.high} degrees a circle of ${e.R} mm, pushed ${e.pushed}, off by ${e.off}`).join('; ')}`);
      const lit = await steady(`${DOMED}-sun`), bare = await without(), d = apart(lit, bare); holds(`${DOMED}, sun: seen in the picture as shade on the dial`, d.darker > 3000, d);
      await look({ lit: 'overcast' }); const turned = await look({ lit: 'sun', sun: '52,20' }), b = turned.dome && turned.dome.lamps[0];
      holds(`${DOMED}: turns and rises with the sun`, !!a && !!b && Math.abs(a.way - b.way) > 25 && b.high > a.high + 5 && b.least > a.least, { a, b });
      const tally = {};
      for (const [scene, lit] of places) {
        const s = await look({ scene, lit, sun: null }), l = resolve({ lit }, SCENES[scene], lit), lamps = s.dome && s.long ? s.dome.lamps : [];
        // as many as have a width and stand over the dial; those under its plane, or level with it, give it no light
        const want = l.lens ? [l.key, l.rim, l.back].filter((k) => k.share > 0 && k.wide).length : 0, seen = lamps.filter(Boolean).length;
        holds(`${DOMED}, ${scene}, ${lit}: ${want ? `up to ${want} patterns` : 'no pattern'}`, want ? s.long > 0 && seen <= want : seen === 0, s); (tally[scene] ||= []).push(`${lit} ${seen ? lamps.filter(Boolean).map((q) => `${q.high.toFixed(0)}° ${q.least} to ${q.most}`).join(' and ') : 'none'}`);
      }
      for (const [scene, all] of Object.entries(tally)) console.log(`${DOMED}, ${scene}: ${all.join('; ')}`);
      await look({ scene: 'studio', lit: 'overcast' });
      const back = await look({ lit: 'day' }), again = apart(await picture(), day); holds(`${DOMED}, day again: the picture as before`, again.any <= 40 && again.most <= 4, { long: back.long, ...again });      // this watch's own noise: up to 14 points by 3 levels with no lens in between

      const still = (await look({ scene: 'studio', lit: 'desk', sun: null })).dome; await open(DOMED, { running: true }); await ev('H.start && H.start()'); let come = null;
      await ev(`H.setWristLook({ lit: 'desk' })`); for (const t = Date.now(); Date.now() - t < 15000 && !(come && come.on && come.lamps[0] && come.lamps[1]); await lib.sleep(50)) come = await ev('H.wrist.dome');
      const same = (p, q) => !!p && !!q && Math.abs(p.high - q.high) < 0.3 && Math.abs(p.least - q.least) < 0.05 && Math.abs(p.most - q.most) < 0.15;
      holds(`${DOMED}, on a running clock: both patterns of the desk lamp come in by themselves, as on a still one`, !!come && come.on && !!still && same(come.lamps[0], still.lamps[0]) && same(come.lamps[1], still.lamps[1]), { still, come });

      await open(MAGNIFIED); const lens = await look({ scene: 'studio', lit: 'desk', sun: null }), thrown = await patches();
      holds(`${MAGNIFIED}, desk lamp: a pattern for each of its two lamps, though the glass is flat`, !!lens.dome && lens.dome.flat && !!lens.dome.magnifier && lens.long > 0 && lens.dome.lamps.filter(Boolean).length === 2, lens);
      holds(`${MAGNIFIED}: a bright patch in a dark edge near the lens, the dial elsewhere as under plain glass, no light out of nothing`, !!thrown && thrown.every((t) => t.dark < 0.5 && t.bright > 1.15 && t.elsewhere < 0.01 && t.light < 1.005 && t.light > 0.9), thrown); console.log(`${MAGNIFIED}: ${(thrown || []).map((t) => `${t.high}°/${t.turn} ${t.dark} to ${t.bright}, elsewhere ${(100 * t.elsewhere).toFixed(1)} % touched, all light ${t.light}`).join('; ')}`);
      const soft = await look({ lit: 'overcast' }); holds(`${MAGNIFIED}, overcast: nothing`, soft.long === 0 || !soft.dome || soft.dome.lamps.every((x) => !x), soft);
      for (const id of OTHERS) { await open(id); const s = await look({ lit: 'sun', sun: null }); const lit = await steady(`${id}-sun`), left = await missed(); holds(`${id}, sun: has it`, !!s.dome && s.long > 0, s); holds(`${id}: all that lies under the glass has it`, left.length === 0, left);
        if (s.dome && !s.dome.round) { const b = await beside(lit, await without()); holds(`${id}: changes nothing beside the glass`, b.changed > 300 && b.out < 0.02 * b.changed, b); console.log(`${id}: ${b.changed} points changed, ${b.out} of them beside the glass`); } }
      for (const id of [DOMED, FLAT, MAGNIFIED]) {
        const seen = {}, count = async (name) => { await page.frames(4, 60); await lib.sleep(1500); await page.frames(2, 60); seen[name] = await ev('long().size'); };
        await open(id, { light: 'classic' }); await count('classic'); await open(id, { light: 'case' }); await count('case'); await ev(`H.setLight('real')`); await count('real'); await ev(`H.setNight(true, true)`); await count('night'); await ev(`H.setNight(false, true)`); await count('again');
        holds(`${id}, watch only: ${id === DOMED ? 'in the jewel box and the real room, not in the classic light or at night' : 'none of it'}`, id === DOMED ? seen.case > 0 && seen.real === seen.case && seen.again === seen.case && !seen.classic && !seen.night : Object.values(seen).every((n) => n === 0), seen); console.log(`${id}, watch only: parts that have it: ${JSON.stringify(seen)}`);
      }
      holds('no error in all of it', faults().length === 0, faults());
    }
    console.log(reasons.length ? `${reasons.length} of ${checked} failed` : `all ${checked} hold`); return reasons.length ? 1 : 0;
  });
});
