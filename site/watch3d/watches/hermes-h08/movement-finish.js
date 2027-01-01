// The metals and stones of the H1837, and the small geometry tools its parts share. Every material takes vertex colors (gray, 0..1: how much of
// the room a point sees) and is lit in the display case by its own share (userData.sparkle): the case would dim brushed steel to about half.
import * as THREE from '../../vendor/three.module.js';
import { makeFinishes } from '../../kit/finishes.js';
import { area, ccw, moved } from './movement-shapes.js';

/** Colors [R], by eye against back-tt.png and beyondthedial-11: pale rhodium, yellow gold wheels, purple stones. */
export function makeMetals(M) {
  const K = makeFinishes(M), own = [K.gold, K.rose, K.blued, K.ruby, K.shadow];
  const tag = (m, strength, room) => { m.vertexColors = true; m.userData.sparkle = { strength, ...(room ? { room } : {}) }; return m; };
  const plain = (color, roughness, strength, more = {}) => tag(new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, ...more }), strength);
  const mats = {
    // brushed in long arcs that lean the same way over the whole caliber: a middle far outside it
    face: tag(K.grain({ centre: [-26, -9], fine: 0.03, color: 0xcbcaca, roughness: 0.33, relief: 0.12, tone: 0.22, anisotropy: 0.75 }), 0.84),
    frost: plain(0xb4b2b1, 0.58, 0.8, { side: THREE.DoubleSide }),
    edge: plain(0xe2e2e4, 0.2, 0.9),
    pearl: tag(K.perlage({ pitch: 1.05, spot: 1.05, dish: 0.08, tone: 0.1, color: 0xc4c4c6, roughness: 0.42, anisotropy: 0.6 }), 0.72),
    ray: tag(K.sunburst({ rays: 520, color: 0xd4d4d6, roughness: 0.3 }), 0.9),
    gold: tag(K.grain({ centre: [0, 0], fine: 0.05, color: 0xf0c470, roughness: 0.27, relief: 0.05, tone: 0.12, anisotropy: 0.5 }), 0.95),
    sink: tag(K.grain({ centre: [0, 0], fine: 0.05, color: 0xaab0ac, roughness: 0.36, relief: 0.05, tone: 0.12, anisotropy: 0.6 }), 0.8),      // [R] circular, a little greener than the bridge
    steel: plain(0xc9c9cc, 0.3, 0.9),
    dark: tag(new THREE.MeshStandardMaterial({ color: 0x232326, metalness: 0.4, roughness: 0.55 }), 0.8),
    stone: tag(new THREE.MeshPhysicalMaterial({ color: 0x7a2a9c, metalness: 0.45, roughness: 0.14, ior: 1.77, clearcoat: 0.35, clearcoatRoughness: 0.05, emissive: 0x2c0838, emissiveIntensity: 0.2 }), 0.9),
    rotor: tag(K.sunburst({ rays: 1500, color: 0xcbcaca, roughness: 0.33, relief: 0.12, tone: 0.22, anisotropy: 0.75 }), 0.84),
  };
  own.push(...Object.values(mats));
  return { mats, dispose() { for (const m of own) m.dispose(); } };
}

export const loose = (g) => {
  const o = g.index ? g.toNonIndexed() : g, n = o.attributes.position.count;
  if (!o.attributes.uv) o.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  for (const k of Object.keys(o.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) o.deleteAttribute(k);
  return o;
};
/** Vertex colors: one gray, or f(z, x, y). */
export function shade(g, f = 1) {
  const o = loose(g), p = o.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) c.fill(typeof f === 'number' ? f : f(p.getZ(i), p.getX(i), p.getY(i)), i * 3, i * 3 + 3);
  o.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return o;
}
const pack = (P, N) => { const g = new THREE.BufferGeometry(), U = []; for (let i = 0; i < P.length; i += 3) U.push(P[i], P[i + 1]); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return g; };
/** A flat face at z looking up, with holes. lost: how much of it the triangulation dropped or filled, mm2. */
export function sheet(outline, z, holes = []) {
  const v = [ccw(outline), ...holes].map((l) => l.map((p) => new THREE.Vector2(p[0], p[1]))), all = v.flat(), P = [], N = []; let sum = 0;
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v[0], v.slice(1))) {
    const A = all[a], B = all[b], C = all[c], k = (B.x - A.x) * (C.y - A.y) - (C.x - A.x) * (B.y - A.y); sum += Math.abs(k) / 2;
    for (const q of k > 0 ? [A, B, C] : [A, C, B]) { P.push(q.x, q.y, z); N.push(0, 0, 1); }
  }
  const g = pack(P, N); g.userData.lost = Math.abs(sum - (Math.abs(area(outline)) - holes.reduce((s, h) => s + Math.abs(area(h)), 0)));
  return g;
}
/** The wall of a sunk figure: from its outline at z down to z - deep, leaning in by `lean`. out: the outline stands round metal, not round a hole. */
export function sunk(loop, z, deep, lean = 0.022, out = false) {
  const top = ccw(loop), low = moved(top, out ? -lean : lean), n = top.length, P = [], N = [], t = out ? 1 : -1;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = top[i], b = top[j], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = [t * (b[1] - a[1]) / l * 0.82, -t * (b[0] - a[0]) / l * 0.82, 0.57], c = low[i], d = low[j];
    const A = [...a, z], B = [...b, z], C = [...c, z - deep], E = [...d, z - deep];
    for (const q of out ? [A, C, B, B, C, E] : [A, B, C, B, E, C]) { P.push(...q); N.push(...k); }
  }
  return pack(P, N);
}
/** A turned part about p: [[radius, z], ...] from the middle outward, its faces looking up and out. */
export function turned(p, profile, segs = 48) {
  const g = new THREE.LatheGeometry(profile.map((q) => new THREE.Vector2(q[0], q[1])).reverse(), segs);
  g.rotateX(Math.PI / 2); g.translate(p[0], p[1], 0);
  const a = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < a.count; i++) u.setXY(i, a.getX(i), a.getY(i));
  return loose(g);
}
/** Soft shade lying at z round an outline that stands over it: black, fading out over w mm. */
export function halo(loop, z, w, dark, inside = 0.12) {
  const l = ccw(loop), rows = [[-inside, dark], [0, dark], [0.35 * w, dark * 0.5], [w, 0]].map(([d, a]) => [moved(l, -d), a]), n = l.length, P = [], C = [];
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const j = (i + 1) % n, put = (q, r) => { P.push(rows[r][0][q][0], rows[r][0][q][1], z); C.push(0, 0, 0, rows[r][1]); }; put(i, k); put(i, k + 1); put(j, k + 1); put(i, k); put(j, k + 1); put(j, k); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); return g;
}
