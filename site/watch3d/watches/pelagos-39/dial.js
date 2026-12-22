// The dial of the Tudor Pelagos 39: the flat black sunray disc and its print, the raised red PELAGOS, the solid lume
// blocks at the hours and the blasted 45 degree flange with its white minute ticks. The hands are hands.js's.
// Millimetres; the dial faces +Z, 12 o'clock is +Y. Sizes come from dims.js; letterforms were drawn from the macro
// photographs, where the small lines are set in a light grotesque (Arial's proportions) and TUDOR in its own slab serif.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, lathe, bevelPlate, merge, rng } from '../../kit/geo.js';
import { D, DIAL } from './dims.js';
import { COL } from './finish.js';

const HALF = 13;                    // half-extent of the dial canvases, mm
const SIZE = 4096, SURF_SIZE = 2048;
const RED = { high: 0.045, bevel: 0.02 };      // PELAGOS stands this far off the dial
const BLOCK_EDGE = 0.055;           // the rounding of a lume block's top edge
const TICK_HIGH = 0.02;             // the ticks' paint over the flange
// NOT IN DIMS: SWISS and MADE. dims gives r 12.3 (the middle of the letters) and cap 0.6; on flat-26.jpg and on the
// Teddy macro the capitals are 0.52 to 0.54 high, so the baseline is at 12.6. Angles are the first and last letters' middles.
const SWISS = { base: 12.6, cap: 0.55, words: [['SWISS', -16.3, -7.9], ['MADE', 8.1, 15.6]] };

const css = c => '#' + c.toString(16).padStart(6, '0');
const chan = v => Math.round(v * 255);

// ---------------------------------------------------------------------------------------------
// The small lines' alphabet. A letter is drawn 1 tall in a box `w` wide with strokes `t` thick, as a list of pieces:
// { poly } a filled outline, or { line, closed } a centre line `t` thick. Widths change without the strokes changing.

/** A path of straight lines and curves, sampled into points. */
function pen(x, y) {
  const pts = [[x, y]];
  const p = {
    pts,
    l(a, b) { pts.push([a, b]); return p; },
    c(ax, ay, bx, by, ex, ey, n = 9) {
      const [sx, sy] = pts[pts.length - 1];
      for (let i = 1; i <= n; i++) {
        const u = i / n, v = 1 - u, k0 = v * v * v, k1 = 3 * v * v * u, k2 = 3 * v * u * u, k3 = u * u * u;
        pts.push([k0 * sx + k1 * ax + k2 * bx + k3 * ex, k0 * sy + k1 * ay + k2 * by + k3 * ey]);
      }
      return p;
    },
  };
  return p;
}
/** Part of a slightly squared ellipse from angle a0 to a1, degrees anticlockwise from +x. */
function oval(cx, cy, rx, ry, a0 = 0, a1 = 360, n = 40, square = 2.15) {
  const out = [], e = 2 / square, count = a1 - a0 >= 360 ? n : n + 1;
  for (let i = 0; i < count; i++) {
    const a = (a0 + (a1 - a0) * i / n) * DEG, c = Math.cos(a), s = Math.sin(a);
    out.push([cx + rx * Math.sign(c) * Math.abs(c) ** e, cy + ry * Math.sign(s) * Math.abs(s) ** e]);
  }
  return out;
}
const bar = (x0, y0, x1, y1) => ({ poly: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] });
const line = pts => ({ line: pts });

const LETTER = {
  A: (w, t) => {
    const e = 1.08 * t, a = 0.6 * t, y = (w / 2 - e) / (w / 2 - a);
    return [{ poly: [[0, 0], [e, 0], [w / 2, y], [w - e, 0], [w, 0], [w / 2 + a, 1], [w / 2 - a, 1]] }, bar(w * 0.2, 0.29, w * 0.8, 0.29 + t * 0.92)];
  },
  C: (w, t) => [line(oval(w / 2 + 0.02, 0.5, w / 2 + 0.02 - t / 2, 0.512 - t / 2, 33, 328))],
  D: (w, t) => {
    const h = t / 2, R = w - h;
    return [bar(0, 0, t, 1), line(pen(h, 1 - h).l(w * 0.45, 1 - h).c(w * 0.84, 1 - h, R, 0.8, R, 0.5).c(R, 0.2, w * 0.84, h, w * 0.45, h).l(h, h).pts)];
  },
  E: (w, t) => [bar(0, 0, t, 1), bar(t / 2, 0, w, t), bar(t / 2, 0.47, w * 0.94, 0.47 + t), bar(t / 2, 1 - t, w * 0.97, 1)],
  F: (w, t) => [bar(0, 0, t, 1), bar(t / 2, 0.44, w * 0.88, 0.44 + t), bar(t / 2, 1 - t, w, 1)],
  G: (w, t) => {
    const h = t / 2, R = w - h, p = oval(w / 2 + 0.01, 0.5, w / 2 + 0.01 - h, 0.512 - h, 35, 310);
    p.push([R, 0.225], [R, 0.45], [w * 0.55, 0.45]);
    return [line(p)];
  },
  H: (w, t) => [bar(0, 0, t, 1), bar(w - t, 0, w, 1), bar(t / 2, 0.47, w - t / 2, 0.47 + t)],
  I: (w, t) => [bar(w / 2 - t / 2, 0, w / 2 + t / 2, 1)],
  L: (w, t) => [bar(0, 0, t, 1), bar(t / 2, 0, w, t)],
  M: (w, t) => [bar(0, 0, t * 0.95, 1), bar(w - t * 0.95, 0, w, 1),
    { poly: [[w / 2 - 0.6 * t, 0], [w / 2 + 0.6 * t, 0], [1.35 * t, 1], [0, 1]] },
    { poly: [[w / 2 - 0.6 * t, 0], [w / 2 + 0.6 * t, 0], [w, 1], [w - 1.35 * t, 1]] }],
  N: (w, t) => [bar(0, 0, t * 0.97, 1), bar(w - t * 0.97, 0, w, 1), { poly: [[w - 1.12 * t, 0], [w, 0], [1.12 * t, 1], [0, 1]] }],
  O: (w, t) => [{ line: oval(w / 2, 0.5, w / 2 - t / 2, 0.512 - t / 2), closed: true }],
  P: (w, t) => {
    const h = t / 2, R = w - h, y = 0.46;
    return [bar(0, 0, t, 1), line(pen(h, 1 - h).l(w * 0.56, 1 - h).c(w * 0.86, 1 - h, R, 0.9, R, (1 - h + y) / 2).c(R, y + 0.05, w * 0.86, y, w * 0.56, y).l(h, y).pts)];
  },
  R: (w, t) => {
    const h = t / 2, R = w * 0.94 - h, y = 0.505;
    return [bar(0, 0, t, 1), line(pen(h, 1 - h).l(w * 0.56, 1 - h).c(w * 0.82, 1 - h, R, 0.9, R, (1 - h + y) / 2).c(R, y + 0.04, w * 0.82, y, w * 0.56, y).l(h, y).pts),
      { poly: [[w - 1.2 * t, 0], [w, 0], [w * 0.68 + 0.4 * t, 0.49], [w * 0.68 - 0.85 * t, 0.49]] }];
  },
  S: (w, t) => {
    const h = t / 2, T = 1.012 - h, B = h - 0.012, R = w - h, L = h + 0.03;
    return [line(pen(R - 0.03, 0.69).c(R - 0.05, 0.86, w * 0.69, T, w * 0.49, T).c(w * 0.25, T, L, 0.88, L, 0.74)
      .c(L, 0.59, w * 0.28, 0.555, w * 0.5, 0.508).c(w * 0.76, 0.455, R, 0.41, R, 0.27).c(R, 0.12, w * 0.75, B, w * 0.51, B).c(w * 0.24, B, h + 0.01, 0.14, h, 0.325).pts)];
  },
  T: (w, t) => [bar(0, 1 - t, w, 1), bar(w / 2 - t / 2, 0, w / 2 + t / 2, 1 - t / 2)],
  V: (w, t) => {
    const e = 1.08 * t, a = 0.6 * t, y = 1 - (w / 2 - e) / (w / 2 - a);
    return [{ poly: [[0, 1], [w / 2 - a, 0], [w / 2 + a, 0], [w, 1], [w - e, 1], [w / 2, y], [e, 1]] }];
  },
  W: (w, t) => {
    const h = 0.54 * t, a = w * 0.27, b = w / 2, leg = (x0, x1) => ({ poly: [[x0 - h, 0], [x0 + h, 0], [x1 + h, 1], [x1 - h, 1]] });
    return [leg(a, h), leg(a, b), leg(w - a, b), leg(w - a, w - h)];
  },
  Y: (w, t) => [{ poly: [[w / 2 - t / 2, 0], [w / 2 + t / 2, 0], [w / 2 + t / 2, 0.42], [w, 1], [w - 1.2 * t, 1], [w / 2, 0.42 + 0.9 * t], [1.2 * t, 1], [0, 1], [w / 2 - t / 2, 0.42]] }],
  0: (w, t) => [{ line: oval(w / 2, 0.5, w / 2 - t / 2, 0.512 - t / 2, 0, 360, 40, 2.3), closed: true }],
  2: (w, t) => {
    const h = t / 2, R = w - h - 0.01;
    return [line(pen(h + 0.02, 0.69).c(h + 0.02, 0.88, w * 0.28, 1 - h, w * 0.51, 1 - h).c(w * 0.8, 1 - h, R, 0.89, R, 0.73)
      .c(R, 0.52, w * 0.3, 0.32, h * 1.25, h).pts), bar(h * 0.3, 0, w, t)];
  },
  6: (w, t) => {
    const h = t / 2;
    return [{ line: oval(w / 2, 0.325, w / 2 - h, 0.337 - h, 0, 360, 36, 2.1), closed: true },
      line(pen(w - h - 0.03, 0.75).c(w * 0.86, 0.9, w * 0.74, 1.012 - h, w * 0.55, 1.012 - h).c(w * 0.2, 1.012 - h, h, 0.8, h, 0.34).pts)];
  },
  '-': (w, t) => [bar(0, 0.3, w, 0.3 + t)],
  // the sloped units are lower-case; `t` tall marks are cut before the slope is put on
  m: (w, t) => {
    const h = t / 2, top = 0.72 - h, arch = x => line(pen(x, 0.4).c(x, 0.58, x + w * 0.12, top, x + w * 0.25, top)
      .c(x + w * 0.4, top, x + w / 2 - h, 0.63, x + w / 2 - h, 0.5).l(x + w / 2 - h, 0).pts);
    return [bar(0, 0, t, 0.72), arch(h), arch(w / 2)];
  },
  f: (w, t) => [line(pen(w * 0.4, 0).l(w * 0.4, 0.78).c(w * 0.4, 0.95, w * 0.55, 1 - t / 2, w, 0.99 - t / 2).pts), bar(0, 0.72 - t * 0.9, w * 0.95, 0.72)],
  t: (w, t) => [line(pen(w * 0.42, 0.95).l(w * 0.42, 0.2).c(w * 0.42, 0.07, w * 0.6, t / 2 - 0.01, w * 0.95, t / 2 + 0.01).pts), bar(0, 0.72 - t * 0.9, w, 0.72)],
};
// Arial's advance width and the ink's left and right edge, em; its capitals are 0.716 em.
const EM = 0.716;
const METRIC = {
  A: [0.667, -0.001, 0.668], C: [0.722, 0.05, 0.684], D: [0.722, 0.077, 0.674], E: [0.667, 0.079, 0.62], F: [0.611, 0.082, 0.57],
  G: [0.778, 0.054, 0.722], H: [0.722, 0.08, 0.64], I: [0.278, 0.093, 0.188], L: [0.556, 0.073, 0.522], M: [0.833, 0.074, 0.758],
  N: [0.722, 0.076, 0.64], O: [0.778, 0.048, 0.733], P: [0.667, 0.077, 0.624], R: [0.722, 0.079, 0.709], S: [0.667, 0.045, 0.615],
  T: [0.611, 0.023, 0.591], V: [0.667, 0.004, 0.661], W: [0.944, 0.012, 0.929], Y: [0.667, 0.003, 0.659], ' ': [0.278, 0, 0],
};

/** Lay `str` out as a line of ink `width` wide centred on x = 0: [{ ch, x0, w }], x0 in mm, w in cap heights. */
function setLine(str, width, cap) {
  let x = 0, left = null, right = 0;
  const at = [...str].map((ch) => {
    const [adv, a, b] = METRIC[ch], o = { ch, a: x + a, w: b - a };
    if (ch !== ' ') { if (left === null) left = o.a; right = x + b; }
    x += adv;
    return o;
  });
  const k = width / (right - left);
  return at.filter(o => o.ch !== ' ').map(o => ({ ch: o.ch, x0: (o.a - left) * k - width / 2, w: o.w * k / cap }));
}
/** The pieces of one letter moved to their place; put(px, py) takes the letter's own millimetres from its foot. */
const place = (ch, w, t, cap, put) => LETTER[ch](w, t).map((p) => {
  const go = q => put(q[0] * cap, q[1] * cap);
  return p.poly ? { poly: p.poly.map(go) } : { line: p.line.map(go), closed: p.closed, wide: t * cap };
});
const setWord = (str, width, cap, y, t) => setLine(str, width, cap).flatMap(o => place(o.ch, o.w, t, cap, (px, py) => [o.x0 + px, y + py]));

// 200m-660ft, spaced as on the straightened macro: [character, left, right] in its pixels, the whole 433 to 1270.
const DEPTH = [['2', 433, 505], ['0', 518, 593], ['0', 605, 675], ['m', 702, 802], ['-', 853, 893], ['6', 920, 993], ['6', 1003, 1077],
  ['0', 1088, 1162], ['f', 1184, 1224], ['t', 1226, 1262]];
function depthLine(width, cap, y, t) {
  const k = width / 837, mid = 433 + 837 / 2;
  return DEPTH.flatMap(([ch, a, b]) => {
    const lean = ch === 'm' || ch === 'f' || ch === 't' ? 0.21 : 0;
    return place(ch, (b - a) * k / cap, lean ? t * 0.84 : t, cap, (px, py) => [(a - mid) * k + px + lean * py, y + py]);
  });
}
/** SWISS and MADE: round the foot of the dial, tops towards the centre. */
function swissMade() {
  const { base, cap, words } = SWISS, out = [];
  for (const [str, d0, d1] of words) {
    const chars = [...str], mids = [];
    let x = 0;
    for (const ch of chars) { const [adv, a, b] = METRIC[ch]; mids.push(x + (a + b) / 2); x += adv; }
    chars.forEach((ch, i) => {
      const th = (d0 + (d1 - d0) * (mids[i] - mids[0]) / (mids[chars.length - 1] - mids[0])) * DEG, s = Math.sin(th), c = Math.cos(th);
      const w = (METRIC[ch][2] - METRIC[ch][1]) / EM;
      out.push(...place(ch, w, 0.135, cap, (px, py) => {
        const u = px - w * cap / 2, r = base - py;
        return [r * s + u * c, -r * c + u * s];
      }));
    });
  }
  return out;
}

function ink(x, pieces) {
  x.lineCap = 'butt'; x.lineJoin = 'miter'; x.miterLimit = 3;
  for (const p of pieces) {
    x.beginPath();
    (p.poly || p.line).forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])));
    if (p.poly) { x.closePath(); x.fill(); } else { if (p.closed) x.closePath(); x.lineWidth = p.wide; x.stroke(); }
  }
}

// ---------------------------------------------------------------------------------------------
// The wordmark's five letters as outlines 1 tall: heavy stems, slab serifs with small brackets.

const S = 0.125, STEM = 0.26;
const box = (x, x0, y0, x1, y1) => { x.beginPath(); x.rect(x0, y0, x1 - x0, y1 - y0); x.fill(); };
function bracket(x, cx, cy, sx, sy, r = 0.06) {
  x.beginPath();
  x.moveTo(cx - sx * 0.01, cy - sy * 0.01); x.lineTo(cx + sx * r, cy - sy * 0.01);
  x.quadraticCurveTo(cx, cy, cx - sx * 0.01, cy + sy * r);
  x.closePath(); x.fill();
}
const GLYPH = {
  T: { w: 0.95, draw(x) {
    const a = 0.475 - STEM / 2, b = 0.475 + STEM / 2;
    box(x, a, 0, b, 1); box(x, a - 0.17, 0, b + 0.17, S); box(x, 0, 1 - S, 0.95, 1);
    for (const s of [-1, 1]) {      // the bar's ends hang down as serifs
      const e = 0.475 + s * 0.475;
      x.beginPath(); x.moveTo(e, 1); x.lineTo(e, 0.68); x.lineTo(e - s * 0.09, 0.68);
      x.quadraticCurveTo(e - s * 0.11, 0.86, e - s * 0.2, 1 - S); x.lineTo(e - s * 0.2, 1); x.closePath(); x.fill();
    }
    bracket(x, a, S, -1, 1); bracket(x, b, S, 1, 1); bracket(x, a, 1 - S, -1, -1); bracket(x, b, 1 - S, 1, -1);
  } },
  U: { w: 1.09, draw(x) {
    const l0 = 0.13, l1 = l0 + 0.25, r0 = 0.76, r1 = 0.96, y = 0.38;
    box(x, l0, y - 0.01, l1, 1); box(x, r0, y - 0.01, r1, 1);
    box(x, 0, 1 - S, 0.5, 1); box(x, 0.62, 1 - S, 1.09, 1);
    x.beginPath();
    x.moveTo(l0, y); x.ellipse((l0 + r1) / 2, y, (r1 - l0) / 2, y + 0.015, 0, Math.PI, TAU);
    x.lineTo(r0, y); x.ellipse((l1 + r0) / 2, y, (r0 - l1) / 2, y - 0.15, 0, TAU, Math.PI, true);
    x.closePath(); x.fill();
    bracket(x, l0, 1 - S, -1, -1); bracket(x, l1, 1 - S, 1, -1); bracket(x, r0, 1 - S, -1, -1); bracket(x, r1, 1 - S, 1, -1);
  } },
  D: { w: 1.03, draw(x) {
    const l0 = 0.13, l1 = l0 + 0.25;
    box(x, l0, 0, l1, 1); box(x, 0, 0, 0.5, S); box(x, 0, 1 - S, 0.5, 1);
    bracket(x, l0, S, -1, 1); bracket(x, l0, 1 - S, -1, -1);
    x.beginPath();
    x.moveTo(l1 - 0.02, 1); x.lineTo(0.5, 1);
    x.bezierCurveTo(0.84, 1, 1.03, 0.81, 1.03, 0.5); x.bezierCurveTo(1.03, 0.19, 0.84, 0, 0.5, 0);
    x.lineTo(l1 - 0.02, 0); x.closePath();
    x.moveTo(l1 - 0.02, 1 - S); x.lineTo(0.47, 1 - S);
    x.bezierCurveTo(0.67, 1 - S, 0.76, 0.74, 0.76, 0.5); x.bezierCurveTo(0.76, 0.26, 0.67, S, 0.47, S);
    x.lineTo(l1 - 0.02, S); x.closePath();
    x.fill('evenodd');
  } },
  O: { w: 1.09, draw(x) {
    x.beginPath();
    x.ellipse(0.545, 0.5, 0.545, 0.515, 0, 0, TAU);
    x.moveTo(1.09 - 0.27, 0.5); x.ellipse(0.545, 0.5, 0.275, 0.515 - S, 0, 0, TAU);
    x.fill('evenodd');
  } },
  R: { w: 1.08, draw(x) {
    const l0 = 0.13, l1 = l0 + 0.25, i = l1 - 0.02, e = 0.95, c = e - 0.25;
    box(x, l0, 0, l1, 1); box(x, 0, 0, l1 + 0.13, S); box(x, 0, 1 - S, 0.45, 1);
    bracket(x, l0, S, -1, 1); bracket(x, l1, S, 1, 1); bracket(x, l0, 1 - S, -1, -1);
    x.beginPath();
    x.moveTo(i, 1); x.lineTo(0.57, 1);
    x.bezierCurveTo(0.82, 1, e, 0.9, e, 0.715); x.bezierCurveTo(e, 0.53, 0.82, 0.43, 0.57, 0.43);
    x.lineTo(i, 0.43); x.closePath();
    x.moveTo(i, 1 - S); x.lineTo(0.53, 1 - S);
    x.bezierCurveTo(0.66, 1 - S, c, 0.82, c, 0.715); x.bezierCurveTo(c, 0.61, 0.66, 0.43 + S, 0.53, 0.43 + S);
    x.lineTo(i, 0.43 + S); x.closePath();
    x.fill('evenodd');
    x.beginPath();        // the leg: straight down to a flat foot that runs out to the right
    x.moveTo(0.47, 0.47); x.lineTo(0.72, 0.47); x.lineTo(0.955, 0.14); x.quadraticCurveTo(0.985, 0.105, 1.08, 0.1); x.lineTo(1.08, 0); x.lineTo(0.8, 0);
    x.closePath(); x.fill();
  } },
};
function wordmark(x, width, cap, y) {
  const word = [...'TUDOR'].map(ch => GLYPH[ch]), close = [1.3, 1.15, 0.85, 0.7];     // the round letters stand closer
  const SLIM = 0.965;                 // the outlines are drawn a little wide
  const gap = (width / cap - SLIM * word.reduce((s, g) => s + g.w, 0)) / 4;
  x.save();
  x.translate(-width / 2, y); x.scale(cap, cap);
  word.forEach((g, i) => {
    x.save(); x.scale(SLIM, 1); g.draw(x); x.restore();
    x.translate(SLIM * g.w + gap * (close[i] ?? 0), 0);
  });
  x.restore();
}

/** Tudor's shield as this dial prints it: a heavy border, two scoops along the top, a bar with a post above it. */
function emblem(x) {
  const { width, y0, y1 } = DIAL.shield, a = width / 2, side = 0.2, post = 0.1;
  const scoop = (from, to, y, d) => x.quadraticCurveTo((from + to) / 2 + from * 0.06, y - d, to, y);
  x.beginPath();
  x.moveTo(-a, y1); scoop(-a, 0, y1 - 0.02, 0.2); scoop(0, a, y1, 0.22);
  x.lineTo(a * 0.985, y1 - 0.72); x.bezierCurveTo(a * 0.95, y1 - 1.14, a * 0.5, y0 + 0.26, 0, y0);
  x.bezierCurveTo(-a * 0.5, y0 + 0.26, -a * 0.95, y1 - 1.14, -a * 0.985, y1 - 0.72); x.closePath();
  const b = a - side;                      // the three openings
  for (const s of [-1, 1]) {
    x.moveTo(s * b, y1 - 0.3); x.quadraticCurveTo(s * (b + post) / 2, y1 - 0.35, s * post, y1 - 0.31);
    x.lineTo(s * post, y1 - 0.56); x.lineTo(s * b, y1 - 0.56); x.closePath();
  }
  x.moveTo(-b, y1 - 0.76); x.lineTo(b, y1 - 0.76); x.bezierCurveTo(b * 0.96, y1 - 1.1, b * 0.45, y0 + 0.42, 0, y0 + 0.245);
  x.bezierCurveTo(-b * 0.45, y0 + 0.42, -b * 0.96, y1 - 1.1, -b, y1 - 0.76); x.closePath();
  x.fill('evenodd');
}

// ---------------------------------------------------------------------------------------------
// painting

const LINE = Object.fromEntries(DIAL.lines.map(l => [l[0], l.slice(1)]));
const WEIGHT = { GENEVE: 0.135, PELAGOS: 0.142, '200m-660ft': 0.14, CHRONOMETER: 0.148, 'OFFICIALLY CERTIFIED': 0.148 };

// The most the black disc may reflect, at any angle.
const SHEEN = 0.15;
// The disc's roughness is F.dial's and the print's is F.white's: they are painted, because one material carries both. In
// the surface canvas red is height, green roughness and blue metalness. The disc is painted with no metalness, unlike
// F.dial's 0.6: metal reflects everything at a glancing angle, and the dial went silver from the side.
const COLOUR = {
  print: css(COL.white),
  ray: v => { const g = 11 + 5 * v; return `rgb(${g},${g},${g + 1})`; },
};
const SURFACE = {
  print: `rgb(205,${chan(0.6)},0)`,
  ray: v => `rgba(${128 + 60 * v},${chan(0.42) + 16 * v},0,0.6)`,
  ground: `rgb(128,${chan(0.42)},0)`,
};
/** The disc's fine rays and the print. Run once with each palette, so colour and surface agree. */
function paintDial(x, pal, noise) {
  if (pal.ground) { x.fillStyle = pal.ground; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF); }
  if (noise) { x.fillStyle = noise; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF); }
  const g = x.createConicGradient(0, 0, 0), r = rng(39), n = 1500;
  let first = 0;
  for (let i = 0; i <= n; i++) {
    const v = i === n ? first : (r() + r() - 1);
    if (i === 0) first = v;
    g.addColorStop(i / n, pal.ray(v));
  }
  x.fillStyle = g; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);

  x.fillStyle = x.strokeStyle = pal.print;
  emblem(x);
  wordmark(x, ...LINE.TUDOR);
  for (const name of ['GENEVE', 'CHRONOMETER', 'OFFICIALLY CERTIFIED']) ink(x, setWord(name, ...LINE[name], WEIGHT[name]));
  ink(x, depthLine(...LINE['200m-660ft'], WEIGHT['200m-660ft']));
  ink(x, swissMade());
}

/** A canvas in millimetres drawn in software (a 4096 canvas on the graphics card can come out blank after a large fill). */
function softCanvas(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d', { willReadFrequently: true }), k = size / (2 * HALF);
  x.setTransform(k, 0, 0, -k, size / 2, size / 2);
  return { c, x, k };
}
/** The satin's grain as a repeating paint for the surface canvas: height only. */
function grain(x, k) {
  const n = 256, c = document.createElement('canvas'), r = rng(7);
  c.width = c.height = n;
  const y = c.getContext('2d'), img = y.createImageData(n, n);
  for (let i = 0; i < n * n; i++) {
    img.data[i * 4] = 128 + 70 * (r() + r() - 1); img.data[i * 4 + 1] = chan(0.42); img.data[i * 4 + 2] = 0; img.data[i * 4 + 3] = 255;
  }
  y.putImageData(img, 0, 0);
  const p = x.createPattern(c, 'repeat');
  p.setTransform(new DOMMatrix().scale(1 / k));
  return p;
}
function canvasTexture(c, aniso, srgb) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  return t;
}
/**
 * Which way the brushing spreads the light at each point: across the rays, so a lamp lights two opposite wedges that
 * turn with the watch. Each fine ray leans by a degree or two of its own, which softens the wedges' sides.
 */
function rayMap(size = 1024) {
  const r = rng(11), TABLE = 5760, lean = new Float32Array(TABLE);
  for (const [cells, amount] of [[1440, 5], [360, 3]]) {
    const v = Array.from({ length: cells }, () => (r() + r() - 1) * amount * DEG);
    for (let i = 0; i < TABLE; i++) { const u = i / TABLE * cells, k = Math.floor(u), f = u - k; lean[i] += v[k] * (1 - f) + v[(k + 1) % cells] * f; }
  }
  const data = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const at = Math.atan2((j + 0.5) / size * 2 - 1, (i + 0.5) / size * 2 - 1), k = (j * size + i) * 4;
    const a = at + lean[Math.floor(((at / TAU + 1) % 1) * TABLE) % TABLE];
    data[k] = 127.5 - 127.5 * Math.sin(a); data[k + 1] = 127.5 + 127.5 * Math.cos(a); data[k + 2] = 255; data[k + 3] = 255;
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}
/** The flange's blasting: fine even pits, one tile to 3 mm. */
function blastMap(aniso) {
  const n = 256, r = rng(5), a = Float32Array.from({ length: n * n }, () => r()), data = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const at = (u, v) => a[((j + v) & 255) * n + ((i + u) & 255)], k = (j * n + i) * 4;
    data[k] = data[k + 1] = data[k + 2] = 255 * (at(0, 0) * 2 + at(1, 0) + at(0, 1) + at(1, 1)) / 5; data[k + 3] = 255;
  }
  const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso;
  t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------------------------------------
// geometry

function geo(P, N, U) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  return g;
}
/** Gathers four-sided faces with a normal at each corner, turning each to face the way its normals point. */
function faces() {
  const P = [], N = [], U = [];
  const tri = (v, n) => {
    const [a, b, c] = v, e = b.map((q, i) => q - a[i]), f = c.map((q, i) => q - a[i]);
    const g = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    if (Math.hypot(...g) < 1e-10) return;
    const back = g[0] * n[0][0] + g[1] * n[0][1] + g[2] * n[0][2] < 0;
    for (const i of back ? [0, 2, 1] : [0, 1, 2]) { P.push(...v[i]); N.push(...n[i]); U.push(v[i][0], v[i][1]); }
  };
  return { tri, quad(v, n) { tri([v[0], v[1], v[2]], [n[0], n[1], n[2]]); tri([v[0], v[2], v[3]], [n[0], n[2], n[3]]); }, geo: () => geo(P, N, U) };
}

/** A convex outline with round corners, anticlockwise: [x, y, nx, ny], the normals exact so flat sides stay flat. */
function softOutline(pts, r, steps = 4) {
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    const u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v);
    const a0 = Math.atan2(-u[0] / lu, u[1] / lu), n0 = [Math.cos(a0), Math.sin(a0)];
    let turn = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]);
    if (turn < 0) turn += TAU;
    const back = r * Math.tan(turn / 2), cx = p[0] - u[0] / lu * back - n0[0] * r, cy = p[1] - u[1] / lu * back - n0[1] * r;
    for (let k = 0; k <= steps; k++) { const t = a0 + turn * k / steps, c = Math.cos(t), s = Math.sin(t); out.push([cx + r * c, cy + r * s, c, s]); }
  }
  return out;
}
/** A solid block on such an outline: upright sides, a rounded top edge, a flat top. */
function block(f, outline, z0, z1, edge) {
  const n = outline.length, rows = [[0, z0, 0], [0, z1 - edge, 0]];
  for (let k = 1; k <= 3; k++) { const a = k / 3 * Math.PI / 2; rows.push([edge * (1 - Math.cos(a)), z1 - edge * (1 - Math.sin(a)), a]); }
  const at = (p, [d, z]) => [p[0] - p[2] * d, p[1] - p[3] * d, z], nor = (p, a) => [p[2] * Math.cos(a), p[3] * Math.cos(a), Math.sin(a)];
  const mid = [0, 0, z1];
  for (const p of outline) { mid[0] += (p[0] - p[2] * edge) / n; mid[1] += (p[1] - p[3] * edge) / n; }
  for (let i = 0; i < n; i++) {
    const p = outline[i], q = outline[(i + 1) % n];
    for (let k = 0; k < rows.length - 1; k++) {
      const A = rows[k], B = rows[k + 1];
      f.quad([at(p, A), at(q, A), at(q, B), at(p, B)], [nor(p, A[2]), nor(q, A[2]), nor(q, B[2]), nor(p, B[2])]);
    }
    const L = rows[rows.length - 1], up = [0, 0, 1];
    f.tri([mid, at(p, L), at(q, L)], [up, up, up]);
  }
}
/** The twelve hour blocks. */
function markers() {
  const f = faces(), { corner: r } = DIAL, z0 = D.dialZ - 0.05, z1 = D.markerTop;
  const put = (pts, deg) => {
    const c = Math.cos(-deg * DEG), s = Math.sin(-deg * DEG);
    block(f, softOutline(pts.map(([x, y]) => [x * c - y * s, x * s + y * c]), r), z0, z1, BLOCK_EDGE);
  };
  const rect = (w, y0, y1) => [[-w / 2, y0], [w / 2, y0], [w / 2, y1], [-w / 2, y1]];
  for (let h = 1; h < 12; h++) {
    if (h % 3) put(rect(DIAL.square.side, DIAL.square.r - DIAL.square.side / 2, DIAL.square.r + DIAL.square.side / 2), h * 30);
    else put(rect(DIAL.bar.width, DIAL.bar.r0, DIAL.bar.r1), h * 30);
  }
  // The triangle's sizes were read over its rounded corners, so its sharp outline is a little larger: found by repetition.
  const { base, width, apex } = DIAL.triangle;
  let half = width / 2, tip = apex;
  for (let i = 0; i < 12; i++) {
    const a = Math.atan2(half, base - tip);       // half the angle at the point
    tip = apex - r * (1 / Math.sin(a) - 1);
    half = width / 2 - r + r / Math.tan((Math.PI / 2 - a) / 2);
  }
  put([[0, tip], [half, base], [-half, base]], 0);
  return f.geo();
}

/** A raised stroke: a strip along a centre line with upright sides, a narrow bevel and a flat top. */
function ribbon(f, { line: pts, closed, wide }, z0, z1, bevel) {
  const n = pts.length, h = wide / 2, off = [];
  for (let i = 0; i < n; i++) {
    const a = closed || i ? pts[(i + n - 1) % n] : pts[i], p = pts[i], b = closed || i < n - 1 ? pts[(i + 1) % n] : pts[i];
    const unit = (u, v) => { const l = Math.hypot(v[0] - u[0], v[1] - u[1]); return l < 1e-9 ? null : [(v[1] - u[1]) / l, (u[0] - v[0]) / l]; };
    const s = unit(a, p) || unit(p, b), t = unit(p, b) || s, m = [s[0] + t[0], s[1] + t[1]], l = Math.hypot(...m);
    const miter = Math.min(2, 2 / l);             // keeps the stroke's width through a corner
    off.push([m[0] / l, m[1] / l, miter]);
  }
  const Q = Math.SQRT1_2, col = [[-h, z0], [-h, z1 - bevel], [-h + bevel, z1], [h - bevel, z1], [h, z1 - bevel], [h, z0]];
  const nor = [[-1, 0], [-Q, Q], [0, 1], [Q, Q], [1, 0]];
  const at = (i, [d, z]) => [pts[i][0] + off[i][0] * d * off[i][2], pts[i][1] + off[i][1] * d * off[i][2], z];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const j = (i + 1) % n;
    for (let k = 0; k < 5; k++) {
      const [s, u] = nor[k], ni = [off[i][0] * s, off[i][1] * s, u], nj = [off[j][0] * s, off[j][1] * s, u];
      f.quad([at(i, col[k]), at(j, col[k]), at(j, col[k + 1]), at(i, col[k + 1])], [ni, nj, nj, ni]);
    }
  }
  if (!closed) for (const [i, o] of [[0, 1], [n - 1, n - 2]]) {      // the cut ends
    const d = [pts[i][0] - pts[o][0], pts[i][1] - pts[o][1], 0], e = Array(4).fill(d.map(v => v / Math.hypot(...d)));
    f.quad([at(i, col[0]), at(i, col[1]), at(i, col[4]), at(i, col[5])], e);
    f.quad([at(i, col[1]), at(i, col[2]), at(i, col[3]), at(i, col[4])], e);
  }
}
/** PELAGOS as solid letters. */
function redLetters() {
  const f = faces(), plates = [], z0 = D.dialZ - 0.01, z1 = D.dialZ + RED.high;
  for (const p of setWord('PELAGOS', ...LINE.PELAGOS, WEIGHT.PELAGOS)) {
    if (p.poly) plates.push(bevelPlate(p.poly, z0, z1, RED.bevel)); else ribbon(f, p, z0, z1, RED.bevel);
  }
  return merge([f.geo(), ...plates]);
}

/** The white minute ticks: thin plates lying on the 45 degree cone. */
function flangeTicks() {
  const f = faces(), { r0, r1, five, one } = DIAL.ticks, q = Math.SQRT1_2;
  for (let i = 0; i < 60; i++) {
    const a = i * 6 * DEG, s = Math.sin(a), c = Math.cos(a), w = (i % 5 ? one : five) / 2;
    const at = (r, u, up) => {                      // plan radius, sideways, height along the cone's normal
      const R = r - up * q;
      return [R * s + u * c, R * c - u * s, D.dialZ + (r - D.dialR) + up * q];
    };
    const top = [at(r0, -w, TICK_HIGH), at(r0, w, TICK_HIGH), at(r1, w, TICK_HIGH), at(r1, -w, TICK_HIGH)];
    const low = [at(r0, -w, -0.01), at(r0, w, -0.01), at(r1, w, -0.01), at(r1, -w, -0.01)];
    const flat = v => Array(4).fill(v);
    f.quad(top, flat([-s * q, -c * q, q]));
    const sides = [[-s * q, -c * q, -q], [c, -s, 0], [s * q, c * q, q], [-c, s, 0]];
    for (let k = 0; k < 4; k++) f.quad([low[k], low[(k + 1) % 4], top[(k + 1) % 4], top[k]], flat(sides[k]));
  }
  return f.geo();
}

// ---------------------------------------------------------------------------------------------

export async function buildDial({ M, F, renderer, report }) {
  const group = new THREE.Group();
  group.name = 'dial';
  const t0 = performance.now();
  const size = Math.min(SIZE, renderer.capabilities.maxTextureSize);
  const colour = softCanvas(size), surface = softCanvas(Math.min(SURF_SIZE, size));
  paintDial(colour.x, COLOUR, null);
  paintDial(surface.x, SURFACE, grain(surface.x, surface.k));
  const probe = colour.x.getImageData(Math.round(size / 2 - 0.6 * colour.k), Math.round(size / 2 - 7.6 * colour.k), 4, 4).data;
  if (probe[0] < 150) report.warnings.push('dial: the print did not reach the canvas');
  const paintMs = performance.now() - t0;

  // F.dial with the painted maps. Its colour, metalness and roughness are in the canvases, so the factors are 1.
  const surf = canvasTexture(surface.c, M.maxAniso, false);
  const satin = F.dial.clone();
  satin.name = 'dial sunray and print';
  satin.color.set(0xffffff); satin.metalness = 1; satin.roughness = 1;
  satin.map = canvasTexture(colour.c, M.maxAniso, true);
  satin.roughnessMap = satin.metalnessMap = satin.bumpMap = surf;
  satin.bumpScale = 0.6;
  satin.anisotropy = 0.85; satin.anisotropyMap = rayMap();
  // The black is lacquer over the brushing, so its shine is set as a clear coat's is: a fair sheen seen square on, and a
  // ceiling on it at a glancing angle, where bare metal would turn silver.
  satin.ior = 2.2; satin.specularIntensity = SHEEN;

  const add = (g, m, name, cast = false) => {
    const o = new THREE.Mesh(g, m);
    o.name = name; o.castShadow = cast; o.receiveShadow = true;
    group.add(o);
    return o;
  };
  const disc = new THREE.CircleGeometry(D.dialR + 0.05, 180), p = disc.attributes.position, uv = disc.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / (2 * HALF), 0.5 + p.getY(i) / (2 * HALF));
  disc.translate(0, 0, D.dialZ);
  add(disc, satin, 'dial plate');

  // The flange starts a hair inside and below the disc's edge and ends in a level lip that runs under the crystal's gasket.
  const flange = F.flange.clone();
  flange.name = 'dial flange';
  flange.bumpMap = blastMap(M.maxAniso); flange.bumpScale = 0.5;
  const e = 0.05;
  add(lathe([[[D.glassR, D.flangeZ], [D.flangeR, D.flangeZ]], [[D.flangeR, D.flangeZ], [D.dialR - e, D.dialZ - e]]], { segs: 240 }), flange, 'dial flange');
  add(flangeTicks(), F.white, 'dial flange ticks');
  add(markers(), F.lume, 'dial markers', true);
  add(redLetters(), F.red, 'dial PELAGOS', true);

  let triangles = 0;
  group.traverse((o) => { if (o.isMesh) triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  report.dial = { triangles, pxPerMm: +colour.k.toFixed(1), paintMs: Math.round(paintMs) };
  if (triangles > 35000) report.warnings.push(`dial: ${triangles} triangles, over 35000`);
  return { group };
}
