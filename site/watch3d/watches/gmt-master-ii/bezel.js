// The turning bezel: a polished steel ring with 60 teeth round its edge, and in its top a one-piece ceramic insert,
// blue over red, whose 24-hour scale is sunk into the ceramic and coated with platinum.
// Everything is inside `ring`, which the watch turns about Z a click at a time; `grip` is the toothed band.
// Sizes are from dims.js. Estimated here (the pictures give no figure): the numerals' proportions, the triangle,
// the depth of the sunk figures, the chamfer under the teeth and the ceramic's paint.
import * as THREE from '../../vendor/three.module.js';
import { TAU, lathe, planarUV, rng } from '../../kit/geo.js';
import { onCircle, polar } from '../../kit/type.js';
import { D } from './dims.js';

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => { const t = clamp01(v); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

function part(geo, mat, name, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

// ---------------------------------------------------------------------------------------------------------------
// Steel
// ---------------------------------------------------------------------------------------------------------------

const SEGS_PER_TOOTH = 16;
const EDGE = 0.09;        // how softly a valley's cut meets the bevel above the teeth and the chamfer below them
const CHAMFER = 0.52;     // height of the chamfer under the teeth, where the valleys run out downward (estimate)
const LIP_R = 18.9;       // inner edge of the rim's flat lip; the insert tucks under it

/**
 * The toothed band, the bevel above it and the rim's lip, as one smooth skin. The valleys are cut into a plain ring
 * (a chamfer, an upright face, the bevel), as on the real bezel: r = the lesser of the ring's own radius and the
 * cutter's, so each valley runs out as an arch on the bevel and each tooth keeps a facet of it.
 */
function toothBand(M) {
  const N = D.teeth, TR = D.toothR, VR = D.toothValleyR, Z0 = D.toothZ0, Z1 = D.toothZ1, ZR = D.rimZ;
  const E = TR + EDGE; // the plain ring stands just clear of the tips, which the cutter alone shapes
  const bevelR = (z) => TR - (z - Z1) * (TR - D.rimR) / (ZR - Z1);
  const zShoulder = Z1 - EDGE * (ZR - Z1) / (TR - D.rimR);
  const zFlank = Z0 + CHAMFER;

  const run = [[VR - 0.12, D.bezelZ0], [VR - 0.07, D.bezelZ0 + 0.05], [VR - 0.03, Z0]];
  for (let i = 1; i <= 9; i++) run.push([mix(VR - 0.03, E, i / 9), Z0 + CHAMFER * (i / 9)]);
  for (const t of [0.04, 0.35, 0.68, 0.96]) run.push([E, mix(zFlank, zShoulder, t)]);
  const zTop = ZR - 0.026;
  for (let i = 0; i <= 15; i++) { const z = mix(zShoulder, zTop, i / 15); run.push([bevelR(z), z]); }
  run.push(
    [D.rimR - 0.0025, ZR - 0.0065], [D.rimR - 0.04, ZR], [D.rimR - 0.08, ZR],
    [LIP_R + 0.04, ZR], [LIP_R, ZR], [LIP_R - 0.035, ZR - 0.008], [LIP_R - 0.05, ZR - 0.03], [LIP_R - 0.05, ZR - 0.1],
  );

  // One tooth in plan: a broad rounded tip (at phi = 0, so one stands at 12 o'clock) and a narrower round valley.
  const cutR = (phi) => VR + (TR - VR) * (1 - Math.pow(0.5 - 0.5 * Math.cos(N * phi), 1.5));
  const smin = (a, b) => { const h = Math.max(EDGE - Math.abs(a - b), 0) / EDGE; return Math.min(a, b) - h * h * EDGE * 0.25; };
  const skin = (r, phi) => (r > VR - EDGE ? smin(r, cutR(phi)) : r);

  const geo = lathe([run], {
    segs: N * SEGS_PER_TOOTH,
    mod: (r, z, phi) => [skin(r, phi), z],
    shade: (r, z, phi) => {
      if (r < LIP_R + 0.01) return 0.2 + 0.8 * clamp01((z - (ZR - 0.04)) / 0.04); // the crack beside the insert
      const depth = smooth((Math.min(r, TR) - skin(r, phi)) / (TR - VR));
      const under = smooth((z - D.bezelZ0) / (Z0 + 0.3 - D.bezelZ0)); // the gap over the case top
      return (1 - 0.86 * depth) * mix(0.4, 1, under);
    },
  });
  return part(geo, M.polishedAO, 'bezel teeth');
}

/** The inner wall beside the crystal, with the small land that meets the insert's inner edge, and the underside. */
function body(M) {
  const W = D.bezelInnerR, ZT = D.insertZ0 - 0.008;
  const geo = lathe([
    [[W + 0.2, ZT - 0.072], [W + 0.045, ZT], [W + 0.015, ZT], [W, ZT - 0.017], [W, ZT - 0.07], [W, 8.62], [W, 8.6]],
    [[16.5, D.bezelZ0], [D.toothValleyR - 0.115, D.bezelZ0]],
  ], { segs: 240 });
  return part(geo, M.polished, 'bezel body');
}

// ---------------------------------------------------------------------------------------------------------------
// Ceramic insert
// ---------------------------------------------------------------------------------------------------------------

const TEX = 2048, HALF = 19.2;    // the insert's maps: 2048 pixels over 38.4 mm, 53 pixels a millimetre
const NUM_R = 17.1;               // the scale is centred on this radius
const NUM_H = 2.3;                // numerals: height of the strokes' centre lines (2.76 over all)
const WEIGHT = 0.2;               // stroke width as a share of NUM_H (0.46 mm)
const DOT_R = 0.45;
const SUNK = 0.11;                // depth of the sunk figures, mm
const WALL = 2;                   // radius of the blur that makes the figures' walls, pixels (3 passes)

// The picture's medians are red (121, 14, 27) and blue (24, 47, 91); the paint is darker, since reflections lift it.
const PAINT = { blue: [9, 26, 66], red: [104, 5, 16] };
const PLATINUM = [226, 225, 220];
const FINISH = { ceramic: { rough: 0.07, metal: 0 }, figure: { rough: 0.6, metal: 0.55 } };

// The bezel's own numerals: wider than the kit's, as wide as they are tall, square with rounded corners.
// Each glyph is 1 tall; a stroke is a polyline whose corners are rounded by the third number; `c` closes it.
const GW = 1.04, GR = 0.2, GAP = 0.33;
const GLYPHS = {
  0: { w: GW, s: [{ c: true, p: [[0, 0, GR], [GW, 0, GR], [GW, 1, GR], [0, 1, GR]] }] },
  1: { w: 0.4, gap: 0.42, s: [{ p: [[0, 0.71], [0.4, 1, 0.02], [0.4, 0]] }] },
  2: { w: GW, s: [{ p: [[0, 0.8], [0, 1, GR], [GW, 1, GR], [GW, 0.5, GR], [0, 0.5, GR], [0, 0, 0.03], [GW, 0]] }] },
  4: { w: GW, s: [{ p: [[0.72 * GW, 0], [0.72 * GW, 1, 0.02], [0.6 * GW, 1, 0.02], [0, 0.29, 0.03], [GW, 0.29]] }] },
  6: { w: GW, s: [{ p: [[GW, 1], [0, 1, GR], [0, 0, GR], [GW, 0, GR], [GW, 0.54, GR], [0, 0.54]] }] },
  8: { w: GW, s: [
    { c: true, p: [[0, 0.52, GR], [GW, 0.52, GR], [GW, 1, GR], [0, 1, GR]] },
    { c: true, p: [[0, 0, GR], [GW, 0, GR], [GW, 0.52, GR], [0, 0.52, GR]] },
  ] },
};

function strokeGlyph(x, g) {
  for (const s of g.s) {
    const p = s.p, n = p.length;
    x.beginPath();
    if (s.c) {
      x.moveTo((p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2);
      for (let i = 1; i <= n; i++) { const a = p[i % n], b = p[(i + 1) % n]; x.arcTo(a[0], a[1], b[0], b[1], a[2] ?? 0); }
      x.closePath();
    } else {
      x.moveTo(p[0][0], p[0][1]);
      for (let i = 1; i < n - 1; i++) x.arcTo(p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], p[i][2] ?? 0);
      x.lineTo(p[n - 1][0], p[n - 1][1]);
    }
    x.stroke();
  }
}

/** Stroke a numeral centred on the origin of the current transform, in mm with +Y up. */
function numeral(x, str) {
  const gl = [...str].map(ch => GLYPHS[ch]);
  const total = gl.reduce((s, g, i) => s + g.w + (i < gl.length - 1 ? (g.gap ?? GAP) : 0), 0);
  x.save();
  x.scale(NUM_H, NUM_H);
  x.translate(-total / 2, -0.5);
  x.lineWidth = WEIGHT; x.lineJoin = 'round'; x.lineCap = 'butt';
  for (const g of gl) { strokeGlyph(x, g); x.translate(g.w + (g.gap ?? GAP), 0); }
  x.restore();
}

/** The whole scale in the current fill and stroke colour: numerals at the even hours, dots at the odd, the triangle. */
function paintScale(x) {
  for (let h = 2; h <= 22; h += 2) onCircle(x, NUM_R, h * 15, () => numeral(x, String(h)));
  for (let h = 1; h < 24; h += 2) {
    const p = polar(NUM_R, h * 15);
    x.beginPath(); x.arc(p[0], p[1], DOT_R, 0, TAU); x.fill();
  }
  // 24: a triangle 5.4 wide and 2.7 tall, base outward, pointing at the centre
  const tri = [[-2.7, 1.3], [2.7, 1.3], [0, -1.4]];
  x.beginPath();
  x.moveTo(0, 1.3 + NUM_R);
  for (let i = 1; i <= 3; i++) { const a = tri[i % 3], b = tri[(i + 1) % 3]; x.arcTo(a[0], a[1] + NUM_R, b[0], b[1] + NUM_R, 0.16); }
  x.closePath(); x.fill();
}

/**
 * A canvas drawn in millimetres from its centre, +Y up, as the kit's mmCanvas, but kept in main memory: these are
 * read back whole, and a canvas on the graphics card can come back empty when the card is full.
 */
function readCanvas(size, half) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d', { willReadFrequently: true });
  const k = size / (2 * half);
  x.setTransform(k, 0, 0, -k, size / 2, size / 2);
  return { c, x };
}

/** Box blur of a square float image, in place, by running sums. */
function boxBlur(a, tmp, size, rad, passes) {
  const w = 2 * rad + 1, last = size - 1;
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < size; y++) {
      const o = y * size;
      let s = 0;
      for (let i = -rad; i <= rad; i++) s += a[o + Math.min(last, Math.max(0, i))];
      for (let i = 0; i < size; i++) {
        tmp[o + i] = s / w;
        s += a[o + Math.min(last, i + rad + 1)] - a[o + Math.max(0, i - rad)];
      }
    }
    for (let i = 0; i < size; i++) {
      let s = 0;
      for (let y = -rad; y <= rad; y++) s += tmp[Math.min(last, Math.max(0, y)) * size + i];
      for (let y = 0; y < size; y++) {
        a[y * size + i] = s / w;
        s += tmp[Math.min(last, y + rad + 1) * size + i] - tmp[Math.max(0, y - rad) * size + i];
      }
    }
  }
}

/**
 * The insert's three maps, all from one drawing of the scale so they cannot drift apart:
 *   color   - the two paints, and the figures in platinum with a little grain and a darker wall;
 *   normal  - from a height field: flat ceramic, the figures sunk, with walls a few pixels wide inside their outline;
 *   surface - roughness in green and metalness in blue: gloss ceramic, matt platinum.
 */
function insertMaps(maxAniso) {
  const n = TEX * TEX, pxmm = TEX / (2 * HALF);
  // the scale as a mask
  const { x: mx } = readCanvas(TEX, HALF);
  mx.fillStyle = '#000'; mx.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  mx.fillStyle = mx.strokeStyle = '#fff';
  paintScale(mx);
  const md = mx.getImageData(0, 0, TEX, TEX).data;
  const mask = new Float32Array(n), floor = new Float32Array(n);
  for (let i = 0; i < n; i++) mask[i] = floor[i] = md[i * 4] / 255;
  boxBlur(floor, new Float32Array(n), TEX, WALL, 3);

  // height in mm: 0 on the ceramic, falling inside the outline to -SUNK, steep at the lip and easing onto the floor
  const r = rng(24), grain = new Float32Array(n), H = floor;
  for (let i = 0; i < n; i++) {
    if (mask[i] <= 0) { H[i] = 0; continue; }
    const f = clamp01(floor[i] * 2 - 1);
    grain[i] = r() - 0.5;
    H[i] = -SUNK * (1 - (1 - f) * (1 - f)) + 0.006 * grain[i] * f;
  }

  // the two paints, meeting on the 3-to-9 line, darkened into the crack under the rim's lip
  const { c: cc, x: cx } = readCanvas(TEX, HALF);
  cx.fillStyle = `rgb(${PAINT.blue})`; cx.fillRect(-HALF, 0, 2 * HALF, HALF);
  cx.fillStyle = `rgb(${PAINT.red})`; cx.fillRect(-HALF, -HALF, 2 * HALF, HALF);
  const edge = cx.createRadialGradient(0, 0, D.insertR1 - 0.22, 0, 0, D.insertR1);
  edge.addColorStop(0, 'rgba(0,0,0,0)'); edge.addColorStop(1, 'rgba(0,0,0,0.6)');
  cx.strokeStyle = edge; cx.lineWidth = 0.6;
  cx.beginPath(); cx.arc(0, 0, D.insertR1 - 0.02, 0, TAU); cx.stroke();
  const img = cx.getImageData(0, 0, TEX, TEX), cd = img.data;

  const nc = document.createElement('canvas'), sc = document.createElement('canvas');
  nc.width = nc.height = sc.width = sc.height = TEX;
  const nx = nc.getContext('2d', { willReadFrequently: true }), sx = sc.getContext('2d', { willReadFrequently: true });
  const nimg = nx.createImageData(TEX, TEX), simg = sx.createImageData(TEX, TEX), nd = nimg.data, sd = simg.data;
  const cer = FINISH.ceramic, fig = FINISH.figure, k = pxmm / 2;
  for (let y = 0; y < TEX; y++) {
    const up = y > 0 ? -TEX : 0, down = y < TEX - 1 ? TEX : 0;
    for (let xx = 0; xx < TEX; xx++) {
      const i = y * TEX + xx, j = i * 4, m = mask[i];
      nd[j] = 128; nd[j + 1] = 128; nd[j + 2] = 255; nd[j + 3] = 255;
      sd[j] = 255; sd[j + 1] = Math.round(mix(cer.rough, fig.rough, m) * 255); sd[j + 2] = Math.round(mix(cer.metal, fig.metal, m) * 255); sd[j + 3] = 255;
      if (m <= 0) continue;
      // slope of the height field; the canvas's rows run downward, the texture's V upward
      const dx = (H[i + (xx < TEX - 1 ? 1 : 0)] - H[i - (xx > 0 ? 1 : 0)]) * k;
      const dv = (H[i + up] - H[i + down]) * k;
      const l = Math.hypot(dx, dv, 1);
      nd[j] = Math.round((-dx / l * 0.5 + 0.5) * 255);
      nd[j + 1] = Math.round((-dv / l * 0.5 + 0.5) * 255);
      nd[j + 2] = Math.round((1 / l * 0.5 + 0.5) * 255);
      const wall = 1 + H[i] / SUNK;                      // 1 at the lip of the recess, 0 on its floor
      const tone = (1 - 0.28 * clamp01(wall)) * (1 + 0.09 * grain[i]);
      for (let c = 0; c < 3; c++) cd[j + c] = Math.round(mix(cd[j + c], Math.min(255, PLATINUM[c] * tone), m));
    }
  }
  cx.putImageData(img, 0, 0); nx.putImageData(nimg, 0, 0); sx.putImageData(simg, 0, 0);

  const tex = (canvas, srgb) => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = maxAniso;
    return t;
  };
  return { color: tex(cc, true), normal: tex(nc, false), surface: tex(sc, false) };
}

/** Gloss ceramic: not a metal, but denser than lacquer, so it mirrors the studio more strongly. */
function ceramicMaterial(maps) {
  return new THREE.MeshPhysicalMaterial({
    map: maps.color,
    normalMap: maps.normal, normalScale: new THREE.Vector2(1, 1),
    roughnessMap: maps.surface, metalnessMap: maps.surface, roughness: 1, metalness: 1,
    ior: 2.1,
  });
}

/** The insert: a shallow cone, its outer edge under the rim's lip and its inner edge rounded over beside the crystal. */
function insert(M) {
  const r0 = D.insertR0, r1 = D.insertR1;
  const coneZ = (r) => D.insertZ1 + (r1 - r) * (D.insertZ0 - D.insertZ1) / (r1 - r0);
  const run = [];
  for (const r of [r1 + 0.14, r1 - 0.05, mix(r1, r0, 0.33), mix(r1, r0, 0.67), r0 + 0.12, r0 + 0.07, r0 + 0.025]) run.push([r, coneZ(r)]);
  run.push([r0 + 0.002, coneZ(r0) - 0.012], [r0, D.insertZ0 - 0.05], [r0, D.insertZ0 - 0.1]);
  const geo = planarUV(lathe([run], { segs: 240 }), HALF);
  return part(geo, ceramicMaterial(insertMaps(M.maxAniso)), 'bezel insert');
}

export function buildBezel({ M, renderer, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'bezel';
  const ring = new THREE.Group();
  ring.name = 'bezel ring';
  group.add(ring);

  const grip = toothBand(M);
  ring.add(grip, body(M), insert(M));

  let triangles = 0;
  ring.traverse(o => { if (o.geometry) triangles += o.geometry.index.count / 3; });
  if (report) {
    report.bezel = { triangles, teeth: D.teeth };
    if (triangles > 90000) report.warnings.push(`bezel: ${triangles} triangles, over 90,000`);
  }
  void renderer; void frozen;
  return { group, ring, grip };
}
