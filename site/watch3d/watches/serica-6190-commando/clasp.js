// The 6190's clasp, the kind of 2026: a hook plate that turns back under itself round one of the bracelet's own rungs, and
// over it a hinged cover with a groove pressed across it, polished cheeks and Serica's six-sided badge. The end of the long
// ladder hangs in the hook under the cover's neck.
//
// It is one rigid piece, so it is laid out in a straight frame of its own: e runs from the edge of the neck along the
// bracelet, d away from the wrist, from the hook line of the inner row (band.js). No canvas here: node builds it too.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, arc, bevelPlate, gridGeo } from '../../kit/geo.js';
import { BAND, CLASP, solveBand } from './band.js';
import { barX, densify, hookPoly, meshes, pushed, upright } from './bracelet.js';

// Sizes that are only this file's. [R] read off the maker's pictures, [E] estimate.
const COVER = { sheet: 0.3, crown: 0.34, depth: 0.42, wall: 0.62, z0: 2.66, z1: 1.86, roll: 0.42 };   // [R] but the sheet [E]
const CHEEK = { x: 10.04, thick: 0.4, r: 0.08, bow: [0.1, 0.05] };          // [R] the cheeks stand flush with the cover's sides
// [R] the cheek's lower edge, [mm from the shoulder, depth under the cover's face]: straight past the hinge, up to the notch the
// thumb opens it by, and down again to the lobe that snaps over the plate
const LOWER = [[0.1, 1.45], [0.38, 1.78], [0.8, 1.86], [2.4, 2.0], [4.0, 2.06], [4.9, 1.86], [5.5, 1.42], [6.1, 0.92], [6.7, 0.72],
  [7.2, 0.86], [7.6, 1.3], [8.0, 1.66], [8.5, 1.74], [9.0, 1.6], [9.3, 1.3], [9.42, 0.9]];
const PLATE = { sheet: 0.34, half: 9.45, lip: 8.5, e0: 2.3, d0: 1.56, d1: 1.26, turn: 0.98, back: 2.6 };   // [R] the hook plate
const BADGE = { thick: 0.62, bevel: 0.07, corner: 1.12, line: 0.2, high: 0.2, slot: 0.13, tip: 2.02, side: 3.9, shoulder: 0.72 };   // [R]

const smooth = (t) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };

/** Height of the cover's outer face at e: a short crowned piece over the hinge, the groove, and a longer crowned piece. */
function coverTop(e) {
  const g0 = CLASP.groove - CLASP.grooveW / 2, g1 = CLASP.groove + CLASP.grooveW / 2, w = COVER.wall, c = CLASP.cover;
  const base = COVER.z0 + (COVER.z1 - COVER.z0) * e / c;
  // two bows that meet in the groove, each falling to the same line at its ends; the second is the taller
  const bow = (a, b, h) => { const t = (e - a) / (b - a); return t > 0 && t < 1 ? 4 * h * t * (1 - t) : 0; };
  const crown = e < CLASP.groove ? bow(-0.4, g1, COVER.crown * 0.5) : bow(g0, c + 0.6, COVER.crown);
  const dip = COVER.depth * smooth((e - g0) / w) * smooth((g1 - e) / w);
  const roll = e < 0.7 ? COVER.roll * (1 - Math.sqrt(1 - ((0.7 - e) / 0.7) ** 2 * 0.86)) : 0;   // the neck's edge is rolled down
  return base + crown - dip - roll;
}

/**
 * A strip of sheet bent along `line` ([e, d] points of its middle), as wide as half(i) says at each of them: one skin all the
 * way round, its long edges softened and its two ends rounded, brushed along the line.
 */
function strip(line, thick, half, place, shift = 0) {
  const n = line.length, r = 0.07, t = thick / 2, rows = [];
  const dir = line.map((_, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
  const len = [0];
  for (let i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const end = (i, way) => [0, 0.3, 0.6, 0.85].map(f => ({ i, along: way * t * Math.cos(f * Math.PI / 2), t: t * Math.sin(f * Math.PI / 2) }));
  rows.push(...end(0, -1), ...line.map((_, i) => ({ i, along: 0, t })), ...end(n - 1, 1).reverse());
  // the section, anticlockwise seen along the line: x, and how far out, as a share of the sheet's half thickness
  const ring = [];
  for (const [sx, sd, from] of [[1, 1, 0], [-1, 1, 0.5], [-1, -1, 1], [1, -1, 1.5]]) for (let k = 0; k <= 3; k++) {
    const a = (from + k / 6) * Math.PI;
    ring.push([sx, sx * r - Math.cos(a) * r, sd * (1 - r / t) + Math.sin(a) * r / t]);
  }
  return gridGeo(rows.length, ring.length, (k, j, o) => {
    const q = rows[k], [e, d] = line[q.i], [c, s] = dir[q.i], [side, inset, out] = ring[j % ring.length], h = out * q.t;
    place(side * half(q.i) - inset, e + c * q.along - s * h, d + s * q.along + c * h, o);
  }, (k, j, o) => {
    const q = rows[k], [side, inset] = ring[j % ring.length], under = j % ring.length >= 8 ? 1.3 : 0;
    o[0] = (len[q.i] + q.along) / BRUSH_TILE + shift; o[1] = (side * half(q.i) - inset) / BRUSH_TILE + under;
  }, { closedJ: true });
}

/** Points of a line from a to b, no more than `step` apart. */
const steps = (a, b, step) => { const n = Math.max(1, Math.ceil(Math.abs(b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };

/** The badge's raised lines, seen from outside, x across the bracelet and y towards the neck: two roofs back to back with a
 *  slot between them. The one on the neck's side is filled with stripes; the other is only an outline. */
function emblem() {
  const { slot, tip, side, shoulder, line } = BADGE, shapes = [];
  const roof = (y0, inset, sg) => {
    // the roof shape above height y0, drawn in by `inset`
    const slope = (tip - shoulder) / side, drop = inset * Math.hypot(1, slope), s = side - inset, at = (x) => tip - drop - slope * Math.abs(x);
    const lift = Math.max(y0, slot + (inset ? line : 0)), wide = Math.min(s, (tip - drop - lift) / slope);
    const p = wide < s - 1e-6 ? [[-wide, lift], [wide, lift], [0, at(0)]] : [[-s, lift], [s, lift], [s, at(s)], [0, at(0)], [-s, at(s)]];
    return p.map(([x, y]) => new THREE.Vector2(x, y * sg));
  };
  // a slot between two heights of the roof, for the stripes
  const band = (y0, y1) => {
    const { length } = roof(y0, line, 1), slope = (tip - shoulder) / side, drop = line * Math.hypot(1, slope), s = side - line;
    const wide = (y) => Math.min(s, (tip - drop - y) / slope);
    return length === 3 && y1 >= tip - drop ? roof(y0, line, 1) : [[-wide(y0), y0], [wide(y0), y0], [wide(y1), y1], [-wide(y1), y1]].map(([x, y]) => new THREE.Vector2(x, y));
  };
  const stripes = new THREE.Shape(roof(slot, 0, 1)), open = new THREE.Shape(roof(slot, 0, -1).reverse());
  const eave = shoulder - line * 0.4;
  stripes.holes = [band(slot + line, eave), band(eave + 0.24, eave + 0.52), band(eave + 0.76, 9)].map(p => new THREE.Path(p.slice().reverse()));
  open.holes = [new THREE.Path(roof(slot + line, line, -1))];
  shapes.push(stripes, open);
  return shapes.map(q => new THREE.ExtrudeGeometry(q, { depth: BADGE.high - 0.03, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelOffset: -0.03, bevelSegments: 2, curveSegments: 2 }));
}

/** Every piece of the clasp, each closed in itself: { name, brushed: [], polished: [], blast: [], dark: [] }. */
export function claspPieces(band) {
  const { s0, s1, held } = band.clasp, a = band.at(s0), b = band.at(s1), long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const c = (b[0] - a[0]) / long, s = (b[1] - a[1]) / long, pieces = [];
  const place = (x, e, d, o) => { o[0] = x; o[1] = a[0] + c * e - s * d; o[2] = a[1] + s * e + c * d; };
  const frame = ([y, z]) => [(y - a[0]) * c + (z - a[1]) * s, (z - a[1]) * c - (y - a[0]) * s];
  // for shapes drawn flat, as seen from outside: x across, y towards the neck, z out, set down with their middle at (e, d) and turned by `tilt`
  const set = (g, e, d, tilt = 0) => {
    const o = [0, 0, 0]; place(0, e, d, o);
    const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, -(c * Math.cos(tilt) - s * Math.sin(tilt)), -(s * Math.cos(tilt) + c * Math.sin(tilt))),
      new THREE.Vector3(0, -(s * Math.cos(tilt) + c * Math.sin(tilt)), c * Math.cos(tilt) - s * Math.sin(tilt))).setPosition(...o);
    return g.applyMatrix4(m);
  };

  // the cover, neck and all; its shoulders step out to the full width where the cheeks begin
  const stations = [...steps(0.02, 0.7, 0.09), ...steps(0.85, CLASP.neck - 0.04, 0.3), ...[0.02, 0.05, 0.1, 0.2].map(q => CLASP.neck + q), ...steps(CLASP.neck + 0.36, CLASP.cover, 0.13)];
  const top = (e) => [e, coverTop(e) - COVER.sheet / 2], wide = CHEEK.x - 0.05;
  const half = (e) => e < CLASP.neck ? CLASP.neckW / 2 : wide - 0.22 + 0.22 * Math.sqrt(1 - (1 - Math.min(1, (e - CLASP.neck) / 0.22)) ** 2);
  pieces.push({ name: 'cover', brushed: [strip(stations.map(top), COVER.sheet, i => half(stations[i]), place)] });

  // the neck's hook round the last loop, as on a rung
  const wire = frame(band.loops[band.loops.length - 1].b), hook = hookPoly().map(([e, d]) => [wire[0] + BAND.hooks / 2 - e, wire[1] + Math.min(d, coverTop(1) - 0.15 - wire[1])]);
  pieces.push({ name: 'neck hook', ...pushed(hook.map(([e, d]) => { const o = []; place(0, e, d, o); return [o[1], o[2]]; }), CLASP.neckW - 0.1) });

  // the hook plate: from under the hinge, over the held rung, round its far edge and back under it
  const [eRung, dRung] = frame([held.y, held.z]), r = PLATE.turn, eTurn = CLASP.end - PLATE.sheet / 2 - r, line = [], widths = [];
  for (const e of steps(PLATE.e0, eTurn, 0.6)) { line.push([e, PLATE.d0 + (PLATE.d1 + dRung - PLATE.d0) * (e - PLATE.e0) / (eTurn - PLATE.e0)]); widths.push(PLATE.half); }
  const dTop = PLATE.d1 + dRung;
  for (let k = 1; k <= 16; k++) { const w = Math.PI / 2 - Math.PI * k / 16; line.push([eTurn + r * Math.cos(w), dTop - r + r * Math.sin(w)]); widths.push(PLATE.half - (PLATE.half - PLATE.lip) * smooth((k - 3) / 7)); }
  for (const e of steps(eTurn, eTurn - PLATE.back, 0.5).slice(1)) { line.push([e, dTop - 2 * r]); widths.push(PLATE.lip); }
  pieces.push({ name: 'hook plate', brushed: [strip(line, PLATE.sheet, i => widths[i], place, 0.41)] });

  // the cheeks, one skin each, and in them the ends of the hinge pin: a slotted head in a dark ring
  const e0 = CLASP.neck + 0.03, e1 = CLASP.cover - 0.03, upper = steps(e0, e1, 0.13).map(e => [e, coverTop(e) - 0.03]);
  const lower = LOWER.map(([q, depth]) => [Math.min(e1 - 0.02, CLASP.neck + q), coverTop(Math.min(e1, CLASP.neck + q)) - depth]);
  const outline = densify([...lower, ...upper.reverse()], 0.3), low = (e) => {
    let k = 0; while (k < lower.length - 2 && lower[k + 1][0] < e) k++;
    const f = Math.min(1, Math.max(0, (e - lower[k][0]) / (lower[k + 1][0] - lower[k][0]))); return lower[k][1] + (lower[k + 1][1] - lower[k][1]) * f;
  };
  const target = outline.map(([e]) => { const v = Math.min(e1 - 0.45, Math.max(e0 + 0.7, e)); return [v, (low(v) + coverTop(v)) / 2]; });
  const bulge = (e, d) => CHEEK.bow[0] * ((d - coverTop(e0) + 1) / 1.2) ** 2 + CHEEK.bow[1] * ((e - (e0 + e1) / 2) / 4.7) ** 2;
  const pin = [CLASP.pin, coverTop(CLASP.pin) - 1.12];
  for (const sg of [1, -1]) {
    pieces.push({ name: `cheek ${sg}`, polished: [upright(outline, target, sg * CHEEK.x, sg * (CHEEK.x - CHEEK.thick), { r: CHEEK.r, bulge, place, flip: sg < 0 })] });
    const disc = (radius, x, z = 0.05) => gridGeo(5, 32, (i, j, o) => {
      const w = Math.PI * 2 * j / 32, q = [radius, radius, radius * 0.86, radius * 0.45, 0][i];
      place(sg * (x + [-0.12, z * 0.2, z * 0.75, z, z][i]), pin[0] + q * Math.cos(w), pin[1] + q * Math.sin(w), o);
    }, (i, j, o) => { o[0] = i / 5; o[1] = j / 32; }, { closedJ: true, flip: sg > 0 });
    const x = CHEEK.x - bulge(...pin) + 0.015;
    pieces.push({ name: `pin well ${sg}`, dark: [disc(CLASP.pinR, x, 0.012)] }, { name: `pin head ${sg}`, polished: [disc(CLASP.pinR - 0.11, x, 0.07)] });
    const slot = new THREE.BoxGeometry(0.03, CLASP.pinR * 1.5, 0.15), at = [0, 0, 0];
    place(sg * (x + 0.07), ...pin, at);
    pieces.push({ name: `pin slot ${sg}`, dark: [slot.applyMatrix4(new THREE.Matrix4().makeRotationX(Math.atan2(s, c) + 0.12).setPosition(...at))] });
  }
  const at = [0, 0, 0]; place(0, ...pin, at);
  pieces.push({ name: 'hinge', brushed: [barX(at[1], at[2], 0.5, CHEEK.x - 0.2, { segs: 20 })] });

  // the badge lies on the cover's second bow and stands out over its free edge
  const slopeAt = CLASP.badge - 0.9, tilt = Math.atan2(coverTop(slopeAt + 0.5) - coverTop(slopeAt - 0.5), 1), w = CLASP.badgeW / 2, h = CLASP.badgeH / 2;
  const base = coverTop(slopeAt) + Math.tan(tilt) * (CLASP.badge - slopeAt) - 0.1, six = [[w, -BADGE.corner], [w, BADGE.corner], [0, h], [-w, BADGE.corner], [-w, -BADGE.corner], [0, -h]];
  const plate = softCorners(six, 0.4);
  pieces.push({ name: 'badge', blast: [set(bevelPlate(plate, 0, BADGE.thick, BADGE.bevel, { under: true }), CLASP.badge, base, tilt)] });
  emblem().forEach((g, i) => pieces.push({ name: `emblem ${i}`, polished: [set(g.translate(0, 0, BADGE.thick - 0.01), CLASP.badge, base, tilt)] }));
  return pieces;
}

/** A polygon with its corners rounded by r, anticlockwise. */
function softCorners(poly, r) {
  return poly.flatMap((p, i) => {
    const a = poly[(i + poly.length - 1) % poly.length], b = poly[(i + 1) % poly.length];
    const u = Math.atan2(p[1] - a[1], p[0] - a[0]), v = Math.atan2(b[1] - p[1], b[0] - p[0]), turn = Math.atan2(Math.sin(v - u), Math.cos(v - u)), l = r * Math.tan(turn / 2);
    return arc(p[0] - Math.cos(u) * l - Math.sin(u) * r, p[1] - Math.sin(u) * l + Math.cos(u) * r, r, u - Math.PI / 2, u - Math.PI / 2 + turn, 5);
  });
}

export function buildClasp({ M, F }) {
  const group = new THREE.Group();
  group.name = 'clasp';
  const pieces = claspPieces(solveBand());
  // pieces drawn without an index beside ones that have it: all are given one, so that they merge
  for (const p of pieces) for (const list of Object.values(p)) if (Array.isArray(list)) for (const g of list) if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
  meshes(pieces, { brushed: M.brushed, polished: F.steel, satin: M.satin, blast: F.blast, dark: M.dark }, group);
  return { group };
}
