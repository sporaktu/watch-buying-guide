// The turning bezel: a steel ring with 120 teeth, a polished rim, a matt aluminium insert, black over burgundy, with
// its gilt 24-hour print, and the steel wall between the insert and the crystal. Everything is inside `ring`, which
// index.js turns about Z. The scale stands in its rest position in the insert's texture (24 at 12 o'clock).
// Shared sizes are from dims.js. Read off the pictures here: the section of the toothed edge, the scoops and the
// numerals' strokes. Estimated: the grain and gloss of the insert, and the dark gaps on both sides of it.
import * as THREE from '../../vendor/three.module.js';
import { TAU, BRUSH_TILE, gridGeo, lathe, planarUV, rng } from '../../kit/geo.js';
import { kept } from '../../kit/kept.js';
import { D } from './dims.js';
import { COL } from './finish.js';

const mix = (a, b, t) => a + (b - a) * t;

function part(geo, mat, name, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

// ---------------------------------------------------------------------------------------------------------------
// Toothed edge
// ---------------------------------------------------------------------------------------------------------------

// The edge's section, read off a close-up photograph with one pitch (1.02 mm) as the ruler: see dims.js.
const LAND_Z0 = D.landZ0, LAND_Z1 = D.landZ1;       // the brushed lands: upright, between a lower chamfer and the bevel
const FOOT_R = D.edgeFootR, BEVEL_R = D.edgeBevelR, BEVEL_Z = D.edgeBevelZ;
const FLOOR_R = D.scoopR, LEAN = D.scoopLean;       // wider at the foot of each scoop, narrower lands
const FLANK = D.scoopSlope, NOSE = D.scoopNose;
const LIP_R = D.rimLipR;

const PITCH = TAU / D.bezelTeeth;
const floorAt = (z) => FLOOR_R - LEAN * (LAND_Z1 - z);
const cutAt = (x, z) => floorAt(z) + Math.sqrt(FLANK * FLANK * x * x + NOSE * NOSE) - NOSE;
/** Half the width of a scoop, mm, where the uncut edge has radius r at height z. */
const halfAt = (r, z) => { const d = r - floorAt(z); return d > 0 ? Math.sqrt((d + NOSE) ** 2 - NOSE * NOSE) / FLANK : 0; };

/** Points of the straight a-b, spaced so that a scoop's width changes evenly along its round end. */
function archRows(a, b, n) {
  const fine = [];
  for (let k = 0; k <= 400; k++) { const r = mix(a[0], b[0], k / 400), z = mix(a[1], b[1], k / 400); fine.push([r, z, halfAt(r, z)]); }
  const w0 = fine[0][2], out = [];
  for (let k = 0; k <= n; k++) {
    const want = w0 * Math.cos((Math.PI / 2) * (k / n));
    const f = fine.find(p => p[2] <= want + 1e-9) || fine[400];
    out.push([f[0], f[1]]);
  }
  out.push([b[0], b[1]]);
  return out;
}

/** The lands and bevels between the scoops along one run of the section, [r, z] going up. `nor` gives each normal. */
function skin(run, nor, cells, shade) {
  const cols = cells + 1, n = D.bezelTeeth, len = [0];
  for (let i = 1; i < run.length; i++) len.push(len[i - 1] + Math.hypot(run[i][0] - run[i - 1][0], run[i][1] - run[i - 1][1]));
  const P = [], N = [], U = [], C = [], idx = [];
  for (let t = 0; t < n; t++) {
    const base = P.length / 3;
    run.forEach(([r, z], i) => {
      const w = halfAt(r, z) / r, [nr, nz] = nor(i);
      for (let j = 0; j < cols; j++) {
        const phi = t * PITCH + mix(w, PITCH - w, j / cells), c = Math.cos(phi), s = Math.sin(phi), g = shade(r, z);
        P.push(r * c, r * s, z); N.push(nr * c, nr * s, nz); C.push(g, g, g);
        U.push(phi * D.bezelR / BRUSH_TILE + (t * 0.37) % 1, z / BRUSH_TILE + (t * 0.61) % 1);
      }
    });
    for (let i = 0; i < run.length - 1; i++) for (let j = 0; j < cells; j++) {
      const a = base + i * cols + j, b = a + cols;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  return geoOf(P, N, U, C, idx);
}

function geoOf(P, N, U, C, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(idx);
  return g;
}

/** The scoops: at each height the cutter's own section, out to where it meets the uncut edge, so the ridges are sharp. */
function scoops(rows) {
  const cells = 10, cols = cells + 1, P = [], N = [], U = [], C = [], idx = [];
  for (let t = 0; t < D.bezelTeeth; t++) {
    const base = P.length / 3;
    for (const [r, z] of rows) {
      const w = halfAt(r, z);
      for (let j = 0; j < cols; j++) {
        const f = (j / cells) * 2 - 1, x = w * Math.sign(f) * Math.pow(Math.abs(f), 1.35); // closer at the floor
        const rr = Math.min(r, cutAt(x, z)), phi = t * PITCH + x / r, c = Math.cos(phi), s = Math.sin(phi);
        const slope = FLANK * FLANK * x / Math.sqrt(FLANK * FLANK * x * x + NOSE * NOSE), l = Math.hypot(1, slope, LEAN);
        // outward from the solid, whose surface is r = cutAt(x, z): (1, -dr/dx, -dr/dz)
        P.push(rr * c, rr * s, z);
        N.push((c + slope * s) / l, (s - slope * c) / l, -LEAN / l);
        U.push(j / cells, (z - D.bezelZ0) / 2);
        const depth = Math.min(1, (D.bezelR - rr) / 0.36), g = 1 - 0.5 * depth;
        C.push(g, g, g);
      }
    }
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < cells; j++) {
      const a = base + i * cols + j, b = a + cols;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  return geoOf(P, N, U, C, idx);
}

function edge(M) {
  const R = D.bezelR, foot = [[FOOT_R, D.bezelZ0], [R, LAND_Z0]];
  const land = [[R, LAND_Z0], [R, mix(LAND_Z0, LAND_Z1, 0.5)], [R, LAND_Z1]];
  const bevel = archRows([R, LAND_Z1], [BEVEL_R, BEVEL_Z], 8);
  const facing = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; return () => n; };
  const up = facing(land[2], [BEVEL_R, BEVEL_Z])();
  // The bevel is faintly domed, so its highlight runs instead of switching on and off as one flat facet.
  const domed = (i) => { const t = (bevel[i][1] - LAND_Z1) / (BEVEL_Z - LAND_Z1), a = Math.atan2(up[1], up[0]) + mix(-0.1, 0.1, t); return [Math.cos(a), Math.sin(a)]; };
  const out = [
    part(skin(foot, facing(foot[0], foot[1]), 1, () => 0.6), M.polishedAO, 'bezel teeth, lower chamfer'),
    part(skin(land, () => [1, 0], 1, (r, z) => (z < LAND_Z0 + 0.01 ? 0.8 : 1)), M.brushedAO, 'bezel teeth, brushed lands'),
    part(skin(bevel, domed, 3, () => 1), M.polishedAO, 'bezel teeth, bevel'),
    part(scoops([...foot, ...land.slice(1), ...bevel.slice(1, -1)]), M.polishedAO, 'bezel teeth, scoops'),
  ];
  // The underside, its outer edge cut by the scoops.
  const S = 12, z = D.bezelZ0;
  const under = gridGeo(2, D.bezelTeeth * S, (i, j, p) => {
    const f = ((j % S) / S + 0.5) % 1 - 0.5, phi = (j / S) * PITCH, r = i ? Math.min(FOOT_R, cutAt(f * PITCH * R, z)) : 17;
    p[0] = r * Math.cos(phi); p[1] = r * Math.sin(phi); p[2] = z;
  }, (i, j, u) => { u[0] = j / S; u[1] = i; }, { closedJ: true, flip: true });
  out.push(part(under, M.polished, 'bezel underside'));
  return out;
}

/** The polished rim over the teeth, the wall beside the crystal, and the dark seat the insert lies in. */
function rings(M) {
  const W = D.bezelInnerR, Z = D.rimZ, zi = D.insertZ0;
  const rim = [[BEVEL_R, BEVEL_Z]];
  for (let k = 1; k <= 6; k++) { const a = (k / 6) * (Math.PI / 2); rim.push([BEVEL_R - 0.13 * (1 - Math.cos(a)), BEVEL_Z + (Z - BEVEL_Z) * Math.sin(a)]); }
  rim.push([LIP_R + 0.03, Z], [LIP_R + 0.008, Z - 0.008], [LIP_R, Z - 0.03], [LIP_R, Z - 0.25]);
  // The wall goes down to a hair above the crystal's own ring (case.js), which reaches 0.2 out under it and stays put.
  const wall = [[W + 0.05, zi - 0.2], [W + 0.05, zi - 0.01], [W + 0.04, zi], [W + 0.015, zi], [W, zi - 0.015], [W, zi - 0.1], [W, D.seatZ + 0.02]];
  return [
    part(lathe([rim], { segs: 360 }), M.polished, 'bezel rim', { cast: false }),
    part(lathe([wall, [[W, D.seatZ + 0.02], [W + 0.5, D.seatZ + 0.02]]], { segs: 240 }), M.polished, 'bezel inner wall'),
    part(lathe([[[LIP_R + 0.1, 8.42], [LIP_R - 0.3, 8.42]], [[D.insertR0 + 0.3, 8.8], [W, 8.8]]], { segs: 160 }), M.gasket, 'insert seat', { cast: false }),
  ];
}

// ---------------------------------------------------------------------------------------------------------------
// The print
// ---------------------------------------------------------------------------------------------------------------

const FOOT = D.numeralR0, TALL = D.numeralH, PEN = D.numeralPen;   // radius of the numerals' feet, height, stroke
const TRI_HALF = D.bezelTriHalf, TRI_R = D.bezelTriR1, TRI_POINT = D.bezelTriR0, DOT_R = D.bezelDotR, DOT = D.bezelDot;

/**
 * Tudor's numerals as strokes. x from the digit's middle, y up from its foot, mm; a third figure rounds that corner.
 * `closed` joins the ends. `cut` lists boxes [x0, y0, x1, y1] where nothing is printed: they square off a stroke's end.
 */
export const GLYPHS = {
  0: [{ closed: true, pts: [[0, 0.135], [0.6, 0.135, 0.36], [0.6, 2.525, 0.36], [-0.6, 2.525, 0.36], [-0.6, 0.135, 0.36]] }],
  1: [{ pts: [[0, 0], [0, 2.66]] }, { pts: [[-0.5, 2.12], [0.1, 2.68]], cut: [[-1, 2.66, 1, 3], [0.13, 2, 1, 3]] }],
  2: [{ pts: [[-0.62, 2.0], [-0.28, 2.525, 0.22], [0.62, 2.525, 0.4], [0.6, 1.42, 0.36], [-0.55, 1.08, 0.36], [-0.62, 0.135], [0.71, 0.135]], cut: [[-1, 1.7, -0.2, 2.23]] }],
  4: [{ pts: [[0.68, 0.5], [-0.66, 0.5], [-0.1, 2.525], [0.45, 2.525], [0.34, 0]] }],
  6: [{ pts: [[0.67, 2.0], [0.33, 2.525, 0.22], [-0.56, 2.525, 0.36], [-0.56, 0.135, 0.36], [0.56, 0.135, 0.36], [0.56, 1.42, 0.36], [-0.56, 1.42]], cut: [[0.2, 1.7, 1, 2.23]] }],
  8: [
    { closed: true, pts: [[0, 1.42], [0.55, 1.42, 0.26], [0.55, 2.525, 0.34], [-0.55, 2.525, 0.34], [-0.55, 1.42, 0.26]] },
    { closed: true, pts: [[0, 0.135], [0.57, 0.135, 0.34], [0.57, 1.42, 0.26], [-0.57, 1.42, 0.26], [-0.57, 0.135, 0.34]] },
  ],
};
/** Hour: its digits, each with the place of its middle, mm along the circle at half height. Each stands upright on its own radius. */
export const NUMERALS = {
  2: [[2, 0.03]], 4: [[4, 0]], 6: [[6, 0]], 8: [[8, 0]],
  10: [[1, -0.81], [0, 0.49]], 12: [[1, -0.82], [2, 0.52]], 14: [[1, -0.81], [4, 0.69]], 16: [[1, -0.79], [6, 0.5]], 18: [[1, -0.81], [8, 0.46]],
  20: [[2, -0.97], [0, 0.94]], 22: [[2, -0.94], [2, 1.01]],
};
export const PRINT = { FOOT, TALL, PEN, MID: FOOT + TALL / 2 };

/** A stroke as one polyline, its corners rounded. */
export function strokeLine({ pts, closed }) {
  const n = pts.length, out = [];
  pts.forEach((p, i) => {
    const rad = p[2] || 0;
    if (!rad || (!closed && (i === 0 || i === n - 1))) { out.push([p[0], p[1]]); return; }
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    let ax = a[0] - p[0], ay = a[1] - p[1], bx = b[0] - p[0], by = b[1] - p[1];
    const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
    ax /= la; ay /= la; bx /= lb; by /= lb;
    const half = Math.acos(ax * bx + ay * by) / 2, d = Math.min(rad / Math.tan(half), la * 0.6, lb * 0.6), rr = d * Math.tan(half);
    const ml = Math.hypot(ax + bx, ay + by), cx = p[0] + (ax + bx) / ml * rr / Math.sin(half), cy = p[1] + (ay + by) / ml * rr / Math.sin(half);
    const s0 = Math.atan2(p[1] + ay * d - cy, p[0] + ax * d - cx);
    let da = Math.atan2(p[1] + by * d - cy, p[0] + bx * d - cx) - s0;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    for (let k = 0; k <= 10; k++) out.push([cx + rr * Math.cos(s0 + da * k / 10), cy + rr * Math.sin(s0 + da * k / 10)]);
  });
  return out;
}

const TEX = 4096, HALF = 19;   // the insert's colour: 4096 pixels over 38 mm, 108 a millimetre

function paintInsert() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = TEX;
  const c = cv.getContext('2d'), k = TEX / (2 * HALF);
  // Two plain halves: at rest black is the upper one. The split falls on a pixel edge, so it is dead sharp.
  c.fillStyle = COL.bezelBlack; c.fillRect(0, 0, TEX, TEX / 2);
  c.fillStyle = COL.burgundy; c.fillRect(0, TEX / 2, TEX, TEX / 2);
  c.translate(TEX / 2, TEX / 2); c.scale(k, -k);          // mm, y up
  c.fillStyle = c.strokeStyle = COL.bezelPrint;
  const turned = (deg, draw) => { c.save(); c.rotate(-deg * Math.PI / 180); draw(); c.restore(); };
  c.lineWidth = PEN; c.lineCap = 'butt'; c.lineJoin = 'miter'; c.miterLimit = 20;
  for (let h = 1; h < 24; h += 2) turned(h * 15, () => { c.beginPath(); c.arc(0, DOT_R, DOT, 0, TAU); c.fill(); });
  // The triangle's outer side follows the circle.
  const a = Math.asin(TRI_HALF / TRI_R);
  c.beginPath(); c.moveTo(0, TRI_POINT); c.arc(0, 0, TRI_R, Math.PI / 2 + a, Math.PI / 2 - a, true); c.closePath(); c.fill();
  for (const [h, digits] of Object.entries(NUMERALS)) for (const [g, x] of digits) {
    turned(h * 15 + x / PRINT.MID * 180 / Math.PI, () => {
      c.translate(0, FOOT);
      for (const s of GLYPHS[g]) {
        c.save();
        if (s.cut) {
          c.beginPath();
          for (const [x0, y0, x1, y1] of s.cut) { const box = new Path2D(); box.rect(-3, -3, 6, 9); box.rect(x0, y0, x1 - x0, y1 - y0); c.clip(box, 'evenodd'); }
        }
        c.beginPath();
        strokeLine(s).forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
        if (s.closed) c.closePath();
        c.stroke();
        c.restore();
      }
    });
  }
  return cv;
}

/** The blasted grain of matt anodised aluminium: one small tile of soft bumps that repeats without a seam. */
function grainMap(size = 256) {
  const r = rng(58), h = new Float32Array(size * size), q = new Float32Array(size * size);
  for (let i = 0; i < h.length; i++) h[i] = r() - 0.5;
  const w = size - 1;
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      let s = 0;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) s += h[((y + b) & w) * size + ((x + a) & w)];
      q[y * size + x] = s / 9;
    }
    h.set(q);
  }
  const d = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (h[y * size + ((x + 1) & w)] - h[y * size + ((x - 1) & w)]) * 3, dy = (h[((y + 1) & w) * size + x] - h[((y - 1) & w) * size + x]) * 3;
    const l = Math.hypot(dx, dy, 1), i = (y * size + x) * 4;
    d[i] = (-dx / l * 0.5 + 0.5) * 255; d[i + 1] = (-dy / l * 0.5 + 0.5) * 255; d[i + 2] = (1 / l * 0.5 + 0.5) * 255; d[i + 3] = 255;
  }
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

async function insert(M, report) {
  const r0 = D.insertR0, r1 = D.insertR1, at = (r) => mix(D.insertZ0, D.insertZ1, (r - r0) / (r1 - r0));
  const run = [[r1, at(r1) - 0.2], [r1, at(r1) - 0.02], [r1 - 0.02, at(r1 - 0.02)], [r1 - 0.06, at(r1 - 0.06)], [mix(r0, r1, 0.5), at(mix(r0, r1, 0.5))],
    [r0 + 0.06, at(r0 + 0.06)], [r0 + 0.02, at(r0 + 0.02)], [r0, at(r0) - 0.02], [r0, at(r0) - 0.2]];
  const t0 = performance.now();
  const [insertCv] = await kept('black-bay-58-gmt', 'bezel insert', [], () => [paintInsert()]);
  const map = new THREE.CanvasTexture(insertCv);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = M.maxAniso;
  const grain = grainMap();
  grain.repeat.set(2 * HALF / 1.6, 2 * HALF / 1.6);   // a tile is 1.6 mm: a satin, too fine to see as lumps
  grain.anisotropy = M.maxAniso;
  const ms = Math.round(performance.now() - t0);
  if (ms > 2000) report?.warnings.push(`bezel: painting the insert took ${ms} ms, over 2,000`);
  const mat = new THREE.MeshPhysicalMaterial({ name: 'insert', map, normalMap: grain, normalScale: new THREE.Vector2(0.09, 0.09), metalness: 0.08, roughness: 0.62, specularIntensity: 0.35 });
  return { mesh: part(planarUV(lathe([run], { segs: 256 }), HALF), mat, 'bezel insert', { cast: false }), ms };
}

export async function buildBezel({ M, report }) {
  const group = new THREE.Group(), ring = new THREE.Group();
  ring.name = 'bezel ring';
  group.add(ring);
  const { mesh, ms } = await insert(M, report);
  ring.add(...edge(M), ...rings(M), mesh);

  // As the page counts them: a mesh that casts a shadow is drawn twice.
  let triangles = 0;
  ring.traverse(o => { if (o.geometry) triangles += o.geometry.index.count / 3 * (o.castShadow ? 2 : 1); });
  if (report) {
    report.bezel = { triangles, teeth: D.bezelTeeth, paintMs: ms };
    if (triangles > 110000) report.warnings.push(`bezel: ${triangles} triangles with the shadow pass, over 110,000`);
  }
  return { group, ring };
}
