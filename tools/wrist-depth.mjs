// How deep does each part of a watch lie in the skin, on a small, a middling and a large wrist? It puts the watch on the
// wrist as the page does (site/watch3d/kit/wrist.js), then measures the finished bracelet, part by part.
//
//   watch3d-render 170 node tools/wrist-depth.mjs [--root DIR | --site URL] [--shots DIR] [--arm m|f] <watch>[=<strap or version>] ... [mm ...]
//   e.g. watch3d-render 170 node tools/wrist-depth.mjs pelagos-39 pelagos-39=rubber
//
// <watch> is the folder's name in site/watch3d/watches/. =<strap or version> picks one of its about.straps or about.options
// models; left out, it is measured as it opens. mm are the wrists, 160 193 215 if none are given. --arm f measures on the
// feminine arm, on its smallest, its own and its largest wrist if none are given. --root measures another checkout than this file's own. --shots also saves a picture from beneath each wrist, to look at. It serves the site itself.
//
// Depth is in millimetres into the skin; below 0 the part is clear of it. It is taken at every corner and on the faces between
// them, every 0.4 mm (a flat face lies deeper in a round wrist than its corners do), copies (InstancedMesh) included.
// The skin is the wrist's own outline, the same all along the stretch a watch covers. A sprung coil winds on up the forearm, where the
// arm has another shape: past that stretch it is measured against the arm as drawn (skinAt in site/watch3d/kit/wrist-arm.js).
// It exits 1, and says why, when for any wrist
//   - a band (strap, bracelet, or sprung coil) lacks enough points across its width within 9 mm of the middle for the wrist view
//     to measure its inside line (tools/watch3d-band.mjs), or the self-test does not notice a band hidden from that strip;
//   - a part lies deeper than 0.29 mm (the kit's own fit stops at 0.25, and at 0.28 for links drawn as copies);
//   - the drawn arm's skin covers more than 1 mm² of the drawn band or makes it vanish over 5 degrees or more from outside
//     (independent of kit/wrist-fit.js; tools/watch3d-band.mjs), or the self-test does not notice the arm swollen 10 mm into the band;
//   - a link has come open: two meshes of the band that met edge to edge as the watch was built lie more than 0.1 mm apart
//     (tools/watch3d-seams.mjs), or the check does not notice one of them pulled 1 mm away;
//   - there is no bracelet or strap, or no clasp or buckle (a sprung coil has none), or together with the head they do not go all the way round;
//   - the measuring does not notice the bracelet, then the clasp, pushed into the wrist just past the limit;
//   - the page reported an error.
// Exit 2 is wrong usage. The parts are the groups named in site/watch3d/watches/<watch>/index.js.

import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { run, withPage, steadyShot, UsageError } from './watch3d-browser.mjs';
import { standIn } from './watch3d-built.mjs';
import { seams } from './watch3d-seams.mjs';
import { bandSeen } from './watch3d-band.mjs';

const LIMIT = 0.29, BAND_ARC = 20, BAND_ERR = 0.8, COIL_RUN = 12, COIL_SUM = 20, BURIED_AREA = 1.0, VANISHED_ARC = 5, SIZES = [160, 193, 215], USAGE = 'usage: node tools/wrist-depth.mjs [--root DIR | --site URL] [--shots DIR] [--arm m|f] <watch>[=<strap or version>] ... [mm ...]';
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

/** Runs in the page. Gives window.DEPTH: open(watch, choice, mm, arm), size(mm), measure(only?), push(part, by), torn(pull?), bandWidth(blind?), buried(swell?). seams, bandSeen: watch3d-seams.mjs and watch3d-band.mjs. */
async function inPage(seams, bandSeen) {
  const THREE = await import('/watch3d/vendor/three.module.js'), fit = await import('/watch3d/kit/wrist-fit.js'), { makeArm, MAN } = await import('/watch3d/kit/wrist-arm.js'), { WOMAN } = await import('/watch3d/kit/wrist-woman.js'), { mount } = await import('/watch3d/kit/stage.js');
  // The stage hands out no scene. The one it draws is the one a lamp is put in; the watch is the group put in it.
  const add = THREE.Object3D.prototype.add; let scene = null;
  THREE.Object3D.prototype.add = function (...all) { if (this.isScene && all.some(o => o && o.isDirectionalLight)) scene = this; return add.apply(this, all); };
  const PART = /^(case|bezel|dial|hands|back|movement|head|crystal|crown|bracelet|strap|clasp|buckle)\b/, STEP = 0.4;
  const EVEN = [-28, 24], arms = {};       // from where to where along it the arm has the wrist's own outline (wrist-arm.js)
  let H = null, watch = null, mm = 0, width0 = null, widthBlind = null; const links = seams(THREE), band = bandSeen(THREE);

  const shown = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return [].concat(o.material).some(m => m && m.visible); };
  /** The part a mesh belongs to: the clasp or buckle it is in, which can itself stand in the bracelet; else the outermost group with
   *  just a part's name; else the outermost whose name begins with one (a strap and its clasp can stand together in "strap: blue");
   *  else whatever stands at the top. */
  function partOf(o) {
    const up = []; for (let q = o; q && q !== watch; q = q.parent) up.unshift(q);
    const at = up.find(q => /^(clasp|buckle)$/.test(q.name)) || up.find(q => (PART.exec(q.name) || [])[0] === q.name && q.name) || up.find(q => PART.test(q.name)); return { name: at ? PART.exec(at.name)[1] : up[0].name || '(no name)', top: at || up[0] };
  }

  function measure(only) {
    const arm = scene.children.find(o => o.name === 'wrist'), section = fit.sectionOf(mm), mid = arm.position.z, parts = {}, round = new Uint8Array(72);
    const { arm: whose, how } = H.wrist, made = how === 'coil' ? arms[whose] ||= makeArm(whose === 'f' ? WOMAN : MAN) : null, k_ = mm / fit.GIRTH;
    const deep = (x, y, z) => (made && (x < EVEN[0] || x > EVEN[1]) ? -k_ * made.skinAt(x / k_, y / k_, (z - mid) / k_) : fit.radiusOf(section, y, z - mid) - Math.hypot(y, z - mid)), turn = (r) => Math.atan2(r[1], r[2] - mid) / Math.PI * 36 + 36;
    const one = new THREE.Matrix4(), m = new THREE.Matrix4(), v = new THREE.Vector3();
    watch.updateMatrixWorld(true);
    watch.traverse((o) => {
      const p = o.isMesh && o.geometry && o.geometry.getAttribute('position'); if (!p || o.name === 'glints' || !shown(o)) return;
      const { name, top } = partOf(o); if (only && name !== only) return;
      const e = parts[name] ||= { depth: -Infinity, at: null, mesh: '', triangles: 0, tops: [] }, ix = o.geometry.index, n = ix ? ix.count : p.count; if (!e.tops.includes(top)) e.tops.push(top);
      for (let c = 0; c < (o.isInstancedMesh ? o.count : 1); c++) {
        m.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(c, one); m.multiply(one); }
        const P = []; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); P.push([v.x, v.y, v.z]); }
        for (let t = 0; t + 2 < n; t += 3) {
          const at = [0, 1, 2].map(j => (ix ? ix.getX(t + j) : t + j));
          if (at[0] === at[1] || at[1] === at[2] || at[2] === at[0]) continue;   // it has no area and is never drawn: it ties two parts of a shape together
          const q = at.map(i => P[i]), side = (i, j) => Math.hypot(q[i][1] - q[j][1], q[i][2] - q[j][2]), long = Math.max(side(0, 1), side(1, 2), side(2, 0));
          e.triangles++;
          let a = q.map(turn); if (Math.max(...a) - Math.min(...a) > 36) a = a.map(x => (x < 36 ? x + 72 : x));   // across the very bottom, where the count starts again
          const lo = Math.min(...a), hi = Math.max(...a); if (hi - lo < 36) for (let i = Math.floor(lo); i <= hi; i++) round[i % 72] = 1;
          // No point of a face is further from its nearest corner than the longest side: a face that much clearer is not walked.
          const k = Math.max(...q.map(r => deep(...r))) + long < e.depth ? 0 : Math.max(1, Math.ceil(long / STEP));
          for (let i = 0; i <= k && k; i++) for (let j = 0; j <= k - i; j++) {
            const f = i / k, g = j / k, r = [0, 1, 2].map(x => q[0][x] * (1 - f - g) + q[1][x] * f + q[2][x] * g), d = deep(...r);
            if (d > e.depth) { e.depth = d; e.at = r; e.mesh = o.name || top.name; }
          }
        }
      }
    });
    let gap = 0; for (let i = 0, run = 0; i < 144; i++) { run = round[i % 72] ? 0 : run + 1; gap = Math.max(gap, Math.min(72, run)); }
    return { parts, gap: gap * 5, mid };
  }

  window.DEPTH = {
    async open(id, choice, size, arm) {
      if (H) H.dispose(); document.body.innerHTML = '<div id="s"></div>'; scene = null; mm = size;
      H = await mount(document.getElementById('s'), { watch: id, strap: choice, model: choice, time: '10:08:30', date: '2026-11-26', fullscreen: false });
      const groups = scene.children.filter(o => !o.isMesh && !o.isLight && o.children.length); if (groups.length !== 1) throw new Error(`${groups.length} groups in the scene where the watch alone was expected`);
      watch = groups[0]; links.mark(watch);      // as it was built: it is not worn yet
      width0 = band.width(watch); widthBlind = band.width(watch, true);
      H.setWristLook({ arm }); await H.setWrist(mm, 'wearer', true); return { strap: H.strap, model: H.model };
    },
    size: (n) => { mm = n; return H.setWrist(n, 'wearer', true); },
    wrist: () => ({ ...H.wrist }), torn: (pull) => links.torn(pull),
    bandWidth: (blind = false) => (blind ? widthBlind : width0),
    buried: (swell = 0) => { const arm = scene.children.find(o => o.name === 'wrist'); return band.buried(watch, arm, arm.position.z, swell); },
    measure(only) { const r = measure(only); for (const e of Object.values(r.parts)) delete e.tops; return r; },
    /** Moves a part straight into the wrist at its deepest point, measures it there, and puts it back. */
    push(name, by) {
      const { parts: { [name]: e }, mid } = measure(name), [, y, z] = e.at, l = Math.hypot(y, z - mid);
      const inside = (o) => { for (let q = o.parent; q; q = q.parent) if (e.tops.includes(q)) return true; return false; }, tops = e.tops.filter(o => !inside(o)), kept = tops.map(o => o.position.clone());
      for (const o of tops) { const way = new THREE.Vector3(0, -y / l * by, -(z - mid) / l * by); o.position.add(way.applyMatrix3(new THREE.Matrix3().setFromMatrix4(o.parent.matrixWorld).invert())); }
      const pushed = measure(name).parts[name].depth; tops.forEach((o, i) => o.position.copy(kept[i]));
      return { pushed, back: measure(name).parts[name].depth };
    },
    beneath: () => H.setCamera('180,0,190,0,0,-50', true),
  };
}

await run(async () => {
  const args = process.argv.slice(2), take = (flag) => { const i = args.indexOf(flag); return i < 0 ? null : args.splice(i, 2)[1] || (() => { throw new UsageError(USAGE); })(); };
  const root = path.resolve(take('--root') || path.join(import.meta.dirname, '..')), shots = take('--shots'), site = (take('--site') || '').replace(/\/$/, ''), arm = take('--arm') || 'm';
  const sizes = args.filter(a => /^\d+$/.test(a)).map(Number), watches = args.filter(a => !/^\d+$/.test(a)).map(a => a.split('='));
  if (!watches.length) throw new UsageError(USAGE);
  for (const [id] of watches) if (!existsSync(path.join(root, 'site/watch3d/watches', id, 'index.js'))) throw new UsageError(`there is no watch "${id}" in ${root}/site/watch3d/watches\n${USAGE}`);
  const { ARMS } = await import('../site/watch3d/kit/wrist-look.js'), { least, most, name: whose } = ARMS[arm] || (() => { throw new UsageError(`--arm is one of ${Object.keys(ARMS).join(', ')}`); })();
  if (sizes.some(n => n < least || n > most)) throw new UsageError(`the ${whose.toLowerCase()} arm's wrist is ${least} to ${most} mm round`);
  if (shots) mkdirSync(shots, { recursive: true });
  const at = site ? { base: site } : await serve(path.join(root, 'site')), { base } = at, mms = sizes.length ? sizes : arm === 'm' ? SIZES : [least, ARMS[arm].home, most], bad = [], n2 = (x) => x.toFixed(2);

  const widthBad = (w) => (w.coil ? w.missedRunMm >= COIL_RUN || w.missedMm >= COIL_SUM : w.missedRunDeg >= BAND_ARC || w.maxErr > BAND_ERR);
  const widthWhy = (w) => {
    if (w.coil) return `band lacks points across its width for the wrist view (${w.missedRunMm} mm contiguous, ${w.missedMm} mm total): ${w.meshes.slice(0, 4).map(m => `${m.name} (${m.span} mm)`).join('; ')}`;
    const bits = [];
    if (w.missedRunDeg >= BAND_ARC) bits.push(`${w.missedRunDeg}° contiguous (${w.missedDeg}° total) unmeasured`);
    if (w.maxErr > BAND_ERR) bits.push(`inside line off by ${w.maxErr} mm over ${w.errDeg}°`);
    return `band lacks points within 9 mm of the middle for the wrist view (${bits.join(', ')}): ${w.meshes.slice(0, 4).map(m => `${m.name} (${m.maxErr ? `${m.maxErr} mm off` : `${m.deg}° missed`})`).join('; ')}`;
  };

  await withPage({ width: 900, height: 900 }, async (page) => {
    if (site) await standIn(page, `${site}/`);
    await page.goto(`${base}/blank`);
    await page.evaluate(`(${inPage})(${seams}, ${bandSeen})`);
    const ask = (call) => page.evaluate(`Promise.resolve(DEPTH.${call}).then(r => JSON.stringify(r) || 'null')`).then(JSON.parse);
    for (const [id, choice] of watches) {
      const name = choice ? `${id}=${choice}` : id, fail = (mm, why) => { bad.push(`${name}${mm === 'built' ? '' : `, ${mm} mm`}: ${why}`); console.log(`      FAIL: ${why}`); };
      const worn = await ask(`open(${JSON.stringify(id)}, ${JSON.stringify(choice)}, ${mms[0]}, '${arm}')`);
      if (choice && worn.strap !== choice && worn.model !== choice) throw new UsageError(`${id} has no strap or version "${choice}" (it opens as ${worn.strap || worn.model || 'the only one'})`);
      console.log(`\n${name}${worn.strap || worn.model ? `, wearing ${worn.strap || worn.model}` : ''}: depth in the skin in mm, below 0 clear of it, limit ${LIMIT}`);
      const w = await ask('bandWidth()'), wb = await ask('bandWidth(true)');
      if (widthBad(w)) fail('built', widthWhy(w));
      if (!widthBad(wb) || (w.coil ? wb.missedRunMm < COIL_RUN : wb.missedRunDeg < BAND_ARC)) fail('built', 'the self-test did not notice a band hidden from the measuring strip');
      for (const mm of mms) {
        if (mm !== mms[0]) await ask(`size(${mm})`);
        await page.frames(2);
        const wrist = await ask('wrist()'), { parts, gap } = await ask('measure()'), list = Object.entries(parts).sort((a, b) => b[1].depth - a[1].depth);
        if (!wrist.on || wrist.mm !== mm) { fail(mm, 'the watch is not on this wrist'); continue; }
        console.log(`  ${mm} mm  ${list.map(([k, e]) => `${k} ${n2(e.depth)}`).join('   ')}   (${{ links: `links ${wrist.links > 0 ? '+' : ''}${wrist.links}`, strap: `strap slid ${wrist.slid} mm` }[wrist.how] || wrist.how}, drawn ${wrist.drawn})`);
        for (const [k, e] of list) if (e.depth > LIMIT) fail(mm, `${k} is ${e.depth.toFixed(3)} deep, at ${e.at.map(x => x.toFixed(1))} (${e.mesh})`);
        const b = await ask('buried()'), bb = await ask('buried(10)');
        if (b.areaMm2 > BURIED_AREA || b.vanishedRunDeg >= VANISHED_ARC) fail(mm, `band lies beneath the drawn skin (${b.areaMm2} mm² covered${b.vanishedRunDeg >= VANISHED_ARC ? `, vanished over ${b.vanishedRunDeg}°` : ''}): ${b.meshes.slice(0, 4).map(m => `${m.name} (${m.mm2} mm² near ${m.deg}°)`).join('; ')}`);
        if (bb.areaMm2 <= b.areaMm2 + 50 && bb.vanishedRunDeg <= b.vanishedRunDeg + 15) fail(mm, `the self-test did not notice the arm swollen 10 mm into the band (${bb.areaMm2} mm², vanished ${bb.vanishedRunDeg}°)`);
        const torn = await ask('torn()');
        if (torn.torn) fail(mm, `links have come open: ${torn.long} mm of edge, ${torn.open === 'gone' ? 'in places with one side gone' : `up to ${torn.open} mm apart`}; ${torn.worst.slice(0, 4).join('; ')}`);
        if (torn.seams > torn.torn && (await ask('torn(1)')).torn <= torn.torn) fail(mm, 'the self-test did not notice a link pulled 1 mm open');
        const has = (names) => names.find(k => parts[k]), band = has(['bracelet', 'strap']), clasp = has(['clasp', 'buckle']);
        if (!band) fail(mm, 'no part named bracelet or strap was measured'); if (!clasp && wrist.how !== 'coil') fail(mm, 'no part named clasp or buckle was measured');
        if (gap > 0) fail(mm, `nothing was measured over ${gap} degrees of the way round the wrist`);
        const said = [];
        for (const k of [band, clasp].filter(Boolean)) {
          const was = parts[k].depth, by = Math.max(0, LIMIT - was) + 0.1, { pushed, back } = await ask(`push('${k}', ${by})`);
          if (pushed > LIMIT && pushed > was + by - 0.005 && Math.abs(back - was) < 0.002) said.push(`${k} pushed in ${n2(by)} reads ${n2(pushed)}`);
          else fail(mm, `the self-test did not notice the ${k} pushed in ${n2(by)}: ${pushed.toFixed(3)}, and ${back.toFixed(3)} put back`);
        }
        said.push(`swollen arm buries ${bb.areaMm2.toFixed(0)} mm²`);
        console.log(`          self-test: ${said.join(', ') || 'nothing noticed'}`);
        if (shots) writeFileSync(path.join(shots, `${name}-${mm}.png`), await steadyShot(page, () => ask('beneath()'), { label: `${name}, ${mm} mm` }));
      }
    }
    for (const m of page.messages) if (m.kind !== 'warning') bad.push(`the page reported: [${m.kind}] ${m.text}`);
  });
  if (at.server) at.server.close();
  console.log(bad.length ? `\nFAIL\n  ${bad.join('\n  ')}` : '\nPASS');
  return bad.length ? 1 : 0;
});
