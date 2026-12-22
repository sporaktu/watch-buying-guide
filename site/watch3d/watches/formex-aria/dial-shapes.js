// The outlines and cutting tools dial.js and hands.js share: a plate cut into fine flat cells with holes in it, a flat part
// with two sloping side facets (the markers and the hands are both made this way), and ribbons round an outline.
// Pure maths and geometry, no canvas, so it loads in node. Outlines are lists of [x, y], anticlockwise, in mm.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, arc, polyArea, insetPoly } from '../../kit/geo.js';

/** A list of triangles with a normal at every corner. uv: 'grain' puts u along y, for the brushed faces. */
export class Soup {
  constructor(tile = BRUSH_TILE) { this.P = []; this.N = []; this.U = []; this.tile = tile; }
  tri(a, b, c, na, nb = na, nc = na) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; const l = Math.hypot(...n);
    if (l < 1e-10) return;
    n = n.map(v => v / l);
    const put = (p, m) => { this.P.push(p[0], p[1], p[2]); this.N.push(m[0], m[1], m[2]); this.U.push(p[1] / this.tile, -p[0] / this.tile); };
    if (!na) na = nb = nc = n[2] < 0 ? n.map(v => -v) : n;     // no normal given: a flat face, looking up
    // the corners are put in the order that faces the way the normals point
    if (n[0] * na[0] + n[1] * na[1] + n[2] * na[2] < 0) { put(a, na); put(c, nc); put(b, nb); } else { put(a, na); put(b, nb); put(c, nc); }
  }
  quad(a, b, c, d, na, nb = na, nc = na, nd = na) { this.tri(a, b, c, na, nb, nc); this.tri(a, c, d, na, nc, nd); }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2));
    return g;
  }
}

/** The part of a polygon where a*x + b*y >= c. */
export function clip(poly, a, b, c) {
  const out = [], n = poly.length;
  for (let i = 0; i < n; i++) {
    const p = poly[i], q = poly[(i + 1) % n], dp = a * p[0] + b * p[1] - c, dq = a * q[0] + b * q[1] - c;
    if (dp >= -1e-9) out.push(p);
    if ((dp > 1e-9 && dq < -1e-9) || (dp < -1e-9 && dq > 1e-9)) { const t = dp / (dp - dq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  }
  return out;
}

/** The triangles of a flat outline with holes: [[p, q, r], ...]. */
export function triangles(outline, holes = []) {
  const v = l => l.map(p => new THREE.Vector2(p[0], p[1])), all = [...outline, ...holes.flat()];
  return THREE.ShapeUtils.triangulateShape(v(outline), holes.map(v)).map(f => f.map(i => all[i]));
}

/**
 * An outline with holes laid over a surface: cut along `wedges` straight lines from the middle and rings `step` apart.
 * at(x, y, k) gives [z, normal] there, k being the wedge the piece lies in, so a fold on a wedge's edge stays sharp.
 */
export function drape(soup, outline, holes, at, { wedges = 120, step = 0.8 } = {}) {
  const w = TAU / wedges;
  for (const t of triangles(outline, holes)) {
    if (Math.abs(polyArea(t)) < 1e-12) continue;
    for (let k = 0; k < wedges; k++) {
      const a0 = k * w, a1 = a0 + w;
      let p = clip(t, -Math.sin(a0), Math.cos(a0), 0); if (p.length < 3) continue;
      p = clip(p, Math.sin(a1), -Math.cos(a1), 0); if (p.length < 3) continue;
      const bx = Math.cos(a0 + w / 2), by = Math.sin(a0 + w / 2), s = step * Math.cos(w / 2), d = p.map(q => q[0] * bx + q[1] * by);
      const last = Math.max(...d);
      for (let i = Math.floor(Math.min(...d) / s); i * s < last - 1e-9; i++) {
        const c = clip(clip(p, bx, by, i * s), -bx, -by, -(i + 1) * s); if (c.length < 3) continue;
        const e = c.map(q => { const [z, n] = at(q[0], q[1], k); return [[q[0], q[1], z], n]; });
        for (let j = 1; j + 1 < e.length; j++) soup.tri(e[0][0], e[j][0], e[j + 1][0], e[0][1], e[j][1], e[j + 1][1]);
      }
    }
  }
}

/** For each edge of a closed outline, the outward direction at its two ends: smooth on curves, sharp where it turns more than 35 degrees. */
export function edgeNormals(poly) {
  const n = poly.length, e = poly.map((p, i) => { const q = poly[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; });
  const mix = (a, b) => { if (a[0] * b[0] + a[1] * b[1] < 0.82) return a; const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return [x / l, y / l]; };
  return e.map((a, i) => [mix(a, e[(i + n - 1) % n]), mix(a, e[(i + 1) % n])]);
}
/** An upright wall round an outline, from height z0 to z1(x, y); hole turns it to face inward. */
export function wall(soup, poly, z0, z1, hole = false) {
  const N = edgeNormals(poly), top = typeof z1 === 'function' ? z1 : () => z1, low = typeof z0 === 'function' ? z0 : () => z0, s = hole ? -1 : 1;
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length], a = [s * N[i][0][0], s * N[i][0][1], 0], b = [s * N[i][1][0], s * N[i][1][1], 0];
    soup.quad([...p, low(...p)], [...q, low(...q)], [...q, top(...q)], [...p, top(...p)], a, b, b, a);
  });
}
/**
 * A rounded slope between outlines of the same length. rows: [[outline, z(x, y), lean], ...], lean the angle in radians the
 * surface has turned from flat at that row; dir +1 leans outward, -1 into a hole.
 */
export function roll(soup, rows, dir) {
  const M = edgeNormals(rows[0][0]), n = rows[0][0].length;
  for (let k = 0; k + 1 < rows.length; k++) for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, [A, za, la] = rows[k], [B, zb, lb] = rows[k + 1];
    const nn = (m, l) => [dir * m[0] * Math.sin(l), dir * m[1] * Math.sin(l), Math.cos(l)];
    soup.quad([...A[i], za(...A[i])], [...A[j], za(...A[j])], [...B[j], zb(...B[j])], [...B[i], zb(...B[i])],
      nn(M[i][0], la), nn(M[i][1], la), nn(M[i][1], lb), nn(M[i][0], lb));
  }
}
export function flat(soup, outline, z, holes = []) { for (const [a, b, c] of triangles(outline, holes)) soup.tri([...a, z], [...b, z], [...c, z], [0, 0, 1]); }

/** A round-ended bar along y, from y0 to y1, half width w. */
export const slotShape = (y0, y1, w, n = 10) => [...arc(0, y0 + w, w, Math.PI, TAU, n), ...arc(0, y1 - w, w, 0, Math.PI, n)];

/** Rounds corner b between a and c with radius r. */
function corner(a, b, c, r, n = 4) {
  let ux = a[0] - b[0], uy = a[1] - b[1], vx = c[0] - b[0], vy = c[1] - b[1]; const lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy);
  ux /= lu; uy /= lu; vx /= lv; vy /= lv;
  const half = Math.acos(Math.max(-1, Math.min(1, ux * vx + uy * vy))) / 2, d = Math.min(r / Math.tan(half), lu * 0.48, lv * 0.48), rr = d * Math.tan(half);
  const m = Math.hypot(ux + vx, uy + vy), cx = b[0] + (ux + vx) / m * rr / Math.sin(half), cy = b[1] + (uy + vy) / m * rr / Math.sin(half);
  const s = Math.atan2(b[1] + uy * d - cy, b[0] + ux * d - cx); let da = Math.atan2(b[1] + vy * d - cy, b[0] + vx * d - cx) - s;
  if (da > Math.PI) da -= TAU; if (da < -Math.PI) da += TAU;
  return Array.from({ length: n + 1 }, (_, i) => [cx + rr * Math.cos(s + da * i / n), cy + rr * Math.sin(s + da * i / n)]);
}
/**
 * A marker or its pocket, pointing up y: a round inner end and neck of half width nw, slanted shoulders from height s0 to
 * s1, a head of half width hw with a round outer end. grow moves the whole line outward by that much.
 */
export function markerShape({ nw, hw, s0, s1, y0, y1 }, grow = 0) {
  const g = grow, m = (s1 - s0) / (hw - nw), low = m * g - g * Math.hypot(1, m), a = nw + g, b = hw + g, lo = y0 - g, hi = y1 + g;
  const right = [...corner([a, lo + a], [a, s0 + low], [b, s1 + low], Math.max(0.02, 0.07 - g)), ...corner([a, s0 + low], [b, s1 + low], [b, hi - b], 0.2 + g)];
  return [...arc(0, lo + a, a, Math.PI, TAU, 14), ...right, ...arc(0, hi - b, b, 0, Math.PI, 20), ...right.slice().reverse().map(([x, y]) => [-x, y])];
}
/** A hand from above, pointing up y: round hub of radius hub, sides from w0 at the hub to w1 at s0, shoulder to the tip's half width at s1, round tip. */
export function handShape({ hub, w1, s0, s1, tip, len }) {
  const right = [...corner([hub, 0], [w1, s0], [tip, s1], 0.14), ...corner([w1, s0], [tip, s1], [tip, len - tip], 0.06)];
  return [...arc(0, 0, hub, Math.PI, TAU, 32), ...right, ...arc(0, len - tip, tip, 0, Math.PI, 16), ...right.slice().reverse().map(([x, y]) => [-x, y])];
}

/**
 * A part with a flat strip |x| <= f along its whole length and a plane facet falling away on each side of it at `slope`.
 * slot: an opening right through; bar: a recess `sink` deep whose floor is the lume. Returns four Soups: top, facets
 * (the facets and all walls), lume, and under when asked for.
 */
export function ridged(outline, { f, z0, z1, slope, slot = null, bar = null, sink = 0.03, under = false }) {
  const top = new Soup(BRUSH_TILE / 3), facets = new Soup(), lume = new Soup(), zAt = x => z1 - slope * Math.max(0, Math.abs(x) - f);
  const strip = clip(clip(outline, -1, 0, -f), 1, 0, -f);
  flat(top, strip, z1, [slot, bar].filter(Boolean));
  const k = Math.hypot(1, slope);
  for (const s of [-1, 1]) {
    const side = clip(outline, s, 0, f); if (side.length < 3 || Math.abs(polyArea(side)) < 1e-4) continue;
    for (const t of triangles(side)) facets.tri(...t.map(p => [...p, zAt(p[0])]), [s * slope / k, 0, 1 / k]);
  }
  // the wall's top edge must bend where the flat ends, so the outline gets a point there
  const line = [];
  outline.forEach((p, i) => {
    const q = outline[(i + 1) % outline.length]; line.push(p);
    const cuts = [-f, f].map(x => (x - p[0]) / (q[0] - p[0])).filter(t => t > 1e-6 && t < 1 - 1e-6).sort((a, b) => a - b);
    for (const t of cuts) line.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
  });
  wall(facets, line, z0, zAt);
  if (slot) wall(facets, slot, z0, z1, true);
  if (bar) { wall(facets, bar, z1 - sink - 0.02, z1, true); flat(lume, bar, z1 - sink); }
  if (under) for (const [a, b, c] of triangles(outline, slot ? [slot] : [])) facets.tri([...a, z0], [...b, z0], [...c, z0], [0, 0, -1]);
  return { top, facets, lume };
}

/** Turn a finished geometry to an hour, a clone each time. */
export const turned = (g, degrees) => g.clone().rotateZ(-degrees * DEG);
/** An outline's own copy with every corner moved out by d. */
export const grown = (poly, d) => insetPoly(poly, -d);
