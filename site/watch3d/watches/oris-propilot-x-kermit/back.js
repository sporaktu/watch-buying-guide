// The case back: a ring of raked teeth against the mid-case, a flat brushed ring with six open key notches and the
// engraving, and the sapphire window in it. movement.js owns everything behind the glass.
//
// Built facing +Z, as if it were a dial, in a group turned half a turn about Y. So x runs to the right, y up and h toward
// the viewer AS THE BACK IS SEEN with 12 up (crown on the left), angles are clockwise from 12, and the lettering is
// drawn the normal way and reads right from behind. h = -z of the watch.
import * as THREE from '../../vendor/three.module.js';
import { DEG, BRUSH_TILE, lathe, gridGeo, faceted, merge } from '../../kit/geo.js';
import { D } from './dims.js';
import { textLine, textWidth } from './engrave.js';

const H = -D.backZ;               // the engraved face, the lowest of the watch
const TH = -D.backRingZ;          // the toothed ring's underside
const TEETH = 114;                // [R] counted on the straightened back picture at r 18.4
const LEAN = -2.0;                // [R] degrees a slot runs back from its inner end to its outer one
const TOP = 0.58, CUT = 0.34;     // [R] share of a pitch that is tooth; [E] depth of a slot
const IN = 14.2, EDGE = 0.5;      // [R] the ring's inner edge; the chamfer round its outside
const NOTCH = { first: 10.4, w: 2.1, r0: 14.9, deep: 0.8 };   // [R] on the maker's Kermit back; [E] depth
const CAP = 1.15, SQ = 0.91, TEXT_R = 15.7;   // [R] capitals' height, how narrow they are, and their circle
// [R] The maker's Kermit back, straightened: the words' middles in degrees clockwise from 12, tops outward, and lengths.
const WORDS = [
  ['SAPPHIRE CRYST.', 40.4, 12.6], ['WR 100M', 91.7, 5.9], ['7778', 116.8, 3.4], ['12 34567', 147.7, 6.4],
  ['\u00a9Disney', 175, 5.6], ['ORIS H\u00d6LSTEIN', 220.4, 10.8], ['KERMIT EDITION', 280.4, 11.9], ['TITANIUM CASE', 340.4, 11.6],
];

/** The ring of teeth: flat tops and slots between them, raked, turning over the ring's outer corner. */
function teethGeo() {
  const prof = [[17.3, TH], [18.25, TH], [D.backR, TH - 0.35], [D.backR, -0.2]];   // [r, h], from the middle outward
  const nor = [[0, 1], [0.35, 0.94], [0.94, 0.35], [1, 0]], len = [0];
  for (let i = 1; i < prof.length; i++) len.push(len[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
  const step = 360 / TEETH, at = [0, TOP, TOP + 0.09, 0.91], deep = [0, 0, CUT, CUT], cols = 4 * TEETH;
  const angle = (i, j) => (Math.floor(j / 4) + at[j % 4]) * step + LEAN * Math.min(1, len[i] / (len[2] || 1));
  const g = gridGeo(prof.length, cols, (i, j, o) => {
    const a = angle(i, j) * DEG, d = deep[j % 4], r = prof[i][0] - nor[i][0] * d;
    o[0] = r * Math.sin(a); o[1] = r * Math.cos(a); o[2] = prof[i][1] - nor[i][1] * d;
  }, (i, j, o) => { o[0] = len[i] / BRUSH_TILE; o[1] = angle(i, j) * DEG * 18 / BRUSH_TILE; },
  { closedJ: true, flip: true, color: (i, j, o) => { o[0] = o[1] = o[2] = j % 4 > 1 ? 0.35 : 1; } });
  return faceted(g);
}

/** The flat engraved face: a polar grid per field between two notches, and a strip inside each notch. Brushed in circles. */
function faceGeos() {
  const out = [], rOut = D.backRingR - EDGE, half = r => Math.asin(NOTCH.w / 2 / r) / DEG;
  const patch = (r0, r1, a0, a1, h) => gridGeo(4, 25, (i, j, o) => {
    const r = r0 + (r1 - r0) * i / 3, a = (a0(r) + (a1(r) - a0(r)) * j / 24) * DEG;
    o[0] = r * Math.sin(a); o[1] = r * Math.cos(a); o[2] = h;
  }, (i, j, o) => { const r = r0 + (r1 - r0) * i / 3; o[0] = (a0(r) + (a1(r) - a0(r)) * j / 24) * DEG * 15.8 / BRUSH_TILE; o[1] = r / BRUSH_TILE; }, { flip: true });
  for (let k = 0; k < 6; k++) {
    const c = NOTCH.first + 60 * k;
    out.push(patch(NOTCH.r0, rOut, r => c + half(r), r => c + 60 - half(r), H));
    out.push(patch(IN, NOTCH.r0, () => c - half(NOTCH.r0), () => c + 60 - half(NOTCH.r0), H));
  }
  return out;
}

/** The chamfer and wall round the outside of the engraved ring, broken by the notches; and the notches' own walls. */
function wallGeos() {
  const out = [], r0 = D.backRingR - EDGE, r1 = D.backRingR, half = r => Math.asin(NOTCH.w / 2 / r) / DEG;
  const strip = (pts, a0, a1, n = 24, long = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1])) => gridGeo(pts.length, n + 1, (i, j, o) => {
    const [r, h] = pts[i], a = (a0 + (a1 - a0) * j / n) * DEG; o[0] = r * Math.sin(a); o[1] = r * Math.cos(a); o[2] = h;
  }, (i, j, o) => { o[0] = (a0 + (a1 - a0) * j / n) * DEG * 17 / BRUSH_TILE; o[1] = i * long / BRUSH_TILE; }, { flip: true });
  for (let k = 0; k < 6; k++) {
    const c = NOTCH.first + 60 * k, a0 = c + half(r0), a1 = c + 60 - half(r0);
    out.push(strip([[r0, H], [r1, H - 0.3]], a0, a1), strip([[r1, H - 0.3], [r1, TH - 0.4]], a0, a1));
    out.push(strip([[r1, H - NOTCH.deep], [r1, TH - 0.4]], c - half(r0), c + half(r0), 3));   // the wall under the notch
    // the notch: two side walls and the end wall, down to its floor
    const s = NOTCH.w / 2, f = H - NOTCH.deep, y0 = Math.sqrt(NOTCH.r0 ** 2 - s * s), y1 = Math.sqrt(r1 ** 2 - s * s);
    // each wall's top follows the ring's own section: level, then down its chamfer
    const yc = Math.sqrt(r0 ** 2 - s * s);
    const wall = pts => gridGeo(2, pts.length, (i, j, o) => { o[0] = pts[j][0]; o[1] = pts[j][1]; o[2] = i ? pts[j][2] : f; },
      (i, j, o) => { o[0] = (pts[j][0] + pts[j][1]) / BRUSH_TILE; o[1] = i * NOTCH.deep / BRUSH_TILE; });
    const side = x => [[x, y0, H], [x, yc, H], [x, y1, H - 0.3]];
    for (const g of [wall(side(-s).reverse()), wall(side(s)), wall([[-s, y0, H], [s, y0, H]])]) { g.rotateZ(-c * DEG); out.push(faceted(g)); }
  }
  return out;
}

function floors() {
  const out = [];
  for (let k = 0; k < 6; k++) {
    const g = new THREE.PlaneGeometry(NOTCH.w, D.backRingR - NOTCH.r0 + 0.3);
    g.translate(0, (D.backRingR + NOTCH.r0) / 2 - 0.17, H - NOTCH.deep);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.3, uv.getY(i) * 0.36);
    g.rotateZ(-(NOTCH.first + 60 * k) * DEG); out.push(g);
  }
  return out;
}

/**
 * The engraving as a layer just above the face: the ring unrolled in two rows of 4096 pixels, 83 a millimetre. The mask's
 * slope becomes the lean of the cut's walls, so the letters' edges catch the light as a cutter's do.
 */
function engraving(M) {
  const W = 4096, RH = 160, HH = RH * 2, half = Math.PI * TEXT_R, k = W / half, r0 = TEXT_R - RH / k / 2;
  const c = document.createElement('canvas'); c.width = W; c.height = HH;
  const x = c.getContext('2d', { willReadFrequently: true }); x.strokeStyle = '#fff';
  for (let row = 0; row < 2; row++) {
    x.save(); x.beginPath(); x.rect(0, row * RH, W, RH); x.clip();
    for (const [str, deg, long] of WORDS) for (const turn of [-360, 0, 360]) {
      const at = (deg + turn - row * 180) * DEG * TEXT_R, gap = (long - textWidth(str, CAP, 0, SQ)) / CAP / ([...str].length - 1);
      if (at < -8 || at > half + 8) continue;
      x.setTransform(k, 0, 0, -k, at * k, row * RH + RH / 2);
      textLine(x, str, CAP, { gap, squeeze: SQ, weight: 0.155 });   // [R] bolder than the movement's lettering
    }
    x.restore();
  }
  const src = x.getImageData(0, 0, W, HH).data, n = W * HH, m = new Float32Array(n), soft = new Float32Array(n);
  for (let i = 0; i < n; i++) m[i] = src[i * 4 + 3] / 255;
  const get = (f, i, j) => f[Math.min(HH - 1, Math.max(0, j)) * W + Math.min(W - 1, Math.max(0, i))];
  for (let j = 0; j < HH; j++) for (let i = 0; i < W; i++) {
    let s = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) s += get(m, i + a, j + b);
    soft[j * W + i] = s / 25;
  }
  const col = new Uint8Array(n * 4), nrm = new Uint8Array(n * 4);
  for (let j = 0; j < HH; j++) for (let i = 0; i < W; i++) {
    const q = ((HH - 1 - j) * W + i) * 4;          // the first row of a texture is its bottom
    const gx = (get(soft, i + 1, j) - get(soft, i - 1, j)) * 1.8, gy = (get(soft, i, j - 1) - get(soft, i, j + 1)) * 1.8, l = Math.hypot(gx, gy, 1);
    nrm[q] = (gx / l * 0.5 + 0.5) * 255; nrm[q + 1] = (gy / l * 0.5 + 0.5) * 255; nrm[q + 2] = (0.5 / l + 0.5) * 255; nrm[q + 3] = 255;
    const v = 255 * (1 - 0.45 * Math.min(1, Math.hypot(gx, gy) * 1.6));   // the cut's walls, darker than its floor
    col[q] = col[q + 1] = col[q + 2] = v; col[q + 3] = Math.min(255, soft[j * W + i] * 290);
  }
  const tex = (data, srgb) => {
    const t = new THREE.DataTexture(data, W, HH, THREE.RGBAFormat);
    t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.anisotropy = M.maxAniso || 8; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true;
    return t;
  };
  const rows = [0, 1].map(row => gridGeo(2, 121, (i, j, o) => {
    const r = r0 + i * RH / k, a = (row * 180 + 180 * j / 120) * DEG; o[0] = r * Math.sin(a); o[1] = r * Math.cos(a); o[2] = H + 0.012;
  }, (i, j, o) => { o[0] = j / 120; o[1] = ((1 - row) + i) / 2; }, { flip: true }));
  return { map: tex(col, true), normalMap: tex(nrm, false), rows, px: k };
}

export async function buildBack({ M, F, report }) {
  const group = new THREE.Group(); group.name = 'back';
  const face = new THREE.Group(); face.name = 'case back, facing the wrist'; face.rotation.y = Math.PI; group.add(face);
  const mesh = (g, m, name, shadow = true) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = shadow; o.receiveShadow = true; face.add(o); return o; };

  mesh(teethGeo(), F.tiAO, 'back toothed ring');
  // under the teeth and behind the notches: the ring's dark foot
  mesh(lathe([[[D.backR - CUT, -0.2], [D.backR - CUT, TH - CUT - 0.05]], [[D.backR - CUT, TH - CUT - 0.05], [17.35, TH - CUT - 0.05]]], { segs: 160 }), F.blast, 'back ring ground');
  mesh(merge(faceGeos()), F.ti, 'back engraved face');
  mesh(merge(wallGeos().map(g => (g.index ? g.toNonIndexed() : g))), F.ti, 'back walls');
  const ground = F.blast.clone(); ground.color.multiplyScalar(0.55); ground.normalMap = F.tooth; ground.normalScale = new THREE.Vector2(0.4, 0.4);
  mesh(merge(floors()), ground, 'back notch floors');
  // the ring's inner lip, a bright line round the glass, and the wall down to the movement
  mesh(lathe([[[IN, H], [IN - 0.06, H - 0.01], [D.windowR, H - 0.1]]], { segs: 240 }), F.ti, 'back lip');
  mesh(lathe([[[D.windowR, 1.9], [D.windowR, H - 0.05]]].map(run => run.slice().reverse()), { segs: 200 }), F.ti, 'back window wall');

  const art = engraving(M), cut = F.blast.clone();
  cut.name = 'back engraving'; cut.color.multiplyScalar(0.66); cut.roughness = 0.5; cut.map = art.map; cut.normalMap = art.normalMap; cut.transparent = true; cut.depthWrite = false;
  mesh(merge(art.rows), cut, 'back engraving', false);

  const pane = M.crystal.clone(); pane.specularIntensity = M.crystal.specularIntensity * 0.35;   // the movement must read through it
  mesh(new THREE.CircleGeometry(D.windowR + 0.05, 160).translate(0, 0, H - 0.06), pane, 'crystal back', false).renderOrder = 3;

  for (const [str, , long] of WORDS) {
    const gap = (long - textWidth(str, CAP, 0, SQ)) / CAP / ([...str].length - 1);
    if (gap < -0.12 || gap > 0.2) report.warnings.push(`back: ${str} needs letter spacing ${gap.toFixed(2)}`);
  }
  if (NOTCH.first < 0 || D.backRingR <= NOTCH.r0) report.warnings.push('back: notches out of place');
  return { group, dispose: () => { art.map.dispose(); art.normalMap.dispose(); } };
}
