// The closed steel back, screwed in: an even satin middle, a text ring brushed round, a polished edge that rolls over to the case,
// six key slots, and the engraving: the diver before her wave lines, two rings and the wording. Drawn as one reads it from behind (x to the right, y
// toward 12, z out to the wrist); the group is turned half round once to face -Z, so nothing may be mirrored again.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, DEG, TAU, gridGeo, lathe, merge, rng } from '../../kit/geo.js';
import { mmCanvas, polar } from '../../kit/type.js';
import { D } from './dims.js';
import { lit } from './finish.js';
import { BEADS, BEAD_R, DIVER, DIVER_CUTS, WAVES } from './diver.js';
import { BACK_TEXT as T, capsRound, fish } from './glyphs.js';
import { alike, buffer, canvasTexture, part } from './shapes.js';

const TOP = -D.backZ;
// this part only: the outline of the back on maker/side.png, both ends alike: flat to 14.3, 2.04 out at the end of the brushing
// (backFlatR), 1.5 at 16.77, and a lip 0.66 out at the full radius. The slots end at 16.4 (maker/back.png) and are cut to 0.5.
const ROLL = { r: 14.3, lip: 0.66 }, SLOT = { r: 16.4, half: 1.2, z: 0.5 };
const rollZ = (r) => (r <= ROLL.r ? TOP : ROLL.lip + (TOP - ROLL.lip) * (1 - Math.min(1, (r - ROLL.r) / (D.backR - ROLL.r)) ** 2.3) ** 0.8);
/** The polished edge from r0 out to r1, steps shorter where it is steeper. */
const roll = (r0, r1, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, r = r0 + (r1 - r0) * (1 - (1 - t) ** 1.7); return [r, rollZ(r)]; });

const HALF = 15.6, SIZE = 2048;
/** The engraving, twice: its colour, and where there is any. Each cut is a bright lip on its lower right, a dark edge, a grey floor. */
function engraving() {
  const col = mmCanvas(SIZE, HALF), a = mmCanvas(SIZE, HALF), x = col.x, m = a.x;
  x.fillStyle = '#9b9da0'; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF); m.fillStyle = '#000'; m.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
  const path = (k, p) => { k.beginPath(); p.forEach((q, i) => (i ? k.lineTo(...q) : k.moveTo(...q))); k.closePath(); };
  const wave = (k, p) => {                       // smooth: a curve through the middles of its steps
    k.beginPath(); k.moveTo(...p[0]);
    for (let i = 1; i < p.length - 1; i++) { const e = i === p.length - 2 ? p[i + 1] : [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2]; k.quadraticCurveTo(...p[i], ...e); }
    if (p.length === 2) k.lineTo(...p[1]);
    k.stroke();
  };
  /** Every line of it, d mm wider than it is cut. */
  const lines = (k, d) => {
    k.lineCap = 'round'; k.lineWidth = 0.12 + d; for (const w of WAVES) wave(k, w);
    k.lineWidth = T.ringW + d; for (const r of T.rings) { k.beginPath(); k.arc(0, 0, r, 0, 7); k.stroke(); }
    const pen = 0.17 + d / T.h;
    for (const [s, at, span] of T.lines) capsRound(k, s, T.r, at, span, T.h, pen);
    for (const g of T.dots) { k.beginPath(); k.arc(...polar(T.r, g), T.dotR + d / 2, 0, 7); k.fill(); }
    k.save(); k.translate(...polar(T.r, T.fish)); k.rotate(-T.fish * DEG); fish(k, T.h, 0.1 + d / T.h); k.restore();
  };
  const edges = (k, w) => { k.lineWidth = w; k.lineJoin = 'round'; for (const p of [DIVER, ...DIVER_CUTS]) { path(k, p); k.stroke(); } };
  const beads = (k, r) => { for (const [px, py] of BEADS) { k.beginPath(); k.arc(px, py, r, 0, 7); k.fill(); } };
  const ink = (k, c) => { k.fillStyle = k.strokeStyle = c; };
  const LIP = '#ffffff', EDGE = '#4b4d51', LINE = '#8f9194', FLOOR = '#b4b6b8', o = 0.035;
  // where: the diver whole, less what is bright in her, then every line with its lip
  ink(m, '#fff'); path(m, DIVER); m.fill(); ink(m, '#000'); for (const p of DIVER_CUTS) { path(m, p); m.fill(); } beads(m, BEAD_R);
  ink(m, '#fff'); lines(m, 0.02); edges(m, 0.06); m.save(); m.translate(o, -o); lines(m, 0.02); edges(m, 0.05); m.restore();
  // colour: lips, dark edges, floors
  ink(x, LIP); x.save(); x.translate(o, -o); lines(x, 0.02); edges(x, 0.05); x.restore();
  ink(x, EDGE); lines(x, 0.02);
  ink(x, LINE); x.save(); x.translate(0.01, -0.01); lines(x, -0.055); x.restore();
  ink(x, FLOOR); path(x, DIVER); x.fill();
  ink(x, LIP); x.save(); x.beginPath(); for (const p of DIVER_CUTS) p.forEach((q, i) => (i ? x.lineTo(...q) : x.moveTo(...q))); x.clip('evenodd'); x.translate(o, -o); edges(x, 0.05); x.restore();
  ink(x, EDGE); edges(x, 0.055); beads(x, BEAD_R + 0.02);
  // the tool went in at the upper end of every wave line: a dark pit there
  ink(x, '#2c2d30'); for (const w of WAVES) { x.beginPath(); x.arc(...w[0], 0.065, 0, 7); x.fill(); }
  return [col.c, a.c];
}

/** The satin of the middle: very fine short scratches in every direction. */
function scratches(M) {
  const { c, x } = mmCanvas(SIZE, HALF), r = rng(17);
  x.fillStyle = '#ececed'; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF); x.lineCap = 'round';
  for (let i = 0; i < 15000; i++) {
    const a = r() * Math.PI, l = 0.2 + 0.9 * r() ** 2, px = (r() * 2 - 1) * 12.6, py = (r() * 2 - 1) * 12.6, k = 0.07 + 0.13 * r();
    x.strokeStyle = r() > 0.5 ? `rgba(255,255,255,${(k * 1.5).toFixed(3)})` : `rgba(110,113,118,${k.toFixed(3)})`; x.lineWidth = 0.014 + 0.014 * r();
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + l * Math.cos(a), py + l * Math.sin(a)); x.stroke();
  }
  return canvasTexture(c, M);
}
/** A flat disc or sheet lying on the back at z, its picture coordinates those of a canvas HALF mm to each side. */
function flat(r, z, segs = 128) {
  const g = new THREE.CircleGeometry(r, segs), p = g.attributes.position, u = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { u.setXY(i, 0.5 + p.getX(i) / (2 * HALF), 0.5 + p.getY(i) / (2 * HALF)); p.setZ(i, z); }
  return g;
}

export function buildBack({ M, F }) {
  const group = new THREE.Group(); group.name = 'back'; group.rotation.y = Math.PI;
  // the text ring is brushed round: cut fine, or every piece shows as a wedge
  const cut = (a, b) => { const n = Math.max(a, b) > ROLL.r ? 6 : 1; return Array.from({ length: n + 1 }, (_, i) => { const r = a + (b - a) * i / n; return [r, rollZ(r)]; }); };
  const face = lathe([[D.backFlatR, T.rings[1]], [T.rings[1], ROLL.r], [ROLL.r, T.rings[0]]].map(([a, b]) => cut(a, b)), { segs: 480 });
  const middle = flat(T.rings[0], TOP);
  // the polished edge: whole inside the slots' ends, then six pieces between straight-sided slots
  const bright = [lathe([[[D.backR, -0.3], [D.backR, SLOT.z]], roll(D.backFlatR, SLOT.r + 0.02, 6).reverse()], { segs: 360 })], floors = [];
  const rows = roll(SLOT.r, D.backR, 14), slope = (r) => (rollZ(Math.min(r + 0.01, D.backR)) - rollZ(r - 0.01)) / (Math.min(r + 0.01, D.backR) - r + 0.01);
  for (let k = 0; k < 6; k++) {
    const mid = (90 - 60 * k) * DEG, turn = -60 * k * DEG, c = Math.cos(turn), d = Math.sin(turn), na = 26;
    const ang = (r, j) => { const w = Math.asin(SLOT.half / r); return mid - w - (60 * DEG - 2 * w) * j / na; };
    const edge = [...rows, [D.backR, SLOT.z]];
    const g = gridGeo(edge.length, na + 1, (i, j, o) => { const [r, z] = edge[i], a = ang(r, j); o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = z; }, (i, j, o) => { o[0] = ang(edge[i][0], j) * 2; o[1] = edge[i][0] / BRUSH_TILE; }, { flip: true });
    const n = g.attributes.normal;
    for (let i = 0; i < edge.length; i++) for (let j = 0; j <= na; j++) { const r = edge[i][0], a = ang(r, j), s = i >= edge.length - 2 ? 50 : -slope(r), l = Math.hypot(s, 1); n.setXYZ(i * (na + 1) + j, s * Math.cos(a) / l, s * Math.sin(a) / l, 1 / l); }
    bright.push(g);
    const P = [], N = [], U = [], C = [], at = (x, y, z, m) => { const v = m[2] > 0.9 ? 0.86 - 0.3 * Math.max(0, 1 - (y - SLOT.r) / 0.5) : 0.25 + 0.6 * Math.min(1, (z - SLOT.z) / 1.1); C.push(v, v, v); P.push(x * c - y * d, x * d + y * c, z); N.push(m[0] * c - m[1] * d, m[0] * d + m[1] * c, m[2]); U.push(x / BRUSH_TILE, (y + z) / BRUSH_TILE); };
    const quad = (a, b, e, f, m) => { for (const v of [a, b, e, a, e, f]) at(...v, m); }, h = SLOT.half, arc = (r, x) => Math.sqrt(r * r - x * x);
    // the slot: its floor, its two sides under the rolled edge, and its inner end
    for (let i = 0; i < 6; i++) {
      const x0 = -h + 2 * h * i / 6, x1 = -h + 2 * h * (i + 1) / 6, a0 = arc(SLOT.r, x0), a1 = arc(SLOT.r, x1);
      quad([x0, a0, SLOT.z], [x1, a1, SLOT.z], [x1, arc(D.backR, x1), SLOT.z], [x0, arc(D.backR, x0), SLOT.z], [0, 0, 1]);
      quad([x1, a1, SLOT.z], [x0, a0, SLOT.z], [x0, a0, rollZ(SLOT.r)], [x1, a1, rollZ(SLOT.r)], [0.14 * (x0 + x1), 0.98, 0.12]);
    }
    for (let i = 0; i + 1 < rows.length; i++) {
      const [r0, z0] = rows[i], [r1, z1] = rows[i + 1], y0 = arc(r0, h), y1 = arc(r1, h);
      quad([-h, y0, SLOT.z], [-h, y1, SLOT.z], [-h, y1, z1], [-h, y0, z0], [1, 0, 0]);
      quad([h, y1, SLOT.z], [h, y0, SLOT.z], [h, y0, z0], [h, y1, z1], [-1, 0, 0]);
    }
    floors.push(buffer(P, N, U, C));
  }
  const round = lit(F.satin.clone(), F.broad, 0.9, 0.8), fine = scratches(M);
  const field = lit(new THREE.MeshPhysicalMaterial({ color: '#dcdee0', metalness: 1, roughness: 0.36, map: fine }), F.broad, 0.95, 0.95, 'soft');
  // the engraving lies on the steel as a clear sheet of the same steel, tinted: it lightens and darkens with the face round it
  const [c, a] = engraving(), map = canvasTexture(c, M), where = canvasTexture(a, M, { srgb: false }), sheet = lathe([[cut(D.backFlatR, T.rings[1])[5], ...cut(T.rings[1], ROLL.r)], cut(ROLL.r, T.rings[0]), cut(T.rings[0], 0.02)], { segs: 480 });      // cut like the face below, or it dips through
  { const { position: p, uv: u } = sheet.attributes; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, rollZ(Math.hypot(x, y)) + 0.012); u.setXY(i, 0.5 + x / (2 * HALF), 0.5 + y / (2 * HALF)); } }
  const cutSteel = field.clone();
  Object.assign(cutSteel, { map, alphaMap: where, roughness: 0.42, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  cutSteel.color.set('#ffffff');
  group.add(part(middle, field, 'back field'), part(face, round, 'back text ring'), part(merge(alike(bright)), F.polished, 'back edge'),
    part(merge(alike(floors, ['position', 'normal', 'uv', 'color'])), F.side, 'back slots'), part(sheet, cutSteel, 'engraving', { cast: false }));
  return { group, dispose() { for (const t of [map, where, fine, cutSteel, field, round]) t.dispose(); } };
}
