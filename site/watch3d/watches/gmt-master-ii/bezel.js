// The turning bezel: a polished ring with 60 teeth round its edge, in steel or gold, and in its top a one-piece ceramic insert in
// two colours, blue over red or black over another, whose 24-hour scale is sunk into the ceramic and coated with platinum or gold.
// Everything is inside `ring`, which the watch turns about Z a click at a time; `grip` is the toothed band.
// Sizes are from dims.js. Estimated here (the pictures give no figure): the numerals' proportions, the triangle,
// the depth of the sunk figures, the section of the toothed edge (its lean and where its bevel starts) and the
// ceramic's paint.
import * as THREE from '../../vendor/three.module.js';
import { TAU, gridGeo, lathe, planarUV, rng } from '../../kit/geo.js';
import { onCircle, polar } from '../../kit/type.js';
import { kept } from '../../kit/kept.js';
import { D } from './dims.js';
import { METALS } from './models.js';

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
const ROWS_MAX = 43;      // rows of the toothed band: 42 strips of 1,920 triangles
const CUTTER = 0.8;       // radius of the round cutter that makes a valley: 1.6 wide at the tips, of a 2.09 pitch
const LIP_R = 18.9;       // inner edge of the rim's flat lip; the insert tucks under it
// LOCAL: differs from dims.js (valleys 19.45 deep, an upright tooth face from toothZ0 to toothZ1) because P5 shows
// each valley as a long round-ended scoop, widest at a crisp ridge (toothZ1), running out on the bevel a hair
// under the rim's edge and, below, on a face that leans in towards its foot and mirrors the dark under the watch.
const VALLEY_R = 19.2;    // the valleys' floor: inside the rim's edge (19.3), so each valley runs out through the lip and scallops it
const FLANK = 0.38;       // lean of the teeth's lower face, mm inward for each mm down from the ridge
const FOOT_R = 19.2;      // where the band meets the underside

/**
 * An open polyline of [r, z, radius, pieces] with its corners rounded and the straight that leads to each point cut
 * into `pieces` rows.
 */
function roundPath(pts) {
  const out = [[pts[0][0], pts[0][1]]];
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i], rad = p[2] || 0, pieces = p[3] || 1, from = out[out.length - 1];
    let to = [p[0], p[1]];
    const bend = [];
    if (rad > 0 && i < pts.length - 1) {
      const a = pts[i - 1], b = pts[i + 1];
      let ax = a[0] - p[0], ay = a[1] - p[1], bx = b[0] - p[0], by = b[1] - p[1];
      const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
      ax /= la; ay /= la; bx /= lb; by /= lb;
      const half = Math.acos(Math.min(1, Math.max(-1, ax * bx + ay * by))) / 2;
      const d = Math.min(rad / Math.tan(half), la * 0.45, lb * 0.45);
      to = [p[0] + ax * d, p[1] + ay * d];
      const end = [p[0] + bx * d, p[1] + by * d];
      for (let k = 1; k <= 5; k++) {
        const t = k / 5, u = 1 - t;
        bend.push([u * u * to[0] + 2 * u * t * p[0] + t * t * end[0], u * u * to[1] + 2 * u * t * p[1] + t * t * end[1]]);
      }
    }
    for (let k = 1; k <= pieces; k++) out.push([mix(from[0], to[0], k / pieces), mix(from[1], to[1], k / pieces)]);
    out.push(...bend);
  }
  return out;
}

/**
 * The toothed band, the bevel above it and the rim's lip, as one skin: a plain ring whose section is a lower face
 * leaning out as it rises, a crisp ridge and the bevel, with a valley cut between each pair of teeth by a round
 * cutter standing upright, as on the real bezel: r is the lesser of the ring's own radius and the cutter's. So a
 * valley is a round scoop, widest at the ridge, that runs out as a round arch on the bevel just under the rim and
 * as another on the leaning face below; seen from above the edge is scalloped in round bites.
 * The kit's lathe spaces its rows and columns evenly and takes its normals from its neighbours, which steps and
 * softens the valleys' edges; this is the same grid (gridGeo) with its columns laid along those edges, its rows
 * crowded where a valley runs out, and its normals written from the shapes themselves, so each edge is crisp.
 */
function toothBand(M) {
  const N = D.teeth, TR = D.toothR, VR = VALLEY_R, ZT = D.toothZ1, ZR = D.rimZ, S = SEGS_PER_TOOTH, C = CUTTER;
  const zs = ZT - (TR - VR) / FLANK - 0.2, rs = TR - FLANK * (ZT - zs); // the face is straight down to here
  // The ridge is a crease: two rows a hair apart, one with the lower face's normal and one with the bevel's.
  const e = 0.003, bevel = (TR - D.rimR) / (ZR - ZT);
  const fine = roundPath([
    [FOOT_R, D.bezelZ0], [rs - 0.03, D.toothZ0, 0.05], [rs, zs, 0.3, 4], [TR - FLANK * e, ZT - e, 0, 130],
    [TR - bevel * e, ZT + e], [D.rimR, ZR, 0.04, 70], [LIP_R - 0.02, ZR, 0, 2], [LIP_R - 0.05, ZR], [LIP_R - 0.05, ZR - 0.1],
  ]);

  // Half the width of a valley, in mm, where the ring's radius is r.
  const halfAt = (r) => { const d = Math.min(r, TR) - VR; return d > 0 ? Math.sqrt(2 * C * d - d * d) : 0; };
  // Rows: the fine section thinned, keeping a point wherever the valley's width, the distance or the heading has
  // changed enough since the last one kept, and on each side of the places a valley runs out.
  const heading = (i) => Math.atan2(fine[i + 1][1] - fine[i][1], fine[i + 1][0] - fine[i][0]);
  const thin = (step) => {
    const out = [0];
    let last = 0;
    for (let i = 1; i < fine.length; i++) {
      const a = fine[last], b = fine[i], end = i === fine.length - 1;
      const cut = !end && (halfAt(b[0]) > 0) !== (halfAt(fine[i + 1][0]) > 0);
      const wasCut = (halfAt(b[0]) > 0) !== (halfAt(fine[i - 1][0]) > 0);
      const turn = end ? 0 : Math.abs(heading(i) - heading(last));
      const corner = end ? 0 : Math.abs(heading(i) - heading(i - 1));
      if (end || cut || wasCut || corner > 0.3 || turn > 0.17 || Math.hypot(b[0] - a[0], b[1] - a[1]) >= 0.3
        || Math.abs(halfAt(b[0]) - halfAt(a[0])) >= step) { out.push(i); last = i; }
    }
    return out;
  };
  let step = 0.03, kept = thin(step);
  while (kept.length > ROWS_MAX) { step += 0.004; kept = thin(step); }
  const rows = kept.length;

  const pitch = TAU / N, mm = TR * pitch;
  // Each row's normal in the section: square to the line through its neighbours, or, at a crease, to the longer
  // of the two pieces that meet there.
  const row = kept.map((k) => {
    const [r, z] = fine[k], last = fine.length - 1;
    let a = fine[Math.max(k - 1, 0)], b = fine[Math.min(k + 1, last)];
    if (k > 0 && k < last && Math.abs(heading(k) - heading(k - 1)) > 0.4) {
      if (Math.hypot(r - a[0], z - a[1]) > Math.hypot(b[0] - r, b[1] - z)) b = fine[k]; else a = fine[k];
    }
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return { r, z, half: halfAt(r), nr: (b[1] - a[1]) / len, nz: -(b[0] - a[0]) / len };
  });
  // A tooth stands at 12 o'clock and a valley half a pitch from it; `a` is the place across one pitch, 0 to 1.
  const cutAt = (x) => VR + C - Math.sqrt(C * C - x * x);
  const inValley = (i, a) => Math.abs(a - 0.5) * mm < row[i].half;
  const radius = (i, a) => (inValley(i, a) ? cutAt((a - 0.5) * mm) : row[i].r);

  // Where each row's columns stand across one tooth: one in the middle of the land, two a hair apart astride the
  // valley's edge (one on the land, one on the wall, so the edge is as crisp as the normals written below), the
  // rest round the valley, closer near its walls. Rows the valleys do not reach keep the layout of a valley's end,
  // so no column swings far sideways from one row to the next.
  const half = S / 2, eps = 0.004 / mm;
  const cols = row.map((q) => {
    const w = Math.max(q.half / mm, 0.02), a = new Float32Array(S);
    for (let k = 1; k <= half; k++) {
      a[k] = k === 1 ? 0.5 - w - eps : 0.5 - (w - eps) * Math.cos((Math.PI / 2) * (k - 2) / (half - 2));
      if (k < half) a[S - k] = 1 - a[k];
    }
    return a;
  });
  const phiAt = (i, j) => (Math.floor(j / S) + cols[i][j % S]) * pitch;
  const pos = (i, j, out) => {
    const phi = phiAt(i, j), r = radius(i, cols[i][j % S]);
    out[0] = r * Math.cos(phi); out[1] = r * Math.sin(phi); out[2] = row[i].z;
  };
  const uv = (i, j, out) => { out[0] = j / S; out[1] = i / rows; };
  const shade = (i, j, out) => {
    const { r, z } = row[i];
    let v;
    if (r < LIP_R + 0.01) v = 0.2 + 0.8 * clamp01((z - (ZR - 0.04)) / 0.04); // the crack beside the insert
    else {
      const depth = smooth((r - radius(i, cols[i][j % S])) / 0.5);
      const under = smooth((z - D.bezelZ0) / (D.toothZ0 + 0.3 - D.bezelZ0)); // the gap over the case top
      v = (1 - 0.72 * depth) * mix(0.4, 1, under);
    }
    out[0] = out[1] = out[2] = v;
  };
  const geo = gridGeo(rows, N * S, pos, uv, { closedJ: true, flip: true, color: shade });

  // Normals from the shapes: the ring's own on the lands, the cutter's in the valleys.
  const nrm = geo.attributes.normal, across = N * S + 1;
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < across; j++) {
      const jj = j % (N * S), a = cols[i][jj % S], phi = phiAt(i, jj), c = Math.cos(phi), s = Math.sin(phi);
      if (inValley(i, a)) {
        const x = (a - 0.5) * mm, t = (TR / cutAt(x)) * x / Math.sqrt(C * C - x * x), k = 1 / Math.hypot(1, t);
        nrm.setXYZ(i * across + j, (c + t * s) * k, (s - t * c) * k, 0);
      } else nrm.setXYZ(i * across + j, row[i].nr * c, row[i].nr * s, row[i].nz);
    }
  }
  nrm.needsUpdate = true;
  return part(geo, M.polishedAO, 'bezel teeth');
}

/** The inner wall beside the crystal, with the small land that meets the insert's inner edge, and the underside. */
function body(M) {
  const W = D.bezelInnerR, ZT = D.insertZ0 - 0.008;
  const geo = lathe([
    [[W + 0.2, ZT - 0.072], [W + 0.045, ZT], [W + 0.015, ZT], [W, ZT - 0.017], [W, ZT - 0.07], [W, 8.62], [W, 8.6]],
    [[16.5, D.bezelZ0], [FOOT_R, D.bezelZ0]],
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
const SUNK = 0.2;                 // depth of the sunk figures, mm
const WALL = 2;                   // radius of the blur that makes the figures' walls, pixels (3 passes)

// The picture's medians are red (121, 14, 27) and blue (24, 47, 91); the paint is darker, since reflections lift it.
// The black ones: set so that the render comes near the medians of Rolex's front pictures (research file, The insert's colours).
const PAINT = {
  blro: { top: [10, 31, 71], low: [106, 30, 36] },
  blnr: { top: [5, 6, 7], low: [16, 54, 101] },
  grnr: { top: [5, 6, 7], low: [89, 90, 91] },
  chnr: { top: [5, 6, 7], low: [90, 45, 34] },
  vtnr: { top: [5, 6, 7], low: [2, 66, 31] },
};
// What the figures are coated with: platinum on steel and white gold, pink or yellow gold on the others.
const COAT = { steel: [178, 178, 174], everose: [218, 188, 172], yellow: [213, 192, 147] };
const FINISH = { ceramic: { rough: 0.07, metal: 0 }, figure: { rough: 0.66, metal: 0.3 } };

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

/** Box blur of a square float image, in place, by running sums. The columns are summed side by side, a row at a time: walked one by one, each step is a new line of memory. */
function boxBlur(a, tmp, size, rad, passes) {
  const w = 2 * rad + 1, last = size - 1, sum = new Float64Array(size);
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < size; y++) {
      const o = y * size, end = o + last;
      let s = 0;
      for (let i = -rad; i <= rad; i++) s += a[o + Math.min(last, Math.max(0, i))];
      for (let i = o, next = o + rad + 1, past = o - rad; i <= end; i++, next++, past++) {
        tmp[i] = s / w;
        s += a[next < end ? next : end] - a[past > o ? past : o];
      }
    }
    sum.fill(0);
    for (let y = -rad; y <= rad; y++) {
      const o = Math.min(last, Math.max(0, y)) * size;
      for (let i = 0; i < size; i++) sum[i] += tmp[o + i];
    }
    for (let y = 0; y < size; y++) {
      const o = y * size, next = Math.min(last, y + rad + 1) * size, past = Math.max(0, y - rad) * size;
      for (let i = 0; i < size; i++) {
        const s = sum[i];
        a[o + i] = s / w;
        sum[i] = s + (tmp[next + i] - tmp[past + i]);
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
async function insertMaps(maxAniso, paint, coat) {
  // the colours are part of the picture's name, or one version would be given another's
  const [color, normal, surface] = await kept('gmt-master-ii', 'bezel insert', [paint, coat], () => drawInsert(paint, coat));
  const tex = (canvas, srgb) => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = maxAniso;
    return t;
  };
  return { color: tex(color, true), normal: tex(normal, false), surface: tex(surface, false) };
}

function drawInsert(paint, coat) {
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
    if (i > TEX) grain[i] = 0.55 * grain[i] + 0.25 * grain[i - 1] + 0.2 * grain[i - TEX];
    H[i] = -SUNK * (1 - (1 - f) * (1 - f)) + 0.012 * grain[i] * f;
  }

  // the two paints, meeting on the 3-to-9 line, darkened into the crack under the rim's lip
  const { c: cc, x: cx } = readCanvas(TEX, HALF);
  cx.fillStyle = `rgb(${paint.top})`; cx.fillRect(-HALF, 0, 2 * HALF, HALF);
  cx.fillStyle = `rgb(${paint.low})`; cx.fillRect(-HALF, -HALF, 2 * HALF, HALF);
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
      const tone = (1 - 0.16 * clamp01(wall)) * (1 + 0.22 * grain[i]);
      for (let c = 0; c < 3; c++) cd[j + c] = Math.round(mix(cd[j + c], Math.min(255, coat[c] * tone), m));
    }
  }
  cx.putImageData(img, 0, 0); nx.putImageData(nimg, 0, 0); sx.putImageData(simg, 0, 0);
  return [cc, nc, sc];
}

/** Gloss ceramic: not a metal, but denser than lacquer, so it mirrors the studio more strongly. */
function ceramicMaterial(maps) {
  return new THREE.MeshPhysicalMaterial({
    map: maps.color,
    normalMap: maps.normal, normalScale: new THREE.Vector2(1, 1),
    roughnessMap: maps.surface, metalnessMap: maps.surface, roughness: 1, metalness: 1,
    ior: 1.6,
  });
}

/** The insert: a shallow cone, its outer edge under the rim's lip and its inner edge rounded over beside the crystal. */
async function insert(M, model) {
  const r0 = D.insertR0, r1 = D.insertR1;
  const coneZ = (r) => D.insertZ1 + (r1 - r) * (D.insertZ0 - D.insertZ1) / (r1 - r0);
  const run = [];
  for (const r of [r1 + 0.14, r1 - 0.05, mix(r1, r0, 0.33), mix(r1, r0, 0.67), r0 + 0.12, r0 + 0.07, r0 + 0.025]) run.push([r, coneZ(r)]);
  run.push([r0 + 0.002, coneZ(r0) - 0.012], [r0, D.insertZ0 - 0.05], [r0, D.insertZ0 - 0.1]);
  const geo = planarUV(lathe([run], { segs: 240 }), HALF);
  return part(geo, ceramicMaterial(await insertMaps(M.maxAniso, PAINT[model.bezel], COAT[METALS[model.material].gold] || COAT.steel)), 'bezel insert');
}

/** The ring is in the second metal, G: gold on a two-tone watch. */
export async function buildBezel({ G: M, renderer, frozen, report, model }) {
  const group = new THREE.Group();
  group.name = 'bezel';
  const ring = new THREE.Group();
  ring.name = 'bezel ring';
  group.add(ring);

  const grip = toothBand(M);
  ring.add(grip, body(M), await insert(M, model));

  let triangles = 0;
  ring.traverse(o => { if (o.geometry) triangles += o.geometry.index.count / 3; });
  if (report) {
    report.bezel = { triangles, teeth: D.teeth };
    if (triangles > 90000) report.warnings.push(`bezel: ${triangles} triangles, over 90,000`);
  }
  void renderer; void frozen;
  return { group, ring, grip };
}
