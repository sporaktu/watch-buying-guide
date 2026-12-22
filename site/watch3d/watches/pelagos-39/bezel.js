// Everything above the case top of the Tudor Pelagos 39: the satin titanium ring with its 128 notches, the black satin
// ceramic insert with its scale in lume, and the flat crystal with the ring that seals it. Millimetres; +Z faces the
// viewer, 12 o'clock is +Y. Sizes come from dims.js; the notches' shape was read off the side view and the straightened
// front view, the numerals off the same front view with each one turned upright.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, lathe } from '../../kit/geo.js';
import { D, SCALE, insertZ } from './dims.js';

const PITCH = TAU / D.bezelTeeth;

// The notches. NOT IN DIMS: their width (0.8 of the 0.975 pitch), the chamfer they run out through, and their foot.
const NOTCH = {
  half: 0.39,           // half the opening at bezelR, mm along the edge: the lands between are 0.2 wide
  rootR: 0.1,           // radius of the rounded floor
  shelf: 0.1,           // the foot falls this much from the floor out to the skirt...
  scallop: 0.3,         // ...and is a round scallop, this much lower in the middle than at the sides
};
const CHAMFER = { r: 19.17, z: D.bezelTop - 0.45 };   // the top chamfer: from bezelR at z up to r at bezelTop
// NOT IN DIMS: the insert ends 0.07 short of the rim, which is the thin black line round it in every photograph.
const INSERT_EDGE = D.insertR1 - 0.07;
const PROUD = 0.03, PLATE_EDGE = 0.014;               // the scale's height over the ceramic, and its softened edge
// NOT IN DIMS: numerals. dims gives digit 1.45 and pair 3.4; turned upright on flat-26.jpg (125 px/mm) the digits
// measure 1.50 to 1.54 and the pairs 3.26 to 3.36.
const DIGIT = 1.5, PAIR = 3.31;

const LIP_Z = 9.15;                 // the dark step between the insert's inner edge and the crystal
const GLASS = { face: 0.035, inner: 0.35, bevel: 0.06, corner: 0.6 };      // how strongly each layer of the crystal reflects

// ---------------------------------------------------------------------------------------------
// geometry

/** Gathers faces with a normal, a surface coordinate and a shade at each corner, turned to face along their normals. */
function faces() {
  const P = [], N = [], U = [], C = [];
  const tri = (a, b, c) => {
    const e = [0, 1, 2].map(i => b.p[i] - a.p[i]), f = [0, 1, 2].map(i => c.p[i] - a.p[i]);
    const g = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    if (Math.hypot(...g) < 1e-9) return;
    const s = [0, 1, 2].map(i => a.n[i] + b.n[i] + c.n[i]);
    for (const v of g[0] * s[0] + g[1] * s[1] + g[2] * s[2] < 0 ? [a, c, b] : [a, b, c]) {
      P.push(...v.p); N.push(...v.n); U.push(...(v.uv || [0, 0])); C.push(v.ao ?? 1, v.ao ?? 1, v.ao ?? 1);
    }
  };
  return {
    tri,
    quad(a, b, c, d) { tri(a, b, c); tri(a, c, d); },
    geo(shaded) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      if (shaded) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      return g;
    },
  };
}

/**
 * Half of a notch's section, from the land's edge to the middle of the floor: [s, r, ns, nr], s in mm along the edge at
 * bezelR, the normal pointing out of the metal on the +s side.
 */
function notchSide() {
  const { half, rootR } = NOTCH, cy = D.bezelRootR + rootR, top = D.bezelR;
  // The straight wall touches the floor's circle and passes the opening's edge: found from the tangent's angle.
  const dx = half, dy = top - cy, far = Math.hypot(dx, dy), a = Math.atan2(dy, dx) - Math.acos(rootR / far);   // direction from the circle's middle to the touch point
  const n = [-Math.cos(a), -Math.sin(a)], foot = [rootR * Math.cos(a), cy + rootR * Math.sin(a)];
  const along = [half - foot[0], top - foot[1]], len = Math.hypot(...along), dir = along.map(v => v / len);
  const lip = 0.06, on = t => [half - dir[0] * t, top - dir[1] * t], q = [n[0] * 0.75, n[1] * 0.75 + 0.6], ql = Math.hypot(...q);
  const out = [[half + 0.02, top, 0, 1], [...on(0.012), q[0] / ql, q[1] / ql], [...on(lip), ...n], [...on(len * 0.5), ...n], [...foot, ...n]];
  for (let k = 1; k <= 4; k++) {
    const t = a + (-Math.PI / 2 - a) * k / 4;
    out.push([rootR * Math.cos(t), cy + rootR * Math.sin(t), -Math.cos(t), -Math.sin(t)]);
  }
  return out;
}

/** The titanium ring as one mesh: skirt, notches, lands, chamfer and rim, creased only where the metal is. */
function ring() {
  const f = faces(), side = notchSide(), R = D.bezelR, laps = Math.round(TAU * R / BRUSH_TILE);
  const zs = D.bezelZ0 + D.bezelSkirt, slope = [R - CHAMFER.r, D.bezelTop - CHAMFER.z], sl = Math.hypot(...slope);
  const chamferN = [slope[1] / sl, slope[0] / sl], depth = R - D.bezelRootR;
  const topZ = r => CHAMFER.z + (R - r) / slope[0] * slope[1], footZ = (r, s) => zs + (R - r) / depth * NOTCH.shelf + (s / side[0][0]) ** 2 * NOTCH.scallop;
  // One corner: angle, radius, height, normal (sideways, outwards, up), the shade, and the grain's way.
  const at = (th, r, z, ns, nr, nz, ao = 1, upright = false) => {
    const c = Math.cos(th), s = Math.sin(th), round = th / TAU * laps;
    return { p: [r * c, r * s, z], n: [nr * c - ns * s, nr * s + ns * c, nz], ao, uv: upright ? [z / BRUSH_TILE, r / BRUSH_TILE + round] : [round, (z - r) / BRUSH_TILE] };
  };
  // A point of a notch's foot, s mm to the side of its middle.
  const foot = (mid, s, r) => {
    const n = [-2 * s * NOTCH.scallop / side[0][0] ** 2, NOTCH.shelf / depth, 1], l = Math.hypot(...n);
    return at(mid + s / R, r, footZ(r, s), n[0] / l, n[1] / l, n[2] / l, shade(r) * 0.9);
  };
  // The walls are blasted and dark in the photographs, and only their outer edge catches the light.
  const shade = r => { const t = Math.min(1, Math.max(0, (r - D.bezelRootR) / depth)); return 0.16 + 0.3 * t + 0.3 * t ** 8; };
  const w = side[0][0] / R;                       // the land's edge, as an angle from the notch's middle

  // Rings of plain section, inside the notches' reach or below them: [r0, z0, r1, z1, normal out, normal up, shade].
  const q = Math.SQRT1_2, plain = [
    [R - 0.1, D.bezelZ0, R, D.bezelZ0 + 0.1, 1, 0, 0.5],   // lit as part of the wall: facing down it caught the back light, white
    [R, D.bezelZ0 + 0.1, R, zs, 1, 0, 1],
    [D.bezelRootR, topZ(D.bezelRootR), CHAMFER.r, D.bezelTop, ...chamferN, 1],
    [CHAMFER.r, D.bezelTop, D.insertR1 + 0.06, D.bezelTop, 0, 1, 1],
    [D.insertR1 + 0.06, D.bezelTop, D.insertR1, D.bezelTop - 0.06, -q, q, 0.9],
    [D.insertR1, D.bezelTop - 0.06, D.insertR1, D.bezelTop - 0.4, -1, 0, 0.4],
  ];
  for (let i = 0; i < D.bezelTeeth; i++) {
    const mid = i * PITCH, cols = [mid - w, mid, mid + w, mid + PITCH / 2, mid + PITCH - w];
    for (const [r0, z0, r1, z1, nr, nz, ao] of plain) for (let k = 0; k < 4; k++) {
      const a = cols[k], b = cols[k + 1];
      f.quad(at(a, r0, z0, 0, nr, nz, ao), at(b, r0, z0, 0, nr, nz, ao), at(b, r1, z1, 0, nr, nz, ao), at(a, r1, z1, 0, nr, nz, ao));
    }
    const land = [mid + w, mid + PITCH / 2, mid + PITCH - w];
    for (let k = 0; k < 2; k++) f.quad(...[[k, zs], [k + 1, zs], [k + 1, CHAMFER.z], [k, CHAMFER.z]].map(([c, z]) => at(land[c], R, z, 0, 1, 0)));

    for (let k = 0; k < side.length - 1; k++) {
      const A = side[k], B = side[k + 1], a = A[0] / R, b = B[0] / R;
      for (const s of [-1, 1]) {
        // the notch's wall, from the shelf up to the chamfer
        const wall = (v, th, z, k) => at(mid + s * th, v[1], z, s * v[2], v[3], 0, shade(v[1]) * k, true);
        f.quad(wall(A, a, footZ(A[1], A[0]), 0.85), wall(B, b, footZ(B[1], B[0]), 0.85), wall(B, b, topZ(B[1]), 1), wall(A, a, topZ(A[1]), 1));
        // its foot, and at the edge the piece of skirt under the scallop
        for (let c = 0; c < 4; c++) {
          const [u, v] = [c / 4, (c + 1) / 4];
          f.quad(foot(mid, s * A[0] * u, A[1]), foot(mid, s * A[0] * v, A[1]), foot(mid, s * B[0] * v, B[1]), foot(mid, s * B[0] * u, B[1]));
          if (k) continue;
          const skirt = [[u, 0], [v, 0], [v, 1], [u, 1]].map(([t, up]) => at(mid + s * a * t, R, up ? footZ(R, A[0] * t) : zs, 0, 1, 0));
          f.quad(...skirt);
        }
      }
      // the chamfer between this notch and the next, narrowest at its outer edge
      const row = [[A, a], [B, b]].map(([v, th]) => [mid + th, mid + PITCH / 2, mid + PITCH - th].map(t => at(t, v[1], topZ(v[1]), 0, ...chamferN)));
      for (let c = 0; c < 2; c++) f.quad(row[0][c], row[0][c + 1], row[1][c + 1], row[1][c]);
    }
  }
  return f.geo(true);
}

/** The ceramic insert: a shallow cone, its grain along the radius. Its edges are among the dark edges below. */
function insert() {
  const a = INSERT_EDGE, b = D.insertR0;
  const g = lathe([[[a, insertZ(a)], [(a + b) / 2, insertZ((a + b) / 2)], [b, insertZ(b)]]], { segs: 240, rRef: 17 });
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (Math.hypot(p.getX(i), p.getY(i)) - p.getZ(i)) / BRUSH_TILE, uv.getX(i));
  return g;
}

// ---------------------------------------------------------------------------------------------
// the scale

/** A convex outline with round corners, anticlockwise: [x, y, nx, ny]. */
function softOutline(pts, r, steps = 5) {
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    const u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u);
    const a0 = Math.atan2(-u[0], u[1]), turn = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]);
    const back = r * Math.tan(turn / 2), cx = p[0] - u[0] / lu * back - Math.cos(a0) * r, cy = p[1] - u[1] / lu * back - Math.sin(a0) * r;
    for (let k = 0; k <= steps; k++) { const t = a0 + turn * k / steps, c = Math.cos(t), s = Math.sin(t); out.push([cx + r * c, cy + r * s, c, s]); }
  }
  return out;
}

/**
 * Lays thin lume plates on the cone. Shapes are given upright, y the distance from the bezel's axis, and turned to
 * `deg` clockwise from 12; every corner's height is taken from the cone, so the plates bend with it.
 */
function layer(f) {
  const tilt = Math.atan2(D.insertZ0 - D.insertZ1, D.insertR1 - D.insertR0), up = Math.cos(tilt), lean = Math.sin(tilt);
  const vertex = (deg, x, y, h, nx, ny, nz) => {
    const c = Math.cos(-deg * DEG), s = Math.sin(-deg * DEG), r = Math.hypot(x, y);
    const n = nz > 0.99 ? [lean * x / r, lean * y / r, up] : [nx, ny, nz];
    return { p: [x * c - y * s, x * s + y * c, insertZ(r) + h], n: [n[0] * c - n[1] * s, n[0] * s + n[1] * c, n[2]] };
  };
  const Q = Math.SQRT1_2, e = PLATE_EDGE, rows = [[0, -0.02], [0, PROUD - e], [e, PROUD]];
  /** The upright side and softened edge along a line of outline points; returns the top's rim. */
  function edge(deg, line, closed) {
    const n = line.length;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = line[i], b = line[(i + 1) % n];
      for (let k = 0; k < 2; k++) {
        const [d0, h0] = rows[k], [d1, h1] = rows[k + 1], m = k ? Q : 1, z = k ? Q : 0;
        const at = (p, d, h) => vertex(deg, p[0] - p[2] * d, p[1] - p[3] * d, h, p[2] * m, p[3] * m, z);
        f.quad(at(a, d0, h0), at(b, d0, h0), at(b, d1, h1), at(a, d1, h1));
      }
    }
    return line.map(p => [p[0] - p[2] * e, p[1] - p[3] * e]);
  }
  const top = (deg, x, y) => vertex(deg, x, y, PROUD, 0, 0, 1);
  /** A solid plate on a closed outline round (cx, cy). */
  function plate(deg, outline, cx, cy) {
    const rim = edge(deg, outline, true), mid = top(deg, cx, cy);
    rim.forEach((p, i) => { const o = rim[(i + 1) % rim.length]; f.tri(mid, top(deg, ...p), top(deg, ...o)); });
  }
  /** A plate with a round hole: rows of faces from the hole to the outline, so the sheet follows the cone. */
  function pierced(deg, outline, cx, cy, hole) {
    const rim = edge(deg, outline, true), n = rim.length;
    const ringAt = rim.map(([x, y]) => { const l = Math.hypot(x - cx, y - cy); return [(x - cx) / l, (y - cy) / l]; });
    edge(deg, ringAt.map(([c, s]) => [cx + hole * c, cy + hole * s, -c, -s]), true);
    const at = (i, t) => { const [c, s] = ringAt[i], h = hole + e; return top(deg, cx + h * c + (rim[i][0] - cx - h * c) * t, cy + h * s + (rim[i][1] - cy - h * s) * t); };
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const j = (i + 1) % n; f.quad(at(i, k / 4), at(j, k / 4), at(j, (k + 1) / 4), at(i, (k + 1) / 4)); }
  }
  /** A stroke `wide` along a centre line, with round ends unless it is closed. */
  function stroke(deg, pts, closed, wide) {
    const n = pts.length, h = wide / 2, left = [], right = [];
    const unit = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    for (let i = 0; i < n; i++) {
      const p = pts[i], a = closed || i ? unit(pts[(i + n - 1) % n], p) : null, b = closed || i < n - 1 ? unit(p, pts[(i + 1) % n]) : null;
      const s = a || b, t = b || a, m = [s[0] + t[0], s[1] + t[1]], l = Math.hypot(...m), k = Math.min(2, 2 / l), nx = -m[1] / l, ny = m[0] / l;
      left.push([p[0] + nx * h * k, p[1] + ny * h * k, nx, ny]); right.push([p[0] - nx * h * k, p[1] - ny * h * k, -nx, -ny]);
    }
    const L = edge(deg, left, closed), R = edge(deg, right, closed);
    for (let i = 0; i < (closed ? n : n - 1); i++) { const j = (i + 1) % n; f.quad(top(deg, ...L[i]), top(deg, ...L[j]), top(deg, ...R[j]), top(deg, ...R[i])); }
    if (!closed) for (const [i, from] of [[0, left[0]], [n - 1, right[n - 1]]]) {
      const a0 = Math.atan2(from[3], from[2]), cap = [];
      for (let k = 0; k <= 8; k++) { const t = a0 + Math.PI * k / 8; cap.push([pts[i][0] + h * Math.cos(t), pts[i][1] + h * Math.sin(t), Math.cos(t), Math.sin(t)]); }
      const rim = edge(deg, cap, false), mid = top(deg, ...pts[i]);
      for (let k = 0; k < 8; k++) f.tri(mid, top(deg, ...rim[k]), top(deg, ...rim[k + 1]));
    }
  }
  return { plate, pierced, stroke };
}

/** A path of straight lines and curves, sampled into points. */
function pen(x, y) {
  const pts = [[x, y]], p = {
    pts,
    l(a, b) { pts.push([a, b]); return p; },
    c(ax, ay, bx, by, ex, ey, n = 8) {
      const [sx, sy] = pts[pts.length - 1];
      for (let i = 1; i <= n; i++) {
        const u = i / n, v = 1 - u, k = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u];
        pts.push([k[0] * sx + k[1] * ax + k[2] * bx + k[3] * ex, k[0] * sy + k[1] * ay + k[2] * by + k[3] * ey]);
      }
      return p;
    },
    /** A round corner: towards (cx, cy), then on to (ex, ey). */
    r(cx, cy, ex, ey, n = 7) { const [sx, sy] = pts[pts.length - 1], k = 0.56; return p.c(sx + (cx - sx) * k, sy + (cy - sy) * k, ex + (cx - ex) * k, ey + (cy - ey) * k, ex, ey, n); },
  };
  return p;
}
/** Centre lines of the numerals in a box 1.5 wide and 3.04 high, [points, closed], for a stroke 0.38 wide. */
const NUMERAL = (() => {
  const l = 0.19, r = 1.31, b = 0.19, t = 2.85, k = 0.38, e = 0.08;
  const loop = pen(l + k, t).l(r - k, t).r(r, t, r, t - k).l(r, b + k).r(r, b, r - k, b).l(l + k, b).r(l, b, l, b + k).l(l, t - k).r(l, t, l + k, t).pts;
  loop.pop();
  return {
    0: [[loop, true]],
    2: [[pen(l, 2.47).c(l + 0.02, 2.7, 0.36, t, 0.6, t).l(r - k, t).r(r, t, r, t - k).l(r, 2).c(r, 1.74, 1.2, 1.62, 1, 1.53).l(0.46, 1.27).c(0.26, 1.17, l, 1.02, l, 0.8).l(l, b + e).r(l, b, l + e, b).l(r, b).pts, false]],
    3: [[pen(l, 2.5).c(l + 0.02, 2.72, 0.34, t, 0.57, t).l(r - k, t).r(r, t, r, t - k).l(r, 1.9).c(r, 1.7, 1.2, 1.57, 1.02, 1.55).l(0.66, 1.55).pts, false],
      [pen(1.02, 1.55).c(1.2, 1.53, r, 1.4, r, 1.2).l(r, b + k).r(r, b, r - k, b).l(0.57, b).c(0.34, b, l + 0.02, 0.32, l, 0.54).pts, false]],
    4: [[pen(1.12, b).l(1.12, t - e).r(1.12, t, 1.12 - e, t).l(0.66 + e, t).r(0.66, t, 0.64, t - e).l(l + 0.03, 0.66).r(l + 0.01, 0.55, l + 0.12, 0.55).l(1.32, 0.55).pts, false]],
    5: [[pen(r, t).l(l + e, t).r(l, t, l, t - e).l(l, 1.68).l(0.85, 1.68).c(1.14, 1.68, r, 1.46, r, 1.2).l(r, b + k).r(r, b, r - k, b).l(0.6, b).c(0.38, b, 0.26, 0.3, l, 0.5).pts, false]],
  };
})();

function scale() {
  const bright = faces(), dim = faces(), on = layer(bright), digits = layer(dim);
  const block = (deg, r0, r1, w, corner) => on.plate(deg, softOutline([[-w / 2, r0], [w / 2, r0], [w / 2, r1], [-w / 2, r1]], corner), 0, (r0 + r1) / 2);
  const { bars, hashes, triangle, ring: circle, numerals } = SCALE;
  for (const m of bars.at) block(m * 6, bars.r0, bars.r1, bars.width, 0.17);
  for (const m of hashes.at) block(m * 6, hashes.r0, m === 1 ? hashes.r1First : hashes.r1, hashes.width, 0.15);

  // The triangle's sizes were read over its rounded corners, so its sharp outline is a little larger: found by repetition.
  const corner = 0.2;
  let half = triangle.width / 2, tip = triangle.apex;
  for (let i = 0; i < 12; i++) {
    const a = Math.atan2(half, triangle.base - tip);
    tip = triangle.apex - corner * (1 / Math.sin(a) - 1);
    half = triangle.width / 2 - corner + corner / Math.tan((Math.PI / 2 - a) / 2);
  }
  const line = softOutline([[0, tip], [half, triangle.base], [-half, triangle.base]], corner), outline = [];
  line.forEach((p, i) => {                        // long sides in short steps; the base bows with the bezel's edge
    const q = line[(i + 1) % line.length], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.3);
    for (let k = 0; k < n; k++) {
      const v = p.map((a, j) => a + (q[j] - a) * k / n);
      v[1] -= v[0] ** 2 / (2 * triangle.base) * Math.max(0, (v[1] - triangle.apex) / (triangle.base - triangle.apex));
      outline.push(v);
    }
  });
  on.pierced(0, outline, 0, circle.r, circle.R);  // the ring is a gap in the lume, with the ceramic showing
  const inner = circle.R - circle.line;
  on.plate(0, Array.from({ length: 40 }, (_, i) => { const a = i / 40 * TAU; return [inner * Math.cos(a), circle.r + inner * Math.sin(a), Math.cos(a), Math.sin(a)]; }), 0, circle.r);

  const high = numerals.r1 - numerals.r0;
  for (const m of numerals.at) [...String(m)].forEach((ch, i) => {
    const x0 = i ? PAIR / 2 - DIGIT : -PAIR / 2;
    for (const [pts, closed] of NUMERAL[ch]) digits.stroke(m * 6, pts.map(([x, y]) => [x0 + x * DIGIT / 1.5, numerals.r0 + y * high / 3.04]), closed, numerals.stroke);
  });
  return { bright: bright.geo(), dim: dim.geo() };
}

// ---------------------------------------------------------------------------------------------
// the crystal

function part(g, m, name, { cast = false, receive = true, order = 0 } = {}) {
  const o = new THREE.Mesh(g, m);
  o.name = name; o.castShadow = cast; o.receiveShadow = receive; o.renderOrder = order;
  return o;
}

// The kit's glass only adds reflections, so against the pale page it turns white. In the low side photographs the edge is
// dark glass, with the ceramic showing through it, under one thin bright line at its corner. This gives it that body. The
// `far` wall, seen through the top against the page, darkens sooner. The edge lies over the outer markers when the watch
// is tipped, so beyond a trace (`floor`) the body (`edgeOn`) comes in only once the crystal is seen nearly from the side.
// Night cuts a shader's colours to a tenth; a pale `line` must go out altogether, so its opacity follows its colour.
function glassBody({ floor = 0, edgeOn = 0, tint = 0x2b3034, from = 0.62, to = 0.95, far = false, line = false }) {
  return new THREE.ShaderMaterial({
    name: 'glassBody',
    uniforms: { tint: { value: new THREE.Color(tint) }, lit: { value: line ? new THREE.Color(tint).g : 0 }, amount: { value: new THREE.Vector4(floor, edgeOn, from, to) } },
    vertexShader: `varying vec3 vV; varying vec3 vUp;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vUp = normalMatrix * vec3(0.0, 0.0, 1.0); vV = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform vec3 tint; uniform float lit; uniform vec4 amount; varying vec3 vV; varying vec3 vUp;
      void main() {
        float tip = 1.0 - abs(dot(normalize(vUp), normalize(vV)));
        float room = lit > 0.0 ? smoothstep(0.1, 1.0, tint.g / lit) : 1.0;
        gl_FragColor = vec4(tint, room * (amount.x + amount.y * smoothstep(amount.z, amount.w, tip)));
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: far ? THREE.BackSide : THREE.FrontSide, toneMapped: false,
  });
}

/**
 * Flat sapphire with a bevelled edge, in layers that write no depth: the flat top and upright edge and the underside
 * only add faint reflections, so the dial stays crisp when the watch is tipped, and the bevel little more, so the markers
 * behind it keep their colour. The bright line round the crystal in the photographs is the bevel's outer corner alone.
 */
function crystal(M) {
  const R = D.glassR, c = D.glassChamfer, T = D.glassTop;
  for (const [glass, k] of [[M.crystal, 1], [M.crystalInner, GLASS.inner]]) {     // the kit's 0.2 veils a flat crystal
    glass.specularIntensity = GLASS.face * k;
    glass.specularColor.setRGB(0.79, 0.92, 1.1);
  }
  const [bevel, corner] = ['bevel', 'corner'].map((name) => {
    const m = M.crystal.clone();
    m.name = `crystal ${name}`; m.specularIntensity = GLASS[name]; m.specularColor.setRGB(1, 1, 1);
    return m;
  });
  const k = 0.035;                                // half the width of the corner's highlight
  const shell = lathe([[[R, D.glassUnder], [R, T - c - k]], [[R - c, T], [R - c - 0.2, T], [0.2, T], [0, T]]], { segs: 240 });
  const under = lathe([[[0, D.glassUnder], [0.2, D.glassUnder], [R - 0.25, D.glassUnder], [R - 0.05, D.glassUnder]]], { segs: 180 });
  const upright = lathe([[[R - 0.03, D.insertZ0 - 0.1], [R - 0.03, T - c - 0.01]]], { segs: 240 });
  const slant = lathe([[[R - 0.03, T - c - 0.01], [R - c - 0.01, T - 0.03]]], { segs: 240 });
  const line = lathe([[[R - 0.005, T - c - 0.05], [R - 0.005, T - c], [R - 0.04, T - c + 0.04]]], { segs: 240 });
  const g = new THREE.Group(), plain = { receive: false };
  g.name = 'crystal';
  g.add(
    part(shell, M.crystal, 'crystal', { ...plain, order: 20 }),
    part(lathe([[[R - k, T - c + k], [R - c, T]]], { segs: 240 }), bevel, 'crystal bevel', { ...plain, order: 21 }),
    part(lathe([[[R, T - c - k], [R - k * 0.3, T - c], [R - k, T - c + k]]], { segs: 240 }), corner, 'crystal corner', { ...plain, order: 21 }),
    part(under, M.crystalInner, 'crystal underside', { ...plain, order: 19 }),
    part(upright, glassBody({ floor: 0.03, edgeOn: 0.8 }), 'crystal edge body', { ...plain, order: 18 }),
    part(slant, glassBody({ edgeOn: 0.72 }), 'crystal bevel body', { ...plain, order: 18 }),
    part(upright, glassBody({ edgeOn: 0.8, from: 0.52, to: 0.76, far: true }), 'crystal far edge body', { ...plain, order: 17 }),
    part(slant, glassBody({ edgeOn: 0.8, from: 0.52, to: 0.76, far: true }), 'crystal far bevel body', { ...plain, order: 17 }),
    part(line, glassBody({ edgeOn: 0.6, tint: 0xd9e0e4, from: 0.55, to: 0.85, line: true }), 'crystal corner line', { ...plain, order: 22 }),
  );
  return g;
}

// ---------------------------------------------------------------------------------------------

export function buildBezel({ M, F, report }) {
  const group = new THREE.Group();
  group.name = 'bezel';
  const metal = F.tiCase.clone();                 // the case's own satin, with the notches darkened in the vertex colours
  metal.name = 'bezel titanium'; metal.vertexColors = true;
  const marks = scale(), glass = crystal(M), wall = D.glassR + 0.03, seal = D.flangeR + 0.02;
  // Below the ring: its underside, and a neck down into the case so that no light shows through the gap.
  const under = lathe([[[18.5, D.caseTop - 0.25], [18.5, D.bezelZ0]], [[18.5, D.bezelZ0], [D.bezelR - 0.1, D.bezelZ0]]], { segs: 180 });
  // The insert's upright edges, the floor of the line round it, and the step between it and the crystal: all plain black.
  const [out, inn] = [INSERT_EDGE, D.insertR0], deep = D.bezelTop - 0.3;
  const dark = lathe([
    [[D.insertR1 + 0.02, deep], [out - 0.02, deep]], [[out, deep], [out, insertZ(out)]],
    [[inn, insertZ(inn)], [inn, LIP_Z]], [[inn + 0.02, LIP_Z], [wall, LIP_Z]],
  ], { segs: 240 });
  group.add(
    part(ring(), metal, 'bezel ring', { cast: true }),
    part(under, F.tiCase, 'bezel underside'),
    part(insert(), F.ceramic, 'bezel insert', { cast: true }),
    part(marks.bright, F.lume, 'bezel scale'),
    part(marks.dim, F.lumeDim, 'bezel numerals'),
    part(dark, F.black, 'bezel dark edges'),
    part(lathe([[[wall, LIP_Z], [wall, D.gasketZ - 0.05]]], { segs: 240 }), F.tiCase, 'bezel inner wall'),
    // the seal: over the flange's level lip, with a wall down to it on the inside
    part(lathe([[[wall + 0.02, D.gasketZ], [seal, D.gasketZ]], [[seal, D.gasketZ], [seal, D.flangeZ - 0.05]]], { segs: 240 }), M.gasket, 'crystal gasket'),
    glass,
  );

  let triangles = 0;
  group.traverse((o) => { if (o.isMesh) triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  const box = new THREE.Box3().setFromObject(group.getObjectByName('bezel ring'));
  report.bezel = { triangles, widest: +box.max.x.toFixed(3), top: +box.max.z.toFixed(3), glass: GLASS };
  if (triangles > 75000) report.warnings.push(`bezel: ${triangles} triangles, over 75000`);
  if (Math.abs(box.max.z - D.bezelTop) > 0.005) report.warnings.push(`bezel: its top is at z ${box.max.z.toFixed(3)}, not ${D.bezelTop}`);
  if (Math.abs(box.max.x - D.bezelR) > 0.01) report.warnings.push(`bezel: widest at r ${box.max.x.toFixed(3)}, not ${D.bezelR}`);
  return { group, crystal: glass };
}
