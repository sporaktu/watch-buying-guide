// The closed steel back, screwed in: a flat middle brushed in rings, a polished edge that rolls over to the case, six key slots, and
// the engraving: the diver before her wave lines, two rings and the wording. Drawn as one reads it from behind (x to the right, y
// toward 12, z out to the wrist); the group is turned half round once to face -Z, so nothing may be mirrored again.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, DEG, TAU, gridGeo, lathe, merge } from '../../kit/geo.js';
import { mmCanvas, polar } from '../../kit/type.js';
import { D } from './dims.js';
import { BEADS, BEAD_R, DIVER, DIVER_CUTS, WAVES } from './diver.js';
import { BACK_TEXT as T, capsRound, fish } from './glyphs.js';
import { alike, buffer, canvasTexture, part } from './shapes.js';

const TOP = -D.backZ;
// NOT IN DIMS: the outline of the back on maker/side.png, both ends alike: flat to 14.3, 2.04 out at the end of the brushing
// (backFlatR), 1.5 at 16.77, and a lip 0.66 out at the full radius. The slots end at 16.4 (maker/back.png) and are cut to 0.5.
const ROLL = { r: 14.3, lip: 0.66 }, SLOT = { r: 16.4, half: 1.2, z: 0.5 };
const rollZ = (r) => (r <= ROLL.r ? TOP : ROLL.lip + (TOP - ROLL.lip) * (1 - Math.min(1, (r - ROLL.r) / (D.backR - ROLL.r)) ** 2.3) ** 0.8);
/** The polished edge from r0 out to r1, steps shorter where it is steeper. */
const roll = (r0, r1, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, r = r0 + (r1 - r0) * (1 - (1 - t) ** 1.7); return [r, rollZ(r)]; });

const HALF = 15.6, SIZE = 2048;
/** The engraving, twice: its colour, and where there is any. Each cut is a bright lip on its lower right, a dark edge, a grey floor. */
function engraving() {
  const col = mmCanvas(SIZE, HALF), a = mmCanvas(SIZE, HALF), x = col.x, m = a.x;
  x.fillStyle = '#6d6f72'; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF); m.fillStyle = '#000'; m.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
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
  const LIP = '#ffffff', EDGE = '#2b2c2e', FLOOR = '#7c7e81', o = 0.035;
  // where: the diver whole, less what is bright in her, then every line with its lip
  ink(m, '#fff'); path(m, DIVER); m.fill(); ink(m, '#000'); for (const p of DIVER_CUTS) { path(m, p); m.fill(); } beads(m, BEAD_R);
  ink(m, '#fff'); lines(m, 0.02); edges(m, 0.06); m.save(); m.translate(o, -o); lines(m, 0.02); edges(m, 0.05); m.restore();
  // colour: lips, dark edges, floors
  ink(x, LIP); x.save(); x.translate(o, -o); lines(x, 0.02); edges(x, 0.05); x.restore();
  ink(x, EDGE); lines(x, 0.02);
  ink(x, FLOOR); x.save(); x.translate(0.01, -0.01); lines(x, -0.055); x.restore();
  ink(x, FLOOR); path(x, DIVER); x.fill();
  ink(x, LIP); x.save(); x.beginPath(); for (const p of DIVER_CUTS) p.forEach((q, i) => (i ? x.lineTo(...q) : x.moveTo(...q))); x.clip('evenodd'); x.translate(o, -o); edges(x, 0.05); x.restore();
  ink(x, EDGE); edges(x, 0.055); beads(x, BEAD_R + 0.02);
  // the tool went in at the upper end of every wave line: a dark pit there
  ink(x, '#141516'); for (const w of WAVES) { x.beginPath(); x.arc(...w[0], 0.065, 0, 7); x.fill(); }
  return [col.c, a.c];
}

export function buildBack({ M, F }) {
  const group = new THREE.Group(); group.name = 'back'; group.rotation.y = Math.PI;
  // brushed in rings: each ring of the lathe takes the grain at its own radius
  const cut = (a, b) => { const n = a > ROLL.r ? 6 : 1; return Array.from({ length: n + 1 }, (_, i) => { const r = a + (b - a) * i / n; return [r, rollZ(r)]; }); };
  const face = lathe([[D.backFlatR, T.rings[1]], [T.rings[1], ROLL.r], [ROLL.r, T.rings[0]], [T.rings[0], 8.5], [8.5, 4.5], [4.5, 1.6], [1.6, 0.02]].map(([a, b]) => cut(a, b)), { segs: 160 });
  // the polished edge: whole inside the slots' ends, then six pieces between straight-sided slots
  const bright = [lathe([[[D.backR, -0.3], [D.backR, SLOT.z]], roll(D.backFlatR, SLOT.r + 0.02, 6).reverse()], { segs: 160 })], floors = [];
  const rows = roll(SLOT.r, D.backR, 14), slope = (r) => (rollZ(Math.min(r + 0.01, D.backR)) - rollZ(r - 0.01)) / (Math.min(r + 0.01, D.backR) - r + 0.01);
  for (let k = 0; k < 6; k++) {
    const mid = (90 - 60 * k) * DEG, turn = -60 * k * DEG, c = Math.cos(turn), d = Math.sin(turn), na = 26;
    const ang = (r, j) => { const w = Math.asin(SLOT.half / r); return mid - w - (60 * DEG - 2 * w) * j / na; };
    const edge = [...rows, [D.backR, SLOT.z]];
    const g = gridGeo(edge.length, na + 1, (i, j, o) => { const [r, z] = edge[i], a = ang(r, j); o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = z; }, (i, j, o) => { o[0] = ang(edge[i][0], j) * 2; o[1] = edge[i][0] / BRUSH_TILE; }, { flip: true });
    const n = g.attributes.normal;
    for (let i = 0; i < edge.length; i++) for (let j = 0; j <= na; j++) { const r = edge[i][0], a = ang(r, j), s = i >= edge.length - 2 ? 50 : -slope(r), l = Math.hypot(s, 1); n.setXYZ(i * (na + 1) + j, s * Math.cos(a) / l, s * Math.sin(a) / l, 1 / l); }
    bright.push(g);
    const P = [], N = [], U = [], at = (x, y, z, m) => { P.push(x * c - y * d, x * d + y * c, z); N.push(m[0] * c - m[1] * d, m[0] * d + m[1] * c, m[2]); U.push(x / BRUSH_TILE, (y + z) / BRUSH_TILE); };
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
    floors.push(buffer(P, N, U));
  }
  // the engraving lies on the brushed steel as a clear sheet of the same steel, tinted: it lightens and darkens with the face round it
  const sheet = lathe([[T.rings[1] + 0.3, ROLL.r], [ROLL.r, T.rings[0]], [T.rings[0], 8.5], [8.5, 4.5], [4.5, 1.6], [1.6, 0.02]].map(([a, b]) => cut(a, b)), { segs: 160 });
  const p = sheet.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = 0.5 + p.getX(i) / (2 * HALF); uv[i * 2 + 1] = 0.5 + p.getY(i) / (2 * HALF); p.setZ(i, p.getZ(i) + 0.004); }
  sheet.setAttribute('uv1', new THREE.BufferAttribute(uv, 2));
  const [c, a] = engraving(), map = canvasTexture(c, M), where = canvasTexture(a, M, { srgb: false });
  map.channel = where.channel = 1;
  const cutSteel = F.satin.clone();
  Object.assign(cutSteel, { map, alphaMap: where, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  cutSteel.color.set('#ffffff');
  group.add(part(face, F.satin, 'back face'), part(merge(alike(bright)), F.polished, 'back edge'), part(merge(alike(floors)), F.bevel, 'back slots'),
    part(sheet, cutSteel, 'engraving', { cast: false }));
  return { group, dispose() { map.dispose(); where.dispose(); cutSteel.dispose(); } };
}
