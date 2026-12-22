// The dial: green gloss lacquer, its printing (all drawn as our own outlines, so it looks the same on every
// machine), the minute track, the applied white-gold batons with Chromalight lume and the applied coronet at 12.
//
// Every place and size of the print is in pixels of the square-on dial picture (22.55 px/mm, centre 539.5, 542).
import * as THREE from '../../vendor/three.module.js';
import { insetPoly } from '../../kit/geo.js';
import { D } from './dims.js';
import { coronet, drawCoronet } from './coronet.js';
import { COLORS } from './finish.js';

const DEG = Math.PI / 180;
const PX = 22.55, PCX = 539.5, PCY = 542;
const mx = (px) => (px - PCX) / PX;
const my = (py) => (PCY - py) / PX;

const HALF = D.dialR + 0.05;   // half width of the print canvas, mm
const HIGH = D.markerTop - D.dialZ;

// NOT IN DIMS: measured on the dial picture.
const BATON = { r0: 9.97, r1: 14.02, w: 1.2 };      // single batons at 1, 2, 4, 5, 7, 8, 10, 11
const TWIN = { r0: 9.62, r1: 14.08, w: 1.28, off: 0.665 };   // the pairs at 3, 6, 9
const CROWN = { width: 3.45, y: 12.17 };            // applied coronet at 12
const TICK = { r0: 14.71, r1: 15.49, w: 0.215 };    // minute marks
const SQUARE = { r0: 14.66, r1: 15.48, w: 0.87 };   // five-minute squares
// The lacquer as painted; the studio's reflection lies over it, so this is darker than the picture's (14,106,62).
const LACQUER = '#08562f';

// ---------------------------------------------------------------------------------------------------------------
// Lettering
// ---------------------------------------------------------------------------------------------------------------

// The plain capitals: centre lines in a box one wide and one tall, u right, v up.
// ['M',u,v] move, ['L',u,v] line, ['C',u1,v1,u2,v2,u,v] curve.
const K = 0.55;
const oval = [
  ['M', 0.5, 1], ['C', 0.5 + 0.62 * 0.5, 1, 1, 0.5 + 0.68 * 0.5, 1, 0.5], ['C', 1, 0.5 - 0.68 * 0.5, 0.81, 0, 0.5, 0],
  ['C', 0.19, 0, 0, 0.16, 0, 0.5], ['C', 0, 0.84, 0.19, 1, 0.5, 1], ['Z'],
];
const bowl = (bottom) => {
  const m = (1 + bottom) / 2, h = (1 - bottom) / 2;
  return [['M', 0, 1], ['L', 0.6, 1], ['C', 0.6 + 0.4 * K, 1, 1, m + h * K, 1, m], ['C', 1, m - h * K, 0.6 + 0.4 * K, bottom, 0.6, bottom], ['L', 0, bottom]];
};
const GLYPHS = {
  A: [['M', 0, -0.08], ['L', 0.5, 1.02], ['L', 1, -0.08], ['M', 0.2, 0.28], ['L', 0.8, 0.28]],
  C: [['M', 1, 0.77], ['C', 0.9, 0.93, 0.74, 1, 0.54, 1], ['C', 0.2, 1, 0, 0.8, 0, 0.5], ['C', 0, 0.2, 0.2, 0, 0.54, 0], ['C', 0.74, 0, 0.9, 0.07, 1, 0.23]],
  D: [['M', 0, 0], ['L', 0, 1], ['L', 0.45, 1], ['C', 0.8, 1, 1, 0.8, 1, 0.5], ['C', 1, 0.2, 0.8, 0, 0.45, 0], ['L', 0, 0]],
  E: [['M', 1, 1], ['L', 0, 1], ['L', 0, 0], ['L', 1, 0], ['M', 0, 0.52], ['L', 0.9, 0.52]],
  F: [['M', 1, 1], ['L', 0, 1], ['L', 0, -0.05], ['M', 0, 0.52], ['L', 0.9, 0.52]],
  H: [['M', 0, -0.05], ['L', 0, 1.05], ['M', 1, -0.05], ['L', 1, 1.05], ['M', 0, 0.52], ['L', 1, 0.52]],
  I: [['M', 0.5, -0.05], ['L', 0.5, 1.05]],
  L: [['M', 0, 1.05], ['L', 0, 0], ['L', 1, 0]],
  M: [['M', 0, -0.05], ['L', 0, 1], ['L', 0.5, 0.2], ['L', 1, 1], ['L', 1, -0.05]],
  N: [['M', 0, -0.05], ['L', 0, 1], ['L', 1, 0], ['L', 1, 1.05]],
  O: oval,
  P: [['M', 0, -0.05], ['L', 0, 1], ...bowl(0.44)],
  R: [['M', 0, -0.05], ['L', 0, 1], ...bowl(0.47), ['M', 0.55, 0.47], ['L', 1, -0.05]],
  S: [['M', 0.95, 0.8], ['C', 0.88, 0.94, 0.72, 1, 0.5, 1], ['C', 0.22, 1, 0.05, 0.89, 0.05, 0.74], ['C', 0.05, 0.58, 0.25, 0.54, 0.52, 0.5],
    ['C', 0.83, 0.45, 1, 0.39, 1, 0.24], ['C', 1, 0.09, 0.8, 0, 0.51, 0], ['C', 0.27, 0, 0.09, 0.07, 0, 0.22]],
  T: [['M', 0, 1], ['L', 1, 1], ['M', 0.5, 1], ['L', 0.5, -0.05]],
  U: [['M', 0, 1.05], ['L', 0, 0.36], ['C', 0, 0.12, 0.2, 0, 0.5, 0], ['C', 0.8, 0, 1, 0.12, 1, 0.36], ['L', 1, 1.05]],
  V: [['M', 0, 1.08], ['L', 0.5, 0], ['L', 1, 1.08]],
  W: [['M', 0, 1.08], ['L', 0.26, 0], ['L', 0.5, 0.9], ['L', 0.74, 0], ['L', 1, 1.08]],
  Y: [['M', 0, 1.06], ['L', 0.5, 0.48], ['L', 1, 1.06], ['M', 0.5, 0.48], ['L', 0.5, -0.05]],
};

/** One capital filling the box x0..x0+w, y0..y0+h (mm), with a stroke s thick. */
function capital(x, ch, x0, y0, w, h, s) {
  const thin = ch === 'I';
  const u = (v) => (thin ? x0 + w / 2 : x0 + s / 2 + v * (w - s));
  const v = (t) => y0 + s / 2 + t * (h - s);
  x.save();
  x.beginPath(); x.rect(x0 - s, y0, w + 2 * s, h); x.clip();
  x.beginPath();
  for (const [op, ...a] of GLYPHS[ch]) {
    if (op === 'M') x.moveTo(u(a[0]), v(a[1]));
    else if (op === 'L') x.lineTo(u(a[0]), v(a[1]));
    else if (op === 'C') x.bezierCurveTo(u(a[0]), v(a[1]), u(a[2]), v(a[3]), u(a[4]), v(a[5]));
    else x.closePath();
  }
  x.lineWidth = s; x.lineCap = 'square'; x.lineJoin = 'miter'; x.miterLimit = 2.2;
  x.stroke();
  x.restore();
}

// Each line: its text, the picture rows of its cap top and foot, and each letter's left and right columns.
const LINES = [
  {
    text: 'OYSTERPERPETUAL', top: 401.2, foot: 416.3, stroke: 0.126,
    at: [423, 437, 437, 451.2, 454, 467, 469, 482, 484.3, 496, 500.3, 513, 523.3, 537, 538.3, 550, 553.3, 567, 569.3, 583, 585.3, 597, 599, 611, 614, 627, 629, 645, 647.3, 658],
  },
  {
    text: 'SUPERLATIVECHRONOMETER', top: 674.1, foot: 687.9, stroke: 0.104,
    at: [431, 439.3, 440.3, 449, 451.2, 459, 461.2, 469, 471.2, 480, 481.2, 488, 490, 499.2, 500, 507.2, 508.8, 511.2, 513, 522.2, 524.2, 531,
      538, 547, 549.2, 557, 560.2, 568, 569, 578, 580, 589, 591, 599, 602, 612, 614.2, 621, 623.2, 631, 633.2, 640, 643.2, 651],
  },
  {
    text: 'OFFICIALLYCERTIFIED', top: 691.1, foot: 704.9, stroke: 0.104,
    at: [456, 464.2, 466.2, 473.8, 476.2, 483.8, 486, 488.4, 490, 498.2, 501, 503.4, 505, 514.2, 516.2, 523, 525.2, 532, 533, 542.2,
      548, 556.2, 558.2, 566, 568.2, 577, 578, 586.2, 588, 590.4, 592.2, 599, 602, 604.4, 607.2, 614, 617.2, 626],
  },
];

// ROLEX: the maker's serif, in a box of cap height 1. Each letter is closed polygons and curves.
const poly = (x, list) => {
  const area = list.reduce((s, [a, b], i) => { const [c, d] = list[(i + 1) % list.length]; return s + a * d - c * b; }, 0);
  const pts = area > 0 ? [...list].reverse() : list;   // clockwise, like the bowl of the R
  x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]); x.closePath(); };
const serif = (x, a, b, y0, y1) => {   // a slab with softly rounded ends
  const r = 0.028;
  x.moveTo(a + r, y0); x.quadraticCurveTo(a, y0, a, y0 + r); x.lineTo(a, y1 - r); x.quadraticCurveTo(a, y1, a + r, y1);
  x.lineTo(b - r, y1); x.quadraticCurveTo(b, y1, b, y1 - r); x.lineTo(b, y0 + r); x.quadraticCurveTo(b, y0, b - r, y0);
  x.closePath();
};
const ROLEX = {
  R: (x) => {
    serif(x, 0, 0.46, 0, 0.125); serif(x, 0, 0.3, 0.87, 1);
    poly(x, [[0.09, 0.08], [0.37, 0.08], [0.37, 0.92], [0.09, 0.92]]);
    // the bowl, its counter wound the other way
    x.moveTo(0.3, 1); x.lineTo(0.68, 1); x.bezierCurveTo(0.92, 1, 1.06, 0.88, 1.06, 0.73);
    x.bezierCurveTo(1.06, 0.55, 0.9, 0.44, 0.66, 0.44); x.lineTo(0.3, 0.44); x.lineTo(0.3, 0.555); x.lineTo(0.62, 0.555);
    x.bezierCurveTo(0.73, 0.555, 0.76, 0.62, 0.76, 0.715); x.bezierCurveTo(0.76, 0.81, 0.72, 0.87, 0.6, 0.87);
    x.lineTo(0.3, 0.87); x.closePath();
    poly(x, [[0.52, 0.5], [0.84, 0.5], [1.09, 0.08], [0.79, 0.08]]);
    serif(x, 0.72, 1.17, 0, 0.125);
  },
  O: (x) => {
    x.moveTo(0.555, 1.02);
    x.bezierCurveTo(0.22, 1.02, 0, 0.8, 0, 0.5); x.bezierCurveTo(0, 0.2, 0.22, -0.02, 0.555, -0.02);
    x.bezierCurveTo(0.89, -0.02, 1.11, 0.2, 1.11, 0.5); x.bezierCurveTo(1.11, 0.8, 0.89, 1.02, 0.555, 1.02); x.closePath();
    x.moveTo(0.555, 0.885);
    x.bezierCurveTo(0.72, 0.885, 0.805, 0.73, 0.805, 0.5); x.bezierCurveTo(0.805, 0.27, 0.72, 0.115, 0.555, 0.115);
    x.bezierCurveTo(0.39, 0.115, 0.305, 0.27, 0.305, 0.5); x.bezierCurveTo(0.305, 0.73, 0.39, 0.885, 0.555, 0.885); x.closePath();
  },
  L: (x) => {
    serif(x, 0, 0.47, 0.875, 1);
    poly(x, [[0.09, 0.08], [0.37, 0.08], [0.37, 0.92], [0.09, 0.92]]);
    serif(x, 0, 0.8, 0, 0.135);
    poly(x, [[0.66, 0.06], [0.76, 0.14], [0.83, 0.345], [0.965, 0.345], [0.95, 0.02], [0.93, 0], [0.7, 0]]);
  },
  E: (x) => {
    serif(x, 0, 0.88, 0.87, 1); serif(x, 0, 0.88, 0, 0.135);
    poly(x, [[0.09, 0.08], [0.37, 0.08], [0.37, 0.92], [0.09, 0.92]]);
    poly(x, [[0.76, 1], [1.03, 1], [1.06, 0.98], [1.07, 0.66], [0.94, 0.66], [0.87, 0.83], [0.74, 0.875]]);
    poly(x, [[0.74, 0.13], [0.9, 0.17], [0.97, 0.34], [1.1, 0.34], [1.08, 0.02], [1.06, 0], [0.76, 0]]);
    poly(x, [[0.3, 0.445], [0.66, 0.445], [0.66, 0.565], [0.3, 0.565]]);
    serif(x, 0.63, 0.77, 0.32, 0.69);
  },
  X: (x) => {
    poly(x, [[0.08, 0.93], [0.43, 0.93], [1.13, 0.07], [0.78, 0.07]]);
    poly(x, [[0.89, 0.93], [1.07, 0.93], [0.31, 0.07], [0.13, 0.07]]);
    serif(x, 0.02, 0.5, 0.875, 1); serif(x, 0.75, 1.17, 0.875, 1);
    serif(x, 0.03, 0.43, 0, 0.125); serif(x, 0.71, 1.2, 0, 0.125);
  },
};
// NOT IN DIMS: rows 376 to 396, letters' left and right columns.
const ROLEX_AT = { top: 376.1, foot: 395.9, at: { R: [477, 500.2], O: [505, 527.2], L: [533, 552.2], E: [556, 578.2], X: [581, 605] } };
const ROLEX_WIDE = { R: 1.17, O: 1.11, L: 0.965, E: 1.1, X: 1.2 };

// SWISS, coronet, MADE along the foot: each letter's left and right column, on a circle of NOT IN DIMS radius 15.03.
const FOOT = {
  r: 15.03, cap: 0.32, stroke: 0.078,
  letters: [['S', 479, 488], ['W', 489, 501], ['I', 502, 504], ['S', 505, 514], ['S', 515, 524], ['M', 557, 568], ['A', 570, 580], ['D', 581, 591], ['E', 592.4, 601]],
  coronet: 0.72,
};

function paintPrint(x) {
  // minute track: the three places at 6 give way to the coronet, SWISS and MADE
  let marks = 0;
  for (let i = 0; i < 60; i++) {
    if (i >= 29 && i <= 31) continue;
    const m = i % 5 === 0 ? SQUARE : TICK;
    x.save(); x.rotate(-i * 6 * DEG);
    x.fillRect(-m.w / 2, m.r0, m.w, m.r1 - m.r0);
    x.restore(); marks++;
  }

  for (const [ch, fill] of Object.entries(ROLEX)) {
    const [a, b] = ROLEX_AT.at[ch];
    const cap = my(ROLEX_AT.top) - my(ROLEX_AT.foot);
    x.save();
    x.translate(mx(a), my(ROLEX_AT.foot));
    x.scale((b - a) / PX / ROLEX_WIDE[ch], cap);
    x.beginPath(); fill(x); x.fill('nonzero');
    x.restore();
  }

  for (const L of LINES) {
    [...L.text].forEach((ch, i) => {
      const a = L.at[2 * i], b = L.at[2 * i + 1];
      capital(x, ch, mx(a), my(L.foot), (b - a) / PX, (L.foot - L.top) / PX, L.stroke);
    });
  }

  for (const [ch, a, b] of FOOT.letters) {
    const phi = Math.asin(mx((a + b) / 2) / FOOT.r);
    const w = (b - a) / PX - FOOT.cap * Math.abs(Math.sin(phi));   // the column box of a turned letter is wider than the letter
    x.save();
    x.rotate(phi);
    capital(x, ch, -w / 2, -FOOT.r - FOOT.cap / 2, w, FOOT.cap, FOOT.stroke);
    x.restore();
  }
  // drawCoronet expects canvas y down, so turn the sheet over for it
  x.save(); x.scale(1, -1); drawCoronet(x, 0, FOOT.r, FOOT.coronet); x.restore();
  return marks;
}

/** A canvas in millimetres from its centre, +Y up; kept in main memory so a big fill cannot come back blank. */
function paint(size, bg, ink) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d', { willReadFrequently: true });
  const k = size / (2 * HALF);
  x.fillStyle = bg; x.fillRect(0, 0, size, size);
  x.setTransform(k, 0, 0, -k, size / 2, size / 2);
  x.fillStyle = ink; x.strokeStyle = ink;
  const marks = paintPrint(x);
  return { c, x, k, marks };
}

// ---------------------------------------------------------------------------------------------------------------
// Applied markers
// ---------------------------------------------------------------------------------------------------------------

function mesher() {
  const P = [], N = [];
  const vert = (p, z, n) => { P.push(p[0], p[1], z); N.push(n[0], n[1], n[2]); };
  return {
    P, N,
    /**
     * Sweep a profile [[inset, z, smooth?], ...] (from the outside in) round a closed anticlockwise outline.
     * `ring(d)` gives { p, n }: points and their outward normals, the same count at every inset.
     */
    sweep(ring, profile) {
      const rings = profile.map(([d]) => ring(d));
      const seg = [];   // [radial, up] normal of each profile step
      for (let j = 0; j + 1 < profile.length; j++) {
        const dd = profile[j + 1][0] - profile[j][0], dz = profile[j + 1][1] - profile[j][1], l = Math.hypot(dd, dz);
        seg.push([dz / l, dd / l]);
      }
      const at = (j, k) => {   // normal at the end k (0 or 1) of step j
        const v = j + k, o = k ? j + 1 : j - 1;
        if (!profile[v][2] || o < 0 || o >= seg.length) return seg[j];
        const a = seg[j][0] + seg[o][0], b = seg[j][1] + seg[o][1], l = Math.hypot(a, b);
        return [a / l, b / l];
      };
      const n = rings[0].p.length;
      for (let j = 0; j < seg.length; j++) {
        const lo = at(j, 0), hi = at(j, 1);
        for (let i = 0; i < n; i++) {
          const q = (i + 1) % n;
          const corner = (ri, idx, z, pn) => { const o = rings[ri].n[idx]; vert(rings[ri].p[idx], z, [o[0] * pn[0], o[1] * pn[0], pn[1]]); };
          const z0 = profile[j][1], z1 = profile[j + 1][1];
          corner(j, i, z0, lo); corner(j, q, z0, lo); corner(j + 1, q, z1, hi);
          corner(j, i, z0, lo); corner(j + 1, q, z1, hi); corner(j + 1, i, z1, hi);
        }
      }
    },
    cap(contour, holes, z) {
      const v2 = (a) => a.map(p => new THREE.Vector2(p[0], p[1]));
      const c = v2(contour), h = holes.map(v2);
      const all = [...c, ...h.flat()];
      for (const f of THREE.ShapeUtils.triangulateShape(c, h)) {
        const [a, b, d] = f.map(i => all[i]);
        const ccw = (b.x - a.x) * (d.y - a.y) - (d.x - a.x) * (b.y - a.y) > 0;
        for (const p of ccw ? [a, b, d] : [a, d, b]) vert([p.x, p.y], z, [0, 0, 1]);
      }
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2));
      return g;
    },
  };
}

/** A rounded rectangle along +Y from radius r0 to r1, `w` wide, offset sideways by `off`, turned clockwise by deg. */
function bar(r0, r1, w, off, deg, corner = 0.13) {
  const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG);
  const turn = (x, y) => [x * c + y * s, y * c - x * s];
  return (d) => {
    const hw = w / 2 - d, y0 = r0 + d, y1 = r1 - d, cr = Math.max(0.035, corner - d * 0.4), seg = 5;
    const p = [], n = [];
    [[off + hw - cr, y1 - cr, 0], [off - hw + cr, y1 - cr, 90], [off - hw + cr, y0 + cr, 180], [off + hw - cr, y0 + cr, 270]].forEach(([cx, cy, a0]) => {
      for (let i = 0; i <= seg; i++) {
        const a = (a0 + 90 * i / seg) * DEG, ca = Math.cos(a), sa = Math.sin(a);
        p.push(turn(cx + cr * ca, cy + cr * sa));
        n.push(turn(ca, sa));
      }
    });
    return { p, n };
  };
}

/** A polygon inset by d, with a normal per point: smooth round the balls, split at the sharp corners. */
function shape(pts) {
  const count = pts.length;
  const edge = pts.map((a, i) => { const b = pts[(i + 1) % count]; const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; });
  return (d) => {
    const q = d > 0 ? insetPoly(pts, d) : pts;
    const p = [], n = [];
    for (let i = 0; i < count; i++) {
      const a = edge[(i + count - 1) % count], b = edge[i];
      if (a[0] * b[0] + a[1] * b[1] > 0.82) {
        const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y);
        p.push(q[i]); n.push([x / l, y / l]);
      } else { p.push(q[i], q[i]); n.push(a, b); }
    }
    return { p, n };
  };
}

function markers() {
  const metal = mesher(), lume = mesher(), face = mesher();
  // white-gold surround: wall, diamond-cut bevel, narrow flat rim, then down to the lume
  const surround = [[0, -0.02], [0, HIGH - 0.2], [0.11, HIGH - 0.025, true], [0.135, HIGH, true], [0.17, HIGH, true], [0.2, HIGH - 0.02], [0.21, HIGH - 0.13]];
  const fill = [[0.185, HIGH - 0.11], [0.205, HIGH - 0.035, true], [0.26, HIGH - 0.015, true], [0.34, HIGH - 0.008]];
  const add = (ring) => {
    metal.sweep(ring, surround);
    lume.sweep(ring, fill);
    lume.cap(ring(0.34).p, [], HIGH - 0.008);
  };
  for (let h = 1; h < 12; h++) {
    if (h % 3 === 0) for (const side of [-1, 1]) add(bar(TWIN.r0, TWIN.r1, TWIN.w, side * TWIN.off, h * 30));
    else add(bar(BATON.r0, BATON.r1, BATON.w, 0, h * 30));
  }

  // The coronet at 12: polished, bevelled round its whole outline, with a low dome on each ball.
  const em = coronet(CROWN.width);
  const lift = (p) => [p[0], p[1] + CROWN.y];
  const thin = (poly) => poly.filter((p, i) => { const q = poly[(i + poly.length - 1) % poly.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.045; });
  const outline = thin(em.outline).map(lift), hole = thin(em.hole).map(lift);
  const outer = shape(outline), inner = shape([...hole].reverse());   // the hole clockwise, so its inset goes into the metal
  const top = HIGH - 0.06, bevel = 0.07;
  const profile = [[0, -0.02], [0, top - 0.13], [bevel * 0.75, top - 0.025, true], [bevel, top]];
  metal.sweep(outer, profile);
  metal.sweep(inner, profile);
  face.cap(insetPoly(outline, bevel), [insetPoly([...hole].reverse(), bevel)], top);
  // NOT IN DIMS: the balls' centres and radius, in the trace's own proportions (790 px wide).
  const k = CROWN.width / 790;
  for (const [bx, by, br] of [[125, 300, 50], [280, 158, 48], [467, 100, 50], [655, 158, 50], [810, 305, 50]]) {
    const cx = (bx - 467) * k, cy = (482.5 - by) * k + CROWN.y, R = br * k - 0.012;
    const dome = (d) => {
      const p = [], n = [];
      for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; n.push([Math.cos(a), Math.sin(a)]); p.push([cx + (R - d) * Math.cos(a), cy + (R - d) * Math.sin(a)]); }
      return { p, n };
    };
    const z = (f) => top - 0.04 + 0.1 * Math.sqrt(1 - f * f);
    metal.sweep(dome, [1, 0.92, 0.75, 0.5, 0.25].map(f => [R * (1 - f), z(f), true]));
    metal.cap(dome(R * 0.75).p, [], z(0.25));
  }
  return { metal: metal.geometry(), lume: lume.geometry(), face: face.geometry() };
}

// ---------------------------------------------------------------------------------------------------------------

export async function buildDial({ M, renderer, report }) {
  const group = new THREE.Group();
  group.name = 'dial';
  const warn = (msg) => { if (report) report.warnings.push(`dial: ${msg}`); };

  const size = Math.min(4096, renderer.capabilities.maxTextureSize);
  const colour = paint(size, LACQUER, COLORS.print);
  // roughness in green: the lacquer is glossy, the print a little duller
  const surface = paint(Math.min(2048, size), 'rgb(0,22,0)', 'rgb(0,120,0)');
  if (colour.marks !== 57) warn(`the minute track has ${colour.marks} marks, not 57`);
  const probe = colour.x.getImageData(Math.round(size / 2 + (TICK.r0 + 0.4) * colour.k), size / 2, 1, 1).data;
  if (probe[0] < 160) warn('the print did not reach the canvas');

  const map = new THREE.CanvasTexture(colour.c);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = M.maxAniso;
  const rough = new THREE.CanvasTexture(surface.c);
  rough.anisotropy = M.maxAniso;
  // Gloss lacquer: a coloured ground under a clear, deliberately weak and soft reflection (by eye). The green must
  // stay deep from every heading of the slow turn: a sharp or strong reflection of the studio's softbox turned the
  // whole dial pale from the 6 o'clock side. envMapIntensity does nothing here, so specularIntensity carries it, and
  // the roughness is raised so that what is left is a broad sheen, not a mirrored lamp.
  const lacquer = new THREE.MeshPhysicalMaterial({
    name: 'dialLacquer', map, roughnessMap: rough, roughness: 2.5, metalness: 0, ior: 1.5,
    specularIntensity: 0.04,
  });

  // The plate: a short drum, so that its edge is closed under the rehaut.
  const plateGeo = new THREE.CircleGeometry(D.dialR + 0.02, 180);
  const uv = plateGeo.attributes.uv, pos = plateGeo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + pos.getX(i) / (2 * HALF), 0.5 + pos.getY(i) / (2 * HALF));
  const plate = new THREE.Mesh(plateGeo, lacquer);
  plate.position.z = D.dialZ; plate.receiveShadow = true; plate.name = 'dialPlate';
  group.add(plate);
  const edge = new THREE.Mesh(new THREE.CylinderGeometry(D.dialR + 0.02, D.dialR + 0.02, 0.3, 180, 1, true).rotateX(Math.PI / 2), M.gasket);
  edge.position.z = D.dialZ - 0.15;
  group.add(edge);

  const g = markers();
  const metal = new THREE.Mesh(g.metal, M.rhodium);
  metal.name = 'dialMarkers';
  // NOT IN DIMS: the lume reads neutral white in the dial picture, not the kit's cream; the lume tag is kept.
  const white = M.lume.clone();
  white.color.set(0xf2f5f3);
  const lume = new THREE.Mesh(g.lume, white);
  lume.name = 'dialLume';
  // The coronet's flat face reads white in the dial picture; a mirror there would only show the dim room, so it
  // is given a soft finish that gathers light from all round.
  const satin = M.rhodium.clone();
  satin.color.set(0xffffff);
  satin.roughness = 0.38;
  satin.envMapIntensity = 1.5;
  const face = new THREE.Mesh(g.face, satin);
  face.name = 'dialCoronetFace';
  for (const mesh of [metal, lume, face]) { mesh.position.z = D.dialZ; mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); }

  return {
    group,
    dispose() { map.dispose(); rough.dispose(); white.dispose(); satin.dispose(); },
  };
}
