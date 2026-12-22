// The screwed case back: a domed satin ring with six key slots and Sinn's engraving, round a sapphire window. Built as it
// is seen from behind (x to the right, 12 o'clock up, facing +Z) and turned half a turn about Y, so nothing is mirrored.
// Figures [R]: the maker's straight-on picture of the back (24.0 px/mm from the 20 mm between the lugs) and its outline
// in the side picture.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, gridGeo, lathe, merge } from '../../kit/geo.js';
import { fillSinn, strokeLine, sinnShapes } from './logo.js';
import { D } from './dims.js';

// height of the outer face toward the wrist, by radius
const FACE = [[12.45, 3.47], [12.9, 3.46], [13.3, 3.38], [14, 3.18], [14.6, 3.0], [15.2, 2.82], [15.8, 2.6], [16.3, 2.36], [16.7, 2.12], [17.0, 1.86], [17.25, 1.62], [17.42, 1.4], [17.5, 1.2]];
const height = (r) => {
  const n = FACE.length;
  if (r <= FACE[0][0]) return FACE[0][1];
  for (let i = 1; i < n; i++) if (r <= FACE[i][0]) { const a = FACE[i - 1], b = FACE[i], t = (r - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; }
  return FACE[n - 1][1];
};
const FLOOR = 1.72;                                   // [R] the slots' flat floor, seen edge-on in the side picture
const SLOT_C = D.slotR + D.slotHalf;                  // the round end of a slot is a half circle about here
const SLOTS = [30, 90, 150, 210, 270, 330];           // clock angles, as seen from behind
// The engraving, clockwise as seen from behind, tops outward: middle angle, how far it runs in degrees. Read off the
// maker's picture; the number is the one that picture shows (each watch's own differs after the point).
const CAP = 1.7, MID = 15.2, SQUEEZE = 0.66, PEN = 0.125;
const WORDS = [['EDELSTAHL', 59, 38], ['WASSERDICHT', 120.2, 49], ['20 BAR', 180, 23.6], ['AUTOMATIK', 240.2, 38.6], ['556.25000', 299.6, 34.6]];
const LOGO = { deg: -2.2, wide: 26, foot: 14.42 };
const DEPTH = 0.085;                                  // [E] mm

const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; return o; };

/** A patch of the domed ring between two angles, from radius r0(f) to r1(f), f running 0..1 across the angle. */
function patch(a0, a1, nA, r0, r1, nR, zOf = height, reps = 11) {
  const at = (i, j) => { const f = j / nA, a = a0 + (a1 - a0) * f, p = r0(f), q = r1(f); return [p + (q - p) * i / nR, a]; };
  return gridGeo(nR + 1, nA + 1, (i, j, o) => { const [r, a] = at(i, j); o[0] = r * Math.sin(a); o[1] = r * Math.cos(a); o[2] = zOf(r); },
    (i, j, o) => { const [r, a] = at(i, j); o[0] = a / TAU * reps; o[1] = r / BRUSH_TILE; }, { flip: true });
}

function ring() {
  const parts = [], deep = [], half = (r) => Math.asin(D.slotHalf / r);
  const h0 = half(SLOT_C), rEdge = 17.12;             // beyond rEdge the face lies below the slots' floor
  SLOTS.forEach((deg) => {
    const c = deg * DEG, next = (deg + 60) * DEG;
    // between two slots
    parts.push(patch(c + h0, next - h0, 26, () => 12.45, () => 17.5, 34));
    // over a slot: the face as far in as its round end, the flat floor, and the rim beyond it
    const end = (f) => { const t = (2 * f - 1) * D.slotHalf; return SLOT_C - Math.sqrt(Math.max(0, D.slotHalf ** 2 - t * t)) - (SLOT_C - Math.sqrt(SLOT_C ** 2 - t * t)); };
    parts.push(patch(c - h0, c + h0, 20, () => 12.45, end, 22));
    deep.push(patch(c - h0, c + h0, 20, end, () => rEdge, 2, () => FLOOR));
    parts.push(patch(c - h0, c + h0, 20, () => rEdge, () => 17.5, 6));
    // its walls: round the end, and out along both sides
    const way = [];
    for (let r = rEdge; r > SLOT_C + 0.05; r -= 0.12) way.push([r, c - h0]);
    for (let j = 0; j <= 20; j++) way.push([end(j / 20), c - h0 + 2 * h0 * j / 20]);
    for (let r = SLOT_C + 0.1; r <= rEdge + 1e-6; r += 0.12) way.push([r, c + h0]);
    deep.push(gridGeo(way.length, 3, (i, j, o) => { const [r, a] = way[i], z = height(r); o[0] = r * Math.sin(a); o[1] = r * Math.cos(a); o[2] = FLOOR + (Math.max(FLOOR, z) - FLOOR) * j / 2; },
      (i, j, o) => { o[0] = i * 0.12 / BRUSH_TILE; o[1] = j * 0.4 / BRUSH_TILE; }, { flip: true }));
  });
  // the seat's chamfer round the glass, and the ring's outer wall
  parts.push(lathe([[[17.5, -0.6], [17.5, 1.2]], [[12.45, 3.47], [12.2, 3.3]], [[12.2, 3.3], [12.2, 1.55]]], { segs: 180 }));
  return { face: merge(parts), slots: merge(deep) };
}

/** The engraved ring unrolled: how deep each place is cut, as pixels from 0 (not cut) to 255. */
function cutMap(w, h, r0, r1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
  const ky = h / (r1 - r0), kx = w / 360, mm = MID * DEG;      // mm along the ring in a degree, at the letters' middle
  x.lineCap = x.lineJoin = 'round';
  const grey = (v) => { const s = `rgb(${v},${v},${v})`; x.strokeStyle = x.fillStyle = s; };
  const at = (deg, r) => { x.setTransform(kx / mm, 0, 0, -ky, (((deg % 360) + 360) % 360) * kx, (r1 - r) * ky); };
  // each stroke is laid down wide and shallow first, then narrower and deeper: a rounded groove
  for (let s = 0; s < 6; s++) {
    grey(40 + 43 * s);
    for (const [t, deg, wide] of WORDS) { at(deg, MID); strokeLine(x, t, CAP, wide * mm, { squeeze: SQUEEZE, weight: PEN * (1.45 - 0.17 * s) }); }
  }
  // the script is wider than a pen stroke: a flat floor with sloping sides
  for (const off of [0, 360]) {
    x.setTransform(kx / mm, 0, 0, -ky, (LOGO.deg + off) * kx, (r1 - LOGO.foot) * ky);
    const L = sinnShapes(LOGO.wide * mm).map(l => { const p = new Path2D(); l.forEach((q, i) => (i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1]))); p.closePath(); return p; });
    for (let s = 0; s < 3; s++) { grey(40 + 40 * s); x.lineWidth = 0.09 - 0.03 * s; for (const p of L) x.stroke(p); }
    grey(255); fillSinn(x, LOGO.wide * mm);
    for (const p of L) { x.save(); x.clip(p); for (let s = 0; s < 3; s++) { grey(225 - 40 * s); x.lineWidth = 0.15 - 0.045 * s; x.stroke(p); } x.restore(); }
  }
  return x.getImageData(0, 0, w, h).data;
}

/** The engraving as a thin skin over the ring: the lean of the cut (a normal map), clear wherever nothing is cut. */
function engraving(M, F) {
  const w = 8192, h = 256, r0 = 13.95, r1 = 16.95, d = cutMap(w, h, r0, r1);
  const kx = w / (TAU * MID), ky = h / (r1 - r0);           // pixels a mm
  const nrm = new Uint8Array(w * h * 4), col = new Uint8Array(w * h * 4);
  const cut = (i, j) => d[(Math.min(h - 1, Math.max(0, j)) * w + ((i + w) % w)) * 4] / 255 * DEPTH;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const o = ((h - 1 - j) * w + i) * 4;                    // rows from the inside of the ring outward
    const v = d[(j * w + i) * 4]; let any = v;
    let nx = 0, ny = 0;
    if (v || d[(j * w + ((i + 1) % w)) * 4] || d[(j * w + ((i + w - 1) % w)) * 4]) {
      any = Math.max(v, 1);
      nx = (cut(i + 1, j) - cut(i - 1, j)) / 2 * kx; ny = (cut(i, j - 1) - cut(i, j + 1)) / 2 * ky;   // the face sinks by `cut`
    }
    const l = Math.hypot(nx, ny, 1);
    nrm[o] = 127.5 + 127.5 * nx / l; nrm[o + 1] = 127.5 + 127.5 * ny / l; nrm[o + 2] = 127.5 + 127.5 / l; nrm[o + 3] = 255;
    const s = 255 - v * 0.24;                               // the floor of a cut sees less of the room
    col[o] = col[o + 1] = col[o + 2] = s; col[o + 3] = any ? Math.min(255, any * 5) : 0;
  }
  const tex = (a, srgb) => {
    const t = new THREE.DataTexture(a, w, h, THREE.RGBAFormat);
    t.wrapS = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true;
    t.anisotropy = M.maxAniso || 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
  };
  const mat = new THREE.MeshPhysicalMaterial({ color: F.steel.color.clone(), metalness: 1, roughness: 0.3, map: tex(col, true), normalMap: tex(nrm, false), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const skin = gridGeo(13, 360, (i, j, o) => { const r = r0 + (r1 - r0) * i / 12, a = TAU * j / 360; o[0] = r * Math.sin(a); o[1] = r * Math.cos(a); o[2] = height(r) + 0.012; },
    (i, j, o) => { o[0] = j / 360; o[1] = i / 12; }, { closedJ: true, flip: true });
  const m = mesh(skin, mat, 'back engraving'); m.castShadow = false; m.renderOrder = 1;
  return m;
}

export async function buildBack({ M, F }) {
  const group = new THREE.Group();
  group.name = 'back';
  const seen = new THREE.Group(); seen.name = 'as seen from behind'; seen.rotation.y = Math.PI;
  group.add(seen);
  const { face, slots } = ring();
  seen.add(mesh(face, F.steel, 'back ring'), mesh(slots, F.shade, 'key slots'), engraving(M, F));
  // the dark joint between the back and the case
  seen.add(mesh(lathe([[[D.backR + 0.26, -D.ringZ + 0.01], [D.backR - 0.05, -D.ringZ + 0.01]]], { segs: 120 }), M.gasket, 'back joint'));
  // sapphire: reflections only
  const zf = -D.backGlassZ, r = D.windowR;
  const out = mesh(lathe([[[r, zf - 0.02], [r - 0.1, zf], [0, zf]]], { segs: 96 }), M.crystal, 'back crystal');
  const ins = mesh(lathe([[[r, zf - 1.5], [0, zf - 1.5]]], { segs: 72 }), M.crystalInner, 'back crystal inside');
  for (const g of [out, ins]) { g.castShadow = g.receiveShadow = false; }
  out.renderOrder = 11; ins.renderOrder = 10;
  seen.add(out, ins);
  return { group };
}
