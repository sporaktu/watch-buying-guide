// The birch dial: the pressed plate (birch.js), the flat minute ring with its printed ticks, the wall round it, eleven faceted
// markers with grooved tops, the applied GS, the print, and the framed date. Built once for each version.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';
import { mmCanvas, onCircle } from '../../kit/type.js';
import { GS, WORD, fillMark, raisedMark } from '../gs-lake-suwa/emblem.js';
import { sans, sansWidth } from '../gs-lake-suwa/lettering.js';
import { Facets } from '../gs-lake-suwa/facets.js';
import { D } from './dims.js';
import { COL } from './finish.js';
import { barkMaps, METAL } from './birch.js';

const HALF = 15.6;                     // half the painted square, mm
const DEG = Math.PI / 180;
const Z = D.dialZ;

// ---------------------------------------------------------------------------------------------------------------
// What the maker's front pictures show, mm. The two movements' dials are printed differently.
// ---------------------------------------------------------------------------------------------------------------

// NOT IN DIMS: the print. Read off the two square-on pictures, set flat at the dial's height (15.7 px/mm).
//   rows  [middle x, y, cap height, width];  foot  [clock angle of the middle, width along the arc, cap height, string's part]
//   tick  [r0, r1] of the ring's ticks;  hour  [width at 12, at the other hours]
const PRINT = {
  '9RB2': {
    rows: [[0.03, -6.56, 0.67, 5.95], [0.05, -7.9, 0.79, 2.1]], tick: [14.98, 15.45], hour: [0.62, 0.46],
    foot: [[[197.2, 2.28, 0.33], [188.0, 1.3, 0.27]], [[170.7, 1.67, 0.27], [165.0, 0.21, 0.27], [162.7, 0.1, 0.27]]], r: 14.63,
  },
  '9SA5': {
    rows: [[0.07, -6.62, 0.66, 6.6], [0.08, -7.77, 0.64, 4.52]], tick: [15.05, 15.38], hour: [0.6, 0.44],
    foot: [[[195.4, 1.95, 0.32], [187.3, 1.28, 0.27]], [[171.2, 1.74, 0.27], [165.2, 0.23, 0.27], [162.6, 0.23, 0.27]]], r: 14.5,
  },
};
const MINUTE = 0.095;                  // [R] a minute's tick across
const WORDMARK = { w: 8.5, at: [0.18, 5.92], off: 0.018 };
const APPLIED = { w: 2.86, at: [0.1, 8.13], up: 0.13 };   // its top stays under the hour hand

// NOT IN DIMS: the date's frame, both kinds the same but for the length. Corners at half heights y; z over the dial.
const DATE = {
  x0: 9.83, x1: { '9RB2': 14.15, '9SA5': 13.87 }, y: 1.69,
  wall: 0.09, ridge: 0.17, bevel: 0.2, lip: 0.06,          // upright foot, height of the ridge, its two bevels across
  foot: 0.36, footZ: -0.28, ledge: 0.55, ledgeZ: -0.33,    // foot of the grained inner wall, and the inner edge of the flat ledge under it
  discZ: 6.53,
  digit: { '9RB2': [2.02, 1.7], '9SA5': [1.75, 1.73] },    // a single figure, across and high
  pair: [1.13, 0.085, 0.135],                              // two figures: one across, the gap and the stroke in heights; off the 28 of a press picture of the SLGH005
};

// ---------------------------------------------------------------------------------------------------------------
// Letters. The four this watch needs that lettering.js does not have, in the same stroke, one cap high.
// ---------------------------------------------------------------------------------------------------------------

const oval = (x, w, h, a0, a1) => { x.ellipse(w / 2, 0.5, w / 2 - h, 0.5 - h, 0, a0, a1); };
const OWN = {
  C: [0.74, (x, w, h) => oval(x, w, h, 0.2 * Math.PI, 1.8 * Math.PI)],
  F: [0.57, (x, w, h) => { x.moveTo(h, -0.1); x.lineTo(h, 1.1); x.moveTo(h, 1 - h); x.lineTo(w, 1 - h); x.moveTo(h, 0.51); x.lineTo(w * 0.92, 0.51); }],
  H: [0.72, (x, w, h) => { for (const u of [h, w - h]) { x.moveTo(u, -0.1); x.lineTo(u, 1.1); } x.moveTo(h, 0.52); x.lineTo(w - h, 0.52); }],
  O: [0.78, (x, w, h) => oval(x, w, h, 0, Math.PI * 2)],
};
const widthOf = (ch, o) => (OWN[ch] ? OWN[ch][0] * o.wide : sansWidth(ch, 1, o));
/** One letter, centred on the origin, `cap` high. */
function letter(x, ch, cap, o) {
  if (!OWN[ch]) { sans(x, ch, cap, o); return; }
  const [w0, draw] = OWN[ch], w = w0 * o.wide;
  x.save();
  x.scale(cap, cap); x.translate(-w / 2, -0.5);
  x.beginPath(); x.rect(-0.2, 0, w + 0.4, 1); x.clip();
  x.lineWidth = o.weight; x.lineCap = 'butt'; x.lineJoin = 'miter';
  x.beginPath(); draw(x, w, o.weight / 2); x.stroke();
  x.restore();
}
/** Letters of a line with their middles, mm from the line's own middle. The letters are drawn wider until the gaps are a sixth of
 *  their height, then the gaps are opened or closed to reach `fit`. */
function setLine(str, cap, fit, o) {
  const plain = [...str].reduce((a, ch) => a + widthOf(ch, { ...o, wide: 1 }) * cap, 0);
  if (str.length > 1) o.wide = Math.min(1.3, Math.max(0.95, (fit - (str.length - 1) * cap * 0.16) / plain));
  const w = [...str].map(ch => widthOf(ch, o) * cap), gap = str.length > 1 ? (fit - w.reduce((a, b) => a + b, 0)) / (str.length - 1) : 0;
  let s = -(str.length > 1 ? fit : w[0]) / 2;
  return [...str].map((ch, i) => { const at = s + w[i] / 2; s += w[i] + gap; return [ch, at - (ch === 'A' && str[i - 1] === 'F' ? 0.1 * cap : 0)]; });   // the A tucks in under the F
}

/** The wordmark, its strokes a little thinner than the traced ones: a hair is taken off all round each letter. */
function wordmark(x) {
  const c = document.createElement('canvas'), k = 128, w = WORDMARK.w + 0.4, h = 1.8, t = c.getContext('2d');
  c.width = Math.round(w * k); c.height = Math.round(h * k);
  t.setTransform(k, 0, 0, -k, c.width / 2, c.height / 2);
  t.fillStyle = x.fillStyle; t.lineJoin = 'round'; t.lineWidth = 2 * WORDMARK.off;
  for (const g of WORD) {                                    // fillMark leaves the letter's outline as the current path
    t.globalCompositeOperation = 'source-over'; fillMark(t, [g], { width: WORDMARK.w });
    t.globalCompositeOperation = 'destination-out'; t.stroke();
  }
  x.save(); x.translate(...WORDMARK.at); x.scale(1, -1); x.drawImage(c, -w / 2, -h / 2, w, h); x.restore();
}

/** Everything printed, in the current fill and stroke, on a canvas in mm with y up. */
function print(x, look) {
  const p = PRINT[look.cal], o = { weight: look.tone === 'white' ? 0.18 : 0.145, wide: 1.06 };
  wordmark(x);
  look.print.forEach((str, i) => {
    const [mx, my, cap, fit] = p.rows[i];
    for (const [ch, at] of setLine(str, cap, fit, o)) { x.save(); x.translate(mx + at, my); letter(x, ch, cap, o); x.restore(); }
  });
  const small = { weight: look.tone === 'white' ? 0.21 : 0.17, wide: 1.25 };
  look.foot.forEach((str, side) => str && str.split(' ').forEach((part, i) => {
    const [deg, fit, cap] = p.foot[side][i];
    for (const [ch, at] of setLine(part, cap, fit, small)) onCircle(x, p.r, deg - at / p.r / DEG, () => letter(x, ch, cap, small), true);
  }));
  if (look.tone === 'white' && x.fillStyle !== '#808c00') x.fillStyle = '#0c0d0f';                    // the ticks are blacker than the letters
  const [t0, t1] = p.tick;
  for (let i = 0; i < 60; i++) {
    const w = (i % 5 ? MINUTE : i ? p.hour[1] : p.hour[0]) / 2;
    x.save(); x.rotate(-i * 6 * DEG); x.fillRect(-w, t0, 2 * w, t1 - t0); x.restore();
  }
  if (look.cal === '9SA5') { x.save(); x.globalAlpha = look.tone === 'white' ? 1 : 0.65; x.fillRect(DATE.x1['9SA5'] - 0.1, -0.25, 0.69, 0.5); x.restore(); }   // the block between the date's frame and the ring; grey on the dark dials
}

// ---------------------------------------------------------------------------------------------------------------
// Markers: lines running from the centre outwards, each a point of the cross-section; both ends are cut by planes.
// ---------------------------------------------------------------------------------------------------------------

// NOT IN DIMS: heights over the dial of the flat tops, the upright foot and the floor of a groove. Fitted by laying the
// built edges over the maker's three-quarter picture of the SLGB009, to about 0.05: groove 0.13 deep, nose falling 0.23.
const TOP = 0.37, FOOT = 0.14, VEE = 0.24, NOTCH = 0.2;   // NOTCH: how far a groove runs out into the sloping inner end

/**
 * tops: [[x0, x1], ...] of the flat tops, left to right. r0, r1: the foot's ends; t0, t1: the tops' ends.
 * w0: half width of the foot at r0; w1: at r1, or at `cut` where the outer corners are cut off.
 * dip: turns the right side's mirror a little downwards; the maker's 12 has that slope dark square on, though it looks as far up as others.
 * Each long side is one plane falling from the tops' edge to FOOT at w1; the foot narrows inwards, so the upright wall under it
 * grows from FOOT at the outer end to nearly the tops at the inner one.
 */
function marker({ tops, r0, r1, t0, t1, w0, w1, cut = null, nose = null, dip = 0 }) {
  const aim = (f, pts, n) => { const at = f.N.length, l = Math.hypot(...n); f.face(pts, n); for (let i = at; i < f.N.length; i++) f.N[i] = n[(i - at) % 3] / l; };
  const flat = new Facets([0, (r0 + r1) / 2, -4]), shiny = new Facets([0, (r0 + r1) / 2, -4]);
  const inner = (z) => (z < TOP ? t0 - NOTCH : t0), outer = (z) => r1 + (z - FOOT) / (TOP - FOOT) * (t1 - r1);
  const line = [];
  tops.forEach(([a, b], i) => { if (i) line.push([(tops[i - 1][1] + a) / 2, VEE]); line.push([a, TOP], [b, TOP]); });
  const end = cut ?? r1, side = nose ?? w1, last = line.length - 1, lip = line[last][0];
  // where the side's plane, the end's plane and the upright wall meet
  const fall = (TOP - FOOT) / (w1 - lip), rise = (TOP - FOOT) / (t0 - r0), taper = (w1 - w0) / (end - r0);
  const rc = r0 + (TOP - (w0 - lip) * fall - FOOT) / (rise + taper * fall), wc = w0 + taper * (rc - r0), zc = FOOT + rise * (rc - r0);
  const ending = [0, -rise, 1];                              // the whole inner end mirrors as one plane, the grooves' mouths too
  for (let i = 0; i < last; i++) {
    const [xa, za] = line[i], [xb, zb] = line[i + 1], a = [xa, inner(za), za], b = [xb, inner(zb), zb];
    (za === zb ? flat : shiny).face([a, b, [xb, outer(zb), zb], [xa, outer(za), za]], [za - zb, 0, xb - xa]);
    aim(shiny, [a, b, [xb, r0, FOOT]], ending); aim(shiny, [a, [xb, r0, FOOT], [xa, r0, FOOT]], ending);
    shiny.face([[xa, outer(za), za], [xb, outer(zb), zb], [xb, r1, FOOT], [xa, r1, FOOT]], [0, 1, 1]);
  }
  for (const s of [-1, 1]) {
    const x = s * lip, a = [x, t0, TOP], b = [x, outer(TOP), TOP], p = [s * w0, r0, FOOT], q = [s * w1, end, FOOT], c = [x, r0, FOOT], o = [s * side, r1, FOOT], k = [s * wc, rc, zc];
    aim(shiny, [a, c, p, k], ending);                        // the inner end runs right across
    aim(shiny, [a, b, q, k], [s * fall, s > 0 ? -dip : 0, 1]);   // the long slope beside the tops
    shiny.face([b, q, o], [s, 1, 1]);
    if (lip < side) shiny.face([b, o, [x, r1, FOOT]], [0, 1, 1]);
    shiny.face([k, q, [s * w1, end, -0.05], [s * w0, r0, -0.05], p], [s, 0, 0]);
  }
  const plan = [[w1, end], ...(cut ? [[side, r1], [-side, r1]] : []), [-w1, end]];
  for (const [a, b] of [[[-w0, r0], [w0, r0]], ...plan.slice(1).map((v, i) => [plan[i], v])]) shiny.face([[...a, FOOT], [...b, FOOT], [...b, -0.05], [...a, -0.05]], [b[1] - a[1], a[0] - b[0], 0]);
  return { flat, shiny };
}

function markers() {
  const flat = [], shiny = [], at = [0, 0, Z];
  // NOT IN DIMS: the figures of the brief, checked on the front and three-quarter pictures
  const bar = marker({ tops: [[-0.5025, -0.2975], [0.2975, 0.5025]], r0: 10.13, r1: 14.45, t0: 10.68, t1: 14.42, w0: 0.65, w1: 0.895 });
  const twelve = marker({ tops: [[-1.34, -0.76], [-0.24, 0.24], [0.76, 1.34]], r0: 10.05, r1: 14.42, t0: 10.6, t1: 14.33, w0: 1.44, w1: 2.2, cut: 13.95, nose: 1.42, dip: 0.13 });
  for (let h = 0; h < 12; h++) {
    if (h === 3) continue;                                   // the date's place
    const b = h ? bar : twelve;
    flat.push(b.flat.geometry({ deg: h * 30, at, shift: 0.13 * h })); shiny.push(b.shiny.geometry({ deg: h * 30, at }));
  }
  return { flat: merge(flat), shiny: merge(shiny) };
}

/** The date's frame, polished, and its grained inner walls. */
function frame(cal) {
  const d = DATE, x1 = d.x1[cal], bright = new Facets(), grained = new Facets();
  const rect = (inset, z) => [[d.x0 + inset, -d.y + inset, z], [x1 - inset, -d.y + inset, z], [x1 - inset, d.y - inset, z], [d.x0 + inset, d.y - inset, z]];
  const loops = [rect(0, Z - 0.05), rect(0, Z + d.wall), rect(d.bevel, Z + d.ridge), rect(d.bevel + d.lip, Z + d.ridge - 0.05), rect(d.foot, Z + d.footZ), rect(d.ledge, Z + d.ledgeZ), rect(d.ledge, d.discZ - 0.08)];
  const out = [[0, -1], [1, 0], [0, 1], [-1, 0]], look = [[1, 0], [1, 1], [-1, 1], [-1, 0.2], [-0.1, 1], [-1, 0]];
  for (let i = 0; i + 1 < loops.length; i++) for (let k = 0; k < 4; k++) {
    const l = (k + 1) % 4, a = loops[i], b = loops[i + 1], [s, up] = look[i];
    (i === 3 ? grained : bright).face([a[k], a[l], b[l], b[k]], [s * out[k][0], s * out[k][1], up]);
  }
  return { bright: bright.geometry(), grained: grained.geometry(), inner: rect(d.ledge, 0), cx: (d.x0 + x1) / 2 };
}

// ---------------------------------------------------------------------------------------------------------------
// The date's figures: broad, even strokes, the 6 and 9 nearly closed ovals. Each fills a box w x 1; t is the stroke.
// ---------------------------------------------------------------------------------------------------------------

const PI = Math.PI;
const FIGURE = {
  0: (x, w, t) => { x.ellipse(w / 2, 0.5, w / 2 - t / 2, 0.5 - t / 2, 0, 0, 2 * PI); x.closePath(); },
  1: (x, w, t) => { const u = w * 0.56; x.moveTo(u, -0.1); x.lineTo(u, 1.1); x.moveTo(u, 1 - t * 0.55); x.lineTo(u - 0.3, 0.76); },
  2: (x, w, t) => { const h = t / 2; x.moveTo(h, 0.69); x.bezierCurveTo(h, 0.87, w * 0.24, 1 - h, w * 0.5, 1 - h); x.bezierCurveTo(w * 0.8, 1 - h, w - h, 0.88, w - h, 0.71); x.bezierCurveTo(w - h, 0.52, w * 0.72, 0.44, h * 1.5, h); x.lineTo(w, h); },
  3: (x, w, t) => { const h = t / 2; x.moveTo(h, 0.74); x.bezierCurveTo(h * 1.2, 0.89, w * 0.26, 1 - h, w * 0.5, 1 - h); x.bezierCurveTo(w * 1.02, 1 - h, w * 1.02, 0.53, w * 0.42, 0.53); x.bezierCurveTo(w * 1.14, 0.53, w * 1.14, h, w * 0.5, h); x.bezierCurveTo(w * 0.24, h, h * 1.2, 0.12, h, 0.28); },
  4: (x, w, t) => { const u = w * 0.7; x.moveTo(u, -0.1); x.lineTo(u, 1.1); x.moveTo(u, 1 - t * 0.6); x.lineTo(t * 0.7, 0.24 + t / 2); x.lineTo(w, 0.24 + t / 2); },
  5: (x, w, t) => { const h = t / 2; x.moveTo(w * 0.93, 1 - h); x.lineTo(w * 0.17, 1 - h); x.lineTo(w * 0.105, 0.43); x.moveTo(w * 0.12, 0.485); x.bezierCurveTo(w * 0.32, 0.67, w - h, 0.7, w - h, 0.34); x.bezierCurveTo(w - h, 0.14, w * 0.76, h, w * 0.5, h); x.bezierCurveTo(w * 0.24, h, h * 1.2, 0.12, h, 0.27); },
  6: (x, w, t) => { const h = t / 2, b = 0.315; x.ellipse(w / 2, b, w / 2 - h, b - h, 0, 0, 2 * PI); x.closePath(); x.moveTo(h, b); x.bezierCurveTo(h, 0.7, w * 0.24, 1 - h, w * 0.54, 1 - h); x.bezierCurveTo(w * 0.68, 1 - h, w * 0.81, 0.88, w * 0.93, 0.78); },
  7: (x, w, t) => { x.moveTo(0, 1 - t / 2); x.lineTo(w - t * 0.6, 1 - t / 2); x.bezierCurveTo(w * 0.6, 0.72, w * 0.4, 0.4, w * 0.36, -0.1); },
  8: (x, w, t) => { const h = t / 2; const m = 0.545; x.ellipse(w / 2, (m + 1 - h) / 2, w / 2 - h * 1.6, (1 - h - m) / 2, 0, 0, 2 * PI); x.closePath(); x.moveTo(w - h, (m + h) / 2); x.ellipse(w / 2, (m + h) / 2, w / 2 - h, (m - h) / 2, 0, 0, 2 * PI); x.closePath(); },
  9: (x, w, t) => { x.translate(w, 1); x.rotate(PI); FIGURE[6](x, w, t); },
};

/** The white disc behind the window, painted again when the day changes. */
const DISC = ['#dfe2e3', '#20232b'];   // NOT IN DIMS: the white disc and its figure as the front pictures show them, a little cooler and greyer than COL has them
const NIGHT_DISC = ['#0b0b0e', '#e9eaf0'];   // NOT IN DIMS: the SLGH029 alone has a black disc with a white figure, in both of the maker's pictures
function dateFace(cal, aniso, open, dark) {   // open: half width and half height of the window, mm
  const c = document.createElement('canvas'), map = new THREE.CanvasTexture(c), wide = 3.9, w = 1024, h = 768, k = w / wide;
  c.width = w; c.height = h;
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = aniso;
  const x = c.getContext('2d'), [one, high] = DATE.digit[cal];
  let shown = 0;
  return {
    map, size: [wide, wide * h / w],
    show(day) {
      if (day === shown || !(day > 0)) return;
      shown = day;
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.fillStyle = dark ? NIGHT_DISC[0] : DISC[0]; x.fillRect(0, 0, w, h);
      x.strokeStyle = dark ? NIGHT_DISC[1] : DISC[1]; x.lineCap = 'butt'; x.lineJoin = 'miter'; x.miterLimit = 3;
      const s = String(day), two = s.length > 1, W = (two ? DATE.pair[0] : one) / high, gap = DATE.pair[1], t = two ? DATE.pair[2] : 0.155, ws = [...s].map(ch => (ch === '1' ? (two ? 0.5 : 0.6) : W));
      let at = -(ws.reduce((a, b) => a + b, 0) + gap * (s.length - 1)) / 2;
      [...s].forEach((ch, i) => {
        x.setTransform(k * high, 0, 0, -k * high, w / 2 + at * k * high, h / 2 + 0.5 * k * high);
        const left = ch === '1' ? 0.1 : 0; x.beginPath(); x.rect(-left, 0, ws[i] + left + 0.02, 1); x.save(); x.clip();
        x.beginPath(); FIGURE[ch](x, ws[i], t);
        x.lineWidth = t; x.stroke(); x.restore();
        at += ws[i] + gap;
      });
      // the frame's shade on the disc, deepest under its upper and left sides
      x.setTransform(k, 0, 0, k, w / 2, h / 2);
      x.beginPath(); x.rect(-9, -9, 18, 18); x.rect(open[0], -open[1], -2 * open[0], 2 * open[1]);
      x.shadowColor = dark ? 'rgba(0,0,0,0.8)' : 'rgba(60,66,74,0.85)'; x.fillStyle = dark ? '#000' : '#5a6068';
      for (const [blur, dx, dy] of [[0.42, 0.1, 0.13], [0.16, 0.03, 0.04]]) { x.shadowBlur = blur * k; x.shadowOffsetX = dx * k; x.shadowOffsetY = dy * k; x.fill('evenodd'); }
      x.shadowColor = 'transparent';
      map.needsUpdate = true;
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// The painted surface
// ---------------------------------------------------------------------------------------------------------------

/** How each press is drawn (birch.js barkMaps). */
const BARK = {
  fine: { slope: 1, rough: 0.05, grit: [0.016, 0.024], fray: 0.45 },
  deep: { slope: 1, rough: 0.07, grit: [0.014, 0.02], fray: 0.45 },
  dark: { slope: 1, rough: 0.07, grit: [0.018, 0.026], fray: 0.7, edge: true },      // the deep press in green and black: beaded hairlines
};
/** How light or dark the lines show, swing: [seen square on, added when seen from the lower right, least, most]; sand: how far the
 *  sand shows [square on, from the lower right]; dim: how far the ground goes down on the way there; keep: what is held of a line
 *  where it is neither dark nor light; soft: 1 where the lines broaden on the way to the lower right; deepest, highest: how far a groove can go down and a ridge up at most.
 *  NOT IN DIMS: [E] set against the maker's two views of each dial, by eye and by the spread of tones. Square on the fine press has
 *  dark grooves, which turn light from the lower right; the ridges of the deep press stay light and open and close. */
const FOLD = {
  fine: { swing: [1.55, -2.7, -0.95, 1.5], sand: [0.058, 0.085], dim: 0.27, keep: 0.25, deepest: 0.6, highest: 0.22, soft: 1 },
  deep: { swing: [0.84, 0.1, 0.65, 0.95], sand: [0.1, 0.11], dim: 0.03, keep: 0, deepest: 0.36, highest: 0.22 },
  dark: { swing: [1.23, 0.3, 0.9, 1.5], sand: [0.08, 0.14], dim: 0.05, keep: 0, deepest: 0.5, highest: 1 },
};
// NOT IN DIMS: sampled again on the maker's front pictures laid flat, without markers, hands, print and their shade
const TONES = {
  fine: { ground: '#edeeef', ring: '#cfd2d5', print: '#2a2e34' },
  deep: { ground: '#d8dbdd', ring: '#d2d5d8', print: '#23282b' },
  green: { ground: '#203436', crest: '#2c8268', ring: '#10292a', print: '#f1f2f4' },
  night: { ground: '#191a20', crest: '#7d7270', ring: '#101015', print: '#e6eaf3' },
};
const toneOf = (look) => ({ ...COL.dials[look.tone], ...TONES[look.tone === 'white' ? look.birch : look.tone] });

/** Short dark shade on the plate to the lower right of whatever stands on it: the parts are too low for the stage's shadows to show it.
 *  NOT IN DIMS: read across the markers of the SLGB009's front picture: 0.2 across at its darkest, gone by 0.35, thrown to 4 o'clock. */
function shade(x, k, look, dark) {
  const d = DATE, ink = dark ? 'rgba(0,0,0,0.8)' : 'rgba(80,86,94,0.95)';
  x.save();
  x.fillStyle = x.shadowColor = ink; x.shadowBlur = 0.12 * k; x.shadowOffsetX = 0.18 * k; x.shadowOffsetY = 0.11 * k;
  const quad = (deg, w0, r0, w1, r1) => { x.save(); x.rotate(-deg * DEG); x.beginPath(); x.moveTo(-w0, r0); x.lineTo(w0, r0); x.lineTo(w1, r1); x.lineTo(-w1, r1); x.closePath(); x.fill(); x.restore(); };
  for (let h = 1; h < 12; h++) if (h !== 3) quad(h * 30, 0.65, 10.13, 0.895, 14.45);
  quad(0, 1.44, 10.05, 2.2, 13.95);
  x.fillRect(d.x0, -d.y, d.x1[look.cal] - d.x0, 2 * d.y);
  x.shadowBlur = 0.09 * k; x.shadowOffsetX = 0.11 * k; x.shadowOffsetY = 0.08 * k;
  fillMark(x, GS, { width: APPLIED.w, at: APPLIED.at });
  x.restore();
}

/** Slow upright unevenness of the ground, a few tenths across and a millimetre or two long [E]: noise on a small canvas, drawn large. */
function mottle(x, deep) {
  const c = document.createElement('canvas'), w = 160, h = 40, s = c.getContext('2d');
  c.width = w; c.height = h;
  const im = new ImageData(w, h);
  let r = 9;
  for (let i = 0; i < w * h; i++) { r = (r * 16807) % 2147483647; const v = 2 * r / 2147483647 - 1; im.data.fill(v > 0 ? 255 : 0, 4 * i, 4 * i + 3); im.data[4 * i + 3] = 255 * deep * Math.abs(v) * 2.2; }
  s.putImageData(im, 0, 0);
  x.save(); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(c, -HALF, -HALF, 2 * HALF, 2 * HALF); x.restore();
}

function paint(look, renderer, aniso) {
  const max = renderer ? renderer.capabilities.maxTextureSize : 4096, big = Math.min(4096, max), n = Math.min(2048, max), tone = toneOf(look), dark = look.tone !== 'white';
  const time = [performance.now()], lap = () => time.push(performance.now());
  const { normal, fold } = barkMaps(look.birch, n, HALF, BARK[dark ? 'dark' : look.birch]);
  const sheet = (data) => { const c = document.createElement('canvas'); c.width = c.height = n; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data.buffer), n, n), 0, 0); return c; };
  const ringOf = (x, style, r = D.dialR) => { x.fillStyle = style; x.beginPath(); x.arc(0, 0, HALF * 1.5, 0, PI * 2); x.arc(0, 0, r, 0, PI * 2, true); x.fill('evenodd'); };
  const lay = (x, c) => { x.save(); x.scale(1, -1); x.drawImage(c, -HALF, -HALF, 2 * HALF, 2 * HALF); x.restore(); };
  lap();
  const face = mmCanvas(big, HALF), x = face.x;
  x.fillStyle = tone.ground; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  mottle(x, dark ? 0.012 : look.birch === 'deep' ? 0.05 : 0.02);
  shade(x, face.k, look, dark);
  ringOf(x, dark ? 'rgba(0,0,0,0.6)' : '#7d8288', D.dialR - 0.045);          // the thin dark line where the plate meets the ring
  ringOf(x, tone.ring);
  if (x.createConicGradient) {                                               // satin: paler below, darker at the upper left
    const g = x.createConicGradient(0, 0, 0);
    for (let i = 0; i <= 24; i++) { const v = Math.cos(i * 15 * DEG + 60 * DEG); g.addColorStop(i / 24, v > 0 ? `rgba(255,255,255,${0.3 * v})` : `rgba(90,96,104,${-0.22 * v})`); }
    if (!dark) ringOf(x, g);
  }
  x.fillStyle = x.strokeStyle = tone.print;
  print(x, look);
  lap();
  // red: the lines (middle: flat), green: roughness, blue: metal and sand. Silvered bark under thin lacquer, a satin ring, ink with no metal in it
  const surf = mmCanvas(n, HALF), s = surf.x;
  lay(s, sheet(fold));
  ringOf(s, `rgb(128,105,${METAL})`, D.dialR - 0.045);
  s.fillStyle = s.strokeStyle = 'rgb(128,140,0)';
  print(s, look);
  const bumps = mmCanvas(n, HALF), b = bumps.x;
  lay(b, sheet(normal));
  ringOf(b, 'rgb(128,128,255)', D.dialR - 0.045);
  lap();
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { map: tex(face.c, true), surface: tex(surf.c), normalMap: tex(bumps.c), ms: time.slice(1).map((t, i) => Math.round(t - time[i])) };
}

/** What the plate's material knows of the bark: `birchLine`, how far this point is lighter (+) or darker (-) from where it is seen. */
const FOLDS = `
uniform vec4 uFold; uniform vec2 uSand; uniform vec3 uHold; uniform vec4 uCrest; uniform float uTop, uSoft; uniform mat3 normalMatrix; uniform mat4 modelViewMatrix;
// where the eye is, mostly as the dial's middle sees it, so that the bark does not fade from one side of the dial to the other close up
float birchSide() {
  vec3 eye = normalize( mix( normalize( vViewPosition ), normalize( - ( modelViewMatrix * vec4( 0.0, 0.0, 7.0, 1.0 ) ).xyz ), 0.7 ) );
  return dot( eye, normalize( normalMatrix * vec3( 0.758, -0.652, 0.0 ) ) );
}
// the painted tone with the bark on it, worked out as the eye sees tones, not as light
vec3 birchBark( vec3 c ) {
  float side = birchSide(), go = clamp( uFold.x + uFold.y * side, uFold.z, uFold.w );
  vec3 s = texture2D( roughnessMap, vRoughnessMapUv ).rgb * 255.0;
  vec2 px = fwidth( vRoughnessMapUv ) * vec2( textureSize( roughnessMap, 0 ) );
  float wide = uSoft * smoothstep( 0.1, 0.8, side ), soft = textureLod( roughnessMap, vRoughnessMapUv, max( 2.6, log2( max( px.x, px.y ) + 1e-4 ) ) ).r * 255.0;
  float f = ( mix( s.r, 128.0 + 1.7 * ( soft - 128.0 ), wide ) - 128.0 ) / 127.0, sand = s.b > 60.0 ? ( s.b - ${METAL.toFixed(1)} ) / 14.0 : 0.0, bark = smoothstep( 40.0, 60.0, s.b );
  float v = f * go - uHold.y * abs( f ) * ( 1.0 - smoothstep( 0.0, 0.4, abs( go ) ) );     // a line stays a little dark where it goes over from dark to light
  float low = 1.0 - uHold.z * ( 1.0 - exp( min( v, 0.0 ) / uHold.z ) ), high = max( v, 0.0 );
  vec3 g = pow( c, vec3( 1.0 / 2.2 ) );
  float up = uTop * ( 1.0 - exp( - high / uTop ) );
  vec3 pale = mix( g, vec3( max( g.r, max( g.g, g.b ) ) ), up / uTop ) * ( 1.0 + up );        // a crest is plain white
  g = mix( pale, mix( g, uCrest.rgb, min( high, 1.15 ) ), uCrest.a );
  g *= mix( vec3( 1.0 ), vec3( 0.97, 0.995, 1.03 ), clamp( - v, 0.0, 1.0 ) );                 // the grooves are a cold grey
  return pow( max( g * low * ( 1.0 + sand * mix( uSand.x, uSand.y, smoothstep( 0.1, 0.8, abs( side ) ) ) ), 0.0 ), vec3( 2.2 ) ) * ( 1.0 - uHold.x * bark * smoothstep( 0.1, 0.8, side ) );
}
`;
/** The stage's neutral tone curve the other way round, so that a painted tone comes out on the screen as it was painted. */
const SHOW = `
vec3 birchShow( vec3 t ) {
  float p = max( t.r, max( t.g, t.b ) );
  if ( p > 0.88 ) { float q = 0.88 + 0.085 * ( 1.0 - exp( ( 0.88 - p ) / 0.085 ) ); t *= q / p; p = q; }      // white, not blown out
  if ( p > 0.76 ) t *= ( 0.52 + 0.0576 / ( 1.0 - p ) ) / p;
  float x = min( t.r, min( t.g, t.b ) );
  return t + ( x < 0.04 ? sqrt( max( x, 0.0 ) / 6.25 ) - x : 0.04 );
}
`;

/** NOT IN DIMS: how strongly the stage lights each part seen square on: [studio, display case, wrist]. Read off renders. */
const LIGHT = { pale: [1.42, 1.55, 1], dark: [1.6, 1.75, 1], disc: [1.6, 1.08, 1] };

const onWrist = (scene) => scene.children.some(o => o.name === 'wrist');
/**
 * Shows a painted tone as painted under the light it usually gets, and lets the site's light move it only so far: the studio's lamp
 * would drive a white plate past white and wipe the bark out, and the display case would leave it grey.
 *   usual: the light on it square on, [studio, display case, wrist];  soft: how far it follows less light (1: all the way);
 *   gain: how much lighter it gets at most.  By night it follows the light all the way down.
 *   folds: the plate's bark, crest: the colour of its ridges (dark dials);  shadow: what is left where the hands take the lamp away
 */
function painted(m, { usual, soft = 0.4, gain = 0.04, folds = null, crest = null, shadow = 1 }) {
  const c = new THREE.Color(crest ?? '#ffffff').convertLinearToSRGB(), uLit = { value: new THREE.Vector4(usual[0], soft, gain, 1) }, uShadow = { value: shadow };
  const f = folds && { uFold: { value: new THREE.Vector4(...folds.swing) }, uSand: { value: new THREE.Vector2(...folds.sand) }, uHold: { value: new THREE.Vector3(folds.dim, folds.keep, folds.deepest) }, uCrest: { value: new THREE.Vector4(c.r, c.g, c.b, crest ? 1 : 0) }, uTop: { value: folds.highest }, uSoft: { value: folds.soft ?? 0 } };
  m.onBeforeRender = (_, scene) => {
    const day = uLit.value.w = Math.min(1, m.envMap ? m.envMapIntensity * 8 : scene.environmentIntensity);
    uLit.value.x = 1 + day * (usual[onWrist(scene) ? 2 : m.envMap ? 1 : 0] - 1);              // the display case gives a kit steel 1/8 by day
  };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uLit, uShadow }, f);
    s.fragmentShader = s.fragmentShader.replace('void main() {', `${SHOW}${f ? FOLDS : ''}uniform vec4 uLit; uniform float uShadow;\nvoid main() {`).replace('#include <opaque_fragment>', `
      {
        const vec3 grey = vec3( 0.2126, 0.7152, 0.0722 );
        float seen = dot( outgoingLight, grey ) / max( dot( diffuseColor.rgb, grey ), 0.03 ), x = seen / uLit.x;
        float level = x < 1.0 ? mix( x, pow( max( x, 1e-4 ), uLit.y ), uLit.w ) : 1.0 + uLit.z * ( 1.0 - exp( 1.5 * ( 1.0 - x ) ) );
        #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
        if ( receiveShadow && uShadow < 1.0 ) { DirectionalLightShadow q = directionalLightShadows[ 0 ]; level *= mix( uShadow, 1.0, getShadow( directionalShadowMap[ 0 ], q.shadowMapSize, q.shadowIntensity, q.shadowBias, q.shadowRadius, vDirectionalShadowCoord[ 0 ] ) ); }
        #endif
        vec3 tone = ${f ? 'birchBark( diffuseColor.rgb )' : 'diffuseColor.rgb'} * level;
        outgoingLight = mix( tone, birchShow( tone ), uLit.w );
      }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => (f ? 'birch painted, bark' : 'birch painted');
  return m;
}

/**
 * The markers' silver. NOT IN DIMS: on the maker's front pictures every slope that looks up mirrors white (245 to 250) and every
 * slope that looks down dark grey (50 to 110), whichever marker it is on, and the flat tops lie between (200 to 225): one broad pale
 * window above, a little to the left. Seen from the side the tops are white, and what leans towards the eye is mid grey. The site's
 * two rooms have none such, so these small faces would all come out one grey. They mirror that window here, with `real` of the
 * site's own room and its lamps over it. It goes out at night with the room.
 *   k: how bright;  flat: what a face shows that looks straight at the eye;  low: what the dark half gives
 */
function windowed(kit, name, { k = 1.6, flat = 0.62, low = 0.125, real = 0.18, color = null } = {}) {
  const m = kit.clone(), uDay = { value: 0 }, uPane = { value: new THREE.Vector4(k, flat, low, real) };
  m.name = name;
  if (color != null) m.color.multiply(new THREE.Color(color));
  m.onBeforeRender = (_, scene) => { uDay.value = onWrist(scene) ? 0 : Math.min(1, m.envMap ? m.envMapIntensity * 8 : scene.environmentIntensity); };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uDay, uPane });
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uDay; uniform vec4 uPane;
      float birchPane( vec3 d, vec3 eye ) {
        float up = 0.966 * d.y - 0.259 * d.x, off = length( d.xy );
        float front = mix( uPane.y, mix( uPane.z * ( 1.0 + 0.8 * smoothstep( 0.76, 0.84, d.z ) ), 1.0, smoothstep( 0.07, 0.17, up ) ), smoothstep( 0.12, 0.45, off ) );
        float away = - dot( d.xy, eye.xy ) / max( dot( eye.xy, eye.xy ), 0.01 );              // 1 for a flat top, less for a face that leans towards the eye
        float side = mix( uPane.z + 0.03 + 0.1 * smoothstep( 0.2, 0.9, up ), 0.62 + 0.38 * smoothstep( -0.7, 0.5, up ), smoothstep( 0.78, 0.94, away ) );
        return mix( uPane.z, mix( front, side, smoothstep( 0.25, 0.6, length( eye.xy ) ) ), smoothstep( -0.25, 0.05, d.z ) );     // the upright walls stay dark
      }`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 d = transformDirectionByInverseViewMatrix( reflect( - geometryViewDir, geometryNormal ), viewMatrix );
        float pane = birchPane( d, transformDirectionByInverseViewMatrix( geometryViewDir, viewMatrix ) );
        vec3 room = reflectedLight.indirectSpecular * uPane.w * ( 0.05 + 0.95 * pane );        // the room's own lamps, paler and never brighter than the face allows
        float lit = dot( room, vec3( 0.2126, 0.7152, 0.0722 ) );
        room = mix( room, vec3( lit ), 0.7 ) * min( 1.0, ( 0.04 + 0.5 * pane ) / max( lit, 1e-4 ) );
        reflectedLight.indirectSpecular = mix( reflectedLight.indirectSpecular, room, uDay ) + uDay * uPane.x * pane * mix( vec3( 0.86, 0.98, 1.12 ), vec3( 1.0 ), smoothstep( 0.1, 0.5, pane ) ) * diffuseColor.rgb;
        reflectedLight.directSpecular *= mix( 1.0, 0.04 + 0.96 * pane, uDay ); }`);
  };
  m.customProgramCacheKey = () => 'birch window';
  return m;
}

export async function buildDial({ M, F, look, renderer, report }) {
  const group = new THREE.Group(), aniso = M.maxAniso ?? 8;
  const add = (g, m, name, cast = true) => { const mesh = new THREE.Mesh(g, m); mesh.name = name; mesh.castShadow = cast; mesh.receiveShadow = true; group.add(mesh); return mesh; };
  const art = paint(look, renderer, aniso), total = art.ms.reduce((a, b) => a + b, 0);
  report.dial = { paintMs: art.ms };
  if (total > 4000) report.warnings.push(`dial: painting took ${total} ms`);

  const d = DATE, x1 = d.x1[look.cal], plate = new THREE.Shape().absarc(0, 0, D.dialR + 0.02, 0, PI * 2), e = 0.12;
  plate.holes.push(new THREE.Path([[d.x0 + e, -d.y + e], [d.x0 + e, d.y - e], [x1 - e, d.y - e], [x1 - e, -d.y + e]].map(p => new THREE.Vector2(...p))));
  const field = new THREE.ShapeGeometry(plate, 160).translate(0, 0, Z).toNonIndexed();
  const ring = lathe([[[D.ringR + 0.03, D.ringZ], [D.dialR, D.ringZ]], [[D.dialR, D.ringZ], [D.dialR, Z - 0.05]]], { segs: 200 }).toNonIndexed();
  for (const g of [field, ring]) {
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i), py = p.getY(i), k = g === ring && p.getZ(i) < D.ringZ - 0.001 ? (D.dialR + 0.03) / Math.hypot(px, py) : 1;   // the ring's own edge is plain
      uv.setXY(i, 0.5 + k * px / (2 * HALF), 0.5 + k * py / (2 * HALF));
    }
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
  }
  const pale = look.tone === 'white', skin = new THREE.MeshPhysicalMaterial({
    name: `birch ${look.tone}`, map: art.map, normalMap: art.normalMap, roughnessMap: art.surface, roughness: 1, metalnessMap: art.surface, metalness: 1, specularIntensity: pale ? 1 : 0.5,
  });
  skin.userData.sparkle = { room: 'soft', strength: 1 };
  painted(skin, pale ? { usual: LIGHT.pale, folds: FOLD[look.birch], shadow: 0.62 } : { usual: LIGHT.dark, soft: 0.5, gain: 0.12, folds: FOLD.dark, crest: TONES[look.tone].crest, shadow: 0.62 });
  add(merge([field, ring]), skin, 'dial plate and minute ring', false);
  add(lathe([[[D.glassR, D.rehautZ], [D.ringR, D.ringZ - 0.02]]], { segs: 200 }), M.rehaut, 'rehaut', false);

  const marks = markers(), cut = windowed(M.rhodium || M.polished, 'markers, cut faces'), tops = windowed(M.brushed, 'markers, brushed tops', { flat: 0.68 });
  add(marks.shiny, cut, 'markers');
  add(marks.flat, tops, 'markers, brushed tops', false);
  const f = frame(look.cal);
  add(f.bright, windowed(M.rhodium || M.polished, 'date frame, polished', { k: 1.05 }), 'date frame');
  add(f.grained, M.satin, 'date frame, inner walls', false);
  const gs = raisedMark(GS, { width: APPLIED.w, at: APPLIED.at, z0: Z - 0.02, z1: Z + APPLIED.up, bevel: 0.03 });
  add(merge(gs.map(l => l.top)), windowed(M.rhodium || M.polished, 'applied GS, tops', { flat: 1 }), 'applied GS');
  add(merge(gs.map(l => l.edge)), windowed(M.rhodium || M.polished, 'applied GS, walls', { k: 0.6, flat: 0.12, low: 0.1, real: 0.08, color: '#a9adb3' }), 'applied GS, walls', false);

  const date = dateFace(look.cal, aniso, [(x1 - d.x0) / 2 - d.ledge, d.y - d.ledge], look.tone === 'night');
  add(new THREE.PlaneGeometry(...date.size).translate(f.cx, 0, d.discZ), painted(new THREE.MeshPhysicalMaterial({ name: 'date disc', map: date.map, roughness: 0.6, specularIntensity: 0.3 }), { usual: LIGHT.disc }), 'date disc', false);
  return { group, tick(now) { date.show(report.date = now.getDate()); } };
}
