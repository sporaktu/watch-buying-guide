// The turning bezel of the Serica 8315-2: a coin edge of 184 pointed teeth cut off aslant above and below, a thin polished
// rim, one ring of gloss ceramic that slopes up inward, brown for the night half and ivory for the day half, with its print
// engraved and filled, and the thin steel wall beside the crystal. Everything is inside `ring`, which index.js turns.
// Millimetres. Shared sizes are dims.js's. Read off the pictures here: the teeth's section, the numerals' and letters'
// shapes. Estimated: the depth of the engraving. No 12, 0 or 24 stands anywhere on the scale: a dot does.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, lathe, planarUV, merge, roundPoly } from '../../kit/geo.js';
import { polar } from '../../kit/type.js';
import { D, SCALE } from './dims.js';
import { COL } from './finish.js';
import { canvas, canvasTexture, capsArc, held } from './dial.js';

const mix = (a, b, t) => a + (b - a) * t;

function part(geo, mat, name, cast = true) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = cast; m.receiveShadow = true;
  return m;
}

// ---------------------------------------------------------------------------------------------------------------
// The coin edge
// ---------------------------------------------------------------------------------------------------------------

const TIP = 0.045;                        // half width of a tooth's blunt tip
const CUT = 0.42;                         // height over which the slants take the teeth from full depth to nothing

/**
 * A tooth is two flanks, a narrow blunt tip, and a slanted facet above and below, which widen from the tip to the whole
 * pitch at the root: the row of small diamonds the pictures show. Each face's normals are bent a little, as polishing
 * leaves them, so that a light runs over a face and does not switch it on and off.
 */
function teeth() {
  const n = D.bezelTeeth, R = D.bezelR, r0 = D.bezelRootR, z0 = D.bezelToothZ0, z1 = D.bezelToothZ1, half = Math.PI / n, tip = TIP / R;
  const P = [], N = [], U = [], C = [], idx = [];
  const run = Math.tan(half) * r0 - TIP, deep = R - r0, l = Math.hypot(run, deep), flank = [deep / l, run / l];   // [round, out]
  for (let k = 0; k < n; k++) {
    const mid = (k + 0.5) * 2 * half;
    // rows of points [angle from the tooth's middle, r, z, normal round, out, up, shade]
    const patch = (rows, flip) => {
      const base = P.length / 3, w = rows[0].length;
      for (const row of rows) for (const [a, r, z, nt, no, nz, g] of row) {
        const c = Math.cos(mid + a), s = Math.sin(mid + a), m = Math.hypot(nt, no, nz);
        P.push(r * c, r * s, z); N.push((no * c - nt * s) / m, (no * s + nt * c) / m, nz / m); C.push(g, g, g); U.push(a * R + k * 0.37, z);
      }
      for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < w - 1; j++) {
        const a = base + i * w + j, b = a + w;
        if (flip) idx.push(a, b, a + 1, b, b + 1, a + 1); else idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
    };
    for (const side of [-1, 1]) {
      const row = (top) => [0, 0.3, 0.7, 1].map((u) => {
        const bend = [-0.35, -0.05, 0.05, 0.3][Math.round(u * 3)], a = Math.atan2(flank[1], flank[0]) + (u < 0.1 ? 0.35 : bend * 0.5);
        return [side * mix(half, tip, u), mix(r0, R, u), top ? z1 - CUT * u : z0 + CUT * u, side * Math.cos(a), Math.sin(a), 0, 0.32 + 0.68 * u];
      });
      patch([row(false), row(true)], side > 0);
    }
    const land = (z) => [-1, 0, 1].map(t => [t * tip, R, z, t * 0.45, 1, 0, 1]);
    patch([land(z0 + CUT), land(z1 - CUT)], false);
    const facet = (r, z, a, up, g) => [-1, 0, 1].map(t => [t * a, r, z, t * 0.1, CUT, up * deep, g]);
    patch([facet(R, z1 - CUT, tip, 1, 1), facet(r0, z1, half, 1, 0.95)], false);
    patch([facet(r0, z0, half, -1, 0.6), facet(R, z0 + CUT, tip, -1, 0.8)], false);
  }
  const g = new THREE.BufferGeometry();
  for (const [name, list, size] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
  g.setIndex(idx);
  return g;
}

// ---------------------------------------------------------------------------------------------------------------
// The print. The numerals are drawn in mm round the middle of their height, as read off a macro squared up on the
// scale's own ticks, TALL high. Only their height is brought to SCALE.numH: their widths are the macro's and the front's both.
// ---------------------------------------------------------------------------------------------------------------

const TALL = 2.1;
/** A round shape a little squarer than an ellipse. */
function oval(x, cx, cy, rx, ry) {
  const k = 0.6;
  x.moveTo(cx + rx, cy);
  x.bezierCurveTo(cx + rx, cy + ry * k, cx + rx * k, cy + ry, cx, cy + ry); x.bezierCurveTo(cx - rx * k, cy + ry, cx - rx, cy + ry * k, cx - rx, cy);
  x.bezierCurveTo(cx - rx, cy - ry * k, cx - rx * k, cy - ry, cx, cy - ry); x.bezierCurveTo(cx + rx * k, cy - ry, cx + rx, cy - ry * k, cx + rx, cy);
  x.closePath();
}
const shape = (x, pts) => { roundPoly(pts, 0.04, 6).forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); };
const FIGURES = {
  2(x) {
    x.lineWidth = 0.43; x.beginPath(); x.moveTo(-0.7, 0.19); x.bezierCurveTo(-0.7, 0.6, -0.38, 0.845, 0.05, 0.845); x.bezierCurveTo(0.48, 0.845, 0.8, 0.68, 0.8, 0.4);
    x.bezierCurveTo(0.8, 0.1, 0.5, -0.05, 0.1, -0.2); x.bezierCurveTo(-0.34, -0.36, -0.69, -0.5, -0.71, -0.86); x.stroke();
    x.beginPath(); shape(x, [[-0.925, -1.05, 0.05], [1.03, -1.05, 0.07], [1.03, -0.6, 0.07], [-0.6, -0.6, 0], [-0.92, -0.78, 0]]); x.fill();
    x.beginPath(); shape(x, [[-0.914, 0.3, 0], [-0.914, 0.12, 0.07], [-0.486, 0.12, 0.07], [-0.486, 0.3, 0]]); x.fill();
  },
  4(x) {
    x.beginPath();
    shape(x, [[-0.42, 1.06, 0.13], [0.76, 1.06, 0.07], [0.76, -0.06, 0.02], [1.17, -0.06, 0.06], [1.17, -0.55, 0.06], [0.76, -0.55, 0.02], [0.76, -1.05, 0.07], [0.27, -1.05, 0.07], [0.27, -0.55, 0.02], [-1.21, -0.55, 0.1], [-1.21, -0.3, 0.1]]);
    shape(x, [[-0.13, 0.7, 0.03], [0.27, 0.7, 0.03], [0.27, -0.08, 0.03], [-0.58, -0.08, 0.03]]);
    x.fill('evenodd');
  },
  6(x) {
    x.lineWidth = 0.41; x.beginPath(); x.moveTo(0.83, 0.555); x.bezierCurveTo(0.55, 0.78, 0.3, 0.845, 0, 0.845); x.bezierCurveTo(-0.55, 0.845, -0.9, 0.42, -0.9, -0.15);
    x.bezierCurveTo(-0.9, -0.62, -0.54, -0.845, -0.06, -0.845); x.bezierCurveTo(0.43, -0.845, 0.77, -0.66, 0.77, -0.36); x.bezierCurveTo(0.77, -0.05, 0.43, 0.115, -0.04, 0.115);
    x.bezierCurveTo(-0.42, 0.115, -0.72, 0.06, -0.88, -0.12); x.stroke();
  },
  8(x) {
    for (const [cx, cy, rx, ry, inX, inY] of [[0.02, 0.45, 0.95, 0.58, 0.475, 0.2], [-0.015, -0.41, 1.05, 0.64, 0.595, 0.245]]) { x.beginPath(); oval(x, cx, cy, rx, ry); x.fill(); FIGURES.holes.push([cx, cy - (cy > 0 ? 0.03 : 0), inX, inY]); }
  },
  10(x) {
    x.beginPath(); shape(x, [[-1.35, -1.0, 0.06], [-0.92, -1.0, 0.06], [-0.92, 1.0, 0.06], [-1.35, 1.0, 0.06]]); x.fill();
    x.beginPath(); oval(x, 0.385, 0, 0.965, 1.045); oval(x, 0.385, 0, 0.575, 0.68); x.fill('evenodd');
  },
  holes: [],
};

const LONG = [45, 75, 105, 135, 225, 255, 285, 315], SHORT = [15, 165, 195, 345];
const night = (deg) => deg > SCALE.brown[0] || deg < SCALE.brown[1];      // on the brown?

/** The whole scale; ink(deg) and ground(deg) are the colours of the print and of the ceramic there. */
function scale(x, ink, ground) {
  const turned = (deg, r, draw) => { const p = polar(r, deg); x.save(); x.translate(p[0], p[1]); x.rotate(-deg * DEG); x.fillStyle = x.strokeStyle = ink(deg); draw(); x.restore(); };
  x.lineCap = 'butt'; x.lineJoin = 'round';
  for (let i = 1; i < 12; i++) {
    if (i === 6) continue;
    const deg = i * 30, name = (i % 6) * 2;
    turned(deg, SCALE.numR, () => {
      x.scale(1, SCALE.numH / TALL);
      FIGURES.holes.length = 0;
      FIGURES[name](x);
      x.fillStyle = ground(deg);
      for (const h of FIGURES.holes) { x.beginPath(); oval(x, ...h); x.fill(); }
    });
  }
  const tick = (deg, r0, r1) => turned(deg, (r0 + r1) / 2, () => { x.beginPath(); shape(x, [[-SCALE.tickW / 2, (r0 - r1) / 2], [SCALE.tickW / 2, (r0 - r1) / 2], [SCALE.tickW / 2, (r1 - r0) / 2], [-SCALE.tickW / 2, (r1 - r0) / 2]]); x.fill(); });
  for (const deg of LONG) tick(deg, SCALE.tickR0, SCALE.tickR1);
  for (const deg of SHORT) tick(deg, SCALE.shortR0, SCALE.shortR1);
  for (const deg of [0, 180]) turned(deg, SCALE.dotR, () => { x.beginPath(); x.arc(0, 0, SCALE.dot, 0, TAU); x.fill(); });
  for (const [deg, words] of [[0, 'ANTE MERIDIEM'], [180, 'POST MERIDIEM']]) {
    x.strokeStyle = ink(deg);
    capsArc(x, words, SCALE.wordR, deg, WORDS.cap, { weight: 0.18, fit: WORDS.span * DEG * SCALE.wordR, gap: 0.45 });
  }
}
/**
 * NOT AS IN DIMS: the words' width in degrees over the ink and their height. SCALE.wordSpan is 43 and wordCap 0.93; the
 * maker's front picture gives 38 and 0.87, a macro 38 and 0.80 to 0.85.
 */
const WORDS = { span: 38, cap: 0.87 };

const HALF = 19;                          // half-extent of the insert's canvases
/** One canvas: the two halves, then the scale. soft: pixels of blur, which slants the walls of the engraving. */
function paint(size, ink, ground, soft = 0) {
  const { c, x } = canvas(size), k = size / (2 * HALF);
  x.setTransform(k, 0, 0, -k, size / 2, size / 2);
  if (soft && 'filter' in x) x.filter = `blur(${soft}px)`;
  const half = (from, to, colour) => { x.fillStyle = colour; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, HALF * 1.5, (90 - from) * DEG, (90 - to) * DEG, true); x.closePath(); x.fill(); };
  x.fillStyle = ground(180); x.fillRect(-HALF * 1.1, -HALF * 1.1, HALF * 2.2, HALF * 2.2);
  if (ground(0) !== ground(180)) half(SCALE.brown[0] - 360, SCALE.brown[1], ground(0));
  scale(x, ink, ground);
  return c;
}

// ---------------------------------------------------------------------------------------------------------------

const slopeZ = (r) => { const t = (D.insertR1 - r) / (D.insertR1 - D.insertR0); return mix(D.insertZ1, D.insertZ0, t) + 0.1 * t * (1 - t); };   // crowned 0.025

function insert(M, report) {
  const r1 = D.insertR1, r0 = D.insertR0, e = 0.05, run = [[r1, slopeZ(r1) - 0.3], [r1, slopeZ(r1) - e]];
  for (let i = 1; i <= 4; i++) { const a = Math.PI / 2 * i / 4; run.push([r1 - e + e * Math.cos(a), slopeZ(r1 - e) - e + e * Math.sin(a) - 0.002]); }
  for (let i = 1; i < 12; i++) { const r = mix(r1 - e, r0 + e, i / 12); run.push([r, slopeZ(r)]); }
  for (let i = 0; i <= 4; i++) { const a = Math.PI / 2 * (1 + i / 4); run.push([r0 + e + e * Math.cos(a), slopeZ(r0 + e) - e + e * Math.sin(a)]); }
  run.push([r0, slopeZ(r0) - 0.35]);
  const began = performance.now();
  const map = canvasTexture(paint(4096, d => (night(d) ? COL.white : COL.brown), d => (night(d) ? COL.brown : COL.ivory)), M.maxAniso);
  const sunk = canvasTexture(paint(2048, () => 'rgb(90,90,90)', () => 'rgb(200,200,200)', 1.6), M.maxAniso, false);
  const ms = Math.round(performance.now() - began);
  if (ms > 4000) report?.warnings.push(`bezel: painting the insert's two canvases took ${ms} ms, over 2 s each`);
  // Zirconia mirrors about twice what lacquer does; the mirror is held back, so that a softbox shows but never greys it.
  const ceramic = held(new THREE.MeshPhysicalMaterial({ name: 'ceramic', map, bumpMap: sunk, bumpScale: 0.14, metalness: 0, roughness: 0.09, ior: 1.8 }), 'ceramic', { most: 0.08, lamps: 0.3 });
  ceramic.userData.sparkle = { room: 'sharp', strength: 0.55 };
  return { mesh: part(planarUV(lathe([run], { segs: 288 }), HALF), ceramic, 'bezel insert', false), ms };
}

export function buildBezel({ M, report }) {
  const group = new THREE.Group(), ring = new THREE.Group();
  ring.name = 'bezel ring';
  group.add(ring);
  const root = D.bezelRootR, zt = D.bezelToothZ1, zr = D.insertZ1 + 0.03, rim = D.bezelRimR, W = D.bezelWallR, zw = D.insertZ0 + 0.03;
  const { mesh, ms } = insert(M, report);
  ring.add(
    part(teeth(), M.polishedAO, 'bezel teeth'),
    part(merge([
      // the rim over the teeth, down into the seat; then the wall beside the crystal
      lathe([[[root, zt], [root - 0.008, zt + 0.05], [rim - 0.005, zr - 0.012], [rim - 0.03, zr], [rim - 0.05, zr], [D.insertR1 + 0.03, zr - 0.02], [D.insertR1 + 0.025, zr - 0.3]]], { segs: 368 }),
      lathe([[[D.insertR0 - 0.02, zw - 0.3], [D.insertR0 - 0.02, zw - 0.03], [D.insertR0 - 0.05, zw]], [[D.insertR0 - 0.05, zw], [W + 0.04, zw]], [[W + 0.04, zw], [W, zw - 0.04], [W, 7.2]]], { segs: 240 }),
    ]), M.polished, 'bezel rim and wall'),
    part(lathe([[[root - 0.12, D.bezelZ0], [root, D.bezelZ0 + 0.1]], [[root, D.bezelZ0 + 0.1], [root, D.bezelToothZ0]]], { segs: 240 }), M.brushed, 'bezel foot'),
    mesh,
    // under it, behind the hairlines each side of the ceramic, and inside: dark
    part(merge([
      lathe([[[W, 7.25], [W, D.bezelZ0]], [[W, D.bezelZ0], [root - 0.1, D.bezelZ0]]], { segs: 160 }),
      lathe([[[root - 0.05, D.insertZ1 - 0.22], [W + 0.1, D.insertZ0 - 0.25]]], { segs: 160 }),
    ]), M.gasket, 'bezel underside and seat', false),
  );
  if (report) report.bezel = { teeth: D.bezelTeeth, paintMs: ms };
  return { group, ring };
}
