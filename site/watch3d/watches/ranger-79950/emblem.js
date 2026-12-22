// Tudor's shield, the Tudor rose of the crown and the two alphabets of the Ranger 39, as pure shapes: no three.js.
// Shield and dial lettering are traced from Tudor's front picture, the rose from aBlogtoWatch's crown close-up turned
// face on and checked against Tudor's side picture. Everything is drawn +Y up; a canvas from kit/type.js mmCanvas()
// already is.
//
// drawShield, drawText and drawArcText fill or stroke with the context's current fillStyle, so the same call draws the
// black print of the dial, a roughness map or an engraving's height map.

const TAU = Math.PI * 2;

// --- the shield -------------------------------------------------------------------------------------------------
// Half outlines in a box 1 tall (y 0 at the point, 1 at the top), x >= 0; the left half mirrors them. [R]
// A third number 1 marks a sharp corner; everything between two corners is one smooth curve.
const OUTER = [[0, 1, 1], [0.035, 0.978], [0.09, 0.937], [0.17, 0.918], [0.26, 0.932], [0.325, 0.965], [0.365, 0.985, 1],
  [0.35, 0.92], [0.348, 0.86], [0.352, 0.76], [0.341, 0.64, 1], [0.355, 0.54], [0.343, 0.43], [0.31, 0.346], [0.23, 0.22],
  [0.116, 0.094], [0, 0, 1]];
const FIELD = [[0, 0.575, 1], [0.266, 0.575, 1], [0.262, 0.5], [0.241, 0.42], [0.205, 0.346], [0.112, 0.22], [0.045, 0.145], [0, 0.112, 1]];
const WINDOW = [[0.045, 0.822, 1], [0.12, 0.804], [0.2, 0.806], [0.272, 0.828, 1], [0.267, 0.75], [0.264, 0.672, 1], [0.16, 0.666], [0.045, 0.672, 1]];

/** A smooth run through the points between each pair of corners (Catmull-Rom), `n` steps to a span. */
function curve(pts, closed, n = 5) {
  const out = [], last = closed ? pts.length : pts.length - 1, at = (i) => pts[(i + pts.length) % pts.length];
  for (let i = 0; i < last; i++) {
    const b = at(i), c = at(i + 1), a = b[2] || (!closed && !i) ? b : at(i - 1), d = c[2] ? c : at(i + 2);
    for (let k = 0; k < n; k++) {
      const t = k / n, f = (q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3);
      out.push([f(0), f(1)]);
    }
  }
  if (!closed) out.push(pts[pts.length - 1].slice(0, 2));
  return out;
}
export const SHIELD_W = 0.73; // its width for a height of 1

/**
 * The shield as closed polygons, { outer, holes: [field, window, window] }, `h` tall and centred on (cx, cy).
 * `open` widens (> 0) or narrows (< 0) the holes about their own middles, for the thinner lines of an engraving.
 */
export function shield(h, cx = 0, cy = 0, open = 0) {
  const put = ([x, y]) => [cx + x * h, cy + (y - 0.5) * h];
  const mirror = (half) => [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
  const grow = (poly) => {
    const n = poly.length, mx = poly.reduce((t, p) => t + p[0], 0) / n, my = poly.reduce((t, p) => t + p[1], 0) / n;
    return poly.map(([x, y]) => { const d = Math.hypot(x - mx, y - my) || 1; return [x + (x - mx) / d * open, y + (y - my) / d * open]; });
  };
  return {
    outer: mirror(curve(OUTER, false)).map(put),
    holes: [grow(mirror(curve(FIELD, false))), grow(curve(WINDOW, true)), grow(curve(WINDOW, true).map(([x, y]) => [-x, y]).reverse())].map((p) => p.map(put)),
  };
}

const trace = (x, poly) => { poly.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); };

/** Fills the shield's lines (outline, bar and upright) with the current fillStyle. */
export function drawShield(x, h, cx = 0, cy = 0, open = 0) {
  const s = shield(h, cx, cy, open);
  x.beginPath();
  trace(x, s.outer);
  for (const p of s.holes) trace(x, p);
  x.fill('evenodd');
}

// --- the rose ---------------------------------------------------------------------------------------------------
/**
 * The raised parts of the crown's rose for a barb-tip radius of 1, one barb at +Y. [R]
 *   barbs    five pointed outlines, tips at radius 1, feet on the petal line at 0.8; each stands as a ridge
 *   stubs    five short straight centre lines running on inward from the barbs' feet, petalW wide, inner end round
 *   petals   five centre lines of the raised line round each petal, their ends running into the stubs; petalW wide
 *   dashes   five open centre lines of the short curved bars inside the petals; dashW wide, round ends
 *   star     the outline of the raised five-pointed plate, points between the barbs...
 *   ring     ...with a round recess of this radius in it...
 *   dot      ...and a raised dot of this radius in the middle
 */
export function rose(n = 24) {
  const at = (a, r) => [r * Math.sin(a), r * Math.cos(a)];
  const turn = (poly, a) => poly.map(([x, y]) => [x * Math.cos(a) + y * Math.sin(a), y * Math.cos(a) - x * Math.sin(a)]);
  const out = { barbs: [], stubs: [], petals: [], dashes: [], star: [], ring: 0.375, dot: 0.12, petalW: 0.062, dashW: 0.075 };
  const barb = [[0, 1], [0.022, 0.93], [0.05, 0.865], [0.1, 0.81], [0.05, 0.775], [0, 0.76], [-0.05, 0.775], [-0.1, 0.81], [-0.05, 0.865], [-0.022, 0.93]];
  // Petal line: a circle about (0, 0.371), radius 0.504, then each end bends in to meet the stub.
  const petal = [], end = 0.95;
  for (let i = 0; i <= n; i++) { const a = -end + 2 * end * i / n; petal.push([0.504 * Math.sin(a), 0.371 + 0.504 * Math.cos(a)]); }
  const tail = [at(0.588, 0.752), at(0.615, 0.715)];
  const line = [...tail.map(([x, y]) => [-x, y]).reverse(), ...petal, ...tail];
  const dash = [];
  for (let i = 0; i <= 10; i++) dash.push(at(-0.31 + 0.62 * i / 10, 0.715));
  // Star: tips at 0.585 between the barbs, valleys at 0.41 under them, sides hollow.
  const side = [[36, 0.585], [30, 0.505], [23, 0.455], [14, 0.425], [0, 0.41], [-14, 0.425], [-23, 0.455], [-30, 0.505]];
  for (let k = 0; k < 5; k++) {
    const a = k * TAU / 5;
    out.barbs.push(turn(barb, a));
    out.stubs.push(turn([[0, 0.8], [0, 0.69]], a));
    out.petals.push(turn(line, a + TAU / 10));
    out.dashes.push(turn(dash, a + TAU / 10));
    for (const [d, r] of side) out.star.push(at(a - d * TAU / 360, r));
  }
  return out;
}

// --- the alphabets ----------------------------------------------------------------------------------------------
// Each glyph is { w, d }: `w` its outside width for a capital height of 1, `d` a list of strokes. A stroke is a list
// of points on the centre line in a box 0..1 by 0..1 that the outer edges of the pen just touch; six numbers are a
// cubic curve, and a stroke that starts with 'p' is a filled outline in the letter's own box. The pen is wider across than up (v and h below), which gives stems and thin bars from one line.
// [x, y] move or line; [x1, y1, x2, y2, x, y] curve; a last entry 'z' closes.
const K = 0.5523;
const round = (x0, y0, x1, y1) => { // an oval through the box
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, a = (x1 - x0) / 2 * K, b = (y1 - y0) / 2 * K;
  return [[cx, y1], [cx + a, y1, x1, cy + b, x1, cy], [x1, cy - b, cx + a, y0, cx, y0], [cx - a, y0, x0, cy - b, x0, cy], [x0, cy + b, cx - a, y1, cx, y1], 'z'];
};
const GROT = {
  A: { w: 0.92, d: [[[0, 0], [0.5, 1], [1, 0]], [[0.27, 0.3], [0.73, 0.3]]] },
  D: { w: 0.8, d: [[[0, 0], [0, 1], [0.42, 1], [0.85, 1, 1, 0.78, 1, 0.5], [1, 0.22, 0.85, 0, 0.42, 0], 'z']] },
  E: { w: 0.67, d: [[[1, 0], [0, 0], [0, 1], [1, 1]], [[0, 0.51], [0.93, 0.51]]] },
  G: { w: 0.91, d: [[[0.95, 0.76], [0.86, 0.93, 0.7, 1, 0.52, 1], [0.2, 1, 0, 0.78, 0, 0.5], [0, 0.22, 0.2, 0, 0.52, 0], [0.8, 0, 1, 0.2, 1, 0.46], [0.56, 0.46]]] },
  I: { w: 0, d: [[[0.5, 0], [0.5, 1]]] },
  M: { w: 0.95, d: [[[0, 0], [0, 1], [0.5, 0.08], [1, 1], [1, 0]]] },
  N: { w: 0.77, d: [[[0, 0], [0, 1], [1, 0], [1, 1]]] },
  R: { w: 0.81, d: [[[0, 0], [0, 1], [0.56, 1], [0.82, 1, 0.95, 0.9, 0.95, 0.74], [0.95, 0.58, 0.82, 0.47, 0.56, 0.47], [0, 0.47]], [[0.5, 0.47], [0.66, 0.46, 0.7, 0.38, 0.76, 0.3], [1, 0]]] },
  S: { w: 0.72, d: [[[0.96, 0.76], [0.9, 0.92, 0.74, 1, 0.5, 1], [0.2, 1, 0.05, 0.89, 0.05, 0.75], [0.05, 0.42, 1, 0.62, 1, 0.27], [1, 0.1, 0.8, 0, 0.5, 0], [0.2, 0, 0.03, 0.1, 0, 0.28]]] },
  V: { w: 0.83, d: [[[0, 1], [0.5, 0], [1, 1]]] },
  W: { w: 1.22, d: [[[0, 1], [0.25, 0], [0.5, 1], [0.75, 0], [1, 1]]] },
};
// Slab capitals. Feet and heads are bars; 't' marks a short tick drawn with a thinner pen (the drooping serifs).
const foot = (x, y, a = 0.17, b = a) => [[x - a, y], [x + b, y]];
const SLAB = {
  A: { w: 1.08, d: [[[0.14, 0], [0.5, 1], [0.86, 0]], [[0.36, 0.3], [0.64, 0.3]], foot(0.14, 0, 0.14, 0.15), foot(0.86, 0, 0.15, 0.14), [[0.34, 1], [0.5, 1]]] },
  B: { w: 0.95, d: [[[0, 0], [0.62, 0], [0.87, 0, 1, 0.1, 1, 0.27], [1, 0.44, 0.87, 0.53, 0.62, 0.53], [0.2, 0.53]], [[0.62, 0.53], [0.83, 0.53, 0.92, 0.62, 0.92, 0.77], [0.92, 0.92, 0.83, 1, 0.6, 1], [0, 1]], [[0.2, 0], [0.2, 1]]] },
  C: { w: 0.98, d: [[[1, 0.24], [0.9, 0.08, 0.76, 0, 0.55, 0], [0.2, 0, 0, 0.22, 0, 0.5], [0, 0.78, 0.2, 1, 0.55, 1], [0.74, 1, 0.88, 0.92, 0.94, 0.76]], ['t', [0.94, 0.68], [0.94, 1]]] },
  D: { w: 1.01, d: [[[0, 0], [0.5, 0], [0.84, 0, 1, 0.2, 1, 0.5], [1, 0.8, 0.84, 1, 0.5, 1], [0, 1]], [[0.18, 0], [0.18, 1]]] },
  E: { w: 0.93, d: [[[0, 0], [1, 0]], [[0, 1], [0.96, 1]], [[0.19, 0], [0.19, 1]], [[0.19, 0.51], [0.66, 0.51]], ['t', [1, 0], [1, 0.3]], ['t', [0.96, 1], [0.96, 0.72]], ['t', [0.66, 0.38], [0.66, 0.64]]] },
  F: { w: 0.9, d: [[[0, 0], [0.42, 0]], [[0, 1], [1, 1]], [[0.2, 0], [0.2, 1]], [[0.2, 0.5], [0.68, 0.5]], ['t', [1, 1], [1, 0.72]], ['t', [0.68, 0.37], [0.68, 0.63]]] },
  G: { w: 1.05, d: [[[0.9, 0.42], [0.9, 0.12], [0.8, 0.04, 0.68, 0, 0.52, 0], [0.2, 0, 0, 0.22, 0, 0.5], [0, 0.78, 0.2, 1, 0.52, 1], [0.7, 1, 0.84, 0.92, 0.9, 0.76]], [[0.64, 0.42], [0.96, 0.42]], ['t', [0.93, 0.68], [0.93, 1]]] },
  I: { w: 0.5, d: [[[0.5, 0], [0.5, 1]], [[0, 0], [1, 0]], [[0, 1], [1, 1]]] },
  L: { w: 0.88, d: [[[0, 0], [1, 0]], [[0.2, 0], [0.2, 1]], [[0, 1], [0.44, 1]], ['t', [1, 0], [1, 0.32]]] },
  M: { w: 1.3, d: [[[0.13, 0], [0.13, 1], [0.5, 0.18], [0.87, 1], [0.87, 0]], [[0, 0], [0.27, 0]], [[0.73, 0], [1, 0]], [[0, 1], [0.13, 1]], [[0.87, 1], [1, 1]]] },
  N: { w: 1.08, d: [[[0.16, 0], [0.16, 1], [0.84, 0], [0.84, 1]], [[0, 0], [0.33, 0]], [[0.67, 1], [1, 1]], [[0, 1], [0.16, 1]]] },
  O: { w: 1.11, d: [round(0, 0, 1, 1)] },
  R: { w: 1.08, d: [[[0, 1], [0.55, 1], [0.8, 1, 0.92, 0.9, 0.92, 0.74], [0.92, 0.58, 0.8, 0.48, 0.55, 0.48], [0.18, 0.48]], [[0.18, 0], [0.18, 1]], [[0, 0], [0.38, 0]], [[0.52, 0.48], [0.66, 0.44, 0.72, 0.26, 0.84, 0], [1, 0]]] },
  T: { w: 0.97, d: [[[0.01, 1], [0.99, 1]], [[0.5, 0], [0.5, 1]], [[0.21, 0], [0.79, 0]], ['p', [0.02, 1], [0, 0.66], [0.09, 0.64], [0.15, 0.78], [0.26, 0.88], [0.26, 1]], ['p', [0.98, 1], [1, 0.66], [0.91, 0.64], [0.85, 0.78], [0.74, 0.88], [0.74, 1]]] },
  U: { w: 1.1, d: [[[0.16, 1], [0.16, 0.36], [0.16, 0.12, 0.28, 0, 0.5, 0], [0.72, 0, 0.84, 0.12, 0.84, 0.36], [0.84, 1]], [[0, 1], [0.36, 1]], [[0.64, 1], [1, 1]]] },
  V: { w: 1.08, d: [[[0.14, 1], [0.5, 0], [0.86, 1]], [[0, 1], [0.3, 1]], [[0.7, 1], [1, 1]]] },
};
const FACES = { slab: SLAB, grot: GROT };

const glyphWidth = (face, ch, v) => (ch === ' ' ? 0.42 : Math.max(FACES[face][ch].w, v));

/** Width of a line of text for a capital height of 1. `gap` is the clear space between letters. */
export function textWidth(face, str, { v = 0.2, gap = 0.16 } = {}) {
  return [...str].reduce((t, ch, i) => t + glyphWidth(face, ch, v) + (i ? gap : 0), 0);
}

/** One capital, its lower left corner at the context's origin, `cap` tall; pen `v` across and `h` up, in capitals. */
export function drawGlyph(x, face, ch, cap, { v, h }) {
  if (ch === ' ') return;
  const g = FACES[face][ch];
  if (!g) throw new Error(`ranger-79950: no ${face} letter ${ch}`);
  const w = Math.max(g.w, v), k = h / v;
  x.save();
  x.scale(cap / k, cap); // the round pen of width h becomes v wide
  x.beginPath();
  x.rect(-0.02 * k, 0, (w + 0.04) * k, 1);
  x.clip(); // slanted strokes run past the box and are cut off flat at its foot and head
  x.lineJoin = 'miter';
  x.lineCap = 'butt';
  x.miterLimit = 8;
  x.strokeStyle = x.fillStyle;
  for (const stroke of g.d) {
    if (stroke[0] === 'p') {
      x.beginPath();
      stroke.slice(1).forEach(([a, b], i) => (i ? x.lineTo(a * w * k, b) : x.moveTo(a * w * k, b)));
      x.fill();
      continue;
    }
    const thin = stroke[0] === 't';
    const p = v * (thin ? 0.72 : 1);
    const X = (t) => (v / 2 + t * (w - v)) * k, Y = (t) => h / 2 + t * (1 - h);
    // A bar's ends reach the edge of the box, not the middle of the pen.
    const pts = (thin ? stroke.slice(1) : stroke).map((q) => (q === 'z' ? q : q.map((t, i) => (i % 2 ? Y(t) : X(t)))));
    const open = pts[pts.length - 1] !== 'z';
    if (open) stretch(pts, h / 2, v / 2 * k);
    if (thin) for (const q of pts) q[0] += (q[0] > X(0.5) ? 1 : -1) * (v - p) / 2 * k;
    x.lineWidth = h * (thin ? 0.72 : 1);
    x.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const q = pts[i];
      if (q === 'z') x.closePath();
      else if (!i) x.moveTo(q[0], q[1]);
      else if (q.length === 2) x.lineTo(q[0], q[1]);
      else x.bezierCurveTo(...q);
    }
    x.stroke();
  }
  x.restore();
}

/** Pushes the two ends of an open stroke out by the pen's half width when they run straight up or straight across. */
function stretch(pts, up, across) {
  const push = (end, next) => {
    const ex = end[end.length - 2], ey = end[end.length - 1], nx = next[next.length > 2 && next !== end ? 0 : next.length - 2], ny = next[next.length > 2 ? 1 : next.length - 1];
    const dx = ex - nx, dy = ey - ny;
    if (Math.abs(dx) < 1e-6) end[end.length - 1] += Math.sign(dy) * up;
    else if (Math.abs(dy) < 1e-6) end[end.length - 2] += Math.sign(dx) * across;
    else if (Math.abs(dy) > Math.abs(dx)) { const s = 1.6 * up / Math.abs(dy); end[end.length - 2] += dx * s; end[end.length - 1] += dy * s; }
  };
  const first = pts[0], last = pts[pts.length - 1], before = pts[pts.length - 2];
  push(first, pts[1]);
  if (last.length === 2) push(last, before.length === 2 ? before : before.slice(4));
}

/** A straight line of text centred on (cx, cy), `cap` tall. opts: v, h pen in capitals; gap between letters. */
export function drawText(x, face, str, cx, cy, cap, { v = 0.2, h = v * 0.75, gap = 0.16, gaps = null } = {}) {
  const chars = [...str];
  const space = (i) => (gaps ? gaps[i - 1] : gap);
  let total = 0;
  chars.forEach((ch, i) => { total += glyphWidth(face, ch, v) + (i ? space(i) : 0); });
  let at = cx - total * cap / 2;
  chars.forEach((ch, i) => {
    if (i) at += space(i) * cap;
    x.save();
    x.translate(at, cy - cap / 2);
    drawGlyph(x, face, ch, cap, { v, h });
    x.restore();
    at += glyphWidth(face, ch, v) * cap;
  });
}

/**
 * Text round a circle: feet at radius r, heads outward (`inward` = heads toward the centre, for text that reads
 * upright along the bottom of a dial). `deg` is where its middle lies, clockwise from 12 o'clock.
 */
export function drawArcText(x, face, str, r, deg, cap, { v = 0.2, h = v * 0.75, gap = 0.16, inward = false } = {}) {
  const chars = [...str], total = textWidth(face, str, { v, gap }) * cap, mid = inward ? r - cap / 2 : r + cap / 2;
  let at = -total / 2;
  for (const ch of chars) {
    const w = glyphWidth(face, ch, v) * cap, a = deg * TAU / 360 + (inward ? -1 : 1) * (at + w / 2) / mid;
    x.save();
    x.translate(mid * Math.sin(a), mid * Math.cos(a));
    x.rotate(-a + (inward ? Math.PI : 0));
    x.translate(-w / 2, -cap / 2);
    drawGlyph(x, face, ch, cap, { v, h });
    x.restore();
    at += w + gap * cap;
  }
}

/** The dial's own settings, read off Tudor's front picture: capital height in mm, pen and gaps in capitals. [R] */
export const PRINT = {
  shield: { h: 1.75, cx: -0.02, cy: 7.88 },
  TUDOR: { cy: 6.29, cap: 0.97, v: 0.215, h: 0.125, gaps: [0.18, 0.19, 0.14, 0.05] },
  GENEVE: { cy: 5.23, cap: 0.73, v: 0.175, h: 0.155, gaps: [0.16, 0.18, 0.19, 0.13, 0.15] },
  RANGER: { cy: -7.13, cap: 0.87, v: 0.16, h: 0.145, gaps: [-0.02, 0.09, 0.13, 0.155, 0.19] },
};

// --- the big numerals -------------------------------------------------------------------------------------------
// Centre lines of the 3, 6, 9 and of the 1 and 2 of 12, in mm from each numeral's middle, read off Tudor's front
// picture at 219 px a mm. One pen, NUMERAL_PEN wide, ends cut square. The first point starts a stroke; two numbers are
// a straight line to that point, six a cubic curve. [R]
export const NUMERAL_PEN = 0.73;
const NUMERALS = {
  12: [
    [[-1.499, 1.901], [-1.499, -1.927]],
    [[-0.592, 0.531], [-0.592, 1.176, -0.177, 1.565, 0.477, 1.565], [1.132, 1.565, 1.556, 1.264, 1.556, 0.822],
      [1.556, 0.424, 1.273, 0.177, 0.813, -0.08], [0.124, -0.46, -0.592, -0.813, -0.592, -1.927]],
    [[-0.592, -1.562], [1.91, -1.562]],
  ],
  3: [
    [[-1.046, 0.566], [-1.046, 1.18, -0.62, 1.565, 0.033, 1.565], [0.678, 1.565, 1.103, 1.238, 1.103, 0.805],
      [1.103, 0.354, 0.696, 0.027, 0.227, 0.027], [-0.188, 0.027]],
    [[-0.188, 0.027], [0.227, 0.027], [0.696, 0.027, 1.103, -0.318, 1.103, -0.769],
      [1.103, -1.238, 0.678, -1.547, 0.033, -1.547], [-0.62, -1.547, -1.046, -1.18, -1.046, -0.531]],
  ],
  6: [
    [[1.091, 0.531], [1.091, 1.15, 0.68, 1.538, 0.048, 1.538], [-0.695, 1.538, -1.031, 0.849, -1.031, -0.018],
      [-1.031, -0.92, -0.695, -1.565, 0.048, -1.565], [0.684, -1.565, 1.1, -1.256, 1.1, -0.796],
      [1.1, -0.336, 0.684, -0.018, 0.101, -0.018], [-0.403, -0.018, -0.801, -0.239, -0.925, -0.592]],
  ],
};
// The 9 is the 6 turned half a turn.
NUMERALS[9] = NUMERALS[6].map(s => s.map(p => p.map(v => -v)));

/** Where each numeral's middle sits on the dial, mm from the dial's centre. [R] */
export const NUMERAL_AT = { 12: [-0.05, 11.79], 3: [12.35, -0.04], 6: [0.02, -11.81], 9: [-12.32, -0.11] };

/** The strokes of numeral 12, 3, 6 or 9 as lines of points in mm from its own middle; `n` points to a curve. */
export function numeral(hour, n = 14) {
  return NUMERALS[hour].map((stroke) => {
    const out = [stroke[0].slice()];
    for (const q of stroke.slice(1)) {
      if (q.length === 2) { out.push(q.slice()); continue; }
      const p = out[out.length - 1];
      for (let i = 1; i <= n; i++) {
        const t = i / n, u = 1 - t, f = (k) => u ** 3 * p[k] + 3 * u * u * t * q[k] + 3 * u * t * t * q[2 + k] + t ** 3 * q[4 + k];
        out.push([f(0), f(1)]);
      }
    }
    return out;
  });
}
