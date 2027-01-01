// Whether the cloth of the wrist view keeps off the watch: every sleeve, every place of its cuff, every wrist size, both arms, any watches.
//
//   node tools/cloth-check.mjs [--part 1/4] [--arm m|f] [--sizes 160,193,215] [watch ...]     all watches, if none is named; about half a minute a watch
//
// It needs no browser: the page is stubbed, the view itself (site/watch3d/kit/wrist.js) puts the watch on and cuts the cloth, and what is
// measured is the cloth's own triangles against the watch's.
//   back, and a sleeve that ends higher up: all of the cloth stays GAP mm or more behind the watch, its crown and its band.
//   half and over: wherever cloth is over the watch it is outside it, by at least TOUCH mm. It may lie on it; it may not cut into it.
//   The room's light on the arm is taken in from over the cloth, never from inside the cuff.
//   All the way up, hair at its heaviest ends before the watch does.
// On every watch one cuff is measured again with its cloth let in by 1 mm, which has to be found.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
const S = pathToFileURL(path.join(path.dirname(path.dirname(fileURLToPath(import.meta.url))), 'site/watch3d')).href + '/', GAP = 2.95, TOUCH = 0.05;

// ---- A page that is not there -------------------------------------------------------------------------------------------------
const DATA = new Uint8ClampedArray(4 * 512 * 512), ANY = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : k === 'then' || k === Symbol.iterator ? undefined : k === 'data' ? DATA : k === 'width' || k === 'height' ? 10 : ANY, apply: () => ANY, construct: () => ANY, set: () => true }), any = () => ANY;
class El { constructor() { this.style = { setProperty() {}, removeProperty() {} }; this.dataset = {}; this.children = []; this.classList = { add() {}, toggle() {}, remove() {} }; this.width = this.height = 8; } append(...a) { for (const c of a) if (c instanceof El) { c.parentElement = this; this.children.push(c); } } appendChild(c) { this.append(c); return c; } addEventListener() {} setAttribute() {} remove() {} before() {} prepend() {} focus() {} replaceChildren(...a) { this.children = []; this.append(...a); } getContext() { const me = this; return this.pen ||= new Proxy(function () {}, { get: (t, k) => k === 'canvas' ? me : ANY[k], set: () => true }); } querySelector() { return null; } querySelectorAll() { return []; } }
globalThis.document = { createElement: () => new El(), createElementNS: () => new El(), fonts: { load: async () => [], check: () => true, add() {}, ready: Promise.resolve() }, addEventListener() {}, dispatchEvent() {}, documentElement: new El(), body: new El() };
globalThis.Path2D ??= class { constructor() { return any(); } }; globalThis.window ??= globalThis; globalThis.addEventListener ??= () => {}; globalThis.removeEventListener ??= () => {}; globalThis.ImageData ??= class { constructor(a, b) { this.data = DATA; } }; globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} }); globalThis.FontFace ??= class { load() { return Promise.resolve(this); } };
globalThis.OffscreenCanvas ??= class extends El {}; globalThis.requestAnimationFrame ??= (f) => setTimeout(f, 0); globalThis.location ??= { search: '', href: 'http://x/', pathname: '/' };
const THREE = await import(S + 'vendor/three.module.js'), { makeWrist } = await import(S + 'kit/wrist.js');
const warn = console.warn, error = console.error; console.warn = console.error = () => {};
const renderer = new Proxy({ capabilities: { maxTextureSize: 2048, getMaxAnisotropy: () => 4 }, getPixelRatio: () => 1, coordinateSystem: THREE.WebGLCoordinateSystem, getRenderTarget: () => null }, { get: (t, k) => t[k] ?? any() });
const KEYS = new Set([...readFileSync(new URL(S + 'kit/materials.js'), 'utf8').matchAll(/\bM\.(\w+)|^\s+(\w+):/gm)].map(m => m[1] || m[2]).filter(Boolean));
for (const k of ['brushN', 'brushC']) KEYS.add(k);
globalThis.fetch = async (u) => ({ ok: true, status: 200, text: async () => readFileSync(new URL(String(u).split('?')[0]), 'utf8') });
function pictured(k) { const m = new THREE.MeshPhysicalMaterial({ name: String(k) }); m.image = { data: new Uint8ClampedArray(4 * 64 * 64), width: 64, height: 64 }; for (const k of ['map', 'normalMap', 'roughnessMap']) m[k] = new THREE.DataTexture(new Uint8Array(16), 2, 2); return m; }
async function build(name) {
  const [watch, version] = name.split('='), M = new Proxy(Object.fromEntries([...KEYS].map(k => [k, pictured(k)])), { get: (t, k) => typeof k === 'symbol' ? undefined : (t[k] ??= pictured(k)) });
  const mod = await import(`${S}watches/${watch}/index.js`), straps = (mod.about.straps || []).map(s => s.id), strap = straps.includes(version) ? version : straps[0];
  return mod.build({ M, renderer, frozen: true, model: version, ...(strap ? { strap } : {}) });
}

// ---- Measuring ----------------------------------------------------------------------------------------------------------------
const X0 = -70, STEP = 0.5, ROWS = 240, COLS = 360, seen = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
/** Every place of a mesh, no further than `fine` apart: fn(x, y, z), z from the arm's middle. */
function walk(o, z0, fine, fn, from = -Infinity) {
  const p = o.geometry.getAttribute('position'), ix = o.geometry.index, m = new THREE.Matrix4(), im = new THREE.Matrix4(), v = new THREE.Vector3(), n = ix ? ix.count : p.count, P = new Float32Array(p.count * 3);
  for (let c = 0; c < (o.isInstancedMesh ? o.count : 1); c++) {
    m.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(c, im); m.multiply(im); } for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(m).toArray(P, 3 * i);
    for (let i = 0; i + 2 < n; i += 3) {
      const [a, b, d] = [0, 1, 2].map((k) => 3 * (ix ? ix.getX(i + k) : i + k)); if (Math.max(P[a], P[b], P[d]) < from) continue;
      let far = 0; for (let k = 0; k < 3; k++) far = Math.max(far, Math.abs(P[b + k] - P[a + k]), Math.abs(P[d + k] - P[a + k]), Math.abs(P[d + k] - P[b + k]));
      const q = Math.max(1, Math.min(160, Math.ceil(far / fine))); for (let s = 0; s <= q; s++) for (let t = 0; t <= q - s; t++) { const u = s / q, w = t / q, r = 1 - u - w; fn(P[a] * r + P[b] * u + P[d] * w, P[a + 1] * r + P[b + 1] * u + P[d + 1] * w, P[a + 2] * r + P[b + 2] * u + P[d + 2] * w - z0); }
    }
  }
}
const cell = (x, y, z) => { const i = Math.floor((x - X0) / STEP); return i < 0 || i >= ROWS ? -1 : i * COLS + Math.floor((Math.atan2(y, z) / (2 * Math.PI) + 1) * COLS) % COLS; };

const args = process.argv.slice(2), opt = (k) => { const i = args.indexOf(k); return i < 0 ? null : args.splice(i, 2)[1]; }, part = opt('--part'), armOf = opt('--arm'), sizesOf = opt('--sizes');
let ids = args.length ? args : readdirSync(new URL(S + 'watches'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort(); if (part) { const [n, of] = part.split('/').map(Number); ids = ids.filter((_, i) => i % of === n - 1); }
// a cloth for each way a sleeve is cut
const CUTS = [['short', 'gray'], ['short', 'green'], ['short', 'oxford'], ['rolled', 'white'], ['long', 'gray'], ['long', 'green'], ['long', 'oxford'], ['dress', 'white'], ['blouse', 'ivory'], ['suit', 'navy'], ['fleece', 'gray']];
const { STYLES } = await import(S + 'kit/wrist-look.js'); let bad = 0, tried = 0, least = Infinity, near = Infinity; const went = {};
for (const id of ids) {
  const b = await build(id); b.group.updateMatrixWorld(true); let low = Infinity, close = Infinity, found = null, stops = 0, overs = 0;
  for (const arm of armOf ? [armOf] : ['m', 'f']) {
    const scene = new THREE.Scene(), w = makeWrist({ renderer, scene, camera: new THREE.PerspectiveCamera(), container: new El(), ask: {}, look: { arm, shirt: 'none' } });
    await w.ready(); w.fetched(); let opened = false;
    for (const mm of sizesOf ? sizesOf.split(',').map(Number) : arm === 'm' ? [130, 160, 193, 215, 230] : [125, 150, 175, 200]) {
      w.resize(mm); if (!opened) { w.open(b.group, 'wearer'); opened = true; }
      let watch = null;
      for (const [shirt, cloth] of CUTS) for (const cuff of STYLES[shirt].cuffed ? ['back', 'half', 'over'] : ['back']) {
        w.setLook({ shirt, cloth, cuff, hair: 100 }); await w.ready(); w.fetched(); scene.updateMatrixWorld(true); b.group.updateMatrixWorld(true); tried++;
        const sleeve = scene.getObjectByName('wrist sleeve'), z0 = sleeve.position.z, say = (t) => { bad++; console.log(`BAD ${id} ${arm} ${mm} ${shirt} ${cloth} ${cuff}: ${t}`); };
        if (!watch) { watch = { far: new Float32Array(ROWS * COLS), from: Infinity }; b.group.traverse((o) => { const t = o.isMesh && [].concat(o.material)[0]; if (o.isMesh && o.geometry.getAttribute('position') && seen(o) && o.name !== 'glints' && !(t && t.visible === false)) walk(o, z0, 0.5, (x, y, z) => { if (x < watch.from) watch.from = x; const c = cell(x, y, z), r = Math.hypot(y, z); if (c >= 0 && r > watch.far[c]) watch.far[c] = r; }); }); }
        let to = -Infinity; const cut = (by) => { const mine = new Float32Array(ROWS * COLS).fill(Infinity); walk(sleeve, z0, 0.4, (x, y, z) => { if (x > to) to = x; const c = cell(x, y, z), r = Math.hypot(y, z) - by; if (c >= 0 && r < mine[c]) mine[c] = r; }, X0); return mine; };
        const air = (mine) => { let d = Infinity, at = 0; for (let i = 0; i < mine.length; i++) if (watch.far[i] && mine[i] - watch.far[i] < d) { d = mine[i] - watch.far[i]; at = i; } return [d, at]; }, mine = cut(0);
        const under = w.report.under, lies = under && to > watch.from;
        if (!lies) { const d = watch.from - to; if (d < near) near = d; if (d < close) close = d; if (d < GAP) say(`the cloth ends ${d.toFixed(2)} mm behind the watch`); }
        else {
          const [d, at] = air(mine);
          if (d < low) low = d; if (d < least) least = d; if (d < TOUCH) say(`the cloth is ${d.toFixed(2)} mm off the watch at x ${(X0 + STEP * Math.floor(at / COLS)).toFixed(1)}, ${at % COLS} degrees`);
          let top = -Infinity; walk(sleeve, z0, 1, (x, y, z) => { if (Math.abs(x) < 4 && Math.abs(y) < 4 && z > top) top = z; }, -4); const over = w.report.eye - z0 - top;
          if (over < 1) say(`the room would be taken in from ${(-over).toFixed(1)} mm under the cloth, and the arm go dark`);
          if (found === null && shirt === 'long') found = air(cut(1))[0] < TOUCH;
        }
        if (under) { if (under.stops) stops++; else overs++; const k = `${arm} ${mm} ${shirt}/${cloth}`; if (cuff === 'over') { const g = went[k] ||= [0, 0]; g[under.stops ? 1 : 0]++; } }
        if (shirt === 'short' && cloth === 'gray') { let tip = -Infinity; const h = scene.getObjectByName('wrist hair'), p = h.geometry.getAttribute('position'), k = h.parent.scale.x; for (let i = 0; i < p.count; i++) tip = Math.max(tip, p.getX(i) * k); if (tip > watch.from - 0.5 && mm >= 150) say(`a hair reaches ${(tip - watch.from).toFixed(2)} mm into the watch`); }
      }
    }
    try { w.dispose(); } catch (e) { /* the stubbed page */ }
  }
  if (!found) { bad++; console.log(`BAD ${id}: cloth let in by 1 mm is not found (${low.toFixed(2)} mm of air)`); }
  console.log(`${id}: over it ${overs} times, ${low === Infinity ? '' : `${low.toFixed(2)} mm off at the least; `}stopped ${stops} times; behind it by ${close.toFixed(2)} mm`);
}
console.log(`${ids.length} watches, ${tried} sleeves, ${bad} bad; nearest over a watch ${least.toFixed(2)} mm, nearest behind one ${near.toFixed(2)} mm`);
console.log('cuffs that go all the way over, of those tried: ' + Object.entries(went).map(([k, [a, c]]) => `${k} ${a}/${a + c}`).join(', '));
process.exit(bad ? 1 : 0);
