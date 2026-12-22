// The metal of the bracelet and clasp: a flat bar bowed along its length, with soft corners at its ends, softened long
// edges, sides that may follow a curve (the taper, a rounded corner) and openings cut in from the middle (the H link's
// cut-outs, a blade's window). kit/link.js shapes the three- and five-row links of other makers, whose pieces are plain
// bars side by side; an H is one piece of metal, so this watch has its own. No canvas: node builds it for the loop check.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, gridGeo } from '../../kit/geo.js';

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
    const slope = (x(p.s + e) - x(p.s - e)) / (2 * e), k = Math.abs(slope) > 60 ? 0 : slope, l = Math.hypot(1, k);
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

/**
 * The bar itself, both halves about x = 0. `out(s)` is half its width; `gaps` are openings through it, each
 * { a, b, half, r }: from s = a to s = b, `half` wide to each side, its corners rounded by r (an opening that runs past an
 * end of the bar is a cut-out). `edge` softens the outer long edges, `inner` those of the openings. sOff: the distance along
 * the band of s = 0, so that the grain runs on from piece to piece. Colours darken what looks into a gap.
 */
export function bar(P, { out, gaps = [], edge = 0.25, inner = 0.12, sOff = 0, endGrey = 0.4 }) {
  const parts = [], nor = normals(P), n = P.length;
  const s0 = Math.min(...P.map(p => p.s)), s1 = Math.max(...P.map(p => p.s));
  const gapAt = (s) => gaps.find(g => s >= g.a - 1e-9 && s <= g.b + 1e-9);
  const inside = (s) => {
    const g = gapAt(s); if (!g) return 0;
    let x = g.half;
    for (const d of [s - g.a, g.b - s]) if (d < g.r) { const u = 1 - Math.max(0, d) / g.r; x = Math.min(x, g.half - g.r * (1 - Math.sqrt(Math.max(0, 1 - u * u)))); }
    return x;
  };
  const inX = P.map(p => inside(p.s)), outX = P.map(p => out(p.s));
  const grey = P.map((p, i) => { const f = Math.max(0, Math.abs(nor[i][0]) - 0.35) / 0.65; return 1 - (1 - endGrey) * f * f * (Math.min(p.s - s0, s1 - p.s) < 1.6 ? 1 : 0); });
  const NI = 3, NM = 4, NO = 5, cols = NI + NM + NO + 1;
  const col = (i, j) => {           // [x, how far under the face]
    const xi = inX[i], xo = outX[i], ei = xi > 0 ? inner : 0;
    if (j <= NI) { const a = Math.PI / 2 * j / NI; return [xi + ei * (1 - Math.cos(a)), ei * (1 - Math.sin(a))]; }
    if (j <= NI + NM) return [xi + ei + (xo - edge - xi - ei) * (j - NI) / NM, 0];
    const a = Math.PI / 2 * (j - NI - NM) / NO; return [xo - edge + edge * Math.sin(a), edge * (1 - Math.cos(a))];
  };
  for (const sx of [1, -1]) {
    parts.push(gridGeo(n, cols, (i, j, o) => { const [x, d] = col(i, j); o[0] = sx * x; o[1] = P[i].y - nor[i][0] * d; o[2] = P[i].z - nor[i][1] * d; },
      (i, j, o) => { const q = i % n; o[0] = ((i === n ? P[0].s : P[q].s) + sOff) / BRUSH_TILE; o[1] = sx * col(q, j)[0] / BRUSH_TILE; },
      { closedI: true, flip: sx < 0, color: (i, j, o) => { const near = inX[i] > 0 && j < NI ? 0.55 + 0.45 * j / NI : 1; o[0] = o[1] = o[2] = grey[i] * near; } }));
    const inset = (d) => P.map((p, i) => ({ y: p.y - nor[i][0] * d, z: p.z - nor[i][1] * d, s: p.s }));
    parts.push(wall(inset(edge), (s) => sx * out(s), sx, 0.94, sOff));
    for (const g of gaps) {
      const Q = inset(inner).filter(p => p.s >= g.a - 1e-9 && p.s <= g.b + 1e-9);
      parts.push(wall(Q, (s) => sx * inside(Math.min(g.b, Math.max(g.a, s))), -sx, 0.42, sOff));
    }
  }
  // the ends of the openings that lie inside the bar: a flat wall across
  for (const g of gaps) for (const [s, way] of [[g.a, 1], [g.b, -1]]) {
    if (s <= s0 + 1e-6 || s >= s1 - 1e-6) continue;
    const at = P.filter(p => Math.abs(p.s - s) < 1e-6).sort((a, b) => a.z - b.z); if (at.length < 2) continue;
    const lo = at[0], hi = at[at.length - 1], w = g.half - g.r, l = Math.hypot(hi.y - lo.y, hi.z - lo.z), ny = way * (hi.z - lo.z) / l, nz = -way * (hi.y - lo.y) / l;
    const q = new THREE.BufferGeometry(), v = [[-w, lo], [w, lo], [w, hi], [-w, hi]];
    q.setAttribute('position', new THREE.Float32BufferAttribute(v.flatMap(([x, p]) => [x, p.y, p.z]), 3));
    q.setAttribute('normal', new THREE.Float32BufferAttribute(v.flatMap(() => [0, ny, nz]), 3));
    q.setAttribute('uv', new THREE.Float32BufferAttribute(v.flatMap(([x, p]) => [x / BRUSH_TILE, p.z / BRUSH_TILE]), 2));
    q.setAttribute('color', new THREE.Float32BufferAttribute(v.flatMap(() => [0.42, 0.42, 0.42]), 3));
    q.setIndex(way > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]);
    parts.push(q);
  }
  return parts;
}

/** Stand a piece built along +Y with its outer face +Z on the band: at (y, z), heading h, on the 12 or 6 o'clock half. */
export function place(g, at, h, side) {
  g.rotateX(h); g.translate(0, at[0], at[1]);
  if (side) g.rotateZ(Math.PI);
  return g;
}
export const triangles = (o) => { let t = 0; o.traverse(m => { if (m.isMesh) t += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; }); return Math.round(t); };
