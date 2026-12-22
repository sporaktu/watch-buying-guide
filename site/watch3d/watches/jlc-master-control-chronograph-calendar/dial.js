// The dial: the silver sunray field, two sunk sub-dials with azure grooves, the date ring round the moon phase, the pulsometer flange,
// every line of print, the frame round the day and month windows, and the discs that turn or change under them.
// Applied markers and lume are markers.js, the hands hands.js, the steel wall outside the flange bezel.js.
//
// How it is lit. A brushed silver dial is nearly the same grey from every side, with pale fans that swing round as it turns. Mirrored
// from the studio or the display case it went white or tan, so its tone is worked out here instead: for each point, what the screen
// should show (0 to 1, as sampled on the maker's picture), turned back through the stage's tone curve and multiplied by the light that
// falls on a matt white dial there. So hands still throw shadows on it and it goes dark at night, but it keeps its silver.
//
// Marks: [M] maker, [P] press, [R] read off the maker's 8000 px front picture (90.3 px/mm), [E] estimate.
import * as THREE from '../../vendor/three.module.js';
import { D, DEG, pulseDeg } from './dims.js';
import { COL } from './finish.js';
import { WORD, placeMark, markPath } from './logo.js';
import { line, ring } from './serif.js';
import { readCalendar } from './calendar.js';
import { TAU, gridGeo, lathe, flatRing, roundPoly, insetPoly, merge, rng } from '../../kit/geo.js';
import { mmCanvas, polar } from '../../kit/type.js';

// ---------------------------------------------------------------------------------------------------------------- sizes, mm
const HALF = 16.75;                                  // the print's canvas covers +-HALF: 122 px a mm at 4096
const GROOVE = 0.1;                                  // [R] kept here: pitch of every groove (0.0995 by Fourier on flange, sub-dials and moon plate)
const SUB_DROP = 0.1, DATE_DROP = 0.13, PLATE_DROP = 0.1;     // [E] how far the sub-dials, the date ring and the moon's plate lie under the field
const Z = {
  sub: D.dialZ - SUB_DROP, date: D.dialZ - DATE_DROP, plate: D.dialZ - PLATE_DROP,
  sky: 2.53, moon: 2.555, disc: 2.52, base: 2.48,    // [E] over the movement's top (2.45)
  frame: D.dialZ + 0.16,                             // [E] the windows' frame stands this proud
};
// The moon's window, from the middle of the date ring. [R] kept here: circles fitted to the edge of the blue, within 0.02
const WINDOW = { r: 3.72, hump: { x: 2.09, y: -0.03, r: 1.58 }, boss: 0.74, foot: 0.55 };     // foot: how high its two ends stop
const MOON = { at: 2.0, r: 1.365 };                  // [R] kept here: the silver moon, and how far from the disc's middle it goes round
const FIG = {                                        // [R] kept here: figures, height and the radius of their middle
  pulse: { h: 0.76, r: 15.87 }, sub: { h: 0.71, r: 3.75 }, date: { h: 0.82, r: 4.37, dot: 0.11 },
};
const SUB = { minor: [4.47, 4.73, 0.095], major: [4.38, 4.76, 0.135] };                  // [R] kept here: strokes: from, to, wide
const PULSE = { mark: [15.53, 16.02], thin: 0.1, thick: 0.16, tick: 15.22, line: 0.11 }; // [R] kept here:
const INNER = { inset: 0.2, r: 0.16 };               // [R] kept here: the rounded opening inside each window

// ---------------------------------------------------------------------------------------------------------------- figures
// The watch's figures are Times, whose 2, 3, 5, 6 and 9 differ from serif.js's, so the ten are drawn here over the enlarged picture.
// Units: 1 tall, feet on 0. Four numbers are a curve (its control point, then its end).
const SIX = [[0.61, 1], [0.61, 0.965], [0.26, 0.91, 0.205, 0.61], [0.28, 0.655, 0.365, 0.655], [0.64, 0.655, 0.64, 0.345], [0.64, 0, 0.32, 0], [0, 0, 0, 0.395], [0, 0.93, 0.61, 1]];
const oval = (x, y, rx, ry, n = 44) => Array.from({ length: n }, (_, i) => [x + rx * Math.cos(TAU * i / n), y + ry * Math.sin(TAU * i / n)]);
const turned = (path) => path.map(p => p.map((v, i) => (i % 2 ? 1 : 0.64) - v));
const DIGITS = {
  0: [oval(0.33, 0.5, 0.33, 0.5), oval(0.33, 0.5, 0.182, 0.435)],
  1: [[[0, 0.845], [0.235, 0.985], [0.268, 0.985], [0.268, 0.115], [0.268, 0.04, 0.405, 0.036], [0.405, 0], [0.02, 0], [0.02, 0.036], [0.145, 0.04, 0.145, 0.115], [0.145, 0.765], [0.145, 0.83, 0.095, 0.825], [0.06, 0.82, 0.012, 0.812]]],
  2: [[[0, 0.735], [0.07, 1, 0.3, 1], [0.565, 1, 0.565, 0.735], [0.565, 0.6, 0.42, 0.42], [0.205, 0.155], [0.49, 0.155], [0.575, 0.155, 0.605, 0.245], [0.645, 0.245], [0.575, 0], [0.01, 0], [0.01, 0.03], [0.24, 0.3], [0.435, 0.53, 0.435, 0.69], [0.435, 0.86, 0.265, 0.86], [0.1, 0.86, 0.03, 0.715]]],
  3: [[[0, 0.775], [0.07, 1, 0.265, 1], [0.5, 1, 0.5, 0.82], [0.5, 0.7, 0.39, 0.615], [0.565, 0.535, 0.565, 0.345], [0.565, 0, 0.18, 0], [0, 0, 0, 0.085], [0, 0.155, 0.065, 0.155], [0.1, 0.155, 0.16, 0.115], [0.21, 0.08, 0.265, 0.08], [0.43, 0.08, 0.43, 0.28], [0.43, 0.475, 0.16, 0.475], [0.155, 0.51], [0.365, 0.585, 0.365, 0.755], [0.365, 0.87, 0.225, 0.87], [0.1, 0.87, 0.03, 0.755]]],
  4: [[[0.41, 1], [0.5, 1], [0.5, 0.375], [0.64, 0.375], [0.64, 0.245], [0.5, 0.245], [0.5, 0], [0.37, 0], [0.37, 0.245], [0, 0.245], [0, 0.35]], [[0.37, 0.375], [0.1, 0.375], [0.37, 0.75]]],
  5: [[[0.215, 0.985], [0.605, 0.985], [0.55, 0.85], [0.262, 0.85], [0.225, 0.755], [0.595, 0.69, 0.595, 0.37], [0.595, 0, 0.175, 0], [0, 0, 0, 0.09], [0, 0.17, 0.085, 0.17], [0.125, 0.17, 0.165, 0.13], [0.205, 0.085, 0.27, 0.085], [0.46, 0.085, 0.46, 0.32], [0.46, 0.585, 0.07, 0.62]]],
  6: [SIX, oval(0.32, 0.312, 0.168, 0.243)],
  7: [[[0.07, 0.985], [0.615, 0.985], [0.615, 0.95], [0.3, 0], [0.2, 0], [0.47, 0.845], [0.17, 0.845], [0.08, 0.845, 0.035, 0.755], [0, 0.77]]],
  8: [[[0.3, 1], [0.57, 1, 0.57, 0.775], [0.57, 0.635, 0.405, 0.55], [0.59, 0.44, 0.59, 0.255], [0.59, 0, 0.3, 0], [0, 0, 0, 0.24], [0, 0.4, 0.165, 0.51], [0.025, 0.615, 0.025, 0.765], [0.025, 1, 0.3, 1]],
    [[0.3, 0.935], [0.44, 0.935, 0.44, 0.785], [0.44, 0.685, 0.315, 0.62], [0.15, 0.71, 0.15, 0.805], [0.15, 0.935, 0.3, 0.935]],
    [[0.24, 0.45], [0.455, 0.34, 0.455, 0.21], [0.455, 0.065, 0.305, 0.065], [0.125, 0.065, 0.125, 0.275], [0.125, 0.38, 0.24, 0.45]]],
  9: [turned(SIX), oval(0.32, 0.688, 0.168, 0.243)],
};
const LEFT = { 0: 0.035, 1: 0.16, 2: 0.045, 3: 0.06, 4: 0.018, 5: 0.05, 6: 0.04, 7: 0.03, 8: 0.075, 9: 0.03 };   // air to the left of each
const flat = (path) => path.flatMap((p, i) => {
  if (p.length === 2) return [p];
  const a = path[i - 1].slice(-2);
  return Array.from({ length: 9 }, (_, k) => { const t = (k + 1) / 9, u = 1 - t; return [u * u * a[0] + 2 * u * t * p[0] + t * t * p[2], u * u * a[1] + 2 * u * t * p[1] + t * t * p[3]]; });
});
/** A number h tall, its ink centred on 0, 0. squeeze narrows it; pitch is from one figure to the next, in heights. */
function number(n, h, { squeeze = 1, pitch = 0.67 } = {}) {
  const pieces = [...String(n)].map((c, i) => { const [outer, ...holes] = DIGITS[c].map(p => flat(p).map(([x, y]) => [(i * pitch + LEFT[c] + x) * squeeze * h, (y - 0.5) * h])); return { outer, holes }; });
  const xs = pieces.flatMap(p => p.outer.map(q => q[0])), mid = (Math.min(...xs) + Math.max(...xs)) / 2;
  return moved(pieces, ([x, y]) => [x - mid, y]);
}
const moved = (pieces, f) => pieces.map(({ outer, holes }) => ({ outer: outer.map(f), holes: holes.map(q => q.map(f)) }));
/** Stands pieces on a circle round (cx, cy), tops outward, or to the centre. */
function onRing(pieces, cx, cy, r, deg, inward) {
  const a = deg * DEG, c = Math.cos(a), s = Math.sin(a), k = inward ? -1 : 1;
  return moved(pieces, ([u, v]) => [cx + r * s + k * (u * c + v * s), cy + r * c + k * (-u * s + v * c)]);
}
const inwards = (deg) => deg > 90.5 && deg < 269.5;     // the lower half reads from the other side [R]

// ---------------------------------------------------------------------------------------------------------------- print
// One plan of the whole dial. Red channel: black ink; green: red ink. The shader lays them over the metal.
const BLACK = '#ff0000', RED = '#00ff00';
function bar(x, cx, cy, deg, r0, r1, w) {
  const a = deg * DEG, s = Math.sin(a), c = Math.cos(a), h = w / 2, P = (r, e) => [cx + r * s + e * c, cy + r * c - e * s];
  x.beginPath();
  [P(r0, -h), P(r1, -h), P(r1, h), P(r0, h)].forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
  x.closePath(); x.fill();
}
/** Fills pieces in an ink; fat: how much wider the ink makes every stroke. */
function ink(x, colour, pieces, fat = 0) {
  x.fillStyle = colour; markPath(x, pieces); x.fill('evenodd');
  if (fat) { x.strokeStyle = colour; x.lineWidth = fat; x.lineJoin = 'round'; x.stroke(); }
}
function spot(x, cx, cy, r) { x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); }

export function paintPlan(x) {
  x.fillStyle = '#000000'; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);

  // The chronograph's track: a stroke each second, three short ones between. Under the applied markers only the short one shows, the
  // lume dots take the place of 0, 15, 30 and 45, and SWISS MADE that of 28.5 to 31.5 [R].
  x.fillStyle = BLACK;
  for (let i = 0; i < 240; i++) {
    const deg = i * 1.5, off = Math.abs(((deg + 45) % 90) - 45);
    if (off < 2 || Math.abs(deg - 180) < 9.5) continue;
    if (i % 4 === 0 && i % 20 !== 0) bar(x, 0, 0, deg, ...D.trackMajor, 0.138); else bar(x, 0, 0, deg, ...D.trackMinor, 0.112);   // widths [R] kept here:
  }
  for (const deg of [0, 90, 180, 270]) { const p = polar(D.dotR, deg); spot(x, p[0], p[1], D.dot); }     // black; the lume on top leaves a ring
  ink(x, BLACK, ring('SWISS', 0.37, 14.31, 185.95, { inward: true, fit: 1.72 }), 0.018);
  ink(x, BLACK, ring('MADE', 0.37, 14.31, 174.05, { inward: true, fit: 1.76 }), 0.018);
  ink(x, BLACK, placeMark(WORD, D.word.w, D.word.x, D.word.y));

  // The pulsometer.
  x.strokeStyle = BLACK; x.lineWidth = PULSE.line; x.beginPath(); x.arc(0, 0, D.flangeLineR, 0, TAU); x.stroke();
  for (const n of [200, 160, 140, 120, 100, 90, 80, 70, 60, 50, 45, 40, 38, 36, 34, 32]) {
    const deg = pulseDeg(n);
    ink(x, BLACK, onRing(number(n, FIG.pulse.h), 0, 0, FIG.pulse.r, deg, inwards(deg)));
    bar(x, 0, 0, deg, D.flangeLineR, PULSE.tick, 0.11);
  }
  for (const n of [180, 130, 110, 95, 85, 75, 65, 59, 58, 57, 56, 55, 54, 53, 52, 51, 49, 48, 47, 46, 44, 43, 42, 41, 39, 37, 35, 33, 31]) bar(x, 0, 0, pulseDeg(n), ...PULSE.mark, n < 40 ? PULSE.thick : PULSE.thin);
  const feet = PULSE.mark[0] - 0.02;
  ink(x, BLACK, ring('FOR', 0.71, feet, 12.42, { squeeze: 0.95 }), 0.022);
  ink(x, BLACK, onRing(number(30, FIG.pulse.h), 0, 0, FIG.pulse.r, 19.11));
  ink(x, BLACK, ring('PULSATIONS', 0.71, feet, 33.42, { squeeze: 0.95 }), 0.022);
  ink(x, RED, [{ outer: [[-0.3, PULSE.mark[1]], [0, PULSE.mark[0] - 0.05], [0.3, PULSE.mark[1]]], holes: [] }]);

  // The sub-dials: 60 seconds at 9, 30 minutes at 3. The stroke over the red 60 and 30 is red too: the maker's picture hides both
  // under hands, aBlogtoWatch's close-ups of the bracelet watch show them [P].
  for (const [cx, count, figures] of [[-D.sub.x, 60, [60, 10, 20, 30, 40, 50]], [D.sub.x, 30, [30, 5, 10, 15, 20, 25]]]) {
    for (let i = 0; i < count; i++) { x.fillStyle = i ? BLACK : RED; bar(x, cx, D.sub.y, i * 360 / count, ...(i % 5 ? SUB.minor : SUB.major)); }
    figures.forEach((n, i) => ink(x, i ? BLACK : RED, onRing(number(n, FIG.sub.h, { squeeze: 1.06, pitch: 0.69 }), cx, D.sub.y, FIG.sub.r, i * 60, inwards(i * 60)), 0.004));
  }

  // The date: 31 in red, odd numbers, dots for the even days; tall narrow figures.
  for (let n = 1; n <= 31; n++) {
    const deg = (n % 31) * 360 / 31, colour = n === 31 ? RED : BLACK;
    if (n % 2 === 0) { const p = polar(FIG.date.r, deg); x.fillStyle = BLACK; spot(x, p[0], D.moon.y + p[1], FIG.date.dot); continue; }
    ink(x, colour, onRing(number(n, FIG.date.h - 0.03, { squeeze: 0.6 }), 0, D.moon.y, FIG.date.r, deg, inwards(deg)), 0.03);
  }
  ink(x, BLACK, line('AUTOMATIQUE', 0.42, 0.03, -10.045, { fit: 4.68 }), 0.016);
}

// ---------------------------------------------------------------------------------------------------------------- the discs' pictures
const css = (hex) => `#${hex.toString(16).padStart(6, '0')}`;
const DISC = { w: 3.5, h: 2.2, px: 1024 };           // one word's part of its disc
/** A day or a month: 1 mm tall capitals, narrow, in the blue-grey of the maker's picture [R]. */
function paintWord(x, word) {
  x.fillStyle = '#e6e8e8'; x.fillRect(-DISC.w / 2, -DISC.w / 2, DISC.w, DISC.w);
  ink(x, css(COL.printBlue), line(word, 0.98, 0, -0.55, { squeeze: 0.765 }), 0.018);
}
const SKY_R = 3.95, SKY_HALF = 4;
// [R] the stars on the maker's picture, which shows the moon 5.5 degrees past the middle: x, y from the dial's middle, how wide
const STARS = [[-2.08, -5.59, 0.4], [-1.78, -4.86, 0.27], [1.89, -5.28, 0.26], [3.16, -6.44, 0.26], [-2.17, -6.12, 0.26], [2.62, -6.01, 0.25], [2.29, -6.27, 0.36], [-2.66, -6.44, 0.3], [-1.57, -6.38, 0.26]];
const DOTS = [[1.71, -5.06, 0.093], [1.96, -5.52, 0.089], [-1, -4.56, 0.088], [-1.83, -5.32, 0.085], [-2.13, -5.13, 0.085], [-1.27, -4.75, 0.085], [-1.64, -5.95, 0.083], [-2.56, -6.02, 0.079], [-2.49, -5.44, 0.078], [1.65, -5.86, 0.075], [-3.26, -6.45, 0.072], [-1.47, -5.05, 0.047], [-3.02, -6.46, 0.045], [-3.05, -6.36, 0.045], [-3.19, -6.31, 0.043], [-2.99, -6.19, 0.043], [-2.85, -5.85, 0.043], [1.82, -5.74, 0.043], [-2.83, -5.65, 0.043], [-3.1, -6.03, 0.041], [-2.83, -6.01, 0.041], [-0.52, -4.33, 0.041], [-3.47, -6.94, 0.038], [-1.47, -5.48, 0.038], [2.24, -5.1, 0.038], [-2.95, -6.07, 0.036], [-2.98, -5.88, 0.036], [-3.28, -6.58, 0.033], [-1.36, -6.28, 0.033], [-1.29, -5.13, 0.033], [0.1, -4.34, 0.033], [-2.91, -6.28, 0.03], [-3.2, -6.18, 0.03]];
/** The whole disc, both halves alike. The humps hide the strip between the two moons on the maker's picture: its dots are [E]. */
function paintSky(x) {
  x.fillStyle = css(COL.sky); x.fillRect(-SKY_HALF, -SKY_HALF, 2 * SKY_HALF, 2 * SKY_HALF);
  const back = 5.5 * DEG, r = rng(759), more = [];
  while (more.length < 46) { const a = (r() - 0.5) * 44 * DEG, q = 0.9 + 2.75 * r(); more.push([q * Math.cos(a), q * Math.sin(a), 0.03 + 0.055 * r() ** 2]); }
  x.fillStyle = '#d5dade';
  for (const half of [0, Math.PI]) {
    const put = (px, py, turn) => { const a = half + turn, c = Math.cos(a), s = Math.sin(a); return [px * c - py * s, px * s + py * c]; };
    for (const [px, py, w] of STARS) {
      const [cx, cy] = put(px, py - D.moon.y, back); x.beginPath();
      for (let k = 0; k < 10; k++) { const a = half + back + k * Math.PI / 5, q = (k % 2 ? 0.42 : 1) * w / 2; const X = cx - q * Math.sin(a), Y = cy + q * Math.cos(a); if (k) x.lineTo(X, Y); else x.moveTo(X, Y); }
      x.closePath(); x.fill();
    }
    for (const [px, py, w] of DOTS) spot(x, ...put(px, py - D.moon.y, back), w / 2);
    for (const [px, py, w] of more) spot(x, ...put(px, py, 0), w / 2);
  }
}

// ---------------------------------------------------------------------------------------------------------------- the metal, as shaders
// What falls on a matt white dial by day in the studio and in the display case. [E], then checked: in renders of both lights the bare
// field comes out within 3 of 255 of the tone asked for. On the wrist it is set by eye, a little under it.
const DAY = { studio: 1.62, case: 1.1, wrist: 1.2 };
const onWrist = (scene) => scene.children.some(o => o.name === 'wrist');
const FIELD = 0, AZURE = 1, MATT = 2, FLANGE = 3, EDGE = 4, SILVER_MOON = 5;       // what a piece of the dial is (vZone.w)
const rgb = (hex) => `vec3( ${[hex >> 16, hex >> 8 & 255, hex & 255].map(v => (v / 255).toFixed(4)).join(', ')} )`;

const VARY = 'varying vec2 vAt; varying vec3 vOwn; varying vec4 vZone; varying vec3 vAxisX; varying vec3 vAxisY; varying vec3 vEye;\n';
const LIGHT = `
  // The light that has to leave a surface for the screen to show the grey or colour c: sRGB undone, then three's Neutral tone curve.
  vec3 sent( vec3 c ) {
    c = mix( c / 12.92, pow( ( c + 0.055 ) / 1.055, vec3( 2.4 ) ), step( 0.04045, c ) );
    float top = max( c.r, max( c.g, c.b ) );
    if ( top > 0.76 ) {
      float seen = min( top, 0.93 ), peak = 0.0576 / ( 1.0 - seen ) + 0.52, grey = 1.0 - 1.0 / ( 0.15 * ( peak - seen ) + 1.0 );
      c = max( ( c * seen / top - seen * grey ) / ( 1.0 - grey ), 0.0 ) * peak / seen;
    }
    float low = min( c.r, min( c.g, c.b ) );
    return c + ( low < 0.04 ? sqrt( max( low, 0.0 ) / 6.25 ) - low : 0.04 );
  }
  // Three lamps that stand still while the watch turns: upper left, right, below. half_: the way half between a lamp and the eye.
  vec3 local( vec3 d ) { return vec3( dot( d, vAxisX ), dot( d, vAxisY ), dot( d, cross( vAxisX, vAxisY ) ) ); }
  vec3 half_( vec3 eye, vec3 lamp ) { return normalize( eye + local( normalize( lamp ) ) ); }
  const vec3 LAMP_A = vec3( -0.42, 0.78, 0.5 ), LAMP_B = vec3( 0.88, 0.16, 0.5 ), LAMP_C = vec3( 0.2, -0.8, 0.6 );
  // How square a direction in the dial lies to the way of the light, -1 to 1.
  float along( vec3 h, vec2 way ) { return dot( h.xy, way ) / max( length( h.xy ), 0.1 ); }
  float across( vec3 h, vec2 way, float k ) { float q = along( h, way ); return pow( max( 1e-4, 1.0 - q * q ), k ); }
  // The brushing: strokes as wide at the edge as in the middle (their number doubles outward), each a mm or more long.
  float chance( vec2 p ) { p = fract( p * vec2( 0.1031, 0.1030 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x * 43.7 ); }
  float sand( vec2 g ) {
    vec2 i = floor( g ), f = smoothstep( 0.0, 1.0, g - i );
    return mix( mix( chance( i ), chance( i + vec2( 1.0, 0.0 ) ), f.x ), mix( chance( i + vec2( 0.0, 1.0 ) ), chance( i + 1.0 ), f.x ), f.y ) - 0.5;
  }
  float stroke( float id, float level, float far, float longer ) {
    float s = far / longer + 7.0 * chance( vec2( id, level * 31.0 + longer ) ), i = floor( s );
    return mix( chance( vec2( id + 0.5, i + level * 57.0 ) ), chance( vec2( id + 0.5, i + 1.0 + level * 57.0 ) ), smoothstep( 0.0, 1.0, s - i ) ) - 0.5;
  }
  float strokes( float turn, float far, float wide, float longer, float dots ) {
    float level = log2( max( far, 0.4 ) * 6.2832 / wide ), low = floor( level ), up = level - low, sum = 0.0;
    for ( int u = 0; u < 2; u ++ ) {
      float at = low + float( u ), n = floor( exp2( at ) + 0.5 ), p = turn * n, i = floor( p );
      sum += mix( stroke( mod( i, n ), at, far, longer ), stroke( mod( i + 1.0, n ), at, far, longer ), smoothstep( 0.0, 1.0, p - i ) ) * ( u == 0 ? 1.0 - up : up );
    }
    return sum * ( 1.0 - smoothstep( 0.45, 1.3, dots / wide ) );
  }`;
// The tone of each kind of silver at a point, 0 to 1 on screen.
const SILVER = `
  float silver( vec2 at, vec3 eye, float dots ) {
    vec3 a = half_( eye, LAMP_A ), b = half_( eye, LAMP_B ), c = half_( eye, LAMP_C );
    vec2 from = at - vZone.xy; float far = length( from ); vec2 ray = from / max( far, 1e-3 );
    vec2 top = normalize( local( normalize( LAMP_A ) ).xy );        // where the light comes from, for shade in the recesses
    float kind = vZone.w, tone;
    if ( kind < 0.5 ) {                                             // the field: rays from the middle, three pale fans
      float turn = atan( ray.y, ray.x ) / 6.2832 + 0.5;
      float brush = 0.95 * strokes( turn, far, 0.035, 1.1, dots ) + 0.6 * strokes( turn, far, 0.075, 1.9, dots ) + 0.2 * strokes( turn, far, 0.24, 5.0, dots );
      vec2 way = normalize( ray + vec2( - ray.y, ray.x ) * brush * 0.07 );
      float fan = 0.5 * across( a, way, 6.0 ) + 0.34 * across( b, way, 14.0 ) + 0.26 * across( c, way, 9.0 );
      tone = 0.85 + 0.115 * fan + 0.07 * brush - 0.022 * smoothstep( 5.0, 14.6, far );
    } else if ( kind < 1.5 || ( kind > 2.5 && kind < 3.5 ) ) {      // concentric grooves: light along the way to the lamp, not across it
      float w = dots / ${GROOVE.toFixed(3)}, wave = sin( 6.28318 * far / ${GROOVE.toFixed(3)} ), fine = ( wave - 0.45 * ( wave * wave - 0.5 ) ) * ( w < 0.02 ? 1.0 : sin( 3.14159 * w ) / ( 3.14159 * w ) ) * ( 1.0 - smoothstep( 0.45, 0.75, w ) );
      float la = along( a, ray ), lb = along( b, ray ), lc = along( c, ray );
      tone = ( kind < 1.5 ? 0.81 : 0.80 ) + 0.085 * pow( abs( la ), 3.0 ) + 0.038 * pow( abs( lb ), 4.0 ) + 0.038 * pow( abs( lc ), 4.0 );
      tone += fine * ( 0.03 + 0.105 * abs( 0.75 * la - 0.3 * lb + 0.3 * lc ) );
    } else if ( kind < 2.5 ) {                                      // the date ring: matt, a fine sandy grain
      vec2 askew = vec2( 0.8 * at.x - 0.6 * at.y, 0.6 * at.x + 0.8 * at.y );
      float grain = 0.6 * sand( at / 0.031 ) + 0.5 * sand( askew / 0.047 ) + 0.4 * sand( askew.yx / 0.021 );
      tone = 0.862 + 0.03 * a.y * a.y + 0.05 * grain * ( 1.0 - smoothstep( 0.014, 0.045, dots ) );
    } else if ( kind < 4.5 ) {                                      // steps and walls: pale where they face the light, grey where not
      float lit = dot( vOwn.xy, top );
      tone = 0.70 + 0.27 * lit + 0.1 * vOwn.z;
    } else {                                                        // the moon: polished, a little hollow, straight brushing
      vec2 q = from / vZone.z;
      float line_ = strokes( 0.5 + from.y / 9.0, 1.4324, 0.045, 1.0, dots );
      tone = 0.76 + 0.20 * dot( q, normalize( a.xy + 0.5 * b.xy ) ) + 0.05 * line_ + 0.10 * smoothstep( 0.965, 0.985, length( q ) );
    }
    // A recess lies in the shade of its own upper edge.
    if ( kind > 0.5 && kind < 2.5 && vZone.z > 0.0 ) {
      float deep = kind > 1.5 ? 0.42 : 0.16;
      tone *= 1.0 - ( kind > 1.5 ? 0.16 : 0.13 ) * smoothstep( vZone.z - deep, vZone.z, far ) * max( 0.0, dot( ray, top ) );
    }
    return tone * mix( 0.84, 1.0, smoothstep( 0.08, 0.6, eye.z ) );   // edge-on it dulls
  }`;

/** A dial material: `body` sets vec3 seen, the colour the screen should show. warn: told of a shader that has changed under us. */
function shown(base, map, body, name, warn) {
  const m = base.clone(), day = { value: DAY.studio }, texels = map.image.width;
  m.map = map; m.color.setHex(0xffffff); m.metalness = 0; m.roughness = 1;      // only as a measure of the light that falls on it
  m.shadowSide = THREE.DoubleSide;
  m.onBeforeRender = (_, scene) => { day.value = !m.envMap ? DAY.studio : onWrist(scene) ? DAY.wrist : DAY.case; };
  m.onBeforeCompile = (s) => {
    s.uniforms.uDay = day;
    const put = (where, chunk, text) => { if (!s[where].includes(chunk)) warn(`dial: three.js no longer has ${chunk}`); else s[where] = s[where].replace(chunk, text); };
    put('vertexShader', '#include <common>', `#include <common>\nattribute vec4 zone;\n${VARY}`);
    put('vertexShader', '#include <begin_vertex>', `#include <begin_vertex>
      vAt = position.xy; vOwn = normal; vZone = zone;
      vAxisX = normalize( ( modelMatrix * vec4( 1.0, 0.0, 0.0, 0.0 ) ).xyz ); vAxisY = normalize( ( modelMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );
      vEye = cameraPosition - ( modelMatrix * vec4( 0.0, 0.0, ${D.dialZ.toFixed(2)}, 1.0 ) ).xyz;`);
    put('fragmentShader', '#include <common>', `#include <common>\nuniform float uDay;\n${VARY}${LIGHT}\n${SILVER}`);
    put('fragmentShader', '#include <map_fragment>', '');
    put('fragmentShader', '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n\tnormal = normalize( ( viewMatrix * vec4( cross( vAxisX, vAxisY ), 0.0 ) ).xyz );');
    put('fragmentShader', '#include <opaque_fragment>', `{
        vec3 eye = local( normalize( vEye ) ), seen;
        float dots = max( 1e-4, length( fwidth( vAt ) ) * 0.7071 );      // mm to a screen dot
        ${body(texels)}
        float lit = dot( totalDiffuse, vec3( 0.2126, 0.7152, 0.0722 ) ) / uDay;
        lit *= 1.0 + 0.3 * ( 1.0 - min( lit, 1.0 ) );                      // a shadow on a pale dial is filled by the dial itself
        outgoingLight = sent( clamp( seen, 0.0, 0.97 ) ) * min( lit, 1.08 );
      }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `jlc chronograph calendar dial ${name} ${texels}`;
  return m;
}
const METAL = (texels) => `
        vec2 plan = texture2D( map, vMapUv, - 0.6 ).rg;
        float close = max( 1.0, 0.9 / ( dots * ${(texels / (2 * HALF)).toFixed(3)} ) );    // from close by the edge of the ink is drawn sharp again
        plan = clamp( ( plan - 0.5 ) * close + 0.5, 0.0, 1.0 );
        seen = silver( vAt, eye, dots ) * vec3( 0.996, 1.0, 1.0 );
        seen = mix( mix( seen, ${rgb(COL.print)}, plan.r ), ${rgb(COL.printRed)}, plan.g );`;
const PAPER = () => `
        seen = texture2D( map, vMapUv, - 0.5 ).rgb;
        seen *= 1.0 - 0.16 * smoothstep( vZone.y, vZone.y + 0.55, vAt.y );      // the frame's shade on the disc`;
const NIGHT_SKY = () => `
        vec3 a = half_( eye, LAMP_A ), b = half_( eye, LAMP_B ); vec2 q = vAt / ${SKY_R.toFixed(2)};
        seen = texture2D( map, vMapUv, - 0.5 ).rgb * ( 1.0 + 0.55 * dot( q, a.xy ) + 0.3 * dot( q, b.xy ) );`;

// ---------------------------------------------------------------------------------------------------------------- shapes
/** Marks a piece with what it is, and lays the dial's plan over it. */
function zoned(g, mx, my, r, kind) {
  const p = g.attributes.position, n = p.count, uv = new Float32Array(n * 2), zone = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { uv[i * 2] = 0.5 + p.getX(i) / (2 * HALF); uv[i * 2 + 1] = 0.5 + p.getY(i) / (2 * HALF); zone.set([mx, my, r, kind], i * 4); }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('zone', new THREE.BufferAttribute(zone, 4));
  return g;
}
const v2 = (pts) => pts.map(([x, y]) => new THREE.Vector2(x, y));
const round = (cx, cy, r, n = 160) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(TAU * i / n), cy + r * Math.sin(TAU * i / n)]);
/** A flat plate facing +Z with holes. */
function plate(outline, holes, z) {
  const s = new THREE.Shape(v2(outline)); s.holes = holes.map(h => new THREE.Path(v2(h)));
  return new THREE.ShapeGeometry(s).translate(0, 0, z);
}
/** A strip between two anticlockwise outlines with as many points, a at za, b at zb: outside a body from its foot up, inside an opening from its top down. */
const strip = (a, za, b, zb) => gridGeo(2, a.length, (i, j, o) => { const p = i ? b[j] : a[j]; o[0] = p[0]; o[1] = p[1]; o[2] = i ? zb : za; }, (i, j, o) => { o[0] = j / 9; o[1] = i / 9; }, { closedJ: true, flip: true });
/** A lathed run moved to (x, y). */
const turnedAt = (runs, x, y, segs) => lathe(runs, { segs }).translate(x, y, 0);

/** The moon's window, anticlockwise, from the middle of the date ring: the big arc, a hump, the boss round the hand's post, the other hump. */
function moonWindow() {
  const { r, hump: h, boss, foot } = WINDOW, out = [];
  // Where the boss meets the right hump; where the arc and the hump reach the foot.
  const d = Math.hypot(h.x, h.y), a = (boss * boss - h.r * h.r + d * d) / (2 * d), k = Math.sqrt(boss * boss - a * a);
  const R1 = [(a * h.x - k * h.y) / d, (a * h.y + k * h.x) / d], R0 = [Math.sqrt(r * r - foot * foot), foot], H0 = [h.x + Math.sqrt(h.r ** 2 - (foot - h.y) ** 2), foot];
  const mir = ([x, y]) => [-x, y], end = (H0[0] + R0[0]) / 2, e = (R0[0] - H0[0]) / 2;
  const go = (cx, cy, q, p0, p1, dir, n) => {
    const a0 = Math.atan2(p0[1] - cy, p0[0] - cx); let da = Math.atan2(p1[1] - cy, p1[0] - cx) - a0;
    while (da * dir < 0) da += dir * TAU;
    for (let i = 0; i < n; i++) { const a = a0 + da * i / n; out.push([cx + q * Math.cos(a), cy + q * Math.sin(a)]); }
  };
  go(0, 0, r, R0, mir(R0), 1, 90); go(-end, foot, e, mir(R0), mir(H0), 1, 8); go(-h.x, h.y, h.r, mir(H0), mir(R1), -1, 40);
  go(0, 0, boss, mir(R1), R1, -1, 16); go(h.x, h.y, h.r, R1, H0, -1, 40); go(end, foot, e, H0, R0, 1, 8);
  return out.map(([x, y]) => [x, y + D.moon.y]);
}

function buildPlate() {
  const list = [], put = (g, ...zone) => list.push(zoned(g, ...zone)), { sub, moon, windows: w } = D;
  const lip = 0.035;                                 // [E] the rounded lip and slope of a step: the fine pale line round each sub-dial
  const gap = [[w.x0 + 0.12, w.y0 + 0.12], [w.x1 - 0.12, w.y0 + 0.12], [w.x1 - 0.12, w.y1 - 0.12], [w.x0 + 0.12, w.y1 - 0.12]];
  const wells = [[-sub.x, sub.y, sub.r, Z.sub], [sub.x, sub.y, sub.r, Z.sub], [0, moon.y, moon.r, Z.date]];
  put(plate(round(0, 0, D.dialR + 0.12, 256), [...wells.map(([x, y, r]) => round(x, y, r + lip, 192)), gap], D.dialZ), 0, 0, 0, FIELD);
  for (const [x, y, r, z] of wells) put(turnedAt([[[r - lip, z - 0.01], [r - lip * 0.7, z + 0.02], [r - lip * 0.2, D.dialZ - 0.03], [r + lip * 0.3, D.dialZ - 0.008], [r + lip, D.dialZ]].reverse()], x, y, 192), x, y, 0, EDGE);
  for (const s of [-1, 1]) put(flatRing(0, sub.r, Z.sub, { segs: 128 }).translate(s * sub.x, sub.y, 0), s * sub.x, sub.y, sub.r, AZURE);
  // The date ring, and inside it the grooved plate with the moon's window, a hair higher.
  const rim = moon.ringR, hole = moonWindow();
  put(flatRing(rim - 0.1, moon.r, Z.date, { segs: 192 }).translate(0, moon.y, 0), 0, moon.y, moon.r, MATT);
  put(turnedAt([[[rim + 0.012, Z.date - 0.01], [rim, Z.plate - 0.01], [rim - 0.012, Z.plate]]], 0, moon.y, 192), 0, moon.y, 0, EDGE);
  put(plate(round(0, moon.y, rim - 0.012, 192), [hole], Z.plate), 0, moon.y, 0, AZURE);
  put(strip(hole, Z.plate, hole, Z.sky - 0.01), 0, moon.y, 0, EDGE);
  // The flange: a small bright step up from the field, then a shallow cone that runs on under the wall inside the bezel.
  put(lathe([[[D.dialR, D.dialZ - 0.02], [D.dialR + 0.01, D.flangeZ0 - 0.02], [D.flangeR0, D.flangeZ0]].reverse()], { segs: 256 }), 0, 0, 0, EDGE);
  put(lathe([[[HALF - 0.07, D.flangeZ1], [D.flangeR1 + 0.02, D.flangeZ1], [D.flangeR1, D.flangeZ1], [(D.flangeR0 + D.flangeR1) / 2, (D.flangeZ0 + D.flangeZ1) / 2], [D.flangeR0, D.flangeZ0]]], { segs: 256 }), 0, 0, 0, FLANGE);
  return merge(list);
}

/** The frame round both windows: { top, cuts, inner }: its broad flat, its polished edges, and the silvered inner frame round each opening. */
function buildFrame() {
  const w = D.windows, cuts = [], inner = [], box = (x0, y0, x1, y1, r) => roundPoly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], r, 6);
  const EDGE_W = 0.045, out = (d) => box(w.x0 + d, w.y0 + d, w.x1 - d, w.y1 - d, Math.max(0.02, 0.07 - d));
  cuts.push(strip(out(0), D.dialZ - 0.03, out(0), Z.frame - EDGE_W), strip(out(0), Z.frame - EDGE_W, out(EDGE_W), Z.frame));
  const holes = [];
  for (const [a, b] of w.in) {
    const o = (d, r) => box(a + d, w.iy0 + d, b - d, w.iy1 - d, r);
    holes.push(o(-0.03, 0.05));
    // Down a bevel, a short wall, then a second, inner frame sloping to the rounded opening over the disc [R].
    cuts.push(strip(o(-0.03, 0.05), Z.frame, o(0.02, 0.05), Z.frame - 0.05), strip(o(0.02, 0.05), Z.frame - 0.05, o(0.03, 0.05), D.dialZ - 0.02));
    inner.push(strip(o(0.03, 0.05), D.dialZ - 0.02, o(0.13, 0.12), D.dialZ - 0.05), strip(o(0.13, 0.12), D.dialZ - 0.05, o(INNER.inset, INNER.r), D.dialZ - 0.14), strip(o(INNER.inset, INNER.r), D.dialZ - 0.14, o(INNER.inset + 0.01, INNER.r), Z.disc - 0.02));
  }
  const top = plate(out(EDGE_W), holes, Z.frame), p = top.attributes.position, uv = top.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 9, p.getY(i) / 9);
  return { top, cuts: merge(cuts), inner: zoned(merge(inner), 0, 0, 0, EDGE) };
}

// ---------------------------------------------------------------------------------------------------------------- build
export function buildDial({ M, F, renderer, report }) {
  const group = new THREE.Group(), warn = (t) => { if (!report.warnings.includes(t)) report.warnings.push(t); };
  const add = (g, mat, name, to = group) => { const o = new THREE.Mesh(g, mat); o.name = name; o.receiveShadow = true; to.add(o); return o; };
  const picture = (size, half) => {
    // Drawn in software: a large canvas on the graphics card can come out blank (see the Portugieser's dial).
    const made = mmCanvas(size, half), c = document.createElement('canvas'); c.width = c.height = size;
    const x = c.getContext('2d', { willReadFrequently: true }); x.setTransform(made.k, 0, 0, -made.k, size / 2, size / 2);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = M.maxAniso || 8;    // colours are read as the screen shows them
    return { x, t };
  };

  const plan = picture(Math.min(4096, renderer.capabilities.maxTextureSize), HALF);
  paintPlan(plan.x);
  const metal = shown(F.dial, plan.t, METAL, 'metal', warn);
  add(buildPlate(), metal, 'dial plate and print').castShadow = true;       // its shade on the discs under it

  // Under the moon's window: the sky with its two moons, one turn in two lunations.
  const sky = picture(2048, SKY_HALF), turning = new THREE.Group();
  paintSky(sky.x);
  turning.name = 'moon disc'; turning.position.set(0, D.moon.y, 0); group.add(turning);
  const discUv = (g, half) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, 0.5 + p.getX(i) / (2 * half), 0.5 + p.getY(i) / (2 * half)); return g; };
  const heaven = discUv(zoned(flatRing(0, SKY_R, Z.sky, { segs: 96 }), 0, 0, SKY_R, 0), SKY_HALF);
  add(heaven, shown(F.sky, sky.t, NIGHT_SKY, 'sky', warn), 'sky', turning);
  // The moons share the plate's metal; their plan coordinates point at a bare corner of it.
  const moons = merge([1, -1].map(s => zoned(flatRing(0, MOON.r, Z.moon, { segs: 96, rings: 1 }).translate(0, s * MOON.at, 0), 0, s * MOON.at, MOON.r, SILVER_MOON)));
  moons.attributes.uv.array.fill(0.002);
  add(moons, metal, 'silver moons', turning);

  // The day and the month, each on its own disc.
  const words = D.windows.in.map(([a, b], i) => {
    const pic = picture(DISC.px, DISC.w / 2), cx = (a + b) / 2, cy = (D.windows.iy0 + D.windows.iy1) / 2, g = new THREE.PlaneGeometry(DISC.w, DISC.h).translate(cx, cy, Z.disc);
    zoned(g, 0, D.windows.iy1 - INNER.inset - 0.5, 0, 0);
    const p = g.attributes.position; for (let k = 0; k < p.count; k++) g.attributes.uv.setXY(k, 0.5 + (p.getX(k) - cx) / DISC.w, 0.5 + (p.getY(k) - cy) / DISC.w);
    add(g, shown(F.disc, pic.t, PAPER, 'paper', warn), i ? 'month disc' : 'day disc');
    return { ...pic, shows: null };
  });
  const write = (d, word) => { if (d.shows === word) return; d.shows = word; paintWord(d.x, word); d.t.needsUpdate = true; };

  const { top, cuts, inner } = buildFrame();
  for (const [g, m, name] of [[top, F.bright, 'window frame'], [cuts, F.rhodium, 'window frame edges'], [inner, metal, 'inner window frames']]) add(g, m, name).castShadow = true;

  // The underside, and the dark behind every gap.
  const base = merge([flatRing(0, HALF - 0.12, Z.base, { segs: 96, down: true }), flatRing(0, HALF - 0.12, Z.base + 0.02, { segs: 96 }), lathe([[[HALF - 0.12, Z.base], [HALF - 0.12, D.flangeZ1 - 0.02]]], { segs: 96 })]);
  add(base, F.shadow, 'dial underside');

  // What the calendar shows, also for the lead's check: one object, changed in place.
  const shows = report.calendar = { day: '', month: '', date: 0 };
  const tick = (date) => {
    if (Number.isNaN(date.getTime())) return;        // not a date at all: leave the last day standing
    const c = readCalendar(date);
    write(words[0], c.day); write(words[1], c.month);
    shows.day = c.day; shows.month = c.month; shows.date = c.date;
    turning.rotation.z = -c.moonDeg * DEG;
  };
  tick(new Date());
  return { group, tick };
}
