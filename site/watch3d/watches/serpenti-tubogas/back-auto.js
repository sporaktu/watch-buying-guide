// The automatic's back: a polished plate of the drop's shape that swells towards a round window, the window's stepped rim, its seat and its
// sapphire, three gold screws, the engraving; and behind it, in the neck, the small piece with two steel screws. Places and lettering [R] off
// the maker's slanted picture of 103903 (seen from 30 degrees on the crown's side and 4 above), made straight by solving its camera; heights
// off the side picture. bored(), screw() and neckPiece() are back.js's own, copied, as that file keeps them to itself.
// Left out: the watch's own number at the lower right.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, bevelPlate, merge } from '../../kit/geo.js';
import { place, sheet } from '../octo-finissimo/logo.js';
import { D, dropAt } from './dims.js';
import { underAt } from './case.js';
import { word, bvlgari, straight, round, star, scales, dog, dots, moved } from './movement-print.js';

const { PI, cos, sin, min, max, hypot, sqrt, atan2 } = Math, TAU = 2 * PI;

// NOT IN DIMS. The window lies round the hands' middle; its rim, seat and glass follow the wrist: bent along the watch, straight across.
export const WINDOW = { toe: 10.85, crest: 10.32, seat: 9.76, clear: 9.66, low: -0.35, bend: 0.0035, mid: 0.8, glass: 0.5, floor: 1.57 };
/** The height of the window's rim at y: its lowest place is the watch's. */
export const rimZ = (y) => WINDOW.low + WINDOW.bend * (y - WINDOW.mid) ** 2;
const EDGE = 0.35;                                             // the plate's edge stands in from the bezel's outline by this, as the quartz one's
const LEVEL = 0.5, SWELL = 4.6;                                // the plate's height away from the window [R] side; how far out the swelling runs
const SCREW = { r: 0.84, slot: 0.1, top: 17.4, low: [4.95, -12.9], neck: [4.85, -16.4] };
const NECK = { top: 6.4, foot: 6.2, end: -18.5, gap: 0.13, proud: 0.05, groove: 0.12 };

const ease = (t) => { t = min(1, max(0, t)); return t * t * t * (t * (6 * t - 15) + 10); };
const deepOf = (x, y) => underAt(x, y) - 0.04;                 // the seam between plate and body
/** How far the plate's edge is from the window's middle in the direction a, radians from 12 clockwise. */
const edgeAt = (() => {
  const n = 480, v = [], m = 720, p = Array.from({ length: m + 1 }, (_, i) => { const q = dropAt(D.RIM, PI * i / m, EDGE); return [i === 0 ? 0 : i === m ? PI : atan2(q[0], q[1]), hypot(...q)]; });
  for (let i = 0, k = 0; i <= n / 2; i++) { const a = PI * i / (n / 2); while (k < m - 1 && p[k + 1][0] < a) k++; const [a0, r0] = p[k], [a1, r1] = p[k + 1]; v.push(r0 + (r1 - r0) * (a - a0) / (a1 - a0)); }
  const get = (i) => { i = ((i % n) + n) % n; return v[i > n / 2 ? n - i : i]; };
  return (a) => { const q = a / TAU * n, i = Math.floor(q), t = q - i, p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2); return p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0))); };
})();
const toe = (a) => 0.22 + 0.1 * cos(a);                        // how far the window's rim stands out of the plate: most at 12
/** The plate's outside: swollen round the window, level towards the drop's ends, its edge rounded over. */
export function plateZ(x, y) {
  const a = atan2(x, y), r = max(WINDOW.toe, hypot(x, y)), e = edgeAt(a), long = e - WINDOW.toe, w = long - 0.5 * (long - SWELL + sqrt((long - SWELL) ** 2 + 0.5));     // the shorter of the two, softly
  const inner = rimZ(WINDOW.toe * cos(a)) + toe(a), z = inner + (LEVEL - inner) * ease((r - WINDOW.toe) / w * 0.5 + 0.5 * ((r - WINDOW.toe) / w) ** 2);
  const R = 0.62, q = min(1, max(0, (R - (e - r)) / R)), deep = min(0.6, 0.55 * (deepOf(e * sin(a), e * cos(a)) - LEVEL));
  return z + deep * (1 - (1 - q ** 2.4) ** (1 / 2.4));
}

/** A shape without what lies inside a round hole: every triangle that reaches into it is trimmed along the hole's edge. (back.js) */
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

/** The plate { face, seam }: one net from the window's rim to the edge and over it into the seam. */
function plate(holes) {
  const N = 300, run = [...Array.from({ length: 17 }, (_, i) => 0.9 * (i / 16) ** 1.1)], M = 9, over = [[0, -0.075], [0.027, -0.012], [0.09, 0.012], [0.35, 0.3]];
  const face = gridGeo(run.length + M + over.length, N, (i, j, out) => {
    const a = TAU * j / N, e = edgeAt(a), k = i - run.length - M; let r;
    if (i < run.length) r = WINDOW.toe - 0.02 + (e - 0.62 - WINDOW.toe + 0.02) * run[i] / 0.9; else r = e - 0.62 * (k >= 0 ? 0 : cos((i - run.length + 1) / M * PI / 2));
    if (k >= 0) { const [inn, up] = over[k]; r = e - inn; out[2] = deepOf(e * sin(a), e * cos(a)) + up; }
    out[0] = r * sin(a); out[1] = r * cos(a); if (k < 0) out[2] = plateZ(out[0], out[1]);
  }, null, { closedJ: true });
  const seam = gridGeo(2, N, (i, j, out) => { const a = TAU * j / N, e = edgeAt(a), r = e - 0.2; out[0] = r * sin(a); out[1] = r * cos(a); out[2] = deepOf(e * sin(a), e * cos(a)) + (i ? 0.02 : 0.3); }, null, { closedJ: true, flip: true });
  return { face: bored(face, holes), seam };
}

/** A ring round the window from a list of [radius, height over the rim's own], from outside in. */
const hoop = (rows, n = 200) => gridGeo(rows.length, n, (i, j, out) => { const a = TAU * j / n, [r, h] = rows[i]; out[0] = r * sin(a); out[1] = r * cos(a); out[2] = typeof h === 'function' ? h(a) : rimZ(out[1]) + h; }, null, { closedJ: true, flip: true });
function windowRim() {
  // two steps up from the plate and a rounded crest, then down to the seat
  const { toe: T, crest: C, seat: S, clear, floor } = WINDOW, step = (r, k) => [r, (a) => rimZ(r * cos(a)) + toe(a) * k];
  const gold = [step(T, 1.12), step(T - 0.03, 0.8), step(T - 0.06, 0.62), step(T - 0.1, 0.55), step(T - 0.24, 0.48), step(T - 0.27, 0.44), step(T - 0.31, 0.2), step(T - 0.36, 0.07), step(T - 0.42, 0.01), step(C + 0.03, 0), [C, 0.02], [C - 0.01, 0.09]];
  const seat = [[C + 0.01, 0.055], [S, 0.055]], lip = [[S, 0.055], [S - 0.025, 0.07], [clear + 0.015, 0.13], [clear, 0.2]], wall = [[clear, 0.2], [clear, () => 1.0], [clear, () => floor]];
  return { gold: hoop(gold), seat: hoop(seat), lip: hoop(lip), wall: hoop(wall) };
}
/** One face of the sapphire, r wide and `deep` behind the rim. */
const glassFace = (r, deep) => gridGeo(9, 96, (i, j, out) => { const a = TAU * j / 96, q = r * i / 8; out[0] = q * sin(a); out[1] = q * cos(a); out[2] = rimZ(out[1]) + deep; }, null, { closedJ: true });

/** The piece in the neck, a hair proud of the body, its upper edge along the plate's. (back.js) */
const neckZ = (x, y) => underAt(x, y) - NECK.proud;
/** The lower edge of the drop drawn in by d, at x from the middle. */
const lowEdge = (x, d) => { let a = PI / 2, b = PI; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; if (dropAt(D.RIM, m, d)[0] > x) a = m; else b = m; } return dropAt(D.RIM, a, d)[1]; };
/** The dark groove round it: down both sides and along the plate, just in front of the body's skin. The maker's has none at the foot. [R] */
function neckGroove() {
  const at = (x, y, out) => { out[0] = x; out[1] = y; out[2] = underAt(x, y) - 0.018; }, under = 0.05, n = 32, tops = new Map();
  const top = (x) => { const k = x.toFixed(4); if (!tops.has(k)) tops.set(k, lowEdge(x, EDGE + under)); return tops.get(k); };
  const side = (s) => gridGeo(n + 1, 3, (i, j, out) => { const v = i / n, off = -under + (NECK.groove + under) * j / 2, y0 = top(NECK.top + off), x = NECK.top + (NECK.foot - NECK.top) * v + off; at(s * x, y0 + (NECK.end - y0) * v, out); }, null, { flip: s > 0 });
  const along = gridGeo(3, 2 * n + 1, (i, j, out) => { const x = NECK.top * (j / n - 1), y0 = top(Math.abs(x)), y1 = lowEdge(Math.abs(x), EDGE - NECK.gap - under); at(x, y0 + (y1 - y0) * i / 2, out); }, null, { flip: true });
  return merge([side(1), side(-1), along]);
}
function neckPiece(holes) {
  const seen = new Map(), edge = (x) => { const k = x.toFixed(4); if (!seen.has(k)) seen.set(k, find(x)); return seen.get(k); }, find = (x) => lowEdge(x, EDGE - NECK.gap);
  const M = 40, R = 14, soft = [[0, 0.3], [0, 0.07], [0.012, 0.03], [0.04, 0.006], [0.09, 0]];                // [in from the edge, down from the face]
  const line = (n, long) => [...soft.map(([d, h]) => [d / long, h]), ...Array.from({ length: n }, (_, i) => [0.09 / long + (1 - 0.18 / long) * (i + 1) / (n + 1), 0]), ...soft.map(([d, h]) => [1 - d / long, h]).reverse()];
  const across = line(M, 12.6), along = line(R, 3);
  return bored(gridGeo(along.length, across.length, (i, j, out) => {
    const [v, a] = along[i], [u, b] = across[j], half = NECK.top + (NECK.foot - NECK.top) * v, x = (2 * u - 1) * half, y0 = edge(Math.abs(x)), y = y0 + (NECK.end - y0) * v;
    out[0] = x; out[1] = y; out[2] = neckZ(x, y) + max(a, b);
  }, null, { flip: true }), holes);
}

/** A slotted screw head in its bore, square to the face. x, y; zAt: the height of the face round it; turn: how its slot lies, degrees. (back.js) */
function screw([x, y], zAt, turn, floorAt) {
  const { r, slot } = SCREW, head = r - 0.05, a0 = Math.asin(slot / head), half = [], T = 0.03, e = 0.05, z = zAt(x, y);
  for (let i = 0; i <= 28; i++) { const a = a0 + (PI - 2 * a0) * i / 28; half.push([head * cos(a), head * sin(a)]); }
  const w = new THREE.Vector3((zAt(x + e, y) - zAt(x - e, y)) / (2 * e), (zAt(x, y + e) - zAt(x, y - e)) / (2 * e), -1).normalize(), u = new THREE.Vector3(cos(turn * PI / 180), sin(turn * PI / 180), 0); u.addScaledVector(w, -u.dot(w)).normalize();
  const to = new THREE.Matrix4().makeBasis(u, new THREE.Vector3().crossVectors(w, u), w).setPosition(x, y, z);
  const heads = [half, half.map(([p, q]) => [-p, -q])].map((h) => bevelPlate(h, -0.4, -T, 0.07).applyMatrix4(to));
  const bore = gridGeo(2, 48, (i, j, out) => { const a = TAU * (j + 0.5) / 48 + PI / 48, px = x + r * cos(a), py = y + r * sin(a); out[0] = px; out[1] = py; out[2] = zAt(px, py) + (i ? 0.45 : 0); }, null, { closedJ: true });
  const floor = floorAt ? gridGeo(6, 40, (i, j, out) => { const a = TAU * j / 40, q = (r + 0.02) * i / 5; out[0] = x + q * cos(a); out[1] = y + q * sin(a); out[2] = floorAt(out[0], out[1]); }, null, { closedJ: true, flip: true }) : new THREE.CircleGeometry(r + 0.02, 40).translate(0, 0, -T - 0.2).applyMatrix4(to);
  return { heads: merge(heads), dark: merge([bore, floor]) };
}

/** Lettering on the plate, as seen from behind, laid along its curve: `up` mm over it, moved by dx, dy. */
function laid(contours, up, dx = 0, dy = 0) {
  const g = sheet(place(contours, { x: -dx, y: dy, behind: true }), 0, true), p = g.getAttribute('position'), n = g.getAttribute('normal'), e = 0.02;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), gx = (plateZ(x + e, y) - plateZ(x - e, y)) / (2 * e), gy = (plateZ(x, y + e) - plateZ(x, y - e)) / (2 * e), l = hypot(gx, gy, 1); p.setZ(i, plateZ(x, y) - up); n.setXYZ(i, gx / l, gy / l, -1 / l); }
  return g;
}

function buildBackAuto({ M, steel, body, model }) {
  const group = new THREE.Group(); group.name = 'back'; const { metal, plate: mirror } = body(model);         // mirror: calmer, for broad faces
  const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; group.add(o); return o; };
  const std = (color, metalness, roughness, more) => new THREE.MeshPhysicalMaterial({ color, metalness, roughness, ...more });
  const mine = { shade: std(0x3a1c10, 0.7, 0.45), ink: std(0x5a2320, 0.25, 0.6), lip: std(0xfbe3d2, 0.9, 0.3), seat: std(0x77706f, 0.75, 0.36), bright: std(0xd8d4d2, 1, 0.16), wall: std(0x85543f, 1, 0.36) };

  const { top, low: [lx, ly], neck: [nx, ny], r } = SCREW, onPlate = [[0, top], [lx, ly], [-lx, ly]], inNeck = [[nx, ny], [-nx, ny]];
  const p = plate(onPlate.map(([x, y]) => [x, y, r])), rim = windowRim();
  add(p.face, mirror, 'back plate'); add(p.seam, M.gasket, 'back seam'); add(rim.gold, metal, 'back window rim'); add(rim.seat, mine.seat, 'back window seat'); add(rim.lip, mine.bright, 'back window lip'); add(rim.wall, mine.wall, 'back window wall');
  add(neckPiece(inNeck.map(([x, y]) => [x, y, r])), mirror, 'back neck piece'); add(neckGroove(), M.gasket, 'back neck groove');
  const gold = onPlate.map((q, i) => screw(q, plateZ, [91, 88, 92][i])), grey = inNeck.map((q, i) => screw(q, neckZ, [92, 89][i], (x, y) => underAt(x, y) - 0.012));
  add(merge(gold.map((s) => s.heads)), metal, 'back screws'); add(merge(grey.map((s) => s.heads)), steel.metal, 'back neck screws'); add(merge([...gold, ...grey].map((s) => s.dark)), mine.shade, 'back screw bores');

  const words = [
    ...moved(star(), -1.97, 15.72), ...moved(scales(), 0, 15.72), ...moved(dog(), 1.95, 15.72),
    ...straight(word('Au 750 18K', 0.94, 6.3, { w: 0.125, space: 0.3 }), 0, 14.2),
    ...round(bvlgari(1.32, 14.1), 12.4, 0), ...round(word('SUISSE', 0.96, 4.45, { w: 0.125 }), 11.95, 180 + 24.2, true), ...moved(dots(2.7), 0, -13.3),
  ];
  add(laid(words, 0.026, 0.02, -0.03), mine.lip, 'back words lip'); add(laid(words, 0.044), mine.ink, 'back words');

  // the sapphire, clear enough for the movement to be read through it (bezel.js does the same at the front)
  const clear = (m, k) => { const c = m.clone(); c.specularIntensity = k; return c; }, glass = [clear(M.crystal, 0.07), clear(M.crystalInner, 0.03)];
  add(glassFace(WINDOW.crest - 0.01, 0.022), glass[0], 'crystal back').renderOrder = 6; add(glassFace(WINDOW.clear - 0.01, WINDOW.glass), glass[1], 'crystal back inner').renderOrder = 5;
  return { group, dispose() { for (const m of [...glass, ...Object.values(mine)]) m.dispose(); } };
}
export default { buildBackAuto };
