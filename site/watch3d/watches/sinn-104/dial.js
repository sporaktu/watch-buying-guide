// The dial of the Sinn 104 St Sa I W: a glossy white plate with its black print, the lume in the indices, the day and the
// date behind their two openings, and the polished wall between dial and crystal, which mirrors the minute track.
// Millimetres; the dial faces +Z, 12 o'clock is +Y. Sizes were read off the maker's front picture and a 6000 px photograph
// straightened on its hour marks (research/watch3d/sinn-104.md); the two scripts are traced (script.js), and the small
// letters and the day and date are drawn here as strokes, because no bundled typeface has their shapes.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, lathe, bevelPlate, roundPoly, merge } from '../../kit/geo.js';
import { polar, onCircle } from '../../kit/type.js';
import { D } from './dims.js';
import { COL, css } from './finish.js';
import { fillScript } from './script.js';

const HALF = 15.3, SIZE = 4096;          // half-extent of the dial canvas, mm, and its pixels
const TRACK = {
  quarter: [14.49, 13.32], minute: [14.49, 12.29], line: 0.1,   // 240 quarter-second ticks, every fourth one longer
  five: [14.43, 13.4], fiveWide: 0.31,
};
const INDEX = { r: [10.7, 13.28], wide: 1.04, line: 0.245 };
const THREE_OCLOCK = { x: [12.22, 13.2], wide: 0.96, line: 0.24 };   // the short index beside the date
const FRAME = { x: [3.31, 11.84], y: 1.365, line: 0.13, divider: 8.53 };
const OPENING = { day: [3.76, 8.24], date: [8.97, 11.5], y: 0.97, r: 0.24, slope: 0.19 };   // slope: the bevel round each
const DISC = { z: D.dialZ - 0.5, day: 6.02, date: 10.24, tall: 1.2, line: 0.145 };         // tall: between stroke middles
const FOOT = { base: 11.54, cap: 0.48, line: 0.078, words: [['Made in', 19.06, 6.82], ['Germany', -7.21, -22.35]] };   // degrees from 6, + to the left
const WALL = { r: 15.08, z1: 9.22 };
const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

// ---------------------------------------------------------------------------------------------
// Stroked letters. A stroke is a list of points [x, y, corner radius]; `c` closes it. Capitals are 1 tall.

const R = 0.24;
const DISC_TYPE = {      // the day and date discs: single-line, square-shouldered
  A: [0.9, [[0, 0], [0.45, 1, 0.02], [0.9, 0]], [[0.16, 0.34], [0.74, 0.34]]],
  D: [0.86, { c: [[0, 0, 0.02], [0.86, 0, 0.32], [0.86, 1, 0.32], [0, 1, 0.02]] }],
  E: [0.76, [[0.76, 1], [0, 1, 0.02], [0, 0, 0.02], [0.76, 0]], [[0, 0.51], [0.68, 0.51]]],
  F: [0.74, [[0.74, 1], [0, 1, 0.02], [0, 0]], [[0, 0.5], [0.66, 0.5]]],
  H: [0.84, [[0, 0], [0, 1]], [[0.84, 0], [0.84, 1]], [[0, 0.51], [0.84, 0.51]]],
  I: [0.01, [[0, 0], [0, 1]]],
  M: [0.98, [[0, 0], [0, 1, 0.01], [0.49, 0.24, 0.02], [0.98, 1, 0.01], [0.98, 0]]],
  N: [0.83, [[0, 0], [0, 1, 0.01], [0.83, 0, 0.01], [0.83, 1]]],
  O: [0.86, { c: [[0, 0, R], [0.86, 0, R], [0.86, 1, R], [0, 1, R]] }],
  R: [0.8, [[0, 0], [0, 1, 0.02], [0.8, 1, R], [0.8, 0.46, R], [0, 0.46]], [[0.44, 0.46], [0.8, 0]]],
  S: [0.84, [[0.84, 0.8], [0.84, 1, 0.19], [0, 1, 0.22], [0, 0.55, 0.22], [0.84, 0.55, 0.22], [0.84, 0, 0.22], [0, 0, 0.19], [0, 0.2]]],
  T: [0.82, [[0, 1], [0.82, 1]], [[0.41, 1], [0.41, 0]]],
  U: [0.86, [[0, 1], [0, 0, 0.26], [0.86, 0, 0.26], [0.86, 1]]],
  W: [1.2, [[0, 1], [0.3, 0, 0.01], [0.6, 0.95, 0.01], [0.9, 0, 0.01], [1.2, 1]]],
  0: [0.86, { c: [[0, 0, R], [0.86, 0, R], [0.86, 1, R], [0, 1, R]] }],
  1: [0.36, [[0, 0.72], [0.34, 1, 0.02], [0.34, 0]]],
  2: [0.84, [[0, 0.76], [0, 1, 0.22], [0.84, 1, 0.22], [0.84, 0.52, 0.22], [0, 0.42, 0.22], [0, 0, 0.02], [0.84, 0]]],
  3: [0.84, [[0, 0.82], [0, 1, 0.19], [0.84, 1, 0.22], [0.84, 0.53, 0.2], [0.26, 0.53]], [[0.6, 0.53], [0.84, 0.53, 0.2], [0.84, 0, 0.22], [0, 0, 0.19], [0, 0.18]]],
  4: [0.88, [[0.64, 0], [0.64, 1, 0.01], [0, 0.27, 0.01], [0.88, 0.27]]],
  5: [0.84, [[0.8, 1], [0, 1, 0.01], [0, 0.52, 0.01], [0.1, 0.6, 0.12], [0.84, 0.6, 0.26], [0.84, 0, 0.28], [0, 0, 0.26], [0, 0.2]]],
  6: [0.84, [[0.8, 0.84], [0.76, 1, 0.16], [0, 1, 0.26], [0, 0, 0.24], [0.84, 0, 0.24], [0.84, 0.58, 0.24], [0, 0.58, 0.2], [0, 0.4]]],
  7: [0.8, [[0, 1], [0.8, 1, 0.02], [0.28, 0]]],
  8: [0.86, { c: [[0.04, 0.53, 0.2], [0.82, 0.53, 0.2], [0.82, 1, 0.2], [0.04, 1, 0.2]] }, { c: [[0, 0, 0.22], [0.86, 0, 0.22], [0.86, 0.53, 0.22], [0, 0.53, 0.22]] }],
  9: [0.84, [[0.04, 0.16], [0.08, 0, 0.16], [0.84, 0, 0.26], [0.84, 1, 0.24], [0, 1, 0.24], [0, 0.42, 0.24], [0.84, 0.42, 0.2], [0.84, 0.6]]],
};

/** Stroke a word on the discs, `tall` between the middles of its top and bottom strokes, centred on (cx, 0). */
function discWord(x, str, cx, { tall, line }) {
  const glyphs = [...str].map(ch => DISC_TYPE[ch]), gap = (str.length > 2 ? 0.31 : 0.3);
  const total = glyphs.reduce((s, g) => s + g[0], 0) + gap * (glyphs.length - 1);
  const k = Math.min(tall, (str.length > 2 ? 4.0 : 2.1) / total);      // WED is set a little narrower, to fit its opening
  x.save();
  x.translate(cx - total * k / 2, -tall / 2);
  x.lineWidth = line; x.lineCap = 'round'; x.lineJoin = 'round';
  let at = 0;
  for (const [w, ...strokes] of glyphs) {
    for (const s of strokes) {
      const closed = !Array.isArray(s), p = (closed ? s.c : s).map(([a, b, r = 0]) => [(at + a) * k, b * tall, r * tall]), n = p.length;
      x.beginPath();
      if (closed) {
        x.moveTo((p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2);
        for (let i = 1; i <= n; i++) { const a = p[i % n], b = p[(i + 1) % n]; x.arcTo(a[0], a[1], b[0], b[1], a[2]); }
        x.closePath();
      } else {
        x.moveTo(p[0][0], p[0][1]);
        for (let i = 1; i < n - 1; i++) x.arcTo(p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], p[i][2]);
        x.lineTo(p[n - 1][0], p[n - 1][1]);
      }
      x.stroke();
    }
    at += w + gap;
  }
  x.restore();
}

// Made in Germany: a light grotesque, drawn as canvas strokes on an em whose capitals are 0.716 tall (Helvetica's widths).
const EM = 0.716, X = 0.52;
const bowl = (x, cx, r = 0.2, ry = X / 2) => { x.moveTo(cx + r, X / 2); x.ellipse(cx, X / 2, r, ry - 0.03, 0, 0, TAU); };
const FOOT_TYPE = {
  M: [0.833, (x) => { x.moveTo(0.12, 0); x.lineTo(0.12, EM); x.lineTo(0.416, 0.03); x.lineTo(0.712, EM); x.lineTo(0.712, 0); }],
  G: [0.778, (x) => { x.ellipse(0.4, EM / 2, 0.3, EM / 2 - 0.02, 0, 40 * DEG, 325 * DEG); x.moveTo(0.42, 0.36); x.lineTo(0.7, 0.36); x.lineTo(0.7, 0.05); }],
  a: [0.556, (x) => {
    x.moveTo(0.09, 0.37); x.bezierCurveTo(0.1, 0.46, 0.18, 0.49, 0.27, 0.49); x.bezierCurveTo(0.4, 0.49, 0.45, 0.44, 0.45, 0.34); x.lineTo(0.45, 0.1);
    x.bezierCurveTo(0.45, 0.05, 0.47, 0.03, 0.52, 0.04);
    x.moveTo(0.45, 0.3); x.bezierCurveTo(0.36, 0.27, 0.07, 0.3, 0.07, 0.14); x.bezierCurveTo(0.07, 0.06, 0.13, 0.02, 0.21, 0.02); x.bezierCurveTo(0.35, 0.02, 0.45, 0.1, 0.45, 0.2);
  }],
  d: [0.556, (x) => { bowl(x, 0.26); x.moveTo(0.46, 0); x.lineTo(0.46, EM); }],
  e: [0.556, (x) => { x.moveTo(0.08, 0.27); x.lineTo(0.48, 0.27); x.bezierCurveTo(0.48, 0.42, 0.4, 0.49, 0.28, 0.49); x.bezierCurveTo(0.14, 0.49, 0.08, 0.38, 0.08, 0.26); x.bezierCurveTo(0.08, 0.12, 0.16, 0.02, 0.29, 0.02); x.bezierCurveTo(0.38, 0.02, 0.45, 0.07, 0.47, 0.16); }],
  r: [0.333, (x) => { x.moveTo(0.1, 0); x.lineTo(0.1, X); x.moveTo(0.1, 0.3); x.bezierCurveTo(0.12, 0.44, 0.2, 0.5, 0.31, 0.48); }],
  n: [0.556, (x) => { x.moveTo(0.1, 0); x.lineTo(0.1, X); x.moveTo(0.1, 0.32); x.bezierCurveTo(0.14, 0.45, 0.21, 0.49, 0.29, 0.49); x.bezierCurveTo(0.41, 0.49, 0.45, 0.42, 0.45, 0.33); x.lineTo(0.45, 0); }],
  m: [0.833, (x) => {
    x.moveTo(0.1, 0); x.lineTo(0.1, X);
    for (const a of [0.1, 0.416]) { x.moveTo(a, 0.34); x.bezierCurveTo(a + 0.03, 0.45, a + 0.1, 0.49, a + 0.17, 0.49); x.bezierCurveTo(a + 0.28, 0.49, a + 0.316, 0.43, a + 0.316, 0.34); x.lineTo(a + 0.316, 0); }
  }],
  i: [0.222, (x) => { x.moveTo(0.11, 0); x.lineTo(0.11, X); x.moveTo(0.11, EM - 0.1); x.lineTo(0.11, EM); }],
  y: [0.5, (x) => { x.moveTo(0.04, X); x.lineTo(0.26, 0.03); x.moveTo(0.46, X); x.lineTo(0.25, -0.06); x.bezierCurveTo(0.21, -0.16, 0.16, -0.19, 0.06, -0.17); }],
  ' ': [0.278, () => {}],
};
const INK = { M: [0.12, 0.712], n: [0.1, 0.45], G: [0.1, 0.7], y: [0.04, 0.46] };       // the ink's own edges, for the end letters

function footLine(x) {
  x.lineCap = 'butt'; x.lineJoin = 'miter'; x.miterLimit = 2;
  for (const [str, d0, d1] of FOOT.words) {
    const chars = [...str], k = FOOT.cap / EM, length = Math.abs(d0 - d1) * DEG * FOOT.base;
    const first = INK[chars[0]][0], end = chars[chars.length - 1], last = FOOT_TYPE[end][0] - INK[end][1];
    const set = chars.reduce((s, ch) => s + FOOT_TYPE[ch][0], 0) - first - last;
    const track = (length / k - set) / (chars.length - 1);
    let at = -first;
    for (const ch of chars) {
      const w = FOOT_TYPE[ch][0], mid = at + w / 2;
      onCircle(x, FOOT.base, 180 + d0 - mid * k / FOOT.base / DEG, () => {
        x.scale(k, k); x.translate(-w / 2, 0);
        x.lineWidth = FOOT.line / k; x.beginPath(); FOOT_TYPE[ch][1](x); x.stroke();
      }, true);
      at += w + track;
    }
  }
}

// ---------------------------------------------------------------------------------------------
// painting

/** A canvas in millimetres drawn in software (a 4096 canvas on the graphics card can come out blank after a large fill). */
function canvas(w, h, x0, y0, k) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.setTransform(k, 0, 0, -k, -x0 * k, h + y0 * k);
  return { c, x };
}
function texture(c, aniso) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  return t;
}
/**
 * The picture's smaller copies, made here and not on the graphics card: the card averages in linear light, where a hair of
 * ink on bright white all but goes, and at the page's size the track, the scripts and the date turned grey. These average the
 * stored values, and `deepen` then darkens what is part ink (a power over the ground's own value; the ground stays as it is).
 * Fills t.mipmaps; called again after a repaint it uses the same canvases.
 */
function smaller(t, ground, deepen = 2.2) {
  const own = t.userData.levels || (t.userData.levels = []), g = parseInt(ground.slice(1, 3), 16);
  const curve = Uint8ClampedArray.from({ length: 256 }, (_, v) => v < g ? g * (v / g) ** deepen : v);
  t.generateMipmaps = false;
  t.mipmaps = [t.image];
  for (let last = t.image, i = 0; last.width > 1 || last.height > 1; i++) {
    const w = Math.max(1, last.width >> 1), h = Math.max(1, last.height >> 1);
    const [plain, inked] = own[i] || (own[i] = [0, 1].map(() => Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d', { willReadFrequently: true })));
    plain.drawImage(last, 0, 0, w, h);
    if (i > 0) {
      const d = plain.getImageData(0, 0, w, h);
      for (let k = 0; k < d.data.length; k++) if (k % 4 < 3) d.data[k] = curve[d.data[k]];
      inked.putImageData(d, 0, 0);
    }
    t.mipmaps.push(i > 0 ? inked.canvas : plain.canvas);
    last = plain.canvas;
  }
  return t;
}
const box = (x, x0, y0, x1, y1) => x.fillRect(x0, y0, x1 - x0, y1 - y0);
/** A rectangular ring `line` wide inside the outer edges, its inner corners a little round, as the print has them. */
function frame(x, x0, y0, x1, y1, line, r = 0.05) {
  x.beginPath(); x.rect(x0, y0, x1 - x0, y1 - y0);
  x.roundRect(x0 + line, y0 + line, x1 - x0 - 2 * line, y1 - y0 - 2 * line, r);
  x.fill('evenodd');
}

function paintDial(aniso) {
  const { c, x } = canvas(SIZE, SIZE, -HALF, -HALF, SIZE / (2 * HALF));
  x.fillStyle = css(COL.dial); box(x, -HALF, -HALF, HALF, HALF);
  x.fillStyle = x.strokeStyle = css(COL.ink);
  x.lineCap = 'round'; x.lineWidth = TRACK.line;
  for (let i = 0; i < 240; i++) {
    if (i % 20 === 0) continue;
    const [a, b] = i % 4 ? TRACK.quarter : TRACK.minute, p = polar(a - TRACK.line / 2, i * 1.5), q = polar(b + TRACK.line / 2, i * 1.5);
    x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); x.stroke();
  }
  for (let h = 0; h < 12; h++) onCircle(x, 0, h * 30, () => {
    box(x, -TRACK.fiveWide / 2, TRACK.five[1], TRACK.fiveWide / 2, TRACK.five[0]);
    if (h !== 3) frame(x, -INDEX.wide / 2, INDEX.r[0], INDEX.wide / 2, INDEX.r[1], INDEX.line);
  });
  const t = THREE_OCLOCK, f = FRAME;
  frame(x, t.x[0], -t.wide / 2, t.x[1], t.wide / 2, t.line);
  frame(x, f.x[0], -f.y, f.divider + f.line / 2, f.y, f.line);
  frame(x, f.divider - f.line / 2, -f.y, f.x[1], f.y, f.line);
  fillScript(x, 'sinn'); fillScript(x, 'automatik');
  footLine(x);
  return smaller(texture(c, aniso), css(COL.dial));
}

/**
 * The day and the date as they show in the openings, repainted when either changes. A STATED TRICK: the soft shade along
 * the top and the left of each opening, which the plate throws on the discs, is painted.
 */
function makeDiscs(aniso) {
  const x0 = OPENING.day[0] - 0.3, x1 = OPENING.date[1] + 0.3, y = OPENING.y + 0.3, k = 1024 / (x1 - x0), h = Math.round(2 * y * k);
  const { c, x } = canvas(1024, h, x0, -y, k), t = texture(c, aniso);
  let shown = '';
  const paint = (day, date) => {
    if (shown === `${day} ${date}`) return;
    shown = `${day} ${date}`;
    x.fillStyle = '#eceef0'; box(x, x0, -y, x1, y);
    x.fillStyle = x.strokeStyle = css(COL.ink);
    discWord(x, DAYS[day], DISC.day, DISC); discWord(x, String(date), DISC.date, DISC);
    for (const [a, b] of [OPENING.day, OPENING.date]) {
      for (const [gx, gy, depth, dark] of [[0, -1, 0.5, 0.3], [1, 0, 0.3, 0.16], [-1, 0, 0.3, 0.16], [0, 1, 0.22, 0.1]]) {
        const sx = gx > 0 ? a : b, sy = gy > 0 ? -OPENING.y : OPENING.y;
        const g = x.createLinearGradient(sx, sy, sx + gx * depth, sy + gy * depth);
        g.addColorStop(0, `rgba(88,94,104,${dark})`); g.addColorStop(0.45, `rgba(88,94,104,${dark * 0.33})`); g.addColorStop(1, 'rgba(88,94,104,0)');
        x.fillStyle = g; box(x, a - 0.2, -y, b + 0.2, y);
      }
    }
    smaller(t, '#eceef0');
    t.needsUpdate = true;
  };
  return { t, paint, x0, x1, y };
}

// ---------------------------------------------------------------------------------------------
// geometry

const rect = (x0, y0, x1, y1, r, steps = 6) => roundPoly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], r, steps);

/** The plate: a disc with the two openings cut out, uv for the dial canvas. */
function plateGeo(holes) {
  const s = new THREE.Shape();
  s.absarc(0, 0, D.dialR, 0, TAU, false);
  for (const h of holes) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(...p)).reverse()));
  const g = new THREE.ShapeGeometry(s, 180), p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / (2 * HALF) + 0.5; uv[i * 2 + 1] = p.getY(i) / (2 * HALF) + 0.5; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.translate(0, 0, D.dialZ);
  return g;
}

/** The sides of an opening: a rounded slope from the outline `top` down to `low`, then the straight wall. */
function openingGeo(top, low) {
  const n = top.length, P = [], I = [], rows = [];
  const zs = [[0, D.dialZ], [0.35, D.dialZ - 0.02], [0.8, D.dialZ - 0.08], [1, D.dialZ - 0.17], [1, DISC.z - 0.02]];
  for (const [u, z] of zs) { rows.push(P.length / 3); for (let i = 0; i < n; i++) P.push(top[i][0] + (low[i][0] - top[i][0]) * u, top[i][1] + (low[i][1] - top[i][1]) * u, z); }
  for (let k = 0; k + 1 < rows.length; k++) for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = rows[k] + i, b = rows[k] + j, e = rows[k + 1] + i, f = rows[k + 1] + j;
    I.push(a, b, f, a, f, e);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(P.filter((_, i) => i % 3 < 2).map(v => v / 9), 2));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}

/** The lume fields: low pads inside the printed frames. */
function lumeGeo() {
  const z = D.dialZ, inset = INDEX.line - 0.01, list = [];
  for (let h = 0; h < 12; h++) {
    if (h === 3) continue;
    const g = bevelPlate(rect(-INDEX.wide / 2 + inset, INDEX.r[0] + inset, INDEX.wide / 2 - inset, INDEX.r[1] - inset, 0.06, 3), z - 0.02, z + 0.045, 0.025);
    g.rotateZ(-h * 30 * DEG);
    list.push(g);
  }
  const t = THREE_OCLOCK, i = t.line - 0.01;
  list.push(bevelPlate(rect(t.x[0] + i, -t.wide / 2 + i, t.x[1] - i, t.wide / 2 - i, 0.06, 3), z - 0.02, z + 0.045, 0.025));
  return merge(list);
}

/**
 * The polished wall. What it shows is worked out, not a room: at each point the eye's ray is turned back off the cylinder
 * and followed down to the dial, whose picture is looked up there. It is lit as the dial is, so that it darkens with it.
 */
function wallMaterial(map) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0, roughness: 0.6, envMapIntensity: 0.62 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.dialMap = { value: map };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; varying vec3 vEye;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position; vEye = (inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; varying vec3 vEye; uniform sampler2D dialMap;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      {
        vec3 n = vec3(-normalize(vAt.xy), 0.0), r = reflect(normalize(vAt - vEye), n);
        float t = (vAt.z - ${D.dialZ.toFixed(3)}) / max(1e-3, -r.z);
        vec2 q = vAt.xy + r.xy * t;
        vec3 seen = texture2D(dialMap, q / ${(2 * HALF).toFixed(3)} + 0.5).rgb;
        float on = (1.0 - smoothstep(${(D.dialR - 0.4).toFixed(2)}, ${D.dialR.toFixed(2)}, length(q))) * step(r.z, -1e-3);
        diffuseColor.rgb = mix(vec3(0.42, 0.42, 0.43), seen * vec3(0.72, 0.71, 0.70), on);
      }`)
      // lit as the dial is: the surface answers the lamps as if it faced up
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  normal = normalize((viewMatrix * vec4(vUp, 0.0)).xyz);')
      .replace('varying vec3 vAt;', 'varying vec3 vAt; varying vec3 vUp;');
    sh.vertexShader = sh.vertexShader.replace('varying vec3 vAt;', 'varying vec3 vAt; varying vec3 vUp;')
      .replace('vAt = position;', 'vAt = position; vUp = normalize(mat3(modelMatrix) * vec3(0.0, 0.0, 1.0));');
  };
  m.customProgramCacheKey = () => 'sinn-104-wall';
  return m;
}

const mesh = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.receiveShadow = true; return m; };

export async function buildDial({ M, F, renderer, report }) {
  const group = new THREE.Group();
  group.name = 'dial';
  const aniso = Math.min(16, renderer ? renderer.capabilities.getMaxAnisotropy() : 8), map = paintDial(aniso);
  const face = F.dial.clone();
  face.map = map;

  const { day, date, y, r, slope } = OPENING;
  const tops = [day, date].map(([a, b]) => rect(a - slope, -y - slope, b + slope, y + slope, 0.1)), lows = [day, date].map(([a, b]) => rect(a, -y, b, y, r));
  group.add(mesh(plateGeo(tops), face, 'dial plate'));
  const edge = F.dial.clone();
  edge.color.set(COL.dial);
  group.add(mesh(merge(tops.map((t, i) => openingGeo(t, lows[i]))), edge, 'dial openings'));
  group.add(mesh(lumeGeo(), F.lume, 'dial lume'));

  const discs = makeDiscs(aniso), wheel = F.wheel.clone();
  wheel.map = discs.t;
  const plane = new THREE.PlaneGeometry(discs.x1 - discs.x0, 2 * discs.y);
  plane.translate((discs.x0 + discs.x1) / 2, 0, DISC.z);
  group.add(mesh(plane, wheel, 'day and date'));
  group.add(mesh(lathe([[[WALL.r, WALL.z1], [WALL.r, D.dialZ - 0.05]]], { segs: 180 }), wallMaterial(map), 'dial wall'));

  const h = FRAME.line / 2, free = [day[0] - slope - FRAME.x[0] - FRAME.line, FRAME.divider - h - day[1] - slope, date[0] - slope - FRAME.divider - h, FRAME.x[1] - FRAME.line - date[1] - slope];
  if (report && Math.min(...free) < 0) report.warnings.push(`dial: the bevel of an opening cuts its printed frame (${free.map(v => v.toFixed(3)).join(', ')})`);
  return {
    group,
    tick: (now) => {
      discs.paint(now.getDay(), now.getDate());
      if (report) report.date = `${DAYS[now.getDay()]} ${now.getDate()}`;
    },
    dispose: () => { map.dispose(); discs.t.dispose(); },
  };
}
