// The closed folding Oysterclasp across the seam at the bottom of the loop: a steel cover in two parts with a polished
// gold strip down its middle and the raised gold coronet, its folded side walls, and inside it the two folded blades,
// the hinge block, the Easylink's folded link and the engraved marks.
//
// Frame: x across and y along, as on the watch; c is the height above the clasp's own bent line, + outward (away from
// the wrist). The line runs through both last pins and bows outward by SAG between them, so a point's distance outside
// the line through the pins is c + bend(y), and the watch's z is that taken away from the pins' z.
//
// Which end is which [R]: in dealer-126233-clasp-side.jpg the case back is seen with the winding crown on the left, so
// 12 o'clock is up, and the short part is at the bottom: it is the 6 o'clock side (y < 0). The seam's arc bulges toward
// the short part, and so do the coronet's balls (clasp-closed-1, -2, -4).
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, merge } from '../../kit/geo.js';
import { JUBILEE, linkSizes, linkProfile, piece, sideHair, sideBright, occl, placed, polyGap } from '../../kit/link.js';
import { BAND, CLASP, RHO, rowsAt, solveBand } from './band.js';
import { CORONET, coronet, coronetSolid, smoothed } from './coronet.js';

// NOT IN DIMS: all of these, read off the pictures against the gold strip's width (8.85 mm).
const CORONET_H = 5.4;            // [R] closed-4: 5.6, dealer: 5.3, closed-1: 5.6, closed-2: 5.8. CLASP.coronetH says 4.0
const CORONET_AT = 3.1;           // [R] from the seam to the tips of the balls
const CORONET_UP = 0.5;           // [E] how far it stands off the strip
const BALL = 1.55;                // [R] its balls are this much bigger than the dial coronet's: 0.9 across (closed-4; dealer 0.77)
const SAG = 2.2;                  // [R] bow of the cover along the wrist (dealer picture)
const ARC = 0.75;                 // [R] rise of the arc across the gold strip: 0.65 to 0.8
const SEAM_GAP = 0.22;            // [R] open line between the two parts
const TOP = 2.4, UNDER = 1.55;    // [E] the cover's outside and its floor; the links' crests (1.65) pass under its ends
const LIP = -1.0;                 // the walls' rim: just inside the band's own wrist side (1.05)
const WALL = 0.65, BOW = 0.12;    // [R] side walls: thickness, and how far they belly out
const PROUD = 0.08, CROWN = 0.12; // [R] the gold stands this far above the steel, and is crowned this much across
const LINE = 0.04;                // [E] the fine line between the two metals
const CUT = 0.8;                  // [R] the long part's walls lean back this far at their outer end (open-1, open-2)
const NOTCH = 0.4;                // [R] the little notch in the wall's rim at the seam (closed-4, open-1)

const G = CLASP.gold / 2, W = CLASP.width / 2;
const PIN = BAND.head;                          // both last pins are this far from the middle
const Y_OUT = 15.95, Y_IN = -(Y_OUT - ARC);     // the cover's steel ends: 12 o'clock side, 6 o'clock side
const SEAM = Y_IN + CLASP.shortLen;             // the long part's steel edge at the seam

const bend = (y) => SAG * (1 - (y / PIN) ** 2);
const dBend = (y) => -2 * SAG * y / (PIN * PIN);
const arcY = (x) => ARC * Math.max(0, 1 - (x / G) ** 2);
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const lerp = (a, b, t) => a + (b - a) * t;
const range = (a, b, step) => { const n = Math.max(1, Math.ceil(Math.abs(b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n)); };

// ---- the edges' shapes, as { t: distance in from the end, d: how far the top has fallen, s: its slope dd/dt } ----

/** A flat bevel w wide and h deep with softened corners (R at the top, r at the end face). */
function bevelEnd(w, h, r = 0.05, R = 0.08, n = 4) {
  const a = Math.atan2(h, w), l = r * Math.tan((Math.PI / 2 - a) / 2), out = [];
  for (let i = 0; i <= n; i++) { const p = lerp(Math.PI / 2, a, i / n); out.push({ t: r * (1 - Math.sin(p)), d: h + l - r * Math.cos(p), s: -Math.min(40, Math.tan(p)) }); }
  const L = R * Math.tan(a / 2);
  for (let i = 0; i <= n; i++) { const p = lerp(a, 0, i / n); out.push({ t: w + L - R * Math.sin(p), d: R * (1 - Math.cos(p)), s: -Math.tan(p) }); }
  return out;
}

/** A quarter of an ellipse: the top rolls over the end. */
function rollEnd(w, h, n = 10) {
  return Array.from({ length: n + 1 }, (_, i) => { const p = Math.PI / 2 * i / n; return { t: w * (1 - Math.cos(p)), d: h * (1 - Math.sin(p)), s: i ? -Math.min(40, h / w / Math.tan(p)) : -40 }; });
}

/** A path through [a, b, r] with its corners rounded: points with their unit tangent; straights get exact ones. */
function path(pts, n = 6) {
  const out = [];
  const add = (p, u) => out.push({ x: p[0], c: p[1], tx: u[0], tc: u[1] });
  const dir = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; };
  pts.forEach((p, i) => {
    if (i === 0) return add(p, dir(p, pts[1]));
    const u = dir(pts[i - 1], p);
    if (i === pts.length - 1) return add(p, u);
    const v = dir(p, pts[i + 1]), turn = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]), sg = Math.sign(turn), r = p[2];
    const l = r * Math.tan(Math.abs(turn) / 2), a = [p[0] - u[0] * l, p[1] - u[1] * l], m = [a[0] - sg * u[1] * r, a[1] + sg * u[0] * r];
    for (let k = 0; k <= n; k++) {
      const q = turn * k / n, cs = Math.cos(q), sn = Math.sin(q), e = [a[0] - m[0], a[1] - m[1]];
      add([m[0] + e[0] * cs - e[1] * sn, m[1] + e[0] * sn + e[1] * cs], [u[0] * cs - u[1] * sn, u[0] * sn + u[1] * cs]);
    }
  });
  return out;
}

/** Put points into the straight runs of a path longer than `step`. */
function fill(p, step) {
  const out = [p[0]];
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i], n = Math.ceil(Math.hypot(b.x - a.x, b.c - a.c) / step);
    for (let k = 1; k <= n; k++) out.push(k === n ? b : { x: lerp(a.x, b.x, k / n), c: lerp(a.c, b.c, k / n), tx: b.tx, tc: b.tc });
  }
  return out;
}

// ---- triangles, collected by material ----

function makeBins(zPin) {
  const bins = {};
  let low = 0;                    // the point nearest the wrist, measured from the pins' line
  const put = (name, g) => (bins[name] ||= []).push(g);

  /**
   * A grid of ni by nj points. at(i, j) gives [x, y, c, nx, ny, nc, grey] in the clasp's bent frame; the triangles are
   * wound to agree with the normals.
   */
  function grid(name, ni, nj, at) {
    const n = ni * nj, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3), idx = [];
    for (let i = 0, k = 0; i < ni; i++) for (let j = 0; j < nj; j++, k++) {
      const [x, y, c, nx, ny, nc, grey = 1] = at(i, j), o = c + bend(y), my = ny - dBend(y) * nc, l = Math.hypot(nx, my, nc) || 1;
      pos.set([x, y, zPin - o], k * 3); nor.set([nx / l, my / l, -nc / l], k * 3); col.fill(grey, k * 3, k * 3 + 3);
      uv.set([y / BRUSH_TILE, (x + (Math.abs(nc) > 0.7 ? 0 : c)) / BRUSH_TILE], k * 2);
      low = Math.min(low, o);
    }
    const tri = (a, b, c) => {
      const p = (k, q) => pos[k * 3 + q], u = [0, 1, 2].map(q => p(b, q) - p(a, q)), v = [0, 1, 2].map(q => p(c, q) - p(a, q));
      const m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      if (Math.hypot(...m) < 1e-9) return;
      const s = [0, 1, 2].reduce((t, q) => t + m[q] * (nor[a * 3 + q] + nor[b * 3 + q] + nor[c * 3 + q]), 0);
      if (s >= 0) idx.push(a, b, c); else idx.push(a, c, b);
    };
    for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) { const a = i * nj + j; tri(a, a + nj, a + nj + 1); tri(a, a + nj + 1, a + 1); }
    put(name, buffer(pos, nor, uv, col, idx));
  }

  /** A flat polygon [[x, y, c], ...] triangulated in the plane of axes (p, q), facing n. */
  function plate(name, pts, p, q, n, grey = 1) {
    const flat = pts.map(v => new THREE.Vector2(v[p], v[q]));
    const faces = THREE.ShapeUtils.triangulateShape(flat, []);
    for (const f of faces) grid(name, 2, 2, (i, j) => [...pts[f[i ? 1 + j : 0]], ...n, typeof grey === 'function' ? grey(pts[f[i ? 1 + j : 0]]) : grey]);
  }

  /**
   * A block with every edge rounded by r. x, y and c are [from, to]. grey is a number, or a function of a point and
   * its normal. skip leaves out faces that are never seen: a string of '-x', '+c' and so on.
   */
  function block(name, x, y, c, r, { grey = 1, skip = '', n = 3 } = {}) {
    const lo = [x[0], y[0], c[0]], hi = [x[1], y[1], c[1]], h = lo.map((v, q) => (hi[q] - v) / 2), m = lo.map((v, q) => (hi[q] + v) / 2);
    const ticks = h.map((v, q) => {
      const e = Array.from({ length: n + 1 }, (_, i) => r * Math.tan(Math.PI / 4 * i / n)), core = v - r, mid = range(-core, core, q === 1 ? 1 : 50);
      return [...e.slice(1).reverse().map(t => -core - t), ...mid, ...e.slice(1).map(t => core + t)];
    });
    for (let q = 0; q < 3; q++) for (const s of [-1, 1]) {
      if (skip.includes((s < 0 ? '-' : '+') + 'xyc'[q])) continue;
      const a = (q + 1) % 3, b = (q + 2) % 3;
      grid(name, ticks[a].length, ticks[b].length, (i, j) => {
        const p = [0, 0, 0]; p[q] = s * h[q]; p[a] = ticks[a][i]; p[b] = ticks[b][j];
        const k = p.map((v, w) => Math.min(h[w] - r, Math.max(r - h[w], v))), d = p.map((v, w) => v - k[w]), l = Math.hypot(...d), u = d.map(v => v / l);
        const w = k.map((v, e) => m[e] + v + r * u[e]);
        return [...w, ...u, typeof grey === 'function' ? grey(w, u) : grey];
      });
    }
  }

  /** A pin across the clasp about (y, c), from x0 to x1, its ends chamfered. */
  function pin(name, x0, x1, y, c, r, { grey = 1, segs = 28, bevel = 0.1 } = {}) {
    const p = path([[x0, 0], [x0, r, bevel], [x1, r, bevel], [x1, 0]], 3);
    grid(name, p.length, segs + 1, (i, j) => { const a = 2 * Math.PI * j / segs, q = p[i], cs = Math.cos(a), sn = Math.sin(a); return [q.x, y + q.c * cs, c + q.c * sn, -q.tc, q.tx * cs, q.tx * sn, grey]; });
  }
  return { bins, put, grid, plate, block, pin, lowest: () => low };
}

function buffer(pos, nor, uv, col, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

// ---- the cover ----

/** The two parts: where each ends, on the steel and on the gold, and how its top edge is broken there. */
function coverParts() {
  const lean = (c, by) => by * clamp01((UNDER - c) / (UNDER - LIP));
  const notch = (c) => NOTCH * clamp01((-0.35 - c) / 0.12);
  return [
    { name: 'short', corner: [0.45, 0.12],
      a: { steel: () => Y_IN, gold: (x) => Y_IN - 0.05 - arcY(x), steelEdge: bevelEnd(0.3, 0.22), goldEdge: bevelEnd(0.5, 0.42) },
      b: { steel: () => SEAM - SEAM_GAP, gold: (x) => SEAM - SEAM_GAP - arcY(x), steelEdge: bevelEnd(0.12, 0.1, 0.03, 0.03), goldEdge: bevelEnd(0.12, 0.1, 0.03, 0.03) } },
    { name: 'long', corner: [0.12, 0.45],
      a: { steel: (x, c) => SEAM + notch(c), gold: (x) => SEAM - arcY(x), steelEdge: rollEnd(0.7, 0.45), goldEdge: bevelEnd(0.85, 0.5) },
      b: { steel: (x, c) => Y_OUT - lean(c, CUT), gold: () => Y_OUT + 0.25, steelEdge: bevelEnd(0.3, 0.22), goldEdge: bevelEnd(0.35, 0.3) } },
  ];
}

/** Rows of a part along y, in three runs (its two broken edges and the length between), sharing their end rows. */
function runsOf(part, metal, step, fine) {
  const A = part.a[metal + 'Edge'], B = part.b[metal + 'Edge'], ta = A[A.length - 1].t, tb = B[B.length - 1].t;
  const inset = (r, t) => (t < r ? r - Math.sqrt(r * r - (r - t) ** 2) : 0);
  const dInset = (r, t) => (t < r ? -Math.min(40, (r - t) / Math.sqrt(Math.max(1e-9, r * r - (r - t) ** 2))) : 0);
  const [ra, rb] = metal === 'steel' ? part.corner : [0, 0];
  const at = (end, x, c) => part[end][metal](x, c);
  const rowA = (t, d, s) => ({ y: (x, c) => at('a', x, c) + t, d, s, i: inset(ra, t), di: dInset(ra, t), end: t });
  const rowB = (t, d, s) => ({ y: (x, c) => at('b', x, c) - t, d, s: -s, i: inset(rb, t), di: -dInset(rb, t), end: t });
  const len = at('b', 0, TOP) - at('a', 0, TOP) - ta - tb;
  const along = fine ? [...range(0, fine[0], step), ...range(fine[0], fine[1], fine[2]).slice(1), ...range(fine[1], len, step).slice(1)] : range(0, len, step);
  const mid = along.map((l) => {
    const f = l / len, da = ta + f * len, db = tb + (1 - f) * len;
    return { y: (x, c) => lerp(at('a', x, c) + ta, at('b', x, c) - tb, f), d: 0, s: 0, i: inset(ra, da) + inset(rb, db), di: dInset(ra, da) - dInset(rb, db), end: Math.min(da, db) };
  });
  // the corner's round is longer than the bevel: give it rows of its own
  const more = (r, t0, row) => (r > t0 ? [0.3, 0.6].map(f => row(lerp(t0, r, f), 0, 0)) : []);
  mid.splice(1, 0, ...more(ra, ta, rowA));
  mid.splice(mid.length - 1, 0, ...more(rb, tb, rowB).reverse());
  return [A.map(e => rowA(e.t, e.d, e.s)), mid, B.map(e => rowB(e.t, e.d, e.s)).reverse()];
}

/**
 * A section pushed along a run of rows. Each section point is { x, c, tx, tc, nx, nc, wd, wi }: its place, tangent,
 * outward normal, and how much of the end's fall (wd) and of the corner's round (wi, signed) it takes.
 */
function skin(B, name, sec, rows, grey) {
  B.grid(name, sec.length, rows.length, (i, j) => {
    const q = sec[i], r = rows[j], e = 1e-3;
    const yx = (r.y(q.x + e, q.c) - r.y(q.x - e, q.c)) / (2 * e);
    const u = [q.tx, yx * q.tx, q.tc], v = [-q.wi * r.di, 1, -q.wd * r.s];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (n[0] * q.nx + n[2] * q.nc < 0) n = n.map(t => -t);
    const y = r.y(q.x, q.c);
    return [q.x - q.wi * r.i, y, q.c - q.wd * r.d, ...n, grey ? grey(q, r, y) : 1];
  });
}

function buildCover(B, shadeAt) {
  const wallTop = TOP - 0.2, fall = (c) => clamp01((c - 0.9) / (wallTop - 0.9));
  // One steel side, from the gold line out over the edge, down the wall, round its rim and up to the floor.
  const raw = fill(path([[G + LINE, TOP], [W, TOP, 0.2], [W, LIP, 0.31], [W - WALL, LIP, 0.31], [W - WALL, UNDER, 0.4], [G - 0.1, UNDER]], 6), 0.7);
  const firstArc = raw.findIndex(p => p.tc < -1e-6) - 1, innerAt = raw.findIndex(p => p.tc > 0.999);
  const half = raw.map((p, i) => {
    const outer = i > firstArc && i < innerAt && p.x > W - WALL / 2, k = (p.c - 0.7) / 1.7;
    const bow = outer ? BOW * k * k : 0;
    return { x: p.x - bow, c: p.c, tx: p.tx - (outer ? BOW * 2 * k / 1.7 * p.tc : 0), tc: p.tc, nx: -p.tc, nc: p.tx,
      wd: i <= firstArc ? 1 : i < innerAt ? (p.c > wallTop ? 1 : fall(p.c)) : 0, wi: i <= firstArc ? (p.x - G) / (W - G) : i < innerAt ? clamp01((p.x - W + WALL) / WALL) : 0 };
  });
  const flip = (l) => l.map(q => ({ ...q, x: -q.x, tx: -q.tx, nx: -q.nx, wi: -q.wi }));
  const steelTop = half.slice(0, firstArc + 1), steelEdge = half.slice(firstArc, innerAt + 1), inner = half.slice(innerAt);

  // The gold: its sides go right down to the floor, so the end faces close.
  const goldTop = TOP + PROUD;
  const goldRaw = path([[-G, UNDER - 0.02], [-G, goldTop, 0.05], [G, goldTop, 0.05], [G, UNDER - 0.02]], 4), k0 = 6, k1 = goldRaw.length - 6;
  const crown = (x) => CROWN * (1 - (x / G) ** 2), dCrown = (x) => -2 * CROWN * x / (G * G);
  const spread = [...range(goldRaw[k0 - 1].x, -3, 0.5), ...range(-3, 3, 0.11).slice(1), ...range(3, goldRaw[k1].x, 0.5).slice(1)];
  const gold = [...goldRaw.slice(0, k0 - 1), ...spread.map(x => ({ x, c: goldTop, tx: 1, tc: 0 })), ...goldRaw.slice(k1 + 1)].map(p => {
    const top = p.c > goldTop - 0.06;
    return { ...p, c: p.c + (top ? crown(p.x) : 0), tc: p.tc + (top ? dCrown(p.x) * p.tx : 0), nx: -p.tc, nc: p.tx, wd: top ? 1 : 0, wi: 0, top };
  });

  for (const part of coverParts()) {
    const steelRuns = runsOf(part, 'steel', 1), goldRuns = runsOf(part, 'gold', 0.6, part.name === 'long' && [CORONET_AT - 2.2, CORONET_AT + CORONET_H + 0.6, 0.11]);
    for (const mir of [(l) => l, flip]) {
      steelRuns.forEach((rows, r) => {
        const rolled = part.name === 'long' && r === 0;           // the grain runs on over the long part's rolled edge
        skin(B, r === 1 || rolled ? 'brushed' : 'polished', mir(steelTop), rows);
        skin(B, 'polished', mir(steelEdge), rows, (q) => 1 - 0.35 * clamp01((-0.4 - q.c) / 0.6));
      });
      const rows = [steelRuns[0][0], ...steelRuns[1], steelRuns[2][steelRuns[2].length - 1]];
      skin(B, 'satin', mir(inner).map(q => ({ ...q, wi: 0 })), rows, (q, r, y) => shadeAt(Math.abs(q.x), y, q.c));
      // End faces, and the floor of the fine line between the metals.
      const s = mir(half)[0].x > 0 ? 1 : -1;
      for (const [row, n] of [[steelRuns[0][0], -1], [steelRuns[2][steelRuns[2].length - 1], 1]]) {
        const ring = mir(half).map(q => [q.x - q.wi * row.i, row.y(q.x, q.c), q.c - q.wd * row.d]);
        ring.push([s * (G - 0.1), row.y(s * G, TOP), TOP - row.d - 0.05]);
        const seam = (part.name === 'long') === (n < 0);
        B.plate('polished', ring, 0, 2, [0, n, 0], (p) => (seam ? lerp(0.35, 1, clamp01((p[2] - 1.2) / 1.0)) : 0.85));
      }
      B.grid('gold', 2, rows.length, (i, j) => { const x = s * (G - 0.05 + i * 0.15); return [x, rows[j].y(s * (G + 0.1), TOP), TOP - 0.14 - rows[j].d, 0, 0, 1, 0.05]; });
    }
    const foot = coronetShade();
    goldRuns.forEach((rows) => skin(B, 'gold', gold, rows, (q, r, y) => (q.top ? foot(q.x, y) : r.end < 0.27 ? 0.8 : 0.08)));
    for (const [run, e, n] of [[goldRuns[0][0], 'a', -1], [goldRuns[2][goldRuns[2].length - 1], 'b', 1]]) {
      const xs = range(-G, G, 0.3), d = run.d, y = part[e].gold, seam = (part.name === 'long') === (n < 0);
      B.grid('gold', xs.length, 3, (i, j) => {
        const x = xs[i], dy = (y(x + 1e-3) - y(x - 1e-3)) / 2e-3, c = lerp(goldTop + crown(x) - d, UNDER - 0.02, j / 2);
        return [x, y(x), c, -n * dy, n, 0, seam ? [1, 0.5, 0.2][j] : [1, 0.85, 0.7][j]];
      });
      B.grid('gold', xs.length, 2, (i, j) => [xs[i], y(xs[i]) - n * 0.8 * j, UNDER - 0.02, 0, 0, -1, seam ? 0.3 : 0.75 - 0.25 * j]);
    }
    const cx = range(-G, G, 0.6), cr = [goldRuns[0][0], ...goldRuns[1].filter((_, i) => i % 4 === 0 || i === goldRuns[1].length - 1), goldRuns[2][goldRuns[2].length - 1]];
    B.grid('satin', cx.length, cr.length, (i, j) => { const y = cr[j].y(cx[i], UNDER); return [cx[i], y, UNDER, 0, 0, -1, shadeAt(Math.abs(cx[i]), y, UNDER)]; });
  }
  return { surface: (x) => goldTop + crown(x), slope: dCrown };
}

/**
 * The clasp's coronet is bolder than the dial's [R] closed-4: bigger balls, and prongs 0.2 wide at the ball and 0.36 at
 * the root (in the dial's mm), so the slits are narrow Vs. Moves a point of coronet.js's shape, h tall and centred; the
 * bolder one is again h tall and centred.
 */
function bolder(h) {
  const k = h / CORONET.h, mid = (CORONET.y0 + CORONET.y1) / 2, balls = coronet(CORONET.h, 0, mid, 4).balls;
  const grow = (BALL - 1) * balls[0][2], out = h / (CORONET.h + grow);
  const on = (y, [ya, xa, yb, xb]) => lerp(xa, xb, (y - ya) / (yb - ya));
  // The prongs' edges in coronet.js as straight lines: [y, x, y, x].
  const E1 = [10.38, 0.15, 12.18, 0.05], E2 = [[10.38, 0.33, 11.93, 0.68], [10.15, 0.56, 11.93, 0.785]], E3 = [[10.14, 0.73, 11.38, 1.23], [9.78, 0.8, 11.39, 1.32]];
  return (px, py) => {
    const sg = Math.sign(px) || 1, x = Math.abs(px) / k, y = py / k + mid;
    const f = clamp01((y - 9.85) / 0.35), fade = (end) => f * lerp(0.5, 1, clamp01((end - y) / 0.4)) * clamp01((end + 0.25 - y) / 0.25), t = clamp01((y - 10.35) / 1.6);
    const e1 = on(y, E1), a2 = on(y, E2[0]), b2 = on(y, E2[1]), a3 = on(y, E3[0]), b3 = on(y, E3[1]), w2 = Math.max(0, lerp(0.18, 0.115, t) - (b2 - a2) / 2);
    const knots = [[0, 0], [e1, (lerp(0.19, 0.115, t) - e1) * fade(12.18)], [a2, -w2 * fade(11.93)], [b2, w2 * fade(11.93)], [a3, lerp(-0.11, -0.08, t) * fade(11.38)], [b3, 0.05 * fade(11.38)], [9, 0]];
    let dx = 0, dy = 0;
    if (y > 9.85) for (let i = 1; i < knots.length; i++) {
      const [xa, da] = knots[i - 1], [xb, db] = knots[i];
      if (x <= xb && xb > xa) { dx = lerp(da, db, clamp01((x - xa) / (xb - xa))); break; }
    }
    for (const [bx, by, br] of balls) {
      const u = sg * x - bx, v = y - by, d = Math.hypot(u, v), far = clamp01((3 * br - d) / (2 * br));
      const m = d < br ? BALL - 1 : (BALL - 1) * br * far / d;
      dx += sg * u * m; dy += v * m;
    }
    return [sg * (x + dx) * out, (y + dy - mid - grow / 2) * out];
  };
}

/** The soft shade on the gold round the coronet's foot: a grey for each point of the strip. */
function coronetShade() {
  const bold = bolder(CORONET_H), outline = coronet(CORONET_H, 0, 0, 10).outline.map(q => bold(...q)), y0 = SEAM + CORONET_AT + CORONET_H / 2;
  return (x, y) => {
    const p = [x, y0 - y];
    if (Math.abs(p[0]) > 4 || Math.abs(p[1]) > 4) return 1;
    let d = Infinity, inside = false;
    for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
      const a = outline[j], b = outline[i], u = [b[0] - a[0], b[1] - a[1]], w = [p[0] - a[0], p[1] - a[1]];
      const t = clamp01((u[0] * w[0] + u[1] * w[1]) / (u[0] * u[0] + u[1] * u[1] || 1));
      d = Math.min(d, Math.hypot(w[0] - u[0] * t, w[1] - u[1] * t));
      if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < a[0] + (p[1] - a[1]) / (b[1] - a[1]) * (b[0] - a[0])) inside = !inside;
    }
    return inside ? 0.45 : 1 - 0.5 * Math.exp(-d / 0.22);
  };
}

/** The raised coronet, laid on the strip's own curve, its balls toward the seam. */
function coronetOn(face, zPin) {
  const flat = coronetSolid({ h: CORONET_H, z0: -0.06, z1: CORONET_UP, shoulder: 0.036, n: 18 }), q = flat.attributes.position, bold = bolder(CORONET_H);
  const g = smoothed(Array.from({ length: q.count }, (_, i) => [...bold(q.getX(i), q.getY(i)), q.getZ(i)]), 48), p = g.attributes.position, n = g.attributes.normal;
  flat.dispose();
  const y0 = SEAM + CORONET_AT + CORONET_H / 2;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = y0 - p.getY(i), nz = n.getZ(i);
    const nx = n.getX(i) - face.slope(x) * nz, ny = -n.getY(i) - dBend(y) * nz, l = Math.hypot(nx, ny, nz);
    p.setXYZ(i, x, y, zPin - (face.surface(x) + bend(y) + p.getZ(i)));
    n.setXYZ(i, nx / l, ny / l, -nz / l);
  }
  g.computeBoundingSphere();
  return g;
}

// ---- inside ----

// The rails stand 0.58 above the marked face, so from the side they hide the marks, which would break up into specks there.
const BLADE = { half: 4.6, c0: -0.4, c1: -0.1,  y0: -14.5, y1: 7.2 };        // the inner blade, which carries the marks
const TRAY = { half: 5.45, rail: 0.6, c0: -0.98, c1: 0.35, floor: -0.15, y0: -11, y1: 7.2 };   // the blade it lies in
const HINGE = { y0: -11.9, y1: SEAM + 1.6, half: 7.75, cheek: 5.6, c0: -0.78, c1: 1.48 };     // the block behind the seam
const EASY = { y0: 8.3, y1: 11.9, prong: 14.65, c0: -0.95, c1: 0.95 };       // the Easylink's folded link

function buildInside(B) {
  const deep = (w, u) => (u[2] < -0.5 ? 0.95 : u[2] > 0.5 ? 0.3 : 0.6);
  // The blades: a channel, and the second blade lying in it.
  B.block('satin', [-TRAY.half, TRAY.half], [TRAY.y0, TRAY.y1], [TRAY.floor, TRAY.c1], 0.1, { grey: 0.5 });
  for (const s of [-1, 1]) {
    const x = [s * TRAY.half, s * (TRAY.half - TRAY.rail)].sort((a, b) => a - b);
    B.block('satin', x, [TRAY.y0, TRAY.y1], [TRAY.c0, TRAY.c1 - 0.02], 0.12, { grey: deep });
  }
  B.block('satin', [-BLADE.half, BLADE.half], [BLADE.y0, BLADE.y1], [BLADE.c0, BLADE.c1], 0.14, { grey: deep });
  // The fold's hinge at the 12 o'clock end: three barrels on one pin.
  const fy = 7.35, fc = -0.4;
  for (const [a, b] of [[-5.45, -2.75], [-2.65, 2.65], [2.75, 5.45]]) B.pin('satin', a, b, fy, fc, 0.56, { grey: 0.85 });
  B.pin('polished', -5.6, 5.6, fy, fc, 0.24);
  // The block the short part hangs on, behind the seam, with two countersunk pins in each cheek.
  const H = HINGE;
  B.block('satin', [-H.half, H.half], [H.y0, H.y1], [0.55, H.c1], 0.1, { grey: (w, u) => (u[2] > 0.5 ? 0.16 : 0.45) });
  for (const s of [-1, 1]) {
    B.block('satin', [s * H.half, s * H.cheek].sort((a, b) => a - b), [H.y0, H.y1], [H.c0, H.c1 - 0.02], 0.14, { grey: (w, u) => (u[2] < -0.5 ? 0.95 : 0.4) });
    for (const y of [H.y0 + 1.35, H.y1 - 1.35]) {
      const x = s * (H.half + H.cheek) / 2, seg = 28;
      const ring = [[0.72, 0.012, 0.75, 1], [0.66, 0.03, 0.75, 1], [0.5, 0.012, -0.6, 0.16], [0.42, 0.012, 0, 0.16]], head = [[0.42, 0.012, 0.9], [0.38, 0.06, 0.6], [0.26, 0.09, 0.3], [0, 0.1, 0]];
      B.grid('polished', ring.length, seg + 1, (i, j) => { const a = 2 * Math.PI * j / seg, [r, up, t, g] = ring[i]; return [x + r * Math.cos(a), y + r * Math.sin(a), H.c0 - up, t * Math.cos(a), t * Math.sin(a), -0.7, g]; });
      B.grid('polished', head.length, seg + 1, (i, j) => { const a = 2 * Math.PI * j / seg, [r, up, t] = head[i]; return [x + r * Math.cos(a), y + r * Math.sin(a), H.c0 - up, t * Math.cos(a), t * Math.sin(a), -1]; });
    }
  }
  // A dark tongue in the seam, level with the foot of the edges' bevels and down both walls, so no light comes through it.
  const tongue = path([[G - 0.3, 1.85], [8.27, 1.85, 0.2], [8.41, 0.75, 0.5], [8.36, -0.36, 0.05], [7.6, -0.36]], 4);
  for (const s of [-1, 1]) B.grid('dark', tongue.length, 2, (i, j) => { const q = tongue[i]; return [s * q.x, j ? SEAM + 0.1 : SEAM - SEAM_GAP - 0.1, q.c, -s * q.tc, 0, q.tx]; });
  // The Easylink [R] open-1: one bar across, gold between steel ends, its edge toward the seam round and polished, its
  // flat brushed along the length; two gold prongs run on between the last links.
  const rows = rowsAt(BAND.widthClasp), E = EASY, soft = (w, u) => (u[2] < -0.3 ? 1 : 0.5), R = E.c1;
  const bar = [[rows[1].x0, rows[3].x1, 'goldSatin', 'gold'], [rows[0].x0 + 0.05, rows[1].x0 - 0.02, 'brushed', 'polished'], [rows[3].x1 + 0.02, rows[4].x1 - 0.05, 'brushed', 'polished']];
  for (const [x0, x1, flat, round] of bar) {
    B.pin(round, x0, x1, E.y0 + R, 0, R, { segs: 40, bevel: 0.05 });
    B.block(flat, [x0, x1], [E.y0 + R, E.y1], [E.c0 - 0.01, E.c1], 0.06, { grey: soft });
  }
  for (const i of [1, 3]) B.block('goldSatin', [rows[i].x0, rows[i].x1], [E.y1 - 1, E.prong], [E.c0 - 0.01, E.c1 - 0.1], 0.1, { grey: soft });
}

/** Rows 1, 3 and 5 at both last pins: the bracelet's own link, held by the clasp. */
function buildKnuckles(B, zPin) {
  const P = BAND.pitch, HALF = P - BAND.endGap / 2, UP = BAND.thicknessUp, DOWN = BAND.thicknessDown;
  const sizes = (width) => linkSizes(JUBILEE, { length: 2 * HALF, thickness: UP + DOWN, width });
  const S = sizes(BAND.rowOuter), C = sizes(BAND.rowCentre);
  const prof = linkProfile({ y0: -RHO, y1: P + RHO, up: UP, down: DOWN, endAlong: HALF, endDown: S.endDown, sq: S.sq, underR: S.underR, nEnd: 14, nUnder: 4, step: 0.5 });
  const rows = rowsAt(BAND.widthClasp), hair = sideHair(S.hair), bright = sideBright(S.edge, S.dome, { n: 4, rings: 2 });
  for (const end of [-1, 1]) {
    const cover = PIN - (end < 0 ? -Y_IN : Y_OUT);                   // from the pin to the cover's end
    const shade = prof.map(([y, z]) => occl(2 * Math.min(y + RHO, P + RHO - y) + BAND.endGap) * (z > -0.6 ? lerp(1, 0.3, clamp01((y - cover + 0.3) / 0.9)) : 1));
    const m = end < 0 ? new THREE.Matrix4().makeRotationY(Math.PI) : new THREE.Matrix4().makeRotationX(Math.PI);
    m.premultiply(new THREE.Matrix4().makeTranslation(0, end * PIN, zPin));
    for (const i of [0, 2, 4]) {
      const outer = i !== 2;
      const g = piece(prof, shade, () => rows[i].x0, () => rows[i].x1, {
        a: i === 0 ? bright : hair, b: i === 4 ? bright : hair,
        crown: i === 0 ? [S.crownAcross, 0.04] : i === 4 ? [0.04, S.crownAcross] : C.crownAcrossCentre,
        nTop: outer ? 3 : 4, uOff: 0, satinUnder: outer ? null : [0, -1],
      });
      for (const [name, list] of [[outer ? 'brushed' : 'gold', g.skin], ['goldSatin', g.under], [outer ? 'polished' : 'gold', g.polished]]) for (const q of list) B.put(name, q.applyMatrix4(m));
    }
    // Dark behind the slits between the rows.
    const y = [end * (PIN + 0.3), end * 11.6].sort((a, b) => a - b);
    B.block('dark', [-BAND.widthClasp / 2 + 0.2, BAND.widthClasp / 2 - 0.2], y, [0.05, 0.3], 0.05, { n: 1 });
  }
  return prof;
}

// ---- the marks on the blade ----
// No reference picture shows this blade's marks, so the words, their shapes and their places are all estimates [E]: a
// coronet over ROLEX, STEELINOX under it, 750 for the gold. Strokes on a cap height of 1: [thickness, x, y, x, y, ...].

const loopOf = (cx, cy, rx, ry, a0 = 0, a1 = 360, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n) * Math.PI / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; }).flat();
const THIN = 0.07, FAT = 0.17;
const SERIF = {
  R: [0.86, [FAT, 0.2, 0, 0.2, 1], [THIN, 0.02, 0.035, 0.38, 0.035], [THIN, 0.02, 0.965, 0.5, 0.965], [THIN, 0.2, 0.5, 0.5, 0.5], [0.14, ...loopOf(0.48, 0.733, 0.2, 0.232, -90, 90, 12)], [FAT, 0.42, 0.5, 0.74, 0.02], [THIN, 0.6, 0.035, 0.88, 0.035]],
  O: [0.94, [0.13, ...loopOf(0.47, 0.5, 0.39, 0.45, 0, 360, 32)]],
  L: [0.72, [FAT, 0.2, 0, 0.2, 1], [THIN, 0.02, 0.965, 0.38, 0.965], [THIN, 0.02, 0.035, 0.68, 0.035], [THIN, 0.66, 0, 0.66, 0.26]],
  E: [0.76, [FAT, 0.2, 0, 0.2, 1], [THIN, 0.02, 0.965, 0.66, 0.965], [THIN, 0.02, 0.035, 0.7, 0.035], [THIN, 0.2, 0.51, 0.52, 0.51], [THIN, 0.64, 1, 0.64, 0.76], [THIN, 0.68, 0, 0.68, 0.26], [THIN, 0.52, 0.38, 0.52, 0.64]],
  X: [0.92, [FAT, 0.17, 0.98, 0.73, 0.02], [THIN, 0.74, 0.98, 0.16, 0.02], [THIN, 0.02, 0.965, 0.38, 0.965], [THIN, 0.58, 0.965, 0.9, 0.965], [THIN, 0.02, 0.035, 0.34, 0.035], [THIN, 0.54, 0.035, 0.9, 0.035]],
};
const T = 0.13;
const PLAIN = {
  S: [0.62, [T, ...loopOf(0.3, 0.725, 0.215, 0.21, 25, 270, 14), ...loopOf(0.3, 0.28, 0.23, 0.215, 90, -155, 14)]],
  T: [0.62, [T, 0.3, 0, 0.3, 1], [T, 0.02, 0.935, 0.58, 0.935]],
  E: [0.6, [T, 0.12, 0, 0.12, 1], [T, 0.12, 0.935, 0.54, 0.935], [T, 0.12, 0.51, 0.48, 0.51], [T, 0.12, 0.065, 0.54, 0.065]],
  L: [0.56, [T, 0.12, 0, 0.12, 1], [T, 0.12, 0.065, 0.52, 0.065]],
  I: [0.26, [T, 0.12, 0, 0.12, 1]],
  N: [0.74, [T, 0.12, 0, 0.12, 1], [T, 0.6, 0, 0.6, 1], [T, 0.13, 0.96, 0.59, 0.04]],
  O: [0.8, [T, ...loopOf(0.39, 0.5, 0.31, 0.435, 0, 360, 24)]],
  X: [0.68, [T, 0.08, 0.98, 0.58, 0.02], [T, 0.58, 0.98, 0.08, 0.02]],
  7: [0.6, [T, 0.04, 0.935, 0.54, 0.935], [T, 0.5, 0.93, 0.2, 0]],
  5: [0.62, [T, 0.52, 0.935, 0.14, 0.935], [T, 0.14, 0.97, 0.1, 0.52], [T, ...loopOf(0.28, 0.33, 0.24, 0.265, 125, -140, 16)]],
  0: [0.64, [T, ...loopOf(0.31, 0.5, 0.24, 0.435, 0, 360, 24)]],
};

function buildMarks(B) {
  const c = BLADE.c0 - 0.025;
  // The marks are read from the wrist's side, where the watch's +Z faces the eye: they run toward 6 o'clock (-y) with
  // their tops toward 3 o'clock (+x), which reads the right way round there. (u, v) = (along the text, up).
  const lay = (yc) => (u, v) => [v, yc - u];
  const text = (str, font, cap, gap, uv, at) => {
    const w = [...str].reduce((s, ch) => s + font[ch][0] * cap + gap, -gap);
    let u0 = uv[0] - w / 2;
    for (const ch of str) {
      for (const [thick, ...p] of font[ch].slice(1)) {
        const n = p.length / 2, pt = (i) => [p[2 * i], p[2 * i + 1]], closed = Math.hypot(p[0] - p[2 * n - 2], p[1] - p[2 * n - 1]) < 1e-6;
        const side = (i) => {      // half the thickness square to the stroke, mitred at a bend
          const a = i > 0 ? pt(i - 1) : closed ? pt(n - 2) : pt(0), b = i < n - 1 ? pt(i + 1) : closed ? pt(1) : pt(n - 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
          return [-(b[1] - a[1]) / l * thick / 2, (b[0] - a[0]) / l * thick / 2];
        };
        B.grid('dark', n, 2, (i, j) => { const q = pt(i), s = side(i), k = j ? 1 : -1; return [...at(u0 + (q[0] + k * s[0]) * cap, uv[1] + (q[1] + k * s[1]) * cap), c, 0, 0, -1]; });
      }
      u0 += font[ch][0] * cap + gap;
    }
  };
  const at = lay(-2.6), K = coronet(2.5, 0, 1.75, 8);
  const tris = THREE.ShapeUtils.triangulateShape(K.outline.map(p => new THREE.Vector2(...p)), [K.hole.slice().reverse().map(p => new THREE.Vector2(...p))]);
  const pts = [...K.outline, ...K.hole.slice().reverse()];
  for (const f of tris) B.grid('dark', 2, 2, (i, j) => [...at(...pts[f[i ? 1 + j : 0]]), c, 0, 0, -1]);
  text('ROLEX', SERIF, 1.6, 0.2, [0, -1.55], at);
  text('STEELINOX', PLAIN, 0.8, 0.16, [0, -3.1], at);
  text('750', PLAIN, 0.8, 0.14, [0, 0], lay(4.6));
}

// ---- the part ----

export function buildClasp({ M, F, report }) {
  const group = new THREE.Group(), warn = (t) => (report.warnings ||= []).push(`clasp: ${t}`);
  const { L } = solveBand(), last = L.pins[BAND.segments], zPin = last[1], B = makeBins(zPin);
  if (Math.abs(last[0] - PIN) > 0.001) warn(`the last pin is at y ${last[0].toFixed(3)}, not ${PIN}`);

  // Daylight inside the cover: least along the floor and behind the block, most at the walls' rims and the open ends.
  const shadeAt = (x, y, c) => lerp(0.95, 0.42, clamp01((c - LIP) / 1.6)) * lerp(1, 1.35, clamp01((Math.abs(y) - 13.5) / 2.5));
  const face = buildCover(B, (x, y, c) => Math.min(1, shadeAt(x, y, c)));
  buildInside(B);
  const prof = buildKnuckles(B, zPin);
  buildMarks(B);

  // The clasp's inside keeps to the band's, and the last links (rows 2 and 4, which arrive tilted) clear what they meet.
  if (B.lowest() < -BAND.thicknessDown - 0.001) warn(`it reaches ${(-B.lowest()).toFixed(2)} into the wrist's room, the band ${BAND.thicknessDown}`);
  const p16 = L.pins[BAND.segments - 1], tilt = Math.atan2(zPin - p16[1], p16[0] - PIN);
  const link = placed(prof, [PIN, 0], tilt);
  const box = (y0, y1, c0, c1) => [[y0, c0 + bend(y0)], [y1, c0 + bend(y1)], [y1, c1 + bend(y1)], [y0, c1 + bend(y0)]];
  const near = { 'the Easylink': box(EASY.y1, EASY.prong, EASY.c0, EASY.c1), 'the inner blade': box(-BLADE.y0 - 3, -BLADE.y0, BLADE.c0, BLADE.c1), 'the cover': box(12, Y_OUT + 0.25, UNDER, TOP) };
  for (const [what, poly] of Object.entries(near)) { const g = polyGap(link, poly); if (g < 0.02) warn(`the last link comes within ${g.toFixed(2)} of ${what}`); }

  const satin = M.satin.clone(); satin.vertexColors = true;      // the kit has no satin that takes a shade
  const mats = { brushed: M.brushedAO, polished: M.polishedAO, gold: F.goldCover, goldSatin: F.goldSatin, satin, dark: M.dark };
  const add = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = `clasp ${name}`; m.castShadow = m.receiveShadow = true; group.add(m); };
  for (const [name, list] of Object.entries(B.bins)) add(merge(list), mats[name], name);
  add(coronetOn(face, zPin), F.gold, 'coronet');
  return { group };
}
