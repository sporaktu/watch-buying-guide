// The turning bezel of the Serica 8315-2: a coin edge of 184 fine waves that flare outward to the foot, a thin polished rim, one ring of gloss ceramic that slopes up inward, brown for the night half and ivory for the day half, with its print
// engraved and filled, and the thin steel wall beside the crystal. Everything is inside `ring`, which index.js turns.
// Millimetres. Shared sizes are dims.js's. Read off the pictures here: the teeth's section, the numerals' and letters'
// shapes, the two colours under the studio's light. Estimated: the depth of the engraving. No 12, 0 or 24 stands anywhere on the scale: a dot does.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, lathe, planarUV, merge, roundPoly } from '../../kit/geo.js';
import { polar } from '../../kit/type.js';
import { D, SCALE } from './dims.js';
import { COL } from './finish.js';
import { canvas, canvasTexture, capsArc, held, tone } from './dial.js';

const mix = (a, b, t) => a + (b - a) * t;

/** Grey vertex colour by height. */
function shaded(geo, at) {
  const p = geo.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) c.fill(at(p.getZ(i)), i * 3, i * 3 + 3);
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return geo;
}
function part(geo, mat, name, cast = true) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = cast; m.receiveShadow = true;
  return m;
}

// ---------------------------------------------------------------------------------------------------------------
// The coin edge
// ---------------------------------------------------------------------------------------------------------------

const WAVE = 0.22;                        // from the bottom of a groove to the crest beside it, at every height
const STEPS = 10;                         // points to a tooth

/**
 * The coin edge as one skin: a wave with straight flanks and rounded crests, upright grooves in a wall that flares outward
 * going down. From straight above, a bright wavy line (the rounded upper edge) stands round a narrow dark ledge, and the
 * flanks show beyond it as small diamonds; from the side it is a row of fine flutes. Its grooves are at D.bezelRootR at
 * the top and its crests at D.bezelR at the foot. Vertex colour: the grooves are darker, as they see less light.
 */
function teeth() {
  const n = D.bezelTeeth * STEPS, z0 = D.bezelToothZ0, z1 = D.bezelToothZ1, top = D.bezelRootR + WAVE / 2, foot = D.bezelR - WAVE / 2, sharp = 0.78;
  const lean = (foot - top) / (z1 - z0), across = Math.PI * 2 / STEPS;
  const wave = Array.from({ length: STEPS }, (_, j) => {
    const s = Math.sin(across * j), c = Math.cos(across * j), q = Math.asin(sharp);
    return { w: Math.asin(sharp * s) / q, dw: sharp * c / Math.sqrt(1 - sharp * sharp * s * s) / q };
  });
  // rows: height, how far in from the wall along its own normal, and that normal's outward and upward share
  const E = 0.1, IN = 0.065, rows = [[z0, IN, 0, -1, 0.25], [z0 + 0.01, IN * 0.8, 0.3, -1, 0.4], [z0 + E, 0, 1, -0.2, 0.6], [(z0 + z1) / 2, 0, 1, 0, 1], [z1 - E, 0, 1, 0.1, 1]];
  for (let i = 1; i <= 3; i++) { const a = Math.PI / 6 * i; rows.push([z1 - E + E * Math.sin(a), IN * (1 - Math.cos(a)), Math.cos(a) * E, Math.sin(a) * IN, 1]); }
  const P = [], N = [], U = [], C = [], idx = [];
  const ring = (at) => { for (let k = 0; k < n; k++) at(k * TAU / n, wave[k % STEPS]); };
  ring((a) => { P.push(19 * Math.cos(a), 19 * Math.sin(a), z0); N.push(0, 0, -1); U.push(a * D.bezelR, 0); C.push(0.2, 0.2, 0.2); });
  for (const [z, inset, out, up, light] of rows) ring((a, { w, dw }) => {
    const mid = foot + lean * (z0 - z), r = mid + WAVE / 2 * w, slope = WAVE / 2 * dw * D.bezelTeeth / r, l = Math.hypot(1, slope);
    const no = 1 / l, nt = -slope / l, c = Math.cos(a), s = Math.sin(a), x = r - inset * no, y = -inset * nt;
    P.push(x * c - y * s, x * s + y * c, z);
    const o = no * out, t = nt * out, u = up + lean * out, m = Math.hypot(o, t, u);
    N.push((o * c - t * s) / m, (o * s + t * c) / m, u / m);
    U.push(a * D.bezelR, z);
    const g = light * (0.62 + 0.38 * Math.min(1, (w + 1) * 0.8)); C.push(g, g, g);
  });
  // the narrow ledge between the wave and the rim, a separate flat face
  const edge = P.length / 3 - n;
  for (let k = 0; k < n; k++) { const i = edge + k; P.push(P[3 * i], P[3 * i + 1], z1); N.push(0, 0, 1); U.push(U[2 * i], z1); C.push(0.42, 0.42, 0.42); }
  ring((a) => { const r = D.bezelRimR - 0.05; P.push(r * Math.cos(a), r * Math.sin(a), z1); N.push(0, 0, 1); U.push(a * D.bezelR, z1 + 0.2); C.push(0.3, 0.3, 0.3); });
  const band = (from) => { for (let k = 0; k < n; k++) { const a = from + k, b = from + (k + 1) % n; idx.push(a, b, b + n, a, b + n, a + n); } };
  for (let i = 0; i < rows.length; i++) band(i * n);
  band(edge + n);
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

// The colours as painted, brought to what the maker's front picture shows once they are lit. The page's tone curve takes the
// weakest channel of a dark colour off all three, which deepens it: a brown is therefore painted greyer than it will look.
const BROWN = tone(COL.brown, 1.08, 1.36, 1.7), IVORY = tone(COL.ivory, 0.98, 1.033, 1.09);

function insert(M, report) {
  const r1 = D.insertR1, r0 = D.insertR0, e = 0.05, run = [[r1, slopeZ(r1) - 0.3], [r1, slopeZ(r1) - e]];
  for (let i = 1; i <= 4; i++) { const a = Math.PI / 2 * i / 4; run.push([r1 - e + e * Math.cos(a), slopeZ(r1 - e) - e + e * Math.sin(a) - 0.002]); }
  for (let i = 1; i < 12; i++) { const r = mix(r1 - e, r0 + e, i / 12); run.push([r, slopeZ(r)]); }
  for (let i = 0; i <= 4; i++) { const a = Math.PI / 2 * (1 + i / 4); run.push([r0 + e + e * Math.cos(a), slopeZ(r0 + e) - e + e * Math.sin(a)]); }
  run.push([r0, slopeZ(r0) - 0.35]);
  const began = performance.now();
  const map = canvasTexture(paint(4096, d => (night(d) ? COL.white : BROWN), d => (night(d) ? BROWN : IVORY)), M.maxAniso);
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
      // the rim that holds the ceramic, down into the seat; then the bright lip inside it
      lathe([[[rim, zt - 0.05], [rim, zr - 0.02], [rim - 0.02, zr], [rim - 0.045, zr], [D.insertR1 + 0.03, zr - 0.02], [D.insertR1 + 0.025, zr - 0.3]]], { segs: 288 }),
      lathe([[[D.insertR0 - 0.02, zw - 0.3], [D.insertR0 - 0.02, zw - 0.03], [D.insertR0 - 0.045, zw - 0.005], [D.insertR0 - 0.075, zw - 0.03]]], { segs: 240 }),
    ]), M.polished, 'bezel rim and lip'),
    // The wall beside the crystal falls away from the lip and sees little light.
    part(shaded(lathe([[[D.insertR0 - 0.075, zw - 0.03], [W + 0.02, zw - 0.22], [W, zw - 0.4], [W, D.glassSeatZ - 1.1]]], { segs: 240 }), (z) => 0.1 + 0.6 * Math.max(0, 1 - (zw - 0.03 - z) / 0.2)), M.polishedAO, 'bezel wall', false),
    part(lathe([[[root - 0.12, D.bezelZ0], [root, D.bezelZ0 + 0.1]], [[root, D.bezelZ0 + 0.1], [root, D.bezelToothZ0]]], { segs: 240 }), M.brushed, 'bezel foot'),
    mesh,
    // under it, behind the hairlines each side of the ceramic, and inside: dark
    part(merge([
      lathe([[[W, D.glassSeatZ - 1.05], [W, D.bezelZ0]], [[W, D.bezelZ0], [root - 0.1, D.bezelZ0]]], { segs: 160 }),
      lathe([[[root - 0.05, D.insertZ1 - 0.22], [W + 0.1, D.insertZ0 - 0.25]]], { segs: 160 }),
    ]), M.gasket, 'bezel underside and seat', false),
  );
  if (report) report.bezel = { teeth: D.bezelTeeth, paintMs: ms };
  return { group, ring };
}
