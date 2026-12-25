// Shapes for the bracelet and its clasp, written straight into one list of corners per material (a "bag"), so that a hundred small
// pieces are one draw call. A bag turns every triangle to the side its corners' normals point to: nothing can come out inside out.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE } from '../../kit/geo.js';

const T = BRUSH_TILE;

/** Corners and triangles of one material. at(heading, y, z): what is added next is turned about the 3-9 line and set there. */
export function bag() {
  const P = [], N = [], U = [], C = [], I = [];
  let c = 1, s = 0, oy = 0, oz = 0, half = 1, uo = 0;
  const b = {
    /** half -1: the half towards 6, which is the other turned half a turn. slide: shifts the brushing, so that no two links have the same. */
    at(heading, y, z, { mirror = 1, slide = 0 } = {}) { c = Math.cos(heading); s = Math.sin(heading); oy = y; oz = z; half = mirror; uo = slide; return b; },
    v(p, n, grey = 1, uv = null) {
      const l = Math.hypot(n[0], n[1], n[2]) || 1, y = oy + p[1] * c - p[2] * s, ny = (n[1] * c - n[2] * s) / l;
      P.push(half * p[0], half * y, oz + p[1] * s + p[2] * c); N.push(half * n[0] / l, half * ny, (n[1] * s + n[2] * c) / l);
      const q = uv || [p[1], p[0]]; U.push(q[0] / T + uo, q[1] / T + 0.37 * uo); C.push(grey, grey, grey);
      return P.length / 3 - 1;
    },
    tri(i, j, k) {
      const p = (a) => [P[3 * a], P[3 * a + 1], P[3 * a + 2]], A = p(i), B = p(j), D = p(k), u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [D[0] - A[0], D[1] - A[1], D[2] - A[2]];
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      if (Math.hypot(...n) < 1e-10) return;
      let d = 0; for (const a of [i, j, k]) d += n[0] * N[3 * a] + n[1] * N[3 * a + 1] + n[2] * N[3 * a + 2];
      if (d >= 0) I.push(i, j, k); else I.push(i, k, j);
    },
    quad(i, j, k, l) { b.tri(i, j, k); b.tri(i, k, l); },
    /** Rows of corner numbers, joined into a sheet. skip(i, j): a hole there. */
    sheet(rows, { closed = false, skip = null } = {}) {
      for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + (closed ? 0 : 1) < rows[i].length; j++) {
        if (skip && skip(i, j)) continue;
        const k = (j + 1) % rows[i].length; b.quad(rows[i][j], rows[i][k], rows[i + 1][k], rows[i + 1][j]);
      }
    },
    /** A flat face: outline and holes as [u, v], point(u, v) puts them in place, one normal for all. */
    face(outline, point, n, { holes = [], grey = 1, uv = null } = {}) {
      const V = (l) => l.map((q) => new THREE.Vector2(q[0], q[1])), all = [outline, ...holes].flat(), shade = typeof grey === 'function' ? grey : () => grey;
      const id = all.map((q) => b.v(point(q[0], q[1]), n, shade(q[0], q[1]), uv && uv(q[0], q[1])));
      for (const f of THREE.ShapeUtils.triangulateShape(V(outline), holes.map(V))) b.tri(id[f[0]], id[f[1]], id[f[2]]);
    },
    get count() { return I.length / 3; },
    geometry(colors = true) {
      const g = new THREE.BufferGeometry(), set = (k, a, n) => g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), n));
      set('position', P, 3); set('normal', N, 3); set('uv', U, 2); if (colors) set('color', C, 3);
      g.setIndex(I); return g;
    },
  };
  return b;
}

/** A frame for round and slot-shaped parts: point(a, b, h) = center + a * u + b * w + h * n. */
export const frame = (o, u, w, n) => ({
  p: (a, b, h) => [0, 1, 2].map((i) => o[i] + a * u[i] + b * w[i] + h * n[i]),
  d: (a, b, h) => [0, 1, 2].map((i) => a * u[i] + b * w[i] + h * n[i]),
});

/** Outline of a slot with round ends as [a, b, na, nb]: half its straight length along a, and its radius (0 long: a circle). */
export function slot(half, r, n = 8) {
  const out = [];
  for (const s of [1, -1]) for (let i = 0; i <= n; i++) {
    const t = s * Math.PI / 2 - Math.PI * i / n;      // from the top of the right end down round it, then the left end from its foot up
    if (!half && s < 0 && (i === 0 || i === n)) continue;
    out.push([s * half + r * Math.cos(t), r * Math.sin(t), Math.cos(t), Math.sin(t)]);
  }
  return out;
}

/** A slot-shaped or round knob: runs of [inset, height], each run smooth, the last one closed by a flat top. */
export function knob(b, F, half, r, runs, { n = 8, grey = 1, top = true } = {}) {
  const at = (inset) => slot(half, r - inset, n), G = typeof grey === 'function' ? grey : () => grey;
  for (const run of runs) {
    const rows = run.map(([d, h], i) => {
      const p = run[Math.max(0, i - 1)], q = run[Math.min(run.length - 1, i + 1)], dh = q[1] - p[1], dd = q[0] - p[0];
      return at(d).map(([x, y, nx, ny]) => b.v(F.p(x, y, h), F.d(nx * dh, ny * dh, dd), G(h), [x + h, y]));
    });
    b.sheet(rows, { closed: true });
  }
  if (top) { const [d, h] = runs[runs.length - 1].at(-1); b.face(at(d), (x, y) => F.p(x, y, h), F.d(0, 0, 1), { grey: G(h), uv: (x, y) => [x, y] }); }
}

/** A flat ring between two slot outlines, height h: the dark line round a flush button. */
export function ring(b, F, half, r0, r1, h, { n = 8, grey = 1 } = {}) {
  b.sheet([r0, r1].map((r) => slot(half, r, n).map(([x, y]) => b.v(F.p(x, y, h), F.d(0, 0, 1), grey))), { closed: true });
}

/**
 * A domed, slotted screw head in its hole. out: { head, floor, hole } bags. r: the head; turn: the slot's angle; dome: height of its middle over
 * the rim, which stands at height `rim`. gap: width of the dark ring, which goes down as a wall of depth `deep`.
 * Returns the foot of that wall as [a, b, h], once round. A hole whose floor ends on just those corners makes one body of link and screw: the page
 * moves pieces that share an edge together, and a screw that shares none can be left behind in the open hand.
 */
export function screwHead({ head, floor }, F, { r, turn = 0, dome = 0.16, rim = 0, wide = 0.1 * 2, cut = 0.2, n = 10, deep = 0.3 }) {
  const co = Math.cos(turn), si = Math.sin(turn), h = (a, b) => rim + dome * (1 - (a * a + b * b) / (r * r)), t = wide / 2, e = 0.05;
  const p = (a, b, z) => F.p(a * co - b * si, a * si + b * co, z), d = (a, b, z) => F.d(a * co - b * si, a * si + b * co, z), R = r - e, A = Math.sqrt(R * R - t * t), low = rim - cut + 0.06;
  for (const s of [1, -1]) {
    const xs = Array.from({ length: n + 1 }, (_, i) => -A * Math.cos(Math.PI * i / n)), up = (a, b) => d(2 * dome * a / (r * r), 2 * dome * b / (r * r), 1);
    const rows = [0, 0.5, 1].map((f) => xs.map((x) => { const y = s * (t + (Math.sqrt(Math.max(0, R * R - x * x)) - t) * f); return head.v(p(x, y, h(x, y)), up(x, y), 1, [x, y]); }));
    head.sheet(rows);
    // the rounded rim and the wall down into the hole
    const rim3 = [[R, h(R, 0), 0.25, 1], [r - 0.015, h(R, 0) - 0.02, 1, 1], [r, h(R, 0) - 0.06, 1, 0.1], [r, rim - deep, 1, 0]];
    head.sheet(rim3.map(([q, z, a, c]) => xs.map((x) => { const y = s * Math.sqrt(Math.max(0, R * R - x * x)), k = q / R; return head.v(p(x * k, y * k, z), d(a * x / R, a * y / R, c), z < rim - 0.1 ? 0.35 : 1, [x, z]); })));
    // the slot's wall
    head.sheet([0, 1].map((f) => xs.map((x) => head.v(p(x, s * t, f ? low : h(x, t)), d(0, -s, 0), 0.7, [x, f]))));
  }
  const foot = Array.from({ length: n + 1 }, (_, i) => -A * Math.cos(Math.PI * i / n));
  floor.sheet([-1, 1].map((s) => [-A - 0.02, ...foot, A + 0.02].map((x) => floor.v(p(x, s * t, low), d(0, 0, 1), 0.8))));
  const at = (x, s) => { const a = x * r / R, b = s * Math.sqrt(Math.max(0, R * R - x * x)) * r / R; return [a * co - b * si, a * si + b * co, rim - deep]; };
  return [...foot.map((x) => at(x, 1)), ...foot.slice().reverse().map((x) => at(x, -1))];
}

/** Loops of [u, v] sorted into shapes with holes: [{ outer, holes }], by what lies inside what. */
export function shapes(loops) {
  const inside = ([x, y], l) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i][1] > y) !== (l[j][1] > y) && x < (l[j][0] - l[i][0]) * (y - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) c = !c; return c; };
  const outer = loops.filter((l) => !loops.some((m) => m !== l && inside(l[0], m)));
  return outer.map((o) => ({ outer: o, holes: loops.filter((l) => l !== o && inside(l[0], o)) }));
}

/**
 * A face with marks cut into it. outline and shapes in [u, v]; point(u, v, down) and normal(u, v) lay them on the surface, which may be bent along v:
 * triangles longer than `step` that way are split. top: the bag of the face, floor: of the cuts, deep: how far down they go; holes: openings left free.
 */
export function engrave(top, floor, outline, cuts, { point, normal, deep = 0.07, step = 99, holes = [], uv = null, wall = 0.6 }) {
  const lay = (b, out, inner, down) => {
    const pts = [out, ...inner].flat().map((p) => [p[0], p[1]]), V = (l) => l.map((q) => new THREE.Vector2(q[0], q[1])), mids = new Map();
    const far = (i, j) => Math.abs(pts[i][1] - pts[j][1]) > step, mid = (i, j) => { const k = i < j ? `${i},${j}` : `${j},${i}`; if (!mids.has(k)) { mids.set(k, pts.length); pts.push([(pts[i][0] + pts[j][0]) / 2, (pts[i][1] + pts[j][1]) / 2]); } return mids.get(k); };
    let tri = THREE.ShapeUtils.triangulateShape(V(out), inner.map(V)), go = true;
    while (go) {
      go = false; const next = [];
      for (const [a, b2, c] of tri) {
        const e = [[a, b2, c], [b2, c, a], [c, a, b2]].filter(([i, j]) => far(i, j)).sort((p, q) => Math.abs(pts[q[0]][1] - pts[q[1]][1]) - Math.abs(pts[p[0]][1] - pts[p[1]][1]) || Math.min(p[0], p[1]) - Math.min(q[0], q[1]) || Math.max(p[0], p[1]) - Math.max(q[0], q[1]))[0];
        if (!e) { next.push([a, b2, c]); continue; }
        const m = mid(e[0], e[1]); next.push([e[0], m, e[2]], [m, e[1], e[2]]); go = true;
      }
      tri = next;
    }
    const id = pts.map((p) => b.v(point(p[0], p[1], down), normal(p[0], p[1]), 1, uv && uv(p[0], p[1])));
    for (const [a, b2, c] of tri) b.tri(id[a], id[b2], id[c]);
  };
  lay(top, outline, [...cuts.map((c) => c.outer), ...holes], 0);
  for (const c of cuts) {
    lay(floor, c.outer, c.holes, deep); for (const h of c.holes) lay(top, h, [], 0);
    [c.outer, ...c.holes].forEach((l, k) => {
      const area = l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), way = Math.sign(area) * (k ? -1 : 1);
      for (let i = 0; i < l.length; i++) {
        const p = l[i], q = l[(i + 1) % l.length], A = point(p[0] - way * (q[1] - p[1]), p[1] + way * (q[0] - p[0]), 0), O = point(p[0], p[1], 0), n = [A[0] - O[0], A[1] - O[1], A[2] - O[2]];
        floor.quad(...[[p, 0], [q, 0], [q, deep], [p, deep]].map(([w, d]) => floor.v(point(w[0], w[1], d), n, wall)));
      }
    });
  }
}

/** STAINLESS STEEL and its like in plain block letters: loops of [u, v], `high` tall, `wide` long, centered. Only the letters given here. */
export function block(text, wide, high) {
  const t = 0.15, W = 0.6, box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const S = () => {
    const line = [], R = (1 - t) / 4, hx = W / 2 - t / 2;
    for (let i = 0; i <= 12; i++) { const a = (20 + 250 * i / 12) * Math.PI / 180; line.push([W / 2 + hx * Math.cos(a), 0.5 + R + R * Math.sin(a)]); }
    for (let i = 0; i <= 12; i++) { const a = (90 - 250 * i / 12) * Math.PI / 180; line.push([W / 2 + hx * Math.cos(a), 0.5 - R + R * Math.sin(a)]); }
    const c = line.filter((p, i) => !i || Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) > 1e-3), side = (s) => c.map((p, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - s * (b[1] - a[1]) / l * t / 2, p[1] + s * (b[0] - a[0]) / l * t / 2]; });
    return [[...side(1), ...side(-1).reverse()]];
  };
  const G = {
    S: [W, S()], I: [t, [box(0, 0, t, 1)]], T: [W, [[[W / 2 - t / 2, 0], [W / 2 + t / 2, 0], [W / 2 + t / 2, 1 - t], [W, 1 - t], [W, 1], [0, 1], [0, 1 - t], [W / 2 - t / 2, 1 - t]]]],
    L: [0.5, [[[0, 0], [0.5, 0], [0.5, t], [t, t], [t, 1], [0, 1]]]], E: [0.54, [[[0, 0], [0.54, 0], [0.54, t], [t, t], [t, 0.44], [0.5, 0.44], [0.5, 0.58], [t, 0.58], [t, 1 - t], [0.54, 1 - t], [0.54, 1], [0, 1]]]],
    N: [0.64, [[[0, 0], [t, 0], [t, 0.74], [0.64 - t, 0], [0.64, 0], [0.64, 1], [0.64 - t, 1], [0.64 - t, 0.26], [t, 1], [0, 1]]]],
    A: [0.7, [[[0, 0], [0.16, 0], [0.225, 0.22], [0.475, 0.22], [0.54, 0], [0.7, 0], [0.43, 1], [0.27, 1]], [[0.265, 0.36], [0.35, 0.8], [0.435, 0.36]]]], ' ': [0.2, []],
  };
  let x = 0; const out = [];
  for (const c of text) { const [w, loops] = G[c]; for (const l of loops) out.push(l.map(([a, b]) => [a + x, b])); x += w + 0.14; }
  x -= 0.14; return out.map((l) => l.map(([a, b]) => [(a / x - 0.5) * wide, (b - 0.5) * high]));
}
