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
import { barkMaps } from './birch.js';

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
const WORDMARK = { w: 8.5, at: [0.18, 5.92] };
const APPLIED = { w: 2.86, at: [0.1, 8.13], up: 0.17 };   // its top stays under the hour hand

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
  return [...str].map((ch, i) => { const at = s + w[i] / 2; s += w[i] + gap; return [ch, at]; });
}

/** Everything printed, in the current fill and stroke, on a canvas in mm with y up. */
function print(x, look) {
  const p = PRINT[look.cal], o = { weight: look.tone === 'white' ? 0.165 : 0.14, wide: 1.06 };
  fillMark(x, WORD, { width: WORDMARK.w, at: WORDMARK.at });
  look.print.forEach((str, i) => {
    const [mx, my, cap, fit] = p.rows[i];
    for (const [ch, at] of setLine(str, cap, fit, o)) { x.save(); x.translate(mx + at, my); letter(x, ch, cap, o); x.restore(); }
  });
  const small = { weight: 0.17, wide: 1.25 };
  look.foot.forEach((str, side) => str && str.split(' ').forEach((part, i) => {
    const [deg, fit, cap] = p.foot[side][i];
    for (const [ch, at] of setLine(part, cap, fit, small)) onCircle(x, p.r, deg - at / p.r / DEG, () => letter(x, ch, cap, small), true);
  }));
  const [t0, t1] = p.tick;
  for (let i = 0; i < 60; i++) {
    const w = (i % 5 ? MINUTE : i ? p.hour[1] : p.hour[0]) / 2;
    x.save(); x.rotate(-i * 6 * DEG); x.fillRect(-w, t0, 2 * w, t1 - t0); x.restore();
  }
  if (look.cal === '9SA5') x.fillRect(DATE.x1['9SA5'] - 0.1, -0.25, 0.69, 0.5);   // the block between the date's frame and the ring
}

// ---------------------------------------------------------------------------------------------------------------
// Markers: lines running from the centre outwards, each a point of the cross-section; both ends are cut by planes.
// ---------------------------------------------------------------------------------------------------------------

// NOT IN DIMS: heights over the dial of the flat tops, the upright foot and the floor of a groove, solved from how far each corner
// moves between the front and the three-quarter picture, on the markers at 12 and 9: groove 0.13 deep, nose falling 0.23.
const TOP = 0.37, FOOT = 0.14, VEE = 0.24;

/**
 * tops: [[x0, x1], ...] of the flat tops, left to right. r0, r1: the foot's ends; t0, t1: the tops' ends.
 * w0: half width of the foot at r0; w1: at r1, or at `cut` where the outer corners are cut off.
 */
function marker({ tops, r0, r1, t0, t1, w0, w1, cut = null, nose = null }) {
  const flat = new Facets([0, (r0 + r1) / 2, -4]), shiny = new Facets([0, (r0 + r1) / 2, -4]);
  const inner = (z) => r0 + (z - FOOT) / (TOP - FOOT) * (t0 - r0), outer = (z) => r1 + (z - FOOT) / (TOP - FOOT) * (t1 - r1);
  const line = [];
  tops.forEach(([a, b], i) => { if (i) line.push([(tops[i - 1][1] + a) / 2, VEE]); line.push([a, TOP], [b, TOP]); });
  const end = cut ?? r1, side = nose ?? w1, last = line.length - 1;
  for (let i = 0; i < last; i++) {
    const [xa, za] = line[i], [xb, zb] = line[i + 1];
    (za === zb ? flat : shiny).face([[xa, inner(za), za], [xb, inner(zb), zb], [xb, outer(zb), zb], [xa, outer(za), za]], [za - zb, 0, xb - xa]);
    shiny.face([[xa, inner(za), za], [xb, inner(zb), zb], [xb, r0, FOOT], [xa, r0, FOOT]], [0, -1, 1]);
    shiny.face([[xa, outer(za), za], [xb, outer(zb), zb], [xb, r1, FOOT], [xa, r1, FOOT]], [0, 1, 1]);
  }
  for (const [s, x] of [[-1, line[0][0]], [1, line[last][0]]]) {
    const a = [x, inner(TOP), TOP], b = [x, outer(TOP), TOP], p = [s * w0, r0, FOOT], q = [s * w1, end, FOOT], c = [x, r0, FOOT], o = [s * side, r1, FOOT];
    shiny.face([a, c, p], [0, -1, 1]);                       // the inner end's corner
    shiny.face([a, b, q], [s, 0, 1]); shiny.face([a, q, p], [s, 0, 1]);   // the long slope beside the tops
    shiny.face([b, q, o], [s, 1, 1]);
    if (Math.abs(x) < side) shiny.face([b, o, [x, r1, FOOT]], [0, 1, 1]);
  }
  const plan = [[-w0, r0], [w0, r0], [w1, end], ...(cut ? [[side, r1], [-side, r1]] : []), [-w1, end]];
  plan.forEach((a, i) => { const b = plan[(i + 1) % plan.length]; shiny.face([[...a, FOOT], [...b, FOOT], [...b, -0.05], [...a, -0.05]], [a[1] - b[1], b[0] - a[0], 0].map(v => -v)); });
  return { flat, shiny };
}

function markers() {
  const flat = [], shiny = [], at = [0, 0, Z];
  // NOT IN DIMS: the figures of the brief, checked on the front and three-quarter pictures
  const bar = marker({ tops: [[-0.5025, -0.2975], [0.2975, 0.5025]], r0: 10.13, r1: 14.45, t0: 10.68, t1: 14.42, w0: 0.65, w1: 0.895 });
  const twelve = marker({ tops: [[-1.34, -0.76], [-0.24, 0.24], [0.76, 1.34]], r0: 10.05, r1: 14.42, t0: 10.6, t1: 14.33, w0: 1.44, w1: 2.2, cut: 13.95, nose: 1.42 });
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
function dateFace(cal, aniso, open) {   // open: half width and half height of the window, mm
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
      x.fillStyle = COL.dateDisc; x.fillRect(0, 0, w, h);
      x.strokeStyle = COL.ink; x.lineCap = 'butt'; x.lineJoin = 'miter'; x.miterLimit = 3;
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
      x.shadowColor = 'rgba(60,66,74,0.75)'; x.fillStyle = '#5a6068';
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
  fine: { slope: 1.7, rough: 0.12, long: 0.25, rag: 0.8, dark: 0.25, soil: 0.035, speck: 0.08, side: 0, grain: 0.12 },
  deep: { slope: 1.9, rough: 0.14, long: 0.13, rag: 0.6, dark: 0.25, soil: 0.045, speck: 0.08, side: 1, grain: 0.14 },
  dark: { slope: 1.9, rough: 0.12, long: 0.1, rag: 0.7, dark: 0.2, soil: 0.05, speck: 0.14, side: 1, grain: 0.1 },   // the deep press in green and black
};
/** How light or dark a fold shows [seen square on, added when seen from the lower right, least, most], and how far the whole plate
 *  goes down as it tilts. NOT IN DIMS: read off the maker's two views of each dial. Square on the fine press has dark grooves, which
 *  turn light from the lower right; on the deep press the light goes over from one side of a fold to the other. */
const FOLD = {
  fine: { swing: [0.58, -1.4, -0.5, 1.0], dim: 0.36 },
  deep: { swing: [-0.56, 1.15, -0.75, 0.62], dim: 0.26 },
  dark: { swing: [-1.3, 3.0, -1.6, 1.7], dim: 0.1 },
};
// NOT IN DIMS: sampled again on the maker's front pictures laid flat, without markers, hands, print and their shade: middle, darkest and brightest hundredths
const TONES = {
  white: { ground: '#dcdddf', deep: '#8b9197', crest: '#f9f9f9' },
  green: { ground: '#2b4144', deep: '#030706', crest: '#437f6e' },
  night: { ground: '#26282f', deep: '#050406', crest: '#665d5a' },
};

const SILVER = { lit: [0.53, 0.2, 0.7, 0.4], inCase: [1.7, 0.84], wrist: 1.5 };   // see silvered() below

/** Soft shade on the plate round whatever stands on it: the parts are too low for the stage's shadows to show it. */
function shade(x, k, look, dark) {
  const d = DATE, ink = `rgba(${dark ? '0,0,0' : '70,76,84'},`;
  x.save();
  x.fillStyle = `${ink}0.5)`; x.shadowColor = `${ink}0.7)`; x.shadowBlur = 0.34 * k; x.shadowOffsetX = 0.08 * k; x.shadowOffsetY = 0.1 * k;
  const quad = (deg, w0, r0, w1, r1) => { x.save(); x.rotate(-deg * DEG); x.beginPath(); x.moveTo(-w0, r0); x.lineTo(w0, r0); x.lineTo(w1, r1); x.lineTo(-w1, r1); x.closePath(); x.fill(); x.restore(); };
  for (let h = 1; h < 12; h++) if (h !== 3) quad(h * 30, 0.65, 10.13, 0.895, 14.45);
  quad(0, 1.44, 10.05, 2.2, 13.95);
  x.fillRect(d.x0, -d.y, d.x1[look.cal] - d.x0, 2 * d.y);
  x.shadowBlur = 0.16 * k; x.shadowOffsetX = 0.05 * k; x.shadowOffsetY = 0.06 * k;
  fillMark(x, GS, { width: APPLIED.w, at: APPLIED.at });
  x.restore();
}

function paint(look, renderer, aniso) {
  const max = renderer ? renderer.capabilities.maxTextureSize : 4096, big = Math.min(4096, max), n = Math.min(2048, max), tone = { ...COL.dials[look.tone], ...TONES[look.tone] };
  const time = [performance.now()], lap = () => time.push(performance.now());
  const { color, normal, fold } = barkMaps(look.birch, n, HALF, tone, { ...BARK[look.tone === 'white' ? look.birch : 'dark'] });
  const sheet = (data) => { const c = document.createElement('canvas'); c.width = c.height = n; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data.buffer), n, n), 0, 0); return c; };
  const ringOf = (x, style) => { x.fillStyle = style; x.beginPath(); x.arc(0, 0, HALF * 1.5, 0, PI * 2); x.arc(0, 0, D.dialR, 0, PI * 2, true); x.fill('evenodd'); };
  const lay = (x, c) => { x.save(); x.scale(1, -1); x.drawImage(c, -HALF, -HALF, 2 * HALF, 2 * HALF); x.restore(); };
  lap();
  const face = mmCanvas(big, HALF), x = face.x;
  lay(x, sheet(color));
  shade(x, face.k, look, look.tone !== 'white');
  ringOf(x, tone.ring);
  x.fillStyle = x.strokeStyle = tone.print;
  print(x, look);
  lap();
  // red: the folds (middle: flat), green: roughness, blue: metal. Silvered bark under thin lacquer, a satin ring, ink with no metal in it
  const surf = mmCanvas(n, HALF), s = surf.x;
  lay(s, sheet(fold));
  ringOf(s, 'rgb(128,105,120)');
  s.fillStyle = s.strokeStyle = 'rgb(128,140,0)';
  print(s, look);
  const bumps = mmCanvas(n, HALF), b = bumps.x;
  lay(b, sheet(normal));
  ringOf(b, 'rgb(128,128,255)');
  lap();
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { map: tex(face.c, true), surface: tex(surf.c), normalMap: tex(bumps.c), ms: time.slice(1).map((t, i) => Math.round(t - time[i])) };
}

/** What both dials' materials know of the folds: `birchFold`, how far this point is lighter (+) or darker (-) from where it is seen. */
const FOLDS = `
uniform vec4 uFold; uniform float uDim; uniform mat3 normalMatrix;
float birchSide() { return dot( normalize( vViewPosition ), normalize( normalMatrix * vec3( 0.758, -0.652, 0.0 ) ) ); }
float birchFold() { return ( texture2D( roughnessMap, vRoughnessMapUv ).r * 255.0 - 128.0 ) / 127.0 * clamp( uFold.x + uFold.y * birchSide(), uFold.z, uFold.w ); }
float birchTilt() { float up = abs( dot( normalize( vViewPosition ), normalize( normalMatrix * vec3( 0.0, 0.0, 1.0 ) ) ) ); return 1.0 - uDim * smoothstep( 0.08, 0.6, 1.0 - up ); }
`;
const foldUniforms = (f) => ({ uFold: { value: new THREE.Vector4(...f.swing) }, uDim: { value: f.dim } });

const onWrist = (scene) => scene.children.some(o => o.name === 'wrist');
/**
 * Holds the pale dial between flat white and dark grey. The studio's lamp drives a white plate past white and wipes the bark
 * out; the display case leaves it grey. Above `u.x` the light climbs along a shoulder `u.y` high, u.w gives the folds back what
 * the shoulder took, and u.z takes the lamps' tint off; c is the case's own scale: how far the shading is drawn out, how bright.
 */
function silvered(m, u, c, wrist, folds = null) {
  const f = folds && foldUniforms(folds), uSilver = { value: new THREE.Vector4(...u) }, uCase = { value: new THREE.Vector2(...c) }, uWrist = { value: 0 };
  m.onBeforeRender = (_, scene) => { uWrist.value = onWrist(scene) ? wrist : 0; };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uSilver, uCase, uWrist }, f);
    s.fragmentShader = s.fragmentShader.replace('void main() {', (f ? FOLDS : '') + 'uniform vec4 uSilver; uniform vec2 uCase; uniform float uWrist;\nvoid main() {').replace('#include <opaque_fragment>', `
      {
        float light = max( dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-4 ), shown = light;
        if ( uWrist > 0.0 ) shown = light * uWrist;
        #ifdef USE_ENVMAP
        else if ( envMapIntensity < 0.6 && diffuseColor.g > 0.2 ) shown = uCase.y * pow( light / 0.9, light < 0.9 ? uCase.x : 2.0 );
        #endif
        if ( shown > uSilver.x ) {
          float full = shown;
          shown = uSilver.x + uSilver.y * log( 1.0 + ( full - uSilver.x ) / uSilver.y );
          #if NUM_DIR_LIGHTS > 0 && defined( USE_NORMALMAP_TANGENTSPACE )
          vec3 lamp = directionalLights[ 0 ].direction;
          float relief = max( dot( normal, lamp ), 0.0 ) / max( dot( nonPerturbedNormal, lamp ), 0.25 );
          shown *= mix( 1.0, clamp( relief, 0.6, 1.25 ), uSilver.w * clamp( 2.0 * ( 1.0 - shown / full ), 0.0, 1.0 ) );
          #endif
        }
        ${f ? 'shown *= pow( max( 1.0 + birchFold(), 0.05 ), 2.2 ) * birchTilt();' : ''}
        shown *= mix( 0.12, 1.0, smoothstep( 0.02, 0.14, diffuseColor.g ) );                  // the print stays black where the plate shines
        outgoingLight = mix( outgoingLight, vec3( light ), uSilver.z ) * shown / light;
        ${f ? 'outgoingLight *= mix( vec3( 1.0 ), vec3( 0.955, 0.995, 1.035 ), clamp( - 2.0 * birchFold(), 0.0, 1.0 ) );' : ''}
      }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => (f ? 'birch silver, folds' : 'birch silver');
  return m;
}
/** The green and black dials keep their colour: what they mirror is bent over towards `most`, so no tilt turns them grey. A fold's
 *  lit side goes over to `crest`, the other side goes down, less so seen square on, where the maker's grooves hardly show. */
function lacquered(m, most, lamps, folds, crest) {
  const f = foldUniforms(folds), uCrest = { value: new THREE.Color(crest) };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, f, { uCrest });
    s.fragmentShader = s.fragmentShader.replace('void main() {', `${FOLDS}uniform vec3 uCrest;\nvoid main() {`).replace('#include <map_fragment>', `#include <map_fragment>
      { float f = birchFold();
        diffuseColor.rgb = f > 0.0 ? mix( diffuseColor.rgb, uCrest, 1.1 * smoothstep( 0.35, 1.25, f ) ) : diffuseColor.rgb * pow( max( 1.0 + f * mix( 0.35, 1.0, smoothstep( 0.2, 0.8, birchSide() ) ), 0.04 ), 2.2 );
        diffuseColor.rgb *= birchTilt(); }`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 a = reflectedLight.indirectSpecular, b = reflectedLight.directSpecular;
        float open = pow( clamp( 1.0 + 0.9 * birchFold(), 0.03, 1.0 ), 1.6 );                 // no lamp reaches the floor of a groove
        reflectedLight.indirectSpecular *= open * ${most.toFixed(3)} / ( ${most.toFixed(3)} + max( a.r, max( a.g, a.b ) ) );
        reflectedLight.directSpecular *= open * ${lamps.toFixed(3)} / ( ${lamps.toFixed(3)} + max( b.r, max( b.g, b.b ) ) ); }`);
  };
  m.customProgramCacheKey = () => `birch lacquer ${most} ${lamps}`;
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
  if (pale) { skin.userData.sparkle = { room: 'soft', strength: 1 }; silvered(skin, SILVER.lit, SILVER.inCase, SILVER.wrist, FOLD[look.birch]); } else lacquered(skin, 0.045, 0.1, FOLD.dark, TONES[look.tone].crest);
  add(merge([field, ring]), skin, 'dial plate and minute ring', false);
  add(lathe([[[D.glassR, D.rehautZ], [D.ringR, D.ringZ - 0.02]]], { segs: 200 }), M.rehaut, 'rehaut', false);

  const marks = markers();
  add(marks.shiny, F.silver, 'markers');
  add(marks.flat, M.brushed, 'markers, brushed tops', false);
  const f = frame(look.cal);
  add(f.bright, F.silver, 'date frame');
  add(f.grained, M.satin, 'date frame, inner walls', false);
  const gs = raisedMark(GS, { width: APPLIED.w, at: APPLIED.at, z0: Z - 0.02, z1: Z + APPLIED.up, bevel: 0.03 });
  add(merge(gs.flatMap(l => [l.top, l.edge])), F.silver, 'applied GS');

  const date = dateFace(look.cal, aniso, [(x1 - d.x0) / 2 - d.ledge, d.y - d.ledge]);
  add(new THREE.PlaneGeometry(...date.size).translate(f.cx, 0, d.discZ), silvered(new THREE.MeshPhysicalMaterial({ name: 'date disc', map: date.map, roughness: 0.6, specularIntensity: 0.3 }), [0.7, 0.1, 1, 0], [1, 0.8], 1.3), 'date disc', false);
  return { group, tick(now) { date.show(report.date = now.getDate()); } };
}
