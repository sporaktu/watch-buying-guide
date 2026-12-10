// The face of the Explorer 124270: the gloss black dial plate and its white print, the applied coronet, the twelve
// applied hour markers (a triangle at 12, the numerals 3, 6 and 9, eight batons) and the engraved rehaut.
// Nothing here moves. Millimetres; the dial faces +Z, 12 o'clock is +Y, 3 o'clock is +X.
//
// Where the figures come from. Every size and position of the print and the markers was measured on the square-on
// front photograph (front-2.jpg). The photograph is not quite square to the dial (it is 1.5% shorter top to bottom
// than side to side), so the measurements were taken through a perspective map fitted to the inner ends of the 57
// minute marks that the hands leave clear, taking those ends to lie on D.trackR0. Anything the hands hide in that
// photograph is marked as an estimate below.
import * as THREE from '../../vendor/three.module.js';
import { TAU } from '../../kit/geo.js';
import { DEG, letters, arcLetters } from '../../kit/type.js';
import { D } from './dims.js';
import { coronetShapes } from './coronet.js';

// The camera looked up at the dial from about 10 degrees below square, so everything that stands above the print
// shows about 0.07 nearer 12 than it is (0.38 high times tan 10 degrees): the 3 and 9 measure 0.07 to 0.09 above
// the centre line, the 6's outer edge 13.06 and the triangle's base 13.2. That shift is taken out below, which
// puts the outer ends of all of them on D.markerR1.
// ASKS dims.js: the triangle's base is given as 12.8 (in the comment on markerR1); the photograph, corrected as
// above, puts the base of its metal surround at 13.13 to 13.15, level with the batons' outer ends.
const TRI_BASE = D.markerR1;
const TRI_POINT = 8.88;   // measured 8.95, less the 0.07

const HIGH = D.markerTop - D.dialZ;   // the surrounds' rims stand this far above the dial plate
const HALF = D.dialR + 0.05;          // half the width of the print's canvas, in mm

// ---------------------------------------------------------------------------------------------------------------
// The print. Measured: cap height, width and height above (+) or below (-) the centre of each straight line.
// ---------------------------------------------------------------------------------------------------------------

// ROLEX, serif capitals drawn below as outlines. Each letter is given with its left edge, in cap heights from the
// left end of the word; the word is centred on the dial. The cap height is 1.0 where the photograph
// measures 1.025: a render measured the same way comes out 0.025 larger than it is drawn, as the photograph does.
const ROLEX = {
  cap: 1.0, y: 5.70, width: 6.74,
  glyphs: [['R', 0], ['O', 1.5], ['L', 2.94], ['E', 4.21], ['X', 5.51]],
};
// The plain lines, set in the kit's Jost. Their cap heights are the photograph's less 0.025, as for ROLEX above
// (photograph: 0.69, 0.805, 0.645, 0.635). Each is fitted to its measured width: the letters are squeezed or
// stretched sideways until, with `track` (in cap heights) between them, the line is exactly `width` long.
// The left ends of the first two are under the hour hand in the photograph, so their widths are estimates
// (the right end, measured, mirrored about the centre).
const LINES = [
  { text: 'OYSTER PERPETUAL', cap: 0.665, y: 4.67, width: 10.94, weight: 550, track: 0.10 },
  { text: 'EXPLORER', cap: 0.78, y: 3.74, width: 6.52, weight: 500, track: 0.10 },
  { text: 'SUPERLATIVE CHRONOMETER', cap: 0.62, y: -5.44, width: 10.26, weight: 450, track: 0.06 },
  { text: 'OFFICIALLY CERTIFIED', cap: 0.61, y: -6.42, width: 7.88, weight: 450, track: 0.06 },
];
// SWISS and MADE follow the edge under the 6, tops towards the centre, either side of a small printed coronet.
const EDGE = {
  r: 14.615, cap: 0.33, weight: 600,
  words: [['SWISS', 186.75, 2.03], ['MADE', 173.44, 2.05]],   // text, clock angle of its middle, length along the arc
  coronet: { r: 14.44, h: 0.735, w: 0.74 },
};
// The minute track: 59 lines and, where the 30th minute's would be, the small coronet. The twelve at the hours are
// heavier and start a little further in; the two beside the coronet are cut short to make room for SWISS and MADE.
const TRACK = { w: 0.095, hourW: 0.168, hourIn: 0.065, shortR1: 14.24 };

const INK = '#f3f2ec', LACQUER = '#020203';
// The second painting of the same print gives the surface: green is roughness (lacquer smooth enough to show the lamps with soft edges, matt ink).
const SURFACE = { bg: 'rgb(0,26,0)', ink: 'rgb(0,150,0)' };

const fillPoly = (x, pts) => {
  x.beginPath();
  pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
  x.closePath(); x.fill();
};

// One serif capital of ROLEX, in a box 1 tall with its left edge and baseline at the origin, +Y up. These are this
// model's own outlines, drawn to the proportions measured on the photograph: stems 0.22 of the cap height, the O's
// walls 0.215, the R's leg 0.21 across. Hairlines and slab serifs are 0.105 (estimate: thinner ones looked too
// light beside the photograph, whose serifs are bracketed and these are not).
const T = 0.105;
function rolexGlyph(x, ch) {
  const box = (x0, y0, x1, y1) => x.fillRect(x0, y0, x1 - x0, y1 - y0);
  if (ch === 'R') {
    box(0.118, 0, 0.338, 1);                 // stem
    box(0, 0, 0.46, T); box(0, 1 - T, 0.34, 1);   // foot and head serifs
    x.beginPath();                           // bowl, with its counter cut out
    x.moveTo(0.3, 1); x.lineTo(0.72, 1); x.bezierCurveTo(0.95, 1, 1.1, 0.9, 1.1, 0.725);
    x.bezierCurveTo(1.1, 0.55, 0.95, 0.44, 0.72, 0.44); x.lineTo(0.3, 0.44); x.closePath();
    x.moveTo(0.338, 1 - T); x.lineTo(0.66, 1 - T); x.bezierCurveTo(0.8, 1 - T, 0.875, 0.85, 0.875, 0.725);
    x.bezierCurveTo(0.875, 0.6, 0.8, 0.44 + T, 0.66, 0.44 + T); x.lineTo(0.338, 0.44 + T); x.closePath();
    x.fill('evenodd');
    fillPoly(x, [[0.6, 0.47], [0.815, 0.47], [1.07, T * 0.5], [0.86, T * 0.5]]);   // leg
    box(0.8, 0, 1.21, T);                    // its foot
  } else if (ch === 'O') {
    x.beginPath();
    x.ellipse(0.56, 0.5, 0.56, 0.515, 0, 0, TAU);
    x.ellipse(0.56, 0.5, 0.345, 0.43, 0, 0, TAU);
    x.fill('evenodd');
  } else if (ch === 'L') {
    box(0.12, 0, 0.34, 1);
    box(0, 1 - T, 0.46, 1);
    box(0, 0, 1.06, T);
    fillPoly(x, [[0.9, 0], [0.985, 0.36], [1.06, 0.36], [1.06, 0]]);   // the arm's upturned end
  } else if (ch === 'E') {
    box(0.074, 0, 0.3, 1);
    box(0, 1 - T, 1.0, 1); box(0, 0, 1.09, T);
    fillPoly(x, [[0.86, 1], [0.935, 0.66], [1.0, 0.66], [1.0, 1]]);
    fillPoly(x, [[0.93, 0], [1.015, 0.36], [1.09, 0.36], [1.09, 0]]);
    box(0.25, 0.5 - T / 2, 0.77, 0.5 + T / 2);
    box(0.705, 0.37, 0.77, 0.63);            // the middle bar's serif
  } else if (ch === 'X') {
    fillPoly(x, [[0.07, 1], [0.33, 1], [1.13, 0], [0.87, 0]]);      // heavy stroke, top left to bottom right
    fillPoly(x, [[0.115, 0], [0.305, 0], [1.085, 1], [0.895, 1]]);  // light stroke
    box(0, 1 - T, 0.42, 1); box(0.78, 1 - T, 1.21, 1);
    box(0, 0, 0.42, T); box(0.78, 0, 1.21, T);
  }
}

// The coronet from the shared drawing, `h` tall and `w` wide. The shared drawing is 1.13 wide for each 1.0 of
// height; the emblems on this dial are narrower (0.81 for the applied one, about 1.0 for the printed one), so it is
// squeezed sideways to the measured width. The balls are then put back as true circles so that the squeeze does not
// flatten them. Returns { prongs: [quad...], balls: [[cx, cy, r]...], band: polygon, jewel: polygon }, centred.
function coronet(h, w) {
  const s = coronetShapes(h, 0, 0, 24);
  let x0 = Infinity, x1 = -Infinity;
  for (const poly of s) for (const p of poly) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); }
  const k = w / (x1 - x0);
  const sq = (poly) => poly.map(([px, py]) => [px * k, py]);
  const out = { prongs: [], balls: [], band: sq(s[10]), jewel: sq(s[11]) };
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

/** A plain line fitted to its measured width. Returns the sideways squeeze it needed. */
function setLine(x, L) {
  x.font = `${L.weight} ${(L.cap / 0.7) * 100}px Jost`;
  const chars = [...L.text];
  const sum = chars.reduce((s, ch) => s + x.measureText(ch).width / 100, 0);
  const sx = (L.width - (chars.length - 1) * L.track * L.cap) / sum;
  x.save();
  x.translate(0, L.y); x.scale(sx, 1);
  letters(x, L.text, L.cap, { weight: L.weight, fit: L.width / sx });
  x.restore();
  return sx;
}

/** The whole print, on a context whose units are mm from the dial's centre with +Y up. */
function paintDial(x, bg, ink) {
  x.fillStyle = bg; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  x.fillStyle = ink;
  let lines = 0;
  for (let i = 0; i < 60; i++) {
    if (i === 30) continue;
    const hour = i % 5 === 0, short = i === 29 || i === 31;
    const w = hour ? TRACK.hourW : TRACK.w;
    const r0 = D.trackR0 - (hour ? TRACK.hourIn : 0), r1 = short ? TRACK.shortR1 : D.trackR1;
    x.save(); x.rotate(-i * 6 * DEG); x.fillRect(-w / 2, r0, w, r1 - r0); x.restore();
    lines++;
  }
  x.save(); x.translate(0, -EDGE.coronet.r); fillCoronet(x, EDGE.coronet.h, EDGE.coronet.w); x.restore();
  for (const [text, deg, len] of EDGE.words) {
    arcLetters(x, text, EDGE.r, deg, EDGE.cap, { weight: EDGE.weight, fit: len, inward: true });
  }
  for (const [ch, gx] of ROLEX.glyphs) {
    x.save();
    x.translate(-ROLEX.width / 2 + gx * ROLEX.cap, ROLEX.y - ROLEX.cap / 2);
    x.scale(ROLEX.cap, ROLEX.cap);
    rolexGlyph(x, ch);
    x.restore();
  }
  const squeeze = LINES.map(L => setLine(x, L));
  return { lines, squeeze };
}

// A canvas drawn by the processor, not the graphics card: a 4096-pixel canvas on the card can come back blank after
// a large fill, and the texture upload reads it back anyway.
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
// The applied furniture: outlines with rounded corners, swept into a metal surround and capped with lume.
// ---------------------------------------------------------------------------------------------------------------

/**
 * A closed outline given by its corners [x, y, radius], with the solid on the left of travel (so the outside runs
 * anticlockwise and a hole clockwise). at(d) gives the outline moved d into the solid, as points P and the unit
 * normals N that point out of the solid. Every at() has the same number of points, so two of them can be joined.
 * A rounded corner whose radius is less than d closes to a sharp one, as a real inset does.
 */
function outline(corners, tol = 0.0012) {
  const n = corners.length, parts = [];
  for (let i = 0; i < n; i++) {
    const a = corners[(i + n - 1) % n], p = corners[i], b = corners[(i + 1) % n];
    let ux = p[0] - a[0], uy = p[1] - a[1], vx = b[0] - p[0], vy = b[1] - p[1];
    const lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy);
    ux /= lu; uy /= lu; vx /= lv; vy /= lv;
    const phi = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);   // the turn: + to the left (an outside corner)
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
        // where the two straight sides, each moved in by d, meet
        const mx = c.p[0] - d * (c.uy + c.vy) / m, my = c.p[1] + d * (c.ux + c.vx) / m;
        for (let k = 0; k <= c.steps; k++) {
          const th = c.phi * k / c.steps, co = Math.cos(th), si = Math.sin(th);
          const tx = c.ux * co - c.uy * si, ty = c.ux * si + c.uy * co;   // direction of travel here
          const nx = ty, ny = -tx;                                        // out of the solid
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

/** Collects triangles for one material. */
function mesher() {
  const pos = [], nor = [], idx = [];
  let top = -Infinity;
  return {
    /**
     * Sweep a cross-section round an outline. `profile` is a list of [inset, height, smooth]: each stretch between
     * two of its points is a flat band, and a point marked smooth shades as a rounded edge between its two bands.
     */
    sweep(o, profile) {
      const rings = profile.map(([d]) => o.at(d));
      const segN = [];
      for (let s = 0; s < profile.length - 1; s++) {
        const dd = profile[s + 1][0] - profile[s][0], dz = profile[s + 1][1] - profile[s][1], l = Math.hypot(dd, dz);
        segN.push([dz / l, dd / l]);   // [how much of the outline's normal, how much of +Z]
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
    /** A flat top at height z over the outlines (the first is the outside, the rest are holes), each inset by d. */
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

// The numerals, as corners [x, y, radius] from the middle of each figure's box, traced from the photograph's
// outlines of the 3 and the 9 (the 3.66 by 3.06 box they were traced in is brought to the measured 3.63 by 3.13
// below). The 3's two arms end differently, as they do on the watch: the upper end is a longer flat than the lower.
const NUM_W = 3.63, NUM_H = 3.13;
const G3 = [[[-1.83, -1.53, 0.42], [1.83, -1.53, 0.58], [1.83, -0.30, 0.30], [1.73, 0.04, 0.25], [1.83, 0.38, 0.30],
  [1.83, 1.53, 0.6], [-1.83, 1.53, 0.6], [-1.83, 0.69, 0.06], [-1.00, 0.69, 0.06], [-0.93, 0.94, 0.14],
  [0.96, 0.94, 0.17], [0.96, 0.36, 0.15], [-0.65, 0.36, 0.06], [-0.65, -0.24, 0.06], [0.97, -0.24, 0.15],
  [0.97, -0.95, 0.2], [-0.85, -0.95, 0.14], [-1.00, -0.77, 0.08], [-1.83, -0.77, 0.07]]];
const G9 = [[[-1.79, -1.53, 0.45], [1.83, -1.53, 0.55], [1.83, 1.53, 0.6], [-1.83, 1.53, 0.6], [-1.83, -0.33, 0.6],
  [0.95, -0.33, 0.12], [0.95, -0.95, 0.2], [-0.80, -0.95, 0.14], [-1.02, -0.75, 0.08], [-1.79, -0.75, 0.07]],
[[-0.96, 0.29, 0.17], [-0.96, 0.93, 0.2], [0.96, 0.93, 0.2], [0.96, 0.29, 0.17]]];   // the counter, clockwise
const sized = (glyph) => glyph.map(ring => ring.map(([x, y, r]) => [x * NUM_W / 3.66, y * NUM_H / 3.06, r]));
// The 6 is the 9 turned half a turn: laid over each other on the photograph, the two differ by 0.06 mm at most
// (one pixel of the photograph is 0.018), with the strip the seconds hand covers left out.
const turned = (glyph) => glyph.map(ring => ring.map(([x, y, r]) => [-x, -y, r]));

// `rim` is the width of metal seen from the front between a marker's edge and its lume, measured across the
// photograph's brightness: 0.22 to 0.28 on the numerals, 0.30 to 0.32 on the triangle; the batons' is an estimate
// between the two.
const BATON = { r0: 9.65, half: 0.655, corner: 0.1, rim: 0.25 };
// The triangle's half is to its sharp corners; rounded, it measures 3.16 across, as on the photograph.
const TRI = { half: 1.625, corner: 0.11, tip: 0.1, rim: 0.30 };
const NUM_RIM = 0.23;
// The applied coronet above ROLEX: measured size, and place (7.43, less 0.04 for the camera's angle).
const CORONET = { h: 2.09, w: 1.70, y: 7.39 };

/** Every applied marker as { name, rim, rings: [corner lists, the outside first then holes] }. No three.js. */
export function markerOutlines() {
  const out = [];
  // The triangle's sharp point is placed beyond TRI_POINT by what rounding the tip takes back.
  const halfAngle = Math.atan(TRI.half / (TRI_BASE - TRI_POINT));
  const tipY = TRI_POINT - TRI.tip * (1 / Math.sin(halfAngle) - 1);
  out.push({ name: 'triangle', rim: TRI.rim, rings: [[[-TRI.half, TRI_BASE, TRI.corner], [0, tipY, TRI.tip], [TRI.half, TRI_BASE, TRI.corner]]] });
  const bar = [[-BATON.half, BATON.r0, BATON.corner], [BATON.half, BATON.r0, BATON.corner],
    [BATON.half, D.markerR1, BATON.corner], [-BATON.half, D.markerR1, BATON.corner]];
  for (const h of [1, 2, 4, 5, 7, 8, 10, 11]) out.push({ name: `baton ${h}`, rim: BATON.rim, rings: [place(bar, 0, 0, -h * 30 * DEG)] });
  const three = sized(G3), nine = sized(G9), six = turned(nine);
  out.push({ name: '3', rim: NUM_RIM, rings: three.map(r => place(r, D.markerR1 - NUM_W / 2, 0)) });
  out.push({ name: '9', rim: NUM_RIM, rings: nine.map(r => place(r, -(D.markerR1 - NUM_W / 2), 0)) });
  out.push({ name: '6', rim: NUM_RIM, rings: six.map(r => place(r, 0, -(D.markerR1 - NUM_H / 2))) });
  return out;
}

// The surround's cross-section, as [inset, height, smooth]: a straight wall from just under the dial's surface, a
// small rounded shoulder, the flat polished rim, and a slope down to the lume. The lume lies 0.065 under the rim. Heights and the split of the width between
// shoulder, flat and slope are estimates; the whole width (`rim`) is measured.
const surround = (rim) => [
  [0, -0.02], [0, HIGH - 0.09], [0.02, HIGH - 0.03, true], [0.07, HIGH, true],
  [rim - 0.10, HIGH, true], [rim - 0.07, HIGH - 0.012, true], [rim, HIGH - 0.08],
];
const LUME_DOWN = 0.065, LUME_IN = 0.017;   // the lume's edge is tucked this far under the foot of the slope

function buildFurniture() {
  const metal = mesher(), lume = mesher();
  const sizes = {};
  for (const m of markerOutlines()) {
    const os = m.rings.map(r => outline(r));
    for (const o of os) metal.sweep(o, surround(m.rim));
    lume.cap(os, m.rim - LUME_IN, HIGH - LUME_DOWN);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const p of os[0].at(0).P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    const r3 = (v) => Math.round(v * 1000) / 1000;
    if (m.name.startsWith('baton')) {
      sizes.batons = { count: (sizes.batons ? sizes.batons.count : 0) + 1, width: 2 * BATON.half, length: r3(D.markerR1 - BATON.r0), from: BATON.r0, to: D.markerR1, rim: m.rim };
    } else {
      sizes[m.name] = { width: r3(x1 - x0), height: r3(y1 - y0), centre: [r3((x0 + x1) / 2), r3((y0 + y1) / 2)], rim: m.rim };
    }
  }
  // The applied coronet: five prongs, their balls, the band and the oval under it, each a little solid of its own.
  // They stand to slightly different heights so that where they overlap no two tops share a plane.
  const c = coronet(CORONET.h, CORONET.w);
  const solid = (corners, h, bevel) => {
    const o = outline(corners);
    metal.sweep(o, [[0, -0.02], [0, h - bevel * 1.2], [bevel * 0.35, h - bevel * 0.3, true], [bevel, h, true]]);
    metal.cap([o], bevel, h);
  };
  const up = (poly) => poly.map(([x, y]) => [x, y + CORONET.y, 0]);
  for (const p of c.prongs) solid(up(p), 0.2, 0.03);
  solid(up(c.band), 0.225, 0.035);
  solid(up(c.jewel), 0.2, 0.03);
  // a ball is a square whose corners are rounded all the way: a true circle
  for (const [bx, by, r] of c.balls) solid(place([[-r, -r, r], [r, -r, r], [r, r, r], [-r, r, r]], bx, by + CORONET.y), 0.25, 0.05);
  sizes.coronet = { width: CORONET.w, height: CORONET.h, centre: [0, CORONET.y] };
  return { metal, lume, sizes };
}

// ---------------------------------------------------------------------------------------------------------------
// The rehaut: the polished sloped ring between the dial and the crystal, engraved all the way round.
// ---------------------------------------------------------------------------------------------------------------

// One character stands over each minute mark: the coronet at 12, ROLEX five times down each side (read clockwise,
// tops towards the crystal, so that an X comes just before the coronet and an R just after), and the serial number
// across the 6. The spacing and the serial's place are estimates from the macro photograph (dial-1.jpg), which shows
// only part of the ring; the serial here is made up.
const SERIAL = '7R2K81N5';
const REHAUT = { cap: 0.74, serialCap: 0.78, coronetH: 1.0, coronetW: 0.95, weight: 500 };
const STRIP_W = 4096, STRIP_ROW = 128;   // the engraving's canvas: two rows, each half of the ring unrolled
const SLOPE = Math.hypot(D.rehautR - D.dialR, D.rehautZ - D.dialZ);
const STRIP_K = STRIP_W / (Math.PI * (D.dialR + D.rehautR) / 2);   // px per mm, the same along and up the slope
const STRIP_PAD = (STRIP_ROW - SLOPE * STRIP_K) / 2;
const SEAM = -87;   // the halves meet at 15.5 and 45.5 minutes, between two letters

function rehautItems() {
  const items = [{ deg: 0, kind: 'coronet' }];
  for (let i = 1; i <= 25; i++) items.push({ deg: i * 6, kind: 'rolex', ch: 'ROLEX'[(i - 1) % 5] });
  for (let i = 35; i <= 59; i++) items.push({ deg: i * 6, kind: 'rolex', ch: 'ROLEX'[i % 5] });
  [...SERIAL].forEach((ch, i) => items.push({ deg: 180 + (i - (SERIAL.length - 1) / 2) * 6, kind: 'serial', ch }));
  return items;
}

// Red is height (the engraving is cut in), green is roughness (the cut is frosted; the ring itself is the kit's softened mirror, M.rehaut).
function paintRehaut(x) {
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.fillStyle = 'rgb(255,46,0)'; x.fillRect(0, 0, STRIP_W, 2 * STRIP_ROW);
  x.fillStyle = 'rgb(0,150,0)';
  const widths = { R: 1.21, O: 1.12, L: 1.06, E: 1.09, X: 1.21 };
  for (const it of rehautItems()) {
    const a = ((it.deg - SEAM) % 360 + 360) % 360, row = a < 180 ? 0 : 1;
    const px = (a - row * 180) / 180 * STRIP_W, py = STRIP_ROW * (row + 1) - STRIP_PAD - SLOPE / 2 * STRIP_K;
    x.setTransform(STRIP_K, 0, 0, -STRIP_K, px, py);
    if (it.kind === 'coronet') fillCoronet(x, REHAUT.coronetH, REHAUT.coronetW);
    else if (it.kind === 'serial') letters(x, it.ch, REHAUT.serialCap, { weight: REHAUT.weight });
    else {
      x.translate(-widths[it.ch] * REHAUT.cap / 2, -REHAUT.cap / 2); x.scale(REHAUT.cap, REHAUT.cap);
      rolexGlyph(x, it.ch);
    }
  }
}

// The ring's true surface leans only 14 degrees back from upright, so seen from the front a true mirror there shows
// the far side of the dial, which this model's lighting cannot give it: it shows the dark behind the watch and the
// ring reads as a black gap. As a stated trick, the ring's shading (not its shape) is leaned further back, so that
// it mirrors the studio in front of the watch as the real one mirrors the bright dial furniture and the room.
const LEAN = [58 * DEG, 74 * DEG];   // lean of the shading from upright: at the dial, at the top (estimate, by eye)

function rehautGeometry(per = 300, bands = 4) {
  const pos = [], nor = [], uv = [], idx = [];
  for (let h = 0; h < 2; h++) {
    const base = pos.length / 3;
    for (let i = 0; i <= per; i++) {
      const a = (SEAM + 180 * h + 180 * i / per) * DEG, sa = Math.sin(a), ca = Math.cos(a);
      for (let j = 0; j <= bands; j++) {
        const f = j / bands, r = D.dialR + (D.rehautR - D.dialR) * f, e = LEAN[0] + (LEAN[1] - LEAN[0]) * f;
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

  // The plate: one disc, with the print as its colour and the print again as its roughness.
  const size = Math.min(4096, renderer.capabilities.maxTextureSize);
  const colour = dialCanvas(size, LACQUER, INK);
  const surface = dialCanvas(Math.min(2048, size), SURFACE.bg, SURFACE.ink);
  // The 15-minute mark must be there in ink, or the painting did not reach the canvas.
  const probe = colour.x.getImageData(Math.round(size / 2 + (D.trackR0 + 0.5) * colour.k), size / 2, 1, 1).data;
  const printed = probe[0] > 128;
  if (!printed) warn('the print did not reach the canvas');
  if (colour.info.lines + 1 !== 60) warn(`the minute track has ${colour.info.lines + 1} places, not 60`);

  const map = new THREE.CanvasTexture(colour.c);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = M.maxAniso;
  const rough = new THREE.CanvasTexture(surface.c);
  rough.anisotropy = M.maxAniso;
  // Lacquer: black with a clear, sharp reflection. A true 4% mirror reads slate grey under this studio, so the
  // reflection is turned down until the dial is black face-on and still shows the lamps when it is tilted (by eye).
  const lacquer = new THREE.MeshPhysicalMaterial({
    name: 'dialLacquer', map, roughnessMap: rough, roughness: 1, metalness: 0, ior: 1.5, specularIntensity: 0.55,
  });
  const plateGeo = new THREE.CircleGeometry(D.dialR + 0.02, 160);
  const puv = plateGeo.attributes.uv, pp = plateGeo.attributes.position;
  for (let i = 0; i < puv.count; i++) puv.setXY(i, 0.5 + pp.getX(i) / (2 * HALF), 0.5 + pp.getY(i) / (2 * HALF));
  const plate = new THREE.Mesh(plateGeo, lacquer);
  plate.position.z = D.dialZ; plate.receiveShadow = true; plate.name = 'dialPlate';
  group.add(plate);

  // The furniture, standing on the plate.
  const f = buildFurniture();
  const furniture = new THREE.Group();
  furniture.position.z = D.dialZ; furniture.name = 'dialFurniture';
  const metalGeo = f.metal.geometry(), lumeGeo = f.lume.geometry();
  const metal = new THREE.Mesh(metalGeo, M.rhodium), lume = new THREE.Mesh(lumeGeo, M.lume);
  metal.castShadow = metal.receiveShadow = true; lume.receiveShadow = true;
  furniture.add(metal, lume);
  group.add(furniture);
  const top = D.dialZ + Math.max(f.metal.top, f.lume.top);
  if (top > D.markerTop + 1e-6) warn(`the markers stand to ${round(top)}, above D.markerTop ${D.markerTop}`);
  if (f.lume.top >= f.metal.top) warn('the lume is not below the surrounds\' rims');

  // The rehaut and the narrow flat at its top that the gasket sits over.
  const strip = softCanvas(STRIP_W, 2 * STRIP_ROW);
  paintRehaut(strip.x);
  const engraving = new THREE.CanvasTexture(strip.c);
  engraving.anisotropy = M.maxAniso;
  const ringMat = M.rehaut.clone();
  ringMat.name = 'rehaut';
  ringMat.roughnessMap = engraving; ringMat.roughness = 1;
  ringMat.bumpMap = engraving; ringMat.bumpScale = 0.15;
  const ringGeo = rehautGeometry();
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.name = 'rehaut'; ring.receiveShadow = true;
  const lipGeo = new THREE.RingGeometry(D.rehautR, D.rehautR + 0.12, 200, 1);
  const lip = new THREE.Mesh(lipGeo, M.polished);
  lip.position.z = D.rehautZ; lip.name = 'rehautLip';
  group.add(ring, lip);

  if (report) {
    report.dial = {
      texture: { colour: size, surface: surface.c.width, pxPerMm: round(colour.k), rehaut: [STRIP_W, 2 * STRIP_ROW], rehautPxPerMm: round(STRIP_K) },
      print: [
        { text: 'ROLEX', face: 'own serif outlines', cap: ROLEX.cap, y: ROLEX.y, radius: ROLEX.y, width: ROLEX.width },
        ...LINES.map((L, i) => ({ text: L.text, face: `Jost ${L.weight}`, cap: L.cap, y: L.y, radius: Math.abs(L.y), width: L.width, squeeze: round(colour.info.squeeze[i]) })),
        ...EDGE.words.map(([text, deg, len]) => ({ text, face: `Jost ${EDGE.weight}`, cap: EDGE.cap, radius: EDGE.r, clockAngle: deg, width: len, tops: 'towards the centre' })),
        { text: '(coronet)', radius: EDGE.coronet.r, clockAngle: 180, height: EDGE.coronet.h, width: EDGE.coronet.w },
      ],
      minuteMarks: {
        places: colour.info.lines + 1, lines: colour.info.lines, coronetAt: 30, short: [29, 31],
        from: D.trackR0, to: D.trackR1, width: TRACK.w, hourWidth: TRACK.hourW, hourFrom: round(D.trackR0 - TRACK.hourIn), shortTo: TRACK.shortR1,
      },
      markers: { ...f.sizes, top: round(top), lumeBelowRim: LUME_DOWN, lume: 'M.lume (the kit\'s off-white, as on the hands)' },
      rehaut: { letters: 50, serial: SERIAL, cap: REHAUT.cap, shadingLean: 'leaned back to mirror the studio (a stated trick)' },
      triangles: {
        plate: tris(plateGeo), metal: tris(metalGeo), lume: tris(lumeGeo), rehaut: tris(ringGeo) + tris(lipGeo),
        total: tris(plateGeo) + tris(metalGeo) + tris(lumeGeo) + tris(ringGeo) + tris(lipGeo),
      },
      checks: { jost, printed, markersWithinTop: top <= D.markerTop + 1e-6 },
    };
  }
  return { group };
}
