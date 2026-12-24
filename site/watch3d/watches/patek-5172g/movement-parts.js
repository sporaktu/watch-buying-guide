// The small finished parts the calibre is made of, on top of kit/finishes.js. Everything is laid out in the frame of movement-data.js: x = u, y = v, z = h.
//   const bag = new Bag();                          collects geometry by material and makes one mesh of each (draw calls are scarce)
//   slab(bag, outline, { holes, h: [h0, h1], bevel, top: S.stripes, edge: S.bevel })
//   screw(bag, S, at, r, h, deg)   pin(bag, S, at, r, h)   jewel(bag, S, at, r, h, { chaton })   sink(r) a hole for them
//   smooth(points)  a closed outline through measured points; a point [u, v, 1] is a sharp corner
//   engrave(bag, S.cut, strokes, h, width)  strokes cut into a flat top and gilt
import * as THREE from '../../vendor/three.module.js';
import { merge } from '../../kit/geo.js';
import { plate, wheel as kitWheel, jewel as kitJewel, screw as kitScrew, ringPts, centred, domed, crossings } from '../../kit/finishes.js';

export const at = (r, deg, c = [0, 0]) => [c[0] + r * Math.cos(deg * Math.PI / 180), c[1] + r * Math.sin(deg * Math.PI / 180)];
export const circle = (c, r, n = 40) => ringPts(r, n, c[0], c[1]);

export class Bag {
  constructor() { this.by = new Map(); this.outlines = []; }
  add(material, ...geos) {
    if (!this.by.has(material)) this.by.set(material, []);
    for (const g of geos) if (g) this.by.get(material).push(g.index ? g.toNonIndexed() : g);
    return this;
  }
  /** One mesh for each material. name: what the meshes are called; shadow false for what lies too deep to throw one. */
  meshes(name, shadow = true) {
    const out = [];
    for (const [m, list] of this.by) {
      // a finish that is laid out round each part's own middle needs the attribute on every piece of the mesh, the others must not have it
      const own = m.defines && 'FIN_OWN_CENTRE' in m.defines;
      for (const g of list) {
        for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', ...(own ? ['finCentre'] : [])].includes(k)) g.deleteAttribute(k);
        if (!g.attributes.uv) { const p = g.attributes.position, a = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { a[2 * i] = p.getX(i); a[2 * i + 1] = p.getY(i); } g.setAttribute('uv', new THREE.BufferAttribute(a, 2)); }
        if (own && !g.attributes.finCentre) centred(g, [0, 0]);
      }
      const o = new THREE.Mesh(merge(list), m); o.name = `${name}, ${m.name}`; o.castShadow = shadow; o.receiveShadow = true; out.push(o);
    }
    return out;
  }
  into(group, name, shadow) { this.home = group; group.userData.outlines = [...(group.userData.outlines || []), ...this.outlines]; const l = this.meshes(name, shadow); if (l.length) group.add(...l); return group; }
}

/** A closed curve through points read off a picture (centripetal Catmull-Rom); a point [u, v, 1] stays a sharp corner. step: about how long a piece of it is, mm. */
export function smooth(pts, step = 0.12) {
  const n = pts.length, out = [];
  const d = (a, b) => Math.sqrt(Math.max(1e-6, Math.hypot(a[0] - b[0], a[1] - b[1])));
  for (let i = 0; i < n; i++) {
    const p1 = pts[i], p2 = pts[(i + 1) % n];
    // past a sharp corner the curve goes on as if mirrored there
    const p0 = p1[2] ? [2 * p1[0] - p2[0], 2 * p1[1] - p2[1]] : pts[(i + n - 1) % n], p3 = p2[2] ? [2 * p2[0] - p1[0], 2 * p2[1] - p1[1]] : pts[(i + 2) % n];
    const t0 = 0, t1 = t0 + d(p0, p1), t2 = t1 + d(p1, p2), t3 = t2 + d(p2, p3), m = Math.max(1, Math.round(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let j = 0; j < m; j++) {
      const t = t1 + (t2 - t1) * j / m, L = (a, b, ta, tb) => [0, 1].map((k) => ((tb - t) * a[k] + (t - ta) * b[k]) / (tb - ta));
      const A1 = L(p0, p1, t0, t1), A2 = L(p1, p2, t1, t2), A3 = L(p2, p3, t2, t3), B1 = L(A1, A2, t0, t2), B2 = L(A2, A3, t1, t3);
      out.push(L(B1, B2, t1, t2));
    }
  }
  return out;
}
/** Points along a circle's arc between two directions in degrees (anticlockwise when to > from), both ends included. */
export function arcPts(c, r, from, to, step = 0.12) { const n = Math.max(1, Math.ceil(Math.abs(to - from) * Math.PI / 180 * r / step)); return Array.from({ length: n + 1 }, (_, i) => at(r, from + (to - from) * i / n, c)); }

/** Notes a part's outline and top for the shade map (movement-shade.js), and for tools that look for parts cutting into each other. */
export function note(bag, outline, h, holes = []) { if (note.log) note.log(bag, outline, h); if (bag) bag.outlines.push({ outline, holes, h: h[1] }); }

/** A bridge, lever or plate: a finished flat top and one polished, rounded bevel all round it and round its holes. Returns { top, edge }. */
export function slab(bag, outline, { holes = [], h, bevel = 0.13, holeBevel = 0.07, top, edge }) {
  // earcut silently drops a hole whose bevel runs into the outline's: say so instead
  for (const o of holes) {
    let least = Infinity;
    for (const q of o) outline.forEach((p, i) => { const r = outline[(i + 1) % outline.length], x = r[0] - p[0], y = r[1] - p[1], t = Math.max(0, Math.min(1, ((q[0] - p[0]) * x + (q[1] - p[1]) * y) / (x * x + y * y || 1))); least = Math.min(least, Math.hypot(q[0] - p[0] - t * x, q[1] - p[1] - t * y)); });
    if (least < bevel + holeBevel + 0.005) console.error(`movement: a hole at (${o[0][0].toFixed(2)}, ${o[0][1].toFixed(2)}) lies in the bevel of its part: ${(bevel + holeBevel + 0.005 - least).toFixed(3)} too near`);
  }
  note(bag, outline, h, holes);
  const p = plate(outline, { holes, z0: h[0], z1: h[1], bevel, holeBevel, steps: 4 });
  if (bag) bag.add(top, p.top).add(edge, p.edge);
  return p;
}
/** The hole a screw, pin or jewel of radius r stands in: hand it to slab's holes. */
export const sink = (c, r, gap = 0.07) => circle(c, r + gap, Math.max(20, Math.round((r + gap) * 48)));
/** What closes a sink below: a dark ring's floor. */
const floor = (c, r, h) => { const g = new THREE.CircleGeometry(r, 28).toNonIndexed(); g.translate(c[0], c[1], h); return g; };

/** A slotted steel screw with a flat black-polished head and a bright bevel, its top at h, slot at deg. Stands in a sink(c, r). */
export function screw(bag, S, c, r, h, deg = 0, { deep = 0.3, slot = 0.17 } = {}) {
  const s = kitScrew(c, r, h - deep, h, deg, { slot, bevel: Math.min(0.06, r * 0.12) });
  bag.add(S.cap, domed(s.head, c, r, 0.07)).add(S.steel(95), s.slot).add(S.dark, floor(c, r + 0.08, h - deep));
}
/** A steady pin: a small polished dome in its own polished ring. */
export function pin(bag, S, c, r, h) {
  const p = [[0, 0.32], [0.3, 0.3], [0.62, 0.2], [0.85, 0.02], [0.92, -0.35]].map(([x, z]) => new THREE.Vector2(x * r, z * r)).reverse();
  const g = new THREE.LatheGeometry(p, 20); g.rotateX(Math.PI / 2); g.translate(c[0], c[1], h); bag.add(S.mirror, g).add(S.dark, floor(c, r + 0.06, h - 0.12));
}
/** A ruby in its polished countersink, or in a gold chaton of that width; the pivot shows in the middle. */
export function jewel(bag, S, c, r, h, { chaton = 0, pivot = true } = {}) {
  const j = kitJewel(c, r, h, { chaton, pivot, segs: 32 });
  bag.add(S.ruby, j.stone).add(S.dark, floor(c, r + chaton + 0.08, h - r * 0.5));
  if (j.pivot) bag.add(S.mirror, j.pivot);
  if (j.chaton) bag.add(S.rose, j.chaton);
}
/** A toothed or smooth wheel about c, grained round its own middle. spec: kit wheel()'s. Turning wheels: leave c at [0, 0] and move their mesh. */
export function gear(bag, S, spec, c = [0, 0], { top = S.gilt, edge = S.giltEdge } = {}) {
  const { r, teeth = 0, depth = 0.12, rim = r * 0.16, hub = r * 0.24, spokes = 5, spokeW = r * 0.12, phase = 0 } = spec;
  note(bag, circle(c, r, 72), [spec.z0, spec.z1], spokes ? crossings(hub, r - (teeth ? depth : 0) - rim, spokes, spokeW, { phase }).map((l) => l.map((q) => [q[0] + c[0], q[1] + c[1]])) : []);
  const w = kitWheel(spec); for (const g of [w.top, w.edge]) g.translate(c[0], c[1], 0);
  bag.add(top, centred(w.top, c)).add(edge, w.edge);
}
/**
 * Strokes engraved in a flat top and gilt: polylines [[u, v], ...] in mm. Each becomes a ribbon that lies on the metal; its normals lean into the cut from
 * both sides (a third number in a point is the width there), so one flank takes the light and the other stays deep, as the maker's macros show. round: both ends rounded.
 */
export function engrave(bag, material, strokes, h, width = 0.1, lean = 0.75) {
  const P = [], N = [], across = [[-1, lean * 1.9], [-0.76, lean * 1.3], [-0.42, lean * 0.4], [0.42, -lean * 0.4], [0.76, -lean * 1.3], [1, -lean * 1.9]]   // a round-bottomed groove: steep and dark at its lips, bright along the middle [R] the macro of the serial number;
  const quad = (a, b, c, d) => { for (const q of [a, b, c, a, c, d]) { P.push(...q[0]); N.push(...q[1]); } };
  for (const s of strokes) {
    const l = s.filter((p, i) => !i || Math.hypot(p[0] - s[i - 1][0], p[1] - s[i - 1][1]) > 1e-4), n = l.length; if (n < 2) continue;
    const shut = Math.hypot(l[0][0] - l[n - 1][0], l[0][1] - l[n - 1][1]) < 1e-3;
    const seg = (i) => { const a = l[i], b = l[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
    const rows = l.map((p, i) => {
      const a = i ? seg(i - 1) : shut ? seg(n - 2) : seg(0), b = i < n - 1 ? seg(i) : shut ? seg(0) : seg(n - 2);
      let t = [a[0] + b[0], a[1] + b[1]]; const q = Math.hypot(...t) || 1; t = [t[0] / q, t[1] / q];
      const k = Math.min(1.6, 1 / Math.max(0.5, t[0] * a[0] + t[1] * a[1])), m = [-t[1], t[0]];
      const wide = p[2] || width; return across.map(([x, w]) => { const z = 1 / Math.hypot(1, w); return [[p[0] + m[0] * x * k * wide / 2, p[1] + m[1] * x * k * wide / 2, h + 0.006], [m[0] * w * z, m[1] * w * z, z]]; });
    });
    for (let i = 0; i + 1 < n; i++) for (let j = 0; j + 1 < across.length; j++) quad(rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]);
    if (!shut) for (const [i, sgn] of [[0, -1], [n - 1, 1]]) {
      const t = i ? seg(n - 2) : seg(0), p = l[i], width_ = p[2] || width, m = [-t[1], t[0]], K = 6, mid = [[p[0], p[1], h + 0.006], [0, 0, 1]];
      const rim = Array.from({ length: K + 1 }, (_, j) => { const a = Math.PI * j / K, x = Math.cos(a), y = Math.sin(a) * sgn, d = [m[0] * x + t[0] * y, m[1] * x + t[1] * y], e = lean * 1.9, z = 1 / Math.hypot(1, e); return [[p[0] + d[0] * width_ / 2, p[1] + d[1] * width_ / 2, h + 0.006], [-d[0] * e * z, -d[1] * e * z, z]]; });
      for (let j = 0; j < K; j++) for (const q of sgn > 0 ? [mid, rim[j + 1], rim[j]] : [mid, rim[j], rim[j + 1]]) { P.push(...q[0]); N.push(...q[1]); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  bag.add(material, g); return g;
}
export { centred, domed };
