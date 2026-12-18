// Jaeger-LeCoultre Master Control Chronometre Date: everything applied to the dial. The Arabic 12, 6 and 9 (the date
// stands at 3), the eight long "trapezoid" indices between them, a pearl at each hour out on the minute track, the JL
// emblem over the printed name, and the frame round the date window. All of it is polished rhodium-finish metal
// standing on the dial; none of it glows.
// Shapes and sizes are read off JLC's front picture (press-front-orig.png, 73.0 px/mm, dial centre (3246, 2827)).
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, lathe, bevelPlate, insetPoly, polyArea, merge } from '../../kit/geo.js';
import { D } from './dims.js';
import { EMBLEM, emblemOutline } from './emblem.js';

const ROUGH = 0.25;         // the furniture's own roughness (M.rhodium has 0.045): see the material below
const SINK = 0.02;          // every foot stands this far into the dial, so no seam shows
const Z0 = D.dialZ - SINK;
const TOP = D.appliedTop;

// ---------------------------------------------------------------- the numerals
// ASK: dims.js has numeralH 2.8 and numeralR 11.4. Traced on the picture the 12 is 2.93 wide (dims.js: 2.90) and
// 3.10 high, the 9 is 1.97 by 3.13, and their middles stand at 11.69 (the 12), 11.64 (the 9) and 11.55 (the 6) from
// the dial's centre. Wanted in dims.js: numeralH 3.1, numeralR 11.6.
const NUMERAL_H = 3.1;
const NUMERAL_R = 11.6;
const NUMERAL_BEVEL = 0.035;   // the small diamond-cut edge round each flat top (estimate; about 2 px in the picture)

// The outlines, traced from the picture by its colour (the metal is neutral grey, the dial blue) and tidied by hand.
// Points are [x, y] in mm about the middle of the figure's own box, anticlockwise; a third value of 1 marks a sharp
// corner, and the curve runs smoothly through the others. As traced they are 3.10 high.
const TRACED_H = 3.1;
const ONE = [[-1.455, -1.55, 1], [-1.03, -1.55, 1], [-1.03, 1.55, 1], [-1.455, 1.55, 1]];
const TWO = [
  [0.52, 1.55], [0.221, 1.494], [0.01, 1.384], [-0.169, 1.231], [-0.3, 1.034], [-0.37, 0.849],
  [-0.416, 0.579, 1], [0.014, 0.579, 1],                                  // the stroke's flat end
  [0.048, 0.70], [0.105, 0.83], [0.22, 0.955], [0.362, 1.036], [0.52, 1.062], [0.671, 1.047], [0.835, 0.975],
  [0.94, 0.9], [0.997, 0.8], [1.024, 0.685], [1.017, 0.527], [0.964, 0.379], [0.882, 0.269],
  [0.691, 0.13], [0.493, -0.003], [0.302, -0.142], [0.107, -0.275], [-0.077, -0.424], [-0.221, -0.589],
  [-0.344, -0.793], [-0.423, -0.997], [-0.471, -1.229],
  [-0.485, -1.55, 1], [1.452, -1.55, 1], [1.452, -1.12, 1], [0.016, -1.12, 1],   // the foot
  [0.081, -0.971], [0.139, -0.849], [0.216, -0.77], [0.398, -0.627], [0.56, -0.51], [0.74, -0.385],
  [0.91, -0.256], [1.099, -0.137], [1.206, -0.041], [1.28, 0.06], [1.374, 0.235], [1.432, 0.4],
  [1.466, 0.587], [1.46, 0.796], [1.42, 0.95], [1.333, 1.113], [1.205, 1.263], [1.063, 1.391],
  [0.857, 1.493], [0.69, 1.54],
];
const NINE = [
  [-0.01, 1.563], [-0.269, 1.528], [-0.47, 1.443], [-0.635, 1.333], [-0.774, 1.193], [-0.882, 1.027],
  [-0.959, 0.823], [-0.986, 0.62], [-0.969, 0.431], [-0.921, 0.239], [-0.826, 0.043], [-0.69, -0.11],
  [-0.512, -0.228], [-0.316, -0.313], [-0.144, -0.357], [0.092, -0.37], [0.3, -0.362],
  [0.54, -0.335, 1],                                                      // where the bowl meets the stem
  [0.546, -0.45], [0.539, -0.626], [0.492, -0.797], [0.412, -0.933], [0.294, -1.037], [0.171, -1.1],
  [0.016, -1.128], [-0.121, -1.115], [-0.27, -1.062], [-0.384, -0.983], [-0.46, -0.9],
  [-0.524, -0.827, 1], [-0.924, -0.999, 1],                               // the tail's flat end
  [-0.828, -1.131], [-0.702, -1.284], [-0.546, -1.407], [-0.349, -1.502], [-0.158, -1.549], [0.038, -1.563],
  [0.252, -1.535], [0.403, -1.483], [0.529, -1.42], [0.63, -1.34], [0.722, -1.238], [0.851, -1.04],
  [0.932, -0.838], [0.966, -0.604], [0.98, -0.365], [0.985, -0.127], [0.985, 0.112], [0.985, 0.351],
  [0.985, 0.6], [0.965, 0.78], [0.912, 0.975], [0.815, 1.147], [0.687, 1.296], [0.513, 1.428],
  [0.315, 1.517], [0.15, 1.553],
];
const NINE_COUNTER = { x: -0.008, y: 0.602, r: 0.553 };   // the bowl's opening: a circle on the picture

/** A closed outline through traced points: a Catmull-Rom curve through the smooth ones, sharp at the corners. */
function curve(points, steps = 5) {
  const n = points.length, out = [];
  const corner = (i) => points[(i + n) % n][2] === 1;
  const at = (i) => points[(i + n) % n];
  for (let i = 0; i < n; i++) {
    const p1 = at(i), p2 = at(i + 1);
    out.push([p1[0], p1[1]]);
    if (corner(i) && corner(i + 1)) continue;                    // a straight edge between two corners
    const p0 = corner(i) ? p1 : at(i - 1), p3 = corner(i + 1) ? p2 : at(i + 2);
    for (let k = 1; k < steps; k++) {
      const t = k / steps, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (3 * b - a - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  return out;
}

const circle = (c, n = 40) => Array.from({ length: n }, (_, i) => [c.x + c.r * Math.cos(i / n * TAU), c.y + c.r * Math.sin(i / n * TAU)]);

/** Triangles as a geometry with flat normals: every face of this furniture is a crisp cut. */
function soup(P) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.computeVertexNormals();
  return g;
}
const bare = (g) => {
  const n = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k);
  return n;
};

/**
 * A flat-topped plate with a counter cut through it (the 6 and the 9; the kit's bevelPlate takes no holes): walls
 * from z0, a bevel in by `bevel`, and the mirror-flat top at z1. outer is anticlockwise, hole clockwise.
 */
function holedPlate(outer, hole, z0, z1, bevel) {
  if (polyArea(outer) < 0) outer = outer.slice().reverse();
  if (polyArea(hole) > 0) hole = hole.slice().reverse();
  const P = [];
  const tri = (a, b, c) => P.push(...a, ...b, ...c);
  const zs = z1 - bevel;
  for (const loop of [outer, hole]) {
    const top = insetPoly(loop, bevel), n = loop.length;     // left of travel is into the metal for both loops
    for (let i = 0; i < n; i++) {
      const p = loop[i], q = loop[(i + 1) % n], s = top[i], t = top[(i + 1) % n];
      tri([p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], zs]); tri([p[0], p[1], z0], [q[0], q[1], zs], [p[0], p[1], zs]);
      tri([p[0], p[1], zs], [q[0], q[1], zs], [t[0], t[1], z1]); tri([p[0], p[1], zs], [t[0], t[1], z1], [s[0], s[1], z1]);
    }
  }
  const a = insetPoly(outer, bevel), b = insetPoly(hole, bevel), all = [...a, ...b];
  const faces = THREE.ShapeUtils.triangulateShape(a.map((p) => new THREE.Vector2(p[0], p[1])), [b.map((p) => new THREE.Vector2(p[0], p[1]))]);
  for (const [i, j, k] of faces) {
    const A = all[i], B = all[j], C = all[k];
    const ccw = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]) > 0;
    if (ccw) tri([A[0], A[1], z1], [B[0], B[1], z1], [C[0], C[1], z1]); else tri([A[0], A[1], z1], [C[0], C[1], z1], [B[0], B[1], z1]);
  }
  return soup(P);
}

// A flat mirror facing straight up shows only the studio's dim front wall, and the numerals come out as dull as the
// dial; on the watch they are the brightest things on it, a pale silver with a soft gradient. So the flat tops are
// shaded as a very slight pillow: the geometry stays flat, and the normals lean outwards from the figure's middle,
// up to LEAN at its far edge, about a normal tipped TIP towards 6 o'clock and TIP_X towards 3. That turns the
// mirror, for a watch seen from the front, from the dim wall behind the camera to the studio's low front fill
// (kit/env.js: a broad soft box 34 degrees below the camera's line and 12 to its right), as a photographer would
// place a card to light a flat polished top.
const LEAN = Math.tan(4 * DEG);
const TIP = Math.tan(16.5 * DEG);
const TIP_X = Math.tan(5 * DEG);
function pillow(g, cx, cy, reach) {
  const P = g.attributes.position, N = g.attributes.normal;
  for (let i = 0; i < P.count; i++) {
    if (N.getZ(i) < 0.999 || P.getZ(i) < TOP - 1e-4) continue;
    const x = LEAN * (P.getX(i) - cx) / reach + TIP_X, y = LEAN * (P.getY(i) - cy) / reach - TIP, l = Math.hypot(x, y, 1);
    N.setXYZ(i, x / l, y / l, 1 / l);
  }
  return g;
}

const place = (pts, k, x, y, turn = false) => pts.map(([px, py]) => (turn ? [x - px * k, y - py * k] : [x + px * k, y + py * k]));

// ---------------------------------------------------------------- the indices
// ASK: dims.js has the indices from r 10.05 to 13.68, 0.21 wide at the centre end and 0.45 at the rim end; those
// are one facet's width and the ridge's length. Across both facets, on the picture (the bars at 1, 5, 7, 8 and 11):
// the narrow end is 0.44 wide at r 10.08, the wide end 1.05 wide at r 14.15, and the ridge stops at r 13.82 where a
// third, triangular facet falls to the wide end. Wanted in dims.js: indexR0 10.08, indexR1 14.15, indexW0 0.44,
// indexW1 1.05 (and a figure for the ridge's end, 13.82).
const INDEX = {
  r0: 10.08, r1: 14.15, w0: 0.44, w1: 1.05,
  hip1: 0.33,       // the end facet at the rim: the ridge stops this far short of the end
  hip0: 0.07,       // a much smaller one at the centre end
  eave: 0.24,       // the side walls' height above the dial at the wide end: the roof falls 15 degrees (estimate;
                    // steeper, the facet turned from the light goes near black, and on the watch both are pale)
};

/** One index pointing at 12: two flat roof facets meeting on a level ridge, a facet at each end, and the walls. */
function indexBar() {
  const { r0, r1, w0, w1, hip0, hip1, eave } = INDEX;
  const a = w0 / 2, b = w1 / 2;
  // Both roof facets are true planes falling from the ridge at one slope, so the walls are taller at the narrow end.
  const slope = (TOP - (D.dialZ + eave)) / b;
  const za = TOP - slope * a, zb = TOP - slope * b;
  const A0 = [-a, r0, za], A1 = [a, r0, za], B1 = [b, r1, zb], B0 = [-b, r1, zb];
  const R0 = [0, r0 + hip0, TOP], R1 = [0, r1 - hip1, TOP];
  const P = [];
  const tri = (p, q, r) => P.push(...p, ...q, ...r);
  const quad = (p, q, r, s) => { tri(p, q, r); tri(p, r, s); };
  quad(A1, B1, R1, R0);            // the facet towards 3
  quad(B0, A0, R0, R1);            // the facet towards 9
  tri(B1, B0, R1);                 // the end facet at the rim
  tri(A0, A1, R0);                 // and at the centre
  const foot = (p) => [p[0], p[1], Z0];
  for (const [p, q] of [[A0, A1], [A1, B1], [B1, B0], [B0, A0]]) quad(foot(p), foot(q), q, p);
  return soup(P);
}

// ---------------------------------------------------------------- the pearls
// A polished pearl at each hour on the minute track, 0.65 across. In the picture each sits in a dark ring 1.1 across
// that lies flat on the dial with the track's dashes: that ring is printed (dial.js prints it), and the pearl is a
// short polished post with a domed top standing in it.
const PEARL = { r: 0.325, wall: 0.1, dome: 0.14 };

function pearl() {
  const { r, wall, dome } = PEARL, z = D.dialZ + wall, run = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8 * Math.PI / 2; run.push([Math.max(1e-4, r * Math.cos(t)), z + dome * Math.sin(t)]); }
  return bare(lathe([[[r, Z0], [r, z]], run], { segs: 28 }));
}

// ---------------------------------------------------------------- the date window's frame
// Measured on the picture: 4.04 by 3.34 outside, 3.18 by 2.59 open, so 0.41 wide all round, with sharp mitred
// corners: a flat polished top about 0.3 wide, a small bevel round its outside and a narrower one in to the opening,
// where the dial's own sloping walls begin.
const FRAME = {
  edge: 0.07,       // the bevel round the outside, in plan and in height
  inner: 0.04,      // the cut round the opening
};

function dateFrame() {
  const W = D.dateFrameW / 2, H = D.dateFrameH / 2, w = D.dateW / 2, h = D.dateH / 2;
  const { edge, inner } = FRAME;
  // rings of the section from the outside in: [half width, half height, z]
  const rings = [
    [W, H, Z0], [W, H, TOP - edge], [W - edge, H - edge, TOP], [w + inner, h + inner, TOP],
    [w, h, TOP - inner], [w, h, D.dialZ],       // the opening's wall stops on the dial plate's own edge
  ];
  const P = [];
  const tri = (p, q, r) => P.push(...p, ...q, ...r);
  const corners = ([x, y, z]) => [[D.dateX + x, y, z], [D.dateX - x, y, z], [D.dateX - x, -y, z], [D.dateX + x, -y, z]];
  for (let i = 0; i < rings.length - 1; i++) {
    const o = corners(rings[i]), n = corners(rings[i + 1]);
    for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; tri(o[k], o[j], n[j]); tri(o[k], n[j], n[k]); }
  }
  return pillow(soup(P), D.dateX, 0, W);
}

// ---------------------------------------------------------------- the emblem
// The JL emblem from emblem.js at its own size, a flat polished top with a small bevel, and the fine line down the
// middle of the stem as a low ridge (it reads as a bright line on the picture).
const EMBLEM_BEVEL = 0.03;
const LINE_UP = 0.015;

function emblem() {
  const out = emblemOutline().map(([x, y]) => [x, y + D.emblemY]);
  const plate = pillow(bare(bevelPlate(out, Z0, TOP, EMBLEM_BEVEL)), 0, D.emblemY, EMBLEM.width / 2);
  const half = EMBLEM.line / 2, y0 = D.emblemY + EMBLEM.bottom + 0.06, y1 = D.emblemY + EMBLEM.top - 0.11;
  const z = TOP - 0.01, P = [];
  const tri = (p, q, r) => P.push(...p, ...q, ...r);
  const a = [-half, y0, z], b = [half, y0, z], c = [half, y1, z], d = [-half, y1, z], e = [0, y0, TOP + LINE_UP], f = [0, y1, TOP + LINE_UP];
  tri(b, c, f); tri(b, f, e); tri(d, a, e); tri(d, e, f); tri(a, b, e); tri(c, d, f);
  return [plate, soup(P)];
}

// ---------------------------------------------------------------- the part
export async function buildNumerals({ M, F, renderer, frozen, report }) {
  void F; void renderer; void frozen;
  const group = new THREE.Group();
  const parts = [], warn = (w) => report.warnings.push(`numerals: ${w}`);
  const k = NUMERAL_H / TRACED_H;

  // the 12 at the top, the 9 at the left, and the 6 at the bottom: the 9 turned half a turn. All upright.
  const one = curve(ONE), two = curve(TWO), nine = curve(NINE), counter = circle(NINE_COUNTER);
  const reach = NUMERAL_H / 2;
  parts.push(pillow(bare(bevelPlate(place(one, k, 0, NUMERAL_R), Z0, TOP, NUMERAL_BEVEL)), 0, NUMERAL_R, reach));
  parts.push(pillow(bare(bevelPlate(place(two, k, 0, NUMERAL_R), Z0, TOP, NUMERAL_BEVEL)), 0, NUMERAL_R, reach));
  parts.push(pillow(holedPlate(place(nine, k, -NUMERAL_R, 0), place(counter, k, -NUMERAL_R, 0), Z0, TOP, NUMERAL_BEVEL), -NUMERAL_R, 0, reach));
  parts.push(pillow(holedPlate(place(nine, k, 0, -NUMERAL_R, true), place(counter, k, 0, -NUMERAL_R, true), Z0, TOP, NUMERAL_BEVEL), 0, -NUMERAL_R, reach));

  const bar = indexBar();
  for (const h of [1, 2, 4, 5, 7, 8, 10, 11]) parts.push(bar.clone().rotateZ(-h * 30 * DEG));
  bar.dispose();

  const dot = pearl();
  for (let h = 0; h < 12; h++) parts.push(dot.clone().translate(0, D.dotR, 0).rotateZ(-h * 30 * DEG));
  dot.dispose();

  parts.push(dateFrame(), ...emblem());

  const geo = merge(parts);
  for (const p of parts) if (p !== geo) p.dispose();
  // The furniture's own metal: M.rhodium with a softer reflection. A perfect mirror this small shows one point of
  // the studio, often a dark one; a little roughness lets each face show the average of what is round that point, as
  // the real parts do under a photographer's diffusers. Still a metal, still polished to the eye.
  const metal = M.rhodium.clone();
  metal.name = 'applied rhodium';
  metal.roughness = ROUGH;
  const mesh = new THREE.Mesh(geo, metal);
  mesh.name = 'applied furniture';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  // --- checks
  const xs = [...one, ...two].map((p) => p[0] * k), twelveW = Math.max(...xs) - Math.min(...xs);
  if (Math.abs(twelveW - 2.9) > 2.9 * 0.03) warn(`the 12 is ${twelveW.toFixed(2)} wide, not 2.90`);
  if (NUMERAL_R + NUMERAL_H / 2 > D.trackDashR0 - 0.2) warn('the 12 reaches the minute track');
  if (INDEX.r1 > D.dotR - 0.55 - 0.1) warn('an index reaches the dark ring round its pearl');
  if (INDEX.r0 < D.hourLen + 0.3) warn('the hour hand\'s tip reaches the indices');
  if (D.dateX - D.dateFrameW / 2 < 8.2) warn('the date frame is too near the centre');
  if (D.hourZ - 0.25 - (TOP + LINE_UP) < 0.15) warn('the hour hand does not clear the applied furniture');
  const triangles = geo.attributes.position.count / 3;
  if (triangles > 12000) warn(`${triangles} triangles`);

  report.numerals = {
    triangles, drawCalls: 1,
    numerals: { height: NUMERAL_H, r: NUMERAL_R, twelveWide: +twelveW.toFixed(3) },
    index: { ...INDEX }, pearl: 2 * PEARL.r, top: TOP,
  };

  return { group, dispose() { geo.dispose(); metal.dispose(); } };
}
