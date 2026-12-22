// Every word on this watch, as shapes: the BVLGARI capitals (dial, micro-rotor, clasp, case back) and OCTO in the same
// letters, traced from the maker's front and back pictures and a macro of the dial; and a plain one-stroke alphabet for
// the engraver's sans on the case back, the bridges and the dial's SWISS MADE. No canvas, no three.js at load.
// Letters are lists of contours [{ outer: [[x, y], ...], holes: [...] }], in mm once sized, +Y up, centred on the origin. A
// letter is made of pieces that overlap: fill or extrude them all at one height and they read as one.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE } from '../../kit/geo.js';

const TAU = Math.PI * 2;
const arc = (cx, cy, rx, ry, a0, a1, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * TAU / 360; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
const poly = (...p) => ({ outer: p, holes: [] });
/** Part of a ring whose thickness changes: outer ellipse, inner ellipse, from a0 to a1 degrees. */
const bow = (cx, cy, rx, ry, ix, iy, a0, a1, n = 28, dx = 0) => ({ outer: [...arc(cx, cy, rx, ry, a0, a1, n), ...arc(cx + dx, cy, ix, iy, a1, a0, n)], holes: [] });
/** A small flared serif: `at` is the letter's edge (0 or 1), from x0 to x1, narrowing to s0..s1 where it meets the stroke. */
const serif = (at, x0, x1, s0, s1) => { const d = at ? -1 : 1, e = at; return poly([x0, e], [x1, e], [x1 - 0.015, e + d * 0.05], [s1 + 0.03, e + d * 0.085], [s1, e + d * 0.15], [s0, e + d * 0.15], [s0 - 0.03, e + d * 0.085], [x0 + 0.015, e + d * 0.05]); };

// Stems 0.165 of the capital height, thin strokes 0.10; widths and places are the mean of the two pictures [R].
const CAPS = {
  B: { w: 1.10, c: [serif(1, 0, 0.36, 0.115, 0.28), serif(0, 0, 0.36, 0.115, 0.28), poly([0.115, 0], [0.28, 0], [0.28, 1], [0.115, 1]),
    poly([0.25, 0.9], [0.6, 0.9], [0.6, 1], [0.25, 1]), poly([0.25, 0.475], [0.66, 0.475], [0.66, 0.565], [0.25, 0.565]), poly([0.25, 0], [0.62, 0], [0.62, 0.1], [0.25, 0.1]),
    bow(0.6, 0.7375, 0.4, 0.2625, 0.235, 0.1675, -90, 90), bow(0.62, 0.2825, 0.48, 0.2825, 0.305, 0.1875, -90, 90)] },
  V: { w: 1.25, c: [serif(1, 0, 0.42, 0.13, 0.31), serif(1, 0.86, 1.25, 0.99, 1.11), poly([0.115, 1], [0.305, 1], [0.7, 0.15], [0.64, -0.01], [0.565, -0.01]), poly([1.0, 1], [1.115, 1], [0.655, -0.01], [0.58, -0.01], [0.6, 0.12])] },
  L: { w: 0.97, c: [serif(1, 0, 0.39, 0.115, 0.28), serif(0, 0, 0.36, 0.115, 0.28), poly([0.115, 0], [0.28, 0], [0.28, 1], [0.115, 1]), poly([0.25, 0], [0.9, 0], [0.97, 0.25], [0.925, 0.25], [0.82, 0.115], [0.25, 0.1])] },
  G: { w: 1.37, c: [bow(0.64, 0.5, 0.64, 0.515, 0.475, 0.41, 42, 330, 52, 0.01), poly([1.0, 0.775], [1.19, 0.74], [1.2, 0.94], [1.165, 0.94], [1.11, 0.85]), poly([0.93, 0.5], [1.37, 0.5], [1.37, 0.575], [0.93, 0.575]), poly([1.07, 0.52], [1.07, 0.24], [1.18, 0.21], [1.235, 0.3], [1.235, 0.52])] },
  A: { w: 1.31, c: [serif(0, 0, 0.37, 0.12, 0.23), serif(0, 0.85, 1.31, 0.985, 1.17), poly([0.125, 0], [0.235, 0], [0.665, 0.92], [0.7, 1.01], [0.575, 1.01]), poly([0.575, 1.01], [0.735, 1.01], [1.175, 0], [0.985, 0], [0.6, 0.86]), poly([0.32, 0.29], [0.95, 0.29], [0.95, 0.375], [0.32, 0.375])] },
  R: { w: 1.18, c: [serif(1, 0, 0.36, 0.115, 0.28), serif(0, 0, 0.4, 0.115, 0.28), poly([0.115, 0], [0.28, 0], [0.28, 1], [0.115, 1]), poly([0.25, 0.9], [0.56, 0.9], [0.56, 1], [0.25, 1]), poly([0.25, 0.44], [0.6, 0.44], [0.6, 0.535], [0.25, 0.535]),
    bow(0.56, 0.72, 0.42, 0.28, 0.25, 0.185, -90, 90), poly([0.47, 0.46], [0.665, 0.46], [1.04, 0.08], [1.18, 0.055], [1.18, 0], [0.89, 0])] },
  I: { w: 0.42, c: [serif(1, 0, 0.42, 0.125, 0.295), serif(0, 0, 0.42, 0.125, 0.295), poly([0.125, 0], [0.295, 0], [0.295, 1], [0.125, 1])] },
  O: { w: 1.6, c: [{ outer: arc(0.8, 0.5, 0.8, 0.515, 0, 360, 60).slice(0, -1), holes: [arc(0.8, 0.5, 0.625, 0.41, 0, 360, 48).slice(0, -1)] }] },
  C: { w: 1.44, c: [bow(0.8, 0.5, 0.8, 0.515, 0.63, 0.41, 40, 318, 56, 0.01), poly([1.29, 0.763], [1.42, 0.72], [1.44, 0.94], [1.4, 0.94], [1.4, 0.84]), poly([1.278, 0.226], [1.394, 0.155], [1.44, 0.26], [1.37, 0.27])] },
  T: { w: 1.38, c: [poly([0.07, 0.9], [1.31, 0.9], [1.31, 1], [0.07, 1]), poly([0, 0.76], [0.055, 0.76], [0.17, 0.92], [0.12, 1], [0.05, 1]), poly([1.38, 0.76], [1.325, 0.76], [1.21, 0.92], [1.26, 1], [1.33, 1]), poly([0.605, 0], [0.775, 0], [0.775, 0.95], [0.605, 0.95]), serif(0, 0.48, 0.9, 0.605, 0.775)] },
};
// Left edge of each letter, in capital heights [R]: the words are widely and unevenly spaced.
const WORDS = { BVLGARI: [0, 1.52, 3.31, 4.60, 6.35, 8.22, 10.08], OCTO: [0, 1.93, 3.75, 5.6] };

const moved = (list, dx, dy, kx, ky) => { const f = ([x, y]) => [dx + kx * x, dy + ky * y]; return list.map(({ outer, holes }) => ({ outer: outer.map(f), holes: holes.map(h => h.map(f)) })); };

/** 'BVLGARI' or 'OCTO', cap mm tall and centred; width, if given, stretches it to that many mm over all. */
export function wordmark(cap, { word = 'BVLGARI', width = 0 } = {}) {
  const at = WORDS[word], last = at.length - 1, own = at[last] + CAPS[word[last]].w, k = width ? width / own : cap;
  return [...word].flatMap((ch, i) => moved(CAPS[ch].c, (at[i] - own / 2) * k, -cap / 2, k, cap));
}

// --- the one-stroke alphabet: each glyph is a width and its strokes, on a capital height of 1 ---
const O_ = (w, y0 = 0, y1 = 1) => { const r = w / 2, m = Math.min(r, (y1 - y0) / 2); return [...arc(r, y1 - m, r, m, 0, 180, 14), ...arc(r, y0 + m, r, m, 180, 360, 14)]; };
const closed = (p) => Object.assign(p, { closed: true });
const S_ = [...arc(0.32, 0.755, 0.27, 0.245, 25, 262, 16), ...arc(0.33, 0.255, 0.3, 0.255, 82, -155, 16)];
const LINE = {
  A: [0.7, [[0, 0], [0.35, 1], [0.7, 0]], [[0.12, 0.34], [0.58, 0.34]]],
  B: [0.62, [[0, 0.52], [0.36, 0.52], ...arc(0.36, 0.26, 0.26, 0.26, 90, -90, 12), [0, 0], [0, 1], [0.32, 1], ...arc(0.33, 0.76, 0.24, 0.24, 90, -90, 12)]],
  D: [0.68, closed([[0, 0], [0.26, 0], ...arc(0.26, 0.5, 0.42, 0.5, -90, 90, 18), [0, 1]])],
  E: [0.54, [[0.54, 0], [0, 0], [0, 1], [0.52, 1]], [[0, 0.52], [0.46, 0.52]]],
  G: [0.76, [...arc(0.4, 0.5, 0.4, 0.5, 42, 318, 26), [0.74, 0.46], [0.42, 0.46]]],
  H: [0.66, [[0, 0], [0, 1]], [[0.66, 0], [0.66, 1]], [[0, 0.52], [0.66, 0.52]]],
  I: [0.02, [[0.01, 0], [0.01, 1]]],
  J: [0.44, [[0.44, 1], [0.44, 0.24], ...arc(0.22, 0.24, 0.22, 0.24, 0, -180, 12)]],
  L: [0.5, [[0, 1], [0, 0], [0.5, 0]]],
  M: [0.78, [[0, 0], [0, 1], [0.39, 0.12], [0.78, 1], [0.78, 0]]],
  O: [0.8, closed(arc(0.4, 0.5, 0.4, 0.5, 0, 360, 36).slice(0, -1))],
  P: [0.6, [[0, 0], [0, 1], [0.33, 1], ...arc(0.33, 0.735, 0.27, 0.265, 90, -90, 12), [0, 0.47]]],
  R: [0.64, [[0, 0], [0, 1], [0.34, 1], ...arc(0.34, 0.74, 0.26, 0.26, 90, -90, 12), [0, 0.48]], [[0.34, 0.48], [0.64, 0]]],
  S: [0.62, S_],
  T: [0.66, [[0, 1], [0.66, 1]], [[0.33, 1], [0.33, 0]]],
  V: [0.68, [[0, 1], [0.34, 0], [0.68, 1]]],
  W: [0.98, [[0, 1], [0.25, 0], [0.49, 1], [0.73, 0], [0.98, 1]]],
  X: [0.66, [[0, 0], [0.64, 1]], [[0.02, 1], [0.66, 0]]],
  Y: [0.66, [[0, 1], [0.33, 0.46], [0.66, 1]], [[0.33, 0.46], [0.33, 0]]],
  c: [0.46, arc(0.25, 0.355, 0.24, 0.355, 48, 312, 18)],
  e: [0.48, [[0.01, 0.38], [0.48, 0.38], ...arc(0.245, 0.355, 0.24, 0.355, 8, 318, 22)]],
  i: [0.02, [[0.01, 0], [0.01, 0.71]], [[0.01, 0.9], [0.01, 1]]],
  r: [0.27, [[0, 0], [0, 0.71]], [[0, 0.4], [0.05, 0.6], [0.15, 0.7], [0.27, 0.69]]],
  t: [0.28, [[0.12, 0.95], [0.12, 0.14], [0.17, 0.03], [0.28, 0.01]], [[0, 0.7], [0.27, 0.7]]],
  0: [0.52, closed(O_(0.52))], 1: [0.24, [[0, 0.74], [0.24, 1], [0.24, 0]]],
  3: [0.52, [...arc(0.26, 0.76, 0.23, 0.24, 160, -88, 14), ...arc(0.26, 0.265, 0.26, 0.265, 88, -160, 16)]],
  4: [0.56, [[0.42, 0], [0.42, 1], [0, 0.28], [0.56, 0.28]]],
  5: [0.52, [[0.48, 1], [0.1, 1], [0.04, 0.5], ...arc(0.26, 0.32, 0.26, 0.32, 125, -155, 20)]],
  6: [0.52, [[0.42, 0.98], [0.2, 0.75], [0.02, 0.4], ...arc(0.26, 0.31, 0.26, 0.31, 165, 505, 26)]],
  8: [0.52, closed(arc(0.26, 0.76, 0.23, 0.24, 0, 360, 24).slice(0, -1)), closed(arc(0.26, 0.265, 0.26, 0.265, 0, 360, 26).slice(0, -1))],
  9: [0.52, [...arc(0.26, 0.69, 0.26, 0.31, -15, 325, 26), [0.5, 0.6], [0.32, 0.25], [0.1, 0.02]]],
  '-': [0.34, [[0, 0.46], [0.34, 0.46]]], '(': [0.2, arc(0.62, 0.45, 0.62, 0.8, 140, 220, 12)], ')': [0.2, arc(-0.42, 0.45, 0.62, 0.8, 40, -40, 12)],
};

/** One stroke w wide as pieces: a quad for each step, mitred where the line bends gently, with a round at a sharp corner. */
function stroke(p, w, k) {
  const pts = p.map(([x, y]) => [x * k, y * k]), n = pts.length, loop = !!p.closed, steps = loop ? n : n - 1, out = [];
  const dir = (i) => { const a = pts[(i + n) % n], b = pts[(i + 1 + n) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const offset = (i, d, other) => {   // half a width to the left of point i, for the step running along d
    const cos = other ? d[0] * other[0] + d[1] * other[1] : -1;
    if (cos < 0.86) return [-d[1] * w / 2, d[0] * w / 2];
    const nx = -(d[1] + other[1]), ny = d[0] + other[0], l = Math.hypot(nx, ny), m = w / 2 / ((nx * -d[1] + ny * d[0]) / l);
    return [nx / l * m, ny / l * m];
  };
  for (let i = 0; i < steps; i++) {
    const d = dir(i), before = loop || i ? dir(i - 1) : null, after = loop || i < steps - 1 ? dir(i + 1) : null, a = pts[i], b = pts[(i + 1) % n];
    const u = offset(i, d, before), v = offset(i + 1, d, after);
    out.push(poly([a[0] - u[0], a[1] - u[1]], [b[0] - v[0], b[1] - v[1]], [b[0] + v[0], b[1] + v[1]], [a[0] + u[0], a[1] + u[1]]));
    if (after && d[0] * after[0] + d[1] * after[1] < 0.86) out.push({ outer: arc(b[0], b[1], w / 2, w / 2, 0, 360, 12).slice(0, -1), holes: [] });
  }
  return out;
}

/** Plain letters one by one: { list: [{ x (its middle), contours (centred) }], width }. w: line width, gap: between letters, both in capital heights. */
export function letters(str, cap, { w = 0.13, gap = 0.26, space = 0.42, narrow = 1 } = {}) {
  let x = 0; const list = [];
  for (const ch of str) {
    if (ch === ' ') { x += space; continue; }
    const [adv, ...strokes] = LINE[ch], wide = adv * narrow;
    const fit = (p) => Object.assign(p.map(([a, b]) => [(a - adv / 2) * narrow, b - 0.5]), { closed: p.closed });
    list.push({ x: x + wide / 2, contours: strokes.flatMap(p => stroke(fit(p), w * cap, cap)) });
    x += wide + gap;
  }
  const width = (x - gap) * cap;
  for (const l of list) l.x = l.x * cap - width / 2;
  return { list, width };
}
/** Plain letters on a straight line, centred. width, if given, spreads the letters to that many mm. */
export function plain(str, cap, { width = 0, ...o } = {}) {
  const t = letters(str, cap, o), s = width ? width / t.width : 1;
  return t.list.flatMap(l => moved(l.contours, l.x * s, 0, 1, 1));
}
/** Plain letters round a circle of radius r about the origin, middle at `mid` degrees clockwise from 12, tops outward; inward: tops to the centre, read along the bottom. */
export function onArc(str, cap, r, mid, { inward = false, ...o } = {}) {
  const t = letters(str, cap, o);
  return t.list.flatMap(l => { const a = mid + (inward ? -1 : 1) * l.x / r * 360 / TAU, q = a * TAU / 360; return place(l.contours, { x: r * Math.sin(q), y: r * Math.cos(q), turn: -a + (inward ? 180 : 0) }); });
}

/**
 * Contours turned by `turn` degrees anticlockwise and moved to (x, y) in the watch's axes. behind: they are read from
 * behind the watch, so x is still the watch's own but the letters are mirrored and `turn` is as seen from behind.
 */
export function place(contours, { x = 0, y = 0, turn = 0, behind = false } = {}) {
  const c = Math.cos(turn * TAU / 360), s = Math.sin(turn * TAU / 360), m = behind ? -1 : 1;
  const f = ([u, v]) => [x + m * (u * c - v * s), y + u * s + v * c];
  return contours.map(({ outer, holes }) => ({ outer: outer.map(f), holes: holes.map(h => h.map(f)) }));
}

/** The contours as one flat sheet at height z, facing +Z (or -Z with down). UVs in mm / BRUSH_TILE. */
export function sheet(contours, z, down = false) {
  const P = [], N = [], U = [], I = [];
  for (const { outer, holes } of contours) {
    const v = (l) => l.map(([x, y]) => new THREE.Vector2(x, y)), at = P.length / 3, all = [outer, ...holes].flat();
    for (const [x, y] of all) { P.push(x, y, z); N.push(0, 0, down ? -1 : 1); U.push(y / BRUSH_TILE, x / BRUSH_TILE); }
    for (const t of THREE.ShapeUtils.triangulateShape(v(outer), holes.map(v))) {
      const [a, b, c] = t, k = (all[b][0] - all[a][0]) * (all[c][1] - all[a][1]) - (all[b][1] - all[a][1]) * (all[c][0] - all[a][0]);
      if (Math.abs(k) < 1e-12) continue;
      I.push(at + a, ...((k > 0) !== down ? [at + b, at + c] : [at + c, at + b]));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}
