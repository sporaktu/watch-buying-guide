// The case back: the screwed steel ring with its key notches and engraving, the sapphire with the faint lion, and the
// lining that shuts off the space round the movement. Built as you see it with the watch face down (x right, y up, z
// towards you, so z here is minus the watch's own z), then turned half round.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, lathe, flatRing, gridGeo, merge, BRUSH_TILE } from '../../kit/geo.js';
import { mmCanvas, onCircle } from '../../kit/type.js';
import { D } from './dims.js';
import { lionEmblem } from './emblem.js';
import { arcSans, sans, sansWidth } from './lettering.js';
import { blastedSteel } from './movement.js';

const FACE = -D.backZ, R = D.backR, WIN = D.backWinR;
// Read off Time+Tide's back picture with the back's edge (18.95) as the scale, along the picture's long axis.
const TEXT_R = 15.4;       // NOT IN DIMS: backTextR says 16.4, which is where the polished slope already runs
const FLAT = [14.4, 16.35]; // NOT IN DIMS: the flat brushed ring
const NOTCH_IN = 17.0;     // NOT IN DIMS: inner wall of a notch
const NOTCH_W = 2.3;       // NOT IN DIMS: width of a notch
const DRAFT = 0.17;        // [E] how far a notch's walls lean in towards its floor
const NOTCH_AT = 29;       // NOT IN DIMS: clock angle of the first notch, then every 60 degrees
const FLOOR = 0.6;         // NOT IN DIMS: height of a notch's floor, where the ring's upright edge ends (side view, +-0.15)
const GLASS_EDGE = 1.62;   // [E] the sapphire's edge; its middle is dims' backGlassZ
const LION = { r: 7.05, turn: 5 };   // NOT IN DIMS: outer radius of the emblem's ring, and its turn anticlockwise

const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; return o; };
const loose = (g) => (g.index ? g.toNonIndexed() : g);
const join = (list) => merge(list.map(loose));

/** Height of the polished slope at radius r: a hair convex, as a lapped face is, so that it holds a soft band of light. */
const SLOPE_END = 18.8, SLOPE_LOW = 0.8;
const slope = (r) => { const t = (r - FLAT[1]) / (SLOPE_END - FLAT[1]); return FACE - 0.02 - (FACE - 0.02 - SLOPE_LOW) * t + 0.05 * 4 * t * (1 - t); };

/** The slope, the notches cut into it, and the short edge below. The notches' sides are parallel and open to the edge. */
function outerRing() {
  const polished = [], walls = [], floors = [];
  const half = (r) => Math.asin(NOTCH_W / 2 / r), n = D.backNotches;
  const strip = (rows, a, b, nj, z) => gridGeo(rows.length, nj + 1, (i, j, o) => {
    const r = rows[i], t = a(r) + (b(r) - a(r)) * j / nj;
    o[0] = r * Math.cos(t); o[1] = r * Math.sin(t); o[2] = z(r);
  }, (i, j, o) => { o[0] = j; o[1] = i; }, {});
  // the walls lean by DRAFT, so they catch the light from straight behind too
  const foot = (r) => Math.asin((NOTCH_W / 2 - DRAFT) / r), IN = NOTCH_IN + DRAFT;
  const inner = [0, 1 / 3, 2 / 3, 1].map(t => FLAT[1] + (NOTCH_IN - FLAT[1]) * t), outer = [];
  for (let i = 0; i <= 10; i++) outer.push(NOTCH_IN + (SLOPE_END - NOTCH_IN) * i / 10);
  const uv = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, p.getX(i), p.getY(i)); return g; };
  for (let k = 0; k < n; k++) {
    const c = (90 - NOTCH_AT - 360 / n * k) * DEG, next = c + TAU / n;
    polished.push(strip(inner, () => c - half(NOTCH_IN), () => c + half(NOTCH_IN), 8, slope));
    polished.push(strip(inner, () => c + half(NOTCH_IN), () => next - half(NOTCH_IN), 40, slope));
    polished.push(strip(outer, r => c + half(r), r => next - half(r), 40, slope));
    polished.push(strip([SLOPE_END, R], r => c + half(r), r => next - half(r), 40, r => (r === R ? FLOOR : SLOPE_LOW)));
    floors.push(uv(strip([IN, 17.7, 18.3, R], r => c - foot(r), r => c + foot(r), 8, () => FLOOR)));
    // the notch's inner wall looks outward, its two sides look at each other
    walls.push(gridGeo(2, 9, (i, j, o) => { const q = i ? NOTCH_IN : IN, t = c + (i ? half : foot)(q) * (2 * j / 8 - 1); o[0] = q * Math.cos(t); o[1] = q * Math.sin(t); o[2] = i ? slope(NOTCH_IN) : FLOOR; }, (i, j, o) => { o[0] = j; o[1] = i; }, { flip: true }));
    const rs = [...outer, R];
    for (const s of [-1, 1]) {
      walls.push(gridGeo(2, rs.length, (i, j, o) => { const r = i ? rs[j] : Math.max(rs[j], IN), t = c + s * (i ? half : foot)(r); o[0] = r * Math.cos(t); o[1] = r * Math.sin(t); o[2] = i && r !== R ? slope(r) : FLOOR; }, (i, j, o) => { o[0] = j; o[1] = i; }, { flip: s > 0 }));
    }
  }
  polished.push(lathe([[[R, 0], [R, FLOOR]]], { segs: 240 }));
  return { polished, walls, floors };
}

const at = (g, z) => g.translate(0, 0, z);

export async function buildBack({ M, F, report }) {
  const group = new THREE.Group(), body = new THREE.Group();
  group.add(body);
  const o = outerRing();
  // the bright steps between the flat ring and the glass
  o.polished.push(lathe([[[FLAT[0], FACE], [FLAT[0] - 0.12, FACE - 0.03], [WIN + 0.12, GLASS_EDGE]], [[WIN + 0.12, GLASS_EDGE], [WIN, GLASS_EDGE - 0.1]],
    [[WIN, GLASS_EDGE - 0.1], [WIN, 1.05]], [[WIN, 1.05], [WIN + 0.14, 0.92]], [[WIN + 0.14, 0.92], [WIN + 0.14, 0.45]], [[WIN + 0.14, 0.45], [WIN + 0.02, 0.33], [WIN + 0.02, -0.02]]], { segs: 240 }));
  o.polished.push(...o.walls);
  body.add(mesh(join(o.polished), F.zaratsu, 'back-polished'));
  const blast = blastedSteel(M);
  body.add(mesh(join(o.floors), blast, 'back-notch-floors'));
  body.add(mesh(lathe([[[FLAT[1], slope(FLAT[1])], [FLAT[1], FACE]], [[FLAT[1], FACE], [(FLAT[0] + FLAT[1]) / 2, FACE], [FLAT[0], FACE]]], { segs: 240, tile: BRUSH_TILE }), M.brushed, 'back-text-ring'));
  // the lining: under the ring and down past the movement's edge, so nothing shows round the movement
  body.add(mesh(lathe([[[WIN + 0.02, -0.02], [D.moveR + 0.1, -0.02]], [[D.moveR + 0.1, -0.02], [D.moveR + 0.1, -3.4]], [[D.moveR + 0.1, -3.4], [D.moveR - 0.3, -3.4]]], { segs: 120 }), M.rehaut, 'back-lining'));

  // the engraving: dull blasted strokes on the brushed ring. Angles are clockwise from 12 as you look at the back,
  // read off plan-slga021.png; the last five read from the middle
  const HALF = 16.3, { c, x } = mmCanvas(4096, HALF);
  x.strokeStyle = x.fillStyle = '#ffffff';
  const type = { weight: 0.17 }, cap = 0.9, tall = 1.06, inward = { ...type, inward: true };
  arcSans(x, 'WATER RESISTANT', TEXT_R, -55.3, cap, { ...type, fit: 10.55 });
  // "10BAR" is one word: the figures stand on the same line as BAR, 1.36 times as tall, and all but touch it
  const ten = { weight: 0.14 }, tenCap = 1.22, bar = -21.6, deg = (mm) => mm / TEXT_R / DEG;
  arcSans(x, 'BAR', TEXT_R, bar, cap, type);
  arcSans(x, '10', TEXT_R + (tenCap - cap) / 2, bar - deg(sansWidth('BAR', cap, type) / 2 + 0.13 + sansWidth('10', tenCap, ten) / 2), tenCap, ten);
  arcSans(x, 'STAINLESS STEEL', TEXT_R, 42.6, cap, { ...type, fit: 11.05 });
  arcSans(x, 'MADE IN JAPAN', TEXT_R, 124.7, cap, { ...inward, fit: 9.3 });
  arcSans(x, 'J', TEXT_R, 101, cap, inward);
  arcSans(x, '000000', TEXT_R, 177.8, tall, { ...inward, fit: 5.85 });
  arcSans(x, '9RA2-0AB0', TEXT_R, 243.4, tall, { ...inward, fit: 7.95 });
  onCircle(x, TEXT_R, 221.7, () => { sans(x, 'A4', 0.75, type); x.lineWidth = 0.12; x.strokeRect(-0.82, -0.6, 1.64, 1.2); }, true);
  onCircle(x, TEXT_R, 213.4, () => {
    x.scale(1.08, 1.08); x.lineWidth = 0.21; x.beginPath(); x.moveTo(-0.45, -0.3); x.lineTo(-0.45, 0.2); x.bezierCurveTo(-0.45, 0.72, 0.45, 0.72, 0.45, 0.2); x.lineTo(0.45, -0.3); x.stroke();
    x.beginPath(); x.moveTo(-0.58, -0.6); x.lineTo(0.58, -0.6); x.lineWidth = 0.15; x.stroke();
  }, true);
  const picture = (canvas) => { const t = new THREE.CanvasTexture(canvas); t.anisotropy = M.maxAniso; t.colorSpace = THREE.SRGBColorSpace; return t; };
  const span = (g, h) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, 0.5 + p.getX(i) / (2 * h), 0.5 + p.getY(i) / (2 * h)); return g; };
  const cut = mesh(span(flatRing(FLAT[0] + 0.02, FLAT[1] - 0.02, FACE + 0.006, { segs: 240 }), HALF), new THREE.MeshPhysicalMaterial({
    name: 'blasted engraving', color: 0xe4e5e7, metalness: 0.75, roughness: 0.62, map: picture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }), 'back-engraving');
  cut.renderOrder = 4;
  body.add(cut);

  // the lion, printed faint white on the sapphire's inner face
  const l = mmCanvas(2048, 7.4);
  l.x.fillStyle = l.x.strokeStyle = '#ffffff';
  l.x.rotate(LION.turn * DEG);
  lionEmblem(l.x, LION.r);
  const lion = mesh(span(new THREE.CircleGeometry(7.3, 96), 7.4), new THREE.MeshStandardMaterial({ name: 'lion', color: 0xf2f3f5, metalness: 0, roughness: 0.7, map: picture(l.c), transparent: true, opacity: 0.18, depthWrite: false }), 'back-lion');
  at(lion.geometry, -D.backGlassIn + 0.03);
  lion.renderOrder = 10;
  body.add(lion);

  // the sapphire: a low dome outside, flat inside
  const dome = [];
  for (let i = 0; i <= 14; i++) { const r = (WIN + 0.13) * (1 - i / 14); dome.push([r, -D.backGlassZ - (-D.backGlassZ - GLASS_EDGE) * (r / (WIN + 0.13)) ** 2]); }
  const glass = mesh(lathe([dome], { segs: 160 }), M.crystal, 'crystal-back');
  glass.renderOrder = 20;
  body.add(glass);

  let n = 0;
  body.traverse(m => { if (m.isMesh) n += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
  if (report) report.back = { triangles: Math.round(n) };
  body.rotation.y = Math.PI;
  return { group };
}
