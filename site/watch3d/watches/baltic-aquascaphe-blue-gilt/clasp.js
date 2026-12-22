// The folding clasp, closed: a bowed cover with a brushed middle between two polished bevels and a rounded tongue at the end
// of the shorter half (at 6), brushed side walls with six spring-bar holes, a push-button and a pin each, the hinge piece at that same
// end, and on the wrist side the folded blades with their barrel and catch (plain steel: no picture shows them) [E].
// Drawn as one reads it from below the wrist: x to the right, y toward the tongue, z away from the wrist, 0 on the line through the
// joints. The whole clasp follows the wrist: bow(y) is added to every height, so heights below are given as if it were flat.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE as T, merge, planarUV, roundPoly } from '../../kit/geo.js';
import { piece, roundCorners, sideHair } from '../../kit/link.js';
import { mmCanvas } from '../../kit/type.js';
import { bore, disc, face, grid, rod, sheet, slab, steels } from './bracelet.js';
import { CLASP as C, solveBand } from './dims.js';
import { baltic } from './glyphs.js';
import { canvasTexture, laid, part } from './shapes.js';

const E = C.len / 2, X = C.width / 2, MID = C.middle / 2, UP = C.up, WALL = UP - 1.1, INX = X - 0.92;
const bow = (y) => (E * E - y * y) / (2 * C.bowR), up = (p) => p.map(([y, z, ...r]) => [y, z + bow(y), ...r]);
const HOLE = { r: 0.48, y0: -14.3, step: 2.4, z: -0.36 };       // this part only: 26 px across at 27.4 px/mm; the row starts at the band's last joint; 2.4 apart so that the
                                                                // sixth hole stands as far from the push-button as on bor-2 and bor-3 (2.2 leaves it 1 mm too far off)
const BTN = { y: E - 12.1, half: 5.65 / 2, out: 1.4 };          // from the flat picture
const PIN = [9.2, -1.25], HINGE = [13.3, -1.45];                // this part only: the two pins by the hinge, read off bor-3
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// the cover's outer skin across the band, its inner skin, and how far it runs toward the tongue
const outZ = (x) => { const a = Math.abs(x), d = a - MID; return d <= 0 ? UP - 0.03 * (a / MID) ** 2 : UP - 0.17 - 0.14 * d - 0.062 * d * d; };
const inZ = (x) => { const a = Math.abs(x); return UP - 0.7 - 0.42 * Math.max(0, (a - 7) / (INX - 7)); };
const endY = (x) => { const a = Math.abs(x), R = (5.6 ** 2 + 1.75 ** 2) / 3.5, y = a < 5.6 ? 1.75 - R + Math.sqrt(R * R - a * a) : -1; return E + 0.15 + 0.5 * (y + Math.sqrt(y * y + 0.03)); };

/** Skin of the cover over the stations xs = [[x, z], ...] from the 6 o'clock end to `far`. */
const lid = (xs, far, { ny = 30, near = -E, flip = false, grey = null } = {}) => sheet(grid(xs.length, ny + 1, (i, j) => {
  const [x, z] = xs[i], y0 = typeof near === 'function' ? near(x) : near, y1 = far(x), t = j / ny, y = y0 + (y1 - y0) * t;
  return [x, y, z + bow(y)];
}, { flip, grey, nor: null }));
/** The steel seen at an end of the cover, between its outer and its inner skin. */
const rim = (xs, yOf, dir) => sheet(grid(xs.length, 4, (i, j) => {
  const [x, z0, z1] = xs[i], y = yOf(x), z = [z0, z0 - 0.06, z1 + 0.06, z1][j];
  return [x, y - dir * (j === 0 || j === 3 ? 0 : -0.05), z + bow(y)];
}, { flip: dir < 0, uv: (p) => [p[0] / T, p[2] / T] }));

/** A plate that follows the bow, from z0 (the wrist side) to z1, with holes. */
function plate(S, outline, holes, z0, z1, grey = 0.85) {
  const n = (y, s) => { const l = Math.hypot(1, y / C.bowR); return [0, s * y / C.bowR / l, s / l]; };
  const own = (g, v) => { const c = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(c * 3).fill(v), 3)); g.setIndex(Array.from({ length: c }, (_, i) => i)); return g; };
  S.satin.push(own(laid(outline, holes, (x, y) => [x, y, z0 + bow(y), ...n(y, -1)], { max: 2.5, grain: 'y', down: true }), grey), own(laid(outline, holes, (x, y) => [x, y, z1 + bow(y), ...n(y, 1)], { max: 2.5, grain: 'y' }), grey * 0.6));
  for (const [loop, hole] of [[outline, false], ...holes.map(h => [h, true])]) {
    const ccw = !THREE.ShapeUtils.isClockWise(loop.map(p => new THREE.Vector2(...p))), l = ccw === hole ? loop.slice().reverse() : loop;
    S.edge.push(sheet(grid(l.length, 2, (i, j) => [...l[i], (j ? z1 : z0) + bow(l[i][1])], { closed: true, grey: () => (hole ? 0.55 : 0.8) })));
  }
}
const box = (x0, x1, y0, y1, r = 0.8) => roundPoly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], r, 6);

function wall(S, side) {
  // the outline of a side wall, anticlockwise seen from +X: rounded at the 6 o'clock end, lower toward the hinge, then cut away over the hinge piece
  const foot = (y) => C.low + 0.35 * smooth(-3, 9, y), run = (a, b, n, z) => Array.from({ length: n + 1 }, (_, i) => { const y = a + (b - a) * i / n; return [y, z(y)]; }), r = 1.4;
  const o = up([...Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (1 + i / 16); return [-E + r + r * Math.cos(a), C.low + r + r * Math.sin(a)]; }), ...run(-E + r + 0.6, 9.3, 18, foot),
    [9.7, -2.12], [9.98, -1.96], [10.16, -1.7], [10.32, -1.3], [10.5, -0.85], [10.75, -0.42], [11.05, -0.12], [11.4, 0.05], [11.8, 0.12], ...run(12.2, E - 0.15, 5, () => 0.12), [E - 0.04, 0.16], [E, 0.27], ...run(E, -E, 26, () => WALL)]);
  const x = side * X, btn = up(roundCorners([[BTN.y - BTN.half, -2.05, 1.15, 8], [BTN.y + BTN.half, -2.05, 1.15, 8], [BTN.y + BTN.half, -0.3, 0.4, 5], [BTN.y - BTN.half, -0.3, 0.4, 5]].flatMap((p, i, a) => (i === 0 || i === 2 ? [p, [(p[0] + a[i + 1][0]) / 2, p[1]]] : [p]))));
  const cy = btn.reduce((s, p) => s + p[0], 0) / btn.length, cz = btn.reduce((s, p) => s + p[1], 0) / btn.length, wide = btn.map(([y, z]) => { const l = Math.hypot(y - cy, z - cz); return [y + (y - cy) / l * 0.12, z + (z - cz) / l * 0.12]; });
  const dots = Array.from({ length: 6 }, (_, k) => HOLE.y0 + k * HOLE.step).map(y => [y, HOLE.z + bow(y), HOLE.r]), pin = [PIN[0], PIN[1] + bow(PIN[0]), HOLE.r];
  S.satin.push(face(o.map(p => [x, ...p]), side, { holes: [...dots, pin, wide], n: 28 }), face(o.map(p => [side * INX, ...p]), -side, { grey: 0.55 }));
  S.edge.push(sheet(grid(o.length, 2, (i, j) => [side * (j ? X : INX), ...o[i]], { closed: true, flip: side < 0, grey: () => 0.9 })));
  // the holes: the band's spring bar shows in the first one
  dots.forEach(([y, z, q], k) => { S.core.push(bore(x, side, y, z, q, 0.6, 0.9, 28), disc(x - side * 0.6, side, y, z, q + 0.02, k ? 0.1 : 0.3)); if (!k) S.edge.push(disc(x - side * 0.14, side, y, z, 0.4, 0.95), rod([x - side * 0.6, y, z], [x - side * 0.14, y, z], 0.4, 0.5, 20)); });
  S.core.push(bore(x, side, pin[0], pin[1], pin[2], 0.12, 0.3, 28), disc(x - side * 0.12, side, pin[0], pin[1], pin[2] + 0.02, 0.2)); S.edge.push(disc(x - side * 0.06, side, pin[0], pin[1], 0.42, 0.9));
  // the push-button: an oblong with rounded lower corners, its outer face rounding off all the way round
  S.gap.push(sheet(grid(wide.length, 2, (i, j) => [x - side * 0.6 * j, ...wide[i]], { closed: true, flip: side < 0 })), face(wide.map(p => [x - side * 0.6, ...p]), side));
  const rho = [[1, -0.5], [1, 0.1], [1, 0.5], ...Array.from({ length: 7 }, (_, i) => { const a = Math.PI / 2 * (i + 1) / 7; return [0.62 + 0.38 * Math.cos(a) ** 0.9, 0.5 + (BTN.out - 0.53) * Math.sin(a) ** 0.9]; }), [0.35, BTN.out - 0.01], [0, BTN.out]];
  S.edge.push(sheet(grid(btn.length, rho.length, (i, j) => [x + side * rho[j][1], cy + (btn[i][0] - cy) * rho[j][0], cz + (btn[i][1] - cz) * rho[j][0]], { closed: true, flip: side < 0, uv: (p) => [p[1] / T, p[2] / T], nor: (i, j) => (j === rho.length - 1 ? [side, 0, 0] : null) })));
  // the hinge piece: a block of its own behind a dark gap, with its pin
  const cut = up(roundCorners([[10.75, -2.42, 0.3, 4], [12.8, -2.62], [14.95, -2.8, 0.7, 7], [15.4, -0.12, 0.45, 5], [13.6, -0.07], [11.85, -0.05, 0.3, 4]])), q = sideHair(0.12), a = [side * 7.9, side * (X - 0.04)].sort((m, n) => m - n);
  const e = piece(cut, cut.map(() => 0.95), () => a[0], () => a[1], { a: q, b: q, nTop: 2, hairGrey: 0.95 });
  const G = e.G, ring = (col) => Array.from({ length: G.n }, (_, i) => { const o = (i * G.m + col) * 3; return [G.P[o], G.P[o + 1], G.P[o + 2]]; });
  S.satin.push(...e.skin, face(ring(q.rings + 1), -1), face(ring(G.m - 2 - q.rings), 1));
  const hz = HINGE[1] + bow(HINGE[0]); S.core.push(disc(x - side * 0.02, side, HINGE[0], hz, 0.5, 0.25)); S.edge.push(disc(x, side, HINGE[0], hz, 0.42, 0.9));
  // the dark of the gap between the wall and the hinge piece
  S.gap.push(face(up([[9.3, -2.0], [11.6, -2.2], [12.4, 0.5], [9.3, 0.5]]).map(p => [side * (X - 0.5), ...p]), side));
}

/** What the wrist side shows: two folded blades, the barrel they turn in, the catch between the push-buttons, the spring bar. [E] */
function inside(S) {
  const b1 = roundPoly([[-6.7, -11.0], [6.7, -11.0], [6.7, 8.2], [8.1, 9.8], [8.1, 13.0], [-8.1, 13.0], [-8.1, 9.8], [-6.7, 8.2]], 0.7, 5);
  plate(S, b1, [box(-3.1, 3.1, -7.6, 0.2, 1.4), box(-3.1, 3.1, 2.4, 8.0, 1.0)], -2.45, -1.75, 0.95);
  plate(S, box(-5.7, 5.7, -11.2, 8.8, 0.9), [box(-1.5, 1.5, -6.0, -1.6, 1.4)], -1.25, -0.6, 0.62);
  const by = -11.4, bz = -1.72 + bow(by);
  for (const [x0, x1] of [[-7.4, -2.6], [-2.48, 2.48], [2.6, 7.4]]) { S.satin.push(rod([x0, by, bz], [x1, by, bz], 0.78, 0.95, 24)); S.edge.push(disc(x1, 1, by, bz, 0.78, 0.8, 24), disc(x0, -1, by, bz, 0.78, 0.8, 24)); }
  for (const s of [-1, 1]) S.satin.push(rod([s * 7.3, by, bz], [s * 7.62, by, bz], 0.4, 0.9, 16, { open: false }));
  const h = bow(BTN.y);
  S.satin.push(slab(-INX - 0.1, INX + 0.1, BTN.y - 1.3, BTN.y + 1.3, h - 0.45, h + 0.8, 0.5), slab(-2.2, 2.2, BTN.y - 0.2, BTN.y + 1.5, h - 1.95, h - 0.4, 0.8));
  S.satin.push(rod([-INX - 0.1, HOLE.y0, 0], [INX + 0.1, HOLE.y0, 0], 0.5, 0.6, 14));
  // the cover's open ends are closed with dark steel round the band's last beads
  for (const y of [-13.5, 13.5]) S.core.push(slab(-7, 7, y - 0.7, y + 0.7, bow(y) - 1.35, bow(y) + 1.3, 1), slab(-INX - 0.1, INX + 0.1, y - 0.65, y + 0.65, bow(y) - 1.3, bow(y) + 0.8, 1));
}

export function buildClasp({ M, F, renderer, report }) {
  const group = new THREE.Group(), K = solveBand().clasp, S = { satin: [], bevel: [], edge: [], core: [], gap: [] }; group.name = 'clasp';
  group.rotation.x = Math.PI; group.position.set(0, K.y, K.z);

  // the cover: middle, bevels, inner skin, the two ends
  const wide = (n, a, b) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n), mid = [[-MID, UP - 0.36], [-MID + 0.015, UP - 0.09], [-MID + 0.07, UP - 0.035], ...wide(28, -MID + 0.15, MID - 0.15).map(x => [x, outZ(x)]), [MID - 0.07, UP - 0.035], [MID - 0.015, UP - 0.09], [MID, UP - 0.36]];
  S.satin.push(lid(mid, endY, { ny: 34, grey: (p, i) => (i < 1 || i > mid.length - 2 ? 0.35 : 1) }));
  const fall = [[MID - 0.06, UP - 0.2], [MID + 0.01, UP - 0.185], ...wide(9, MID + 0.04, X - 0.17).map(x => [x, outZ(x)]), ...[1, 2, 3, 4].map(i => { const a = Math.PI / 2 * i / 4, z = outZ(X - 0.17); return [X - 0.17 + 0.17 * Math.sin(a), z - (z - WALL) * (1 - Math.cos(a))]; })];
  for (const s of [-1, 1]) S.bevel.push(lid(s > 0 ? fall : fall.map(([x, z]) => [-x, z]).reverse(), () => E, { ny: 26, near: -E }));
  S.satin.push(lid(wide(24, -INX, INX).map(x => [x, inZ(x)]), (x) => (Math.abs(x) < MID ? endY(x) : E) - 0.01, { ny: 20, flip: true, grey: () => 0.4 }));
  const ends = [...wide(6, -X, -MID - 0.02), ...wide(28, -MID + 0.02, MID - 0.02), ...wide(6, MID + 0.02, X)].map(x => { const a = Math.abs(x); return [x, a > X - 0.17 ? WALL + 0.05 : outZ(x), a >= INX ? WALL - 0.01 : inZ(x)]; });
  S.edge.push(rim(ends, (x) => -(Math.abs(x) < MID ? E : E), -1), rim(ends, (x) => (Math.abs(x) < MID ? endY(x) : E), 1));
  for (const s of [-1, 1]) wall(S, s);
  inside(S);

  const own = steels(F, renderer), finish = { satin: own.satin, bevel: F.bevel, edge: F.side, core: F.core, gap: F.gap };
  for (const [k, m] of Object.entries(finish)) group.add(part(merge(S[k]), m, `clasp ${k}`, { cast: k !== 'gap' }));

  // BALTIC, cut into the cover 5.2 mm from the end, its tops toward that end: a clear sheet with a dark cut and one bright lip
  const half = 6, cy = E - 5.2, { c, x } = mmCanvas(1536, half);
  x.save(); x.translate(0.035, -0.04); x.strokeStyle = 'rgba(255,255,255,.95)'; baltic(x, 1.8, 11.2, 0.07); x.restore();
  x.strokeStyle = '#4b4f53'; baltic(x, 1.8, 11.2, 0.062);
  const map = canvasTexture(c, M), ink = new THREE.MeshPhysicalMaterial({ map, metalness: 0.55, roughness: 0.35, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const put = (px, py) => { const l = Math.hypot(1, py / C.bowR); return [px, py, outZ(px) + bow(py) + 0.02, 0, py / C.bowR / l, 1 / l]; };
  const word = part(planarUV(laid([[-5.9, cy - 1.2], [5.9, cy - 1.2], [5.9, cy + 1.2], [-5.9, cy + 1.2]], [], put, { max: 1 }), half, 0, cy), ink, 'clasp wordmark', { cast: false });
  word.renderOrder = 1; group.add(word);
  if (HOLE.y0 + 5 * HOLE.step + HOLE.r > BTN.y - BTN.half - 0.3) report.warnings.push('clasp: the last hole runs into the push-button');
  return { group, dispose() { map.dispose(); ink.dispose(); own.dispose(); } };
}
