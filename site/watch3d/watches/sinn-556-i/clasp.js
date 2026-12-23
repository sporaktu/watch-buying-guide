// The Quick Adjust folding clasp, closed, with its adjustment drawn right in: a bowed cover with side walls and Sinn's script
// cut into it, a round button in each wall that opens it, the two blades folded under it, one lying in the other's window,
// and at the 6 o'clock end the toothed rack that lets the bracelet out in six steps, with the block that holds it.
//
// From Sinn's own picture of it closed (24.6 px/mm), WatchBuys' of the bracelet laid flat (4.05 px/mm) and WatchBuys' four of
// the clasp closed from the side, open, and with the rack in and out [R]. The heights (n) are estimates, but for the wall.
// Places along it (s) run from the middle between the two end pins toward the 12 o'clock end, where the buttons are: Sinn's
// picture of the band from behind has the frame of its picture of the case back, 12 at the top, and there the script stands upright.
import * as THREE from '../../vendor/three.module.js';
import { merge, gridGeo, BRUSH_TILE } from '../../kit/geo.js';
import { BAND, solveBand, widthAt } from './band.js';
import { profile, bar, place, triangles } from './links.js';
import { cutOut } from './bracelet.js';
import { sinnShapes } from './logo.js';

const PIN = BAND.claspPins / 2;
const COVER = { s0: -PIN - 1.5, s1: PIN + 3.2, wide: 20.05, up: 2.65, plate: 1.75, down: -1.35, wall: 0.95, edge: 1.15 };   // [R] 39.4 long as seen, 40.1 along its bow
const BUTTON = { s: COVER.s1 - 9.1, r: 1.38, out: 1.42 };                                                                  // [R]
const PINS = [4.95, 13.7, 27.7, 34.9].map(d => COVER.s1 - d);     // [R] the pins' ends in the walls, from the button end
const SCRIPT = { wide: 11.1, foot: COVER.s1 - 10.8, depth: 0.09 };  // [R] its tops point to the button end; the depth is [E]
const T = BAND.thickness / 2, R = BAND.claspR;
const mesh = (list, m, name) => { const o = new THREE.Mesh(merge(list.map(g => (g.index ? g.toNonIndexed() : g))), m); o.name = name; o.castShadow = o.receiveShadow = true; return o; };

/** The cover: a channel section swept along the clasp's bow, its ends turned over a little. */
function cover() {
  const C = COVER, w = C.wide / 2, e = C.edge, q = 6, sec = [];
  const add = (x, n) => sec.push([x, n]);
  add(-w, C.down); add(-w, -0.2);
  for (let i = 0; i <= q; i++) { const a = Math.PI - Math.PI / 2 * i / q; add(-w + e + e * Math.cos(a), C.up - e + e * Math.sin(a)); }
  for (let i = 1; i < 8; i++) add(-w + e + (2 * w - 2 * e) * i / 8, C.up);
  for (let i = 0; i <= q; i++) { const a = Math.PI / 2 - Math.PI / 2 * i / q; add(w - e + e * Math.cos(a), C.up - e + e * Math.sin(a)); }
  add(w, -0.2); add(w, C.down); add(w - C.wall, C.down); add(w - C.wall, C.plate); add(-w + C.wall, C.plate); add(-w + C.wall, C.down);
  // its corners are rounded by half a millimetre [R], the edge over the top by about half of that
  const m = sec.length, tip = [[0, 0.5], [0.06, 0.33], [0.17, 0.17], [0.32, 0.05], [0.5, 0]], at = tip.map(([s, d]) => [C.s0 + s, d]);
  for (let k = 1; k < 60; k++) at.push([C.s0 + 0.5 + (C.s1 - C.s0 - 1) * k / 60, 0]);
  at.push(...tip.slice().reverse().map(([s, d]) => [C.s1 - s, d]));
  // each corner of the section keeps its own faces: the strip between two of its points is flat across
  const pos = [], nor = [], uv = [], put = (x, n, s) => { const a = s / R; return [x, (R + n) * Math.sin(a), (R + n) * Math.cos(a) - R]; };
  const len = [0]; for (let i = 1; i <= m; i++) len.push(len[i - 1] + Math.hypot(sec[i % m][0] - sec[i - 1][0], sec[i % m][1] - sec[i - 1][1]));
  const dir = sec.map((p, i) => { const b = sec[(i + 1) % m], l = Math.hypot(b[0] - p[0], b[1] - p[1]); return [-(b[1] - p[1]) / l, (b[0] - p[0]) / l]; });
  const smooth = (i, j) => { const a = dir[i], b = dir[(j + m) % m]; if (a[0] * b[0] + a[1] * b[1] < 0.8) return a; const l = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; };
  const shrink = (p, d) => [Math.sign(p[0]) * Math.max(0, Math.abs(p[0]) - (Math.abs(p[0]) > w - 0.01 ? d : 0)), p[1] - (p[1] > C.up - 0.01 ? 0.5 * d : 0)];
  for (let k = 0; k < at.length - 1; k++) for (let i = 0; i < m; i++) {
    const j = (i + 1) % m, na = smooth(i, i - 1), nb = smooth(i, i + 1), [s0, d0] = at[k], [s1, d1] = at[k + 1];
    const V = [[sec[i], s0, d0, na, len[i]], [sec[j], s0, d0, nb, len[i + 1]], [sec[j], s1, d1, nb, len[i + 1]], [sec[i], s1, d1, na, len[i]]];
    for (const t of [0, 1, 2, 0, 2, 3]) {
      const [p, s, d, nn, u] = V[t], g = shrink(p, d), a = s / R, turned = [i, j].every(q => Math.abs(sec[q][0]) > w - 0.01 || sec[q][1] > C.up - e), lean = turned && d0 !== d1 ? (d0 > d1 ? -0.8 : 0.8) : 0, l = Math.hypot(1, lean);
      pos.push(...put(g[0], g[1], s)); const ny = nn[1] * Math.sin(a) / l + lean / l * Math.cos(a), nz = nn[1] * Math.cos(a) / l - lean / l * Math.sin(a); nor.push(nn[0] / l, ny, nz);
      uv.push(s / BRUSH_TILE, u / BRUSH_TILE);
    }
  }
  // the two ends, cut square
  const tri = THREE.ShapeUtils.triangulateShape(sec.map(p => new THREE.Vector2(...p)).reverse(), []);
  const rev = sec.slice().reverse();
  for (const [s, d, way] of [[C.s0, 0.5, -1], [C.s1, 0.5, 1]]) for (const t of tri) for (const i of way > 0 ? [t[0], t[2], t[1]] : t) {
    const g = shrink(rev[i], d); pos.push(...put(g[0], g[1], s)); nor.push(0, way * Math.cos(s / R), -way * Math.sin(s / R)); uv.push(g[0] / BRUSH_TILE, g[1] / BRUSH_TILE);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

/** A blade or slab lying on the clasp's bow: from s0 to s1, its faces at n0 and n1, w wide, with windows [a, b, half]. */
function slab(s0, s1, n0, n1, w, windows = [], edge = 0.12) {
  const marks = [], gaps = windows.map(([a, b, half, r = 0.6]) => {
    for (const u of [0, 0.03, 0.12, 0.3, 0.6, 1]) marks.push(a + u * r, b - u * r);
    marks.push(a - 0.004, b + 0.004);
    return { a, b, half, r };
  });
  const mid = (n0 + n1) / 2, t = (n1 - n0) / 2;
  const P = profile({ s0, s1, up: mid + t, down: -(mid - t), rTop: Math.min(0.2, t * 0.8), rBot: Math.min(0.2, t * 0.8), R, marks, step: 1.4, nc: 3 });
  return bar(P, { out: () => w / 2, gaps, edge, inner: 0.06, endGrey: 0.8 });
}

/**
 * Sinn's script, cut into the cover: a thin skin over it that is clear but for the letters, whose edges lean as a cut's do.
 * The cut is laid on a canvas a little deeper with each narrower pen, and its slopes become the skin's normals.
 */
function script(M, F) {
  const w = 1024, h = 416, wide = SCRIPT.wide + 0.9, high = wide * h / w, k = w / wide, low = SCRIPT.foot - 0.5;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true }), grey = v => { x.fillStyle = x.strokeStyle = `rgb(${v},${v},${v})`; };
  grey(0); x.fillRect(0, 0, w, h);
  x.setTransform(k, 0, 0, -k, w / 2, h - (SCRIPT.foot - low) * k); x.lineJoin = 'round';
  for (const l of sinnShapes(SCRIPT.wide)) {
    const p = new Path2D(); l.forEach((q, i) => (i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1]))); p.closePath();
    grey(255); x.fill(p);
    x.save(); x.clip(p); for (let s = 0; s < 4; s++) { grey(200 - 50 * s); x.lineWidth = 0.2 - 0.045 * s; x.stroke(p); } x.restore();
  }
  const d = x.getImageData(0, 0, w, h).data, nrm = new Uint8Array(w * h * 4), col = new Uint8Array(w * h * 4);
  const cut = (i, j) => d[(Math.min(h - 1, Math.max(0, j)) * w + Math.min(w - 1, Math.max(0, i))) * 4] / 255 * SCRIPT.depth;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const o = ((h - 1 - j) * w + i) * 4, v = d[(j * w + i) * 4];
    const nx = (cut(i + 1, j) - cut(i - 1, j)) / 2 * k, ny = (cut(i, j - 1) - cut(i, j + 1)) / 2 * k, l = Math.hypot(nx, ny, 1);
    nrm[o] = 127.5 + 127.5 * nx / l; nrm[o + 1] = 127.5 + 127.5 * ny / l; nrm[o + 2] = 127.5 + 127.5 / l; nrm[o + 3] = 255;
    col[o] = col[o + 1] = col[o + 2] = v > 250 ? 205 : 150; col[o + 3] = Math.min(255, v * 4);      // a duller floor, its edges in shade
  }
  const tex = (a, srgb) => {
    const t = new THREE.DataTexture(a, w, h, THREE.RGBAFormat);
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = M.maxAniso || 8;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
  };
  const mat = new THREE.MeshPhysicalMaterial({ color: F.steel.color.clone(), metalness: 1, roughness: 0.42, map: tex(col, true), normalMap: tex(nrm, false), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const skin = gridGeo(17, 2, (i, j, o) => { const a = (low + high * i / 16) / R, r = R + COVER.up + 0.012; o[0] = (j - 0.5) * wide; o[1] = r * Math.sin(a); o[2] = r * Math.cos(a) - R; },
    (i, j, o) => { o[0] = j; o[1] = i / 16; }, { flip: true });
  const m = new THREE.Mesh(skin, mat); m.name = 'clasp script'; m.receiveShadow = true; m.renderOrder = 1;
  return m;
}

export async function buildClasp({ M, F, report }) {
  const group = new THREE.Group(); group.name = 'clasp';
  const { L } = solveBand();
  if (!L) throw new Error('the bracelet does not close, so there is nowhere to put it');
  // everything lies in a frame at the clasp's middle, +Y toward the 12 o'clock end, +Z away from the wrist
  const steel = [], fine = [], dark = [], W = BAND.widthClasp;
  // the forks that hold the last centre pieces, both under the cover: the long blade's end at 12, the rack's end at 6
  const fork = [];
  for (const side of [0, 1]) {
    const c = cutOut(BAND, -1.35, 2.4, -1), P = profile({ s0: -1.35, s1: 5.2, up: T, down: T - 0.1, rTop: 1.0, rBot: 0.6, R: 0, marks: c.marks, nc: 7 });
    const H = L.halves[side], end = H.pins[H.pins.length - 1], h = H.pieces[H.pieces.length - 1].h - H.turns[H.turns.length - 1];
    fork.push(...bar(P, { out: () => widthAt(1e3) / 2, gaps: [c.gap], edge: 0.28, inner: 0.5, sOff: H.length }).map(g => place(g, end, h, side)));
    const sheet = new THREE.BoxGeometry(W - 1.4, 1.6, 0.9).toNonIndexed(); sheet.translate(0, 0.4, 0); dark.push(place(sheet, end, h, side));
  }
  const onArc = (g, x, s, n) => { const a = s / R; g.rotateX(-a); g.translate(x, (R + n) * Math.sin(a), (R + n) * Math.cos(a) - R); return g; };
  // under the cover, from the outside in: the rack with its teeth along both edges, and the block that locks it with its
  // key, which is pressed to let it slide
  fine.push(...slab(-PIN + 3.5, 4.6, 0.72, 1.55, 15.6));
  for (let k = 0; k < 7; k++) for (const sx of [1, -1]) dark.push(onArc(new THREE.CylinderGeometry(0.55, 0.55, 0.9, 12).toNonIndexed().rotateX(Math.PI / 2), sx * 7.5, -2.9 - k * 2.05, 1.12));
  fine.push(...slab(PINS[3] - 1.1, PINS[2] + 1.1, -0.75, 0.7, 17.6)); fine.push(...slab(-11.6, -9.2, -0.98, -0.6, 5.3));
  // the short blade, hinged on the cover by the buttons, and the long blade, hinged on its far end: folded, the short one
  // lies in the long one's window
  const far = -PIN + 1.6, near = BUTTON.s + 1.2;
  fine.push(...slab(far, near, -2.0, -1.25, 7.4));
  fine.push(...slab(far, PIN - 3.2, -2.05, -1.2, 14.4, [[far + 3.4, PIN - 6.4, 4.1]]));
  const hinge = (s, n, w, r) => { const g = onArc(new THREE.CylinderGeometry(r, r, w, 18).toNonIndexed().rotateZ(Math.PI / 2), 0, s, n); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(0.85), 3)); fine.push(g); };
  hinge(far, -1.62, 14.8, 0.55); hinge(near, -1.0, 18.4, 0.7);
  // the buttons, one in each wall, and the D-shaped ends of the pins that hold the works, dressed flush with the wall
  const buttons = [], pins = [];
  for (const sx of [1, -1]) {
    const a = BUTTON.s / R, at = [(R + 0.4) * Math.sin(a), (R + 0.4) * Math.cos(a) - R], q = BUTTON.r, o = BUTTON.out;
    const run = (list) => new THREE.LatheGeometry(list.map(p => new THREE.Vector2(p[0], p[1])), 40).toNonIndexed();
    // its side, the chamfer and the flat end apart, so that each keeps its own shading
    for (const b of [run([[q, -0.5], [q, o - 0.2]]), run([[q, o - 0.2], [q - 0.2, o]]), run([[q - 0.2, o], [0, o]])]) { b.rotateZ(-sx * Math.PI / 2); b.translate(sx * COVER.wide / 2, at[0], at[1]); buttons.push(b); }
    const ring = new THREE.RingGeometry(q - 0.02, q + 0.13, 40).toNonIndexed(); ring.rotateY(sx * Math.PI / 2); ring.translate(sx * (COVER.wide / 2 + 0.006), at[0], at[1]); dark.push(ring);
    for (const s of PINS) for (const [k, d, list] of [[1, 0.006, dark], [0.86, 0.012, pins]]) {
      const q = s / R, w = 0.55 * k, half = [[-w, -0.36 * k], [w, -0.36 * k], ...Array.from({ length: 13 }, (_, i) => [w * Math.cos(Math.PI * i / 12), 0.02 + 0.5 * k * Math.sin(Math.PI * i / 12)])];
      const g = new THREE.ShapeGeometry(new THREE.Shape(half.map(p => new THREE.Vector2(...p)))).toNonIndexed();
      g.rotateY(sx * Math.PI / 2); g.translate(sx * (COVER.wide / 2 + d), (R + 0.3) * Math.sin(q), (R + 0.3) * Math.cos(q) - R); list.push(g);
    }
  }
  steel.push(cover());
  const frame = new THREE.Group(); frame.name = 'clasp body';
  frame.rotation.set(Math.PI, 0, Math.PI); frame.position.set(0, L.clasp.y, L.clasp.z);
  // `dark` holds pieces in both frames: those placed on the band stay in the watch's own
  const onBand = dark.splice(0, 2);
  frame.add(mesh(steel, F.steel, 'clasp cover'), mesh(fine, F.steelAO, 'clasp works'), mesh(buttons, F.crown, 'clasp buttons'), mesh(pins, F.crown, 'clasp pin ends'), mesh(dark, M.gasket, 'clasp gaps'), script(M, F));
  group.add(frame, mesh(fork, F.steelAO, 'clasp forks'), mesh(onBand, M.gasket, 'clasp joints'));
  report.clasp = { triangles: triangles(group), cover: [COVER.s1 - COVER.s0, COVER.wide], at: [L.clasp.y, L.clasp.z] };
  return { group };
}
