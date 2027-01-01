// Does a watch lying in the open hand go through the skin? It lays the watch in the hand as the page does, at the wrist view's stops
// "In hand" (dial up) and "Case back" (turned over), then measures the finished meshes against the finished skin. tools/wrist-depth.mjs
// does the same for a watch round the wrist.
//
//   watch3d-render 170 node tools/held-depth.mjs [--root DIR | --site URL] [--shots DIR] [--arm m|f] [--part 1/4] <watch>[=<version>] ... | all [mm ...]
//   e.g. watch3d-render 170 node tools/held-depth.mjs --part 1/4 all
//
// <watch> is the folder's name in site/watch3d/watches/, or all of them; --part 2/4 takes every fourth one, from the second, so that a few can run
// at once. Both arms are measured unless --arm names one; mm are the sizes of the hand, as the wrist it goes with (left out: each arm's own size).
//
// Two numbers for each part, in millimetres:
//   through  how far it goes beneath the skin as drawn, at its corners and every 0.4 mm on its faces, square to the skin. Fingers and thumb count.
//            Below 0 it is the room between the part and the skin under it where that is least; `clear` is more than 2 mm.
//   gives    how far the skin has been pressed in to let the watch lie there. This one is the kit's own word for it.
// It exits 1, and says why, when at either stop
//   - a band (strap, bracelet, or sprung coil) lacks enough points across its width within 9 mm of the middle for the wrist view
//     to measure its inside line (tools/watch3d-band.mjs), or the self-test does not notice a band hidden from that strip;
//   - a part goes more than 0.29 mm through the skin (the limit on the wrist), or the skin gives more than 2 mm;
//   - neither head nor band comes within 0.5 mm of the skin, or there is no band;
//   - the head is nowhere within 1.5 mm of the skin beneath it (with the dial up a watch is carried by its first links, and the hand is hollow
//     under it), unless it sits on a strap that runs under its middle and lies on the hand, or on a sprung coil: that is stiff, stands on the
//     palm and carries the head some 4 cm up, so there it is the coil that must lie on the hand;
//   - a link has come open: two meshes of the band that met edge to edge as the watch was built lie more than 0.1 mm apart, so that one sees into
//     the link or through it (tools/watch3d-seams.mjs), or the check does not notice one of them pulled 1 mm away;
//   - one sees the hand through more than 0.25 mm² of the band beside a lug, because the inner side of what is there is not drawn (tools/watch3d-through.mjs),
//     or the check does not notice such a hole made on purpose;
//   - the measuring does not notice the hand brought 1 mm up into the head or the band, whichever carries the watch, and 6 mm up into the other
//     (into a head on a coil: up to 60 mm);
//   - the page reported an error.
// Exit 2 is wrong usage.

import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { run, withPage, steadyShot, UsageError } from './watch3d-browser.mjs';
import { standIn } from './watch3d-built.mjs';
import { seams } from './watch3d-seams.mjs';
import { through } from './watch3d-through.mjs';
import { bandSeen } from './watch3d-band.mjs';

const LIMIT = 0.29, GIVES = 2, LIFT = 1.5, LIES = 0.5, HOLE = 0.25, BAND_ARC = 20, BAND_ERR = 0.8, COIL_RUN = 12, COIL_SUM = 20, USAGE = 'usage: node tools/held-depth.mjs [--root DIR | --site URL] [--shots DIR] [--arm m|f] [--part 1/4] <watch>[=<version>] ... | all [mm ...]';
const TYPES = { '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };

/** The site's files on a free port, and an empty page at /blank. */
function serve(site) {
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname), file = path.join(site, rel);
      if (rel === '/blank') { res.writeHead(200, { 'Content-Type': 'text/html' }).end('<!doctype html><style>html,body{margin:0;height:100%}#s{position:fixed;inset:0}button,select,.w3-wrist{display:none!important}</style><link rel="icon" href="data:,">'); return; }
      if (!file.startsWith(site + path.sep) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404).end(); return; }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' }).end(readFileSync(file));
    });
    server.listen(0, '127.0.0.1', () => resolve({ server, base: `http://127.0.0.1:${server.address().port}` }));
  });
}

/** Runs in the page. Gives window.HELD: open(watch, version), stop(name, arm, mm), measure(raise?), torn(pull?), holes(blind?), bandWidth(blind?). seams, through, bandSeen: watch3d-seams.mjs, watch3d-through.mjs and watch3d-band.mjs. */
async function inPage(seams, through, bandSeen) {
  const THREE = await import('/watch3d/vendor/three.module.js'), { mount } = await import('/watch3d/kit/stage.js');
  // The stage hands out no scene. The one it draws is the one a lamp is put in; the watch is the group put in it.
  const add = THREE.Object3D.prototype.add; let scene = null;
  THREE.Object3D.prototype.add = function (...all) { if (this.isScene && all.some(o => o && o.isDirectionalLight)) scene = this; return add.apply(this, all); };
  const FAR = 2, MIDDLE = 14, STEP = 0.4, CELL = 0.5, HALF = 90, SIDE = 2 * HALF / CELL + 1, square = (x) => Math.round((x + HALF) / CELL);
  let H = null, watch = null, s = 1, width0 = null, widthBlind = null; const links = seams(THREE), sight = through(THREE), band = bandSeen(THREE);

  const shown = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return [].concat(o.material).some(m => m && m.visible); };
  /** Head, band or clasp: by the names of the groups a mesh is in (site/watch3d/watches/<watch>/index.js). */
  const partOf = (o) => { let at = 'head'; for (let q = o; q && q !== watch; q = q.parent) { if (/clasp|buckle/i.test(q.name)) return 'clasp'; if (/bracelet|strap/i.test(q.name)) at = 'band'; } return at; };

  /** The skin as drawn: for every half millimetre across the hand, each face of it that lies over that place. */
  function skinOf(raise) {
    const arm = scene.children.find(o => o.name === 'wrist'), p = arm.geometry.getAttribute('position'), ix = arm.geometry.index.array, v = new THREE.Vector3(), P = new Float32Array(p.count * 3); arm.updateMatrixWorld(true);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(arm.matrixWorld); P[3 * i] = v.x; P[3 * i + 1] = v.y; P[3 * i + 2] = v.z * s + raise; }
    const first = new Int32Array(SIDE * SIDE).fill(-1), next = [], face = [], N = [];   // N: a face's way out and how far along it the face lies
    for (let t = 0; t < ix.length; t += 3) {
      const [a, b, c] = [3 * ix[t], 3 * ix[t + 1], 3 * ix[t + 2]], ax = P[a], ay = P[a + 1], bx = P[b], by = P[b + 1], cx = P[c], cy = P[c + 1];
      const lx = Math.min(ax, bx, cx), hx = Math.max(ax, bx, cx), ly = Math.min(ay, by, cy), hy = Math.max(ay, by, cy); if (hx < -HALF || lx > HALF || hy < -HALF || ly > HALF) continue;
      const area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(area) < 1e-9) continue;
      const ux = bx - ax, uy = by - ay, uz = P[b + 2] - P[a + 2], wx = cx - ax, wy = cy - ay, wz = P[c + 2] - P[a + 2]; let n = [(uy * wz - uz * wy) * s, (uz * wx - ux * wz) * s, (ux * wy - uy * wx) * s]; const l = Math.hypot(...n); n = n.map(q => q / l);   // seen in the mirror of u = -z a face winds the other way
      let f = -1;
      for (let j = Math.max(0, Math.ceil((ly + HALF) / CELL)); j <= Math.min(SIDE - 1, (hy + HALF) / CELL); j++) for (let i = Math.max(0, Math.ceil((lx + HALF) / CELL)); i <= Math.min(SIDE - 1, (hx + HALF) / CELL); i++) {
        const x = i * CELL - HALF, y = j * CELL - HALF, e = ((bx - x) * (cy - y) - (cx - x) * (by - y)) / area, g = ((cx - x) * (ay - y) - (ax - x) * (cy - y)) / area; if (e < 0 || g < 0 || e + g > 1) continue;
        if (f < 0) { f = N.length / 4; N.push(...n, n[0] * ax + n[1] * ay + n[2] * P[a + 2]); }
        const o = j * SIDE + i; next.push(first[o]); face.push(f); first[o] = next.length - 1;
      }
    }
    // the highest skin round about, to pass over what is well clear of it
    const B = 8, W = Math.ceil(SIDE / B), high = new Float32Array(W * W).fill(-Infinity), h = (f, x, y) => (N[4 * f + 3] - N[4 * f] * x - N[4 * f + 1] * y) / N[4 * f + 2];
    for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) for (let e = first[j * SIDE + i]; e >= 0; e = next[e]) { const u = h(face[e], i * CELL - HALF, j * CELL - HALF), o = (j / B | 0) * W + (i / B | 0); if (u > high[o]) high[o] = u; }
    const list = [];
    return {
      over(lx, ly, hx, hy) { let u = -Infinity; const q = (x) => Math.max(0, Math.min(W - 1, square(x) / B | 0)); for (let j = q(ly); j <= q(hy); j++) for (let i = q(lx); i <= q(hx); i++) u = Math.max(u, high[j * W + i]); return u; },
      /** How far beneath the skin a place is, square to it; 0 or less when it is not in the hand. u is up out of the palm. */
      deep(x, y, u) {
        const i = square(x), j = square(y); if (i < 0 || j < 0 || i >= SIDE || j >= SIDE) return -Infinity;
        list.length = 0; for (let e = first[j * SIDE + i]; e >= 0; e = next[e]) { const f = face[e]; if (Math.abs(N[4 * f + 2]) > 0.02) list.push([h(f, x, y), f]); }
        if (!list.length) return -Infinity; list.sort((a, b) => b[0] - a[0]);
        let n = 0, top = -1;   // from above: in at a face that looks up, out at one that looks down; the parts of a hand lie in each other
        for (const [g, f] of list) {
          const way = N[4 * f + 2] > 0 ? 1 : -1, off = Math.abs(N[4 * f] * x + N[4 * f + 1] * y + N[4 * f + 2] * u - N[4 * f + 3]);
          if (g > u) { if (n <= 0 && way > 0) top = off; n += way; continue; }
          if (n <= 0) return g - u; if (n + way <= 0) return Math.min(top, off); n += way;
        }
        return -Infinity;   // no skin beneath it: it hangs below the hand, under a place where a finger's open root is drawn inside the palm
      },
    };
  }

  function measure(raise = 0) {
    const skin = skinOf(raise), parts = {}, one = new THREE.Matrix4(), m = new THREE.Matrix4(), v = new THREE.Vector3(); watch.updateMatrixWorld(true);
    watch.traverse((o) => {
      const p = o.isMesh && o.geometry && o.geometry.getAttribute('position'); if (!p || o.name === 'glints' || !shown(o)) return;
      const e = parts[partOf(o)] ||= { through: -99, low: 99, high: -99, at: null, mesh: '', triangles: 0 }, ix = o.geometry.index, n = ix ? ix.count : p.count, P = new Float32Array(3 * p.count);
      for (let c = 0; c < (o.isInstancedMesh ? o.count : 1); c++) {
        m.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(c, one); m.multiply(one); }
        for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); P[3 * i] = v.x; P[3 * i + 1] = v.y; P[3 * i + 2] = v.z * s; }
        for (let t = 0; t + 2 < n; t += 3) {
          const [a, b, d] = [0, 1, 2].map(j => 3 * (ix ? ix.getX(t + j) : t + j)); if (a === b || b === d || d === a) continue;   // it has no area and is never drawn
          e.triangles++;
          const lx = Math.min(P[a], P[b], P[d]), hx = Math.max(P[a], P[b], P[d]), ly = Math.min(P[a + 1], P[b + 1], P[d + 1]), hy = Math.max(P[a + 1], P[b + 1], P[d + 1]), lu = Math.min(P[a + 2], P[b + 2], P[d + 2]);
          if (lx < MIDDLE && hx > -MIDDLE && ly < MIDDLE && hy > -MIDDLE) { e.low = Math.min(e.low, lu); e.high = Math.max(e.high, P[a + 2], P[b + 2], P[d + 2]); }
          const room = skin.over(lx - 1, ly - 1, hx + 1, hy + 1) - lu; if (room < Math.max(-FAR, e.through)) continue;
          const side = (i, j) => Math.hypot(P[i] - P[j], P[i + 1] - P[j + 1], P[i + 2] - P[j + 2]), k = Math.max(1, Math.ceil(Math.max(side(a, b), side(b, d), side(d, a)) / STEP));
          for (let i = 0; i <= k; i++) for (let j = 0; j <= k - i; j++) {
            const f = i / k, g = j / k, h = 1 - f - g, x = P[a] * h + P[b] * f + P[d] * g, y = P[a + 1] * h + P[b + 1] * f + P[d + 1] * g, u = P[a + 2] * h + P[b + 2] * f + P[d + 2] * g, q = skin.deep(x, y, u);
            if (q > e.through) { e.through = q; e.at = [x, y, u]; e.mesh = o.name || (o.parent && o.parent.name) || ''; }
          }
        }
      }
    });
    return parts;
  }

  window.HELD = {
    async open(id, version) {
      if (H) H.dispose(); document.body.innerHTML = '<div id="s"></div>'; scene = null; s = 1;
      H = await mount(document.getElementById('s'), { watch: id, strap: version, model: version, time: '10:08:30', date: '2026-11-26', fullscreen: false });
      const groups = scene.children.filter(o => !o.isMesh && !o.isLight && o.children.length); if (groups.length !== 1) throw new Error(`${groups.length} groups in the scene where the watch alone was expected`);
      watch = groups[0]; links.mark(watch); sight.lugs(watch);      // as it was built: it is not worn yet
      width0 = band.width(watch); widthBlind = band.width(watch, true);
      return { strap: H.strap, model: H.model };
    },
    async stop(name, arm, mm) { H.setWristLook({ arm }); await H.setWrist(mm, name, true); s = name === 'handback' ? -1 : 1; return { ...H.wrist }; },
    redraw: (name) => H.setView(name, true),
    measure, torn: (pull) => links.torn(pull), holes: (blind) => sight.look(watch, scene.children.find(o => o.name === 'wrist'), s < 0, blind),
    bandWidth: (blind = false) => (blind ? widthBlind : width0),
  };
}

await run(async () => {
  const args = process.argv.slice(2), take = (flag) => { const i = args.indexOf(flag); return i < 0 ? null : args.splice(i, 2)[1] || (() => { throw new UsageError(USAGE); })(); };
  const root = path.resolve(take('--root') || path.join(import.meta.dirname, '..')), shots = take('--shots'), site = (take('--site') || '').replace(/\/$/, ''), one = take('--arm'), part = take('--part'), folder = path.join(root, 'site/watch3d/watches');
  const sizes = args.filter(a => /^\d+$/.test(a)).map(Number); let watches = args.filter(a => !/^\d+$/.test(a));
  if (watches.includes('all')) watches = readdirSync(folder).filter(n => existsSync(path.join(folder, n, 'index.js'))).sort();
  if (part) { const [, i, n] = /^(\d+)\/(\d+)$/.exec(part) || (() => { throw new UsageError(USAGE); })(); watches = watches.filter((_, j) => j % n === i - 1); }
  watches = watches.map(a => a.split('=')); if (!watches.length) throw new UsageError(USAGE);
  for (const [id] of watches) if (!existsSync(path.join(folder, id, 'index.js'))) throw new UsageError(`there is no watch "${id}" in ${folder}\n${USAGE}`);
  const { ARMS } = await import(path.join(root, 'site/watch3d/kit/wrist-look.js')); if (one && !ARMS[one]) throw new UsageError(`--arm is one of ${Object.keys(ARMS).join(', ')}`);
  const hands = (one ? [one] : Object.keys(ARMS)).flatMap(arm => (sizes.length ? sizes.filter(n => n >= ARMS[arm].least && n <= ARMS[arm].most) : [ARMS[arm].home]).map(mm => ({ arm, mm }))); if (!hands.length) throw new UsageError('no arm has a wrist of that size');
  if (shots) mkdirSync(shots, { recursive: true });
  const at = site ? { base: site } : await serve(path.join(root, 'site')), { base } = at, bad = [], n2 = (x) => (x < -9 ? 'clear' : x.toFixed(2));

  const widthBad = (w) => (w.coil ? w.missedRunMm >= COIL_RUN || w.missedMm >= COIL_SUM : w.missedRunDeg >= BAND_ARC || w.maxErr > BAND_ERR);
  const widthWhy = (w) => {
    if (w.coil) return `band lacks points across its width for the wrist view (${w.missedRunMm} mm contiguous, ${w.missedMm} mm total): ${w.meshes.slice(0, 4).map(m => `${m.name} (${m.span} mm)`).join('; ')}`;
    const bits = [];
    if (w.missedRunDeg >= BAND_ARC) bits.push(`${w.missedRunDeg}° contiguous (${w.missedDeg}° total) unmeasured`);
    if (w.maxErr > BAND_ERR) bits.push(`inside line off by ${w.maxErr} mm over ${w.errDeg}°`);
    return `band lacks points within 9 mm of the middle for the wrist view (${bits.join(', ')}): ${w.meshes.slice(0, 4).map(m => `${m.name} (${m.maxErr ? `${m.maxErr} mm off` : `${m.deg}° missed`})`).join('; ')}`;
  };

  await withPage({ width: 700, height: 700 }, async (page) => {
    if (site) await standIn(page, `${site}/`);
    await page.goto(`${base}/blank`);
    await page.evaluate(`(${inPage})(${seams}, ${through}, ${bandSeen})`);
    const ask = (call) => page.evaluate(`Promise.resolve(HELD.${call}).then(r => JSON.stringify(r) || 'null')`).then(JSON.parse);
    console.log(`through the skin / the skin gives, in mm; below 0 it is clear of the skin; limits ${LIMIT} and ${GIVES}`);
    for (const [id, version] of watches) {
      const name = version ? `${id}=${version}` : id, open = await ask(`open(${JSON.stringify(id)}, ${JSON.stringify(version)})`);
      if (version && open.strap !== version && open.model !== version) throw new UsageError(`${id} has no strap or version "${version}" (it opens as ${open.strap || open.model || 'the only one'})`);
      const w = await ask('bandWidth()'), wb = await ask('bandWidth(true)');
      if (widthBad(w)) { const why = widthWhy(w); bad.push(`${name}: ${why}`); console.log(`    FAIL: ${why}`); }
      if (!widthBad(wb) || (w.coil ? wb.missedRunMm < COIL_RUN : wb.missedRunDeg < BAND_ARC)) { const why = 'the self-test did not notice a band hidden from the measuring strip'; bad.push(`${name}: ${why}`); console.log(`    FAIL: ${why}`); }
      for (const { arm, mm } of hands) for (const stop of ['hand', 'handback']) {
        const where = `${name}, ${arm} ${mm}, ${stop}`, fail = (why) => { bad.push(`${where}: ${why}`); console.log(`    FAIL: ${why}`); };
        const now = await ask(`stop('${stop}', '${arm}', ${mm})`), parts = await ask('measure()'), gives = now.hand ? now.hand.dent : NaN, { head, band } = parts;
        const up = await ask('measure(1)'), felt = ['head', 'band'].filter(k => up[k] && up[k].through > LIMIT && up[k].through > parts[k].through + 0.25), lies = ['head', 'band'].filter(k => parts[k] && parts[k].through > -LIES), onStrap = head && head.through < -LIFT && band && band.through > -LIES && Math.abs(head.low - band.high) < LIES, onCoil = now.how === 'coil' && stop === 'hand' && head && head.through < -LIFT && band && band.through > -LIES;
        console.log(`${where.padEnd(52)} ${Object.entries(parts).map(([k, e]) => `${k} ${n2(e.through)}`).join('  ')}${onStrap ? '  head on its strap' : onCoil ? '  head on its coil' : ''}  gives ${n2(gives)}${gives > GIVES ? ` at ${now.hand.at}` : ''}  (${now.how}, fingers ${now.hand ? now.hand.closed.map(c => c.toFixed(2)).join(' ') : '?'})  1 mm in: ${felt.map(k => `${k} ${n2(up[k].through)}`).join(' ') || 'nothing noticed'}`);
        if (now.stop !== stop || now.arm !== arm || now.mm !== mm) fail(`the page shows ${now.stop}, ${now.arm} ${now.mm}`);
        for (const [k, e] of Object.entries(parts)) if (e.through > LIMIT) fail(`${k} is ${e.through.toFixed(3)} through the skin, at ${e.at.map(x => x.toFixed(1))} (${e.mesh})`);
        const torn = await ask('torn()');
        if (torn.torn) fail(`links have come open: ${torn.long} mm of edge, ${torn.open === 'gone' ? 'in places with one side gone' : `up to ${torn.open} mm apart`}; ${torn.worst.slice(0, 4).join('; ')}`);
        if (torn.seams > torn.torn && (await ask('torn(1)')).torn <= torn.torn) fail('the self-test did not notice a link pulled 1 mm open');
        const holes = (await ask('holes()')).filter(h => h.mm2 > HOLE); if (holes.length) fail(`one sees the hand through the band: ${holes.slice(0, 4).map(h => `${h.mm2.toFixed(2)} mm² of ${h.mesh} at ${h.lug} o'clock, from ${h.up} degrees up and ${h.round} round`).join('; ')}`);
        if (!(await ask('holes(true)')).some(h => h.mm2 > 100)) fail('the self-test did not notice a hole made on purpose');
        if (!(gives <= GIVES)) fail(`the skin gives ${n2(gives)}`);
        if (!lies.length || !head || (head.through < -LIFT && !onStrap && !onCoil)) fail(`the watch does not lie in the hand: its head is ${head ? (head.through < -9 ? `more than ${LIFT}` : n2(-head.through)) : '?'} above the skin`); if (!band) fail('no part named bracelet or strap was measured');
        // the head or the band carries the watch, and that one must be felt at once; the other may only pass a steep side of the hand, and is felt a little later
        if (!felt.length) fail('the self-test did not notice the hand 1 mm up into the watch');
        for (const k of ['head', 'band'].filter(k => !felt.includes(k))) { let d = null; for (const mm_ of onCoil && k === 'head' ? [30, 45, 60] : [6]) { d = (await ask(`measure(${mm_})`))[k]; if (d && d.through >= LIMIT) break; } if (!d || d.through < LIMIT) fail(`the self-test did not notice the hand ${onCoil && k === 'head' ? 60 : 6} mm up into the ${k}: ${d ? n2(d.through) : 'not measured'}`); }
        if (shots) writeFileSync(path.join(shots, `${name}-${arm}-${mm}-${stop}.png`), await steadyShot(page, () => ask(`redraw('${stop}')`), { label: where }));
      }
    }
    for (const m of page.messages) if (m.kind !== 'warning') bad.push(`the page reported: [${m.kind}] ${m.text}`);
  });
  if (at.server) at.server.close();
  console.log(bad.length ? `\nFAIL\n  ${bad.join('\n  ')}` : `\nPASS: ${watches.length} watches`);
  return bad.length ? 1 : 0;
});
