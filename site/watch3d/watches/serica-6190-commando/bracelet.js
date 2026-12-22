// The 6190's Bonklip bracelet: 49 steel rungs, 50 flat wire loops, the two pieces at the lugs and the ring the long ladder
// folds back through. Where each of them stands is solved in band.js; here they only get their shapes. The clasp is its own
// file and borrows the helpers at the top of this one.
//
// Everything is built in the watch's own place, one mesh for each finish, so that the wrist view can bend it corner by
// corner. No canvas here: node builds it too, for the checks.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, DEG, arc, extrude, gridGeo, insetPoly, lathe, merge, polyArea, rng, roundPoly } from '../../kit/geo.js';
import { BAND, solveBand } from './band.js';

export const BRACELET = BAND;

// Sizes that are only this file's. [R] read off the maker's pictures, [E] estimate.
const FACE = { flat: 4.0, roll: 0.5, end: 58 * DEG };   // [R] a rung's crown: its radius, that of its rolled edges, how far they turn
const SHINE = 40 * DEG;         // [R] from this slope on the rolled edge is bright: the thin line along every rung
const HOOK = { sheet: 0.24, half: 0.63, end: 5 * DEG }; // [R] the hooks' sheet, half their outer width, how high the curl ends
const WIRE = { w: 0.56, h: 0.5, endW: 0.8, corner: 0.62 };    // [R] a loop's wire inside the hooks, its pressed width at the ends
const LUG = { curl: 0.72, sheet: 0.3 };                       // [R] the hook at the lug's bar: outer radius
const EAR = { e0: -0.05, past: 0.5, d0: -0.65, d1: 0.95, thick: 0.42, round: 0.62 };   // [R] the ring's ears, in the last rung's frame
const TAB = { half: 0.6, tongue: 0.27, thick: 0.3, d: 0.1 };  // [R] the ear's tab, which sits in that rung's free hook

// --- helpers, shared with clasp.js -----------------------------------------------------------------------------------

/** A closed outline round a sheet: `line` is its middle, [a, b] points; both ends are rounded. */
export function sheetPoly(line, thick, steps = 6) {
  const n = line.length, r = thick / 2, left = [], right = [];
  const dir = line.map((_, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); });
  line.forEach(([a, b], i) => {
    const s = Math.sin(dir[i]) * r, c = Math.cos(dir[i]) * r;
    left.push([a - s, b + c]); right.push([a + s, b - c]);
  });
  const cap = (i, from) => arc(line[i][0], line[i][1], r, from, from + Math.PI, steps).slice(1, -1);
  return [...right, ...cap(n - 1, dir[n - 1] - Math.PI / 2), ...left.reverse(), ...cap(0, dir[0] + Math.PI / 2)];
}

/** The triangles of g for which keep(number) holds, as a geometry of its own. */
function subset(g, keep) {
  const from = g.index.array, used = new Map(), index = [];
  for (let t = 0; t < from.length / 3; t++) {
    if (!keep(t)) continue;
    for (let k = 0; k < 3; k++) { const v = from[t * 3 + k]; if (!used.has(v)) used.set(v, used.size); index.push(used.get(v)); }
  }
  const out = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(g.attributes)) {
    const data = new Float32Array(used.size * a.itemSize);
    for (const [v, w] of used) for (let k = 0; k < a.itemSize; k++) data[w * a.itemSize + k] = a.array[v * a.itemSize + k];
    out.setAttribute(name, new THREE.BufferAttribute(data, a.itemSize));
  }
  out.setIndex(index);
  return out;
}

/** Push a side outline of [y, z] points across `width`. `bright` marks the points whose stretch is polished; the rest, and
 *  both ends, are brushed along the outline. `shift` moves the brushing, so that no two rungs carry the same scratches. */
export function pushed(outline, width, { edge = 0.04, bright = null, shift = [0, 0] } = {}) {
  let poly = outline, mark = bright;
  if (polyArea(poly) < 0) { poly = poly.slice().reverse(); mark = mark && mark.slice().reverse(); }
  const { skin, capA, capB } = extrude(poly, width, { edge });
  const uv = skin.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + shift[0], uv.getY(i) + shift[1]);
  if (!mark) return { brushed: [skin, capA, capB] };
  const per = skin.index.count / 3 / poly.length;     // triangles to one step of the outline
  const lit = (t) => { const i = Math.floor(t / per); return mark[i] && mark[(i + 1) % mark.length]; };
  return { brushed: [subset(skin, t => !lit(t)), capA, capB], polished: [subset(skin, lit)] };
}

/**
 * A flat piece standing upright beside the bracelet, polished on both faces: its edge is rounded by r and its outer face
 * bows out in one smooth curve, so that it never mirrors as one flat tone: bulge(a, b) says how far its face lies back at a
 * place on it. outline and target are closed rings of as many [a, b] points; the faces are drawn from each outline point to
 * its target point (a middle line). place(x, a, b, out) puts a corner in the watch; the piece runs from x1 (inner) to x0.
 */
export function upright(outline, target, x0, x1, { r = 0.1, bulge, place, flip = false }) {
  const rows = [], inset = (d) => (d > 1e-6 ? insetPoly(outline, d) : outline), side = Math.sign(x0 - x1), rim = inset(r);
  const face = (f) => rim.map((p, i) => [p[0] + (target[i][0] - p[0]) * f, p[1] + (target[i][1] - p[1]) * f]);
  const outer = (ring, back) => rows.push(ring.map(([a, b]) => [x0 - side * (bulge(a, b) + back), a, b]));
  const steps = [1, 0.8, 0.6, 0.4, 0.22, 0.08];
  for (const f of steps) outer(face(f), 0);
  for (let k = 0; k <= 4; k++) { const a = k / 4 * Math.PI / 2; outer(inset(r * (1 - Math.sin(a))), r * (1 - Math.cos(a))); }
  for (let k = 0; k <= 4; k++) { const a = k / 4 * Math.PI / 2; rows.push(inset(r * (1 - Math.cos(a))).map(([p, q]) => [x1 + side * r * (1 - Math.sin(a)), p, q])); }
  for (const f of steps.slice().reverse()) rows.push(face(f).map(([p, q]) => [x1, p, q]));
  return gridGeo(rows.length, outline.length, (i, j, o) => place(...rows[i][j], o),
    (i, j, o) => { const p = rows[i][j % outline.length]; o[0] = p[1] / BRUSH_TILE; o[1] = p[2] / BRUSH_TILE; }, { closedJ: true, flip });
}

/** The same closed ring with no step longer than `max`. */
export function densify(ring, max) {
  return ring.flatMap((p, i) => {
    const q = ring[(i + 1) % ring.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / max));
    return Array.from({ length: n }, (_, k) => [p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]);
  });
}

/** A round bar along x about (y, z), its brushing running round it. */
export function barX(y, z, radius, half, { segs = 48, edge = 0.08 } = {}) {
  const g = lathe([[[0, -half], [radius - edge, -half]], [...arc(radius - edge, -half + edge, edge, -Math.PI / 2, 0, 4),
    ...arc(radius - edge, half - edge, edge, 0, Math.PI / 2, 4)], [[radius - edge, half], [0, half]]], { segs });
  return g.rotateY(Math.PI / 2).translate(0, y, z);
}

/** Merge pieces { name, brushed: [], polished: [], ... } into one mesh for each finish. */
export function meshes(pieces, materials, group) {
  for (const [finish, material] of Object.entries(materials)) {
    const list = pieces.flatMap(p => p[finish] || []);
    if (!list.length) continue;
    const g = merge(list);
    if (!g) throw new Error(`the ${finish} parts do not merge`);
    const o = new THREE.Mesh(g, material);
    o.name = `${group.name} ${finish}`; o.castShadow = o.receiveShadow = true;
    group.add(o);
  }
}

// --- the shapes ------------------------------------------------------------------------------------------------------

/** A rung's plate from the side, in its own frame (e along the bracelet, d out over the wires' middle), and which points of
 *  the outline lie on the bright rolled edges. */
function platePoly() {
  const t = BAND.sheet, half = BAND.plate / 2 - t / 2 * (1 - Math.sin(FACE.end));     // where the outer face ends
  const s1 = (half - FACE.roll * Math.sin(FACE.end)) / (FACE.flat - FACE.roll), a1 = Math.asin(s1), line = [];
  const at = (a) => a <= a1 ? [FACE.flat * Math.sin(a), FACE.flat * (1 - Math.cos(a))]
    : [FACE.flat * s1 + FACE.roll * (Math.sin(a) - s1), FACE.flat * (1 - Math.cos(a1)) + FACE.roll * (Math.cos(a1) - Math.cos(a))];
  const slopes = [0, 0.25, 0.5, 0.75, 0.92, 1].map(f => f * a1);
  for (let k = 1; k <= 8; k++) slopes.push(a1 + (FACE.end - a1) * k / 8);
  for (const a of slopes) { const [e, fall] = at(a); line.push([e - Math.sin(a) * t / 2, BAND.cover - fall - Math.cos(a) * t / 2]); }
  const whole = [...line.slice(1).reverse().map(([e, d]) => [-e, d]), ...line], poly = sheetPoly(whole, t);
  // on the outer face, or round the tip of the sheet, and steep enough
  const n = whole.length, steep = slopes.filter(a => a >= SHINE).length;
  const bright = poly.map((_, i) => {
    if (i < n) return false;                       // the underside
    if (i < n + 5) return true;                    // round one tip
    const k = i - n - 5;                           // along the outer face, backwards
    return k < n ? k < steep || k >= n - steep : true;
  });
  return { poly, bright };
}

/** One of a rung's two J hooks, the one towards +e: down beside the middle, then out and under the wire. */
export function hookPoly() {
  const c = BAND.hooks / 2, a = HOOK.half - HOOK.sheet / 2, b = BAND.hook - HOOK.sheet / 2, line = [];
  const top = BAND.cover - 0.22;      // its rounded end stops inside the plate, short of the plate's face
  for (let k = 0; k <= 5; k++) line.push([c - a, top * (1 - k / 6)]);
  for (let k = 0; k <= 16; k++) { const w = Math.PI + (Math.PI + HOOK.end) * k / 16; line.push([c + a * Math.cos(w), b * Math.sin(w)]); }
  return sheetPoly(line, HOOK.sheet, 4);
}

/** One loop: a flat wire bent into a rounded rectangle, thin where it runs through the hooks, pressed wide at its ends. */
function loopGeo({ a, b }) {
  const span = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / span, (b[1] - a[1]) / span];
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], hx = BAND.over / 2 - WIRE.endW / 2, hs = span / 2, r = WIRE.corner;
  // a quarter of the way round, from the middle of a long side to the middle of an end: place, direction, how much pressed
  const quarter = [[0, hs, 0], [hx - r - 0.5, hs, 0], [hx - r - 0.08, hs, 0]];
  for (let k = 0; k <= 7; k++) { const w = k / 7 * Math.PI / 2; quarter.push([hx - r + r * Math.sin(w), hs - r + r * Math.cos(w), w]); }
  if (hs - r > 0.12) quarter.push([hx, (hs - r) * 0.5, Math.PI / 2]);
  quarter.push([hx, 0, Math.PI / 2]);
  const path = [];
  const add = (list, sx, ss) => { for (const [x, s, w] of list) path.push({ x: x * sx, s: s * ss, nx: Math.sin(w) * sx, ns: Math.cos(w) * ss, press: Math.sin(w) ** 2 }); };
  add(quarter, 1, 1); add(quarter.slice(0, -1).reverse(), 1, -1); add(quarter.slice(1), -1, -1); add(quarter.slice(1, -1).reverse(), -1, 1);
  const N = 16, len = [0];
  for (let i = 1; i < path.length; i++) len.push(len[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].s - path[i - 1].s));
  return gridGeo(path.length, N, (i, j, o) => {
    const p = path[i], w = Math.PI * 2 * j / N, q = 2 / 2.7;        // a little squarer than an ellipse: a pressed wire
    const c = Math.sign(Math.cos(w)) * Math.abs(Math.cos(w)) ** q, d = Math.sign(Math.sin(w)) * Math.abs(Math.sin(w)) ** q;
    const across = c * (WIRE.w + (WIRE.endW - WIRE.w) * p.press) / 2, up = d * (WIRE.h + (BAND.wire - WIRE.h) * p.press) / 2;
    const s = p.s + p.ns * across;
    o[0] = p.x + p.nx * across; o[1] = m[0] + t[0] * s - t[1] * up; o[2] = m[1] + t[1] * s + t[0] * up;
  }, (i, j, o) => { o[0] = (len[i] ?? 0) / BRUSH_TILE; o[1] = j / N * 0.2; }, { closedI: true, closedJ: true, flip: true });
}

/** The ring: its two ears, their tabs in the last rung's free hook, and the thin bar the fold hangs on. */
function ringPieces({ bar, from }) {
  const c = Math.cos(from.h), s = Math.sin(from.h), put = (e, d) => [from.y + c * e - s * d, from.z + s * e + c * d];
  const eBar = (bar[0] - from.y) * c + (bar[1] - from.z) * s, e1 = eBar + EAR.past, mid = (EAR.d0 + EAR.d1) / 2, x0 = BAND.ringW / 2;
  const outline = densify(roundPoly([[EAR.e0, EAR.d0], [e1, EAR.d0], [e1, EAR.d1], [EAR.e0, EAR.d1]], EAR.round, 8), 0.35);
  const inner = (EAR.d1 - EAR.d0) / 2, target = outline.map(([e]) => [Math.min(e1 - inner, Math.max(EAR.e0 + inner, e)), mid]);
  const bulge = (e, d) => 0.09 * ((d - mid) / inner) ** 2 + 0.05 * ((e - (EAR.e0 + e1) / 2) / ((e1 - EAR.e0) / 2)) ** 2;
  const hook = BAND.hooks / 2, pieces = [];
  // the tab: [distance from the middle, half its width along the bracelet, half its thickness]; it flares into the ear
  const tab = [[7.9, TAB.tongue, 0.12], [8.0, TAB.tongue, 0.15], [8.6, TAB.tongue, 0.15], [8.66, TAB.half - 0.05, 0.13], [8.72, TAB.half, 0.15],
    [9.3, TAB.half, 0.15], [9.55, TAB.half + 0.03, 0.17], [9.72, TAB.half + 0.1, 0.23], [9.82, TAB.half + 0.2, 0.32], [9.95, TAB.half + 0.24, 0.36]];
  for (const sg of [1, -1]) {
    const place = (x, e, d, o) => { const [y, z] = put(e, d); o[0] = x; o[1] = y; o[2] = z; };
    pieces.push({ name: `ear ${sg}`, polished: [upright(outline, target, sg * x0, sg * (x0 - EAR.thick), { r: 0.13, bulge, place, flip: sg < 0 })] });
    const ends = [[tab[0][0], 0, 0], ...tab, [tab[tab.length - 1][0], 0, 0]], N = 20;
    pieces.push({ name: `tab ${sg}`, polished: [gridGeo(ends.length, N, (i, j, o) => {
      const [x, half, h] = ends[i], w = Math.PI * 2 * j / N, q = 2 / 5;
      const e = Math.sign(Math.cos(w)) * Math.abs(Math.cos(w)) ** q, d = Math.sign(Math.sin(w)) * Math.abs(Math.sin(w)) ** q;
      place(sg * x, hook + e * half, TAB.d + d * h, o);
    }, (i, j, o) => { o[0] = ends[i][0] / BRUSH_TILE; o[1] = j / N * 0.3; }, { closedJ: true, flip: sg > 0 })] });
  }
  pieces.push({ name: 'ring bar', polished: [barX(bar[0], bar[1], BAND.ringBarR, x0 - EAR.thick / 2, { segs: 20 })] });
  return pieces;
}

/** The piece at a lug: the bar, and on it a narrow strip that curls round the first loop. */
function lugPieces({ bar, hook, h }, side) {
  const c = Math.cos(h), s = Math.sin(h), reach = Math.hypot(hook[0] - bar[0], hook[1] - bar[1]), r = LUG.curl - LUG.sheet / 2;
  // the strip leaves the bar on the wrist's side, goes under the wire and comes back over it
  const line = [[1.1, -r * 0.8], [1.45, -r * 0.88], [1.8, -r * 0.96], [reach - 0.3, -r]];
  for (let k = 0; k <= 22; k++) { const w = -Math.PI / 2 + 255 * DEG * k / 22; line.push([reach + r * Math.cos(w), r * Math.sin(w)]); }
  const poly = sheetPoly(line, LUG.sheet).map(([e, d]) => [bar[0] + c * e - s * d * side, bar[1] + s * e + c * d * side]);
  return [{ name: `lug bar ${side}`, brushed: [barX(bar[0], bar[1], BAND.barR, BAND.barLen / 2)] },
    { name: `lug hook ${side}`, ...pushed(poly, BAND.width, { shift: [0.37 * side, 0.21] }) }];
}

/** Every piece of the bracelet, each closed in itself: { name, brushed: [], polished: [] }. */
export function braceletPieces(band) {
  const plate = platePoly(), hook = hookPoly(), r = rng(6190), pieces = [];
  const rung = (q, name) => {
    const c = Math.cos(q.h), s = Math.sin(q.h);
    const put = (poly, way = 1) => poly.map(([e, d]) => [q.y + c * e * way - s * d * q.out, q.z + s * e * way + c * d * q.out]);
    pieces.push({ name: `${name} plate`, ...pushed(put(plate.poly), BAND.width, { bright: plate.bright, shift: [r(), r()] }) });
    for (const way of [1, -1]) pieces.push({ name: `${name} hook ${way}`, ...pushed(put(hook, way), BAND.width - 0.1, { shift: [r(), r()] }) });
  };
  for (const row of ['short', 'inner', 'front']) band[row].forEach((q, k) => rung(q, `${row} ${k}`));
  rung(band.turn, 'turn');
  band.loops.forEach((q, k) => pieces.push({ name: `loop ${k}`, polished: [loopGeo(q)] }));
  pieces.push(...ringPieces(band.ring), ...lugPieces(band.bars[0], 1), ...lugPieces(band.bars[1], -1));
  return pieces;
}

export function buildBracelet({ M, F, report }) {
  const band = solveBand();
  report.bracelet = band.summary;
  (report.warnings ??= []).push(...band.failures.map(f => `bracelet: ${f}`));
  const group = new THREE.Group();
  group.name = 'bracelet';
  meshes(braceletPieces(band), { brushed: M.brushed, polished: F ? F.steel : M.polished }, group);
  return { group };
}
