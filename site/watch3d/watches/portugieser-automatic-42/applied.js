// The applied numerals 12, 1, 2, 4, 5, 7, 8, 10, 11 and the twelve bevelled blocks over the minute track.
// The outlines are IWC's own type, traced on the maker's 8000 px front of IW501702 (81.75 px a mm): the edge of the blue was read to a
// pixel, then lines and smooth curves were fitted between the corners (0.03 mm at worst), so the polished edge carries no pixel noise.
import * as THREE from '../../vendor/three.module.js';
import { merge } from '../../kit/geo.js';
import { D } from './dims.js';

const TILE = 9;            // uv in mm / 9, as the kit's steel wants it

/** The metal of the hands and the appliques, made anew for each build and freed with it. */
export function coat(F, model) {
  const m = F[model.hands].clone();
  if (model.hands === 'blue') {
    // The blue is a coat of colour over steel. As a bare metal it shows only the room, which is dark in front of the dial, and goes black; so
    // half of its colour is the coat's own, lit by the lamps, under a clear gloss that takes the flashes on the edges.
    m.color.set('#284a7a'); m.metalness = 0.45; m.roughness = 0.3;
    m.clearcoat = 1; m.clearcoatRoughness = 0.12;
    m.userData.sparkle = { room: 'sharp', strength: 1 };
  } else {
    // A pale rose gold. The studio in front of the dial gives back about half the light, which turns bare gold brown, so the colour is lifted
    // over 1 to bring a lit face to the maker's tone (three.js r187 takes no envMapIntensity from a material without a map of its own). The
    // shaded flank of a hand still goes brown, as on the maker's picture. The case's lamps are strong enough: the tag takes the lift back.
    m.color.set('#f9d0ab').multiplyScalar(1.42); m.metalness = 0.96; m.roughness = 0.15;
    m.userData.sparkle = { room: 'sharp', strength: 0.72 };
    // On the maker's picture every rounded edge is a dark brown line (#503519): it mirrors the dark camera side. No room here has that, so
    // a face darkens as it turns away from the dial's front. Everything drawn in this metal turns about Z only.
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vFlat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlat = abs( normal.z );');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFlat;')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix( vec3( 0.36, 0.27, 0.2 ), vec3( 1.0 ), smoothstep( 0.3, 0.88, vFlat ) );');
    };
    m.customProgramCacheKey = () => 'portugieser-42-gold';
  }
  return m;
}

// One closed loop is a list of points, anticlockwise for an outline and clockwise for a hole. [x, y] begins a straight line, [x, y, ax, ay,
// bx, by] a curve with its two handles; both run to the next point. x is from the glyph's middle, y from its foot.
const GLYPH = {
  1: [[[-0.21, 2.29], [-0.21, 0], [0.21, 0], [0.21, 2.29]]],
  2: [[[-1.082, 2.153], [-0.866, 1.826, -0.412, 2.013, 0.426, 2.245], [0.73, 1.731, 0.711, 1.594, 0.691, 1.534], [0.627, 1.473, 0.349, 1.208, -0.703, 1.003],
    [-0.967, 0.681, -1.088, 0.533, -1.11, 0.266], [-1.075, 0], [1.085, 0], [1.085, 0.38], [-0.662, 0.39, -0.368, 0.69, 0.467, 0.863],
    [0.765, 1.091, 1.111, 1.355, 1.204, 1.902], [0.867, 2.206, 0.711, 2.346, 0.518, 2.409], [0.316, 2.44, -0.116, 2.507, -0.661, 2.435]]],
  0: [[[-0.135, 2.516, -0.367, 2.489, -0.567, 2.381], [-0.734, 2.221, -1.583, 1.404, -1.011, -0.133], [0.135, 0.012, 0.812, 0.098, 1.2, 0.779], [1.144, 1.42, 1.088, 2.073, 0.531, 2.595]],
    [[-0.086, 2.114, -1.118, 1.947, -0.911, 0.247], [0.107, 0.402, 1.128, 0.557, 0.938, 2.28]]],
  8: [[[-0.896, 1.392, -1.159, 1.069, -1.321, 0.871], [-1.136, 0.504, -0.845, -0.075, 0.146, -0.083], [0.67, 0.106, 1.007, 0.227, 1.298, 0.61], [1.18, 0.978, 1.128, 1.141, 1.034, 1.23],
      [0.891, 1.391, 0.991, 1.518, 1.045, 1.566], [1.088, 1.661, 1.125, 1.746, 1.131, 1.827], [1.125, 1.919, 1.056, 2.919, -1.832, 2.719]],
    [[-0.103, 1.18, -0.319, 1.159, -0.882, 0.973], [-0.717, 0.659, -0.607, 0.451, -0.067, 0.35], [0.15, 0.381, 1.236, 0.534, 0.783, 1.265]],
    [[-0.066, 2.182, -0.224, 2.17, -0.3, 2.14], [-0.44, 2.074, -0.839, 1.889, -0.597, 1.667], [-0.305, 1.589, -0.21, 1.563, -0.007, 1.55], [0.093, 1.557, 0.984, 1.619, 0.761, 2.247]]],
  4: [[[-0.291, 2.475, -0.452, 2.128, -0.542, 1.902], [-0.725, 1.617, -0.789, 1.518, -1.185, 1.02], [-1.2, 0.995], [-1.207, 0.445], [0.48, 0.43], [0.48, 0], [0.88, 0], [0.89, 0.408], [1.207, 0.408],
      [1.207, 0.8], [0.892, 0.815], [0.925, 2.465]],
    [[-0.045, 2.042, -0.294, 1.556, -0.443, 1.286], [-0.79, 0.832], [0.485, 0.805], [0.5, 2.042]]],
  7: [[[-1.003, 2.505], [-1.003, 2.13], [0.507, 2.115, 0.393, 1.916, 0.248, 1.758], [0.17, 1.657, -0.121, 1.276, -0.617, 0.56], [-0.624, 0], [-0.115, 0, -0.042, 0.681, 0.302, 1.276],
    [0.711, 1.732, 0.767, 1.795, 0.89, 1.905], [0.99, 2.02], [1.003, 2.505]]],
  5: [[[-1.045, 2.535], [-1.045, 1.405], [-0.832, 1.195, -0.611, 1.251, -0.3, 1.322], [-0.117, 1.326, 0.816, 1.345, 0.87, 0.402], [-0.062, 0.405, -0.337, 0.406, -0.561, 0.482], [-0.833, 0.642],
    [-1.121, 0.284, -0.882, 0.111, -0.479, 0.018], [-0.248, 0.008, 0.272, -0.015, 0.966, 0.166], [1.076, 0.761, 1.112, 0.951, 1.07, 1.139], [0.969, 1.303, 0.872, 1.461, 0.684, 1.612],
    [0.507, 1.668, 0.277, 1.741, -0.112, 1.755], [-0.35, 1.713, -0.419, 1.701, -0.464, 1.68], [-0.613, 1.667], [-0.617, 2.158], [0.905, 2.17], [0.905, 2.535]]],
};
// Where each stands: glyph, x of its middle, y of its foot.
const PLACE = [
  [1, -1.16, 13.72], [2, 0.633, 13.695],
  [1, 7.752, 11.62],
  [2, 12.841, 6.25],
  [4, 12.734, -8.885],
  [5, 7.554, -14.215],
  [7, -7.538, -14.245],
  [8, -12.808, -8.85],
  [1, -13.8, 6.28], [0, -12.03, 6.26],
  [1, -7.945, 11.635], [1, -6.38, 11.635],
];

/** The loop as evenly spaced points, every corner rounded to `r`. Each point carries its normal, pointing out of the metal. */
function sample(loop, r, step, hole = false) {
  const n = loop.length, runs = [];
  for (let i = 0; i < n; i++) {
    const a = loop[i], b = loop[(i + 1) % n], p = [];
    const m = a.length > 2 ? 48 : 1;
    for (let k = 0; k <= m; k++) {
      const t = k / m, s = 1 - t;
      p.push(m === 1 ? [a[0] * s + b[0] * t, a[1] * s + b[1] * t]
        : [0, 1].map((c) => s * s * s * a[c] + 3 * t * s * s * a[2 + c] + 3 * t * t * s * a[4 + c] + t * t * t * b[c]));
    }
    runs.push(p);
  }
  const dir = (p, q) => { const x = q[0] - p[0], y = q[1] - p[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  // cuts `d` of length off the end of a run
  const trim = (p, d) => {
    while (p.length > 2) { const l = Math.hypot(p[p.length - 1][0] - p[p.length - 2][0], p[p.length - 1][1] - p[p.length - 2][1]); if (l >= d) break; d -= l; p.pop(); }
    const b = p.pop(), a = p[p.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.max(0.02, 1 - d / l);
    p.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  };
  const joins = [];
  for (let i = 0; i < n; i++) {
    const p = runs[i], q = runs[(i + 1) % n], u = dir(p[p.length - 2], p[p.length - 1]), v = dir(q[0], q[1]);
    const turn = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]);
    joins.push(Math.abs(turn) > 0.2 ? { turn, d: r * Math.tan(Math.abs(turn) / 2) } : null);
  }
  for (let i = 0; i < n; i++) if (joins[i]) { trim(runs[i], joins[i].d); runs[(i + 1) % n].reverse(); trim(runs[(i + 1) % n], joins[i].d); runs[(i + 1) % n].reverse(); }
  const out = [];
  for (let i = 0; i < n; i++) {
    const p = runs[i], len = [0], before = joins[(i + n - 1) % n], after = joins[i];
    for (let k = 1; k < p.length; k++) len.push(len[k - 1] + Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]));
    const L = len[len.length - 1], m = Math.max(2, Math.round(L / step));
    const tan = (k) => dir(p[Math.max(0, k - 1)], p[Math.min(p.length - 1, k + 1)]);
    // closer together beside a corner, where the mitre turns fast
    const stops = [0], near = [0.035, 0.075, 0.125].filter((d) => d < L * 0.45);
    if (before) stops.push(...near);
    for (let j = 1; j < m; j++) { const q = L * j / m; if ((!before || q > 0.16) && (!after || q < L - 0.16)) stops.push(q); }
    if (after) stops.push(...near.map((d) => L - d).reverse());
    let k = 0;
    for (const s of stops) {
      while (k < p.length - 2 && len[k + 1] < s) k++;
      const f = Math.min(1, Math.max(0, (s - len[k]) / (len[k + 1] - len[k] || 1))), a = tan(k), b = tan(k + 1);
      const x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f, l = Math.hypot(x, y);
      out.push([p[k][0] + (p[k + 1][0] - p[k][0]) * f, p[k][1] + (p[k + 1][1] - p[k][1]) * f, y / l, -x / l]);
    }
    const J = joins[i];
    if (!J) continue;
    // the rounded corner: a curve from the end of this run to the start of the next, with its handle where their two tangents cross
    const q = runs[(i + 1) % n], e = p[p.length - 1], u = tan(p.length - 1), v = dir(q[0], q[1]), f = q[0];
    const cross = u[0] * v[1] - u[1] * v[0], reachU = ((f[0] - e[0]) * v[1] - (f[1] - e[1]) * v[0]) / cross;
    const h = [e[0] + u[0] * reachU, e[1] + u[1] * reachU], steps = Math.max(2, Math.ceil(Math.abs(J.turn) / 0.3));
    out.push([e[0], e[1], u[1], -u[0]]);
    for (let j = 1; j < steps; j++) {
      const t = j / steps, w = 1 - t, x = (h[0] - e[0]) * w + (f[0] - h[0]) * t, y = (h[1] - e[1]) * w + (f[1] - h[1]) * t, l = Math.hypot(x, y);
      out.push([e[0] * w * w + 2 * h[0] * t * w + f[0] * t * t, e[1] * w * w + 2 * h[1] * t * w + f[1] * t * t, y / l, -x / l]);
    }
  }
  // An outline must run anticlockwise and a hole clockwise, or its wall faces into the metal and the hole fills up.
  let area = 0;
  out.forEach((p, i) => { const q = out[(i + 1) % out.length]; area += p[0] * q[1] - q[0] * p[1]; });
  return (area > 0) === hole ? out.reverse().map(([x, y, nx, ny]) => [x, y, -nx, -ny]) : out;
}

/** How far each point can go into the metal (sign -1) or away from it (sign 1) before it meets another side: the mitre and the middle line. */
function reach(loops, sign, most) {
  const all = loops.flat();
  return loops.map((loop) => loop.map(([x, y, nx, ny]) => {
    let t = most;
    for (const [a, b] of all) {
      const dx = a - x, dy = b - y, along = (dx * nx + dy * ny) * sign;
      if (along > 1e-5) t = Math.min(t, (dx * dx + dy * dy) / (2 * along));
    }
    return t;
  }));
}

const shape = (P, N, U, I) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
};

/**
 * A solid with an eased edge. Every point of the outline walks into the metal along its normal and stops just short of the walk from the
 * other side, so corners mitre; the thin strip left along the stroke's middle line is filled, which closes the top.
 *   rows(t)  the way up at a point whose walk is t long: [walked, height, slope], from the foot to the middle
 */
function solid(loops, z0, rows) {
  const P = [], N = [], U = [], I = [], far = reach(loops, -1, 0.6), rim = [];
  loops.forEach((loop, l) => {
    const first = P.length / 3, m = loop.length;
    let k = 0;
    loop.forEach(([x, y, nx, ny], i) => {
      const line = rows(far[l][i] * 0.9);
      k = line.length;
      for (const [d, z, slope] of line) {
        const h = Number.isFinite(slope) ? 1 / Math.hypot(1, slope) : 0, s = Number.isFinite(slope) ? slope * h : 1;
        P.push(x - nx * d, y - ny * d, z); N.push(nx * s, ny * s, h); U.push((x - nx * d) / TILE, (y - ny * d) / TILE);
      }
      (rim[l] ||= []).push(P.length / 3 - 1);
    });
    for (let i = 0; i < m; i++) for (let j = 0; j < k - 1; j++) {
      const a = first + i * k + j, b = first + ((i + 1) % m) * k + j;
      I.push(a, b, b + 1, a, b + 1, a + 1);
    }
  });
  const v2 = (p) => new THREE.Vector2(p[0], p[1]);
  const top = rim.flat(), ring = rim.map((r) => r.map((i) => v2([P[i * 3], P[i * 3 + 1]])));
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(ring[0], ring.slice(1))) {
    const [A, B, C] = [top[a], top[b], top[c]].map((i) => [P[i * 3], P[i * 3 + 1]]);
    const up = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0;
    if (up) I.push(top[a], top[b], top[c]); else I.push(top[a], top[c], top[b]);
  }
  // The underside, which the shadow is cast from.
  const flat = loops.flat(), base = P.length / 3;
  for (const [x, y] of flat) { P.push(x, y, z0); N.push(0, 0, -1); U.push(x / TILE, y / TILE); }
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(loops[0].map(v2), loops.slice(1).map((q) => q.map(v2)))) {
    const A = flat[a], B = flat[b], C = flat[c], up = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0;
    if (up) I.push(base + a, base + c, base + b); else I.push(base + a, base + b, base + c);
  }
  // Where a walk stops early its last rows fall together: those triangles have no area and are left out.
  const keep = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < I.length; i += 3) {
    a.fromArray(P, I[i] * 3); b.fromArray(P, I[i + 1] * 3).sub(a); c.fromArray(P, I[i + 2] * 3).sub(a);
    if (b.cross(c).length() > 2e-6) keep.push(I[i], I[i + 1], I[i + 2]);
  }
  return shape(P, N, U, keep);
}

// A numeral's edge: upright, then a round shoulder, then a face domed by 17 degrees at its shoulder, so that it never mirrors one tone only.
const EASE = 0.13, RISE = 0.16, DOME = 0.3, HALF = 0.21;   // HALF: half a stroke, where the dome is level (a crossing of strokes is flat beyond it)
function numeralRows(t) {
  const T = Math.min(t, HALF), z1 = D.numeralTop - DOME * HALF / 2 - RISE, out = [[0, D.dialZ - 0.02, Infinity]];
  const at = (d) => {
    const x = Math.max(0, 1 - d / EASE), y = Math.sqrt(Math.max(0, 1 - x * x));
    return [d, z1 + RISE * y + DOME * (Math.min(d, T) - Math.min(d, T) ** 2 / (2 * T)), y < 1e-6 ? Infinity : (RISE / EASE) * x / y + DOME * Math.max(0, 1 - d / T)];
  };
  for (let k = 0; k <= 4; k++) out.push(at(Math.min(t, EASE * (1 - Math.cos(Math.PI / 2 * k / 4)))));
  out.push(at(Math.min(t, Math.max(EASE, (EASE + T) / 2))), at(t));
  return out;
}

// A block's bevels are 0.165 wide on the maker's blue picture and 0.125 on the gold one (377 px a mm on an enlarged crop of the
// 12 o'clock block); the mean is built.
const BEVEL = 0.148, DROP = 0.12, CORNER = 0.02;
/** A block lying at 12 o'clock: a low wall, four broad bevels with hairline radii between them, and one flat top. */
function block() {
  const w = D.markerW / 2, l = D.markerL / 2, lean = Math.atan2(DROP, BEVEL), e = 0.014, wall = D.markerTop - DROP;
  const rows = [[0, D.dialZ - 0.02, 0]];   // [in from the edge, height, how far the normal is raised]
  for (const k of [0, 0.5, 1]) { const a = (Math.PI / 2 - lean) * k; rows.push([e * (1 - Math.cos(a)), wall - e * 0.6 + e * Math.sin(a), a]); }
  for (const k of [0, 0.5, 1]) { const a = lean * (1 - k); rows.push([BEVEL + e * (0.5 - Math.sin(a)), D.markerTop - e * (1 - Math.cos(a)), Math.PI / 2 - a]); }
  const P = [], N = [], U = [], I = [], turn = [];
  for (const [sx, sy, from] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let k = 0; k <= 4; k++) turn.push([sx, sy, (from + k / 4) * Math.PI / 2]);
  const m = turn.length;
  for (const [d, z, a] of rows) for (const [sx, sy, t] of turn) {
    const c = Math.cos(t), q = Math.sin(t), x = sx * (w - d - CORNER) + c * CORNER, y = sy * (l - d - CORNER) + q * CORNER;
    P.push(x, y, z); N.push(c * Math.cos(a), q * Math.cos(a), Math.sin(a)); U.push(x / TILE, y / TILE);
  }
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < m; i++) {
    const a = j * m + i, b = j * m + (i + 1) % m;
    I.push(a, b, b + m, a, b + m, a + m);
  }
  for (const [first, face] of [[(rows.length - 1) * m, 1], [0, -1]]) {
    const at = P.length / 3;
    for (let i = 0; i < m; i++) { const q = (first + i) * 3; P.push(P[q], P[q + 1], P[q + 2]); N.push(0, 0, face); U.push(P[q] / TILE, P[q + 1] / TILE); }
    for (let i = 1; i < m - 1; i++) if (face > 0) I.push(at, at + i, at + i + 1); else I.push(at, at + i + 1, at + i);
  }
  return shape(P, N, U, I);
}

// The lamp stands up and to the left, so the shadow falls down and to the right, as on the maker's picture.
const FALL = [0.62, -0.785];
/**
 * The soft shadow where an applique meets the dial: a skirt that fades outward, wide and dark on the side away from the lamp and a hairline
 * on the other. Its darkness is in the colour's fourth number.
 */
function skirt(loops, z, near, wide) {
  const P = [], N = [], U = [], C = [], I = [], far = reach(loops, 1, wide / 0.98);
  loops.forEach((loop, l) => {
    const first = P.length / 3, m = loop.length;
    loop.forEach(([x, y, nx, ny], i) => {
      const lee = Math.max(0, nx * FALL[0] + ny * FALL[1]), full = near + (wide - near) * lee, w = Math.min(full, far[l][i] * 0.98), dark = 0.28 + 0.24 * lee;
      // where two walls face each other the skirts meet before they have faded, and keep the darkness they have there
      const at = (d) => { const q = d / full, h = 0.4 + 0.25 * lee; return dark * (q < 0.4 ? 1 - (1 - h) * q / 0.4 : h * (1 - q) / 0.6); };
      [[-0.03, dark], [w * 0.4, at(w * 0.4)], [w, at(w)]].forEach(([d, a]) => { P.push(x + nx * d, y + ny * d, z); N.push(0, 0, 1); U.push(x / TILE, y / TILE); C.push(0.05, 0.05, 0.06, a); });
    });
    for (let i = 0; i < m; i++) for (let j = 0; j < 2; j++) {
      const a = first + i * 3 + j, b = first + ((i + 1) % m) * 3 + j;
      I.push(a, a + 1, b + 1, a, b + 1, b);
    }
  });
  const g = shape(P, N, U, I);
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 4));
  return g;
}

export async function buildApplied({ F, model, report }) {
  const group = new THREE.Group();
  group.name = 'applied';
  const metal = coat(F, model), solids = [], feet = [];
  const outline = {};
  for (const [name, loops] of Object.entries(GLYPH)) outline[name] = loops.map((q, i) => sample(q, 0.05, name === '1' ? 0.12 : 0.072, i > 0));
  for (const [g, x, y] of PLACE) {
    const loops = outline[g].map((q) => q.map(([a, b, nx, ny]) => [a + x, b + y, nx, ny]));
    solids.push(solid(loops, D.dialZ - 0.02, numeralRows));
    feet.push(skirt(loops, D.dialZ + 0.02, 0.08, 0.3));
  }
  const w = D.markerW / 2, l = D.markerL / 2, blocks = [], one = block();
  const box = sample([[-w, l], [-w, -l], [w, -l], [w, l]], 0.05, 0.3);
  for (let i = 0; i < 12; i++) {
    const t = i * Math.PI / 6, c = Math.cos(t), q = Math.sin(t);
    blocks.push(one.clone().applyMatrix4(new THREE.Matrix4().makeRotationZ(-t).multiply(new THREE.Matrix4().makeTranslation(0, D.markerR, 0))));
    feet.push(skirt([box.map(([x, y, nx, ny]) => [x * c + (y + D.markerR) * q, -x * q + (y + D.markerR) * c, nx * c + ny * q, -nx * q + ny * c])], D.dialZ + 0.02, 0.07, 0.3));
  }
  one.dispose();
  const add = (geo, mat, name, cast) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = cast; m.receiveShadow = cast; group.add(m); return m; };
  add(merge(solids), metal, 'numerals', true);
  add(merge(blocks), metal, 'blocks', true);
  const shade = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  add(merge(feet), shade, 'applique foot', false).renderOrder = 1;

  const top = new THREE.Box3().setFromObject(group).max.z, want = Math.max(D.numeralTop, D.markerTop);
  if (Math.abs(top - want) > 0.02) report.warnings.push(`applied: the top is at ${top.toFixed(3)}, not ${want}`);
  return { group };
}
