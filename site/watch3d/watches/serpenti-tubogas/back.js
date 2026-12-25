// The case back: a flat polished plate of the drop's shape with a raised, rounded rim, held by three slotted screws; behind it, let into
// the neck, a small piece with two more. Shape, places and lettering after Sotheby's picture of a steel SP 35 S.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, bevelPlate, merge } from '../../kit/geo.js';
import { wordmark, letters, place, sheet } from '../octo-finissimo/logo.js';
import { D, dropAt } from './dims.js';
import { underAt } from './case.js';

const { PI, cos, sin, min, max, hypot } = Math, TAU = 2 * PI;

// NOT IN DIMS, all [E] read as shares of the plate on that picture, which is taken at a slant.
const EDGE = 0.35;                       // the plate's edge stands in from the bezel's outline by this
const RIM = 1.95, FLAT = 0.16;           // where the flat begins, in from the bezel's outline; how far it lies under the rim's crest
const CREST = 1.2;
const SCREW = { r: 0.8, slot: 0.13, inset: 1.85, low: 6.05, neck: [5.3, -17.0] };
const NECK = { top: 7.3, foot: 6.95, end: -18.5, gap: 0.13, proud: 0.05 };

const deepOf = (x, y) => underAt(x, y) - 0.04;                 // the seam between plate and body
/** The plate's height at d in from the bezel's outline: the rounded rim, its crest at 0, and the flat. */
const plateZ = (d) => (d >= RIM ? FLAT : d >= CREST ? FLAT * ((d - CREST) / (RIM - CREST)) ** 2 : 0.8 * (1 - Math.sqrt(max(0, 1 - ((CREST - d) / (CREST - EDGE)) ** 2))));
const insetAt = (x, y) => { let best = 99; for (let i = 0; i < 720; i++) { const p = dropAt(D.RIM, TAU * i / 720); best = min(best, hypot(p[0] - x, p[1] - y)); } return best; };

/** A shape without what lies inside a round hole: every triangle that reaches into it is trimmed along the hole's edge. */
function bored(g, holes, sides = 48) {
  const P = g.getAttribute('position'), N = g.getAttribute('normal'), I = g.index.array, p = [], n = [];
  const put = (poly) => { for (let i = 2; i < poly.length; i++) for (const v of [poly[0], poly[i - 1], poly[i]]) { p.push(v[0], v[1], v[2]); const l = hypot(v[3], v[4], v[5]) || 1; n.push(v[3] / l, v[4] / l, v[5] / l); } };
  const cut = (poly, nx, ny, c, keepOut) => {
    const out = []; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], da = (a[0] * nx + a[1] * ny - c) * keepOut, db = (b[0] * nx + b[1] * ny - c) * keepOut; if (da >= 0) out.push(a); if ((da > 0 && db < 0) || (da < 0 && db > 0)) { const t = da / (da - db); out.push(a.map((v, k) => v + (b[k] - v) * t)); } });
    return out;
  };
  for (let i = 0; i < I.length; i += 3) {
    let list = [[0, 1, 2].map((k) => { const q = I[i + k]; return [P.getX(q), P.getY(q), P.getZ(q), N.getX(q), N.getY(q), N.getZ(q)]; })];
    for (const [x, y, r] of holes) list = list.flatMap((poly) => {
      const lo = (k) => min(...poly.map((v) => v[k])), hi = (k) => max(...poly.map((v) => v[k]));
      if (lo(0) > x + r || hi(0) < x - r || lo(1) > y + r || hi(1) < y - r) return [poly];
      const kept = []; let rest = poly;
      for (let k = 0; k < sides && rest.length > 2; k++) { const a = TAU * (k + 0.5) / sides, nx = cos(a), ny = sin(a), c = x * nx + y * ny + r * cos(PI / sides), o = cut(rest, nx, ny, c, 1); if (o.length > 2) kept.push(o); rest = cut(rest, nx, ny, c, -1); }
      return kept;
    });
    list.forEach(put);
  }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return out;
}

/** The plate: { rim, flat, seam }. The rim runs from the seam round its crest to the flat; the seam is the dark joint over it. */
function plate(holes) {
  const N = 300, at = (j, d) => dropAt(D.RIM, TAU * j / N, d), run = [];
  for (let i = 0; i <= 12; i++) { const a = i / 12 * PI / 2; run.push(CREST - (CREST - EDGE) * cos(a)); }
  for (let i = 1; i <= 8; i++) run.push(CREST + (RIM - CREST) * i / 8);
  const rim = gridGeo(run.length + 4, N, (i, j, out) => {
    const k = i - 4, [d, over] = k >= 0 ? [run[k], 0] : [[EDGE + 0.35, 0.3], [EDGE + 0.09, 0.012], [EDGE + 0.027, -0.012], [EDGE, -0.075]][i], q = at(j, d), top = deepOf(...at(j, EDGE));
    out[0] = q[0]; out[1] = q[1]; out[2] = k >= 0 ? plateZ(d) : top + over;
  }, null, { closedJ: true, flip: true });
  const flat = gridGeo(5, N, (i, j, out) => { const q = at(j, RIM), t = 1 - i / 4; out[0] = D.C[0] + (q[0] - D.C[0]) * t; out[1] = D.C[1] + (q[1] - D.C[1]) * t; out[2] = FLAT; }, null, { closedJ: true , flip: true });
  const seam = gridGeo(2, N, (i, j, out) => { const q = at(j, EDGE + 0.2), top = deepOf(...at(j, EDGE)); out[0] = q[0]; out[1] = q[1]; out[2] = top + (i ? 0.02 : 0.3); }, null, { closedJ: true, flip: true });
  return { rim: bored(rim, holes), flat: bored(flat, holes), seam };
}

/** The piece in the neck, a hair proud of the body, its upper edge along the plate's. */
const neckZ = (x, y) => underAt(x, y) - NECK.proud;
function neckPiece(holes) {
  const edge = (x) => { let a = PI / 2, b = PI; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (dropAt(D.RIM, m, EDGE - NECK.gap)[0] > x) a = m; else b = m; } return dropAt(D.RIM, a, EDGE - NECK.gap)[1]; };
  const M = 40, R = 14, soft = [[0, 0.3], [0, 0.07], [0.012, 0.03], [0.04, 0.006], [0.09, 0]];                // [in from the edge, down from the face]
  const line = (n, long) => [...soft.map(([d, h]) => [d / long, h]), ...Array.from({ length: n }, (_, i) => [0.09 / long + (1 - 0.18 / long) * (i + 1) / (n + 1), 0]), ...soft.map(([d, h]) => [1 - d / long, h]).reverse()];
  const across = line(M, 14), along = line(R, 3);
  return bored(gridGeo(along.length, across.length, (i, j, out) => {
    const [v, a] = along[i], [u, b] = across[j], half = NECK.top + (NECK.foot - NECK.top) * v, x = (2 * u - 1) * half, y0 = edge(Math.abs(x)), y = y0 + (NECK.end - y0) * v;
    out[0] = x; out[1] = y; out[2] = neckZ(x, y) + max(a, b);
  }, null, { flip: true }), holes);
}

/** A slotted screw head in its bore. x, y; zAt: the height of the face round it; turn: how its slot lies, degrees. */
function screw([x, y], zAt, turn, slope) {
  const { r, slot } = SCREW, head = r - 0.07, a0 = Math.asin(slot / head), half = [], T = 0.03;
  for (let i = 0; i <= 28; i++) { const a = a0 + (PI - 2 * a0) * i / 28; half.push([head * cos(a), head * sin(a)]); }
  const D0 = new THREE.Matrix4(), e = 0.05, z = max(zAt(x, y), 0), gx = slope ? (zAt(x + e, y) - zAt(x - e, y)) / (2 * e) : 0, gy = slope ? (zAt(x, y + e) - zAt(x, y - e)) / (2 * e) : 0;
  // made looking along +z, then turned to look out of the back, square to the face there
  const w = new THREE.Vector3(gx, gy, -1).normalize(), u = new THREE.Vector3(cos(turn * PI / 180), sin(turn * PI / 180), 0); u.addScaledVector(w, -u.dot(w)).normalize(); const v = new THREE.Vector3().crossVectors(w, u);
  D0.makeBasis(u, v, w).setPosition(x, y, z);
  const heads = [half, half.map(([p, q]) => [-p, -q])].map((h) => bevelPlate(h, -0.5, -T, 0.05).applyMatrix4(D0));
  const bore = gridGeo(2, 48, (i, j, out) => { const a = TAU * (j + 0.5) / 48 + PI / 48, px = x + r * cos(a), py = y + r * sin(a); out[0] = px; out[1] = py; out[2] = zAt(px, py) + (i ? 0.6 : 0); }, null, { closedJ: true });
  const floor = new THREE.CircleGeometry(r + 0.02, 40).translate(0, 0, -T - 0.24).applyMatrix4(D0);
  return { heads: merge(heads), dark: merge([bore, floor]) };
}

/** What is written on the plate, as seen from behind. Engraved: a dark ground in each letter, and the light along its lower lip. */
function engraving(lines, dark, light, name) {
  const g = new THREE.Group(); g.name = name;
  const seen = (dx, dy) => lines.flatMap((c) => place(c, { x: -dx, y: dy, behind: true }));
  const lip = new THREE.Mesh(sheet(seen(0.03, -0.045), FLAT - 0.02, true), light), ground = new THREE.Mesh(sheet(seen(0, 0), FLAT - 0.04, true), dark);
  lip.name = `${name} lip`; ground.name = name; g.add(lip, ground); return g;
}
const shifted = (c, dx, dy) => c.map(({ outer, holes }) => ({ outer: outer.map(([x, y]) => [x + dx, y + dy]), holes: holes.map((h) => h.map(([x, y]) => [x + dx, y + dy])) }));
/** Words bent gently upwards along a circle of radius r. */
const bowed = (c, r) => { const f = ([x, y]) => [(r + y) * sin(x / r), (r + y) * cos(x / r) - r]; return c.map(({ outer, holes }) => ({ outer: outer.map(f), holes: holes.map((h) => h.map(f)) })); };

// The small sans: the octo's one-stroke alphabet, and the four letters it lacks, on a capital height of 1 from -0.5 to 0.5, w wide strokes.
const box = (x0, y0, x1, y1) => ({ outer: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], holes: [] });
const OWN = {
  F: [0.52, (w) => [box(0, -0.5, w, 0.5), box(0, 0.5 - w, 0.52, 0.5), box(0, -0.05, 0.46, -0.05 + w)]],
  N: [0.68, (w) => [box(0, -0.5, w, 0.5), box(0.68 - w, -0.5, 0.68, 0.5), { outer: [[0, 0.5], [0.68 - 1.15 * w, -0.5], [0.68, -0.5], [1.15 * w, 0.5]], holes: [] }]],
  U: [0.66, (w) => { const arc = (r, k, a, b) => Array.from({ length: 21 }, (_, i) => { const t = PI + PI * (a + (b - a) * i / 20); return [0.33 + r * cos(t), -0.2 + k * sin(t)]; }); return [box(0, -0.21, w, 0.5), box(0.66 - w, -0.21, 0.66, 0.5), { outer: [...arc(0.33, 0.315, 0, 1), ...arc(0.33 - w, 0.315 - w, 1, 0)], holes: [] }]; }],
  Q: [0.8, (w) => [{ outer: [[0.44, -0.2], [0.44 + 0.8 * w, -0.12], [0.86, -0.47], [0.86 - 0.8 * w, -0.56]], holes: [] }]],
};
function sans(text, cap, width, w = 0.145) {
  let x = 0; const out = [];
  const put = (c, dx) => out.push(...shifted(c, dx, 0)), scaled = (c) => c.map(({ outer, holes }) => ({ outer: outer.map(([a, b]) => [a * cap, b * cap]), holes }));
  for (const ch of text) {
    if (ch === ' ') { x += 0.6 * cap; continue; }
    const own = OWN[ch], base = ch === 'Q' ? 'O' : ch; let wide;
    if (!own || ch === 'Q') { const l = letters(base, cap, { w }); wide = l.width; put(l.list[0].contours, x + wide / 2); }
    if (own) { wide = own[0] * cap; put(scaled(own[1](w)), x); }
    x += wide + 0.24 * cap;
  }
  const all = x - 0.24 * cap, k = width / all;
  return out.map(({ outer, holes }) => ({ outer: outer.map(([a, b]) => [(a - all / 2) * k, b]), holes: holes.map((h) => h.map(([a, b]) => [(a - all / 2) * k, b])) }));
}

function buildBack({ M, steel, body, model }) {
  const group = new THREE.Group(); group.name = 'back'; const { metal, plate: mirror } = body ? body(model) : steel;
  const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; group.add(o); return o; };
  // the automatic versions (model.auto) have a glass in this plate, their own words and a mark; until they are built they get the plain plate
  let f = PI / 2; { let a = PI / 2, b = PI; for (let i = 0; i < 40; i++) { f = (a + b) / 2; if (dropAt(D.RIM, f, SCREW.inset)[0] > SCREW.low) a = f; else b = f; } }
  const low = dropAt(D.RIM, f, SCREW.inset), onPlate = [[0, dropAt(D.RIM, 0, SCREW.inset)[1]], low, [-low[0], low[1]]], [nx, ny] = SCREW.neck, inNeck = [[nx, ny], [-nx, ny]];
  const r = SCREW.r, p = plate(onPlate.map(([x, y]) => [x, y, r])), onFace = (x, y) => plateZ(insetAt(x, y));
  add(p.rim, metal, 'back rim'); add(p.flat, mirror, 'back plate'); add(p.seam, M.gasket, 'back seam');
  add(neckPiece(inNeck.map(([x, y]) => [x, y, r])), metal, 'back neck piece');
  const screws = [...onPlate.map((q, i) => screw(q, onFace, [78, 62, 96][i], false)), ...inNeck.map((q, i) => screw(q, neckZ, [101, 70][i], true))];
  add(merge(screws.map((s) => s.heads)), steel.metal, 'back screws'); add(merge(screws.map((s) => s.dark)), M.gasket, 'back screw bores');

  const dark = new THREE.MeshStandardMaterial({ color: 0x2c2d2d, metalness: 0.55, roughness: 0.55 }), light = new THREE.MeshStandardMaterial({ color: 0xf2f2f0, metalness: 0.9, roughness: 0.3 });
  group.add(engraving([shifted(bowed(wordmark(1.35, { word: 'BVLGARI', width: 14.6 }), 60), 0, 3.0), shifted(sans('FABRIQUE EN SUISSE', 0.92, 14.1), 0, -1.7)], dark, light, 'back words'));
  if (!model || model.metal === 'steel') group.add(engraving([shifted(sans('SP 35 S', 0.9, 4.5), 0, -5.0)], dark, light, 'back model code'));      // the code of the steel watch; the others' is not known
  return { group };
}
export default { buildBack };
