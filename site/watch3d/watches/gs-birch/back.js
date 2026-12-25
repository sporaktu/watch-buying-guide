// The case back: the screwed ring with its six key notches and engraving, and the sapphire with the white lion. The Spring
// Drive has a broad flat satin ring with the engraving on it; the Hi-Beat's movement is wider, so its window is too, and the
// engraving stands on the polished slope between the notches (BACKS in dims.js). Built as you see it with the watch face
// down (x right, y up, z towards you, so z here is minus the watch's own z), then turned half round. Angles in this file are
// clockwise from 12 as you look at the back.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, lathe, gridGeo, merge } from '../../kit/geo.js';
import { mmCanvas, onCircle } from '../../kit/type.js';
import { D, BACKS } from './dims.js';
import { lionEmblem } from '../gs-lake-suwa/emblem.js';
import { arcSans, sans } from '../gs-lake-suwa/lettering.js';

const FACE = -D.backZ, RIM = -D.backRimZ, HALF = 18.2;
const NOTCH_W = 2.32, DRAFT = 0.16, FLOOR = 0.75;   // NOT IN DIMS: [R] width of a notch; [E] lean of its walls, height of its floor
const GLASS_EDGE = 1.62;                            // [E] the sapphire's edge; its middle is dims' backGlassZ
const LION_R = 6.95;                                // [R] outer radius of the emblem's ring; upright with 12 at the top
// Where each word stands [R, both back pictures unrolled]: middle in degrees, width in mm
const WORDS = {
  '9RB2': { water: [-59.9, 13.05], eb: 47, metal: [64.5, 5.76], origin: [123, 9.42], letter: 100, serial: [180.5, 5.24], mark: -139, box: -130.8, code: [-111.2, 6.36], cap: 0.87, tall: 0.97 },
  '9SA5': { water: [-59.5, 13.5], eb: 51, metal: [65.6, 5.8], origin: [123.5, 9.2], letter: 103, serial: [179.8, 7.3], mark: -139.5, box: -131, code: [-112.75, 6.75], cap: 0.9, tall: 1.1 },
};

const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; return o; };
const join = (list) => merge(list.map(g => (g.index ? g.toNonIndexed() : g)));

/** The slope from r0 out to the rim, the notches cut into it with their floors, and the rounded edge below. */
function slopeRing(B) {
  const smooth = [], walls = [], floors = [], n = D.backNotches, r0 = B.flatR, r1 = D.backRimR, end = D.backR;
  const z = (r) => { const t = (r - r0) / (r1 - r0); return FACE - (FACE - RIM) * t + 0.03 * 4 * t * (1 - t); };   // a hair convex, as a lapped face is
  const half = (r) => Math.asin(NOTCH_W / 2 / r), foot = (r) => Math.asin((NOTCH_W / 2 - DRAFT) / r), IN = B.notchR + DRAFT;
  const edge = [[r1, RIM], [r1 + 0.12, RIM - 0.07], [end - 0.08, RIM - 0.2], [end, RIM - 0.36]], ez = new Map(edge.map(([r, h]) => [r, h]));
  const at = (r) => (ez.has(r) ? ez.get(r) : z(r));
  const strip = (rows, a, b, nj, h) => gridGeo(rows.length, nj + 1, (i, j, o) => {
    const r = rows[i], t = a(r) + (b(r) - a(r)) * j / nj;
    o[0] = r * Math.cos(t); o[1] = r * Math.sin(t); o[2] = h(r);
  }, (i, j, o) => { const r = rows[i], t = a(r) + (b(r) - a(r)) * j / nj; o[0] = r * Math.cos(t) / 9; o[1] = r * Math.sin(t) / 9; }, {});
  const run = (a, b, k) => Array.from({ length: k + 1 }, (_, i) => a + (b - a) * i / k);
  const inner = run(r0, B.notchR, B.notchR - r0 > 0.5 ? 3 : 2), outer = run(B.notchR, r1, 9), rims = edge.map(e => e[0]);
  for (let k = 0; k < n; k++) {
    const c = (90 - 30 - 360 / n * k) * DEG, next = c + TAU / n, mid = B.notchR;
    smooth.push(strip(inner, () => c - half(mid), () => c + half(mid), 8, at), strip(inner, () => c + half(mid), () => next - half(mid), 44, at),
      strip(outer, r => c + half(r), r => next - half(r), 44, at), strip(rims, r => c + half(r), r => next - half(r), 44, at));
    floors.push(strip([IN, 17.2, r1, end], r => c - foot(r), r => c + foot(r), 8, () => FLOOR));
    walls.push(gridGeo(2, 9, (i, j, o) => { const q = i ? mid : IN, t = c + (i ? half : foot)(q) * (2 * j / 8 - 1); o[0] = q * Math.cos(t); o[1] = q * Math.sin(t); o[2] = i ? z(mid) : FLOOR; }, (i, j, o) => { o[0] = i; o[1] = j; }, { flip: true }));
    const rs = [...outer, ...rims.slice(1)];
    for (const s of [-1, 1]) walls.push(gridGeo(2, rs.length, (i, j, o) => { const r = i ? rs[j] : Math.max(rs[j], IN), t = c + s * (i ? half : foot)(r); o[0] = r * Math.cos(t); o[1] = r * Math.sin(t); o[2] = i ? Math.max(FLOOR, at(rs[j])) : FLOOR; }, (i, j, o) => { o[0] = i; o[1] = j; }, { flip: s > 0 }));
  }
  smooth.push(lathe([[[end, -0.4], [end, RIM - 0.36]]], { segs: 200 }));
  return { smooth, walls, floors, z };
}

/** The words, white on nothing, in millimetres; `out` grows every stroke by that much, for the rim of light round them. */
function engrave(x, look, B, grow) {
  const W = WORDS[look.cal], ring = look.ring, R = B.textR, cap = W.cap, weight = 0.15 + grow / cap, type = { weight }, inward = { weight, inward: true };
  arcSans(x, 'WATER RESIST 10BAR', R, W.water[0], cap, { ...type, fit: W.water[1] });
  if (ring.metal === 'ST.STEEL') {
    const [mid, long] = W.metal, deg = (mm) => mm / R / DEG;      // ST.STEEL: the dot stands at 0.31 of its length
    arcSans(x, 'ST', R, mid - deg(0.375 * long), cap, { ...type, fit: 0.25 * long });
    onCircle(x, R, mid - deg(0.195 * long), () => { const q = weight * cap; x.fillRect(-q / 2, -cap / 2, q, q); });
    arcSans(x, 'STEEL', R, mid + deg(0.17 * long), cap, { ...type, fit: 0.66 * long });
    onCircle(x, R, W.eb, () => {
      sans(x, 'EB', 0.6, { weight: 0.16 + grow / 0.6 });
      x.lineWidth = 0.11 + grow; x.lineJoin = 'miter'; x.beginPath();
      [[-1.05, 0], [-0.7, 0.54], [0.7, 0.54], [1.05, 0], [0.7, -0.54], [-0.7, -0.54]].forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
      x.closePath(); x.stroke();
    });
  } else arcSans(x, ring.metal, R, 60, cap, { ...type, fit: 6.4 });
  arcSans(x, 'MADE IN JAPAN', R, W.origin[0], cap, { ...inward, fit: W.origin[1] });
  if (ring.origin) arcSans(x, ring.origin, R, W.letter, cap, inward);
  arcSans(x, ring.serial, R, W.serial[0], W.tall, { ...inward, weight: 0.13 + grow / W.tall, fit: W.serial[1] });
  if (ring.code) arcSans(x, ring.code, R, W.code[0], cap, { ...inward, weight: 0.13 + grow / cap, fit: W.code[1] });
  if (ring.box) onCircle(x, R, W.box, () => { sans(x, ring.box, 0.52, { weight: 0.15 + grow / 0.52 }); x.lineWidth = 0.08 + grow; x.lineJoin = 'miter'; x.strokeRect(-0.63, -0.42, 1.26, 0.84); }, true);
  onCircle(x, R, W.mark, () => {                     // an arch with a line under it, the same way up on both watches
    x.lineCap = 'butt'; x.lineWidth = 0.19 + grow; x.beginPath(); x.moveTo(-0.335, -0.42); x.lineTo(-0.335, 0.08); x.arc(0, 0.08, 0.335, Math.PI, 0, true); x.lineTo(0.335, -0.42); x.stroke();
    x.lineWidth = 0.1 + grow; x.beginPath(); x.moveTo(-0.43, -0.64); x.lineTo(0.43, -0.64); x.stroke();
  }, true);
}

export async function buildBack({ M, S, look, renderer, report }) {
  const group = new THREE.Group(), body = new THREE.Group(), B = BACKS[look.cal], W = B.winR, onSlope = B.textR > B.flatR, own = [];
  group.add(body); body.rotation.y = Math.PI;
  const { smooth, walls, floors, z } = slopeRing(B), keep = (m) => { own.push(m); return m; };
  // from the flat ring down to the glass, and the seat under it
  smooth.push(lathe([[[W + 0.13, FACE], [W + 0.02, FACE - 0.05], [W, FACE - 0.12]], [[W, FACE - 0.12], [W, 0.6]]], { segs: 200 }));
  const ring = lathe([[[B.flatR, FACE], [(B.flatR + W + 0.13) / 2, FACE], [W + 0.13, FACE]]], { segs: 240 });
  if (onSlope) smooth.push(ring); else body.add(mesh(ring, S.brushed, 'back flat ring'));
  body.add(mesh(join([...smooth, ...walls]), S.zaratsu, 'back slope'));
  const blast = keep(S.polished.clone()); blast.name = 'blasted notch floors'; blast.roughness = 0.5; blast.color.multiplyScalar(0.8);
  body.add(mesh(join(floors), blast, 'back notch floors'));
  body.add(mesh(lathe([[[D.holderR, 0.42], [W, 0.6]]], { segs: 96 }), M.dark, 'back lining'));

  // the engraving: strokes with a darker foot along their edges and a thin bright rim outside
  const size = Math.min(4096, renderer ? renderer.capabilities.maxTextureSize : 4096), maps = [];
  const paint = (px, half, draw) => { const { c, x } = mmCanvas(px, half); draw(x); const t = new THREE.CanvasTexture(c); t.anisotropy = M.maxAniso; t.colorSpace = THREE.SRGBColorSpace; maps.push(t); return t; };
  const flat = (g, half) => { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / (2 * half), 0.5 + p.getY(i) / (2 * half)); return g; };
  const words = paint(size, HALF, (x) => {
    for (const [ink, grow, dx, dy] of [['rgba(255,255,255,0.5)', 0.05, 0.015, -0.02], ['#5d6064', 0, 0, 0], ['#8f9296', -0.055, 0, 0]]) { x.save(); x.translate(dx, dy); x.strokeStyle = x.fillStyle = ink; engrave(x, look, B, grow); x.restore(); }
  });
  const cut = keep(new THREE.MeshPhysicalMaterial({ name: 'engraving', color: 0xffffff, metalness: 0.35, roughness: 0.6, map: words, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  const span = onSlope ? [B.textR + 0.75, B.textR + 0.35, B.textR, B.textR - 0.4, B.flatR + 0.01] : [B.flatR - 0.03, B.textR, W + 0.15];
  const lettering = mesh(flat(lathe([span.map(r => [r, (onSlope ? z(r) : FACE) + 0.006])], { segs: 240 }), HALF), cut, 'back engraving');
  lettering.renderOrder = 4; lettering.castShadow = false; body.add(lettering);

  // the lion, printed thin and white on the sapphire's inner face
  const print = keep(new THREE.MeshStandardMaterial({ name: 'white lion', color: 0xf4f5f6, metalness: 0, roughness: 0.7, transparent: true, opacity: 0.4, depthWrite: false,
    map: paint(Math.min(2048, size), 7.2, (x) => { x.fillStyle = x.strokeStyle = '#ffffff'; lionEmblem(x, LION_R); }) }));
  const lion = mesh(flat(new THREE.CircleGeometry(7.1, 96), 7.2), print, 'back emblem');
  lion.position.z = -D.backGlassIn + 0.03; lion.renderOrder = 10; lion.castShadow = false; body.add(lion);

  // the sapphire: a low dome outside
  const R = W + 0.02, dome = Array.from({ length: 15 }, (_, i) => { const r = R * (1 - i / 14); return [r, -D.backGlassZ - (-D.backGlassZ - GLASS_EDGE) * (r / R) ** 2]; });
  const glass = mesh(lathe([dome], { segs: 160 }), M.crystal, 'crystal back');
  glass.renderOrder = 20; glass.castShadow = false; body.add(glass);

  let n = 0; const geos = [];
  body.traverse(m => { if (m.isMesh) { geos.push(m.geometry); n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; } });
  if (report) report.back = { triangles: Math.round(n) };
  return { group, dispose() { for (const x of [...geos, ...own, ...maps]) x.dispose(); } };
}
