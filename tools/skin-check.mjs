// Does skin show through the cloth of the wrist view? Every sleeve is looked at from all round the arm, near and far, and the skin that
// shows where cloth should cover it is counted.
//
//   watch3d-render 580 node tools/skin-check.mjs [--root DIR | --site URL] [--arm m|f] [--shots DIR] [mm ...]      all wrist sizes and both arms, if none are named
//
// The page puts the sleeve on (site/watch3d/kit/stage.js); the arm and the sleeve are then drawn alone, with the skin that lies under the
// sleeve in one signal color and all else black. Both ends of the sleeve are closed with a lid, since one may look into a cuff. Cameras stand
// at six places along the sleeve, twelve ways round, square to the arm and tilted to either side, at 130, 350 and 1100 mm;
// not where one would stand inside the bent arm. The last 25 mm by the shoulder, where the arm ends, are not counted.
// It exits 1 when one pixel of skin shows. For each arm the skin is also swollen until it must show, and that has to be found.
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { run, withPage, UsageError } from './watch3d-browser.mjs';
import { standIn } from './watch3d-built.mjs';

const USAGE = 'usage: node tools/skin-check.mjs [--root DIR | --site URL] [--arm m|f] [--shots DIR] [mm ...]', SIZES = { m: [130, 160, 193, 215, 230], f: [125, 150, 175, 200] }, WATCH = 'nomos-ludwig-38-enamel';
const WORN = [{ shirt: 'short', cloth: 'gray' }, { shirt: 'short', cloth: 'green' }, { shirt: 'long', cloth: 'gray' }, { shirt: 'long', cloth: 'oxford' }, { shirt: 'dress', cloth: 'white' }, { shirt: 'rolled', cloth: 'white' }, { shirt: 'blouse', cloth: 'ivory' }, { shirt: 'suit', cloth: 'navy' }, { shirt: 'fleece', cloth: 'gray' }]
  .flatMap((l) => (/short|rolled/.test(l.shirt) ? [l] : [{ ...l, cuff: 'back' }, { ...l, cuff: 'over' }]));
const OLD = [['tee', 'short'], ['tee', 'long'], ['polo', 'short'], ['polo', 'long'], ['oxford', 'short'], ['oxford', 'long'], ['dress', 'long'], ['suit', 'long']].map(([shirt, sleeve]) => ({ shirt, sleeve }));      // --root: a checkout from before the styles
const TYPES = { '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2' };

/** Runs in the page. Gives window.SKIN: open(watch, arm, mm), wear(look, mm), count(swell), worst(). */
async function inPage() {
  const THREE = await import('/watch3d/vendor/three.module.js'), { mount } = await import('/watch3d/kit/stage.js');
  const add = THREE.Object3D.prototype.add; let scene = null; THREE.Object3D.prototype.add = function (...all) { if (this.isScene && all.some((o) => o && o.isDirectionalLight)) scene = this; return add.apply(this, all); };
  const W = 480, H = 360, r = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }), bare = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, W / H, 2, 3000), px = new Uint8Array(W * H * 4); r.setSize(W, H); bare.matrixWorldAutoUpdate = false;
  const skin = new THREE.ShaderMaterial({ uniforms: { hemAt: { value: new THREE.Vector3() }, hemWay: { value: new THREE.Vector3() }, swell: { value: 0 }, endAt: { value: new THREE.Vector3() }, endWay: { value: new THREE.Vector3() } },
    vertexShader: 'uniform vec3 hemAt, hemWay, endAt, endWay; uniform float swell; varying float vD; void main() { vec3 w = ( modelMatrix * vec4( position, 1.0 ) ).xyz; vD = max( dot( w - hemAt, hemWay ), dot( w - endAt, endWay ) + 25.0 ); gl_Position = projectionMatrix * modelViewMatrix * vec4( position + normal * swell, 1.0 ); }',
    fragmentShader: 'varying float vD; void main() { gl_FragColor = vD < -1.0 ? vec4( 1.0, 0.0, 1.0, 1.0 ) : vec4( 0.0, 0.0, 0.0, 1.0 ); }' });
  const cloth = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide }), arm = new THREE.Mesh(new THREE.BufferGeometry(), skin), sleeve = new THREE.Mesh(new THREE.BufferGeometry(), cloth), lids = new THREE.Mesh(new THREE.BufferGeometry(), cloth);
  for (const o of [arm, sleeve, lids]) { o.frustumCulled = false; bare.add(o); }
  let hand = null, views = [], best = null;
  const find = (name) => { let m = null; scene.traverse((o) => { if (o.name === name && o.isMesh) m = o; }); return m; };
  /** A lid over one end: a fan from the middle to the cloth's own edge, of which(i) corners the ones furthest out along `way`, and of those the outermost. Gives how far out the edge is where it is least so. */
  function lid(P, at, way, which, out) {
    const u = new THREE.Vector3(0, 1, 0).cross(way).normalize(), v = way.clone().cross(u), N = 72, bins = Array.from({ length: N }, () => []), q = new THREE.Vector3(), rim = []; let least = Infinity;
    for (let i = 0; i < P.count; i++) { q.fromBufferAttribute(P, i).sub(at); const d = q.dot(way), a = q.dot(u), b = q.dot(v), l = Math.hypot(a, b); if (which(i, d) && l < 130) bins[Math.floor((Math.atan2(b, a) / 2 / Math.PI + 1) * N) % N].push([d, l, q.clone()]); }
    for (const b of bins) { if (!b.length) continue; const far = Math.max(...b.map((c) => c[0])); least = Math.min(least, far); const c = b.filter((c) => c[0] > far - 1.5).sort((x, y) => y[1] - x[1])[0]; rim.push(c[2].addScaledVector(way, -c[0]).multiplyScalar(1.012).addScaledVector(way, c[0]).add(at).toArray()); }
    if (rim.length < 40) throw new Error(`a lid with ${rim.length} corners`);
    rim.forEach((c, j) => out.push(...at.toArray(), ...c, ...rim[(j + 1) % rim.length])); return least;
  }
  window.SKIN = {
    async open(watch, look, mm) { if (hand) hand.dispose(); localStorage.clear(); document.body.innerHTML = '<div id="s"></div>'; hand = await mount(document.getElementById('s'), { watch, wrist: mm, wristLook: look, fullscreen: false, reducedMotion: true }); },
    async wear(look, mm) {
      hand.setWristLook(look); await hand.setWrist(mm, 'wearer', true); for (let i = 0; i < 100 && !find('wrist sleeve'); i++) await new Promise((d) => setTimeout(d, 50)); await new Promise((d) => setTimeout(d, 120));
      const a = find('wrist'), s = find('wrist sleeve'), U = a.material.userData, k = mm / 193; a.updateWorldMatrix(true, false); s.updateWorldMatrix(true, false);
      arm.geometry = a.geometry; arm.matrixWorld.copy(a.matrixWorld); sleeve.geometry = s.geometry; sleeve.matrixWorld.copy(s.matrixWorld);
      const scale = U.girth && U.girth.value || 1;
      const P = s.geometry.getAttribute('position'), C = s.geometry.getAttribute('cloth'), bins = Array.from({ length: 13 }, () => [new THREE.Vector3(), 0]); let top = 0; for (let i = 0; i < P.count; i++) top = Math.max(top, C.getX(i));
      const q = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { const b = bins[Math.max(0, Math.min(12, Math.floor(C.getX(i) / top * 13)))]; b[0].add(q.fromBufferAttribute(P, i)); b[1]++; }
      const mids = bins.filter((b) => b[1]).map((b) => b[0].divideScalar(b[1]));
      // the hem's plane: given in the arm's own measure, wanted in the world's for the skin and in the sleeve's for the lid
      const hemW = U.hemAt.value.clone().applyMatrix4(a.matrixWorld), wayW = U.hemWay.value.clone().transformDirection(a.matrixWorld), back = s.matrixWorld.clone().invert(), hem = hemW.clone().applyMatrix4(back), way = wayW.clone().transformDirection(back);
      let begins = -Infinity; for (let i = 0; i < P.count; i++) if (C.getX(i) < 60) begins = Math.max(begins, q.fromBufferAttribute(P, i).sub(hem).dot(way)); if (Math.abs(begins) > 6) throw new Error(`the cloth begins ${begins.toFixed(1)} mm from its hem's plane`);
      skin.uniforms.hemAt.value.copy(hemW); skin.uniforms.hemWay.value.copy(wayW);
      const tris = [], end = mids.at(-1).clone().sub(mids.at(-2)).normalize(), mid = new THREE.Vector3(), last = (i) => C.getX(i) > top - 0.5; let n = 0; for (let i = 0; i < P.count; i++) if (last(i)) { mid.add(q.fromBufferAttribute(P, i)); n++; }
      const dip = Math.min(0, lid(P, hem, way, (i, d) => d > -12, tris)); skin.uniforms.hemAt.value.addScaledVector(wayW, dip);      // a rolled edge is wavy: covered is what lies behind its furthest dip
      lid(P, mid.divideScalar(n), end, last, tris); skin.uniforms.endAt.value.copy(mid).applyMatrix4(s.matrixWorld); skin.uniforms.endWay.value.copy(end).transformDirection(s.matrixWorld);
      lids.geometry.dispose(); lids.geometry = new THREE.BufferGeometry(); lids.geometry.setAttribute('position', new THREE.Float32BufferAttribute(tris, 3)); lids.matrixWorld.copy(s.matrixWorld);
      // how far out the cloth is along the arm, so that no camera stands inside it
      const line = []; for (let i = 0; i + 1 < mids.length; i++) for (let f = 0; f < 1; f += 0.1) line.push([mids[i].clone().lerp(mids[i + 1], f), 0]); for (let i = 0; i < P.count; i += 3) { q.fromBufferAttribute(P, i); let d = Infinity, c = null; for (const l of line) { const e = l[0].distanceToSquared(q); if (e < d) { d = e; c = l; } } c[1] = Math.max(c[1], Math.sqrt(d)); }
      const inside = (p) => line.some((l, i) => l[0].distanceTo(p) < 4 + Math.max(...line.slice(Math.max(0, i - 5), i + 6).map((m) => m[1])));
      views = []; for (let n = 0; n < 6; n++) {
        const f = 0.3 + n * 2.1, i = Math.min(mids.length - 2, Math.floor(f)), at = mids[i].clone().lerp(mids[i + 1], Math.min(1, f - i)), on = mids[i + 1].clone().sub(mids[i]).normalize(), u = new THREE.Vector3(0, 1, 0).cross(on).normalize(), v = on.clone().cross(u);
        for (let a = 0; a < 12; a++) for (const tilt of [-0.75, 0, 0.75]) for (const far of [130, 350, 1100]) { const t = a * Math.PI / 6, dir = u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v, Math.sin(t)).multiplyScalar(Math.cos(tilt)).addScaledVector(on, Math.sin(tilt)); const eye = at.clone().addScaledVector(dir, far); if (!inside(eye)) views.push([eye.applyMatrix4(s.matrixWorld), at.clone().applyMatrix4(s.matrixWorld), [n, a * 30, tilt, far]]); }
      }
      return { corners: P.count, scale };
    },
    count(swell = 0) {
      skin.uniforms.swell.value = swell; let sum = 0, seen = 0, most = 0; best = null;
      for (const [from, to, what] of views) {
        cam.position.copy(from); cam.up.set(0, 0, 1); cam.lookAt(to); cam.updateMatrixWorld(); r.render(bare, cam); const gl = r.getContext(); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
        let n = 0; for (let i = 0; i < px.length; i += 4) if (px[i] > 128) n++; if (n) { sum += n; seen++; } if (n > most) { most = n; best = { n, what, from, to }; }
      }
      return { sum, seen, of: views.length, most, what: best && best.what };
    },
    worst() { if (!best) return ''; cloth.color.set(0x777777); cam.position.copy(best.from); cam.lookAt(best.to); cam.updateMatrixWorld(); r.render(bare, cam); const u = r.domElement.toDataURL('image/png'); cloth.color.set(0x000000); return u; },
  };
}

await run(async () => {
  const args = process.argv.slice(2), take = (flag) => { const i = args.indexOf(flag); return i < 0 ? null : args.splice(i, 2)[1] || (() => { throw new UsageError(USAGE); })(); };
  const given = take('--root'), root = path.resolve(given || path.join(import.meta.dirname, '..')), only = take('--arm'), shots = take('--shots'), at = take('--site'), sizes = args.map(Number); if (sizes.some((n) => !(n >= 125 && n <= 230)) || only && !SIZES[only]) throw new UsageError(USAGE);
  const site = path.join(root, 'site'), looks = readFileSync(path.join(site, 'watch3d/kit/wrist-look.js'), 'utf8').includes('STYLES') ? WORN : OLD; if (shots) mkdirSync(shots, { recursive: true });
  const server = createServer((req, res) => {
    const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname), file = path.join(site, rel);
    if (rel === '/blank') { res.writeHead(200, { 'Content-Type': 'text/html' }).end('<!doctype html><style>html,body{margin:0;height:100%}#s{position:fixed;inset:0}</style><link rel="icon" href="data:,">'); return; }
    if (!file.startsWith(site + path.sep) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' }).end(readFileSync(file));
  });
  await new Promise((d) => server.listen(0, '127.0.0.1', d)); const base = at ? at.replace(/\/?$/, '/') : `http://127.0.0.1:${server.address().port}/`; let bad = 0, all = 0, looked = 0;
  await withPage({ width: 600, height: 450 }, async (page) => {
    if (at) await standIn(page, base);
    await page.goto(`${base}blank?quality=light`); await page.evaluate(`(${inPage})()`);
    for (const arm of only ? [only] : ['m', 'f']) {
      const mms = sizes.length ? sizes.filter((n) => n >= SIZES[arm][0] && n <= SIZES[arm].at(-1)) : SIZES[arm]; if (!mms.length) continue;
      await page.evaluate(`SKIN.open('${WATCH}', ${JSON.stringify({ arm, ...looks[0] })}, ${mms[0]})`); let tried = false;
      for (const mm of mms) for (const look of looks) {
        await page.evaluate(`SKIN.wear(${JSON.stringify(look)}, ${mm})`); const name = `${arm} ${mm} ${Object.values(look).join(' ')}`, c = await page.evaluate('SKIN.count()'); all++; looked += c.of;
        if (c.sum) { bad++; console.log(`BAD ${name}: skin through the cloth in ${c.seen} of ${c.of} views, ${c.sum} pixels, at most ${c.most} (place ${c.what[0]}, ${c.what[1]} degrees round, tilt ${c.what[2]}, ${c.what[3]} mm off)`); if (shots) writeFileSync(path.join(shots, `${name.replaceAll(' ', '-')}.png`), Buffer.from((await page.evaluate('SKIN.worst()')).split(',')[1], 'base64')); }
        else console.log(`${name}: none in ${c.of} views`);
        if (!tried && !c.sum) { tried = true; const s = await page.evaluate('SKIN.count(12)'); console.log(`  with the skin swollen by 12 mm: ${s.sum} pixels in ${s.seen} views`); if (!s.sum) { bad++; console.log('BAD: swollen skin is not found'); } }
      }
    }
    for (const m of page.messages) if (m.kind === 'error') { bad++; console.log(`BAD the page said: ${m.text.slice(0, 300)}`); }
  });
  server.close(); console.log(`${all} sleeves, ${looked} views, ${bad} bad`); console.log(bad ? 'FAIL' : 'PASS'); return bad ? 1 : 0;
});
