// Case back: the closed one. A brushed ring with six half-round key notches round a sunk medallion, on which the
// lettering, the trident (its foot is the brand's double-G) and the waves stand 0.25 proud, bright on a matt floor.
// Traced on a straightened copy of the maker's picture (53.33 px to the mm, centre at 800, 800; the picture's own lean
// of 1.8 degrees is taken out). Drawn as you see it from behind, 12 up, x to the right and z toward you, in a group
// that is then turned half a turn about Y.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, gridGeo, lathe, merge } from '../../kit/geo.js';
import { plate } from '../../kit/finishes.js';
import { D } from './dims.js';
import { RING, NUMBER } from './back-glyphs.js';

const PX = 53.33;                       // picture pixels to the mm
const up = (dx, y) => [dx / PX, (800 - y) / PX];
const mirror = (pts) => pts.map(p => [-p[0], p[1]]).reverse();

export const BACK = {
  bevel: 0.06,          // rounding of the relief's edges [R: a bright line about 3 px wide]
  waveClipR: 10.6,      // the waves stop short of the thin ring
  waveCrestY: 239.5,    // top of the first wave at the 12-6 line, picture pixels
  wavePitch: 102.5,
  waveH: 50,
  waveA: 17,            // half the swing, crest on the 12-6 line
  waveL: 400,           // from crest to crest
  textCap: 1.5,
  arcR: 14.5,           // the line over the number: radius, top, width
  arcTop: 1150,
  arcW: 0.34,
  notchFloorZ: -1.72,   // the notches' flat floor
};

// --- trident: right half from the tip down to the foot, picture pixels from the 12-6 line -----------------------------
const TRIDENT = [
  [0, 310], [60, 415], [18.5, 415], [23, 661], [48, 681], [176, 680], [180, 676], [184, 528], [145, 527],
  [225, 425], [225, 693], [190, 724], [48, 724], [23, 741], [23, 772], [48, 757], [187, 756], [225, 783],
  [224, 804], [194, 822], [157, 792], [85, 792], [73, 803], [72, 899], [84, 911], [154, 910], [160, 904],
  [125, 877], [124, 856], [147, 839], [169, 839], [225, 880], [225, 920], [189, 946], [48, 945], [24, 929], [23.5, 1133],
];
function trident() {
  const right = TRIDENT.map(p => up(p[0], p[1]));
  return [...right, ...mirror(right.slice(1))];
}

// --- waves -------------------------------------------------------------------------------------------------------------
const swing = (dx) => BACK.waveA * (1 - Math.cos(TAU * dx / BACK.waveL));
const rowTop = (row, dx) => BACK.waveCrestY + BACK.wavePitch * (row - 1) + swing(dx);
/**
 * One wave from x a (its top edge) / b (its bottom edge) to c / d, or out to the clip circle when c is not given. `via`
 * adds points between the ends of the left edge, `notch` points into the lower edge (where the prong's tip cuts it).
 */
function wave(row, a, b, { c = null, d = c, via = [], notch = null } = {}) {
  const R = BACK.waveClipR * PX, step = 9;
  const circle = (dx, s) => 800 + s * Math.sqrt(Math.max(0, R * R - dx * dx));
  const top = (x) => Math.max(rowTop(row, x), circle(x, -1)), bot = (x) => Math.min(rowTop(row, x) + BACK.waveH, circle(x, 1));
  let end = c;
  if (end === null) { end = Math.max(a, b); while (end < R - 0.5 && bot(end + 0.5) - top(end + 0.5) > 1.5) end += 0.5; }
  const run = (f, x0, x1) => { const n = Math.max(1, Math.ceil(Math.abs(x1 - x0) / step)); return Array.from({ length: n + 1 }, (_, i) => { const x = x0 + (x1 - x0) * i / n; return up(x, f(x)); }); };
  const e2 = c === null ? end : d;
  const low = notch ? [...run(bot, e2, notch[2][0]), up(...notch[1]), ...run(bot, notch[0][0], b)] : run(bot, e2, b);
  const pts = [...run(top, a, end), ...low, ...via.map(p => up(...p)).reverse()];
  return pts.filter((p, i) => { const q = pts[(i + 1) % pts.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.02; });
}
function waves() {
  const half = [
    wave(2, 37, 65, { notch: [[207], [237, 381], [237.5]] }),
    wave(3, 32, 32, { c: 166, d: 133 }), wave(3, 238, 238),
    wave(4, 34, 34, { c: 170 }), wave(4, 238, 238),
    [[36, 653], [97, 662], [92, 666], [51, 665]].map(p => up(...p)),
    wave(5, 238, 201, { via: [[238, 705]] }),
    wave(6, 238, 201, { via: [[238, 810]] }),
    wave(7, 237, 226, { via: [[237, 920]] }),
    wave(8, 37, 37), wave(9, 37, 37),
    [...[290, 325, 360, 395, 430].map(x => up(x, 1162 + swing(x))), up(404, 1190), up(377, 1213), up(335, 1196)],
  ];
  const first = wave(1, 0, 0), whole = [...mirror(first.filter(p => p[0] > 0.01)), ...first.filter(p => p[0] > 0.01)];
  // the first wave runs right across: its top left to right, then its bottom back
  const R1 = first.filter(p => p[0] > 0.01), mid = (f) => up(0, f);
  const cut = R1.reduce((m, p, i) => (p[0] > R1[m][0] ? i : m), 0);
  const topR = R1.slice(0, cut + 1), botR = R1.slice(cut + 1);
  whole.length = 0;
  whole.push(...topR.map(p => [-p[0], p[1]]).reverse(), mid(Math.max(BACK.waveCrestY, 800 - BACK.waveClipR * PX)), ...topR, ...botR, mid(BACK.waveCrestY + BACK.waveH), ...botR.map(p => [-p[0], p[1]]).reverse());
  return [whole, ...half, ...half.map(mirror)];
}

// --- lettering ---------------------------------------------------------------------------------------------------------
/** Letters laid along x: [{ x, loops }] with their total width, `track` added between them. Cap height 1. */
function setLine(font, str, track) {
  const chars = [...str]; let x = 0; const out = [];
  chars.forEach((ch, i) => {
    if (ch === ' ') { x += 0.36 + track; return; }
    const [adv, loops] = font[ch];
    out.push({ mid: x + adv / 2, adv, loops });
    x += adv + (i + 1 < chars.length ? track : 0);
  });
  return { out, total: x };
}
/** Pairs whose equal gaps look too open, in cap heights. */
const tuck = { LA: 0.12, AS: 0.08, AL: 0.05, AN: 0.04, MA: 0.06, AD: 0.06, NY: 0.07 };
/**
 * A word round the ring from clock angle a0 to a1 (degrees, along the reading direction), tops outward or inward.
 * `gap` is the clear space between neighbouring letters in cap heights, read from the picture; the letters are then
 * drawn a little wider or narrower so that the word fills its measured angle.
 */
function ringWord(str, a0, a1, inward, gap) {
  const cap = BACK.textCap, R = inward ? D.medalRingR + 0.72 + cap : D.medalRingR + 0.9;     // radius of the baseline
  const mid = R + (inward ? -cap / 2 : cap / 2), want = Math.abs(a1 - a0) * DEG * mid / cap;
  const list = [...str].map((ch, i, all) => {
    const loops = RING[ch][1], xs = loops.flat().map(p => p[0]), lo = Math.min(...xs), hi = Math.max(...xs);
    return { loops, c: (lo + hi) / 2, w: hi - lo, after: i + 1 < all.length ? gap - (tuck[ch + all[i + 1]] || 0) : 0 };
  });
  const ink = list.reduce((n, l) => n + l.w, 0), air = list.reduce((n, l) => n + l.after, 0);
  const sx = Math.min(1.25, Math.max(0.85, (want - air) / ink)), dir = a1 > a0 ? 1 : -1;
  let x = (want - ink * sx - air) / 2;
  return list.map(({ loops, c, w, after }) => {
    const m = x + w * sx / 2; x += w * sx + after;
    const a = (a0 + dir * m * cap / mid / DEG) * DEG, t = inward ? -a + Math.PI : -a, co = Math.cos(t), si = Math.sin(t);
    const o = [R * Math.sin(a), R * Math.cos(a)];
    return loops.map(l => l.map(([px, y]) => { const u = (px - c) * sx * cap, v = y * cap; return [o[0] + u * co - v * si, o[1] + u * si + v * co]; }));
  });
}
const area = (l) => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
const inside = (p, l) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if ((l[i][1] > p[1]) !== (l[j][1] > p[1]) && p[0] < (l[j][0] - l[i][0]) * (p[1] - l[i][1]) / (l[j][1] - l[i][1]) + l[i][0]) c = !c; return c; };
/** Sort a letter's outlines into bodies with their holes (an umlaut is three bodies). */
function bodies(loops) {
  const s = Math.sign(area(loops.reduce((a, b) => (Math.abs(area(a)) > Math.abs(area(b)) ? a : b))));
  const solid = loops.filter(l => Math.sign(area(l)) === s), holes = loops.filter(l => Math.sign(area(l)) !== s);
  return solid.map(l => ({ l, holes: holes.filter(h => inside(h[0], l)) }));
}

function arcLine() {
  const cy = (800 - BACK.arcTop) / PX - BACK.arcR, r0 = BACK.arcR - BACK.arcW, reach = 6.88, n = 40;
  const run = (r) => { const a = Math.asin(reach / r); return Array.from({ length: n + 1 }, (_, i) => { const t = -a + 2 * a * i / n; return [r * Math.sin(t), cy + r * Math.cos(t)]; }); };
  return [...run(BACK.arcR), ...run(r0).reverse()];
}

// --- the brushed ring with its notches -----------------------------------------------------------------------------------
function ringGeo() {
  const zAt = (r) => (r <= D.backCrestR ? -D.backZ : -D.backZ + (D.bandZ * -1 + D.backZ) * (r - D.backCrestR) / (D.backR - D.backCrestR));
  const w = D.notchW / 2, rc = D.notchR + w, half = Math.asin(w / rc);                        // rounding centred here, its innermost point at notchR
  const inner = (t) => { const c = Math.cos(t), k = rc * rc - w * w; return rc * c - Math.sqrt(Math.max(0, rc * rc * c * c - k)); };
  const A = [];                                                                                // [angle, radius where the metal ends], anticlockwise
  for (let i = 0; i < 6; i++) {
    const c = Math.PI / 2 - (D.notchA0 + 60 * i) * DEG;
    const list = [];
    for (let j = 0; j <= 26; j++) { const t = half * Math.sin(-Math.PI / 2 + Math.PI * j / 26); list.push([c + t, inner(t)]); }
    A.push({ c, list });
  }
  A.sort((p, q) => p.c - q.c);
  const cols = [];
  A.forEach(({ c, list }, i) => {
    cols.push([c - half, D.backR], ...list, [c + half, D.backR]);
    const next = i < 5 ? A[i + 1].c : A[0].c + TAU, a = c + half, b = next - half;
    for (let j = 1; j < 36; j++) cols.push([a + (b - a) * j / 36, D.backR]);
  });
  cols.push([cols[0][0] + TAU, cols[0][1]]);
  // two bands so the crest stays a crease: flat from the medallion's edge, then the slope
  const band = (r0, rEnd, rows) => gridGeo(rows + 1, cols.length, (i, j, o) => {
    const [a, lim] = cols[j], r = r0 + (Math.max(r0, Math.min(rEnd, lim)) - r0) * i / rows;
    o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = zAt(r);
  }, (i, j, o) => { const r = r0 + (rEnd - r0) * i / rows; o[0] = cols[j][0] * 16 / BRUSH_TILE; o[1] = r / BRUSH_TILE; });
  const floorZ = -BACK.notchFloorZ;
  const walls = A.map(({ list, c }) => {
    const edge = [[c - half, D.backR], ...list, [c + half, D.backR]];
    return gridGeo(2, edge.length, (i, j, o) => { const [a, r] = edge[j]; o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = i ? Math.max(zAt(r), floorZ) : floorZ - 0.02; },
      (i, j, o) => { o[0] = j / 8; o[1] = i / 8; });
  });
  // The floor is flat until the ring's slope has come down to it, then follows the slope to the edge. Left flat it stood
  // clear of the edge, and seen from the side the page showed through under it.
  const rows = [D.notchR - 0.1, D.backCrestR + (floorZ + D.backZ) * (D.backR - D.backCrestR) / (D.backZ - D.bandZ), D.backR];
  const floors = A.map(({ c }) => gridGeo(3, 9, (i, j, o) => { const a = c + (half + 0.012) * (j / 4 - 1), r = rows[i]; o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = i === 2 ? zAt(r) : floorZ; },
    (i, j, o) => { o[0] = j / 8; o[1] = i / 4; }));
  return { flat: band(D.medalR, D.backCrestR, 3), slope: band(D.backCrestR, D.backR, 8), walls: merge(walls), floors: merge(floors) };
}

export async function buildBack({ M, F, report }) {
  const group = new THREE.Group(); group.name = 'back';
  const face = new THREE.Group(); face.rotation.y = Math.PI; group.add(face);
  const add = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = true; m.receiveShadow = true; face.add(m); return m; };

  const ring = ringGeo();
  add(merge([ring.flat, ring.slope]), M.brushed, 'case back ring');
  const matt = F.grain.clone(); matt.color.set(0x94979b); matt.side = THREE.DoubleSide;   // the notches: bare steel, as grey as the ring
  add(merge([ring.walls, ring.floors]), matt, 'case back notches');

  // sunk medallion: a polished slope down to the matt floor, and the edge that runs up into the case
  const z = (v) => -v;
  add(lathe([[[D.medalR, z(D.backZ)], [D.medalR - 0.1, z(D.backZ) - 0.05], [D.medalR - 0.55, z(D.medalFloorZ)]]], { segs: 256 }), M.polished, 'medallion slope');
  add(lathe([[[D.medalR - 0.54, z(D.medalFloorZ)], [0, z(D.medalFloorZ)]]], { segs: 128 }), F.medalFloor, 'medallion floor');
  add(lathe([[[D.backR, z(D.bandZ) - 0.4], [D.backR, z(D.bandZ)]]], { segs: 256 }), M.polished, 'case back edge');

  // the relief. Its upright sides stand in narrow trenches and get little light; as bright as the tops, they made a
  // glaring wavy pattern when the back was seen almost edge-on.
  const low = F.relief.clone(); low.vertexColors = true;
  const sunk = (geo) => {
    const n = geo.attributes.normal, c = new Float32Array(n.count * 3);
    for (let i = 0; i < n.count; i++) c.fill(0.22 + 0.78 * Math.min(1, Math.max(0, n.getZ(i) / 0.6)), i * 3, i * 3 + 3);
    return geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  };
  const z0 = z(D.medalFloorZ) - 0.02, z1 = z(D.medalReliefZ), b = BACK.bevel;
  const words = [
    ringWord('GLASHÜTTE', -62.6, 0.4, false, 0.3), ringWord('ORIGINAL', 8.6, 62.9, false, 0.36),
    ringWord('DIN', 180 + 96.2, 180 + 81.4, true, 0.18), ringWord('8306', 180 + 77.6, 180 + 53.2, true, 0.2),
    ringWord('MADE', 180 + 40.3, 180 + 14.0, true, 0.18), ringWord('IN', 180 + 10.9, 180 + 3.4, true, 0.16), ringWord('GERMANY', 180 - 0.6, 180 - 42.0, true, 0.15),
    ringWord('20', 180 - 61.6, 180 - 73.6, true, 0.18), ringWord('bar', 180 - 78.6, 180 - 92.0, true, 0.15),
  ].flat();
  const cap = 1.38, line = setLine(NUMBER, 'Nr. M2020', 0), k = 9.53 / (line.total * cap);
  const number = line.out.map(({ mid, adv, loops }) => loops.map(l => l.map(([x, y]) => [(mid - adv / 2 + x - line.total / 2) * cap * k + 0.23, -8.7 - cap / 2 + y * cap])));
  const parts = [
    ...[...words, ...number].flatMap(bodies).map(({ l, holes }) => plate(l, { holes, z0, z1, bevel: 0.045, steps: 1 })),
    plate(trident(), { z0, z1, bevel: b }), ...waves().map(w => plate(w, { z0, z1: z1 - 0.004, bevel: b })), plate(arcLine(), { z0, z1: z1 - 0.008, bevel: b }),
  ];
  add(merge(parts.map(p => p.top)), F.relief, 'relief faces');
  add(sunk(merge(parts.map(p => p.edge))), low, 'relief edges');
  const r1 = D.medalRingR, r0 = r1 - 0.47;
  add(sunk(lathe([[[r0, z0], [r0, z1 - b], [r0 + b * 0.4, z1 - b * 0.4], [r0 + b, z1], [r1 - b, z1], [r1 - b * 0.4, z1 - b * 0.4], [r1, z1 - b], [r1, z0]].reverse()], { segs: 256 })), low, 'medallion ring');

  if (report) {
    let triangles = 0;
    group.traverse(o => { if (o.isMesh) triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
    report.back = { triangles };
    let bad = 0;
    for (const p of parts) for (const g of [p.top, p.edge]) { const a = g.attributes.position.array; for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) bad++; }
    if (bad) report.warnings.push(`back: ${bad} broken coordinates in the relief`);
  }
  return { group };
}
