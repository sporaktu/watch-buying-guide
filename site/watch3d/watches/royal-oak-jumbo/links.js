// The plates and pieces the bracelet and the clasp are made of: faces gathered by finish, each with its own true normals.
// A link is its side profile pushed across the band and cut by the flanks and the two bevel planes, so every mitre is the
// real line where two faces meet. No canvas and no materials here: it runs in node.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, insetPoly, polyArea, polyNormals } from '../../kit/geo.js';

const TILE = BRUSH_TILE;
export const lerp = (a, b, t) => a + (b - a) * t;
const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

/**
 * Where a piece lies. Its own frame is x across the band, y along the chain, z out of the band; it is turned about X to
 * `heading`, set at origin (y, z), and for the 6 o'clock half (half = -1) the whole is turned half a turn about Z.
 */
export function laid(heading, [y0, z0], half = 1) {
  const c = Math.cos(heading), s = Math.sin(heading);
  return (x, y, z, w) => [half * x, half * (y * c - z * s + w * y0), y * s + z * c + w * z0];
}

/** Triangles gathered by finish. at: the placement in force; warp(x, y, z) -> z, a small reshaping before it. */
export class Pieces {
  constructor() { this.bins = {}; this.at = laid(0, [0, 0]); this.warp = null; this.inward = 0; }

  vert(bin, p, n, uv, g = 1) {
    const b = this.bins[bin] || (this.bins[bin] = { P: [], N: [], U: [], C: [], I: [] });
    const q = this.at(p[0], p[1], this.warp ? this.warp(p[0], p[1], p[2]) : p[2], 1), m = this.at(...unit(n), 0);
    b.P.push(...q); b.N.push(...m); b.U.push(uv[0] / TILE, uv[1] / TILE); b.C.push(g, g, g);
    return b.P.length / 3 - 1;
  }

  /** One triangle, wound to agree with its normals; slivers of no area are left out. */
  tri(bin, a, b, c) {
    const { P, N, I } = this.bins[bin], d = (i, j, k) => P[i * 3 + k] - P[j * 3 + k];
    const u = [d(b, a, 0), d(b, a, 1), d(b, a, 2)], v = [d(c, a, 0), d(c, a, 1), d(c, a, 2)];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (Math.hypot(...n) < 1e-9) return;
    let dot = 0;
    for (const i of [a, b, c]) dot += n[0] * N[i * 3] + n[1] * N[i * 3 + 1] + n[2] * N[i * 3 + 2];
    if (dot >= 0) I.push(a, b, c); else I.push(a, c, b);
  }

  /** A grid of points f(i, j) -> { p, n, uv, g }. */
  grid(bin, ni, nj, f) {
    const id = [];
    for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const v = f(i, j); id.push(this.vert(bin, v.p, v.n, v.uv, v.g)); }
    for (let i = 0; i < ni - 1; i++) {
      for (let j = 0; j < nj - 1; j++) {
        const a = id[i * nj + j], b = id[(i + 1) * nj + j], c = id[(i + 1) * nj + j + 1], d = id[i * nj + j + 1];
        this.tri(bin, a, b, c); this.tri(bin, a, c, d);
      }
    }
  }

  /** A flat face: a loop of points with one normal, and holes. uv(p) in mm, g a number or g(p). */
  face(bin, loop, n, uv, { g = 1, holes = [] } = {}) {
    const k = [0, 1, 2].reduce((m, i) => (Math.abs(n[i]) > Math.abs(n[m]) ? i : m), 0), [a, b] = [0, 1, 2].filter(i => i !== k);
    const flat = l => l.map(p => new THREE.Vector2(p[a], p[b]));
    const all = [loop, ...holes].flat(), id = all.map(p => this.vert(bin, p, n, uv(p), typeof g === 'function' ? g(p) : g));
    for (const f of THREE.ShapeUtils.triangulateShape(flat(loop), holes.map(flat))) this.tri(bin, id[f[0]], id[f[1]], id[f[2]]);
  }

  /** One geometry for each finish; every one has position, normal and uv, and those in `shaded` a grey vertex colour too. */
  geometries(shaded = ['polished']) {
    const out = {};
    for (const [name, b] of Object.entries(this.bins)) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(b.N, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.U, 2));
      if (shaded.includes(name)) g.setAttribute('color', new THREE.Float32BufferAttribute(b.C, 3));
      g.setIndex(b.I);
      out[name] = g;
    }
    return out;
  }
}

/** Meshes for the gathered geometries, one a finish. */
export function meshes(group, pieces, mats, name) {
  for (const [k, g] of Object.entries(pieces.geometries())) {
    const m = new THREE.Mesh(g, mats[k]);
    m.name = `${name}-${k}`; m.castShadow = m.receiveShadow = true;
    group.add(m);
  }
}

/**
 * The side profile of a plate from yA to yB, h half its thickness: a closed run of [y, z, ny, nz, section], anticlockwise
 * seen from +X from the bottom of end A's face: ... rA, rB the rounds at the outer face, ri those at the wrist face.
 * cuts: heights at which there must be a point.
 */
export function plateProfile({ yA, yB, h, rA, rB, ri, cuts = [], n = 6 }) {
  const out = [];
  const line = (name, a, b, nor) => {
    const zs = cuts.filter(z => (z - a[1]) * (z - b[1]) < -1e-9).sort((p, q) => (b[1] > a[1] ? p - q : q - p));
    for (const [y, z] of [a, ...zs.map(z => [a[0], z]), b]) out.push([y, z, ...nor, name]);
  };
  const round = (name, cy, cz, r, a0, a1) => {
    const as = []; for (let i = 0; i <= n; i++) as.push(a0 + (a1 - a0) * i / n);
    for (const z of cuts) {
      const s = (z - cz) / r;
      if (Math.abs(s) >= 1) continue;
      for (const a of [Math.asin(s), Math.PI - Math.asin(s), -Math.PI - Math.asin(s)]) if (a > Math.min(a0, a1) + 1e-6 && a < Math.max(a0, a1) - 1e-6) as.push(a);
    }
    as.sort((p, q) => q - p);
    for (const a of as) out.push([cy + r * Math.cos(a), cz + r * Math.sin(a), Math.cos(a), Math.sin(a), name]);
  };
  // clockwise from the bottom of end A, turned round at the end
  line('endA', [yA, -h + ri], [yA, h - rA], [-1, 0]);
  round('roundA', yA + rA, h - rA, rA, Math.PI, Math.PI / 2);
  line('top', [yA + rA, h], [yB - rB, h], [0, 1]);
  round('roundB', yB - rB, h - rB, rB, Math.PI / 2, 0);
  line('endB', [yB, h - rB], [yB, -h + ri], [1, 0]);
  round('innerB', yB - ri, -h + ri, ri, 0, -Math.PI / 2);
  line('under', [yB - ri, -h], [yA + ri, -h], [0, -1]);
  round('innerA', yA + ri, -h + ri, ri, -Math.PI / 2, -Math.PI);
  return out;
}

const same = (p, q) => Math.abs(p[0] - q[0]) < 1e-9 && Math.abs(p[1] - q[1]) < 1e-9;
/** The profile as a bare polygon [y, z], for the checks. */
export const bare = (prof) => prof.filter((p, i) => !same(p, prof[(i + 1) % prof.length])).map(p => [p[0], p[1]]);

/** How far a notch goes in from the line y = 0 of its joint, at x: deepest in the middle when its end is an arc. */
const notchAt = (nt, x) => nt.depth - (nt.arc ? nt.arc - Math.sqrt(nt.arc ** 2 - (x - nt.x) ** 2) : 0);

/**
 * One plate of the band in its own frame: brushed top, wrist face and flanks, polished side bevels and rounded ends.
 *   yA, yB, h, rA, rB, ri   its side profile
 *   half(y)      half its width; must be a straight line, or the bevels are not flat
 *   bevel, drop  width and height of the side bevels; ease: a fine polished edge at the wrist face
 *   notchA, notchB  cut-outs at the two ends, right through: { x, w, depth (from y = 0, or for B from y = length), arc }
 *   length       from joint to joint; s: distance of y = 0 along the chain, for the grain; off: shifts the grain
 *   pins         [{ y, r, slot }] pin ends in both flanks, slot the angle of its slot or null
 */
export function plate(K, o) {
  const { h, half, bevel, drop, ease = 0.08, length, s = 0, off = 0, notchA = [], notchB = [], pins = [] } = o;
  const zHi = h - drop, zLo = -h + ease, prof = plateProfile({ ...o, cuts: [zHi, zLo] });
  const X = (y, z) => half(y) - (z > zHi ? bevel * (z - zHi) / drop : z < zLo ? zLo - z : 0);
  const along = (p) => [s + p[1], p[0] + off], over = (p) => [p[2] + off, s + p[1]];
  const deep = (z, low) => low + (1 - low) * (z / h) ** 2;
  const NA = [...notchA].sort((a, b) => a.x - b.x), NB = [...notchB].sort((a, b) => a.x - b.x);
  const yIn = (nt, x, end) => (end === 'A' ? notchAt(nt, x) : length - notchAt(nt, x));
  const arcOf = (nt, end) => {
    const m = nt.arc ? 10 : 1;
    return Array.from({ length: m + 1 }, (_, i) => { const x = nt.x + nt.w * (i / m - 0.5); return [x, yIn(nt, x, end)]; });
  };

  // the skin: every section of the profile across the band, between the notches at its end
  const secs = {};
  for (const p of prof) (secs[p[4]] || (secs[p[4]] = [])).push(p);
  for (const [name, pts] of Object.entries(secs)) {
    if (name === 'top' || name === 'under') continue;
    const xs = (name.endsWith('A') ? NA : NB).flatMap(n => [n.x - n.w / 2, n.x + n.w / 2]);
    for (let j = 0; j <= xs.length; j += 2) {
      K.grid('polished', pts.length, 2, (i, e) => {
        const [y, z, ny, nz] = pts[i], x = e ? (j < xs.length ? xs[j] : X(y, z)) : (j ? xs[j - 1] : -X(y, z));
        return { p: [x, y, z], n: [0, ny, nz], uv: [y, x], g: deep(z, 0.4) };
      });
    }
  }
  for (const [name, z] of [['top', h], ['under', -h]]) {
    const ys = secs[name].map(p => p[0]), y0 = Math.min(...ys), y1 = Math.max(...ys), loop = [[-X(y0, z), y0]];
    for (const n of NA) loop.push([n.x - n.w / 2, y0], ...arcOf(n, 'A'), [n.x + n.w / 2, y0]);
    loop.push([X(y0, z), y0], [X(y1, z), y1]);
    for (const n of [...NB].reverse()) loop.push([n.x + n.w / 2, y1], ...arcOf(n, 'B').reverse(), [n.x - n.w / 2, y1]);
    loop.push([-X(y1, z), y1]);
    K.face('brushed', loop.map(([x, y]) => [x, y, z]), [0, 0, Math.sign(z)], along);
  }

  // the two sides: bevel, flank and the fine edge below it, each one flat
  const run = (from, to) => { // the points of the closed profile from index a on to b
    const out = []; for (let i = from; ; i = (i + 1) % prof.length) { if (!out.length || !same(out[out.length - 1], prof[i])) out.push(prof[i]); if (i === to) return out; }
  };
  const find = (z, end) => prof.findIndex(p => Math.abs(p[1] - z) < 1e-6 && (end === 'A' ? p[0] < length / 2 : p[0] > length / 2));
  const m = (half(length) - half(0)) / length;
  for (const side of [1, -1]) {
    const lift = (pts) => pts.map(([y, z]) => [side * X(y, z), y, z]);
    K.face('polished', lift(run(find(zHi, 'A'), find(zHi, 'B'))), [side, -m, bevel / drop], along);
    K.face('polished', lift(run(find(zLo, 'B'), find(zLo, 'A'))), [side, -m, -1], along);
    const ring = (pin, r, x) => Array.from({ length: 24 }, (_, i) => {
      const a = i * Math.PI / 12, y = pin.y + r * Math.cos(a);
      return [side * (x === null ? half(y) : x), y, r * Math.sin(a)];
    });
    K.face('brushed', lift([...run(find(zHi, 'B'), find(zLo, 'B')), ...run(find(zLo, 'A'), find(zHi, 'A'))]), [side, -m, 0], over,
      { holes: pins.map(pin => ring(pin, pin.r, null)) });
    for (const pin of pins) pinEnd(K, side, half(pin.y), pin.y, 0, pin.r, pin.slot, ring(pin, pin.r, null));
  }

  // the notches' walls
  for (const [end, list] of [['A', NA], ['B', NB]]) {
    for (const nt of list) {
      const arc = arcOf(nt, end);
      K.grid('polished', arc.length, 3, (i, j) => {
        const [x, y] = arc[i], z = h * (1 - j), t = nt.arc ? (x - nt.x) / nt.arc : 0, d = end === 'A' ? -1 : 1;
        return { p: [x, y, z], n: [-t, d * Math.sqrt(1 - t * t), 0], uv: [z, x], g: deep(z, 0.12) * 0.7 };
      });
      const ends = end === 'A' ? ['innerA', 'endA', 'roundA'] : ['roundB', 'endB', 'innerB'];
      const edge = ends.flatMap(n => secs[n]).filter((p, i, a) => !i || !same(p, a[i - 1]));
      for (const [x, d] of [[nt.x - nt.w / 2, 1], [nt.x + nt.w / 2, -1]]) {
        const y = yIn(nt, x, end), zs = end === 'A' ? [h, -h] : [-h, h];
        K.face('polished', [...edge.map(p => [x, p[0], p[1]]), ...zs.map(z => [x, y, z])], [d, 0, 0], p => [p[1], p[2]], { g: p => deep(p[2], 0.15) * 0.6 });
      }
    }
  }
  return prof;
}

/** The end of a pin a little inside its hole in a face that looks to +-X. rim: the hole's edge on that face. */
export function pinEnd(K, side, x, y, z, r, slot, rim = null, sink = 0.1) {
  const at = (rr, a, xx) => [side * xx, y + rr * Math.cos(a), z + rr * Math.sin(a)], n = 24, seg = i => i * 2 * Math.PI / n;
  K.grid('polished', n + 1, 2, (i, j) => {
    const a = seg(i), e = rim ? rim[i % n] : at(r, a, x);
    return { p: j ? at(r, a, x - sink - 0.1) : e, n: [0, -Math.cos(a), -Math.sin(a)], uv: [0, 0], g: j ? 0.12 : 0.3 };
  });
  // a dark ring, then a softly domed head
  K.grid('dark', n + 1, 2, (i, j) => ({ p: at(j ? r : r * 0.7, seg(i), x - sink - 0.08), n: [side, 0, 0], uv: [0, 0] }));
  K.grid('polished', 4, n + 1, (i, j) => {
    const rr = r * 0.86 * i / 3, t = 0.55 * (i / 3) ** 2, a = seg(j);
    return { p: at(rr, a, x - sink + 0.04 * (1 - (i / 3) ** 2)), n: [side * Math.cos(t), Math.sin(t) * Math.cos(a), Math.sin(t) * Math.sin(a)], uv: [0, 0], g: 0.9 };
  });
  if (slot !== null && slot !== undefined) {
    const c = Math.cos(slot), s = Math.sin(slot), L = r * 0.84, w = r * 0.13;
    K.face('dark', [[-L, -w], [L, -w], [L, w], [-L, w]].map(([a, b]) => [side * (x - sink + 0.06), y + a * c - b * s, z + a * s + b * c]), [side, 0, 0], () => [0, 0]);
  }
}

/** A box or a rod end to end of dark stuff, to stop the light behind a gap. */
export function darkBox(K, x0, x1, y0, y1, z0, z1) {
  const c = [[x0, x1], [y0, y1], [z0, z1]];
  for (let a = 0; a < 3; a++) {
    for (const e of [0, 1]) {
      const b = (a + 1) % 3, d = (a + 2) % 3, n = [0, 0, 0]; n[a] = e ? 1 : -1;
      K.face('dark', [[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]) => { const p = []; p[a] = c[a][e]; p[b] = c[b][i]; p[d] = c[d][j]; return p; }), n, () => [0, 0]);
    }
  }
}
export function rod(K, bin, x0, x1, y, z, r, { n = 20, g = 1, caps = true } = {}) {
  const at = (x, i) => [x, y + r * Math.cos(i * 2 * Math.PI / n), z + r * Math.sin(i * 2 * Math.PI / n)];
  K.grid(bin, n + 1, 2, (i, j) => ({ p: at(j ? x1 : x0, i), n: [0, Math.cos(i * 2 * Math.PI / n), Math.sin(i * 2 * Math.PI / n)], uv: [i * r * 2 * Math.PI / n, j ? x1 : x0], g }));
  if (caps) for (const [x, d] of [[x0, -1], [x1, 1]]) K.face(bin, Array.from({ length: n }, (_, i) => at(x, i)), [d, 0, 0], p => [p[1], p[2]], { g });
}

/**
 * A stud: a plate w wide about x, turned about its pin at y = 0, its ends round about the pin and arcs seen from above.
 *   h     half its thickness
 *   endA, endB  [half length on top, at mid thickness] towards -y and +y
 *   arc   radius of the ends seen from above
 *   bend(y) -> [dz, slope]: how its two faces bow to follow the links it joins
 */
export function stud(K, { x, w, h, endA, endB, arc, bend, s = 0, off = 0, ease = 0.05 }) {
  const M = 10, R = 8, V = 8, xi = w / 2 - ease;
  const xs = [-w / 2, ...Array.from({ length: M + 1 }, (_, i) => xi * (2 * i / M - 1)), w / 2];
  const sag = (u) => arc - Math.sqrt(arc * arc - u * u), reach = (e, z) => lerp(e[1], e[0], (z / h) ** 2);
  const yAt = (d, u, z) => d * (reach(d < 0 ? endA : endB, z) - sag(u));
  const put = (u, y, z, n, uv, g) => { const [dz, m] = bend(y); return { p: [x + u, y, z + dz], n: [n[0], n[1] - m * n[2], n[2]], uv, g }; };
  for (const d of [1, -1]) {
    K.grid('brushed', V + 1, M + 1, (i, j) => { // top and wrist face
      const u = xs[j + 1], y = lerp(yAt(-1, u, h), yAt(1, u, h), i / V);
      return put(u, y, d * h, [0, 0, d], [s + y, x + u + off]);
    });
    K.grid('polished', R + 1, xs.length, (i, j) => { // the rounded ends
      const u = xs[j], hh = j === 0 || j === xs.length - 1 ? h - ease : h, z = hh * (1 - 2 * i / R), e = d < 0 ? endA : endB;
      const n = [d * 0 + u / Math.sqrt(arc * arc - u * u), d, 2 * (e[1] - e[0]) * z / (h * h)];
      return put(u, yAt(d, u, z), z, unit(n), [z, u], 0.4 + 0.6 * (z / h) ** 2);
    });
    K.grid('polished', R + 1, V + 1, (i, j) => { // the long sides
      const z = (h - ease) * (1 - 2 * i / R), u = d * w / 2, y = lerp(yAt(-1, u, z), yAt(1, u, z), j / V);
      return put(u, y, z, [d, 0, 0], [y, z], 0.35 + 0.3 * (z / h) ** 2);
    });
    for (const e of [1, -1]) {
      K.grid('polished', 2, V + 1, (i, j) => { // their fine edges
        const u = d * (i ? w / 2 : xi), z = e * (i ? h - ease : h), y = lerp(yAt(-1, u, z), yAt(1, u, z), j / V);
        return put(u, y, z, [d, 0, e], [y, z], 0.8);
      });
    }
  }
}

/**
 * A flat piece standing on z: outline [x, y] anticlockwise, walls from z0, then `edge`, a list of [inset, z] steps up to
 * its face. round: the outline and the steps are curves, shaded smoothly; otherwise every facet is flat. holes: [x, y] loops
 * cut in the face, `sink` deep, with a floor of finish `floor` (a hole's own islands are given in `islands`).
 */
export function slab(K, { outline, z0, edge, round = false, bin = 'brushed', side = 'polished', g = 1, uv = p => [p[1], p[0]], under = null }) {
  const poly = polyArea(outline) < 0 ? [...outline].reverse() : outline, n = poly.length, nor = polyNormals(poly);
  const steps = [[0, z0], ...edge].map(([d, z]) => ({ z, d, pts: d ? insetPoly(poly, d) : poly }));
  for (let i = 1; i < steps.length; i++) {
    const a = steps[i - 1], b = steps[i], tilt = (k) => { // the slope of a step's face, or between two of them
      const f = (q, r) => { const dd = r.d - q.d, dz = r.z - q.z, l = Math.hypot(dd, dz) || 1; return [dz / l, dd / l]; };
      if (!round || i === 1) return f(a, b);
      const q = steps[k - 1], r = steps[k + 1];
      const u = q && k > 1 ? f(q, steps[k]) : [1, 0], v = r ? f(steps[k], r) : [0, 1];
      return [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2];
    };
    let run = 0;
    for (let j = 0; j < n; j++) {
      const j2 = (j + 1) % n, ex = poly[j2][0] - poly[j][0], ey = poly[j2][1] - poly[j][1], l = Math.hypot(ex, ey) || 1, flat = [ey / l, -ex / l];
      K.grid(side, 2, 2, (e, t) => {
        const st = e ? b : a, q = t ? j2 : j, w = round ? nor[q] : flat, [c, sn] = tilt(e ? i : i - 1);
        return { p: [st.pts[q][0], st.pts[q][1], st.z], n: [w[0] * c, w[1] * c, sn], uv: [run + t * l, st.z + st.d], g };
      });
      run += l;
    }
  }
  const last = steps[steps.length - 1];
  if (bin) K.face(bin, last.pts.map(p => [p[0], p[1], last.z]), [0, 0, 1], uv, { g });
  if (under) K.face(under, poly.map(p => [p[0], p[1], z0]), [0, 0, -1], uv, { g });
  return last.pts;
}

/** Walls round a loop cut into a face, from z1 down to z0; out: 1 when the metal is inside the loop, -1 when outside it. */
export function walls(K, loop, z0, z1, out, g = 0.5, bin = 'polished') {
  const ccw = polyArea(loop) > 0 ? 1 : -1;
  for (let j = 0; j < loop.length; j++) {
    const a = loop[j], b = loop[(j + 1) % loop.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 1e-9) continue;
    const n = [ccw * out * (b[1] - a[1]) / l, -ccw * out * (b[0] - a[0]) / l, 0];
    K.grid(bin, 2, 2, (e, t) => { const p = t ? b : a; return { p: [p[0], p[1], e ? z1 : z0], n, uv: [p[1], p[0]], g: e ? g : g * 0.6 }; });
  }
}

/**
 * A side profile pushed across the band from x0 to x1. runs: lists of [y, z], end to end anticlockwise seen from +X; each
 * is one smooth curve. ease: a fine polished edge along both sides.
 */
export function pushed(K, runs, x0, x1, { bin = 'brushed', cap = 'brushed', ease = 0.08, off = 0, holes = [] } = {}) {
  const contour = [];
  for (const run of runs) {
    const nor = run.map((p, i) => {
      const a = run[Math.max(0, i - 1)], b = run[Math.min(run.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
    });
    let len = 0;
    const at = run.map((p, i) => (len += i ? Math.hypot(p[0] - run[i - 1][0], p[1] - run[i - 1][1]) : 0));
    K.grid(bin, run.length, 2, (i, j) => ({ p: [j ? x1 - ease : x0 + ease, ...run[i]], n: [0, ...nor[i]], uv: [at[i], (j ? x1 : x0) + off] }));
    const inn = run.map((p, i) => [p[0] - nor[i][0] * ease, p[1] - nor[i][1] * ease]);
    for (const [xa, xb, d] of [[x0 + ease, x0, -1], [x1 - ease, x1, 1]]) {
      K.grid('polished', run.length, 2, (i, j) => ({ p: j ? [xb, ...inn[i]] : [xa, ...run[i]], n: [d, ...nor[i]], uv: [at[i], 0], g: 0.9 }));
    }
    contour.push(...inn);
  }
  const loop = contour.filter((p, i) => { const q = contour[(i + 1) % contour.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6; });
  for (const [x, d] of [[x0, -1], [x1, 1]]) K.face(cap, loop.map(p => [x, ...p]), [d, 0, 0], p => [p[1], p[2] + off], { holes: holes.map(h => h.map(p => [x, ...p])) });
}
