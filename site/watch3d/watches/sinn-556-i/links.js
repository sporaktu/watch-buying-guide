// The metal of the bracelet and clasp: a flat bar bowed along its length, with soft corners at its ends, softened long
// edges, sides that may follow a curve (the taper) and openings with their own rounded edge (the H link's cut-outs, a
// blade's window); and the pillow that sits in the cut-outs. kit/link.js shapes the three- and five-row links of other makers, whose pieces are plain
// bars side by side; an H is one piece of metal, so this watch has its own. No canvas: node builds it for the loop check.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE } from '../../kit/geo.js';

/** A point of a bar bowed to radius R (0: straight): s along it, n up from its middle line, `lift` added. */
const bent = (R, s, n, lift) => (R ? [(R + n) * Math.sin(s / R), (R + n) * Math.cos(s / R) - R + lift] : [s, n + lift]);

/**
 * The side profile of a bar from s0 to s1, up/down thick about its middle line, corners rounded by rTop and rBot, as
 * points { y, z, s } anticlockwise seen from +X. marks: places along it that must have a point (edges of openings).
 */
export function profile({ s0, s1, up, down, rTop = 0.5, rBot = 0.4, R = 0, lift = 0, marks = [], step = 0.6, nc = 6 }) {
  const put = (s, n) => { const p = bent(R, s, n, lift); return { y: p[0], z: p[1], s }; };
  const between = (a, b) => {
    const k = Math.max(1, Math.round((b - a) / step)), v = Array.from({ length: k + 1 }, (_, i) => a + (b - a) * i / k);
    return [...v.filter(x => !marks.some(m => Math.abs(m - x) < step * 0.35 && m > a && m < b)), ...marks.filter(m => m > a && m < b)].sort((p, q) => p - q);
  };
  const out = [], q = Math.PI / 2;
  const corner = (cs, cn, r, a0) => { for (let i = 1; i < nc; i++) { const a = a0 + q * i / nc; out.push(put(cs + r * Math.cos(a), cn + r * Math.sin(a))); } };
  for (const s of between(s0 + rBot, s1 - rBot)) out.push(put(s, -down));
  corner(s1 - rBot, -down + rBot, rBot, -q);
  if (up + down > rTop + rBot + 0.05) out.push(put(s1, -down + rBot));
  out.push(put(s1, up - rTop));
  corner(s1 - rTop, up - rTop, rTop, 0);
  for (const s of between(s0 + rTop, s1 - rTop).reverse()) out.push(put(s, up));
  corner(s0 + rTop, up - rTop, rTop, q);
  out.push(put(s0, up - rTop));
  if (up + down > rTop + rBot + 0.05) out.push(put(s0, -down + rBot));
  corner(s0 + rBot, -down + rBot, rBot, 2 * q);
  return out;
}

function normals(P) {
  const n = P.length;
  return P.map((_, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n], y = b.z - a.z, z = a.y - b.y, l = Math.hypot(y, z) || 1; return [y / l, z / l]; });
}

/** A flat side of the bar: the polygon P (in y, z) stood at x(s), facing +x (face 1) or -x (face -1). */
function wall(P, x, face, grey, sOff) {
  const tri = THREE.ShapeUtils.triangulateShape(P.map(p => new THREE.Vector2(p.y, p.z)), []);
  const pos = [], nor = [], uv = [], col = [], idx = [], e = 1e-3;
  for (const p of P) {
    const slope = (x(p.s + e) - x(p.s - e)) / (2 * e), k = Math.max(-40, Math.min(40, slope)), l = Math.hypot(1, k);
    pos.push(x(p.s), p.y, p.z); nor.push(face / l, -face * k / l, 0); uv.push((p.s + sOff) / BRUSH_TILE, p.z / BRUSH_TILE); col.push(grey, grey, grey);
  }
  for (const [a, b, c] of tri) {
    const A = P[a], B = P[b], C = P[c], up = (B.y - A.y) * (C.z - A.z) - (B.z - A.z) * (C.y - A.y) > 0;
    if (up === face > 0) idx.push(a, b, c); else idx.push(a, c, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return g;
}

/** How far a surface has sunk at `d` from an edge rounded with radius e. */
const roll = (d, e) => (e <= 0 || d >= e ? 0 : d <= 0 ? e : e - Math.sqrt(e * e - (e - d) * (e - d)));
/** Distance from an opening's rounded outline, positive in the metal. */
const offGap = (g, x, s) => {
  const qx = Math.abs(x) - (g.half - g.r), qs = Math.abs(s - (g.a + g.b) / 2) - ((g.b - g.a) / 2 - g.r);
  return Math.hypot(Math.max(qx, 0), Math.max(qs, 0)) + Math.min(Math.max(qx, qs), 0) - g.r;
};
/** How much of the room the walls of a gap between two links see: the gaps are a quarter of a millimetre wide. */
const DEEP = 0.12;
/** Places across a rounded edge that keep it round, as parts of its radius. */
export const ROLL = [0, 0.06, 0.25, 0.6, 1];

/** A sheet of rows and columns with its own normals: at(i, j) gives { p, n, uv, grey }. */
function sheet(ni, nj, at, flip) {
  const pos = [], nor = [], uv = [], col = [], idx = [];
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const v = at(i, j), l = Math.hypot(...v.n) || 1; pos.push(...v.p); nor.push(v.n[0] / l, v.n[1] / l, v.n[2] / l); uv.push(v.uv[0] / BRUSH_TILE, v.uv[1] / BRUSH_TILE); col.push(v.grey, v.grey, v.grey); }
  for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) { const a = i * nj + j, b = a + nj; if (flip) idx.push(a, a + 1, b, a + 1, b + 1, b); else idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return g;
}

/**
 * The bar itself, both halves about x = 0. `out(s)` is half its width; `gaps` are openings through it, each
 * { a, b, half, r }: from s = a to s = b, `half` wide to each side, its corners rounded by r (an opening that runs past an
 * end of the bar is a cut-out). `edge` rounds the outer long edges, `inner` the whole way round each opening. sOff: the
 * distance along the band of s = 0, so that the grain runs on from piece to piece. Colours darken what looks into a gap.
 */
export function bar(P, { out, gaps = [], edge = 0.25, inner = 0.12, sOff = 0, endGrey = 0.4 }) {
  const parts = [], nor = normals(P), n = P.length;
  const s0 = Math.min(...P.map(p => p.s)), s1 = Math.max(...P.map(p => p.s));
  const inside = (g, s) => { let x = g.half; for (const d of [s - g.a, g.b - s]) if (d < g.r) { const u = 1 - Math.max(0, d) / g.r; x = Math.min(x, g.half - g.r * (1 - Math.sqrt(Math.max(0, 1 - u * u)))); } return x; };
  const near = (x, s) => Math.min(9, ...gaps.map(g => offGap(g, x, s)));
  const drop = (x, s) => roll(out(s) - x, edge) + roll(near(x, s), inner);
  const cap = (v) => Math.max(-9, Math.min(9, v)), e = 1e-3;
  const grey = P.map((p, i) => { const f = Math.max(0, Math.abs(nor[i][0]) - 0.35) / 0.65; return 1 - (1 - endGrey) * f * f * (Math.min(p.s - s0, s1 - p.s) < 1.6 ? 1 : 0); });
  // the way round the profile, cut where it passes the edge of an opening
  const gapOf = (i) => { const a = P[i].s, b = P[(i + 1) % n].s; return gaps.findIndex(g => Math.min(a, b) >= g.a - 1e-7 && Math.max(a, b) <= g.b + 1e-7); };
  const state = P.map((_, i) => gapOf(i)), runs = [];
  const first = state.findIndex((v, i) => v !== state[(i + n - 1) % n]);
  if (first < 0) runs.push({ gap: state[0], ids: Array.from({ length: n + 1 }, (_, i) => i % n) });
  else for (let k = 0; k < n; k++) { const i = (first + k) % n, r = runs[runs.length - 1]; if (k && r.gap === state[i]) r.ids.push((i + 1) % n); else runs.push({ gap: state[i], ids: [i, (i + 1) % n] }); }
  const strip = gaps.length ? Math.min(...gaps.map(g => g.half - g.r)) : 0;
  const across = (gap, s) => {
    const x0 = gap >= 0 ? inside(gaps[gap], s) : strip, x1 = out(s), ei = gaps.length ? inner : 0;
    // columns follow the opening's edge at even distances from it, round its corners too
    const g = gaps.length && gaps.reduce((p, c) => (Math.abs(offGap(c, 0, s)) < Math.abs(offGap(p, 0, s)) ? c : p)), qs = g ? Math.abs(s - (g.a + g.b) / 2) - ((g.b - g.a) / 2 - g.r) : 0;
    const lo = ROLL.map(u => (!g ? x0 : qs <= 0 ? g.half + u * ei : Math.max(x0, g.half - g.r + Math.sqrt(Math.max(0, (g.r + u * ei) ** 2 - qs * qs))))), hi = ROLL.map(u => x1 - u * edge).reverse(), a = lo[4], b = hi[0];
    const arm = [...(ei ? lo : [x0]), a + (b - a) / 3, a + (b - a) * 2 / 3, ...hi];
    return gap >= 0 || !gaps.length ? arm : [0, strip / 2, ...arm];
  };
  for (const sx of [1, -1]) {
    for (const { gap, ids } of runs) {
      const X = ids.map(i => across(gap, P[i].s));
      parts.push(sheet(ids.length, X[0].length, (i, j) => {
        const q = ids[i], p = P[q], a = P[(q + n - 1) % n], b = P[(q + 1) % n], x = X[i][j], d = drop(x, p.s), [ny, nz] = nor[q];
        const l = Math.hypot(b.y - a.y, b.z - a.z) || 1, along = Math.max(-1, Math.min(1, (b.s - a.s) / l));
        const gx = cap((drop(x + e, p.s) - drop(x - e, p.s)) / (2 * e)), gs = cap((drop(x, p.s + e) - drop(x, p.s - e)) / (2 * e)) * along;
        const f = gaps.length ? Math.min(1, near(x, p.s) / Math.max(inner, 0.3)) : 1;
        return { p: [sx * x, p.y - ny * d, p.z - nz * d], n: [sx * gx, ny + gs * nz * -1, nz + gs * ny], uv: [p.s + sOff, sx * x], grey: grey[q] * (0.34 + 0.66 * Math.sqrt(Math.max(0, f))) };
      }, sx < 0));
    }
    const inset = (d) => P.map((p, i) => ({ y: p.y - nor[i][0] * d, z: p.z - nor[i][1] * d, s: p.s }));
    parts.push(wall(inset(edge), (s) => sx * out(s), sx, 0.94, sOff));
    for (const g of gaps) parts.push(wall(inset(inner).filter(p => p.s >= g.a - 1e-9 && p.s <= g.b + 1e-9), (s) => sx * inside(g, Math.min(g.b, Math.max(g.a, s))), -sx, DEEP, sOff));
  }
  // the ends of the openings that lie inside the bar: a flat wall across
  for (const g of gaps) for (const [s, way] of [[g.a, 1], [g.b, -1]]) {
    if (s <= s0 + 1e-6 || s >= s1 - 1e-6) continue;
    const at = P.map((p, i) => ({ s: p.s, y: p.y - nor[i][0] * inner, z: p.z - nor[i][1] * inner })).filter(p => Math.abs(p.s - s) < 1e-6).sort((a, b) => a.z - b.z); if (at.length < 2) continue;
    const lo = at[0], hi = at[at.length - 1], w = g.half - g.r, l = Math.hypot(hi.y - lo.y, hi.z - lo.z), ny = way * (hi.z - lo.z) / l, nz = -way * (hi.y - lo.y) / l;
    const V = [[-w, lo], [w, lo], [w, hi], [-w, hi]], q = sheet(2, 2, (i, j) => { const [x, p] = V[i ? (j ? 2 : 3) : j]; return { p: [x, p.y, p.z], n: [0, ny, nz], uv: [p.z, x], grey: DEEP }; }, way < 0);
    parts.push(q);
  }
  return parts;
}

/**
 * A centre piece: a rounded block, 2 hw wide and 2 L long, its corners rounded by r seen from above and the same soft edge
 * (eTop, eBot) running all the way round it, bowed like the links. Along y, its outer face up.
 */
export function pillow({ hw, L, r, up, down, eTop, eBot, R = 0, lift = 0, sOff = 0 }) {
  const O = [], q = Math.PI / 2, nc = 8, ns = 10, nx = 4;           // the outline: corner centre, direction, place
  const corners = [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]];
  corners.forEach(([cx, cs, k], c) => {
    for (let i = 0; i <= nc; i++) { const a = k * q + q * i / nc; O.push([cx * (hw - r) + r * Math.cos(a), cs * (L - r) + r * Math.sin(a), Math.cos(a), Math.sin(a)]); }
    const [nx1, ns1] = corners[(c + 1) % 4], a = (k + 1) * q, m = c % 2 ? ns : nx;
    for (let i = 1; i < m; i++) { const t = i / m; O.push([(cx + (nx1 - cx) * t) * (hw - r) + r * Math.cos(a), (cs + (ns1 - cs) * t) * (L - r) + r * Math.sin(a), Math.cos(a), Math.sin(a)]); }
  });
  // rings from the middle of the outer face, over its edge, down the wall and under
  const ring = [], na = 6;
  for (let k = 0; k < 4; k++) ring.push({ in: eTop, w: k / 4, z: up, n: 1, h: 0 });
  for (let i = 0; i <= na; i++) { const a = q * i / na; ring.push({ in: eTop * (1 - Math.sin(a)), w: 1, z: up - eTop * (1 - Math.cos(a)), n: Math.cos(a), h: Math.sin(a) }); }
  for (let i = 0; i <= 3; i++) { const a = q * i / 3; ring.push({ in: eBot * (1 - Math.cos(a)), w: 1, z: -down + eBot * (1 - Math.sin(a)), n: -Math.sin(a), h: Math.cos(a) }); }
  for (let k = 1; k >= 0; k--) ring.push({ in: eBot, w: k / 2, z: -down, n: -1, h: 0 });
  return [sheet(ring.length, O.length + 1, (i, j) => {
    const g = ring[i], [x, s, dx, ds] = O[j % O.length], X = (x - dx * g.in) * g.w, S = s - ds * g.in, [y, z] = bent(R, S, g.z, lift), t = R ? S / R : 0;
    const ny = g.h * ds, nn = g.n;
    return { p: [X, y, z], n: [g.h * dx, ny * Math.cos(t) + nn * Math.sin(t), nn * Math.cos(t) - ny * Math.sin(t)], uv: [S + sOff, X], grey: g.n > 0 ? 1 - 0.62 * g.h ** 6 : g.n > -0.4 ? DEEP : 0.85 };
  }, false)];
}

/** Stand a piece built along +Y with its outer face +Z on the band: at (y, z), heading h, on the 12 or 6 o'clock half. */
export function place(g, at, h, side) {
  g.rotateX(h); g.translate(0, at[0], at[1]);
  if (side) g.rotateZ(Math.PI);
  return g;
}
export const triangles = (o) => { let t = 0; o.traverse(m => { if (m.isMesh) t += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; }); return Math.round(t); };
