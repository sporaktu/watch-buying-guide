// The mid-case with its four twisted lugs, the conical crown on its tube, and the two marks under the lugs.
//
// The top of the case is one height function, topZ(x, y): an outer facet that falls from the crease to the flank, an
// inner facet that falls from the crease to the end link, and the end's slanting bevel. The crease starts at the round
// collar under the bezel near 3 and 9 and runs out to the lug's inner tip corner, so the outer facet grows from a sliver to the lug's whole
// width while the inner one opens and closes again. Heights and normals both come from that function, so the mirrors
// are true curves. The mesh's rows and columns are laid along the crease, the bevel's line and the slanted end.
import * as THREE from '../../vendor/three.module.js';
import { TAU, BRUSH_TILE, lathe, merge, bevelPlate, arc } from '../../kit/geo.js';
import { D, flankX, ridgeZ, lugUnder, endTop } from './dims.js';
import { OMEGA, OMEGA_SIZE, scaled, fillShapes } from './emblem.js';
import { makeRoom, soft, cased, LUG_LEAST } from './finish.js';

const IN_X = D.lugGap / 2;
const EDGE = 0.09, EDGE_IN = 0.04;   // [E] bright round along the flank's edges; along the lug's inner edges
const COLLAR_R = 20.0;               // [E] the round step under the bezel that the inner facets run into
const COLLAR_IN = 0.24, COLLAR_OUT = 0.05;   // [E] the step's hollow foot reaches this far out, its top edge this far in
const UNDER_R = D.backR - 0.2;       // the underside runs in 0.2 over the back's edge
const COLLAR_SOFT = 0.12, STEP_FOOT = 3.4;   // [E] the step's edge over the end link, and its foot inside it
const WALL_TOP = 4.1;                // [E] the wall beside the lugs ends here, inside the end link

const END_SLOPE = (D.lugTipY - D.lugTipOuterY) / (D.lugTipOuterX - IN_X);
// [R] the end's bevel falls 2.9 per mm to z -0.9 at the end face (flank's upper edge on side-frat.png and
// side-mono.png: z 2.0 at y 21.5, 0.5 at 22.3, -1 at 22.6). It then starts at y 21.7 outside, not 21.5.
const BEVEL_SLOPE = 2.9, BEVEL_Z = -0.9;
const SOFT = 0.07;                          // [E] softness of the line where the bevel cuts the facets
const CORNER_OUT = 0.3, CORNER_IN = 0.05;   // [R] the end's corners in plan, f-lug.png; [E]

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth01 = (v) => { const u = clamp(v); return u * u * (3 - 2 * u); };
const lerp = (a, b, t) => a + (b - a) * t;
const norm = (n) => { const l = Math.hypot(n[0], n[1], n[2]) || 1; return [n[0] / l, n[1] / l, n[2] / l]; };

// ---- the guide curves, all of a = |y| ----

/** [R] How far the crease lies inside the outline: 1.3 at y 14.8, 1.55 at 18.2, 1.8 at 20.5, 2.3 at 23.4 (f-lug.png). */
const creaseIn = (a) => 0.45 + 0.07 * (Math.hypot(a, 4) - 4) + 0.45 * Math.pow(a / 23.4, 8);
/** [R] The flank's upper edge: 5.2 at y 12, 4.8 at 15.3, 4.4 at 17.3, 3.5 at 19.6, 2.1 at 21.5 (the two side views). */
const flankTop = (a) => 5.4 - 3.2 * Math.pow(a / 21.5, 5.4);
const creaseX = (a) => flankX(a) - creaseIn(a);
/** Slope of the inner facet: it meets the end link's top at the lug's inner face, a little under it beside the bezel. */
function innerSlope(a) {
  const b = 17 + Math.log(1 + Math.exp((a - 17) * 2)) / 2;   // level inward of y 17, where there is no end link
  const zi = endTop(b) + 0.03 - 0.25 * (1 - smooth01((b - 17) / 3));
  return clamp((ridgeZ(b) - zi) / Math.max(0.4, creaseX(b) - IN_X), 0.1, 0.8);
}
// what the round of the inner corner takes off the tip is put back, so that the lugs still measure 47.91
const ROUND_LOSS = CORNER_IN * (END_SLOPE + Math.hypot(END_SLOPE, 1) - 1);
const endY = (x) => D.lugTipY + ROUND_LOSS - END_SLOPE * (x - IN_X);

/** Height of the polished top at x > 0. */
function topZ(x, y) {
  const a = Math.abs(y), d = x - creaseX(a), so = (ridgeZ(a) - flankTop(a)) / creaseIn(a), si = innerSlope(a);
  const w = 0.4 - 0.31 * smooth01((a - 8) / 13);   // [E] the crease is a soft turn near the bezel and crisper at the tip
  const facets = ridgeZ(a) - (so - si) / 2 * d - (so + si) / 2 * (Math.hypot(d, w) - w / 2);
  const bevel = BEVEL_Z + BEVEL_SLOPE * (endY(x) - a), k = SOFT;
  return (facets + bevel - Math.hypot(facets - bevel, k)) / 2;
}
const underZ = (x, y) => lugUnder(y);
/** Outward normal of a height function: up for the top (dir 1), down for the underside (dir -1). */
function slopeN(f, x, y, dir) {
  const h = 1e-3;
  return norm([-dir * (f(x + h, y) - f(x - h, y)) / (2 * h), -dir * (f(x, y + h) - f(x, y - h)) / (2 * h), dir]);
}
/** Where the bevel cuts the facets, at x. */
function bevelY(x) {
  let lo = 20, hi = endY(x);
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    if (topZ(x, m) < BEVEL_Z + BEVEL_SLOPE * (endY(x) - m) - SOFT / 2) lo = m; else hi = m;
  }
  return (lo + hi) / 2;
}

/**
 * What the lugs' facets mirror. A STATED TRICK, as on the band's sides: the kit's studio has dark walls, which turn the
 * steep facets near-black from the front, where every picture shows them pale with a black bevel at the end. Here a
 * white ceiling greys toward the sides, and three things are black: all that lies well below the watch (the bevel from
 * the front), a band low toward 12 and 6 (the bevel from three-quarter views), and the place beside the viewer, where a
 * camera would stand. The last is Omega's dark reflection beside the collar: sharp toward 6, soft toward 12.
 */
function lugLight(x, y, z) {
  const ax = Math.abs(x), ay = Math.abs(y);
  let v = 1.12 - 0.56 * soft(0.42, 0.72, ax) + 0.2 * soft(0.85, 0.97, ax);
  v *= 1 - 0.14 * soft(0.1, 0.55, -z + 0.3) * (1 - soft(0.6, 0.9, ax));
  v *= 1 - 0.93 * soft(0.84, 0.9, ay) * (1 - soft(0.955, 0.975, ay)) * soft(0.1, -0.06, z);
  v *= 1 - 0.98 * soft(0.76, 0.86, z) * soft(0.16, 0.24, ax) * (y < 0 ? 1 - soft(0.17, 0.25, -y) : 1 - soft(0, 0.26, y - 2.2 * (0.4 - ax)));
  return 0.015 + v * (1 - 0.98 * soft(0.56, 0.66, -z) * (1 - soft(0.7, 0.85, ax)));
}
/** The light the undersides mirror: a pale floor, dark only toward the ends. */
function bellyLight(x, y, z) {
  const ax = Math.abs(x), ay = Math.abs(y);
  let v = 1.12 - 0.56 * soft(0.42, 0.72, ax) + 0.2 * soft(0.85, 0.97, ax);
  v *= 1 - 0.14 * soft(0.1, 0.55, -z + 0.3) * (1 - soft(0.6, 0.9, ax));
  v *= 1 - 0.93 * soft(0.72, 0.8, ay) * (1 - soft(0.9, 0.96, ay)) * soft(0.45, 0.3, z);
  return 0.03 + v * (1 - 0.96 * soft(0.3, 0.42, -z) * (1 - soft(0.7, 0.85, ax)));
}

/** The undersides' own: white below the watch, with the one black band toward 12 and 6 that back-head.png shows. */
const underLight = (x, y, z) => bellyLight(x, y, -z) * (1 - 0.94 * soft(0.16, 0.2, Math.abs(y)) * (1 - soft(0.29, 0.35, Math.abs(y))) * soft(0.86, 0.92, -z));

// ---- meshes ----

/** A grid of { p, n, uv }, wound to face its own normals; triangles without area are left out. */
function surface(rows) {
  const nj = rows[0].length, P = [], N = [], U = [], idx = [];
  for (const row of rows) for (const v of row) { P.push(...v.p); N.push(...v.n); U.push(...(v.uv || [v.p[1] / BRUSH_TILE, v.p[0] / BRUSH_TILE])); }
  const tri = (a, b, c) => {
    const A = a * 3, B = b * 3, C = c * 3;
    const u = [P[B] - P[A], P[B + 1] - P[A + 1], P[B + 2] - P[A + 2]], v = [P[C] - P[A], P[C + 1] - P[A + 1], P[C + 2] - P[A + 2]];
    const x = u[1] * v[2] - u[2] * v[1], y = u[2] * v[0] - u[0] * v[2], z = u[0] * v[1] - u[1] * v[0];
    if (Math.hypot(x, y, z) < 1e-9) return;
    const d = x * (N[A] + N[B] + N[C]) + y * (N[A + 1] + N[B + 1] + N[C + 1]) + z * (N[A + 2] + N[B + 2] + N[C + 2]);
    if (d >= 0) idx.push(a, b, c); else idx.push(a, c, b);
  };
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < nj - 1; j++) {
    const a = i * nj + j, b = a + nj;
    tri(a, b, a + 1); tri(b, b + 1, a + 1);
  }
  if (P.some(v => !Number.isFinite(v)) || N.some(v => !Number.isFinite(v))) throw new Error('case: a surface has a point that is not a number');
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(idx);
  return g;
}

function part(geo, mat, name) {
  if (!geo) throw new Error(`case: ${name} could not be merged`);
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

/** The outline's outward normal in plan at y. */
function flankN(y) {
  const h = 1e-3, dx = (flankX(y + h) - flankX(y - h)) / (2 * h), l = Math.hypot(1, dx);
  return [1 / l, -dx / l];
}

/**
 * One quarter of the case (x > 0, y > 0), as rows from the outline in to the collar, the back's edge or the lug's inner
 * face. The rows start level at 3 o'clock and lean over to lie along the bevel's line and then the slanted end.
 */
function quarter() {
  // The lug's plan corners are rounded: centre, and the angles at which each arc leaves its two sides.
  const nEnd = norm([END_SLOPE, 1, 0]), inset = (r, x) => endY(x) - r / nEnd[1];
  let yc = 22;
  for (let i = 0; i < 40; i++) { const n = flankN(yc); yc = inset(CORNER_OUT, flankX(yc) - CORNER_OUT * n[0]) + CORNER_OUT * n[1]; }
  const nf = flankN(yc), co = [flankX(yc) - CORNER_OUT * nf[0], yc - CORNER_OUT * nf[1]];
  const ci = [IN_X + CORNER_IN, inset(CORNER_IN, IN_X + CORNER_IN)];
  const aEnd = Math.atan2(nEnd[1], nEnd[0]), aF = Math.atan2(nf[1], nf[0]);
  const round = (c, r, a) => ({ x: c[0] + r * Math.cos(a), y: c[1] + r * Math.sin(a), n: [Math.cos(a), Math.sin(a)] });
  const flankAt = (y) => ({ x: flankX(y), y, n: flankN(y) });

  // Row by row: the outer point, the inner point, and how far the row follows the last one's shape.
  const yb = bevelY(12.95), yi = bevelY(IN_X + 0.06), LEAN = 17.6, rows = [];
  const cornerY = Math.sqrt((COLLAR_R + COLLAR_IN) ** 2 - IN_X ** 2), underY = Math.sqrt(UNDER_R ** 2 - IN_X ** 2);
  const level = [];
  for (let y = 0; y < LEAN - 0.01; y += LEAN / 58) level.push(y);
  for (const y of [cornerY, underY]) { let k = 0; level.forEach((v, i) => { if (Math.abs(v - y) < Math.abs(level[k] - y)) k = i; }); level[k] = y; }
  for (const y of level) rows.push({ o: flankAt(y), yi: y, b: 0, k: 0 });
  for (let i = 0; i <= 30; i++) { const t = 1 - (1 - i / 30) ** 1.35; rows.push({ o: flankAt(lerp(LEAN, yb, t)), yi: lerp(LEAN, yi, t), b: t ** 2, k: 0 }); }
  // the outer corner's arc is split: its first half ends the flank, its second half belongs to the end
  const mid = (aF + aEnd) / 2, tail = [];
  for (let i = 1; i <= 6; i++) tail.push(flankAt(lerp(yb, yc, i / 6)));
  for (let i = 1; i <= 5; i++) tail.push(round(co, CORNER_OUT, lerp(aF, mid, i / 5)));
  const iTop = ci[1];
  tail.forEach((o, i) => rows.push({ o, yi: lerp(yi, iTop, (i + 1) / tail.length), b: 1, k: (i + 1) / tail.length }));
  for (let i = 1; i <= 4; i++) rows[rows.length - 5 + i].inner = round(ci, CORNER_IN, lerp(Math.PI, 0.75 * Math.PI, (i - 1) / 3));
  // the end line, from the middle of one corner to the middle of the other
  const line = [];
  for (let i = 0; i <= 5; i++) line.push(round(co, CORNER_OUT, lerp(mid, aEnd, i / 5)));
  const a = line[line.length - 1], b = round(ci, CORNER_IN, aEnd);
  for (let i = 1; i < 12; i++) line.push({ x: lerp(a.x, b.x, i / 12), y: lerp(a.y, b.y, i / 12), n: a.n });
  for (let i = 0; i <= 4; i++) line.push(round(ci, CORNER_IN, lerp(aEnd, 0.75 * Math.PI, i / 4)));
  return { rows, line, cornerY, underY, yb, yi };
}


function build(q) {
  const { rows, line, cornerY, underY, yb, yi } = q, last = rows.length - 1;
  /** Move an outline point in, so that a round of radius r is tangent to both the wall and the skin there. */
  const seat = (o, f, dir, r) => {
    let x = o.x - o.n[0] * r, y = o.y - o.n[1] * r;
    for (let i = 0; i < 8; i++) { const n = slopeN(f, x, y, dir); x = o.x - r * o.n[0] + r * n[0]; y = o.y - r * o.n[1] + r * n[1]; }
    return { x, y, wall: o.n, r };
  };
  const skin = (f, dir, stopY, radius, fracs) => {
    const end = line.map((o, i) => seat(o, f, dir, lerp(EDGE, EDGE_IN, smooth01(i / (line.length - 1)))));
    const cols = line.length, eO = end[0], eI = end[cols - 1];
    return rows.map((row, r) => {
      if (r === last) return end;
      const O = seat(row.o, f, dir, EDGE);
      const inner = row.inner || { x: IN_X, y: row.yi, n: [-1, 0] };
      const free = row.yi < stopY - 1e-6;
      const I = free ? { x: Math.sqrt(radius ** 2 - row.yi ** 2), y: row.yi } : seat(inner, f, dir, EDGE_IN);
      const at = fracs(O, I, cols);
      return at.map((t, j) => {
        if (j === 0) return O;
        if (j === cols - 1) return I;
        const e = end[j], te = (e.x - eO.x) / (eI.x - eO.x), s = lerp(t, te, row.k ** 3);
        // near the end the rows take on the shape of the bevel's line, then of the end line
        const x = lerp(O.x, I.x, s), far = (e.y - lerp(eO.y, eI.y, te)) * row.k ** 3;
        const cut = row.b ? (bevelY(x) - lerp(yb, yi, s)) * row.b * (1 - row.k) : 0;
        return { x, y: lerp(O.y, I.y, s) + far + cut };
      });
    }).map(line2 => line2.map((v) => { const n = slopeN(f, v.x, v.y, dir); return { ...v, p: [v.x, v.y, f(v.x, v.y)], n }; }));
  };
  // columns gather at the crease, which is a column of its own wherever it is on the lug
  const alongCrease = (O, I, cols) => {
    let t = 0.5;
    for (let i = 0; i < 30; i++) { const x = lerp(O.x, I.x, t), y = lerp(O.y, I.y, t); t = clamp(t + (x - creaseX(y)) / Math.max(0.3, O.x - I.x) * 0.8, 0.12, 0.9); }
    const nO = Math.floor(cols / 2);
    return Array.from({ length: cols }, (_, j) => (j <= nO ? t * (1 - (1 - j / nO) ** 1.5) : t + (1 - t) * ((j - nO) / (cols - 1 - nO)) ** 1.5));
  };
  const even = (O, I, cols) => Array.from({ length: cols }, (_, j) => j / (cols - 1));
  return { top: skin(topZ, 1, cornerY, COLLAR_R + COLLAR_IN, alongCrease), under: skin(underZ, -1, underY, UNDER_R, even) };
}

/** The walls and rounds that hang from the edges of the two skins, walked from 3 o'clock out to the tip and back in. */
function skirts({ top, under }, rows, cornerY) {
  const walk = (skin) => {
    const n = skin.length, c = skin[0].length;
    return { flank: skin.map(r => r[0]), end: skin[n - 1].slice(), inner: skin.filter((r, i) => rows[i].yi >= cornerY - 1e-6).map(r => r[c - 1]) };
  };
  const T = walk(top), U = walk(under), out = { flank: [], polished: [], inner: [] };
  const round = (v, wall) => {
    const c = v.p.map((p, i) => p - v.r * v.n[i]), w = [wall[0], wall[1], 0];
    return Array.from({ length: 5 }, (_, j) => {
      const s = j / 4, m = j === 4 ? w : norm(v.n.map((k, i) => lerp(k, w[i], s)));
      return { p: c.map((p, i) => p + v.r * m[i]), n: m };
    });
  };
  for (const side of ['flank', 'end', 'inner']) {
    let along = 0, before = null;
    const walls = T[side].map((t, i) => {
      const u = U[side][i], wall = t.wall || u.wall, a = round(t, wall), b = round(u, wall), A = a[4], B = b[4];
      if (before) along += Math.hypot(A.p[0] - before[0], A.p[1] - before[1]);
      before = A.p;
      const n = 7;
      return { a, b, w: Array.from({ length: n }, (_, j) => { const p = A.p.map((v, k) => lerp(v, B.p[k], j / (n - 1))); return { p, n: A.n, uv: [along / BRUSH_TILE, p[2] / BRUSH_TILE] }; }) };
    });
    out.polished.push(walls.map(w => w.a), walls.map(w => w.b));
    (side === 'flank' ? out.flank : side === 'inner' ? out.inner : out.polished).push(walls.map(w => w.w));
  }
  return out;
}

/** The round step under the bezel: up from the inner facet's edge in a hollow foot and over a soft edge to the shelf. */
function collar(top, rows, cornerY) {
  const r0 = COLLAR_R + COLLAR_IN, r1 = COLLAR_R - COLLAR_OUT, N = 16;
  // leaves the facet along the facet's own slope, so that no line shows where the two meet
  const stepZ = (x, y) => lerp(topZ(x, y), D.caseTop, smooth01((r0 - Math.hypot(x, y)) / (r0 - r1)));
  const strip = top.filter((_, i) => rows[i].yi <= cornerY + 1e-6).map((row) => {
    const I = row[row.length - 1], phi = Math.atan2(I.y, I.x), c = Math.cos(phi), s = Math.sin(phi);
    const line = Array.from({ length: N + 1 }, (_, j) => {
      const x = lerp(r0, r1, j / N) * c, y = lerp(r0, r1, j / N) * s;
      return { p: [x, y, stepZ(x, y)], n: slopeN(stepZ, x, y, 1) };
    });
    line.push({ p: [18.9 * c, 18.9 * s, D.caseTop], n: [0, 0, 1] });
    return line;
  });
  const tail = strip[strip.length - 1], phi = Math.atan2(cornerY, IN_X), nEnd = [-Math.sin(phi), Math.cos(phi), 0];
  // the step's own end beside the end link
  const cap = [tail.map(v => ({ p: v.p, n: nEnd })), tail.map(v => ({ p: [v.p[0], v.p[1], WALL_TOP - 0.3], n: nEnd }))];
  return { strip, cap };
}

/**
 * What closes the case between the lugs at 12 and 6 (y > 0, x both ways): the polished step under the bezel runs on over
 * the end link, as sib-lug.png shows, and below it everything is inside the end link.
 */
function between() {
  const R = COLLAR_R, step = Math.sqrt(R * R - D.wallY ** 2), half = IN_X + 0.15, out = { walls: [], tops: [], floors: [] };
  const span = (x0, x1, n, f) => Array.from({ length: n + 1 }, (_, i) => f(lerp(x0, x1, i / n)));
  const up = [0, 1, 0], wall = (x, z) => ({ p: [x, D.wallY, z], n: up, uv: [x / BRUSH_TILE, z / BRUSH_TILE] });
  const flat = (x, y, z) => ({ p: [x, y, z], n: [0, 0, 1] });
  out.walls.push(span(-half, half, 24, x => [lugUnder(D.wallY), 2, WALL_TOP].map(z => wall(x, z))));
  const line = [[18.4, D.caseTop, 0]];   // [r, z, how far the normal has turned outward]
  for (let i = 0; i <= 6; i++) { const a = Math.PI / 2 * i / 6; line.push([R - COLLAR_SOFT * (1 - Math.sin(a)), D.caseTop - COLLAR_SOFT * (1 - Math.cos(a)), a]); }
  line.push([R, STEP_FOOT, Math.PI / 2]);
  const reach = Math.asin(half / R);
  out.tops.push(span(-reach, reach, 64, a => line.map(([r, z, t]) => ({ p: [r * Math.sin(a), r * Math.cos(a), z], n: [Math.sin(t) * Math.sin(a), Math.sin(t) * Math.cos(a), Math.cos(t)] }))));
  for (const s of [1, -1]) {
    out.tops.push(span(step, half, 10, x => [flat(s * x, Math.sqrt(R * R - x * x), WALL_TOP), flat(s * x, D.wallY, WALL_TOP)]));
    const x0 = Math.sqrt(UNDER_R ** 2 - D.wallY ** 2);
    out.floors.push(span(x0, half, 10, (x) => { const y0 = Math.sqrt(UNDER_R ** 2 - x * x); return [0, 0.5, 1].map((t) => { const y = lerp(y0, D.wallY, t); return { p: [s * x, y, lugUnder(y)], n: slopeN(underZ, x, y, -1) }; }); }));
  }
  return out;
}

/** Copies of a grid in the quadrants asked for. */
const mirrored = (grid, signs) => signs.map(([sx, sy]) => surface(grid.map(row => row.map(v => ({
  p: [sx * v.p[0], sy * v.p[1], v.p[2]], n: [sx * v.n[0], sy * v.n[1], v.n[2]], uv: v.uv && [sy * v.uv[0], v.uv[1]],
})))));
const FOUR = [[1, 1], [-1, 1], [1, -1], [-1, -1]], TWO = [[1, 1], [1, -1]];

// ---- crown: built along +Z from the case's centre (z here is the watch's x), then laid along +X ----

const HOLLOW = { r: 2.78, half: 0.155 };   // [R] crown-fr.png: the hollows reach in to r 2.78 and take 18 of each 36 degrees at the rim
const TUBE_R = 2.35;                       // [E]
const DISC_X = D.crownX1;

function crownBody() {
  const { crownX0: a, crownR0: r0, crownR1: r1, crownFaceR: rf, crownLobes: n } = D;
  // a round cutter's path: the hollow's radius grows away from its middle until it passes the lobe's own round
  const cut = (r, z, phi) => {
    const pitch = TAU / n, d = Math.abs(((phi - Math.PI / 2) / pitch + 100) % 1 - 0.5) * pitch;   // 0 in a hollow; a lobe at 12 o'clock
    const c = HOLLOW.r + (r1 - HOLLOW.r) * (d / HOLLOW.half) ** 2, k = 0.06;
    return [(r + c - Math.hypot(r - c, k)) / 2, z];
  };
  const cone = Array.from({ length: 4 }, (_, i) => [lerp(r0, r1, i / 3), lerp(a + 0.1, DISC_X - 0.5, i / 3)]);
  // rows close together, so that the scallops the hollows cut in the chamfer come out clean
  const fine = (l) => l.flatMap((p, i) => (i ? [1, 2, 3, 4].map(k => [lerp(l[i - 1][0], p[0], k / 4), lerp(l[i - 1][1], p[1], k / 4)]) : [p]));
  const nose = fine([...arc(r1 - 0.1, DISC_X - 0.5, 0.1, 0, 0.75, 4, true), [2.9, DISC_X - 0.2], [2.75, DISC_X - 0.09], [rf + 0.04, DISC_X - 0.02], [rf, DISC_X]]);
  const side = lathe([[[r0 - 0.12, a], ...cone, ...nose]], { segs: 240, mod: cut });
  const rest = lathe([
    [[TUBE_R - 0.2, a], [r0 - 0.14, a]],
    // the tube with its flange, sunk 0.3 in the flank
    [[TUBE_R, D.caseR + 0.22], [TUBE_R, a + 0.02]],
    [[TUBE_R, D.caseR + 0.22], [2.96, D.caseR + 0.22], [3.02, D.caseR + 0.16], [3.02, D.caseR - 0.3]].reverse(),
  ], { segs: 120 });
  return merge([side, rest]);
}

function crown(M, room) {
  const g = new THREE.Group(), matt = M.satin.clone();
  matt.name = 'crown end disc';
  // [R] fine-blasted, without a grain
  matt.map = null; matt.normalMap = null; matt.anisotropy = 0; matt.roughness = 0.42; matt.envMap = room.texture; matt.envMapIntensity = 0.8;
  matt.envMapRotation.set(0, Math.PI / 2, 0);   // it looks into the lugs' room with the ceiling straight out from the crown
  const disc = lathe([[[D.crownFaceR + 0.01, DISC_X], [1.3, DISC_X], [0, DISC_X]]], { segs: 160 });
  // [R] 3.35 wide over its feet and standing 0.2 proud: 390 of the disc's 590 px on crown-mono.png
  const k = 3.35 / OMEGA_SIZE.width, omega = bevelPlate(scaled(OMEGA, k, 0, -OMEGA_SIZE.height * k / 2).outline, DISC_X - 0.03, DISC_X + 0.2, 0.1, { drop: 0.13 });
  g.add(part(crownBody(), M.polished, 'crown body'), part(disc, matt, 'crown end disc'), part(omega, M.polished, 'crown omega'));
  g.name = 'crown';
  g.rotation.y = Math.PI / 2;
  g.position.set(0, 0, D.crownZ);
  return g;
}

// ---- the two marks under the crown-side lugs ----

// [R] back-head.png, 24.54 px/mm, centre 598,598: seen from the back, 12 up, x to the reader's right
// (that picture's lug tips lie 0.2 low of centre, which is taken off; the words then keep their distance to the flank)
const HALLMARK = { x: -12.45, y: 18.5, r: 1.3 };
const STEEL_TEXT = { from: [-14.6, -15.5], to: [-12.35, -21.4], length: 6.5, cap: 0.82 };

// [R] ss.png and hall.png: every stroke shows a dark outline round a lighter floor
const DARK = '#55575a', LIGHT = '#b4b6b8';

/** The words, centred on the origin, `length` long over all. */
function drawWords(x) {
  const { length, cap } = STEEL_TEXT, px = 100, text = [...'Stainless Steel'];
  x.save(); x.scale(1 / px, -1 / px);
  x.font = `500 ${cap / 0.7 * px}px Jost`; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  const w = text.map(ch => x.measureText(ch).width), gap = (length * px - w.reduce((a, b) => a + b, 0)) / (text.length - 1);
  let at = -length * px / 2;
  x.lineWidth = 0.09 * px;
  text.forEach((ch, i) => { x.strokeStyle = DARK; x.strokeText(ch, at, cap / 2 * px); x.fillStyle = LIGHT; x.fillText(ch, at, cap / 2 * px); at += w[i] + gap; });
  x.restore();
}

function drawHallmark(x) {
  const px = ([a, b]) => [(a - 605) / 196.3, (465 - b) / 196.3];   // the grid it was drawn on: hall.png, 8 times back-head.png
  const line = (pts, w) => { x.lineWidth = w; x.beginPath(); pts.map(px).forEach((p, i, l) => (i === 0 ? x.moveTo(...p) : i === l.length - 1 ? x.lineTo(...p) : x.quadraticCurveTo(...p, (p[0] + l[i + 1][0]) / 2, (p[1] + l[i + 1][1]) / 2))); x.stroke(); };
  const star = (c, r, turn) => { x.beginPath(); for (let i = 0; i < 10; i++) { const a = turn + i * Math.PI / 5, q = i % 2 ? r * 0.42 : r, [cx, cy] = px(c); x.lineTo(cx + q * Math.cos(a), cy + q * Math.sin(a)); } x.closePath(); x.fill(); };
  x.lineWidth = 0.07; x.beginPath(); x.arc(0, 0, HALLMARK.r - 0.035, 0, TAU); x.stroke();
  // the omega, leaning 19 degrees
  x.save(); x.translate(...px([588, 395])); x.rotate(-19 * Math.PI / 180);
  const k = 1.58 / 1.99; const omega = scaled(OMEGA, k, 0, -0.86 * k);
  x.fillStyle = LIGHT; fillShapes(x, [omega]); x.fillStyle = DARK;
  x.lineWidth = 0.05; x.beginPath(); omega.outline.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.closePath(); x.stroke();
  x.restore();
  // the fine arcs behind it
  line([[625, 222], [545, 300], [480, 450]], 0.035);
  line([[400, 325], [470, 300], [560, 290], [670, 325]], 0.035);
  line([[365, 440], [410, 510], [480, 545]], 0.035);
  line([[690, 235], [735, 300], [790, 390], [850, 450]], 0.035);
  // two small stars, the squiggle at the lower left and the open loop at the lower right
  star([530, 577], 0.2, 0.4); star([762, 350], 0.24, 0.1);
  line([[470, 535], [485, 590], [480, 655]], 0.05);
  line([[480, 600], [430, 570], [410, 600], [455, 650]], 0.05);
  line([[585, 665], [615, 685], [645, 680], [615, 620], [650, 560], [730, 535], [795, 570], [780, 640], [700, 690]], 0.1);
  line([[640, 645], [690, 590], [770, 605]], 0.05);
}

function marks(M) {
  const c = document.createElement('canvas'), S = 2048, W = 3, H = 7;   // mm: each mark has a W by H strip, side by side
  c.width = S; c.height = S;
  const x = c.getContext('2d'), kx = S / (2 * W), ky = S / H;
  x.fillStyle = x.strokeStyle = DARK; x.lineCap = x.lineJoin = 'round';
  x.setTransform(kx, 0, 0, -ky, S * 0.25, S / 2);
  drawHallmark(x);
  // The words run down the lug with their feet toward the flank: first letter at the top of the strip.
  x.setTransform(kx, 0, 0, -ky, S * 0.75, S / 2);
  x.rotate(-Math.PI / 2);
  drawWords(x);
  const map = new THREE.CanvasTexture(c);
  map.anisotropy = M.maxAniso; map.colorSpace = THREE.SRGBColorSpace;
  // the letters are cut and matt, so they stay grey where the mirror round them is white or black
  const cutSteel = new THREE.MeshPhysicalMaterial({ map, metalness: 0.2, roughness: 0.6, transparent: true, depthWrite: false });
  cutSteel.name = 'lug marks';
  const plate = (cx, cy, turn, strip) => surface(Array.from({ length: 29 }, (_, i) => Array.from({ length: 9 }, (_, j) => {
    const u = j / 8, v = i / 28, a = (u - 0.5) * W * (strip ? 0.45 : 0.95), b = (v - 0.5) * (strip ? H : W * 0.95);
    const X = cx + a * Math.cos(turn) - b * Math.sin(turn), Y = cy + a * Math.sin(turn) + b * Math.cos(turn), n = slopeN(underZ, -X, Y, -1);
    const uv = [strip * 0.5 + 0.25 + a / (2 * W), 0.5 + b / H];
    return { p: [-X, Y, lugUnder(Y) - 0.015], n, uv };   // back to the watch's own x: seen from behind it reads right
  })));
  const { from, to } = STEEL_TEXT, turn = Math.atan2(to[0] - from[0], from[1] - to[1]);
  const m = part(merge([plate(HALLMARK.x, HALLMARK.y, 0, 0), plate((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, turn, 1)]), cutSteel, 'lug marks');
  m.castShadow = false;
  return m;
}

export function buildCase({ M, renderer, report }) {
  const room = makeRoom(renderer, lugLight), floor = makeRoom(renderer, underLight), lug = M.polished.clone(), under = M.polished.clone();
  lug.name = 'lug facets'; under.name = 'lug undersides';
  for (const m of [lug, under]) { m.envMap = (m === lug ? room : floor).texture; m.envMapIntensity = 1; m.color.set(0xe6e8ea); m.roughness = 0.04; m.userData.sparkle = { room: 'sharp', strength: 1.1 }; cased(m, 'lug', LUG_LEAST); }
  const group = new THREE.Group();
  group.name = 'case';
  const q = quarter(), skins = build(q), hang = skirts(skins, q.rows, q.cornerY), step = collar(skins.top, q.rows, q.cornerY), mid = between();
  const four = (grids) => grids.flatMap(g => mirrored(g, FOUR)), two = (grids) => grids.flatMap(g => mirrored(g, TWO));
  group.add(
    part(merge(four(hang.flank)), M.brushed, 'case flank'),
    part(merge([...four([skins.top, step.strip, step.cap, ...hang.polished])]), lug, 'case facets and bevels'),
    part(merge([...four([skins.under]), ...two(mid.floors), ...two(mid.tops)]), under, 'case undersides'),   // the step over the end links mirrors their pale steel, not the dark
    part(merge([...four(hang.inner), ...two(mid.walls)]), M.satin, 'lug inner faces and walls'),
    crown(M, room), marks(M),
  );

  const box = new THREE.Box3(), r3 = (v) => +v.toFixed(3);
  let triangles = 0, draws = 0;
  group.children.slice(0, 4).forEach(m => box.expandByObject(m));
  group.traverse((o) => { if (o.isMesh) { draws++; triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
  report.case = { across: r3(box.max.x - box.min.x), tipToTip: r3(box.max.y - box.min.y), triangles, draws };
  const warn = (ok, text) => { if (!ok) report.warnings.push(`case: ${text}`); };
  warn(Math.abs(report.case.across - 2 * D.caseR) < 0.03, `it is ${report.case.across} across`);
  warn(Math.abs(report.case.tipToTip - 2 * D.lugTipY) < 0.01, `the lugs are ${report.case.tipToTip} tip to tip`);
  warn(triangles <= 90000 && draws <= 12, `${triangles} triangles in ${draws} draws`);
  return { group, dispose: () => { room.dispose(); floor.dispose(); } };
}
