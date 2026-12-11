// The twelve applied numerals: blue figures standing on the dial, all upright, each with a rounded top edge.
// The 12 and the 6 are cut away where the sub-dials take their place.
// Every figure is an outline traced from the front picture (research file, "front"), splined smooth and raised into
// a solid with its own counters, so no curve shows a facet at close range.
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, polyArea } from '../../kit/geo.js';
import { D } from './dims.js';

const STEP = 0.03;       // longest step along a curve, mm
const EDGE = 0.05;       // radius of the rounded edge between the sides and the top face
const EDGE_ROWS = 4;     // strips across that rounded edge
const SINK = 0.02;       // how far the foot goes into the dial, so that no light shows under it
const CUT_GAP = 0.12;    // the 12 and the 6 stop this far outside the edge of their sub-dial
const CUT_EDGE = 0.07;   // radius of the corners where that cut meets a figure's outline

const END = 0.065, NOTCH = 0.04;   // corner radii: the end of a stroke, and an inside corner where two strokes meet

/** A rounded oval (a superellipse) as smooth outline points, anticlockwise. */
function oval(a, b, power = 2.12, count = 28) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const t = TAU * i / count, c = Math.cos(t), s = Math.sin(t);
    out.push([a * Math.sign(c) * Math.pow(Math.abs(c), 2 / power), b * Math.sign(s) * Math.pow(Math.abs(s), 2 / power), 0]);
  }
  return out;
}

// The figures, mm, each about its own middle. A figure is a list of outlines: the first is its outside, the rest
// its counters. Every outline is listed anticlockwise as points [x, y, corner]: corner 0 is a point on a smooth curve,
// anything else is a sharp corner rounded to that radius. Traced from the picture; the foot of the 2 is hidden there
// by the minute hand and is drawn flat to the width of its bowl, and the 0 is the oval that best fits the traced one.
const FIGURES = {
  1: [[[-0.195, -1.115, END], [0.195, -1.115, END], [0.195, 1.115, END], [-0.195, 1.115, END]]],
  0: [oval(1.11, 1.205), oval(0.76, 0.94)],
  2: [[
    [-1.27, 1.04, END], [-1.03, 0.83, END], [-0.70, 1.00, 0], [-0.42, 1.07, 0], [-0.13, 1.09, 0], [0.16, 1.06, 0],
    [0.40, 0.90, 0], [0.49, 0.63, 0], [0.38, 0.37, 0], [0.15, 0.20, 0], [-0.12, 0.08, 0], [-0.39, -0.02, 0],
    [-0.66, -0.13, 0], [-0.92, -0.25, 0], [-1.16, -0.42, 0], [-1.29, -0.68, 0], [-1.28, -1.04, END], [0.86, -1.04, END],
    [0.86, -0.71, END], [-0.80, -0.71, 0.03], [-0.52, -0.39, 0], [-0.25, -0.29, 0], [0.02, -0.20, 0], [0.28, -0.09, 0],
    [0.53, 0.04, 0], [0.74, 0.23, 0], [0.82, 0.50, 0], [0.80, 0.78, 0], [0.68, 1.04, 0], [0.46, 1.21, 0],
    [0.19, 1.31, 0], [-0.10, 1.35, 0], [-0.38, 1.35, 0], [-0.66, 1.30, 0], [-0.93, 1.21, 0],
  ]],
  3: [[
    [-1.02, 0.83, END], [-0.79, 0.62, END], [-0.42, 0.83, 0], [-0.17, 0.92, 0], [0.10, 0.94, 0], [0.36, 0.90, 0],
    [0.55, 0.72, 0], [0.57, 0.46, 0], [0.38, 0.28, 0], [0.13, 0.21, 0], [-0.23, 0.17, 0.075], [-0.23, -0.06, 0.075],
    [0.29, -0.06, 0], [0.54, -0.16, 0], [0.67, -0.41, 0], [0.58, -0.66, 0], [0.36, -0.82, 0], [0.10, -0.89, 0],
    [-0.18, -0.88, 0], [-0.45, -0.83, 0], [-0.80, -0.67, END], [-1.00, -0.91, END], [-0.72, -1.05, 0],
    [-0.37, -1.14, 0], [-0.08, -1.18, 0], [0.21, -1.18, 0], [0.49, -1.12, 0], [0.76, -1.00, 0], [0.96, -0.80, 0],
    [1.02, -0.51, 0], [0.97, -0.23, 0], [0.77, 0.09, NOTCH], [0.93, 0.42, 0], [0.91, 0.72, 0], [0.77, 0.96, 0],
    [0.52, 1.11, 0], [0.24, 1.17, 0], [-0.05, 1.18, 0], [-0.34, 1.14, 0], [-0.62, 1.05, 0],
  ]],
  4: [[
    [-0.33, 1.17, END], [-0.43, 0.80, 0], [-0.55, 0.54, 0], [-0.69, 0.31, 0], [-0.84, 0.08, 0], [-1.01, -0.14, 0],
    [-1.15, -0.37, 0], [-1.15, -0.75, END], [0.48, -0.75, NOTCH], [0.48, -1.18, END], [0.86, -1.18, END],
    [0.86, -0.75, NOTCH], [1.14, -0.75, END], [1.14, -0.47, END], [0.86, -0.47, NOTCH], [0.86, 1.17, END],
  ], [
    [0.06, 0.90, NOTCH], [-0.78, -0.47, NOTCH], [0.48, -0.47, NOTCH], [0.48, 0.90, NOTCH],
  ]],
  5: [[
    [-1.01, 1.20, END], [-1.00, 0.03, 0.12], [-0.68, 0.03, 0], [-0.40, 0.09, 0], [-0.11, 0.12, 0], [0.17, 0.10, 0],
    [0.47, 0.00, 0], [0.65, -0.29, 0], [0.64, -0.56, 0], [0.49, -0.77, 0], [0.25, -0.89, 0], [-0.01, -0.92, 0],
    [-0.27, -0.89, 0], [-0.53, -0.82, 0], [-0.87, -0.68, END], [-1.05, -0.92, END], [-0.69, -1.09, 0],
    [-0.42, -1.17, 0], [-0.13, -1.21, 0], [0.15, -1.19, 0], [0.43, -1.13, 0], [0.70, -1.02, 0], [0.92, -0.84, 0],
    [1.04, -0.58, 0], [1.05, -0.30, 0], [0.95, -0.03, 0], [0.77, 0.19, 0], [0.52, 0.34, 0], [0.25, 0.41, 0],
    [-0.04, 0.42, 0], [-0.33, 0.40, 0], [-0.67, 0.40, NOTCH], [-0.57, 0.93, NOTCH], [0.86, 0.93, END],
    [0.87, 1.20, END],
  ]],
  7: [[
    [-0.97, 1.21, END], [-0.97, 0.94, END], [0.61, 0.95, NOTCH], [0.35, 0.59, 0], [0.18, 0.37, 0], [0.02, 0.14, 0],
    [-0.14, -0.10, 0], [-0.27, -0.33, 0], [-0.40, -0.58, 0], [-0.51, -0.84, 0], [-0.59, -1.21, END],
    [-0.11, -1.21, END], [-0.03, -0.84, 0], [0.08, -0.57, 0], [0.20, -0.33, 0], [0.34, -0.07, 0], [0.50, 0.16, 0],
    [0.67, 0.39, 0], [0.83, 0.61, 0], [0.94, 0.86, 0], [0.95, 1.22, END],
  ]],
  8: [[
    [-0.81, 0.13, 0.06], [-1.04, -0.12, 0], [-1.15, -0.34, 0], [-1.16, -0.58, 0], [-1.05, -0.84, 0], [-0.85, -1.03, 0],
    [-0.59, -1.14, 0], [-0.30, -1.19, 0], [-0.01, -1.21, 0], [0.29, -1.18, 0], [0.58, -1.12, 0], [0.85, -1.01, 0],
    [1.08, -0.83, 0], [1.16, -0.55, 0], [1.08, -0.26, 0], [0.89, 0.06, 0.06], [1.06, 0.39, 0], [1.04, 0.67, 0],
    [0.92, 0.92, 0], [0.69, 1.08, 0], [0.43, 1.16, 0], [0.15, 1.21, 0], [-0.14, 1.21, 0], [-0.41, 1.17, 0],
    [-0.68, 1.09, 0], [-0.92, 0.94, 0], [-1.06, 0.70, 0], [-1.05, 0.42, 0],
  ], [
    [0.56, -0.12, 0], [0.18, -0.03, 0], [-0.12, -0.03, 0], [-0.41, -0.08, 0], [-0.62, -0.27, 0], [-0.77, -0.52, 0],
    [-0.69, -0.78, 0], [-0.42, -0.90, 0], [-0.12, -0.94, 0], [0.17, -0.92, 0], [0.46, -0.85, 0], [0.69, -0.68, 0],
    [0.75, -0.40, 0],
  ], [
    [-0.67, 0.57, 0], [-0.60, 0.37, 0], [-0.43, 0.26, 0], [-0.17, 0.21, 0], [0.10, 0.22, 0], [0.35, 0.27, 0],
    [0.58, 0.40, 0], [0.66, 0.65, 0], [0.49, 0.90, 0], [0.15, 0.96, 0], [-0.10, 0.96, 0], [-0.35, 0.92, 0],
    [-0.54, 0.77, 0],
  ]],
  9: [[
    [-1.08, -0.01, 0], [-0.88, -0.19, 0], [-0.58, -0.26, 0], [-0.33, -0.32, 0], [-0.07, -0.34, 0], [0.19, -0.31, 0],
    [0.44, -0.25, 0], [0.80, -0.04, NOTCH], [0.72, -0.48, 0], [0.54, -0.71, 0], [0.28, -0.85, 0], [0.00, -0.89, 0],
    [-0.29, -0.87, 0], [-0.58, -0.80, 0], [-0.93, -0.62, END], [-1.07, -0.92, END], [-0.88, -1.02, 0],
    [-0.67, -1.09, 0], [-0.39, -1.16, 0], [-0.09, -1.19, 0], [0.21, -1.17, 0], [0.49, -1.09, 0], [0.74, -0.94, 0],
    [0.95, -0.71, 0], [1.07, -0.45, 0], [1.11, -0.15, 0], [1.13, 0.14, 0], [1.11, 0.44, 0], [0.98, 0.72, 0],
    [0.80, 0.94, 0], [0.56, 1.10, 0], [0.28, 1.17, 0], [-0.01, 1.19, 0], [-0.30, 1.17, 0], [-0.58, 1.10, 0],
    [-0.85, 0.99, 0], [-1.06, 0.80, 0], [-1.17, 0.53, 0], [-1.15, 0.24, 0],
  ], [
    [0.56, 0.82, 0], [0.19, 0.91, 0], [-0.09, 0.92, 0], [-0.37, 0.87, 0], [-0.61, 0.73, 0], [-0.76, 0.49, 0],
    [-0.80, 0.22, 0], [-0.58, 0.05, 0], [-0.31, -0.04, 0], [-0.03, -0.06, 0], [0.25, -0.03, 0], [0.52, 0.07, 0],
    [0.71, 0.27, 0], [0.74, 0.54, 0],
  ]],
};
// The 6 is the 9 turned half a turn.
FIGURES[6] = FIGURES[9].map(outline => outline.map(([x, y, c]) => [-x, -y, c]));

// Where each numeral's box is centred, and the figures in it with the x of each one's middle within the box.
// The 12, 3, 6 and 9 are on dims.js's radii. The others are as measured on the picture: they do not sit on one
// radius there (the wide 10 is 0.7 further in than the 2), and on dims.js's single radius the 10 would touch its bead.
const NUMERALS = [
  { at: [0, D.numeralR], figures: [[1, -1.385], [2, 0.505]], cut: [0, D.subY] },
  { at: [7.4, 12.45], figures: [[1, 0]] },
  { at: [12.5, 7.3], figures: [[2, 0]] },
  { at: [D.numeralR + 0.2, 0], figures: [[3, 0]] },
  { at: [11.95, -7.5], figures: [[4, 0]] },
  { at: [7.6, -12.3], figures: [[5, 0]] },
  { at: [0, -D.numeralR], figures: [[6, 0]], cut: [0, -D.subY] },
  { at: [-7.4, -12.3], figures: [[7, 0]] },
  { at: [-12.05, -7.5], figures: [[8, 0]] },
  { at: [-(D.numeralR + 0.2), 0], figures: [[9, 0]] },
  { at: [-11.55, 7.4], figures: [[1, -1.3425], [0, 0.4275]] },
  { at: [-6.7, 12.45], figures: [[1, -0.745], [1, 0.745]] },
];

const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/**
 * One closed outline from runs of points that meet at corners. Each run is { radius, pts }: pts go from one corner to
 * the next, both included, and radius is that of the corner the run starts at. Every corner is rounded to its radius.
 */
function joined(runs) {
  const length = (pts) => { let s = 0; for (let i = 1; i < pts.length; i++) s += dist(pts[i - 1], pts[i]); return s; };
  // How far back from each corner its rounding starts: radius / tan(half the corner's angle), within the runs' lengths.
  const m = runs.length;
  runs.forEach((run, k) => {
    const prev = runs[(k + m - 1) % m].pts, here = run.pts;
    const c = here[0], a = prev[prev.length - 2], b = here[1];
    const ua = [(a[0] - c[0]) / dist(a, c), (a[1] - c[1]) / dist(a, c)], ub = [(b[0] - c[0]) / dist(b, c), (b[1] - c[1]) / dist(b, c)];
    const half = Math.acos(Math.min(1, Math.max(-1, ua[0] * ub[0] + ua[1] * ub[1]))) / 2;
    run.lead = Math.min(run.radius / Math.tan(half), 0.45 * length(prev), 0.45 * length(here));
  });
  /** The part of a run left when `d0` is cut from its start and `d1` from its end. */
  const trim = (pts, d0, d1) => {
    const cut = (list, d) => {
      let i = 1, left = d;
      while (i < list.length - 1 && dist(list[i - 1], list[i]) <= left) { left -= dist(list[i - 1], list[i]); i++; }
      const a = list[i - 1], b = list[i], t = left / dist(a, b);
      return [[a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], ...list.slice(i)];
    };
    return cut(cut(pts, d0).reverse(), d1).reverse();
  };
  const out = [];
  for (let k = 0; k < m; k++) {
    const run = runs[k], next = runs[(k + 1) % m];
    const kept = trim(run.pts, run.lead, next.lead);
    out.push(...kept);
    // Round the corner at the end of this run: a true arc, tangent to both runs where they were cut back.
    const a = kept[kept.length - 1], c = next.pts[0], b = trim(next.pts, next.lead, 0)[0];
    const la = dist(a, c), lb = dist(b, c), l = Math.min(la, lb);
    const ua = [(a[0] - c[0]) / la, (a[1] - c[1]) / la], ub = [(b[0] - c[0]) / lb, (b[1] - c[1]) / lb];
    const half = Math.acos(Math.min(1, Math.max(-1, ua[0] * ub[0] + ua[1] * ub[1]))) / 2;
    const bl = Math.hypot(ua[0] + ub[0], ua[1] + ub[1]);
    if (bl < 1e-6 || half < 1e-3) continue;
    const reach = l / Math.cos(half), radius = l * Math.tan(half);
    const o = [c[0] + (ua[0] + ub[0]) / bl * reach, c[1] + (ua[1] + ub[1]) / bl * reach];
    const a0 = Math.atan2(c[1] + ua[1] * l - o[1], c[0] + ua[0] * l - o[0]);
    let sweep = Math.atan2(c[1] + ub[1] * l - o[1], c[0] + ub[0] * l - o[0]) - a0;
    if (sweep > Math.PI) sweep -= TAU;
    if (sweep < -Math.PI) sweep += TAU;
    const steps = Math.max(8, Math.ceil(Math.abs(sweep) * radius / (STEP * 0.4)));
    for (let k2 = 1; k2 < steps; k2++) {
      const t = a0 + sweep * k2 / steps;
      out.push([o[0] + radius * Math.cos(t), o[1] + radius * Math.sin(t)]);
    }
  }
  return out;
}


/**
 * A dense closed outline from an outline of smooth points and corners. Between corners the curve is a centripetal
 * Catmull-Rom spline through the smooth points; each corner is rounded to its own radius.
 */
function trace(outline) {
  const n = outline.length;
  const first = outline.findIndex(p => p[2] > 0);
  // The stretch from point i to the next: straight between two corners, otherwise a span of the spline.
  const span = (i) => {
    const p1 = outline[i], p2 = outline[(i + 1) % n];
    if (p1[2] > 0 && p2[2] > 0) return [[p1[0], p1[1]]];
    const before = outline[(i + n - 1) % n], after = outline[(i + 2) % n];
    const p0 = p1[2] > 0 ? [2 * p1[0] - p2[0], 2 * p1[1] - p2[1]] : before;
    const p3 = p2[2] > 0 ? [2 * p2[0] - p1[0], 2 * p2[1] - p1[1]] : after;
    const t0 = 0, t1 = t0 + Math.sqrt(dist(p0, p1)), t2 = t1 + Math.sqrt(dist(p1, p2)), t3 = t2 + Math.sqrt(dist(p2, p3));
    const mix = (a, b, ta, tb, t) => [(a[0] * (tb - t) + b[0] * (t - ta)) / (tb - ta), (a[1] * (tb - t) + b[1] * (t - ta)) / (tb - ta)];
    const steps = Math.max(2, Math.ceil(dist(p1, p2) / STEP)), out = [];
    for (let k = 0; k < steps; k++) {
      const t = t1 + (t2 - t1) * k / steps;
      const a1 = mix(p0, p1, t0, t1, t), a2 = mix(p1, p2, t1, t2, t), a3 = mix(p2, p3, t2, t3, t);
      out.push(mix(mix(a1, a2, t0, t2, t), mix(a2, a3, t1, t3, t), t1, t2, t));
    }
    return out;
  };
  if (first < 0) {
    const out = [];
    for (let i = 0; i < n; i++) out.push(...span(i));
    return out;
  }

  // The runs from each corner to the next, both corner points included.
  const runs = [];
  for (let k = 0, i = first; k < n; k++, i = (i + 1) % n) {
    if (outline[i][2] > 0) runs.push({ radius: outline[i][2], pts: [] });
    runs[runs.length - 1].pts.push(...span(i));
    const next = outline[(i + 1) % n];
    if (next[2] > 0) runs[runs.length - 1].pts.push([next[0], next[1]]);
  }
  return joined(runs);
}

/** The dense outlines of a figure, about the middle of its box: the outside anticlockwise, the counters clockwise. */
function figure(name) {
  const loops = FIGURES[name].map((outline, i) => { const pts = trace(outline); return i === 0 ? pts : pts.reverse(); });
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const [x, y] of loops[0]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  return loops.map(pts => pts.map(([x, y]) => [x - cx, y - cy]));
}

/**
 * What is left of a set of outlines (solid on the left of each) outside the circle of radius r about (cx, cy).
 * Each outline is followed while it is outside the circle; where it goes in, the circle itself is followed clockwise
 * to the next place an outline comes out. The corners this makes are rounded to CUT_EDGE.
 */
function cutByCircle(loops, cx, cy, r) {
  const inside = (p) => Math.hypot(p[0] - cx, p[1] - cy) < r;
  const crossings = [];
  const kept = [];
  loops.forEach((pts, loop) => {
    const own = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      if (inside(a) === inside(b)) continue;
      // where the step from a to b meets the circle
      const dx = b[0] - a[0], dy = b[1] - a[1], fx = a[0] - cx, fy = a[1] - cy;
      const qa = dx * dx + dy * dy, qb = 2 * (fx * dx + fy * dy), qc = fx * fx + fy * fy - r * r;
      const root = Math.sqrt(Math.max(0, qb * qb - 4 * qa * qc));
      const t = inside(a) ? (-qb + root) / (2 * qa) : (-qb - root) / (2 * qa);
      const pt = [a[0] + dx * t, a[1] + dy * t];
      own.push({ loop, step: i, pt, angle: Math.atan2(pt[1] - cy, pt[0] - cx), leaving: inside(a), used: false });
    }
    if (!own.length && !inside(pts[0])) kept.push(pts);
    own.forEach((c, k) => { c.next = own[(k + 1) % own.length]; });
    crossings.push(...own);
  });
  const leaving = crossings.filter(c => c.leaving);
  for (const start of leaving) {
    if (start.used) continue;
    const runs = [];
    let at = start;
    do {
      at.used = true;
      const out = [at.pt];
      const pts = loops[at.loop], entry = at.next;
      for (let i = (at.step + 1) % pts.length; ; i = (i + 1) % pts.length) { out.push(pts[i]); if (i === entry.step) break; }
      out.push(entry.pt);
      runs.push({ radius: CUT_EDGE, pts: out });
      // clockwise round the circle to the nearest place an outline comes out
      const turn = (c) => { const d = entry.angle - c.angle; return d > 1e-9 ? d : d + TAU; };
      const exit = leaving.reduce((best, c) => (turn(c) < turn(best) ? c : best));
      const sweep = turn(exit), steps = Math.ceil(sweep * r / STEP);
      const wall = [entry.pt];
      for (let s = 1; s < steps; s++) {
        const a = entry.angle - sweep * s / steps;
        wall.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
      }
      wall.push(exit.pt);
      runs.push({ radius: CUT_EDGE, pts: wall });
      at = exit;
    } while (at !== start);
    kept.push(joined(runs));
  }
  return kept;
}

/** True when the point is inside the closed outline. */
function within(p, pts) {
  let odd = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i], b = pts[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < a[0] + (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1])) odd = !odd;
  }
  return odd;
}

/**
 * Raise a set of outlines (outsides anticlockwise, counters clockwise, so the solid is on the left of each) into a
 * solid from z0 to z1: upright sides, a rounded edge of radius EDGE, a flat top. Normals are those of the true
 * surface, so curved sides shade smoothly; only a real corner in the outline makes a crease.
 * Appends to the position and normal lists P and N.
 */
function raise(loops, z0, z1, P, N) {
  const crease = Math.cos(35 * DEG);
  const tops = [];
  for (const pts of loops) {
    const n = pts.length;
    // Outward normal of each step (to the right of travel), then at each point the normal of the step arriving
    // and of the step leaving: the same unless the outline turns a real corner there.
    const stepN = pts.map((a, i) => { const b = pts[(i + 1) % n], l = dist(a, b) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
    const arrive = [], leave = [], inset = [];
    for (let i = 0; i < n; i++) {
      const u = stepN[(i + n - 1) % n], v = stepN[i];
      const mx = u[0] + v[0], my = u[1] + v[1], ml = Math.hypot(mx, my) || 1;
      const mid = [mx / ml, my / ml], cos = u[0] * v[0] + u[1] * v[1];
      if (cos < crease) { arrive.push(u); leave.push(v); } else { arrive.push(mid); leave.push(mid); }
      // The direction the point moves in as the edge is rounded: along the bisector, further at a mitre.
      const k = 1 / Math.max(0.5, Math.sqrt((1 + cos) / 2));
      inset.push([mid[0] * k, mid[1] * k]);
    }
    // Rows up the side: the foot, then round the edge from upright to flat.
    const rows = [{ d: 0, z: z0, c: 1, s: 0 }];
    for (let k = 0; k <= EDGE_ROWS; k++) {
      const a = (Math.PI / 2) * k / EDGE_ROWS;
      rows.push({ d: EDGE * (1 - Math.cos(a)), z: z1 - EDGE + EDGE * Math.sin(a), c: Math.cos(a), s: Math.sin(a) });
    }
    const put = (i, row, nor) => {
      P.push(pts[i][0] - inset[i][0] * row.d, pts[i][1] - inset[i][1] * row.d, row.z);
      N.push(nor[0] * row.c, nor[1] * row.c, row.s);
    };
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      for (let k = 0; k + 1 < rows.length; k++) {
        const lo = rows[k], hi = rows[k + 1];
        put(i, lo, leave[i]); put(j, lo, arrive[j]); put(j, hi, arrive[j]);
        put(i, lo, leave[i]); put(j, hi, arrive[j]); put(i, hi, leave[i]);
      }
    }
    tops.push(pts.map((p, i) => [p[0] - inset[i][0] * EDGE, p[1] - inset[i][1] * EDGE]));
  }
  // The flat top: each outside with the counters that lie in it.
  const outsides = tops.filter(t => polyArea(t) > 0), counters = tops.filter(t => polyArea(t) <= 0);
  for (const outer of outsides) {
    const holes = counters.filter(h => within(h[0], outer));
    const all = [outer, ...holes].flat();
    const v2 = (list) => list.map(p => new THREE.Vector2(p[0], p[1]));
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v2(outer), holes.map(v2))) {
      const A = all[a], B = all[b], C = all[c];
      const up = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0;
      for (const v of up ? [A, B, C] : [A, C, B]) { P.push(v[0], v[1], z1); N.push(0, 0, 1); }
    }
  }
}

export async function buildNumerals({ F, report }) {
  const group = new THREE.Group();
  group.name = 'numerals';

  const shapes = {};
  const P = [], N = [];
  NUMERALS.forEach((numeral, index) => {
    const hour = index === 0 ? 12 : index;
    let loops = [];
    for (const [name, x] of numeral.figures) {
      shapes[name] = shapes[name] || figure(name);
      for (const pts of shapes[name]) loops.push(pts.map(p => [p[0] + numeral.at[0] + x, p[1] + numeral.at[1]]));
    }
    if (numeral.cut) loops = cutByCircle(loops, numeral.cut[0], numeral.cut[1], D.subR + CUT_GAP);
    if (!loops.length) report.warnings.push(`numerals: nothing is left of the ${hour}`);
    // Nothing may reach the beads' ring, or stand inside a sub-dial.
    let reach = 0;
    for (const pts of loops) for (const p of pts) reach = Math.max(reach, Math.hypot(p[0], p[1]));
    if (reach > D.dotR - 0.65 / 2 - 0.15) report.warnings.push(`numerals: the ${hour} reaches r ${reach.toFixed(2)}, into the ring of beads`);
    raise(loops, D.dialZ - SINK, D.numeralTop, P, N);
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  const mesh = new THREE.Mesh(geo, F.blue);
  mesh.name = 'applied numerals';
  mesh.castShadow = true; mesh.receiveShadow = true;
  group.add(mesh);

  if (Math.abs(D.numeralTop - D.dialZ - 0.3) > 0.05) report.warnings.push('numerals: they do not stand 0.3 over the dial');
  report.numerals = { triangles: P.length / 9 };
  return { group };
}
