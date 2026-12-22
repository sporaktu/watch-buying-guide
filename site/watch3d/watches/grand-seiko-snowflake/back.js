// The case back: titanium, screwed down, with a window. From the outside in: the polished ring with its words and six tool
// notches, a groove with radial ribs, a polished lip, the sapphire, and a polished inner step the movement is seen past.
//
// Laid out facing +Z in a group turned half a turn about Y, so a height h here is minus the watch's z. Angles are degrees
// anticlockwise from the right with 12 o'clock up and the crown on the left. They were read on Worn & Wound's straight
// picture (the ring unrolled about the pivot) and checked on their second one. The watches on the pictures carry serial
// numbers between 257 and 276 degrees: this one carries none, and the place is left plain.
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, gridGeo, lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';
import { plainArc, plainText, plainWidth } from './letters.js';
import { strokePen, grooves } from './movement.js';

const NOTCH = D.notchDeg + 93.9;     // dims.js gives it as the photograph lies; the photograph is turned by 93.9 degrees
// NOT IN DIMS: the notches reach in to r 16.2 and are 2.2 wide; their floor's depth is an estimate
const NOTCH_R = 16.2, NOTCH_HALF = 1.1 / 16.8, NOTCH_H = 1.7;
// NOT IN DIMS: 60 ribs, not 100. Unrolled, they stand 5.92 degrees apart on one picture and 6.0 on the other
const RIBS = 60, RIB_AT = 4.6;
const WORDS_R = 16.2;                // NOT IN DIMS: middle of the letters, 15.7 to 16.7 on the pictures

const EDGE_H = -D.backEdgeZ, FACE_H = -D.backRingZ, SLOPE = (FACE_H - EDGE_H) / (D.backR - D.backRingR0);
const ringH = (r) => FACE_H - (r - D.backRingR0) * SLOPE;

export async function buildBack({ M, F }) {
  const group = new THREE.Group(), body = new THREE.Group();
  group.name = 'back'; body.name = 'back body'; body.rotation.y = Math.PI; group.add(body);
  const parts = {}, put = (name, ...g) => { (parts[name] ||= []).push(...g.map((x) => (x.index ? x.toNonIndexed() : x))); };
  const turn = (runs, segs = 240) => lathe(runs, { segs });

  // --- the ring, its outer wall and the notches. One sector is a notch and the plain stretch after it
  const outer = D.backR, eased = outer - 0.08, foot = -D.footZ - 0.25;
  const grid = (cols, a0, a1, rows, at) => gridGeo(rows, cols + 1, (i, j, o) => { const a = a0 + (a1 - a0) * j / cols, [r, h] = at(i, j / cols); o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = h; }, null, { flip: false });
  // the notch's inner end, with its two corners rounded; t runs 0..1 across it
  const inEnd = (t) => { const s = Math.min(t, 1 - t) * 2 * NOTCH_HALF * NOTCH_R, c = 0.28; return NOTCH_R + (s < c ? c - Math.sqrt(c * c - (c - s) * (c - s)) : 0); };
  for (let k = 0; k < 6; k++) {
    const mid = (NOTCH + 60 * k) * DEG, a = mid - NOTCH_HALF, b = mid + NOTCH_HALF, next = a + TAU / 6;
    put('mirror', grid(48, b, next, 2, (i) => (i ? [eased, ringH(eased)] : [D.backRingR0, FACE_H])));
    put('mirror', grid(48, b, next, 3, (i) => [[eased, ringH(eased)], [outer - 0.02, ringH(eased) - 0.03], [outer, ringH(eased) - 0.1]][i]));
    put('mirror', grid(48, b, next, 2, (i) => (i ? [outer, foot] : [outer, ringH(eased) - 0.1])));
    put('mirror', grid(24, a, b, 2, (i, t) => { const r = i ? inEnd(t) : D.backRingR0; return [r, ringH(r)]; }));
    put('blast', grid(24, a, b, 2, (i, t) => { const r = inEnd(t); return i ? [r, NOTCH_H] : [r, ringH(r)]; }));
    put('blast', grid(24, a, b, 2, (i, t) => [i ? outer : inEnd(t), NOTCH_H]));
    put('mirror', grid(10, a, b, 2, (i) => [outer, i ? foot : NOTCH_H]));
    for (const [ang, side] of [[a, 1], [b, -1]]) {      // the two side walls
      const edge = [[NOTCH_R + 0.28, ringH(NOTCH_R + 0.28)], [eased, ringH(eased)], [outer - 0.02, ringH(eased) - 0.03], [outer, ringH(eased) - 0.1]];     // follows the ring's rounded rim
      const g = gridGeo(2, 4, (i, j, o) => { const [r, h] = edge[j]; o[0] = r * Math.cos(ang); o[1] = r * Math.sin(ang); o[2] = i ? NOTCH_H : h; }, null, { flip: side > 0 });
      put('blast', g);
    }
  }

  // --- the groove, its ribs, and the lip round the glass
  const floor = FACE_H - D.ridgeDrop, r1 = D.backRingR0 - 0.04, r0 = D.ridgeR0;
  put('mirror', turn([[[r1, floor], [r1, FACE_H - 0.04]], [[r1, FACE_H - 0.04], [D.backRingR0, FACE_H]]].map((q) => q.slice().reverse())));
  put('blast', turn([[[r1, floor], [r0, floor]]]));
  const P = [], N = [], U = [], up = FACE_H - 0.07;
  for (let k = 0; k < RIBS; k++) {
    const a = (RIB_AT + k * 360 / RIBS) * DEG, c = Math.cos(a), s = Math.sin(a);
    const at = (r, across, h) => [r * c - across * s, r * s + across * c, h];
    const quad = (q, m) => { const l = Math.hypot(...m); for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...q[i]); N.push(m[0] / l, m[1] / l, m[2] / l); U.push(0, 0); } };
    const R0 = r0 + 0.02, R1 = D.ridgeR1, w0 = 0.42, w1 = 0.2, e = 0.1;     // half widths at the foot and the top
    quad([at(R0, -w1, up), at(R1 - e, -w1, up), at(R1 - e, w1, up), at(R0, w1, up)], [0, 0, 1]);
    for (const q of [1, -1]) { const f = [at(R0, q * w1, up), at(R1 - e, q * w1, up), at(R1, q * w0, floor), at(R0, q * w0, floor)], d = up - floor, w = w0 - w1; quad(q > 0 ? f : f.slice().reverse(), [-s * q * d, c * q * d, w]); }
    quad([at(R1 - e, -w1, up), at(R1, -w0, floor), at(R1, w0, floor), at(R1 - e, w1, up)], [c, s, e / (up - floor)]);
  }
  const ribs = new THREE.BufferGeometry();
  ribs.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); ribs.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); ribs.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  put('blast', ribs);
  const top = -D.backZ, under = top - D.backGlassThick, sill = 12.95;      // the window shows 12.9 of the movement [R]
  put('mirror', turn([
    [[r0 + 0.02, floor], [r0 + 0.02, top - 0.14]],
    [[r0 + 0.02, top - 0.14], [r0 - 0.03, top - 0.05], [r0 - 0.12, top - 0.01]], [[r0 - 0.12, top - 0.01], [D.backLipR0 + 0.06, top]],
    [[D.backLipR0 + 0.06, top], [D.backLipR0, top - 0.06]], [[D.backLipR0, top - 0.06], [D.backLipR0, under - 0.02]],
    [[D.backLipR0, under - 0.02], [13.2, under - 0.1], [13.02, under - 0.22], [sill, under - 0.34]], [[sill, under - 0.34], [sill, under - 0.42]]]));

  // --- inside, dark: the step's underside, the wall round the movement, and the seat that closes it against the case
  const wall = 15.1, deep = -D.dialZ + 0.4;
  put('dark', turn([[[sill, under - 0.42], [wall, under - 0.42]], [[wall, under - 0.42], [wall, deep]], [[wall, foot], [outer - 0.02, foot]]], 120));

  // --- the words, cut into the polished ring and filled matt grey
  const pen = strokePen();
  const word = (str, deg, span, cap, weight, inward) => {     // span: degrees from the first letter's edge to the last's
    const wide = span * DEG * WORDS_R, track = (wide - plainWidth(str, cap, 0)) / cap / Math.max(1, str.length - 1);
    plainArc(pen, str, WORDS_R, deg, cap, { weight, track: str.length > 1 ? track : 0, inward });
  };
  word('WATER RESIST.10BAR', 147, 46, 0.95, 0.19, false);
  word('TITANIUM', 25.8, 20.4, 0.92, 0.16, false);
  word('9R65-0AE0', 196.2, 22.4, 0.92, 0.16, true);
  word('MADE IN JAPAN', 322.6, 33.2, 0.92, 0.13, true);
  word('J', 345.2, 2, 0.92, 0.13, true);
  const place = (deg, turned, draw) => { pen.save(); pen.translate(WORDS_R * Math.cos(deg * DEG), WORDS_R * Math.sin(deg * DEG)); pen.rotate((deg + turned) * DEG); draw(); pen.restore(); };
  const line = (w, pts) => { pen.lineWidth = w; pen.beginPath(); for (const p of pts) pen.lineTo(p[0], p[1]); pen.stroke(); };
  place(216.3, 90, () => {
    plainText(pen, 'A4', 0, 0, 0.62, { weight: 0.16, track: 0.1 });
    line(0.1, [[-0.86, -0.5], [0.86, -0.5]]); line(0.1, [[-0.86, 0.5], [0.86, 0.5]]); line(0.1, [[-0.86, -0.55], [-0.86, 0.55]]); line(0.1, [[0.86, -0.55], [0.86, 0.55]]);
  });
  place(226.1, -90, () => {                                   // resists magnetism: a U, open outwards, with a bar over it
    const u = [[-0.42, 0.32]]; for (let i = 0; i <= 14; i++) { const t = Math.PI * (1 + i / 14); u.push([0.42 * Math.cos(t), -0.2 + 0.42 * Math.sin(t)]); } u.push([0.42, 0.32]);
    line(0.2, u); line(0.15, [[-0.6, 0.64], [0.6, 0.64]]);
  });
  const ink = grooves(pen.strokes, 0, 0.3), ip = ink.attributes.position, im = ink.attributes.normal;
  for (let i = 0; i < ip.count; i++) {                         // laid on the cone of the ring
    const x = ip.getX(i), y = ip.getY(i), r = Math.hypot(x, y), nx = im.getX(i) + SLOPE * x / r, ny = im.getY(i) + SLOPE * y / r, l = Math.hypot(nx, ny, im.getZ(i));
    ip.setZ(i, ip.getZ(i) + ringH(r) + 0.012); im.setXYZ(i, nx / l, ny / l, im.getZ(i) / l);
  }

  const mats = { mirror: F.tiMirror, blast: F.tiBlast, dark: F.dark };
  const fill = F.tiBlast.clone(); fill.color.set(0x4c4a47); fill.roughness = 0.7; fill.metalness = 0.1;     // paint, not metal: no lamp blazes in it; darker than the notches, or the words fade where the ring mirrors grey
  for (const [name, list] of Object.entries(parts)) { const m = new THREE.Mesh(merge(list), mats[name]); m.name = `back ${name}`; body.add(m); }
  body.add(Object.assign(new THREE.Mesh(ink, fill), { name: 'back words' }));

  // --- the sapphire: clear, only a faint reflection on its face
  const glass = new THREE.Mesh(new THREE.CircleGeometry(D.backGlassR + 0.02, 96), M.crystal);
  glass.name = 'crystal back outer'; glass.position.z = top - 0.03; glass.renderOrder = 20; body.add(glass);
  return { group, dispose() { fill.dispose(); } };
}
