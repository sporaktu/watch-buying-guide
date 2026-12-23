// Farer Pembroke III: the solid screw-in case back. Everything below z = 0 inside D.backR.
//
// Built facing +Z, as if it were a dial, inside a group turned half a turn about the 12-6 axis: the lettering is
// then drawn the way it is read, and reads correctly from behind with 12 o'clock up.
//
// What the pictures show (press pictures tt-2, the steel watch, and iab-10, the Midnight with the same back):
//   - a flat face brushed in circles, a sloped rim round it, and rectangular tool slots milled level into the rim,
//     deepest at their inner end and running out through the slope;
//   - one line of lettering round the face, tops outward, reading clockwise, covering about 264 degrees and
//     leaving the foot of the back plain;
//   - in the middle a frosted disc sunk a hair inside a fine line: the motto in an arc, a snow-capped ridge,
//     FARER across its foot, the horizon, and wave lines that grow longer and stand further apart towards the
//     viewer.
// The back screws in, so where it comes to rest against the lugs differs from watch to watch; here the engraving
// is set upright.
import * as THREE from '../../vendor/three.module.js';
import { TAU, gridGeo, lathe } from '../../kit/geo.js';
import { letters, arcLetters } from '../../kit/type.js';
import { soft } from '../../kit/soft.js';
import { D } from './dims.js';

const H = -D.backZ;        // the face, in this file's frame (+Z is out of the back)
const TUCK = 0.25;         // how far the edge wall reaches up into the mid-case
const RM = D.backDiscR;    // the frosted disc

// NOT IN DIMS: the flat face's edge and the fall of the sloped rim outside it (rim about 1.35 wide in tt-2).
const RF = 16.25, RIM_DROP = 0.65;
// NOT IN DIMS: D.backNotches says 8. Both pictures of the back show six, 60 degrees apart, one of them over the
// top of the engraving; the six seen in tt-2 account for the whole circle (gaps 63, 55, 62, 68, 57, 55 degrees
// as the oblique view draws them).
const NOTCHES = 6;
// NOT IN DIMS: one slot: its width, where its inner end stands, and its depth below the face.
const NOTCH_W = 2.1, NOTCH_R0 = 15.75, NOTCH_DEPTH = 0.5;
// NOT IN DIMS: the disc's recess, the lettering's radius and height, and the arc it covers (measured on tt-2).
const RECESS = 0.06;
const TEXT_R = 13.3, TEXT_CAP = 1.0, TEXT_SPAN = 264, TEXT_MID = -5;
const MOTTO_R = 8.72, MOTTO_CAP = 0.86, MOTTO_SPAN = 114;

// The maker's wording, read letter for letter off the Pembroke Midnight (the steel watch's own number sits
// behind a lug in every picture of it).
const RING_TEXT = 'FD3.1-0-042 • BRITISH DESIGN • SWISS MADE SAPPHIRE GLASS • 316L ST/STL • 15ATM';
const MOTTO = 'ON LAND AND WATER';
const NAME = 'FARER';

const RING_HALF = D.backR + 0.2, DISC_HALF = RM + 0.01;

// Two palettes for one painter. Colour: what the eye sees. Surface: red is height (white proud, black sunk),
// green is roughness as a share of the material's own.
const RING_INK = { colour: '#3d4046', surface: 'rgb(0,255,0)' };
const DISC = {
  colour: { line: '#5d6168', snow: '#ffffff', name: '#3f4349' },
  surface: { line: 'rgb(0,255,0)', snow: 'rgb(255,150,0)', name: 'rgb(0,255,0)' },
};

/** A millimetre canvas (+Y up) drawn by the processor: the graphics card's canvas came back blank on this machine. */
function mmCanvas(size, half) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = soft(c.getContext('2d', { willReadFrequently: true }));
  const k = size / (2 * half);
  x.setTransform(k, 0, 0, -k, size / 2, size / 2);
  return { c, x, k };
}

function texture(canvas, srgb, aniso) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  return t;
}

/** A seeded generator, so the grain and the waves are the same on every load. */
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/**
 * Capitals round a circle, tops outward, reading clockwise, spread evenly over `span` degrees about the clock
 * angle `mid`. As kit/type.js arcLetters, but a bullet is drawn as a round dot the weight of the maker's, with
 * no word space either side (Jost's own bullet is a speck). Returns the space left between letters, in mm.
 */
function ringLetters(x, str, r, mid, span, cap) {
  const FS = 100, rad = Math.PI / 180;
  x.font = `500 ${(cap / 0.7) * FS}px Jost`; // Jost's capitals are 0.7 em tall
  const chars = [...str.replaceAll(' • ', '•')];
  const widths = chars.map(ch => (ch === '•' ? 0.95 * cap : x.measureText(ch).width / FS));
  const arc = span * rad * r, sum = widths.reduce((a, b) => a + b, 0);
  const track = (arc - sum) / (chars.length - 1);
  let c = -arc / 2;
  chars.forEach((ch, i) => {
    const a = mid * rad + (c + widths[i] / 2) / r;
    x.save();
    x.translate(r * Math.sin(a), r * Math.cos(a));
    x.rotate(-a);
    if (ch === '•') { x.beginPath(); x.arc(0, 0, 0.19 * cap, 0, TAU); x.fill(); }
    else { x.scale(1 / FS, -1 / FS); x.textBaseline = 'alphabetic'; x.textAlign = 'center'; x.fillText(ch, 0, (cap / 2) * FS); }
    x.restore();
    c += widths[i] + track;
  });
  return track;
}

let ringTrack = 0;

/** The line of lettering round the face and the fine line round the disc. */
function paintRing(x, ink) {
  x.fillStyle = ink;
  ringTrack = ringLetters(x, RING_TEXT, TEXT_R, TEXT_MID, TEXT_SPAN, TEXT_CAP);
  x.strokeStyle = ink; x.lineWidth = 0.075;
  x.beginPath(); x.arc(0, 0, RM + 0.24, 0, TAU); x.stroke();
}

function ringTextures(aniso) {
  const colour = mmCanvas(4096, RING_HALF), surface = mmCanvas(2048, RING_HALF);
  const x = colour.x, rand = rng(7);
  x.fillStyle = '#e8e9eb'; x.fillRect(-RING_HALF, -RING_HALF, 2 * RING_HALF, 2 * RING_HALF);
  // fine graining in circles
  for (let i = 0; i < 5200; i++) {
    const r = RM - 0.2 + (RING_HALF - RM + 0.2) * rand(), a = TAU * rand(), len = (0.25 + 0.9 * rand()) * (10 / r);
    x.strokeStyle = rand() < 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(40,44,50,0.07)';
    x.lineWidth = 0.012 + 0.022 * rand();
    x.beginPath(); x.arc(0, 0, r, a, a + len); x.stroke();
  }
  paintRing(x, RING_INK.colour);
  // surface: the face is proud and takes 0.55 of the material's roughness; the lettering is sunk and frosted
  const s = surface.x;
  s.fillStyle = 'rgb(255,140,0)'; s.fillRect(-RING_HALF, -RING_HALF, 2 * RING_HALF, 2 * RING_HALF);
  s.filter = 'blur(1px)';
  paintRing(s, RING_INK.surface);
  s.filter = 'none';
  return { map: texture(colour.c, true, aniso), surface: texture(surface.c, false, aniso) };
}

// The ridge, left rim to right rim, in units of the disc's radius about its centre.
const RIDGE = [
  [-0.985, 0.045], [-0.86, 0.10], [-0.74, 0.22], [-0.66, 0.30], [-0.58, 0.37], [-0.52, 0.34], [-0.46, 0.30],
  [-0.38, 0.38], [-0.28, 0.47], [-0.18, 0.56], [-0.09, 0.615], [-0.03, 0.64], [0.03, 0.615], [0.09, 0.60],
  [0.15, 0.555], [0.20, 0.50], [0.26, 0.515], [0.33, 0.55], [0.40, 0.52], [0.48, 0.45], [0.58, 0.37],
  [0.68, 0.30], [0.80, 0.21], [0.90, 0.13], [0.985, 0.07],
];
// Snow: each cap runs along the ridge between two of its points and comes back along a ragged lower edge.
const SNOW = [
  { from: 8, to: 14, edge: [[0.12, 0.50], [0.07, 0.535], [0.045, 0.44], [-0.015, 0.505], [-0.06, 0.40], [-0.11, 0.48], [-0.16, 0.37], [-0.20, 0.44], [-0.245, 0.385]] },
  { from: 16, to: 20, edge: [[0.52, 0.365], [0.47, 0.405], [0.44, 0.335], [0.39, 0.425], [0.35, 0.375], [0.31, 0.46]] },
  { from: 2, to: 6, edge: [[-0.50, 0.245], [-0.55, 0.29], [-0.58, 0.205], [-0.63, 0.265], [-0.68, 0.175]] },
];
// Gullies drawn down the slopes.
const GULLIES = [
  [[0.03, 0.615], [0.015, 0.50], [-0.02, 0.37]], [[0.20, 0.50], [0.225, 0.40], [0.25, 0.31]],
  [[-0.46, 0.30], [-0.43, 0.22], [-0.40, 0.15]], [[0.58, 0.37], [0.60, 0.29], [0.64, 0.22]],
  [[-0.28, 0.47], [-0.30, 0.38], [-0.33, 0.30]],
];
const HORIZON = 0.03;

/** The disc's picture, in millimetres. `pal` gives the line, snow and name colours. */
function paintDisc(x, pal) {
  const R = RM, poly = pts => { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0] * R, p[1] * R) : x.moveTo(p[0] * R, p[1] * R))); };
  x.save();
  x.lineJoin = 'round'; x.lineCap = 'round';
  // the motto, tops outward, over the top
  x.fillStyle = pal.name;
  arcLetters(x, MOTTO, MOTTO_R, 0, MOTTO_CAP, { weight: 500, fit: MOTTO_SPAN * (Math.PI / 180) * MOTTO_R });
  // everything else stays inside the disc
  x.beginPath(); x.arc(0, 0, R - 0.32, 0, TAU); x.clip();
  // snow, then the ridge and its gullies over it
  x.fillStyle = pal.snow;
  for (const cap of SNOW) { poly([...RIDGE.slice(cap.from, cap.to + 1), ...cap.edge]); x.closePath(); x.fill(); }
  x.strokeStyle = pal.line;
  x.lineWidth = 0.1; poly(RIDGE); x.stroke();
  x.lineWidth = 0.07;
  for (const cap of SNOW) { poly([RIDGE[cap.to], ...cap.edge, RIDGE[cap.from]]); x.stroke(); }
  for (const g of GULLIES) { poly(g); x.stroke(); }
  // the name across the mountain's foot
  x.fillStyle = pal.name;
  x.save(); x.translate(0, 0.125 * R); letters(x, NAME, 1.25, { weight: 500, fit: 0.9 * R }); x.restore();
  // the horizon and the still water under it
  x.lineWidth = 0.09; x.beginPath(); x.moveTo(-R, HORIZON * R); x.lineTo(R, HORIZON * R); x.stroke();
  const rand = rng(31);
  x.lineWidth = 0.05;
  for (const y of [-0.015, -0.055, -0.095]) {
    x.beginPath();
    for (let i = 0; i <= 160; i++) {
      const u = -1 + 2 * i / 160, v = y + 0.004 * Math.sin(u * 23 + y * 300);
      if (i) x.lineTo(u * R, v * R); else x.moveTo(u * R, v * R);
    }
    x.stroke();
  }
  // seven waves: crests pointed, troughs round, each line longer in the wave and further from the last
  const WAVES = [[-0.15, 0.30, 0.016], [-0.22, 0.37, 0.022], [-0.305, 0.46, 0.03], [-0.405, 0.57, 0.04], [-0.52, 0.70, 0.05], [-0.65, 0.86, 0.06], [-0.79, 1.05, 0.07]];
  x.fillStyle = pal.line;
  WAVES.forEach(([y, wave, amp], n) => {
    const shift = rand() * wave;
    const at = u => y + amp * (1 - 2 * Math.abs(Math.sin(Math.PI * (u + shift) / wave))) * (0.75 + 0.25 * Math.sin(u * 5 + n));
    // a crescent under each line: full under the crests, nothing in the troughs
    const weight = 0.05 + 0.009 * n;
    x.beginPath();
    for (let i = 0; i <= 240; i++) { const u = -1 + 2 * i / 240; if (i) x.lineTo(u * R, at(u) * R); else x.moveTo(u * R, at(u) * R); }
    for (let i = 240; i >= 0; i--) {
      const u = -1 + 2 * i / 240, crest = 1 - Math.abs(Math.sin(Math.PI * (u + shift) / wave));
      x.lineTo(u * R, at(u) * R - weight - 0.085 * (1 + 0.25 * n) * crest * crest * crest);
    }
    x.closePath(); x.fill();
  });
  x.restore();
}

function discTextures(aniso) {
  const colour = mmCanvas(2048, DISC_HALF), surface = mmCanvas(2048, DISC_HALF);
  const x = colour.x, rand = rng(19);
  x.fillStyle = '#f0f1f2'; x.fillRect(-DISC_HALF, -DISC_HALF, 2 * DISC_HALF, 2 * DISC_HALF);
  // the frosting: a fine even speckle
  for (let i = 0; i < 26000; i++) {
    const a = TAU * rand(), r = DISC_HALF * Math.sqrt(rand());
    x.fillStyle = rand() < 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(60,64,70,0.07)';
    x.fillRect(r * Math.cos(a), r * Math.sin(a), 0.035, 0.035);
  }
  paintDisc(x, DISC.colour);
  const s = surface.x;
  s.fillStyle = 'rgb(255,235,0)'; s.fillRect(-DISC_HALF, -DISC_HALF, 2 * DISC_HALF, 2 * DISC_HALF);
  s.filter = 'blur(1px)';
  paintDisc(s, DISC.surface);
  s.filter = 'none';
  return { map: texture(colour.c, true, aniso), surface: texture(surface.c, false, aniso) };
}

/**
 * The face outside the disc, the sloped rim and the tool slots, as one grid.
 * Rows are circles; columns near a slot keep a fixed distance from its centre line, so its sides are parallel, and
 * spread to plain spokes between slots. Walls are two columns (or rows) a hair apart with one more a hair beyond
 * on each side, so the normals the grid works out are the wall's on the wall and the floor's on the floor.
 */
function face() {
  const e = 0.004, w = NOTCH_W / 2, XB = 2.0, half = TAU / NOTCHES / 2, OUT = 15;
  const slope = RIM_DROP / (D.backR - RF), rBreak = RF + NOTCH_DEPTH / slope;
  const cols = [];
  for (let i = OUT; i >= 1; i--) cols.push({ t: -i / OUT });
  for (const xx of [-XB, -1.5, -w - 3 * e, -w - e, -w + e, -w + 3 * e, -0.5, 0, 0.5, w - 3 * e, w - e, w + e, w + 3 * e, 1.5, XB]) {
    cols.push({ x: xx, inside: Math.abs(xx) < w });
  }
  for (let i = 1; i < OUT; i++) cols.push({ t: i / OUT });
  const radii = [RM, 11.6, 13.0, 14.4, 15.3, NOTCH_R0 - 3 * e, NOTCH_R0 - e, NOTCH_R0 + e, NOTCH_R0 + 3 * e, 16.0,
    RF - e, RF + e, 16.6, 16.9, rBreak - e, rBreak + e, (rBreak + D.backR) / 2, D.backR];
  const nc = cols.length, nj = nc * NOTCHES;
  const point = (i, j, out) => {
    const r = radii[i], c = cols[j % nc], sector = Math.floor(j / nc);
    let a;
    if (c.x !== undefined) a = Math.asin(c.x / r);
    else { const edge = Math.asin(XB / r); a = Math.sign(c.t) * (edge + (half - edge) * Math.abs(c.t)); }
    const phi = Math.PI / 2 + sector * 2 * half + a;
    let z = r <= RF ? H : H - (r - RF) * slope;
    if (c.inside && r > NOTCH_R0) z = Math.min(z, H - NOTCH_DEPTH);
    out[0] = r * Math.cos(phi); out[1] = r * Math.sin(phi); out[2] = z;
  };
  const p = [0, 0, 0];
  // nothing here works out occlusion: a slot's floor is darkened by hand, most at its closed end
  const shade = (i, j, out) => {
    const r = radii[i], inside = cols[j % nc].inside && r > NOTCH_R0;
    out[0] = out[1] = out[2] = inside ? 0.62 + 0.38 * Math.min(1, (r - NOTCH_R0) / (rBreak - NOTCH_R0)) : 1;
  };
  const g = gridGeo(radii.length, nj, point, (i, j, out) => {
    point(i, j % nj, p);
    out[0] = 0.5 + p[0] / (2 * RING_HALF); out[1] = 0.5 + p[1] / (2 * RING_HALF);
  }, { closedJ: true, color: shade });
  // tangents point outward, across the grain, which is the way a circular grain spreads its highlight
  const pos = g.attributes.position, tan = new Float32Array(pos.count * 4);
  for (let i = 0; i < pos.count; i++) {
    const l = Math.hypot(pos.getX(i), pos.getY(i)) || 1;
    tan[i * 4] = pos.getX(i) / l; tan[i * 4 + 1] = pos.getY(i) / l; tan[i * 4 + 3] = 1;
  }
  g.setAttribute('tangent', new THREE.BufferAttribute(tan, 4));
  return { geo: g, rBreak };
}

function part(geo, mat, name) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

export async function buildBack({ M, F, renderer, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'back';
  const warn = msg => report.warnings.push(`back: ${msg}`);

  await document.fonts.load('500 40px Jost');
  if (!document.fonts.check('500 40px Jost')) warn('Jost is not loaded, the engraving fell back to another face');

  const aniso = M.maxAniso;
  const ring = ringTextures(aniso), disc = discTextures(aniso);

  // the engraved face: its own steel, grained round the back, with the lettering sunk into it and frosted
  const f = face();
  const faceMat = new THREE.MeshPhysicalMaterial({
    color: 0xc9cbce, metalness: 1, roughness: 0.55, anisotropy: 0.55,
    map: ring.map, bumpMap: ring.surface, bumpScale: 0.45, roughnessMap: ring.surface, vertexColors: true,
  });
  group.add(part(f.geo, faceMat, 'back face'));

  // the frosted disc, a hair below the face, and the fine bright wall round it
  const discGeo = new THREE.CircleGeometry(DISC_HALF, 128);
  discGeo.translate(0, 0, H - RECESS);
  const discMat = new THREE.MeshPhysicalMaterial({
    color: 0xc9cbce, metalness: 1, roughness: 0.52,
    map: disc.map, bumpMap: disc.surface, bumpScale: 0.5, roughnessMap: disc.surface,
  });
  group.add(part(discGeo, discMat, 'back disc'));
  group.add(part(lathe([[[RM, H + 0.002], [RM, H - RECESS - 0.02]]], { segs: 160 }), M.polished, 'back disc wall'));

  // the edge wall, up into the mid-case
  group.add(part(lathe([[[D.backR, -TUCK], [D.backR, H - RIM_DROP]]], { segs: 240 }), M.brushed, 'back edge'));

  // checks of its own
  let triangles = 0;
  group.traverse(o => {
    if (!o.isMesh) return;
    const g = o.geometry;
    triangles += (g.index ? g.index.count : g.attributes.position.count) / 3;
    if (/crystal|glass|lens/.test(o.name)) warn(`the mesh "${o.name}" is named like glass`);
  });
  if (triangles > 25000) warn(`${triangles} triangles, over the 25000 allowed`);
  if (!(f.rBreak < D.backR - 0.2)) warn('the tool slots run out past the rim');
  if (!(TEXT_R - TEXT_CAP / 2 > RM + 0.6 && TEXT_R + TEXT_CAP / 2 < NOTCH_R0 - 0.6)) warn('the lettering does not clear the disc and the slots');
  if (!(D.backR < D.caseEdgeR - 0.8)) warn('the back is wider than the mid-case allows');
  if (!(ringTrack > 0.04 && ringTrack < 0.6 * TEXT_CAP)) warn(`the lettering's spacing came out at ${ringTrack.toFixed(2)} mm`);
  report.back = { triangles, notches: NOTCHES, ring: RING_TEXT, motto: MOTTO, name: NAME, letterSpace: +ringTrack.toFixed(3) };

  // seen from behind, 3 o'clock is on the left: a half turn about the 12-6 axis puts the lettering right
  group.rotation.y = Math.PI;
  return { group };
}
