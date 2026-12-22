// The crown: tube, collar, the toothed body between two chamfers, a smooth rounded rim, and the domed end with IWC's emblem in relief.
// The emblem, read on SJX's gold profile and on Watch Advice's two wrist pictures: PROBUS over the top and SCAFUSIA under, both upright;
// between them a lens (IWC's fish without its tail) with the serif IWC in it, over a circle that shows above and below the lens; a fine
// raised ring round it all.
// Drawn turned about +Z with the emblem facing it, then laid along +X: its right is 12 o'clock, its top is the dial's side.
import * as THREE from '../../vendor/three.module.js';
import { TAU, lathe, gridGeo, merge } from '../../kit/geo.js';
import { arcLetters, mmCanvas } from '../../kit/type.js';
import { D } from './dims.js';
import { neverBlack } from './case.js';

// NOT IN DIMS, all read on the maker's front (81.75 px/mm): valleys between the teeth, the rim beyond them and the emblem's disc.
const VALLEY_R = 3.0;           // the smooth rim is as wide as the valleys are deep: the teeth end as points round it
const RIM_R = 2.99;
const DISC_R = 2.5;             // [R] SJX's gold profile: 92 px of 18.3 px/mm across
const NECK_X = 21.24, NECK_R = 2.66;   // the inner chamfer ends here, close over the band
const FLAT = 0.44;              // each tooth's broad, slightly full top takes this share of its width; steep flanks and a sharp valley the rest
const END_SOFT = 0.09;          // and its two ends, mm
const outX = (r) => D.crownX1 + 0.09 - 0.38 * (r - VALLEY_R);    // the outer chamfer: the valleys run on further than the crests
const inX = (r) => NECK_X + 0.6 * (r - NECK_R);                  // the inner one
// Relief
const HALF = 2.56, SIZE = 1024; // the canvas covers +-HALF mm
const PROUD = 0.05;             // [E] height of the relief, mm
const SLOPE_ROUGH = 0.34;       // how soft its slopes mirror
const LINE = 0.065;             // [R] its lines
const LENS_H = 1.08;            // [R] half the lens's height
const CIRCLE_R = 1.74;          // [R]
const TEXT_R = 2.115, TEXT_CAP = 0.41;   // [R]
const IWC_H = 1.02, IWC_W = 2.68;        // [R]

function part(geo, mat, name) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = m.receiveShadow = true;
  return m;
}

/** The serif I, W and C as they stand on the dial, one unit tall from y = 0, together 2.63 wide from x = 0. */
function drawIWC(x) {
  const poly = (...p) => { x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); };
  // a serif across the end of a stroke: thin, thickened towards the stroke
  const serif = (cx, y, w, stem, up, deep = 0.16) => {   // shallow on a slanted stroke, or its corners stand out beside it
    const s = up ? 1 : -1;
    x.beginPath(); x.moveTo(cx - w, y); x.lineTo(cx + w, y); x.lineTo(cx + w, y - s * 0.045);
    x.quadraticCurveTo(cx + stem, y - s * 0.06, cx + stem, y - s * deep); x.lineTo(cx - stem, y - s * deep);
    x.quadraticCurveTo(cx - stem, y - s * 0.06, cx - w, y - s * 0.045); x.closePath(); x.fill();
  };
  const stroke = (x0, y0, x1, y1, w) => poly([x0 - w, y0], [x0 + w, y0], [x1 + w, y1], [x1 - w, y1]);   // cut level at both ends
  poly([0.115, 0.03], [0.275, 0.03], [0.275, 0.97], [0.115, 0.97]);
  serif(0.195, 1, 0.195, 0.08, true); serif(0.195, 0, 0.195, 0.08, false);
  const w = 0.43;
  stroke(w + 0.19, 1, w + 0.45, 0, 0.085); stroke(w + 0.45, 0, w + 0.70, 0.74, 0.036);
  stroke(w + 0.62, 1, w + 0.88, 0, 0.085); stroke(w + 0.88, 0, w + 1.15, 1, 0.036);
  serif(w + 0.18, 1, 0.18, 0.085, true, 0.075); serif(w + 0.61, 1, 0.17, 0.085, true, 0.075); serif(w + 1.15, 1, 0.15, 0.036, true, 0.075);
  // C: the room between two ellipses, open to the right, with a barb at its upper end
  const cx = 2.23, cy = 0.5;
  x.save();
  x.beginPath(); x.moveTo(cx + 0.05, cy); x.lineTo(cx + 1, cy + 0.72); x.lineTo(cx + 1, 2); x.lineTo(cx - 1, 2); x.lineTo(cx - 1, -1); x.lineTo(cx + 1, -1); x.lineTo(cx + 1, cy - 0.98); x.closePath(); x.clip();
  x.beginPath(); x.ellipse(cx, cy, 0.44, 0.53, 0, 0, TAU); x.ellipse(cx + 0.065, cy, 0.355, 0.475, 0, 0, TAU); x.fill('evenodd');
  x.restore();
  poly([cx + 0.33, 0.985], [cx + 0.385, 0.985], [cx + 0.385, 0.66], [cx + 0.345, 0.66], [cx + 0.27, 0.86]);
}

/** The emblem's heights as a normal map, and a map that is a little darker on its slopes, where a mirror would show the metal beside it. */
function emblem(M) {
  const { x } = mmCanvas(SIZE, HALF);
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, SIZE, SIZE); x.restore();
  x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = LINE; x.lineJoin = 'round';
  // the ring, and the circle that the lens lies over
  x.beginPath(); x.arc(0, 0, DISC_R - 0.05, 0, TAU); x.stroke();
  x.beginPath(); x.arc(0, 0, CIRCLE_R, 0, TAU); x.stroke();
  const w = DISC_R - 0.06, R = (w * w + LENS_H * LENS_H) / (2 * LENS_H), a = Math.asin(w / R), d = R - LENS_H;
  x.beginPath(); x.arc(0, -d, R, Math.PI / 2 + a, Math.PI / 2 - a, true); x.arc(0, d, R, -Math.PI / 2 + a, -Math.PI / 2 - a, true); x.closePath();
  x.fillStyle = '#000'; x.fill(); x.stroke();
  x.fillStyle = '#fff';
  x.save(); x.translate(-IWC_W / 2, -IWC_H / 2); x.scale(IWC_W / 2.63, IWC_H); drawIWC(x); x.restore();
  arcLetters(x, 'PROBUS', TEXT_R, 0, TEXT_CAP, { weight: 600, fit: 2.62 });
  arcLetters(x, 'SCAFUSIA', TEXT_R, 180, TEXT_CAP, { weight: 600, fit: 3.36, inward: true });

  const px = x.getImageData(0, 0, SIZE, SIZE).data, n = SIZE * SIZE;
  let h = new Float32Array(n), g = new Float32Array(n);
  for (let r = 0; r < SIZE; r++) for (let k = 0; k < SIZE; k++) h[(SIZE - 1 - r) * SIZE + k] = (px[(r * SIZE + k) * 4] || 0) / 255;   // row 0 at the bottom
  // Struck metal has no sharp corner: two short blurs each way round the relief's edges.
  const blur = (from, to, step, q) => {
    for (let i = 0; i < n; i++) { let s = 0; for (let k = -q; k <= q; k++) s += from[Math.min(n - 1, Math.max(0, i + k * step))]; to[i] = s / (2 * q + 1); }
  };
  for (let pass = 0; pass < 2; pass++) { blur(h, g, 1, 4); blur(g, h, SIZE, 4); }
  const tall = PROUD * SIZE / (2 * HALF), N = new Uint8Array(n * 4), C = new Uint8Array(n * 4), Q = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const dx = ((h[Math.min(n - 1, i + 1)] - h[Math.max(0, i - 1)]) || 0) * 0.5 * tall, dy = ((h[Math.min(n - 1, i + SIZE)] - h[Math.max(0, i - SIZE)]) || 0) * 0.5 * tall;
    const l = Math.hypot(dx, dy, 1), k = i * 4, s = Math.round(255 * (1 - 0.4 * Math.min(1, Math.hypot(dx, dy) / 1.2)));
    N[k] = (-dx / l * 0.5 + 0.5) * 255; N[k + 1] = (-dy / l * 0.5 + 0.5) * 255; N[k + 2] = (1 / l * 0.5 + 0.5) * 255; N[k + 3] = 255;
    C[k] = C[k + 1] = C[k + 2] = s; C[k + 3] = 255;
    Q[k + 1] = 255 * (0.055 + (SLOPE_ROUGH - 0.055) * Math.min(1, Math.hypot(dx, dy) / 0.35)) / SLOPE_ROUGH; Q[k + 2] = Q[k + 3] = 255;
  }
  const texture = (data, srgb) => {
    const t = new THREE.DataTexture(data, SIZE, SIZE, THREE.RGBAFormat);
    t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = M.maxAniso || 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  };
  const m = neverBlack(M.polished, 0.1);
  m.normalMap = texture(N, false); m.map = texture(C, true);
  // The slopes are narrower than a pixel from most places: softened, or they glitter.
  m.roughness = SLOPE_ROUGH; m.roughnessMap = texture(Q, false);
  m.userData.sparkle = { room: 'sharp' };   // the flat ground is still a mirror in the display case
  return m;
}

/** The crown's radius at a place s across one tooth, -1 and 1 in the valleys, 0 on the crest: a rounded trapezoid. */
function toothR(s) {
  const a = Math.abs(s), top = 1 - 0.22 * a * a, flank = (1 - a) / (1 - FLAT) * 1.05, k = 0.16;
  return VALLEY_R + (D.crownR - VALLEY_R) * Math.max(0, (top + flank - Math.sqrt((top - flank) ** 2 + k * k)) / 2) * 1.007;
}
const ACROSS = [-1, -0.82, -0.68, -0.58, -0.5, -0.42, -0.32, -0.16, 0, 0.16, 0.32, 0.42, 0.5, 0.58, 0.68, 0.82, 1];   // closest at the corners

function body() {
  const T = D.crownTeeth, COLS = ACROSS.length - 1, step = TAU / T, parts = [];
  // One tooth at a time, so that each valley stays a sharp line.
  const ends = [0, 0.3, 0.6, 0.85, 1];
  for (let q = 0; q < T; q++) {
    const mid = (q + 0.5) * step, rows = [];
    for (const e of ends) rows.push([0, e]);
    rows.push([0.5, 1]);
    for (const e of ends.slice().reverse()) rows.push([1, e]);
    parts.push(gridGeo(rows.length, COLS + 1, (i, j, out) => {
      const s = ACROSS[j], [v, e] = rows[i], full = toothR(s), r = full - END_SOFT * (1 - Math.sqrt(1 - (1 - e) ** 2));
      const a = inX(full - END_SOFT) + END_SOFT * e, b = outX(full - END_SOFT) - END_SOFT * e, z = v === 0 ? a : v === 1 ? b : (a + b) / 2, phi = mid + s * step / 2;
      out[0] = r * Math.cos(phi); out[1] = r * Math.sin(phi); out[2] = z;
    }, (i, j, out) => { out[0] = i / 10; out[1] = j / COLS; }, { flip: true }));
  }
  // The two chamfers, each from its smooth circle out to the teeth.
  const N = T * COLS, rAt = (j) => toothR(ACROSS[j % COLS]) - END_SOFT;
  const cone = (r0, x0, xOf, out) => gridGeo(4, N, (i, j, p) => {
    const u = out ? 1 - i / 3 : i / 3, r = r0 + (rAt(j) - r0) * u, phi = (Math.floor(j / COLS) + (ACROSS[j % COLS] + 1) / 2) * step;
    p[0] = r * Math.cos(phi); p[1] = r * Math.sin(phi); p[2] = u === 0 ? x0 : xOf(r);
  }, (i, j, p) => { p[0] = j / 24; p[1] = i / 3; }, { closedJ: true, flip: true });
  parts.push(cone(NECK_R, NECK_X, inX, false), cone(RIM_R - 0.14, outX(RIM_R - 0.14), outX, true));

  // The smooth rim, rounded over to the fine groove round the emblem's disc, and at the back the face over the band.
  const X = D.crownX1 + 0.1, rim = [[RIM_R, outX(RIM_R) - 0.02], [RIM_R, X]];
  for (let k = 1; k <= 14; k++) { const a = Math.PI / 2 * k / 14; rim.push([DISC_R + 0.13 + (RIM_R - DISC_R - 0.13) * Math.cos(a), X + 0.31 * Math.sin(a)]); }
  parts.push(lathe([
    [[1.9, NECK_X], [NECK_R, NECK_X]],
    rim,
    [[DISC_R + 0.13, X + 0.31], [DISC_R + 0.05, X + 0.29], [DISC_R + 0.01, X + 0.24]],
    [[DISC_R + 0.01, X + 0.24], [DISC_R - 0.1, X + 0.24]],
  ], { segs: 144 }));
  return merge(parts);
}

/** The emblem's disc: a shallow dome whose texture lies flat over it. */
function disc() {
  const rise = 0.15, edge = D.crownX2 - rise;
  return gridGeo(20, 96, (i, j, out) => {
    const r = DISC_R * (1 - i / 19), a = TAU * j / 96;
    out[0] = r * Math.cos(a); out[1] = r * Math.sin(a); out[2] = edge + rise * (1 - (r / DISC_R) ** 2);
  }, (i, j, out) => {
    const r = DISC_R * (1 - i / 19), a = TAU * j / 96;
    out[0] = 0.5 + r * Math.cos(a) / (2 * HALF); out[1] = 0.5 + r * Math.sin(a) / (2 * HALF);
  }, { closedJ: true, flip: true });
}

export async function buildCrown({ M, report }) {
  const group = new THREE.Group();
  group.name = 'crown';
  await document.fonts.load('600 40px Jost');
  const lay = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)).setPosition(0, 0, D.crownZ);
  const add = (g, mat, name) => group.add(part(g.applyMatrix4(lay), mat, name));
  add(body(), neverBlack(M.polished, 0.05), 'crown');
  add(disc(), emblem(M), 'crown emblem');
  // The tube and the collar round it stand in the crown's shade.
  add(lathe([[[1.5, 20.6], [1.5, NECK_X + 0.1]], [[2.15, 20.6], [2.15, NECK_X - 0.12]], [[2.15, NECK_X - 0.12], [1.5, NECK_X - 0.12]]], { segs: 64 }), M.satin, 'crown tube');
  if (D.crownX2 <= D.crownX1 + 0.4) report.warnings.push('crown: no room for the rounded rim');
  return { group };
}
