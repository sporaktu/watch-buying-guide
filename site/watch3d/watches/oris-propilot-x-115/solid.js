// Two builders for this watch's own shapes, used by case, bezel, back and bracelet:
//   solid   a body with flat faces, given as the planes that bound it, every edge broken by a narrow rounded bevel
//   ribbed  a surface of revolution cut by leaning grooves (bezel, crown, flange, back ring): flat ribs, their edges, the grooves
// Faces and edges come back apart, so the faces take the brushed metal and the edges the bright one.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, TAU } from '../../kit/geo.js';

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export function geometry({ P, N, U }) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  return g;
}

/** The plane through three points, facing away from `inside`. opts are carried along (tag, grain, sharp). */
export function planeOf(a, b, c, inside, opts = {}) {
  let n = unit(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]));
  if (dot(n, inside) > dot(n, a)) n = n.map(v => -v);
  return { n, d: dot(n, a), ...opts };
}
export const plane = (n, d, opts = {}) => { const u = unit(n); return { n: u, d, ...opts }; };

/** The part of a polygon where n . p <= d; each point keeps the number of the plane that cut the side starting at it. */
function clip(poly, { n, d }, id) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], da = dot(n, a.p) - d, db = dot(n, b.p) - d;
    if (da <= 1e-7) out.push(a);
    if ((da <= 1e-7) !== (db <= 1e-7)) {
      const t = da / (da - db), p = [0, 1, 2].map(k => a.p[k] + (b.p[k] - a.p[k]) * t);
      out.push({ p, side: da <= 1e-7 ? id : a.side });
    }
  }
  return out;
}
function faceOf(planes, i) {
  const { n, d } = planes[i], u = unit(cross(Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], n)), v = cross(n, u), o = n.map(k => k * d), S = 90;
  let poly = [[-S, -S], [S, -S], [S, S], [-S, S]].map(([s, t]) => ({ p: [0, 1, 2].map(k => o[k] + u[k] * s + v[k] * t), side: -1 }));
  for (let j = 0; j < planes.length && poly.length; j++) if (j !== i) poly = clip(poly, planes[j], j);
  return poly;
}

/**
 * planes: { n, d, grain?, hide?, sharp? } the body is where every n . p <= d. grain: the direction the brushing runs
 * (default: level, across the face). hide: a face inside another part, not drawn. sharp: no bevel on its edges.
 * cuts: lists of further planes, one list per piece; the body is drawn once per list, cut by it, with no bevel or face on
 * those planes unless a plane there has show set (it is then drawn, for the inside wall of a round recess).
 * belly: how far, in radians, a face's normals lean outward at its far corners. A brushed facet is never quite flat, so a
 * sheen runs across it; a true plane would show one single tone.
 */
export function solid(planes, { bevel = 0.1, cuts = [[]], belly = 0.055 } = {}) {
  const F = { P: [], N: [], U: [] }, E = { P: [], N: [], U: [] }, all = [...planes];
  if (bevel > 0) planes.forEach((a, i) => {
    for (const { side: j } of faceOf(planes, i)) {
      if (j <= i || a.hide || planes[j].hide || a.sharp || planes[j].sharp) continue;
      const b = planes[j], c = dot(a.n, b.n); if (c > 0.996) continue;
      const m = unit([0, 1, 2].map(k => a.n[k] + b.n[k])), half = Math.sqrt((1 + c) / 2);   // cos of half the turn
      const edge = [0, 1, 2].map(k => (a.n[k] * (a.d - c * b.d) + b.n[k] * (b.d - c * a.d)) / (1 - c * c));   // a point on the edge
      all.push({ n: m, d: dot(m, edge) - bevel / 2 * Math.sqrt(1 - half * half) / half, between: [i, j] });
    }
  });
  const centre = (q) => [0, 1, 2].map(k => q.reduce((s, v) => s + v.p[k], 0) / q.length);
  const whole = all.map((f, i) => {   // of the uncut face: pieces of one face share one sheen
    const q = f.hide || f.between ? [] : faceOf(all, i); if (q.length < 3) return null;
    const mid = centre(q), far = Math.max(...q.map(v => Math.hypot(...v.p.map((c, k) => c - mid[k])))); return { mid, lean: belly * Math.min(1, far / 5) / far };
  });
  for (const cut of cuts) {
    const L = [...all, ...cut.map(c => ({ hide: !c.show, sharp: true, ...c }))];
    L.forEach((f, i) => {
      if (f.hide) return;
      const poly = faceOf(L, i); if (poly.length < 3) return;
      const O = f.between ? E : F, g = f.grain ? unit(f.grain) : unit(cross([0, 0, 1], f.n)), u = unit(g.map((v, k) => v - dot(g, f.n) * f.n[k])), v = cross(f.n, u);
      const mid = centre(poly), w0 = whole[i];
      const normal = (p) => {
        if (!f.between) return w0 ? unit(f.n.map((v, k) => v + (p[k] - w0.mid[k]) * w0.lean)) : f.n;
        const [a, b] = f.between.map(k => all[k]), da = a.d - dot(a.n, p), db = b.d - dot(b.n, p), t = da / (da + db || 1), w = 0.12 + 0.76 * t;
        return unit([0, 1, 2].map(k => a.n[k] * (1 - w) + b.n[k] * w));
      };
      const fan = f.between ? poly.slice(1, -1).map((q, k) => [poly[0], q, poly[k + 2]]) : poly.map((q, k) => [{ p: mid }, q, poly[(k + 1) % poly.length]]);
      for (const t of fan) for (const { p } of t) { O.P.push(...p); O.N.push(...normal(p)); O.U.push(dot(p, u) / BRUSH_TILE, dot(p, v) / BRUSH_TILE); }
    });
  }
  return { face: geometry(F), edge: geometry(E) };
}

/**
 * profile: points [r, z] listed anticlockwise as for lathe(). n grooves, each `share` of the pitch wide and `depth` deep, leaning
 * by `lean` radians from the profile's first point to its last; `at` is the angle of the first groove at the first point.
 * bevel: width of the ribs' bright edges. facet: every rib is flat across, not round. from, to: where on the profile the
 * grooves begin and end (0 to 1); outside that the ribs join up. Returns { rib, edge, groove }.
 */
export function ribbed(profile, { n, share = 0.25, depth = 0.2, lean = 0, at = 0, bevel = 0.03, facet = false, across = 2, from = 0, to = 1 }) {
  const R = { P: [], N: [], U: [] }, E = { P: [], N: [], U: [] }, G = { P: [], N: [], U: [] }, pitch = TAU / n;
  const len = [0]; for (let i = 1; i < profile.length; i++) len.push(len[i - 1] + Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]));
  const L = len.at(-1), point = (t) => { const s = t * L; let i = 1; while (i < profile.length - 1 && s > len[i]) i++; const a = profile[i - 1], b = profile[i], f = (s - len[i - 1]) / (len[i] - len[i - 1]); return { r: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, m: unit([b[1] - a[1], a[0] - b[0], 0]) }; };
  // stations along the profile; a corner of it is two stations at one place, so every flat keeps its own normal
  const st = []; for (let i = 1; i < profile.length; i++) for (const t of [len[i - 1] / L, len[i] / L, ...[from, to].filter(v => v > len[i - 1] / L + 1e-6 && v < len[i] / L - 1e-6)].sort((a, b) => a - b)) st.push({ t, seg: i });
  const at3 = (r, z, a) => [r * Math.cos(a), r * Math.sin(a), z];
  const quad = (O, q) => { for (const k of [0, 1, 2, 0, 2, 3]) { O.P.push(...q[k].p); O.N.push(...q[k].n); O.U.push(...q[k].u); } };
  const vert = (t, seg, a, down, side, mid) => {      // a: angle on the ring; down: how deep; side: lean of the normal round the ring; mid: the rib's middle
    const A = profile[seg - 1], B = profile[seg], m = unit([B[1] - A[1], A[0] - B[0], 0]), q = point(t), f = facet && mid != null ? Math.cos(pitch / 2) / Math.cos(a - mid) * 1 : 1;
    const r = (q.r) * f - m[0] * down, z = q.z - m[1] * down, na = facet && mid != null ? mid : a, c = Math.sqrt(1 - side * side);
    const nn = [m[0] * c * Math.cos(na) - side * Math.sin(na), m[0] * c * Math.sin(na) + side * Math.cos(na), m[1] * c];
    return { p: at3(r, z, a), n: nn, u: [a * q.r / BRUSH_TILE, t * L / BRUSH_TILE] };
  };
  for (let k = 0; k < n; k++) for (let s = 0; s + 1 < st.length; s++) {
    const a = st[s], b = st[s + 1]; if (a.seg !== b.seg || b.t - a.t < 1e-9) continue;
    const mids = (a.t + b.t) / 2, cut = mids > from && mids < to, w = cut ? share * pitch / 2 : 0;
    const base = (t) => at + k * pitch + lean * t, bev = (t) => bevel / point(t).r, seg = a.seg;
    const on = (t, off, down, side, mid = true) => vert(t, seg, base(t) + off, down, side, mid ? base(t) + pitch / 2 : null);
    const lo = (t) => w + (cut ? bev(t) : 0), hi = (t) => pitch - lo(t);
    for (let i = 0; i < across; i++) { const f = (t, i) => lo(t) + (hi(t) - lo(t)) * i / across; quad(R, [on(a.t, f(a.t, i), 0, 0), on(a.t, f(a.t, i + 1), 0, 0), on(b.t, f(b.t, i + 1), 0, 0), on(b.t, f(b.t, i), 0, 0)]); }
    if (!cut) continue;
    // the two bright edges of the rib, then the groove's walls and floor
    quad(E, [on(a.t, w, bevel, -0.85), on(a.t, lo(a.t), 0, -0.3), on(b.t, lo(b.t), 0, -0.3), on(b.t, w, bevel, -0.85)]);
    quad(E, [on(a.t, hi(a.t), 0, 0.3), on(a.t, pitch - w, bevel, 0.85), on(b.t, pitch - w, bevel, 0.85), on(b.t, hi(b.t), 0, 0.3)]);
    quad(G, [on(a.t, w, depth, -1), on(a.t, w, bevel, -1), on(b.t, w, bevel, -1), on(b.t, w, depth, -1)]);
    quad(G, [on(a.t, pitch - w, bevel, 1), on(a.t, pitch - w, depth, 1), on(b.t, pitch - w, depth, 1), on(b.t, pitch - w, bevel, 1)]);
    quad(G, [on(a.t, -w, depth, 0, false), on(a.t, w, depth, 0, false), on(b.t, w, depth, 0, false), on(b.t, -w, depth, 0, false)]);
    for (const [t, sign] of [[a.t, -1], [b.t, 1]]) if ((sign < 0 && Math.abs(t - from) < 1e-9 && from > 0) || (sign > 0 && Math.abs(t - to) < 1e-9 && to < 1)) {   // the groove's end wall
      const A = profile[seg - 1], B = profile[seg], d = unit([B[0] - A[0], B[1] - A[1], 0]), N = (o) => { const f = base(t) + o; return [-sign * d[0] * Math.cos(f), -sign * d[0] * Math.sin(f), -sign * d[1]]; };
      const q = [on(t, -w, depth, 0, false), on(t, w, depth, 0, false), on(t, w, 0, 0, false), on(t, -w, 0, 0, false)]; q.forEach((v, i) => { v.n = N(i === 1 || i === 2 ? w : -w); }); quad(G, sign > 0 ? q : q.reverse());
    }
  }
  return { rib: geometry(R), edge: geometry(E), groove: geometry(G) };
}
