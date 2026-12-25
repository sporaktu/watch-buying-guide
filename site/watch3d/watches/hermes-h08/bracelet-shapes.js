// Shapes of the H08's titanium bracelet, used by bracelet.js and clasp.js. No canvas and no materials: all of it runs in node.
// A piece lives in its link's own frame: x across the band, t along it from its middle (towards the clasp), h out from the wrist.
// It is a plate cut to an outline in (x, t) between a top and an under curve; a curve gives [y, z, ny, nz] at t.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, lathe, merge, rng } from '../../kit/geo.js';
import { BAND } from './band.js';

export const HALF = BAND.width / 2, PILLOW = BAND.pieceW / 2, NOTCH = PILLOW + BAND.notchAir;
export const R_NOTCH = 2.1;          // [R] a notch's corners (049427WW00_front_104, 408200WW00_back_wm_106: 2.0 to 2.1)
const EDGE = 0.12;                   // [R] a link's edges are barely broken
const rand = rng(808);
const T = Math.PI / 2;
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); };

/** Collects geometries by finish, placed by the matrix set last, one mesh a finish. What is added between two set() calls is held together
 *  by empty triangles, so that the wrist view, which moves whatever hangs together, moves a link as a whole. */
export function mesher() {
  const bins = {};
  let at = new THREE.Matrix4(), one = 0;
  return {
    set(m) { at = m; one++; },
    add(name, g, grey = 1) {
      const n = g.attributes.position.count;
      if (!g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(grey), 3));
      if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i));
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
      (bins[name] = bins[name] || []).push({ g: g.applyMatrix4(at), one });
    },
    meshes(F, label) {
      const M = F ? { satin: F.metals.titanium.satinAO, polished: F.metals.titanium.polishedAO, shadow: F.shadow } : {};
      return Object.entries(bins).map(([name, list]) => {
        const g = merge(list.map((q) => q.g)), ix = Array.from(g.index.array);
        let from = 0;
        list.forEach((q, i) => {
          if (i && list[i - 1].one === q.one) ix.push(from - 1, from, from);
          // every loose corner of this geometry to its first
          const own = q.g.index.array, root = Array.from({ length: q.g.attributes.position.count }, (_, k) => k), find = (k) => { while (root[k] !== k) k = root[k] = root[root[k]]; return k; };
          for (let k = 0; k < own.length; k += 3) { root[find(own[k + 1])] = find(own[k]); root[find(own[k + 2])] = find(own[k]); }
          for (let k = 1; k < root.length; k++) if (find(k) !== find(0)) { root[find(k)] = find(0); ix.push(from, from + k, from + k); }
          from += root.length;
        });
        g.setIndex(ix);
        const m = new THREE.Mesh(g, M[name]); m.name = `${label} ${name}`; return m;
      });
    },
  };
}

/** A grid of points with the normals given: at(i, j) returns [x, y, z, nx, ny, nz, u mm, v mm, grey]. Triangles are wound to face their normals. */
export function surf(ni, nj, at) {
  const P = [], N = [], U = [], C = [], idx = [];
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) {
    const q = at(i, j), c = q[8] ?? 1;
    P.push(q[0], q[1], q[2]); N.push(...unit([q[3], q[4], q[5]])); U.push((q[6] ?? 0) / BRUSH_TILE, (q[7] ?? 0) / BRUSH_TILE); C.push(c, c, c);
  }
  const tri = (a, b, c) => {
    const v = (k, o) => P[k * 3 + o], e = [0, 1, 2].map((o) => v(b, o) - v(a, o)), f = [0, 1, 2].map((o) => v(c, o) - v(a, o));
    const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    if (Math.hypot(...n) < 1e-9) return;
    const s = [0, 1, 2].reduce((t, o) => t + n[o] * (N[a * 3 + o] + N[b * 3 + o] + N[c * 3 + o]), 0);
    if (s < 0) idx.push(a, c, b); else idx.push(a, b, c);
  };
  for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) { const a = i * nj + j, b = a + nj; tri(a, b, b + 1); tri(a, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  for (const [k, v, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n));
  g.setIndex(idx);
  return g;
}

// ---- side curves
/** A gentle bow: `crest` high at t = c, falling to e0 at t0 and e1 at t1. */
export const bow = (crest, c, t0, e0, t1, e1) => (t) => {
  const end = t < c ? t0 : t1, k = (crest - (t < c ? e0 : e1)) / (end - c) ** 2, s = -2 * k * (t - c);
  return [t, crest - k * (t - c) ** 2, -s, 1];
};
/** The wrist side: flat at -deep, turning up in a quarter ellipse r long to h = 0 at an end (r0 or r1 0: square there). */
export const under = (deep, t0, r0, t1, r1) => (t) => {
  const e = t < t0 + r0 ? (t - t0 - r0) / r0 : t > t1 - r1 ? (t - t1 + r1) / r1 : 0;
  if (!e) return [t, -deep, 0, -1];
  const v = Math.max(-1, Math.min(1, e)), w = Math.sqrt(1 - v * v), r = v < 0 ? r0 : r1;
  return [t, -deep * w, ...unit([v / r, -w / deep])];
};
/** A curve of the plane through points given by t: [t, y, z]; up: the side its normal looks to. */
export function through(T3, curve, up) {
  const Y = curve(T3.map((p) => [p[0], p[1]])), Z = curve(T3.map((p) => [p[0], p[2]])), a = T3[0][0], b = T3[T3.length - 1][0];
  return (t) => { const q = Math.max(a, Math.min(b, t)), p = Math.max(a, q - 0.05), r = Math.min(b, q + 0.05), [n, m] = unit([-(Z(r) - Z(p)), Y(r) - Y(p)]); return [Y(q), Z(q), n * up, m * up]; };
}
/** Steps along a piece from a to b, close together where its wrist side turns up at t0 and t1. */
function steps(a, b, t0, r0, t1, r1, more = [], n = 10) {
  const s = new Set([a, b, ...more]);
  for (let i = 1; i <= 7; i++) { const k = Math.sin(T * i / 7); if (r0) s.add(t0 + r0 - r0 * k); if (r1) s.add(t1 - r1 + r1 * k); }
  if (r0) s.add(t0 + r0); if (r1) s.add(t1 - r1);
  for (const v of range(t0 + (r0 || 0), t1 - (r1 || 0), n)) s.add(v);
  const out = [];
  for (const v of [...s].filter((q) => q >= a - 1e-9 && q <= b + 1e-9).sort((p, q) => p - q)) if (!out.length || v - out[out.length - 1] > 1e-4) out.push(v);
  return out;
}

/**
 * The plate itself. cells: grids of its faces, each a list of columns { x, t: [...] }; rim: runs of { x, t, xi, ti, nx, nt }, a point of the
 * outline, the same point let in by the edge's radius, and the way out of the metal. dome(x) -> [dh, slope] is added to the top.
 */
export function plate(K, { cells, rim, top, bot, edge = EDGE, q = 2, dome = null, topMat = 'satin', botMat = 'satin', sideMat = 'satin', side = () => 1, face = 1 }) {
  const u0 = rand() * 40, v0 = rand() * 40;
  const up = (x, t) => { const p = top(t), d = dome ? dome(x) : [0, 0]; return [p[0] + p[2] * d[0], p[1] + p[3] * d[0], p[2], p[3], -d[1]]; };
  for (const c of cells) {
    K.add(topMat, surf(c.length, c[0].t.length, (i, j) => { const x = c[i].x, t = c[i].t[j], p = up(x, t); return [x, p[0], p[1], p[4], p[2], p[3], u0 + t, v0 + x, face]; }));
    K.add(botMat, surf(c.length, c[0].t.length, (i, j) => { const x = c[i].x, t = c[i].t[j], p = bot(t); return [x, p[0], p[1], 0, p[2], p[3], u0 + t, v0 + 20 + x, face]; }));
  }
  for (const run of rim) {
    const along = [0];                                      // the grain follows the outline
    run.pts.forEach((r, i) => { if (i) along.push(along[i - 1] + Math.hypot(r.x - run.pts[i - 1].x, r.t - run.pts[i - 1].t)); });
    K.add(sideMat, surf(run.pts.length, 2 * q + 2, (i, j) => {
    const r = run.pts[i], high = j <= q, a = T * (high ? j : 2 * q + 1 - j) / q, s = Math.sin(a), c = Math.cos(a);
    const x = r.xi + (r.x - r.xi) * s, t = r.ti + (r.t - r.ti) * s, p = high ? up(x, t) : bot(t);
    const A = top(t), B = bot(t), d = unit([A[0] - B[0], A[1] - B[1]]), out = [r.nx, r.nt * d[1], -r.nt * d[0]];
    // where the outline looks the way the face itself turns (a link's round end), the edge has nothing left to take off
    const off = edge * (1 - c) * Math.sqrt(Math.max(0, 1 - (r.nt * (p[2] * d[1] - p[3] * d[0])) ** 2));
    const grey = side(run.kind, high ? 0 : 1, r, s);
    return [x, p[0] - p[2] * off, p[1] - p[3] * off, out[0] * s + (p[4] || 0) * c, out[1] * s + p[2] * c, out[2] * s + p[3] * c,
      u0 + along[i], v0 + p[1], grey];
    }));
  }
}

/** Outline and faces of a block from x0 to x1 with a notch in the middle of an end where n0 or n1 gives the notch's floor (else null). */
export function notched({ half = HALF, wide = NOTCH, r = R_NOTCH, t0, t1, r0, r1, n0 = null, n1 = null, edge = EDGE, n = 12 }) {
  const b = edge, W = wide + b, H = half - b, a0 = n0 == null ? t0 + b : n0 - r, a1 = n1 == null ? t1 - b : n1 + r;
  const mid = range(a0, a1, n), all = steps(t0 + b, t1 - b, t0, r0, t1, r1, mid, n).filter((v) => v <= a0 + 1e-6 || v >= a1 - 1e-6 || mid.some((m) => Math.abs(m - v) < 1e-6));
  const arc = range(0, T, 14), cx = wide - r, cells = [], rim = [];
  // the middle: every column runs from notch to notch, with the same steps as the blocks where it meets them
  const X = [...arc.map((a) => -(cx + (r + b) * Math.cos(a))), -cx / 3, cx / 3, ...arc.map((a) => cx + (r + b) * Math.sin(a))];
  const inAt = (x) => { const d = Math.max(0, Math.abs(x) - cx); return r - Math.sqrt(Math.max(0, (r + b) ** 2 - d * d)); };       // from the floor into the notch
  cells.push(X.map((x) => { const lo = n0 == null ? a0 : n0 - inAt(x), hi = n1 == null ? a1 : n1 + inAt(x); return { x, t: range(lo, hi, n) }; }));
  for (const s of [-1, 1]) {
    cells.push([W, H].map((x) => ({ x: s * x, t: all })));
    const f = all.map((t) => ({ x: s * half, xi: s * H, t, ti: t, nx: s, nt: 0 }));
    f[0].t = t0; f[f.length - 1].t = t1;
    rim.push({ kind: 'flank', pts: f });
  }
  for (const [f, e, t, at] of [[n0, -1, t0, a0], [n1, 1, t1, a1]]) {
    if (f == null) { rim.push({ kind: 'end', pts: [-half, half].map((x) => ({ x, xi: Math.sign(x) * H, t, ti: t - e * b, nx: 0, nt: e })) }); continue; }
    for (const s of [-1, 1]) rim.push({ kind: 'end', pts: [wide, half].map((x) => ({ x: s * x, xi: s * (x === half ? H : W), t, ti: t - e * b, nx: 0, nt: e })) });
    const wall = all.filter((v) => (v - at) * e > 1e-6);
    if (e > 0) wall.reverse();                              // from the link's end inwards
    const leg = (s) => wall.map((v, i) => ({ x: s * wide, xi: s * W, t: i ? v : t, ti: v, nx: -s, nt: 0 }));
    const c0 = f + e * r, bend = (s) => arc.map((a) => ({ x: s * (cx + r * Math.cos(a)), xi: s * (cx + (r + b) * Math.cos(a)), t: c0 - e * r * Math.sin(a), ti: c0 - e * (r + b) * Math.sin(a), nx: -s * Math.cos(a), nt: e * Math.sin(a) }));
    rim.push({ kind: 'notch', pts: [...leg(-1), ...bend(-1), ...bend(1).reverse(), ...leg(1).reverse()] });
  }
  return { cells, rim, edge };
}

/** A plain block from x0 to x1. */
export function block({ x0, x1, t0, t1, r0 = 0, r1 = 0, edge = EDGE, n = 10 }) {
  const b = edge, t = steps(t0 + b, t1 - b, t0, r0, t1, r1, [], n), last = t.length - 1;
  const flank = (x, s) => ({ kind: 'flank', pts: t.map((v, i) => ({ x, xi: x - s * b, t: i === 0 ? t0 : i === last ? t1 : v, ti: v, nx: s, nt: 0 })) });
  const end = (v, e) => ({ kind: 'end', pts: [[x0, x0 + b], [x1, x1 - b]].map(([x, xi]) => ({ x, xi, t: v, ti: v - e * b, nx: 0, nt: e })) });
  return { cells: [[x0 + b, x1 - b].map((x) => ({ x, t }))], rim: [flank(x0, -1), flank(x1, 1), end(t0, -1), end(t1, 1)], edge };
}

/** A pillow: a rounded rectangle, or, with `floor`, one whose far end is hollowed for the next pillow as a link's notch is. */
export function pillow({ half = PILLOW, t0, t1, r = 2.0, edge, floor = null, rows = 22 }) {
  const b = edge, cx = half - r, arc = range(0, T, 14), rn = R_NOTCH, cn = NOTCH - rn;
  const X = [...arc.map((a) => -(cx + (r - b) * Math.cos(a))), ...range(-cx, cx, 8).slice(1, -1), ...arc.map((a) => cx + (r - b) * Math.sin(a))];
  const out = (x) => { const d = Math.max(0, Math.abs(x) - cx); return r - Math.sqrt(Math.max(0, (r - b) ** 2 - d * d)); };
  const hol = (x, k) => { const d = Math.max(0, Math.abs(x) - cn); return floor + rn - Math.sqrt(Math.max(0, (rn + k) ** 2 - d * d)); };
  // closer steps at the ends, where a pillow falls away
  const col = (lo, hi) => range(-1, 1, rows).map((v) => lo + (hi - lo) * (0.5 + 0.5 * (0.55 * v + 0.45 * Math.sin(v * T))));
  const cells = [X.map((x) => ({ x, t: col(t0 + out(x), floor == null ? t1 - out(x) : hol(x, b)) }))];
  const bend = (s, e, t) => arc.map((a) => ({ x: s * (cx + r * Math.cos(a)), xi: s * (cx + (r - b) * Math.cos(a)), t: t - e * (r - r * Math.sin(a)), ti: t - e * (r - (r - b) * Math.sin(a)), nx: s * Math.cos(a), nt: e * Math.sin(a) }));
  const near = [...bend(-1, -1, t0), ...bend(1, -1, t0).reverse()];
  const sideRun = (s, from, to, fi, ti) => col(from, to).map((t, i) => ({ x: s * half, xi: s * (half - b), t, ti: fi + (ti - fi) * (t - from) / (to - from), nx: s, nt: 0 }));
  if (floor == null) {
    const far = [...bend(1, 1, t1), ...bend(-1, 1, t1).reverse()];
    return { cells, edge, rim: [{ kind: 'pillow', pts: [...near, ...sideRun(1, t0 + r, t1 - r, t0 + r, t1 - r).slice(1, -1), ...far, ...sideRun(-1, t1 - r, t0 + r, t1 - r, t0 + r).slice(1), near[0]] }] };
  }
  const tip = hol(half, 0), tin = hol(half - b, b);
  const hollow = X.map((x) => { const k = x / (half - b) * half, d = Math.max(0, Math.abs(k) - cn), w = Math.sqrt(rn * rn - d * d); return { x: k, xi: x, t: hol(k, 0), ti: hol(x, b), nx: -Math.sign(k) * d / rn, nt: w / rn }; });
  return { cells, edge, rim: [{ kind: 'pillow', pts: near }, { kind: 'flank', pts: sideRun(1, t0 + r, tip, t0 + r, tin) }, { kind: 'flank', pts: sideRun(-1, t0 + r, tip, t0 + r, tin) }, { kind: 'notch', pts: hollow }] };
}

/** A box of shadow: [x0, x1, t0, t1, h0, h1]. */
export function dark(K, [x0, x1, t0, t1, h0, h1]) {
  const g = new THREE.BoxGeometry(x1 - x0, t1 - t0, h1 - h0); g.translate((x0 + x1) / 2, (t0 + t1) / 2, (h0 + h1) / 2);
  K.add('shadow', g);
}

// ---- small round things on a flank, built facing +z and turned to +x or -x
const SCREW = { r: 0.84, head: 0.76, slot: 0.075 };         // [R] side picture, 41.9 px/mm: hole 1.68 across, slot 0.15
const disc = (r, z, dome, n = 28) => surf(n + 1, 4, (i, j) => { const a = 2 * Math.PI * i / n, f = r * j / 3, c = Math.cos(a), s = Math.sin(a); return [f * c, f * s, z, dome * f / r * c, dome * f / r * s, 1, f * c, f * s]; });
const onFlank = (K, sign, t, h) => (name, g, grey) => { g.rotateZ(sign * T); g.rotateY(sign * T); g.translate(sign * HALF, t, h); K.add(name, g, grey); };
/** A slotted screw's head, level with the flank, in the dark line of its hole. */
export function screw(K, sign, t, h = 0) {
  const put = onFlank(K, sign, t, h), turn = (rand() - 0.5) * 1.2, a0 = Math.asin(SCREW.slot / SCREW.head);
  put('shadow', disc(SCREW.r, 0.015, 0));
  for (const k of [0, Math.PI]) put('satin', surf(15, 4, (i, j) => {
    const a = a0 + (Math.PI - 2 * a0) * i / 14, x = SCREW.head * Math.cos(a), y = SCREW.slot + (SCREW.head * Math.sin(a) - SCREW.slot) * j / 3, z = 0.035 + 0.02 * (1 - (x * x + y * y) / SCREW.head ** 2);
    return [x, y, z, 0.12 * x, 0.12 * y, 1, x, y, 1];
  }).rotateZ(k + turn));
}
/** A push-button in its collar. */
export function button(K, sign, t, h, { r, tall, collar }) {
  const put = onFlank(K, sign, t, h);
  put('shadow', disc(collar, 0.015, 0));
  put('polished', lathe([[[collar, 0], [collar - 0.05, 0.05], [collar - 0.13, 0.05], [collar - 0.16, 0.01]]], { segs: 40 }), 0.8);
  put('polished', lathe([[[r, 0], [r, tall - 0.14]], [[r, tall - 0.14], [r - 0.04, tall - 0.05], [r - 0.13, tall]], [[r - 0.13, tall], [r * 0.6, tall + 0.02], [r * 0.3, tall + 0.03], [0.001, tall + 0.033]]], { segs: 48 }));
}
/** A bar across the band: the barrel of a hinge from x0 to x1, its ends domed when `head` is given. */
export function barrel(K, mat, r, x0, x1, y, z, head = 0) {
  const e = Math.min(0.12, r / 3), L = x1 - x0;
  const dome = [1, 0.85, 0.7, 0.5, 0.3, 0.001].map((t) => [(r - e) * t, head * (1 - t * t)]);
  const g = lathe([[...dome].reverse().map(([q, h]) => [q, -h]), [[r - e, 0], [r, e]], [[r, e], [r, L - e]], [[r, L - e], [r - e, L]], dome.map(([q, h]) => [q, L + h])], { segs: head > 0.3 ? 64 : 32 });
  g.rotateY(T); g.translate(x0, y, z); K.add(mat, g);
}

/** Frame of a link or piece on the loop: side 0 the 12 o'clock half, side 1 the 6, half a turn round. */
export const frame = (l, side) => new THREE.Matrix4().makeRotationZ(side * Math.PI)
  .multiply(new THREE.Matrix4().makeTranslation(0, l.at[0], l.at[1])).multiply(new THREE.Matrix4().makeRotationX(l.heading));
/** The half's own (y, z) plane. */
export const plain = (side) => new THREE.Matrix4().makeRotationZ(side * Math.PI);

// ---- the link
export const LINK = { up: BAND.up, down: BAND.down, end: 0.65, curl: 1.35 };       // [R] side picture: end face to 0.65 over the pins' line; the wrist corner turned up over 1.35
/** Light on a piece's sides: less deep in a notch and in a seam. */
export const shade = (kind, low, r, s) => (kind === 'flank' ? 1 : kind === 'end' ? 1 - 0.45 * s : 1 - (low ? 0.75 : 0.35) * s);
export function link(K, len, { up, down, end, curl } = LINK, notch = BAND.notch) {
  const e = len / 2 - BAND.seam / 2, f = len / 2 - notch;
  plate(K, { ...notched({ t0: -e, t1: e, r0: curl, r1: curl, n0: -f, n1: f }), top: bow(up, 0, -e, end, e, end), bot: under(down, -e, curl, e, curl), side: shade });
}
