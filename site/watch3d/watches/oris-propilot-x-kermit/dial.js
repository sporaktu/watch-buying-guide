// The dial: grained green paint, raised white print, the lume blocks, the date window and the disc behind it.
// The print is thin geometry, not a picture, so it stays sharp at any distance and catches the light at its edges. The
// only canvas is the paint's grain. Radii are about the print's own centre on the maker's straight-on picture, found by
// fitting ten of the hour bars: (1461.4, 1840.3), 3 px below the centre dims.js was read from.
// The disc carries plain numerals 1 to 31 and nothing else, the 1st included.
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, merge, rng, roundPoly } from '../../kit/geo.js';
import { polar } from '../../kit/type.js';
import { D } from './dims.js';
import { COL } from './finish.js';
import { capital, dateNumber, oris, pile, raise } from './letters.js';

// NOT IN DIMS: read again on picture A about the fitted centre, opposite marks averaged.
const BAR = { in: D.barIn, out: D.barOut, w: D.barW };
const BLOCK = { in: D.blockIn, out: D.blockOut, w: D.blockW };
const TICK = { in: D.tickIn, out: D.tickOut, w: D.tickW, short: D.tickShort };     // short: the two beside SWISS and MADE
const TWELVE = { x0: 0.13, x1: 0.57, in: 8.74, out: 13.18, cut: 0.24, blockX: 0.75, blockOut: 14.6, blockCut: 0.3 };
const SIX = { in: D.sixIn, out: D.sixOut, dotIn: D.sixDotIn, dotOut: D.sixDotOut, dotW: 0.29 };
const WIN = { y: D.dateY, w: D.dateW, h: D.dateH, frame: D.dateFrame };
const LINE = { y1: D.line1Y, y2: D.line2Y, cap: D.lineCap, pen: 0.117, r: 14.39 };
// Heights, estimated: the dial's plate is thinned to 0.35 so that the disc and its numerals fit above the movement.
const Z = { under: 4.25, bevel: 0.14, disc: 4.19, numeral: 4.212, bar: 0.05, text: 0.04 };
const GRAIN_TILE = 3;      // mm covered by one tile of the grain
const STEP = TAU / 31;

/** The sandy tooth of the paint: soft bumps about 0.025 mm apart, as a tileable normal map. Even noise blurred by a round
 *  brush, so the grain has no direction. */
function grainMap(maxAniso, size = 1024, blur = 2.6) {
  const r = rng(77), m = size - 1, R = 8;
  let h = Float32Array.from({ length: size * size }, () => r() - 0.5);
  const w = Array.from({ length: 2 * R + 1 }, (_, i) => Math.exp(-((i - R) ** 2) / (2 * blur * blur)));
  for (const step of [1, size]) {                     // along the rows, then down the columns
    const o = new Float32Array(size * size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      let v = 0;
      for (let i = -R; i <= R; i++) v += w[i + R] * (step === 1 ? h[y * size + ((x + i) & m)] : h[((y + i) & m) * size + x]);
      o[y * size + x] = v;
    }
    h = o;
  }
  let sum = 0; for (const v of h) sum += v * v;
  const k0 = 1.1 / Math.sqrt(sum / h.length);
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x2 = c.getContext('2d'), img = x2.createImageData(size, size), d = img.data;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (h[y * size + ((x + 1) & m)] - h[y * size + ((x - 1) & m)]) * k0, dy = (h[((y + 1) & m) * size + x] - h[((y - 1) & m) * size + x]) * k0;
    const l = Math.hypot(dx, dy, 1), k = (y * size + x) * 4;
    d[k] = (-dx / l * 0.5 + 0.5) * 255; d[k + 1] = (dy / l * 0.5 + 0.5) * 255; d[k + 2] = (1 / l * 0.5 + 0.5) * 255; d[k + 3] = 255;
  }
  x2.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = maxAniso;
  return t;
}

const rect = (x, y0, y1, w) => [[x - w / 2, y0], [x + w / 2, y0], [x + w / 2, y1], [x - w / 2, y1]];
/** Turn an outline drawn at 12 o'clock to clock angle deg. */
const spin = (p, deg) => { const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG); return p.map(([x, y]) => [x * c + y * s, -x * s + y * c]); };

/** The plate: face with the window cut out, the window's bevelled frame and walls, the rim and the underside. */
function plate() {
  const G = pile(), top = D.dialZ, up = [0, 0, 1], down = [0, 0, -1], n = 200;
  const rim = Array.from({ length: n }, (_, i) => [D.dialR * Math.cos(TAU * i / n), D.dialR * Math.sin(TAU * i / n)]);
  const box = (f) => rect(0, WIN.y - WIN.h / 2 - f, WIN.y + WIN.h / 2 + f, WIN.w + 2 * f), wide = box(WIN.frame), slot = box(0);
  const V = [rim, wide.slice().reverse()].map(c => c.map(p => new THREE.Vector2(...p))), all = [...rim, ...wide.slice().reverse()];
  for (const f of THREE.ShapeUtils.triangulateShape(V[0], [V[1]])) {
    const [a, b, c] = f.map(i => all[i]), ccw = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]) > 0, q = ccw ? [a, b, c] : [a, c, b];
    G.tri(...q.map(p => [[p[0], p[1], top], up]));
    G.tri(...q.reverse().map(p => [[p[0], p[1], Z.under], down]));
  }
  const zb = top - Z.bevel, L = Math.hypot(WIN.frame, Z.bevel);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, a = wide[i], b = wide[j], c = slot[j], d = slot[i];
    const e = Math.hypot(b[0] - a[0], b[1] - a[1]), inX = -(b[1] - a[1]) / e, inY = (b[0] - a[0]) / e;    // towards the opening
    const slope = [inX * Z.bevel / L, inY * Z.bevel / L, WIN.frame / L], wall = [inX, inY, 0];
    G.quad([[...a, top], slope], [[...b, top], slope], [[...c, zb], slope], [[...d, zb], slope]);
    G.quad([[...d, zb], wall], [[...c, zb], wall], [[...c, Z.under], wall], [[...d, Z.under], wall]);
    G.quad([[...a, Z.under], down], [[...d, Z.under], down], [[...c, Z.under], down], [[...b, Z.under], down]);
  }
  for (let i = 0; i < n; i++) {
    const a = rim[i], b = rim[(i + 1) % n], na = [a[0] / D.dialR, a[1] / D.dialR, 0], nb = [b[0] / D.dialR, b[1] / D.dialR, 0];
    G.quad([[...a, Z.under], na], [[...b, Z.under], nb], [[...b, top], nb], [[...a, top], na]);
  }
  const g = G.done(), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / GRAIN_TILE, p.getY(i) / GRAIN_TILE);
  return g;
}

/** Everything printed white that stays dark at night. */
function print() {
  const out = [], z = D.dialZ, mark = (p, deg, r) => out.push(raise([spin(roundPoly(p, r, 3), deg)], z, Z.bar, r * 0.8));
  for (let h = 1; h < 12; h++) if (h !== 6) mark(rect(0, BAR.in, BAR.out, BAR.w), h * 30, 0.07);
  const T = TWELVE;
  for (const s of [1, -1]) mark([[s * T.x0, T.in], [s * T.x1, T.in], [s * T.x1, T.out], [s * T.x0, T.out - T.cut]], 0, 0.06);
  mark(rect(0, SIX.in, SIX.out, BAR.w), 180, 0.07);
  // no tick at 29 and 31 minutes: the date window takes their place
  for (let m = 1; m < 60; m++) if (m % 5 && m !== 29 && m !== 31) mark(rect(0, TICK.in, m === 28 || m === 32 ? TICK.short : TICK.out, TICK.w), m * 6, 0.035);
  for (const letter of oris()) out.push(raise(letter, z, Z.text, 0.04));
  // The two lines: each letter's left and right edge, read off the maker's macro (187.7 px to the mm, middle at 847).
  const K = 187.7, line = (y, list) => { for (const [ch, a, b] of list) out.push(...capital(ch, (b - a) / K, LINE.cap, LINE.pen, z, Z.text, ([x, v]) => [x + ((a + b) / 2 - 847) / K, v + y])); };
  line(LINE.y1, [['P', 414, 495], ['R', 510, 592], ['O', 607, 712], ['P', 733, 816], ['I', 828, 850], ['L', 868, 940], ['O', 948, 1054], ['T', 1060, 1142], ['X', 1186, 1268]]);
  line(LINE.y2, [['5', 600, 677], ['D', 724, 822], ['A', 818, 916], ['Y', 910, 998], ['S', 1005, 1090]]);
  // SWISS and MADE: clock angle and width of each letter, tops towards the middle.
  for (const [ch, deg, w] of [['S', 196.3, 0.44], ['W', 193.8, 0.64], ['I', 191.95, 0.117], ['S', 190.3, 0.44], ['S', 188.1, 0.44], ['M', 171.6, 0.52], ['A', 169.2, 0.5], ['D', 167.0, 0.47], ['E', 165.0, 0.4]]) {
    const [cx, cy] = polar(LINE.r, deg), a = (180 - deg) * DEG, c = Math.cos(a), s = Math.sin(a);
    out.push(...capital(ch, w, LINE.cap, 0.105, z, Z.text, ([x, y]) => [cx + x * c - y * s, cy + x * s + y * c]));
  }
  return merge(out);
}

/** What glows: the ten blocks, the cut-cornered pair at 12 and the small square at 6. All of them are lit on the maker's
 *  night picture; the square is tiny there but clearly green against the dial beside it. */
function blocks() {
  const out = [], z = D.dialZ, mark = (p, deg, r = 0.05) => out.push(raise([spin(roundPoly(p, r, 3), deg)], z, Z.bar, r * 0.8));
  for (let h = 1; h < 12; h++) if (h !== 6) mark(rect(0, BLOCK.in, BLOCK.out, BLOCK.w), h * 30);
  const T = TWELVE;
  for (const s of [1, -1]) mark([[s * T.x0, BLOCK.in], [s * T.blockX, BLOCK.in + T.blockCut], [s * T.blockX, T.blockOut], [s * T.x0, T.blockOut]], 0, 0.06);
  mark(rect(0, SIX.dotIn, SIX.dotOut, SIX.dotW), 180);
  return merge(out);
}

/** The disc: day d stands in the window when the disc is turned by -(d - 1) steps. */
function dateDisc(F) {
  const disc = new THREE.Group();
  disc.name = 'dateDisc';
  const paint = new THREE.MeshStandardMaterial({ color: COL.dateDisc, metalness: 0.1, roughness: 0.6 });
  const sheet = new THREE.RingGeometry(10.2, 14.9, 124, 1);
  sheet.translate(0, 0, Z.disc);
  const days = [];
  for (let d = 1; d <= 31; d++) {
    const a = STEP * (d - 1), c = Math.cos(a), s = Math.sin(a);
    days.push(...dateNumber(d, Z.numeral, ([x, y]) => [x * c - (y + WIN.y) * s, x * s + (y + WIN.y) * c]));
  }
  disc.add(new THREE.Mesh(sheet, paint), new THREE.Mesh(merge(days), F.print));
  return { disc, paint };
}
/** The day in the window, worked out from the disc's angle alone; 0 when the disc stands between two days. */
function dayShown(angle) {
  const steps = -angle / STEP, near = Math.round(steps);
  return Math.abs(steps - near) > 0.02 ? 0 : ((near % 31) + 31) % 31 + 1;
}

export async function buildDial({ M, F, report }) {
  const group = new THREE.Group();
  group.name = 'dial';
  const grain = grainMap(M.maxAniso), paint = F.dial.clone();
  paint.normalMap = grain; paint.normalScale = new THREE.Vector2(0.18, 0.18);
  const { disc, paint: discPaint } = dateDisc(F);
  group.add(new THREE.Mesh(plate(), paint), new THREE.Mesh(print(), F.print), new THREE.Mesh(blocks(), F.lumeDim), disc);
  group.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });

  if (Z.disc <= D.movementTop) report.warnings.push('dial: the date disc runs into the movement');
  if (Z.numeral >= Z.under) report.warnings.push('dial: the date numerals run into the dial');
  if (-WIN.y - WIN.h / 2 - WIN.frame < SIX.out || -WIN.y + WIN.h / 2 + WIN.frame > SIX.dotIn) report.warnings.push('dial: the date window touches the marks at 6');

  let warned = false;
  const tick = (date) => {
    disc.rotation.z = -STEP * (date.getDate() - 1);
    disc.userData.day = dayShown(disc.rotation.z);
    if (disc.userData.day !== date.getDate() && !warned) { warned = true; report.warnings.push(`dial: the window shows ${disc.userData.day} on the ${date.getDate()}`); }
  };
  const dispose = () => { grain.dispose(); paint.dispose(); discPaint.dispose(); };
  return { group, tick, dispose };
}
