// The Tank Louis Cartier's two case backs. Hand-wound (flank 'round'): a cushion brushed from 12 to 6, its four slopes meeting in soft creases at the
// corners, held by slotted screws in holes along both sides. Quartz (flank 'joint'): a flat plate as long and as wide as the case, open where the band
// comes in, with a polished chamfer round it and four screws with three slots.
// Built facing +Z in a group turned half a turn about the 12-6 line, as back.js does; z grows away from the case there.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, merge, bevelPlate, xform, BRUSH_TILE, TAU, DEG } from '../../kit/geo.js';
import { script, sans, mecanique, mark } from './lettering.js';
import { engrave } from './engrave.js';

/** Triangles from corners that carry their own normals; each is turned to agree with them. */
export function skin() {
  const P = [], N = [], U = [], I = [];
  const v = (p, n, uv = [p[1] / BRUSH_TILE, p[0] / BRUSH_TILE]) => { const l = Math.hypot(...n) || 1; P.push(...p); N.push(n[0] / l, n[1] / l, n[2] / l); U.push(...uv); return P.length / 3 - 1; };
  const at = (i) => [P[3 * i], P[3 * i + 1], P[3 * i + 2]];
  const tri = (a, b, c) => { const [p, q, r] = [a, b, c].map(at), u = q.map((e, i) => e - p[i]), w = r.map((e, i) => e - p[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; if (Math.hypot(...n) < 1e-9) return; I.push(...(n[0] * N[3 * a] + n[1] * N[3 * a + 1] + n[2] * N[3 * a + 2] >= 0 ? [a, b, c] : [a, c, b])); };
  /** A strip between two rows of the same length. */
  const strip = (A, B) => { for (let i = 1; i < A.length; i++) { tri(A[i - 1], A[i], B[i]); tri(A[i - 1], B[i], B[i - 1]); } };
  const geo = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; };
  return { v, tri, strip, geo };
}

/** Screws in round holes of radius r: at = [[x, y, turn], ...], height(x, y) the plate's surface, slots 1 (right across) or 3 (short, from the rim). */
export function screws(at, r, height, slots, F) {
  const heads = [], cups = [], floors = [], R = r - 0.05;
  for (const [x, y, turn] of at) {
    const z = height(x, y) - 0.03, t = [x, y, 0], put = (out) => heads.push(xform(bevelPlate(out, z - 0.35, z, 0.035), { t })), n = slots === 1 ? 2 : 1, out = [];
    for (let k = 0; k < (slots === 1 ? 2 : slots); k++) {
      const a = turn + k * TAU / (slots === 1 ? 2 : slots), w = slots === 1 ? 0.11 : 0.13, half = Math.asin(w / R), step = TAU / (slots === 1 ? 2 : slots), c = Math.cos(a), s = Math.sin(a), to = (u, v) => [c * u - s * v, s * u + c * v];
      if (n === 1) out.push(to(R * Math.cos(half), -w), to(R * 0.46, -w), to(R * 0.46, w), to(R * Math.cos(half), w));
      const arc = Array.from({ length: slots === 1 ? 19 : 11 }, (_, i, m = slots === 1 ? 18 : 12, o = slots === 1 ? 0 : 1) => { const q = a + half + (step - 2 * half) * (i + o) / m; return [R * Math.cos(q), R * Math.sin(q)]; });
      if (n === 2) put(arc); else out.push(...arc);
    }
    if (n === 1) put(out);
    cups.push(xform(gridGeo(2, 40, (i, j, o) => { const q = TAU * j / 40, u = x + r * Math.cos(q), v = y + r * Math.sin(q); o[0] = u - x; o[1] = v - y; o[2] = i ? height(u, v) + 0.002 : z - 0.4; }, (i, j, o) => { o[0] = j / 8; o[1] = i; }, { closedJ: true }), { t }));
    floors.push(xform(new THREE.CircleGeometry(r + 0.01, 32), { t: [x, y, z - 0.2] }));
  }
  return [[merge(heads), F.polished, 'back screws'], [merge(cups), F.soft, 'back screw holes'], [merge(floors), F.dark, 'back screw floors']];
}

function cushion(D) {
  const X = D.backX, Y = D.backY, EDGE = -D.backEdgeZ, TOP = -D.backZ, B = D.backBevel, r = D.backScrewR, cr = D.backR, [sx] = D.backScrews[0], a = Math.min(X - sx, Y - D.backScrews[0][1], r + 0.3);
  const height = (x, y) => {
    const u = Math.max(0, Math.abs(x) - X + B) / B, v = Math.max(0, Math.abs(y) - Y + B) / B, m = Math.max(u, v), h = Math.max(0, 1 - Math.abs(u - v) / 0.3);      // the crease between two slopes is soft
    return TOP - (TOP - EDGE) * Math.min(1, m + (m > 0 ? (1 - m) * h * h * 0.075 * Math.min(1, 4 * Math.min(u, v)) : 0)) ** 1.6;
  };
  const slope = (x, y) => { const e = 0.02; return [-(height(x + e, y) - height(x - e, y)) / (2 * e), -(height(x, y + e) - height(x, y - e)) / (2 * e), 1]; };
  /** A place on the square plan, drawn in where the plate's corners are round. */
  const place = (x, y) => { const u = Math.abs(x) - X + cr, v = Math.abs(y) - Y + cr; if (u <= 0 || v <= 0) return [x, y]; const k = Math.max(u, v) / Math.hypot(u, v); return [Math.sign(x) * (X - cr + u * k), Math.sign(y) * (Y - cr + v * k)]; };
  const lines = (edge, holes) => { const stops = [...new Set([-edge, edge, ...holes.flatMap((c) => [c - a, c + a, -c - a, a - c])].map((v) => +v.toFixed(5)))].sort((p, q) => p - q), out = [stops[0]];
    for (let i = 1; i < stops.length; i++) { const l = stops[i] - stops[i - 1], hole = holes.some((c) => Math.abs(Math.abs((stops[i] + stops[i - 1]) / 2) - c) < 1e-3), n = hole ? 8 : Math.max(1, Math.ceil(l / 0.3)); for (let k = 1; k <= n; k++) out.push(stops[i - 1] + l * k / n); } return out; };
  const at = [1, -1].flatMap((p) => [1, -1].flatMap((q) => D.backScrews.map(([x, y]) => [p * x, q * y]))), xs = lines(X, [sx]), ys = lines(Y, D.backScrews.map((s) => s[1]));
  const m = skin(), node = xs.map((x) => ys.map((y) => { const p = place(x, y); return m.v([...p, height(...p)], slope(...p)); })), inside = (x, y) => at.some(([u, v]) => Math.abs(x - u) < a - 1e-3 && Math.abs(y - v) < a - 1e-3);
  for (let i = 1; i < xs.length; i++) for (let j = 1; j < ys.length; j++) if (!inside((xs[i] + xs[i - 1]) / 2, (ys[j] + ys[j - 1]) / 2)) {
    const [p, q, s, t] = [node[i - 1][j - 1], node[i][j - 1], node[i][j], node[i - 1][j]];
    if ((xs[i] + xs[i - 1]) * (ys[j] + ys[j - 1]) > 0) { m.tri(p, q, s); m.tri(p, s, t); } else { m.tri(p, q, t); m.tri(q, s, t); }      // along the crease of its corner
  }
  const find = (list, v) => list.findIndex((q) => Math.abs(q - v) < 1e-3);
  for (const [u, v] of at) {
    const i0 = find(xs, u - a), j0 = find(ys, v - a), round = []; for (let k = 0; k < 8; k++) round.push([i0 + k, j0]); for (let k = 0; k < 8; k++) round.push([i0 + 8, j0 + k]); for (let k = 0; k < 8; k++) round.push([i0 + 8 - k, j0 + 8]); for (let k = 0; k < 8; k++) round.push([i0, j0 + 8 - k]); round.push(round[0]);
    m.strip(round.map(([i, j]) => node[i][j]), round.map(([i, j]) => { const w = Math.atan2(ys[j] - v, xs[i] - u), x = u + r * Math.cos(w), y = v + r * Math.sin(w); return m.v([x, y, height(x, y)], slope(x, y)); }));
  }
  // the upright edge, with a fine break where the cushion starts, up into the case
  const rim = [...xs.slice(0, -1).map((x) => [x, -Y]), ...ys.slice(0, -1).map((y) => [X, y]), ...xs.slice(1).reverse().map((x) => [x, Y]), ...ys.slice(1).reverse().map((y) => [-X, y])].map(([x, y]) => place(x, y)), n = rim.length;
  const out = rim.map((p, i) => { const s = rim[(i + n - 1) % n], t = rim[(i + 1) % n], l = Math.hypot(t[0] - s[0], t[1] - s[1]); return [(t[1] - s[1]) / l, -(t[0] - s[0]) / l]; }), wall = [[0, -0.25], [0, EDGE - 0.05], [0.012, EDGE - 0.015], [0.04, EDGE + 0.006]];
  const edge = gridGeo(wall.length, n, (i, j, o) => { o[0] = rim[j][0] - out[j][0] * wall[i][0]; o[1] = rim[j][1] - out[j][1] * wall[i][0]; o[2] = wall[i][1]; }, (i, j, o) => { o[0] = j / 12; o[1] = i / 8; }, { closedJ: true, flip: true });
  return { plate: m.geo(), edge, height, at, TOP, W: 2 * (X - B) + 3, H: 2 * (Y - B) + 1 };
}

function full(D) {
  const X = D.outerX, Y = D.endY, ix = D.innerX, by = D.bodyY, EDGE = -D.backEdgeZ, TOP = -D.backZ, B = D.backBevel, r = D.backScrewR, flat = skin(), wall = skin(), at = [[D.backScrewX, D.backScrewY], [-D.backScrewX, D.backScrewY], [-D.backScrewX, -D.backScrewY], [D.backScrewX, -D.backScrewY]];
  /** Half of the outline, from the recess at 12 round the flank to the recess at 6, drawn in by b; [x, y, nx, ny]. */
  const half = (b, R = D.cornerR) => {
    const top = Math.max(0, ix - X + R), from = Math.asin(Math.sqrt(1 - (top / (R - b)) ** 2)), out = top ? [] : [[ix, Y - b, 0, 1]];     // a round corner may reach the recess
    for (const q of [1, -1]) {
      for (let i = 0; i <= 20; i++) { const w = q > 0 ? from * (1 - i / 20) : -from * i / 20; out.push([X - R + (R - b) * Math.cos(w), q * (Y - R) + (R - b) * Math.sin(w), Math.cos(w), Math.sin(w)]); }
      if (q > 0) out.push([X - b, 0, 1, 0]);      // a corner halfway down the flank: kit/wrist.js takes a mesh with none within 12 mm of the middle for a part of the band
    }
    if (!top) out.push([ix, b - Y, 0, -1]); return out;
  };
  const rows = [[0.05, 0, 0.7, -0.7], [0, 0.05, 1, 0], [0, EDGE - 0.03, 1, 0], [0.03, EDGE + 0.01, null], [B - 0.03, TOP - 0.02, null], [B, TOP, 0.35, 0.94]], l = Math.hypot(TOP - EDGE, B), cham = [(TOP - EDGE) / l, B / l];
  for (const s of [1, -1]) {
    const lay = rows.map(([b, z, c, e]) => half(b).map(([x, y, nx, ny]) => wall.v([s * x, y, z], c === null ? [s * nx * cham[0], ny * cham[0], cham[1]] : [s * nx * c, ny * c, e]))); for (let i = 1; i < lay.length; i++) wall.strip(lay[i - 1], lay[i]);
    for (const q of [1, -1]) {       // where the band comes in: the brancard's cut end and the recess
      const c = [[by, 0], ...rows.map(([b, z]) => [half(b)[0][1], z]), [by, TOP]].map(([y, z]) => wall.v([s * ix, q * y, z], [-s, 0, 0])); for (let i = 2; i < c.length; i++) wall.tri(c[0], c[i - 1], c[i]);
    }
  }
  for (const q of [1, -1]) wall.strip([[-ix, 0], [ix, 0]].map(([x, z]) => wall.v([x, q * by, z], [0, q, 0])), [[-ix, TOP], [ix, TOP]].map(([x, z]) => wall.v([x, q * by, z], [0, q, 0])));
  const right = half(B).map(([x, y]) => [x, y]), line = [[ix, by], ...right, [ix, -by], [-ix, -by], ...right.map(([x, y]) => [-x, y]).reverse(), [-ix, by]], holes = at.map(([x, y]) => Array.from({ length: 40 }, (_, i) => [x + r * Math.cos(TAU * i / 40), y + r * Math.sin(TAU * i / 40)]));
  const V = (p) => new THREE.Vector2(...p), all = [...line, ...holes.flat()].map(([x, y]) => flat.v([x, y, TOP], [0, 0, 1])); for (const t of THREE.ShapeUtils.triangulateShape(line.map(V), holes.map((h) => h.map(V)))) flat.tri(...t.map((i) => all[i]));
  return { plate: flat.geo(), edge: wall.geo(), height: () => TOP, at, TOP, W: 2 * (X - B) - 0.2, H: 2 * Math.min(by, Y - D.cornerR) - 0.4 };
}

// What stands on them, mm from the middle, x as you read it. sans: [words, middle x, foot, cap height, length].
// [R] hand-wound, straight from behind: 22 mm WGTA0010-7 (40.3 px a mm), 25.5 mm WGTA0011-9; WGTA0211-4 and WGTA0303-4 aslant: the same lines, their own numbers.
const WOUND = {
  small: { name: [0, 5.8, 2.49], mec: 0.87, swiss: [-1.04, 1.03, 8.91], fish: [-3, -2.45, 1.4, 0.65], no: [2.6, -2.96, 1.03, 3.2], serial: [-4.86, 1, 9.65], marks: -6.2, title: [-0.75, -6.78, 1.1, 3.6] },
  large: { name: [0, 6.5, 2.95], mec: 0.85, swiss: [-1.27, 1.12, 9.06], fish: [-3.05, -2.75, 1.42, 0.65], no: [2.6, -3.26, 1.08, 3.25], serial: [-5.25, 1.05, 9.7], marks: -6.95, title: [-0.8, -7.6, 1.1, 3.6] },
};
// [R] automatic, WGTA0357-5 flattened by its eight screws (2.3 px off at the most)
const auto = (D, m) => (x, grow) => {
  const S = (t, cx, y, cap, w) => sans(x, t, cx, y - grow / 2, cap + grow, w + grow, 0.12 + grow), line = 0.055 + grow;
  script(x, 0, 7.4, 2.94, grow); S('AUTOMATIC', 0, -0.32, 1.06, 8.1); S('SWISS MADE', 0, -2.38, 1.06, 8.8); S('WATER RESISTANT', 0, -4.4, 1.06, 13);
  if (m.no) { S('OOOOOO##', -2.15, -6.5, 1.06, 9.4); S(m.no, 5.45, -6.5, 1.06, 3.06); } else S('OOOOOO##', 0, -6.5, 1.06, 9.4);
  mark(x, 'maker', -4.35, -8.35, 0.4, 0.8, line); S(m.metal === 'platinum' ? 'Pt 950' : 'Au 750', -1.05, -8.97, 1.15, 3.5); mark(x, 'scales', 3.05, -8.35, 0.42, 0.42, line * 0.8); mark(x, 'head', 4.35, -8.35, 0.46, 0.42, line * 0.8);
};
const wound = (D, m) => (x, grow) => {
  const T = D.outerX > 12 ? WOUND.large : WOUND.small, S = (t, cx, y, cap, w) => sans(x, t, cx, y - grow / 2, cap + grow, w + grow, 0.12 + grow), line = 0.055 + grow;
  script(x, ...T.name, grow); mecanique(x, 0, T.mec, 0.8, grow); S('SWISS MADE', 0, ...T.swiss); mark(x, 'fish', ...T.fish, line); if (m.no) S(m.no, ...T.no);
  S(m.metal === 'rose' ? 'OOOOOOXX' : 'OOOOOO##', 0, ...T.serial); mark(x, 'maker', -5.04, T.marks, 0.5, 0.82, line); S(m.metal === 'platinum' ? 'Pt 950' : 'Au 750', ...T.title); mark(x, 'scales', 3.05, T.marks, 0.78, 0.53, line * 0.8); mark(x, 'head', 4.98, T.marks, 0.58, 0.48, line * 0.8);
};
// [R] the 16.5 mm one, WGTA0352-5; no picture shows the wider ones' backs: [E] the same words, spread with the case, and no case number
const quartz = (D, m) => (x, grow) => {
  const V = D.endY / 12, K = 1 + 0.6 * (D.outerX / 8.25 - 1) * 0.5, S = (t, cx, y, cap, w) => sans(x, t, cx * K, y * V - grow / 2, cap * K + grow, w * K + grow, 0.12 + grow), line = 0.05 + grow, id = 'OOOOOO##';
  script(x, 0.1, 5.4 * V, 1.92 * K, grow); S('SWISS MADE', 0, -0.9, 0.85, 7.1); S('WATER RESISTANT', 0, -2.5, 0.85, 10.7);
  mark(x, 'maker', -4.1 * K, -3.85 * V, 0.66 * K, 0.85 * K, line); S('Au 750', -1.03, -4.3, 1, 3.6); mark(x, 'scales', 2.1 * K, -3.9 * V, 0.44 * K, 0.44 * K, line * 0.8); mark(x, 'head', 3.55 * K, -3.9 * V, 0.48 * K, 0.42 * K, line * 0.8);
  if (m.no) { S(id, -2, -6.1, 0.95, 7.7); S(m.no, 4.45, -6.1, 0.95, 2.5); } else S(id, 0, -6.1, 0.95, 7.7);
};

export function goldBack({ D, F, model, renderer, report }) {
  const group = new THREE.Group(), joint = D.flank === 'joint', { plate, edge, height, at, TOP, W, H } = joint ? full(D) : cushion(D); group.name = 'back'; group.rotation.y = Math.PI;
  const add = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; group.add(o); };
  add(plate, F.brushed, 'back plate'); add(edge, F.polished, 'back edge');
  for (const [g, m, name] of screws(at.map(([x, y], i) => [x, y, 0.5 + 1.37 * i]), D.backScrewR, height, joint ? 3 : 1, F)) add(g, m, name);
  const { mesh, own } = engrave({ W, H, top: TOP, F, renderer, words: (joint ? quartz : model.back === 'louis-auto' ? auto : wound)(D, model) }); group.add(mesh);
  report.back = { triangles: group.children.reduce((s, o) => s + (o.geometry.index || o.geometry.attributes.position).count / 3, 0) };
  return { group, dispose() { for (const o of own) o.dispose(); } };
}
