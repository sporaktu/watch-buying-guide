// Rolex Oyster Perpetual 41 (ref. 124300-0005) dial:
// Glossy green lacquer plate (NOT sunray), white pad-printed lettering & minute track (46 radial ticks +
// 11 white square hour plots, no square at 6), applied 18k white-gold 5-point coronet at 12 (with hollow oval
// aperture showing green dial through), applied double batons at 3, 6 and 9 & single batons at 1, 2, 4, 5, 7,
// 8, 10, 11 (rhodium surrounds + recessed M.lume fills), and laser-engraved steel rehaut (blank at 6: no serial).
// Millimetres; dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X.
//
// Measurements taken directly on bucherer_124300_0005_dial.png (1080x1080, dead-flat, center (539.75, 540.95),
// R_px = 359.50 -> 23.27 px/mm at D.dialR = 15.45) and cross-checked on crop_pw_dial.png (silver 124300, no shadow)
// and mono_124300_stella_7.jpg (6 o'clock macro).

import * as THREE from '../../vendor/three.module.js';
import { TAU } from '../../kit/geo.js';
import { DEG, letters, arcLetters } from '../../kit/type.js';
import { D } from './dims.js';
import { OP_COLORS, OP_DIAL_SURFACE } from './finish.js';
import { coronetShapes, coronetAperture } from './coronet.js';

const HIGH = D.markerTop - D.dialZ;   // 0.42 mm: surrounds rise this far above dialZ
const HALF = D.dialR + 0.05;          // half width of the print canvas in mm

// NOT IN DIMS: measured on bucherer_124300_0005_dial.png (23.27 px/mm) and crop_pw_dial.png (23.22 px/mm)
const TRACK = {
  tickW: 0.17,         // NOT IN DIMS: radial minute tick width (0.168-0.172 mm measured)
  sqSize: 0.80,        // NOT IN DIMS: white printed square hour plot width & radial height (0.817 mm measured)
  sqR0: 14.18,         // NOT IN DIMS: inner radius of square hour plot (D.trackR0 = 14.21)
  sqR1: 14.98,         // NOT IN DIMS: outer radius of square hour plot (D.trackR1 = 14.97)
  frameExtraIn: 0.03,  // NOT IN DIMS: slight inward extension on ticks at 28m & 32m flanking MADE / SWISS
};

// NOT IN DIMS: serif ROLEX wordmark measured on bucherer_124300_0005_dial.png (y_mid +6.68, cap 0.86, width 5.50)
const ROLEX = {
  cap: 0.86,
  y: 6.68,
  width: 5.50,
  glyphs: [['R', 0], ['O', 1.48], ['L', 2.89], ['E', 4.14], ['X', 5.40]],
};

// Plain lines in Jost, fitted to measured widths from bucherer_124300_0005_dial.png
const LINES = [
  { text: 'OYSTER PERPETUAL', cap: 0.68, y: 5.69, width: 10.10, weight: 550, track: 0.09 },        // NOT IN DIMS
  { text: 'SUPERLATIVE CHRONOMETER', cap: 0.59, y: -6.00, width: 9.46, weight: 500, track: 0.05 }, // NOT IN DIMS
  { text: 'OFFICIALLY CERTIFIED', cap: 0.59, y: -6.73, width: 7.28, weight: 500, track: 0.05 },    // NOT IN DIMS
];

// Bottom edge at 6 o'clock: SWISS [coronet] MADE, tops inward toward dial center
const EDGE = {
  r: 14.56, cap: 0.31, weight: 650,   // NOT IN DIMS: tightened to match bucherer_124300_0005_dial.png (r ~14.56)
  // [text, clock angle deg clockwise from 12, arc length mm]
  words: [['SWISS', 186.39, 1.80], ['MADE', 173.56, 1.76]], // NOT IN DIMS: bucherer scan 170.00-177.12 (1.80 mm) & 182.78-190.00 (1.82 mm)
  coronet: { r: 14.55, h: 0.66, w: 0.64 },                  // NOT IN DIMS: bucherer scan 178.71-181.39 (0.68 mm)
};

// Applied furniture dimensions (NOT IN DIMS: measured on bucherer_124300_0005_dial.png & crop_pw_dial.png)
const SINGLE_BATON = { r0: 9.65, half: 0.57, corner: 0.07, rim: 0.18 }; // width 1.14, len 3.88
const DOUBLE_BATON = { r0: 9.27, half: 0.56, corner: 0.07, rim: 0.18, gap: 0.18 }; // each bar 1.12, gap 0.18, total 2.42, len 4.26
const CORONET = { h: 3.55, w: 3.34, y: 11.75 }; // NOT IN DIMS: applied 5-point coronet at 12 (bucherer: 3.69x3.34 w/ soft shadow)

const LUME_DOWN = 0.06, LUME_IN = 0.015; // lume recessed inside white-gold bevel rim

// ---------------------------------------------------------------------------------------------------------------
// Helpers: canvas, polygons, serif ROLEX wordmark, coronet
// ---------------------------------------------------------------------------------------------------------------

const fillPoly = (x, pts) => {
  x.beginPath();
  pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
  x.closePath();
  x.fill();
};

// Serif capital outlines of ROLEX (1 unit tall, left edge & baseline at origin, +Y up).
// Built from scratch with faithful proportions: thick stems ~0.22, slab serifs ~0.105, oval O, upturned L,
// middle serif on E, heavy/light diagonals on X.
const T = 0.105;
function rolexGlyph(x, ch) {
  const box = (x0, y0, x1, y1) => x.fillRect(x0, y0, x1 - x0, y1 - y0);
  if (ch === 'R') {
    box(0.118, 0, 0.338, 1);
    box(0, 0, 0.46, T); box(0, 1 - T, 0.34, 1);
    x.beginPath();
    x.moveTo(0.3, 1); x.lineTo(0.72, 1);
    x.bezierCurveTo(0.95, 1, 1.1, 0.9, 1.1, 0.725);
    x.bezierCurveTo(1.1, 0.55, 0.95, 0.44, 0.72, 0.44);
    x.lineTo(0.3, 0.44); x.closePath();
    x.moveTo(0.338, 1 - T); x.lineTo(0.66, 1 - T);
    x.bezierCurveTo(0.8, 1 - T, 0.875, 0.85, 0.875, 0.725);
    x.bezierCurveTo(0.875, 0.6, 0.8, 0.44 + T, 0.66, 0.44 + T);
    x.lineTo(0.338, 0.44 + T); x.closePath();
    x.fill('evenodd');
    fillPoly(x, [[0.6, 0.47], [0.815, 0.47], [1.07, T * 0.5], [0.86, T * 0.5]]);
    box(0.8, 0, 1.21, T);
  } else if (ch === 'O') {
    x.beginPath();
    x.ellipse(0.56, 0.5, 0.56, 0.515, 0, 0, TAU);
    x.ellipse(0.56, 0.5, 0.345, 0.43, 0, 0, TAU);
    x.fill('evenodd');
  } else if (ch === 'L') {
    box(0.12, 0, 0.34, 1);
    box(0, 1 - T, 0.46, 1);
    box(0, 0, 1.06, T);
    fillPoly(x, [[0.9, 0], [0.985, 0.36], [1.06, 0.36], [1.06, 0]]);
  } else if (ch === 'E') {
    box(0.074, 0, 0.3, 1);
    box(0, 1 - T, 1.0, 1); box(0, 0, 1.09, T);
    fillPoly(x, [[0.86, 1], [0.935, 0.66], [1.0, 0.66], [1.0, 1]]);
    fillPoly(x, [[0.93, 0], [1.015, 0.36], [1.09, 0.36], [1.09, 0]]);
    box(0.25, 0.5 - T / 2, 0.77, 0.5 + T / 2);
    box(0.705, 0.37, 0.77, 0.63);
  } else if (ch === 'X') {
    fillPoly(x, [[0.07, 1], [0.33, 1], [1.13, 0], [0.87, 0]]);
    fillPoly(x, [[0.115, 0], [0.305, 0], [1.085, 1], [0.895, 1]]);
    box(0, 1 - T, 0.42, 1); box(0.78, 1 - T, 1.21, 1);
    box(0, 0, 0.42, T); box(0.78, 0, 1.21, T);
  }
}

// Coronet scaled to (h, w) with balls kept circular after horizontal squeeze.
function coronet(h, w) {
  const s = coronetShapes(h, 0, 0, 24);
  let x0 = Infinity, x1 = -Infinity;
  for (const poly of s) for (const p of poly) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); }
  const k = w / (x1 - x0);
  const sq = (poly) => poly.map(([px, py]) => [px * k, py]);
  const out = { prongs: [], balls: [], band: sq(s[10]), jewel: sq(s[11]), aperture: sq(coronetAperture(h, 0, 0, 24)) };
  for (let i = 0; i < 5; i++) {
    out.prongs.push(sq(s[2 * i]));
    const ball = s[2 * i + 1];
    let cx = 0, cy = 0;
    for (const p of ball) { cx += p[0]; cy += p[1]; }
    cx /= ball.length; cy /= ball.length;
    const r = Math.hypot(ball[0][0] - cx, ball[0][1] - cy);
    out.balls.push([cx * k, cy, r * Math.sqrt(k)]);
  }
  return out;
}

function fillCoronet(x, h, w) {
  const c = coronet(h, w);
  for (const p of [...c.prongs, c.band, c.jewel]) fillPoly(x, p);
  for (const [cx, cy, r] of c.balls) { x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); }
}

function setLine(x, L) {
  x.font = `${L.weight} ${(L.cap / 0.7) * 100}px Jost`;
  const chars = [...L.text];
  const sum = chars.reduce((s, ch) => s + x.measureText(ch).width / 100, 0);
  const sx = (L.width - (chars.length - 1) * L.track * L.cap) / sum;
  x.save();
  x.translate(0, L.y);
  x.scale(sx, 1);
  letters(x, L.text, L.cap, { weight: L.weight, fit: L.width / sx });
  x.restore();
  return sx;
}

/** Paint the green lacquer dial (colour pass) or roughness map (surface pass). Units mm, +Y up. */
function paintDial(x, bg, ink) {
  x.fillStyle = bg;
  x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  x.fillStyle = ink;

  let ticks = 0, squares = 0;
  for (let i = 0; i < 60; i++) {
    // 29m, 30m, 31m hold MADE [coronet] SWISS at bottom edge
    if (i === 29 || i === 30 || i === 31) continue;
    x.save();
    x.rotate(-i * 6 * DEG);
    if (i % 5 === 0) {
      // 11 white printed square hour plots (12,1,2,3,4,5,7,8,9,10,11; NO square at 6)
      x.fillRect(-TRACK.sqSize / 2, TRACK.sqR0, TRACK.sqSize, TRACK.sqR1 - TRACK.sqR0);
      squares++;
    } else {
      // 46 crisp radial minute ticks; 28m and 32m frame MADE / SWISS
      const isFrame = i === 28 || i === 32;
      const r0 = D.trackR0 - (isFrame ? TRACK.frameExtraIn : 0);
      x.fillRect(-TRACK.tickW / 2, r0, TRACK.tickW, D.trackR1 - r0);
      ticks++;
    }
    x.restore();
  }

  // Printed white 5-point coronet + SWISS / MADE (tops inward toward center)
  x.save();
  x.translate(0, -EDGE.coronet.r);
  fillCoronet(x, EDGE.coronet.h, EDGE.coronet.w);
  x.restore();
  for (const [text, deg, len] of EDGE.words) {
    arcLetters(x, text, EDGE.r, deg, EDGE.cap, { weight: EDGE.weight, fit: len, inward: true });
  }

  // Serif ROLEX wordmark scaled horizontally to exact measured width
  const rolexRawW = 5.40 + 1.21; // last glyph X left edge + X glyph width
  const rx = ROLEX.width / (rolexRawW * ROLEX.cap);
  x.save();
  x.translate(0, ROLEX.y - ROLEX.cap / 2);
  x.scale(rx, 1);
  for (const [ch, gx] of ROLEX.glyphs) {
    x.save();
    x.translate((-rolexRawW / 2 + gx) * ROLEX.cap, 0);
    x.scale(ROLEX.cap, ROLEX.cap);
    rolexGlyph(x, ch);
    x.restore();
  }
  x.restore();

  const squeeze = LINES.map(L => setLine(x, L));
  return { ticks, squares, squeeze, rolexSx: rx };
}

function softCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return { c, x: c.getContext('2d', { willReadFrequently: true }) };
}

function dialCanvas(size, bg, ink) {
  const { c, x } = softCanvas(size, size);
  const k = size / (2 * HALF);
  x.setTransform(k, 0, 0, -k, size / 2, size / 2);
  const info = paintDial(x, bg, ink);
  return { c, x, k, info };
}

// ---------------------------------------------------------------------------------------------------------------
// Applied furniture: bevelled white-gold baton surrounds + recessed Chromalight lume + hollow-aperture coronet
// ---------------------------------------------------------------------------------------------------------------

function outline(corners, tol = 0.0012) {
  const n = corners.length, parts = [];
  for (let i = 0; i < n; i++) {
    const a = corners[(i + n - 1) % n], p = corners[i], b = corners[(i + 1) % n];
    let ux = p[0] - a[0], uy = p[1] - a[1], vx = b[0] - p[0], vy = b[1] - p[1];
    const lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy);
    ux /= lu; uy /= lu; vx /= lv; vy /= lv;
    const phi = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
    const half = Math.tan(Math.abs(phi) / 2);
    let r = p[2] || 0, t = r * half;
    const tmax = Math.min(lu, lv) * 0.5;
    if (t > tmax) { t = tmax; r = t / half; }
    const s = phi < 0 ? -1 : 1;
    const steps = r > 1e-6 ? Math.max(3, Math.ceil(Math.abs(phi) / (2 * Math.acos(1 - Math.min(0.5, tol / r))))) : 1;
    parts.push({ p, ux, uy, vx, vy, phi, r, s, steps, cx: p[0] - ux * t - s * uy * r, cy: p[1] - uy * t + s * ux * r });
  }
  return {
    at(d) {
      const P = [], N = [];
      for (const c of parts) {
        const m = 1 + (c.ux * c.vx + c.uy * c.vy);
        const mx = c.p[0] - d * (c.uy + c.vy) / m, my = c.p[1] + d * (c.ux + c.vx) / m;
        for (let k = 0; k <= c.steps; k++) {
          const th = c.phi * k / c.steps, co = Math.cos(th), si = Math.sin(th);
          const tx = c.ux * co - c.uy * si, ty = c.ux * si + c.uy * co;
          const nx = ty, ny = -tx;
          if (c.s > 0) {
            const rr = c.r - d;
            P.push(rr > 0 ? [c.cx + nx * rr, c.cy + ny * rr] : [mx, my]);
          } else {
            P.push([c.cx - nx * (c.r + d), c.cy - ny * (c.r + d)]);
          }
          N.push([nx, ny]);
        }
      }
      return { P, N };
    },
  };
}

function mesher() {
  const pos = [], nor = [], idx = [];
  let top = -Infinity;
  return {
    sweep(o, profile) {
      const rings = profile.map(([d]) => o.at(d));
      const segN = [];
      for (let s = 0; s < profile.length - 1; s++) {
        const dd = profile[s + 1][0] - profile[s][0], dz = profile[s + 1][1] - profile[s][1], l = Math.hypot(dd, dz);
        segN.push([dz / l, dd / l]);
      }
      for (let s = 0; s < profile.length - 1; s++) {
        const base = pos.length / 3, cnt = rings[s].P.length;
        for (const e of [s, s + 1]) {
          let [a, b] = segN[s];
          const other = profile[e][2] ? segN[e === s ? s - 1 : s + 1] : null;
          if (other) { a += other[0]; b += other[1]; const l = Math.hypot(a, b); a /= l; b /= l; }
          const { P, N } = rings[e], z = profile[e][1];
          top = Math.max(top, z);
          for (let i = 0; i < cnt; i++) { pos.push(P[i][0], P[i][1], z); nor.push(N[i][0] * a, N[i][1] * a, b); }
        }
        for (let i = 0; i < cnt; i++) {
          const j = (i + 1) % cnt;
          idx.push(base + i, base + j, base + cnt + j, base + i, base + cnt + j, base + cnt + i);
        }
      }
    },
    cap(outlines, d, z) {
      const clean = (o) => {
        const pts = [];
        for (const p of o.at(d).P) {
          const q = pts[pts.length - 1];
          if (!q || Math.hypot(p[0] - q.x, p[1] - q.y) > 1e-5) pts.push(new THREE.Vector2(p[0], p[1]));
        }
        if (pts.length > 1 && pts[0].distanceTo(pts[pts.length - 1]) < 1e-5) pts.pop();
        return pts;
      };
      const contour = clean(outlines[0]), holes = outlines.slice(1).map(clean);
      const all = contour.concat(...holes), base = pos.length / 3;
      for (const p of all) { pos.push(p.x, p.y, z); nor.push(0, 0, 1); }
      top = Math.max(top, z);
      for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(contour, holes)) {
        const A = all[a], B = all[b], C = all[c];
        const up = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x) > 0;
        idx.push(base + a, base + (up ? b : c), base + (up ? c : b));
      }
    },
    get top() { return top; },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setIndex(idx);
      return g;
    },
  };
}

const place = (corners, cx, cy, turn = 0) => {
  const c = Math.cos(turn), s = Math.sin(turn);
  return corners.map(([x, y, r]) => [cx + x * c - y * s, cy + x * s + y * c, r]);
};

const surround = (rim) => [
  [0, -0.02], [0, HIGH - 0.08], [0.02, HIGH - 0.025, true], [0.06, HIGH, true],
  [rim - 0.07, HIGH, true], [rim - 0.045, HIGH - 0.015, true], [rim, HIGH - 0.075],
];

// Signed area test so outside rings are CCW and hole rings are CW.
function signedArea(poly) {
  let s = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    s += a[0] * b[1] - b[0] * a[1];
  }
  return s / 2;
}
const ensureCCW = (poly) => (signedArea(poly) >= 0 ? poly : [...poly].reverse());
const ensureCW = (poly) => (signedArea(poly) <= 0 ? poly : [...poly].reverse());

function buildFurniture() {
  const metal = mesher(), lume = mesher();

  // Single batons at 1, 2, 4, 5, 7, 8, 10, 11
  const sBar = [
    [-SINGLE_BATON.half, SINGLE_BATON.r0, SINGLE_BATON.corner],
    [SINGLE_BATON.half, SINGLE_BATON.r0, SINGLE_BATON.corner],
    [SINGLE_BATON.half, D.markerR1, SINGLE_BATON.corner],
    [-SINGLE_BATON.half, D.markerR1, SINGLE_BATON.corner],
  ];
  for (const h of [1, 2, 4, 5, 7, 8, 10, 11]) {
    const o = outline(place(sBar, 0, 0, -h * 30 * DEG));
    metal.sweep(o, surround(SINGLE_BATON.rim));
    lume.cap([o], SINGLE_BATON.rim - LUME_IN, HIGH - LUME_DOWN);
  }

  // Double batons at 3, 6, 9: TWO separate bevelled white-gold baton surrounds with crisp green channel between
  const offset = DOUBLE_BATON.half + DOUBLE_BATON.gap / 2;
  for (const h of [3, 6, 9]) {
    const turn = -h * 30 * DEG;
    for (const side of [-1, 1]) {
      const cx = side * offset;
      const dBar = [
        [cx - DOUBLE_BATON.half, DOUBLE_BATON.r0, DOUBLE_BATON.corner],
        [cx + DOUBLE_BATON.half, DOUBLE_BATON.r0, DOUBLE_BATON.corner],
        [cx + DOUBLE_BATON.half, D.markerR1, DOUBLE_BATON.corner],
        [cx - DOUBLE_BATON.half, D.markerR1, DOUBLE_BATON.corner],
      ];
      const o = outline(place(dBar, 0, 0, turn));
      metal.sweep(o, surround(DOUBLE_BATON.rim));
      lume.cap([o], DOUBLE_BATON.rim - LUME_IN, HIGH - LUME_DOWN);
    }
  }

  // Applied 5-point Rolex coronet at 12 (polished rhodium, faceted/bevelled prongs, ball tips, hollow oval aperture)
  const c = coronet(CORONET.h, CORONET.w);
  const up = (poly, r = 0) => poly.map(([x, y]) => [x, y + CORONET.y, r]);
  const solid = (corners, h, bevel) => {
    const o = outline(ensureCCW(corners));
    metal.sweep(o, [[0, -0.02], [0, h - bevel * 1.15], [bevel * 0.35, h - bevel * 0.25, true], [bevel, h, true]]);
    metal.cap([o], bevel, h);
  };

  for (const p of c.prongs) solid(up(p), 0.27, 0.04);
  for (const [bx, by, r] of c.balls) {
    solid(place([[-r, -r, r], [r, -r, r], [r, r, r], [-r, r, r]], bx, by + CORONET.y), 0.32, 0.06);
  }
  solid(up(c.jewel), 0.24, 0.03);

  // Curved band with hollow oval aperture so green lacquer dial shows inside the base
  const bandOuter = outline(ensureCCW(up(c.band)));
  const bandHole = outline(ensureCW(up(c.aperture)));
  const bandH = 0.28, bandB = 0.035;
  const bandProf = [[0, -0.02], [0, bandH - bandB * 1.15], [bandB * 0.35, bandH - bandB * 0.25, true], [bandB, bandH, true]];
  metal.sweep(bandOuter, bandProf);
  metal.sweep(bandHole, bandProf);
  metal.cap([bandOuter, bandHole], bandB, bandH);

  return {
    metal,
    lume,
    sizes: {
      singleBatons: {
        count: 8, width: 2 * SINGLE_BATON.half, length: +(D.markerR1 - SINGLE_BATON.r0).toFixed(3),
        from: SINGLE_BATON.r0, to: D.markerR1, rim: SINGLE_BATON.rim,
      },
      doubleBatons: {
        count: 3, hours: [3, 6, 9], barWidth: 2 * DOUBLE_BATON.half, gap: DOUBLE_BATON.gap,
        totalWidth: +(4 * DOUBLE_BATON.half + DOUBLE_BATON.gap).toFixed(3),
        length: +(D.markerR1 - DOUBLE_BATON.r0).toFixed(3), from: DOUBLE_BATON.r0, to: D.markerR1, rim: DOUBLE_BATON.rim,
      },
      coronet: { width: CORONET.w, height: CORONET.h, centre: [0, CORONET.y], hollowAperture: true },
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Engraved steel rehaut: repeating ROLEX aligned to minute ticks, coronet at 12, blank at 6 (NO invented serial)
// ---------------------------------------------------------------------------------------------------------------

const REHAUT = { cap: 0.72, coronetH: 0.98, coronetW: 0.92 };
const STRIP_W = 4096, STRIP_ROW = 128;
const SLOPE = Math.hypot(D.rehautR - D.dialR, D.rehautZ - D.dialZ);
const STRIP_K = STRIP_W / (Math.PI * (D.dialR + D.rehautR) / 2);
const STRIP_PAD = (STRIP_ROW - SLOPE * STRIP_K) / 2;
const SEAM = -87;   // seams at 15.5m and 45.5m between characters

function rehautItems() {
  const items = [{ deg: 0, kind: 'coronet' }];
  // Right side clockwise from 1m..25m: R O L E X repeating
  for (let i = 1; i <= 25; i++) items.push({ deg: i * 6, kind: 'rolex', ch: 'ROLEX'[(i - 1) % 5] });
  // Left side clockwise from 35m..59m: ends with X just before 12
  for (let i = 35; i <= 59; i++) items.push({ deg: i * 6, kind: 'rolex', ch: 'ROLEX'[i % 5] });
  // 26m..34m (6 o'clock serial span) intentionally left blank / unengraved steel (no invented serial code)
  return items;
}

function paintRehaut(x) {
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.fillStyle = 'rgb(255,46,0)';
  x.fillRect(0, 0, STRIP_W, 2 * STRIP_ROW);
  x.fillStyle = 'rgb(0,150,0)';
  const widths = { R: 1.21, O: 1.12, L: 1.06, E: 1.09, X: 1.21 };
  for (const it of rehautItems()) {
    const a = ((it.deg - SEAM) % 360 + 360) % 360;
    const row = a < 180 ? 0 : 1;
    const px = ((a - row * 180) / 180) * STRIP_W;
    const py = STRIP_ROW * (row + 1) - STRIP_PAD - (SLOPE / 2) * STRIP_K;
    x.setTransform(STRIP_K, 0, 0, -STRIP_K, px, py);
    if (it.kind === 'coronet') {
      fillCoronet(x, REHAUT.coronetH, REHAUT.coronetW);
    } else {
      x.translate((-widths[it.ch] * REHAUT.cap) / 2, -REHAUT.cap / 2);
      x.scale(REHAUT.cap, REHAUT.cap);
      rolexGlyph(x, it.ch);
    }
  }
}

// Stated shading trick (matching Explorer): lean rehaut normals further back so it reflects the bright studio
// instead of showing the dark interior behind the watch.
const LEAN = [58 * DEG, 74 * DEG];

function rehautGeometry(per = 300, bands = 4) {
  const pos = [], nor = [], uv = [], idx = [];
  for (let h = 0; h < 2; h++) {
    const base = pos.length / 3;
    for (let i = 0; i <= per; i++) {
      const a = (SEAM + 180 * h + (180 * i) / per) * DEG;
      const sa = Math.sin(a), ca = Math.cos(a);
      for (let j = 0; j <= bands; j++) {
        const f = j / bands;
        const r = D.dialR + (D.rehautR - D.dialR) * f;
        const e = LEAN[0] + (LEAN[1] - LEAN[0]) * f;
        pos.push(r * sa, r * ca, D.dialZ + (D.rehautZ - D.dialZ) * f);
        nor.push(-sa * Math.cos(e), -ca * Math.cos(e), Math.sin(e));
        uv.push(i / per, (h === 0 ? 0.5 : 0) + (STRIP_PAD + f * SLOPE * STRIP_K) / (2 * STRIP_ROW));
      }
    }
    for (let i = 0; i < per; i++) {
      for (let j = 0; j < bands; j++) {
        const p = base + i * (bands + 1) + j, q = p + bands + 1;
        idx.push(p, q, p + 1, q, q + 1, p + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

// ---------------------------------------------------------------------------------------------------------------

export function buildDial({ M, renderer, report }) {
  const group = new THREE.Group();
  group.name = 'dial';
  const warn = (msg) => { if (report) report.warnings.push(`dial: ${msg}`); };
  const tris = (g) => g.index.count / 3;
  const round = (v) => Math.round(v * 1000) / 1000;

  const jost = document.fonts.check('500 40px Jost') && document.fonts.check('700 40px Jost');
  if (!jost) warn('Jost is not loaded, so the plain lines of print are in a fallback face');

  // Glossy green lacquer plate + surface roughness map (two-pass soft canvas)
  const size = Math.min(4096, renderer.capabilities.maxTextureSize);
  const colour = dialCanvas(size, OP_COLORS.dialGreen, OP_COLORS.dialInk);
  const surface = dialCanvas(Math.min(2048, size), OP_DIAL_SURFACE.bg, OP_DIAL_SURFACE.ink);

  // Verify print reached the canvas (check 12h white square plot)
  const probe = colour.x.getImageData(Math.round(size / 2), Math.round(size / 2 - ((TRACK.sqR0 + TRACK.sqR1) / 2) * colour.k), 1, 1).data;
  const printed = probe[0] > 128 && probe[1] > 128 && probe[2] > 128;
  if (!printed) warn('the white pad print did not reach the dial canvas');
  if (colour.info.squares !== 11) warn(`expected 11 square hour plots, got ${colour.info.squares}`);
  if (colour.info.ticks !== 46) warn(`expected 46 radial minute ticks, got ${colour.info.ticks}`);

  const map = new THREE.CanvasTexture(colour.c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = M.maxAniso;
  const rough = new THREE.CanvasTexture(surface.c);
  rough.anisotropy = M.maxAniso;

  // Glossy lacquer: deep rich emerald-pine green face-on with crisp glossy sheen at glancing angles (NOT sunray)
  const lacquer = new THREE.MeshPhysicalMaterial({
    name: 'dialLacquer',
    map,
    roughnessMap: rough,
    roughness: 1,
    metalness: 0,
    ior: 1.5,
    specularIntensity: 0.44,
  });
  const plateGeo = new THREE.CircleGeometry(D.dialR + 0.02, 160);
  const puv = plateGeo.attributes.uv, pp = plateGeo.attributes.position;
  for (let i = 0; i < puv.count; i++) puv.setXY(i, 0.5 + pp.getX(i) / (2 * HALF), 0.5 + pp.getY(i) / (2 * HALF));
  const plate = new THREE.Mesh(plateGeo, lacquer);
  plate.position.z = D.dialZ;
  plate.receiveShadow = true;
  plate.name = 'dialPlate';
  group.add(plate);

  // Applied 18k white-gold furniture & recessed M.lume fills
  const f = buildFurniture();
  const furniture = new THREE.Group();
  furniture.position.z = D.dialZ;
  furniture.name = 'dialFurniture';
  const metalGeo = f.metal.geometry(), lumeGeo = f.lume.geometry();
  const metal = new THREE.Mesh(metalGeo, M.rhodium);
  const lume = new THREE.Mesh(lumeGeo, M.lume);
  metal.castShadow = metal.receiveShadow = true;
  lume.receiveShadow = true;
  furniture.add(metal, lume);
  group.add(furniture);

  const top = D.dialZ + Math.max(f.metal.top, f.lume.top);
  if (top > D.markerTop + 1e-6) warn(`markers stand to ${round(top)}, above D.markerTop ${D.markerTop}`);
  if (f.lume.top >= f.metal.top) warn('lume is not recessed below the white-gold rims');

  // Engraved steel rehaut (blank at 6 o'clock — no invented serial)
  const strip = softCanvas(STRIP_W, 2 * STRIP_ROW);
  paintRehaut(strip.x);
  const engraving = new THREE.CanvasTexture(strip.c);
  engraving.anisotropy = M.maxAniso;
  const ringMat = M.rehaut.clone();
  ringMat.name = 'rehaut';
  ringMat.roughnessMap = engraving;
  ringMat.roughness = 1;
  ringMat.bumpMap = engraving;
  ringMat.bumpScale = 0.15;
  const ringGeo = rehautGeometry();
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.name = 'rehaut';
  ring.receiveShadow = true;

  const lipGeo = new THREE.RingGeometry(D.rehautR, D.rehautR + 0.12, 200, 1);
  const lip = new THREE.Mesh(lipGeo, M.polished);
  lip.position.z = D.rehautZ;
  lip.name = 'rehautLip';
  group.add(ring, lip);

  const totalTris = tris(plateGeo) + tris(metalGeo) + tris(lumeGeo) + tris(ringGeo) + tris(lipGeo);
  if (totalTris > 90000) warn(`triangle count ${totalTris} exceeds 90,000 budget`);

  if (report) {
    report.dial = {
      texture: { colour: size, surface: surface.c.width, pxPerMm: round(colour.k), rehaut: [STRIP_W, 2 * STRIP_ROW], rehautPxPerMm: round(STRIP_K) },
      finish: 'glossy green lacquer (NOT sunray), specularIntensity 0.48',
      print: [
        { text: 'ROLEX', face: 'own serif outlines', cap: ROLEX.cap, y: ROLEX.y, width: ROLEX.width, sx: round(colour.info.rolexSx) },
        ...LINES.map((L, i) => ({ text: L.text, face: `Jost ${L.weight}`, cap: L.cap, y: L.y, width: L.width, squeeze: round(colour.info.squeeze[i]) })),
        ...EDGE.words.map(([text, deg, len]) => ({ text, face: `Jost ${EDGE.weight}`, cap: EDGE.cap, radius: EDGE.r, clockAngle: deg, width: len, tops: 'inward' })),
        { text: '(coronet)', radius: EDGE.coronet.r, clockAngle: 180, height: EDGE.coronet.h, width: EDGE.coronet.w },
      ],
      minuteTrack: { squares: colour.info.squares, radialTicks: colour.info.ticks, omittedSlots: [29, 30, 31], framingTicks: [28, 32] },
      markers: { ...f.sizes, top: round(top), lumeBelowRim: LUME_DOWN },
      rehaut: { rolexLetters: 50, coronetAt12: true, serialAt6: 'omitted (blank unengraved steel; no invented serial)', shadingLean: '58..74 deg' },
      triangles: {
        plate: tris(plateGeo), metal: tris(metalGeo), lume: tris(lumeGeo), rehaut: tris(ringGeo) + tris(lipGeo),
        total: totalTris,
      },
      checks: { jost, printed, markersWithinTop: top <= D.markerTop + 1e-6 },
    };
  }
  return { group };
}
