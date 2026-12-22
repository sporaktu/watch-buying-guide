// The GM-2110D's steel back: a plate with four ears and screws, a low dome, and the lettering cut into it.
// Measured on aBlogtoWatch's and Webchronos' pictures of the back, each turned square-on through its four screws until the circles were
// round; scale from the 44.4 mm across the guards. The two agree to about 0.3 mm [R].
// Built facing +Z in a group turned half round about Y: here x runs to the right as seen from behind, and heights are -z of the watch.
import * as THREE from '../../vendor/three.module.js';
import { lathe, gridGeo, roundPoly, insetPoly, polyArea, polyNormals, merge, BRUSH_TILE, TAU } from '../../kit/geo.js';
import { D, octagon } from './dims.js';
import { STYLE, word, curve, move } from './letters.js';

const TOP = -D.backZ;
const PLATE = -D.plateZ;                          // the plate's face, 0.12 proud of the resin (z -0.75), which it overlaps all round [E]
const THICK = 0.8, EDGE = 0.12;                   // [E]
const ROUND = 18.2, END = 18.3;                   // NOT IN DIMS: the plate's radius at 3 and 9; its ends at 12 and 6 [R]
const FOOT = 16.8, STEP = 16.3, FLAT = D.domeR;   // the dome's line, the foot of its shoulder and where its flat begins [R]
const SCREW = D.backScrew;
const TURNS = [[-1, 1, 52], [1, 1, 5], [-1, -1, 28], [1, -1, -55]];   // which screw, and how far its slot is turned, clockwise from 12 [R]
const HEAD = 1.4, WELL = 1.52;                    // NOT IN DIMS: radius of a screw's head [R] and of its hole [E]
const DEPTH = 0.06, SLOPE = 0.03;                 // the engraving's depth and the lean of its walls [E]

const circle = (r, n = 200) => Array.from({ length: n }, (_, i) => [r * Math.cos(i / n * TAU), r * Math.sin(i / n * TAU)]);
const V2 = p => p.map(([x, y]) => new THREE.Vector2(x, y));
const steps = (n, a, b) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
/** The grain runs from 12 to 6 on plate and dome alike [R]. */
function grain(g) {
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getY(i) / BRUSH_TILE; uv[i * 2 + 1] = p.getX(i) / BRUSH_TILE; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
/** Flat pieces { outer, holes } at height z. */
function flats(pieces, z) {
  const g = new THREE.ShapeGeometry(pieces.map(({ outer, holes = [] }) => { const s = new THREE.Shape(V2(outer)); s.holes = holes.map(h => new THREE.Path(V2(h))); return s; }), 1);
  return grain(g.translate(0, 0, z));
}
/** A strip between two loops a (at za) and b (at zb) of equal length, wound to face up; closed unless open is set. Each facet its own normal. */
function strip(a, za, b, zb, open = false) {
  const P = [], up = ([a, b, c]) => ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0 ? [a, c, b] : [a, b, c]);
  for (let i = 0; i < a.length - (open ? 1 : 0); i++) {
    const j = (i + 1) % a.length, p = [...a[i], za], q = [...a[j], za], r = [...b[j], zb], s = [...b[i], zb];
    P.push(...[...up([p, q, r]), ...up([p, r, s])].flat());
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.computeVertexNormals();
  return grain(g);
}

/** The plate's outline: a round, four ears, and a shallow recess at 12 and 6 where the resin tongues come up. Anticlockwise. */
function outline() {
  const side = steps(30, -33, 33).map(a => [ROUND * Math.cos(a / 360 * TAU), ROUND * Math.sin(a / 360 * TAU), 0]);
  const end = [[14.6, 10.95, 3], [12.9, END, 1.7], [8.15, END, 0.4], [7.75, 17.5, 0.4]], over = end.slice().reverse();
  const half = [...side, ...end, ...over.map(([x, y, r]) => [-x, y, r])];
  return roundPoly([...half, ...half.map(([x, y, r]) => [-x, -y, r])], 0, 10);
}

/** The strokes of the G between CASIO and the shield, traced on aBlogtoWatch's picture [R]. */
const SCRIPT = [[0.38, 5.76], [0.41, 5.9], [0.57, 5.98], [0.72, 6.2], [0.87, 6.38], [0.95, 6.55], [0.93, 6.7], [0.86, 6.79], [0.72, 6.81], [0.33, 6.64], [-0.17, 6.22], [-0.61, 5.61],
  [-0.94, 5.0], [-1.17, 4.44], [-1.27, 4.05], [-1.09, 3.79], [-0.67, 4.03], [-0.22, 4.28], [-0.12, 4.08], [0.11, 4.28], [0.33, 4.64], [0.72, 4.76], [1.17, 4.81], [1.22, 4.92], [1.4, 5.06],
  [1.22, 5.14], [0.72, 5.16], [-0.11, 5.17], [-0.3, 5.08], [-0.45, 4.86], [-0.2, 4.9], [-0.44, 4.68], [-0.83, 4.39], [-0.75, 4.72], [-0.56, 5.17], [-0.22, 5.72], [0.11, 6.11], [0.44, 6.36], [0.66, 6.4], [0.58, 6.17]];

/** Everything cut into the dome, as { outer, holes }, sorted by the piece of the flat it is cut out of. */
function engraving() {
  const ring = { ...STYLE.back, w: 0.58, t: 0.145, cap: 1.33, steps: 3 }, R = 10.93, inner = 8.3, arc = (from, to, r) => (to - from) / 360 * TAU * r;
  // the ring's words with the clock angles they run from and to [R]; all stand with their tops outwards
  const outside = [['CASED', -160, -136.4], ['IN', -133.8, -127.4], ['CHINA', -124.2, -102.5], ['WATER', -97, -73.2], ['RESIST', -70.2, -46.5], ['20BAR', -43.3, -19.4], ['GM', 18.7, 31, 0.72], ['-', 32.4, 35.4, 0.8], ['2110D', 37.2, 61],
    ['ST.STEEL', 75.8, 107.6], ['BACK', 110.4, 129], ['JAPAN', 133.4, 156.4], ["MOV'T", 159.2, 181.4], ['EL', 186.2, 194]]
    .flatMap(([t, a, b, w = ring.w]) => curve(word(t, { ...ring, w, fit: arc(a, b, R) }), R, (a + b) / 2, false, 0.5));
  const number = curve(word('5611', { ...ring, w: 0.6, fit: 3.75 }), R, 0, false, 0.5);
  const plate = (w, h, r) => roundPoly([[-w, -h, r], [w, -h, r], [w, h, r], [-w, h, r]], r, 5);
  const [frame] = curve([{ outer: plate(2.43, 0.97, 0.36), holes: [plate(2.26, 0.8, 0.22)] }], R + 0.04, 0, false, 0.4);
  const line = { outer: circle(9.53, 160), holes: [circle(9.38, 160)] };
  const small = { ...STYLE.back, w: 0.76, t: 0.165, cap: 1.08, steps: 3 };
  const inside = [['SHOCK', -133, -99.5], ['ABSORBING', -196.2, -138.5], ['STRUCTURE', 98.8, 158]].flatMap(([t, a, b]) => curve(word(t, { ...small, fit: arc(a, b, inner) }), inner, (a + b) / 2, true, 0.5));
  const casio = [['C', -3.0, -1.86], ['A', -1.83, -0.42], ['S', -0.28, 0.94], ['I', 1.17, 1.36], ['O', 1.6, 2.97]]   // each letter from and to [R]
    .flatMap(([t, a, b]) => move(word(t, { ...STYLE.casio, t: 0.18, w: (b - a) / 1.05, cap: 1.05, steps: 4 }), (a + b) / 2, 7.92));
  const big = { ...STYLE.shield, w: 1.28, t: 0.2, steps: 4 };
  const words = [...move(word('SHOCK', { ...big, cap: 1.45, fit: 10.95 }), 0.02, 1.63), ...move(word('RESIST', { ...big, cap: 1.42, fit: 11.0 }), 0.1, -0.54)];
  const half = [[0, -5.68], [6.75, -2.32], [6.75, 2.5], [5.58, 3.62]], body = [...half, ...half.slice(1).reverse().map(([x, y]) => [-x, y])];
  const shield = { outer: body, holes: [insetPoly(body, 0.33)] }, wedge = { outer: [[-4.9, -2.12], [0, -4.6], [4.9, -2.12]], holes: [] };
  const turned = p => (polyArea(p) < 0 ? p.slice().reverse() : p), sort = list => list.map(({ outer, holes }) => ({ outer: turned(outer), holes: holes.map(turned) }));
  return { outside: sort([...outside, frame, line]), frame: sort(number), inside: sort([...casio, { outer: SCRIPT, holes: [] }, ...inside, shield]), shield: sort([...words, wedge]) };
}

/** One screw about its own middle, its slot along y: a pan head for a cross or a flat driver [R]. steel, brushed and dark geometries. */
function screw() {
  const rim = 0.93, top = 1.17, flat = 0.95, floor = 1.04, W = 0.23, w = 0.19, arm = 0.8, a = 0.21, deep = 0.72;
  const dome = t => [flat + (HEAD - flat) * Math.cos(t), rim + (top - rim) * Math.sin(t)], t0 = Math.asin((floor - rim) / (top - rim)), rs = dome(t0)[0];
  const steel = [lathe([[[HEAD, 0.55], [HEAD, rim]], steps(4, 0, t0).map(dome)], { segs: 64 })], brushed = [], dark = [];
  const T = steps(8, t0, Math.PI / 2).map(dome), turn = g => g.clone().rotateZ(Math.PI);
  // each half of the dome beside the slot
  const cap = gridGeo(T.length, 33, (i, j, o) => { const [r, z] = T[i], f = (j / 16 - 1) * Math.acos(W / r); o[0] = r * Math.cos(f); o[1] = r * Math.sin(f); o[2] = z; }, (i, j, o) => { o[0] = o[1] = 0; }, { flip: true });
  const f = Math.acos(W / flat), face = flats([{ outer: [...steps(24, -f, f).map(p => [flat * Math.cos(p), flat * Math.sin(p)]), [W, a], [arm, a], [arm, -a], [W, -a]] }], top);
  const Y = [a, 0.5, ...T.slice().reverse().map(([r]) => Math.sqrt(r * r - W * W))], high = [top, top, ...T.slice().reverse().map(p => p[1])];
  const wall = s => { const g = gridGeo(Y.length, 2, (i, j, o) => { o[0] = j ? W : w; o[1] = s * Y[i]; o[2] = j ? high[i] : floor; }, (i, j, o) => { o[0] = o[1] = 0; }, { flip: s > 0 }); return g; };
  steel.push(cap, turn(cap), face, turn(face), wall(1), wall(-1), turn(wall(1)), turn(wall(-1)));
  const bed = flats([{ outer: [[-w, arm], [w, arm], [w, Math.sqrt(rs * rs - w * w)], [-w, Math.sqrt(rs * rs - w * w)]] }], floor);
  brushed.push(bed, turn(bed));
  // the cross: leaning walls down to a dark floor
  const quarter = [[w, a], [w, arm], [-w, arm], [-w, a]], cross = [[arm, -a], [arm, a], ...quarter, [-arm, a], [-arm, -a], ...quarter.map(([x, y]) => [-x, -y])], low = insetPoly(cross, 0.07);
  for (let i = 0; i < cross.length; i++) {
    const j = (i + 1) % cross.length, p = cross[i], q = cross[j], z = Math.max(Math.abs(p[0]), Math.abs(q[0])) > w + 0.01 ? top : floor;
    dark.push(strip([p, q], z, [low[i], low[j]], deep, true));
  }
  dark.push(flats([{ outer: low }], deep));
  return { steel, brushed, dark };
}

export async function buildBack({ M, F }) {
  const group = new THREE.Group(), turned = new THREE.Group();
  turned.rotation.y = Math.PI;
  group.add(turned);
  const steel = [], brushed = [], dark = [], plain = g => (g.index ? g.toNonIndexed() : g);
  const add = (name, list, m) => { const o = new THREE.Mesh(merge(list.map(plain)), m); o.name = name; turned.add(o); };

  // the plate, its polished edge and its wall down into the resin
  const line = outline(), rim = insetPoly(line, EDGE), N = polyNormals(line), n = line.length, at = SCREW, lip = WELL + 0.1;
  const wells = TURNS.map(([sx, sy]) => circle(lip, 64).map(([x, y]) => [x + sx * at[0], y + sy * at[1]]));
  brushed.push(flats([{ outer: rim, holes: [circle(FOOT), ...wells] }], PLATE));
  const edge = (a, za, b, zb, slope) => {
    const g = gridGeo(2, n, (i, j, o) => { const p = (i ? b : a)[j]; o[0] = p[0]; o[1] = p[1]; o[2] = i ? zb : za; }, (i, j, o) => { o[0] = o[1] = 0; }, { closedJ: true, flip: true }), c = g.attributes.normal;
    for (let k = 0; k < c.count; k++) { const m = N[k % (n + 1) % n]; c.setXYZ(k, m[0] * slope, m[1] * slope, Math.sqrt(1 - slope * slope)); }
    return g;
  };
  steel.push(edge(line, PLATE - EDGE, rim, PLATE, Math.SQRT1_2), edge(line, PLATE - THICK, line, PLATE - EDGE, 1));

  // case.js's opening in the resin reaches past the plate's waist beside each ear: a ledge of resin behind it closes the gap
  const ledge = octagon(D.ringCorners, { grow: -1.4 }).map(([x, y]) => [Math.min(16.1, Math.max(-16.1, x)), Math.min(17.1, Math.max(-17.1, y))]);
  add('ledge', [flats([{ outer: ledge, holes: [circle(12, 48)] }], 0.65)], F.resin);

  // the dome: a fine step, then the shoulder, a quarter of an ellipse up to the flat
  const foot = PLATE + 0.05, shoulder = steps(28, 0, Math.PI / 2).map(t => [FLAT + (STEP - FLAT) * Math.cos(t), foot + (TOP - foot) * Math.sin(t)]), brim = FLAT - 0.1;
  steel.push(lathe([[[FOOT, PLATE], [FOOT - 0.12, foot]]], { segs: 200 }));
  brushed.push(grain(lathe([[[FOOT - 0.12, foot], [STEP, foot]], [...shoulder, [brim, TOP]]], { segs: 200 })));

  // the flat with the lettering cut out of it, what stands inside a letter or a frame put back
  const cut = engraving(), all = Object.values(cut).flat(), cutOf = list => list.map(l => l.outer), last = list => list[list.length - 1];
  const frame = cut.outside[cut.outside.length - 2], ring = last(cut.outside), shield = last(cut.inside), islands = all.filter(l => ![frame, ring, shield].includes(l)).flatMap(l => l.holes.map(outer => ({ outer })));
  brushed.push(flats([{ outer: circle(brim), holes: cutOf(cut.outside) }, { outer: frame.holes[0], holes: cutOf(cut.frame) }, { outer: ring.holes[0], holes: cutOf(cut.inside) },
    { outer: shield.holes[0], holes: cutOf(cut.shield) }, ...islands], TOP));
  const floor = all.map(l => ({ outer: insetPoly(l.outer, SLOPE), holes: l.holes.map(h => insetPoly(h, -SLOPE)) }));
  add('engraving floor', [flats(floor, TOP - DEPTH)], new THREE.MeshPhysicalMaterial({ color: 0xf0f2f2, metalness: 0.28, roughness: 0.6 }));
  add('engraving walls', all.flatMap((l, i) => [strip(l.outer, TOP, floor[i].outer, TOP - DEPTH), ...l.holes.map((h, k) => strip(h, TOP, floor[i].holes[k], TOP - DEPTH))]), F.steel);

  // the screws, each in a countersunk hole
  const s = screw(), hole = lathe([[[lip, PLATE], [WELL, PLATE - 0.1]], [[WELL, PLATE - 0.1], [WELL, 0.5]]], { segs: 64 });
  for (const [sx, sy, deg] of TURNS) {
    const place = g => g.clone().rotateZ(-deg / 360 * TAU).translate(sx * at[0], sy * at[1], 0);
    steel.push(...s.steel.map(place), hole.clone().translate(sx * at[0], sy * at[1], 0));
    brushed.push(...s.brushed.map(g => grain(place(g))));
    dark.push(...s.dark.map(place), flats([{ outer: circle(WELL, 48).map(([x, y]) => [x + sx * at[0], y + sy * at[1]]) }], 0.6));
  }
  add('steel', steel, F.steel);
  add('brushed', brushed, F.brushed);
  add('recesses', dark, M.dark);
  return { group };
}
