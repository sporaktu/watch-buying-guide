// The H-link bracelet: both end links, 13 Hs and 15 centre pieces, up to the last centre piece of each half. The solved
// chain is band.js's; the clasp between the last pins, with its own hinge pieces, is clasp.js's.
//
//   the H         two outer bars and a crossbar, one rigid piece on two pins. From the side a bar is a slim lens: a crowned
//                 top that falls to rounded ends, a flat wrist side with round corners. Top, ends and wrist side are satin
//                 with the grain along the bracelet, the outer flank is a flat mirror, a small polished round between them
//   the centre    a crowned piece across the joint of two Hs, standing a little above them; its ends roll down to the
//                 crossbars, which are lower and run up into the bars at either side in a soft curve
//   the end link  two arms and a thinner centre plate between two hairlines, all under the lugs' own top line
// A piece's own frame: +Y along the bracelet from the case to the clasp, +Z out from the wrist, its first pin at the origin.
// All links are alike, as the real ones are: no top is bent to its own joints. Every surface is baked into the watch's
// coordinates and merged by material, so the whole bracelet is three meshes. No canvas and no material is needed to build it.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, extrude, gridGeo, lathe, merge } from '../../kit/geo.js';
import { densify, normals2, piece, placed, polyGap, roundCorners, sideBright, sideHair, strip } from '../../kit/link.js';
import { checkBand } from '../../kit/knuckle.js';
import { BAND, bandWidth, overhang, rowsAt, solveBand } from './band.js';
import { D, lugTop, lugUnder, underLugTop } from './dims.js';

export const BRACELET = BAND;

const UP = BAND.thicknessUp, DOWN = BAND.thicknessDown, OVER = overhang();
const CX = BAND.rowCentre / 2 - BAND.rowGap / 2, BX = BAND.rowCentre / 2 + BAND.rowGap / 2;   // side of the centre row, inner side of the bars

// NOT IN DIMS: the shape of a link. [R] from the outlines of five flanks on hydro-gallery-clasp-emblem.png, each fitted by
// a profile of 8.0 by 2.75 under any affine map. The best fits have a crown of 0.55 to 0.85 and round ends of 0.8 to 1.0.
// A crown over 0.5 waves more along the band than kit/knuckle.js's check allows (0.10 of the thickness), so it is 0.5
// with fuller ends, which fits the five outlines within 0.06 to 0.11 rms against 0.06 to 0.10 at best.
const LINK = {
  crown: 0.5,          // [R] an outer bar's top falls this much from its middle to its ends, as one arc...
  lip: 1.2,            // [R] ...and turns down into the end with this radius
  foot: 1.0,           // [R] radius of its wrist-side corners
  rise: 0.15,          // [R] the centre pieces' crest stands this far above the bars'
  crownC: 0.42,        // [R] and their own fall...
  lipC: 0.8,           // [R] ...roll...
  footC: 0.6,          // [E] ...and wrist-side corners: they must clear the crossbar at the tightest joint
  lastOver: 0.35,      // the last centre piece runs this far past its pin: it stops at the end of the clasp's cover
  dome: [3, 4.5],      // [E] the polished flank is a little domed: its normal leans this many degrees at its ends, and at its
                       // top and foot. Flat, it mirrors one spot of the room and reads as pale plastic; at twice this it
                       // looks like the bowl of a spoon in the display-case light
  bevel: 0.2,          // [R] polished round between the satin and the flank
  hair: 0.08,          // edges beside the hairlines
  flare: 0.9,          // [R] the crossbar rises into the bars over this width
  hole: 0.55,          // [R] a screw's hole in the flank...
  head: 0.44,          // [R] ...its head in it...
  sink: 0.24,          // [R] ...this far down
  slot: 0.13,
  removable: [4, 3],   // [E] links with a screw on each half, counted from the clasp: at least these many show one
};
// Rows of kit/knuckle.js's check that this bracelet keeps, and one it cannot: a centre piece lies across the joint of two
// Hs, so its crest stands over the bars' lowest place. That difference is on the watch too, so its limit is wider here.
const LIMITS = { ripple: 0.10, step: 0.05, mismatch: 0.16 };
const CLEAR_MIN = 0.05;

const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

// --- side profiles --------------------------------------------------------------------------------------------------

/** A link's side profile from y0 to y1: one arc over the top falling by `crown`, rounded ends, a flat wrist side. */
function lens(y0, y1, up, { crown, lip, foot }) {
  const m = (y0 + y1) / 2, h = (y1 - y0) / 2, top = (y) => up - crown * ((y - m) / h) ** 2, run = [], a = h - 1.3 * lip, n = Math.ceil(2 * a / 0.62);
  for (let i = 0; i <= n; i++) { const y = m + a - 2 * a * i / n; run.push([y, top(y)]); }
  const poly = roundCorners([[y0, -DOWN, foot, 6], [y1, -DOWN, foot, 6], [y1, top(y1), lip, 6], ...run, [y0, top(y0), lip, 6]]);
  return Object.assign(densify(poly, 2.2, 0.06, 0.9), { top });
}

const BAR = lens(-OVER.h, BAND.hPins + OVER.h, UP, LINK);
const centreLens = (over1) => lens(-OVER.centre, BAND.cPins + over1, UP + LINK.rise, { crown: LINK.crownC, lip: LINK.lipC, foot: LINK.footC });
const CENTRE = centreLens(OVER.centre), LAST = centreLens(LINK.lastOver);
/** The side profiles, for checking other parts against them in node. */
export const SHAPES = { BAR, CENTRE, LAST };
const CROSS0 = (BAND.hPins - BAND.crossbar) / 2, CROSS1 = CROSS0 + BAND.crossbar;
const CROSS_TOP = UP + LINK.rise - BAND.crossbarSink;
const CROSS = roundCorners([[CROSS0, -DOWN + 0.03, 0.3, 4], [CROSS1, -DOWN + 0.03, 0.3, 4], [CROSS1, CROSS_TOP, 0.16, 4], [CROSS0, CROSS_TOP, 0.16, 4]]);

/** Points under the lugs' top line from y0 to y1, `depth` below it, evenly spaced along the curve. */
function lugLine(y0, y1, depth, step = 0.35) {
  const fine = [], out = [];
  for (let i = 0; i <= 800; i++) fine.push(underLugTop(y0 + (y1 - y0) * i / 800, depth));
  let acc = Infinity;
  for (let i = 0; i <= 800; i++) {
    if (i) acc += Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]);
    if (acc >= step || i === 800) { out.push(fine[i]); acc = 0; }
  }
  return out;
}

/** The end link's side profiles in the watch's own (y, z), fitted to the first two pieces of a half. */
function endProfiles(L) {
  // how far a point stands clear of the plane of piece k's near end
  const clear = (k, over) => {
    const c = Math.cos(L.heading[k]), s = Math.sin(L.heading[k]), [y0, z0] = L.pins[k];
    return { dist: (p) => -((p[0] - y0) * c + (p[1] - z0) * s) - over, c, s };
  };
  const cut = (e, depth) => {      // where the line `depth` under the lug tops comes within the gap of that end
    let a = 20, b = D.lugTipY;
    for (let i = 0; i < 50; i++) { const y = (a + b) / 2; if (e.dist(underLugTop(y, depth)) > BAND.endGap) a = y; else b = y; }
    return a;
  };
  const H = clear(1, OVER.h), C = clear(0, OVER.centre), top = BAND.topGap;
  const floor = (y) => Math.min(0.3, lugUnder(y) + 0.3 * smooth((22 - y) / 1.5) + 0.1);
  // an arm: along the wrist side, up the end that faces the first H, back under the lugs' line
  const ya = cut(H, top), tip = underLugTop(ya, top);
  let d = 0;
  while (d < 6 && tip[1] - d * H.c > floor(tip[0] + d * H.s) + 1e-3) d += 0.01;      // down that end to the wrist side
  const toe = [tip[0] + d * H.s, tip[1] - d * H.c], under = [];
  for (let i = 0; i < 9; i++) { const y = 17.1 + (toe[0] - 0.75 - 17.1) * i / 8; under.push([y, floor(y)]); }
  const arm = roundCorners([...under, [...toe, 0.45, 5], [...tip, 0.4, 6], ...lugLine(17.1, ya - 0.3, top).reverse()]);
  // the centre plate: as thick as the end of the first centre piece needs
  const yc = cut(C, top), deep = 1.5, end = underLugTop(yc, top), inner = underLugTop(yc - 0.55, top + deep);
  const plate = roundCorners([...lugLine(19.4, yc - 0.55, top + deep).slice(0, -1), [...inner, 0.2, 3], [end[0] + 0.9 * C.s, end[1] - 0.9 * C.c, 0.2, 3], [...end, 0.22, 5], ...lugLine(19.4, yc - 0.25, top).reverse()]);
  return { arm: densify(arm, 1.2, 0.06, 1), plate: densify(plate, 1.2, 0.06, 1), floor, armEnd: ya, plateEnd: yc };
}

/** Grey of each point of a profile: full on top and at the wrist, darker where it faces the next piece across a gap. */
function shades(poly, deep = 0.5) {
  return normals2(poly).map(([ny]) => 1 - deep * smooth((Math.abs(ny) - 0.5) / 0.5));
}

// --- small helpers -----------------------------------------------------------------------------------------------------

function paint(g, grey) {
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(grey), 3));
  return g;
}

/** A dark filler: the polygon of [y, z] pushed from xa to xb. */
function filler(poly, xa, xb) {
  const e = extrude(poly, Math.abs(xb - xa), { center: (xa + xb) / 2, edge: 0.01 });
  return paint(merge([e.skin, e.capA, e.capB]), 1);
}

const inset = (poly, d) => { const n = normals2(poly); return poly.map((p, i) => [p[0] - n[i][0] * d, p[1] - n[i][1] * d]); };

/** A tongue across the gap between two pieces, its ends inside both: a and b are its ends [y, z], h its half height. */
function tongue(a, b, h) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l * h, (b[0] - a[0]) / l * h];
  return [[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]];
}

/** The face of a flank, flat with its normals slightly domed: outline and round hole in [y, z], x from xOf(y), looking to `side`. */
function flankFace(outline, hole, xOf, side) {
  const shape = new THREE.Shape(outline.map(([y, z]) => new THREE.Vector2(y, z)));
  if (hole) { const p = new THREE.Path(); p.absarc(hole[0], hole[1], hole[2], 0, 2 * Math.PI, true); shape.holes.push(p); }
  const g = new THREE.ShapeGeometry(shape, 10), p = g.attributes.position, n = g.attributes.normal, ix = g.index;
  const m = (xOf(1) - xOf(0)) * side, ys = outline.map(q => q[0]), zs = outline.map(q => q[1]), [ty, tz] = LINK.dome.map(a => Math.tan(a * Math.PI / 180));
  const ym = (Math.max(...ys) + Math.min(...ys)) / 2, zm = (Math.max(...zs) + Math.min(...zs)) / 2, hy = Math.max(...ys) - ym, hz = Math.max(...zs) - zm;
  for (let i = 0; i < p.count; i++) {
    const y = p.getX(i), z = p.getY(i), ny = -m + ty * (y - ym) / hy, nz = tz * (z - zm) / hz, l = Math.hypot(1, ny, nz);
    p.setXYZ(i, xOf(y), y, z); n.setXYZ(i, side / l, ny / l, nz / l);
  }
  // (y, z) seen from +X keeps its sense; from -X it is turned over
  if (side < 0) for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a); }
  return paint(g, 0.96);
}

/** What shows in a flank's hole, looking to +X from x = 0: { steel, dark }. slotted: a screw; otherwise the pin's end. */
function screw(slotted, turn) {
  const { hole: R, head: r, sink, slot } = LINK, steel = [], dark = [];
  steel.push(lathe([[[R - 0.05, -sink - 0.1], [R - 0.05, -0.05], [R, 0]]], { segs: 20, shade: (q, z) => 0.2 + 0.5 * smooth((z + 0.3) / 0.3) }).toNonIndexed());
  dark.push(paint(lathe([[[R, -sink - 0.08], [1e-4, -sink - 0.08]]], { segs: 20 }), 1));
  if (slotted) {
    const a0 = Math.asin(slot / 2 / r);
    for (const k of [0, Math.PI]) {
      const moon = [];
      for (let i = 0; i <= 12; i++) { const a = a0 + (Math.PI - 2 * a0) * i / 12 + k; moon.push(new THREE.Vector2(r * Math.cos(a), r * Math.sin(a))); }
      steel.push(paint(new THREE.ShapeGeometry(new THREE.Shape(moon)).translate(0, 0, -sink), 0.95).toNonIndexed());
    }
  } else steel.push(lathe([[[r - 0.06, -sink - 0.07], [r - 0.1, -sink + 0.03], [r - 0.2, -sink + 0.06], [1e-4, -sink + 0.07]]], { segs: 18, shade: (q) => (q > r - 0.09 ? 0.35 : 0.9) }).toNonIndexed());
  // face +Z to +X
  const lay = (g) => g.rotateZ(turn).rotateY(Math.PI / 2);
  return { steel: steel.map(lay), dark: dark.map(lay) };
}
const indexed = (g) => { if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); return g; };

/** The arrow engraved on a removable link's wrist side: it points across the bracelet, to the side the screw comes out of. */
function arrow(x, y) {
  const w = 0.075, len = 1.7, barb = 0.5, S = (pts) => new THREE.ShapeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))));
  const line = ([ax, ay], [bx, by]) => { const l = Math.hypot(bx - ax, by - ay), n = [-(by - ay) / l * w, (bx - ax) / l * w]; return S([[ax - n[0], ay - n[1]], [bx - n[0], by - n[1]], [bx + n[0], by + n[1]], [ax + n[0], ay + n[1]]]); };
  const g = merge([line([len / 2, 0], [-len / 2, 0]), line([-len / 2 - 0.04, -0.04], [-len / 2 + barb, barb * 0.85]), line([-len / 2 - 0.04, 0.04], [-len / 2 + barb, -barb * 0.85])]);
  return paint(g.rotateX(Math.PI).translate(x, y, -DOWN - 0.02), 1);
}

// --- the pieces, each in its own frame -----------------------------------------------------------------------------

const bright = () => ({ ...sideBright(LINK.bevel, 0, { n: 5, rings: 1 }) }), hair = () => sideHair(LINK.hair);

/**
 * One bar with a flank: prof swept from x0 to x1 (functions of y). open: the side (-1, +1) that is the bracelet's own edge.
 * screws: [{ y, slotted, turn }] holes in that flank on the pin line. Pushes its surfaces onto set.
 */
function flankBar(set, prof, x0, x1, open, uRef, screws = [], deep = 0.5) {
  const g = piece(prof, shades(prof, deep), x0, x1, { a: open < 0 ? bright() : hair(), b: open > 0 ? bright() : hair(), crown: 0.02, nTop: 3, hairGrey: 0.3, uRef });
  set.brushed.push(...g.skin);
  const G = g.G, last = G.m - 1, side = open < 0 ? x0 : x1, k = open < 0 ? 0 : 1;
  set.polished.push(g.polished[1 - k]);
  // the flank again, without its fan of triangles: the round edge, and one flat face with the holes in it
  const j = open < 0 ? 1 : last - 1, grey = () => 0.96, uv = (i, q, x, out) => { out[0] = out[1] = 0; };
  set.polished.push(open < 0 ? strip(G, 1, G.kinds.findIndex(q => q.near === -1) - 2, uv, grey) : strip(G, G.kinds.findIndex(q => q.near === 1) + 2, last - 1, uv, grey));
  const rim = [];
  for (let i = 0; i < G.n; i++) { const o = (i * G.m + j) * 3; rim.push([G.P[o + 1], G.P[o + 2]]); }
  set.polished.push(flankFace(rim, screws.length ? [screws[0].y, 0, LINK.hole] : null, side, open));
  for (const { y, slotted, turn } of screws) {
    const s = screw(slotted, turn);
    for (const [list, from] of [[set.polished, s.steel], [set.dark, s.dark]]) for (const q of from) list.push(indexed(open < 0 ? q.rotateZ(Math.PI) : q).translate(side(y), y, 0));
  }
}

/** The H's crossbar: its section swept between the bars, its top rising into theirs at both ends. */
function crossbar(s0) {
  const half = BX + 0.25, xs = [], n = CROSS.length, len = [0];
  for (const f of [1, 0.75, 0.5, 0.25, 0]) xs.push(-BX + LINK.flare * (1 - f));
  const cols = [-half, ...xs, -2, 2, ...xs.map(x => -x).reverse(), half];
  for (let i = 1; i <= n; i++) len.push(len[i - 1] + Math.hypot(CROSS[i % n][0] - CROSS[i - 1][0], CROSS[i % n][1] - CROSS[i - 1][1]));
  const shade = shades(CROSS, 0.7), pos = (i, j, out) => {
    const [y, z] = CROSS[i], x = cols[j], up = BAR.top(y) - 0.03 - CROSS_TOP;
    out[0] = x; out[1] = y; out[2] = z + (z > 0 ? up * smooth((Math.abs(x) - BX + LINK.flare) / LINK.flare) : 0);
  };
  return gridGeo(n, cols.length, pos, (i, j, out) => { out[0] = (s0 - len[i]) / BRUSH_TILE; out[1] = cols[j] / BRUSH_TILE; }, { closedI: true, color: (i, j, out) => { out[0] = out[1] = out[2] = shade[i]; } });
}

// --- the bracelet ----------------------------------------------------------------------------------------------------------

function buildHalf(L, h, set, gaps, warn) {
  const N = L.heading.length, name = h ? '6' : '12', E = endProfiles(L), local = { brushed: [], polished: [], dark: [] };
  const turn = new THREE.Matrix4(), half = new THREE.Matrix4().makeRotationZ(h ? Math.PI : 0);
  // everything in local, drawn in piece k's frame (or in the half's own when k is null), goes onto set in the watch's
  const bake = (k) => {
    if (k === null) turn.identity(); else { turn.makeRotationX(L.heading[k]); turn.setPosition(0, L.pins[k][0], L.pins[k][1]); }
    turn.premultiply(half);
    for (const kind of Object.keys(local)) { for (const g of local[kind]) set[kind].push(g.applyMatrix4(turn)); local[kind] = []; }
  };
  const at = (k, y, z = 0) => placed([[y, z]], L.pins[k], L.heading[k])[0];

  // --- end link ---
  {
    const xo = BAND.widthLug / 2, mid = 21, uRef = [...underLugTop(mid, BAND.topGap), -2.6];
    for (const s of [-1, 1]) {
      const [a, b] = s < 0 ? [-xo, -BX] : [BX, xo];
      const g = piece(E.arm, shades(E.arm, 0.6).map((v, i) => (E.arm[i][0] < 20 ? 1 : v)), () => a, () => b, { a: hair(), b: hair(), crown: 0.02, nTop: 3, hairGrey: 0.3, uRef });
      local.brushed.push(...g.skin); local.polished.push(...g.polished);
      // shadow in the hairline beside the lug and in the one beside the centre plate
      const web = inset(E.arm, 0.14);
      local.dark.push(filler(web, s * (xo - 0.06), s * (D.lugGap / 2 + 0.06)), filler(web, s * (BX - 0.05), s * (BX + 0.05)));
      // the spring bar's notch in the wrist side, by the lug
      const y = 21.9, z = E.floor(y), slope = Math.atan((E.floor(y + 0.1) - E.floor(y - 0.1)) / 0.2), move = (q) => q.rotateX(slope).translate(s * (xo - 1.15), y, z);
      const box = new THREE.BoxGeometry(1.7, 0.95, 0.05), rod = lathe([[[0.24, -0.62], [0.24, 0.62]]], { segs: 12, shade: () => 0.75 }).rotateY(Math.PI / 2);
      local.dark.push(paint(move(box), 1));
      local.polished.push(move(rod.translate(0, 0.05, 0.12)));
    }
    const g = piece(E.plate, shades(E.plate, 0.6).map((v, i) => (E.plate[i][0] < 21 ? 1 : v)), () => -CX, () => CX, { a: hair(), b: hair(), crown: 0.01, nTop: 2, hairGrey: 0.3, uRef });
    local.brushed.push(...g.skin); local.polished.push(...g.polished);
    // the tube behind the plate, which shuts the way to the case
    local.brushed.push(lathe([[[0.62, -BX - 0.2], [0.62, BX + 0.2]]], { segs: 18, shade: () => 0.55 }).rotateY(Math.PI / 2).translate(0, 20.75, 0.35));
    const pc = underLugTop(E.plateEnd - 0.35, 0.75), pa = underLugTop(E.armEnd - 0.55, 0.95);
    local.dark.push(filler(tongue(pc, at(0, -OVER.centre + 0.45, 0.25), 0.3), -BX - 0.1, BX + 0.1));
    for (const s of [-1, 1]) local.dark.push(filler(tongue(pa, at(1, -OVER.h + 0.5, 0), 0.24), s * (BX - 0.1), s * (xo - 0.75)));
    const first = placed(BAR, L.pins[1], L.heading[1]), c0 = placed(CENTRE, L.pins[0], L.heading[0]);
    gaps.push([polyGap(E.arm, first), `${name} end link's arm and the first H`], [polyGap(E.plate, c0), `${name} end link's centre and the first centre piece`]);
    const high = Math.max(...E.arm.map(([y, z]) => z - lugTop(y))), low = Math.min(...E.arm.map(([y, z]) => z - lugUnder(y)));
    if (high > 1e-3) warn.push(`the ${name} end link stands ${high.toFixed(3)} above the lug tops`);
    if (low < -1e-3) warn.push(`the ${name} end link hangs ${(-low).toFixed(3)} below the lugs`);
    bake(null);
  }

  // --- links ---
  for (let k = 0; k < N; k++) {
    const s0 = L.s[k];
    if (k % 2 === 0) {
      const prof = k === N - 1 ? LAST : CENTRE, mid = BAND.cPins / 2;
      const g = piece(prof, shades(prof), () => -CX, () => CX, { a: hair(), b: hair(), crown: 0.03, nTop: 4, hairGrey: 0.32, uRef: [mid, prof.top(mid), s0 + mid] });
      local.brushed.push(...g.skin); local.polished.push(...g.polished);
      const web = inset(prof, 0.32);
      for (const s of [-1, 1]) local.dark.push(filler(web, s * (CX - 0.05), s * (BX + 0.05)));
      bake(k);
    } else {
      const y0 = -OVER.h, y1 = BAND.hPins + OVER.h, w0 = bandWidth(s0 + y0) / 2, w1 = bandWidth(s0 + y1) / 2, mid = BAND.hPins / 2;
      const edge = (y) => w0 + (w1 - w0) * (y - y0) / (y1 - y0), uRef = [mid, UP, s0 + mid], loose = (N - 1 - k) / 2 < LINK.removable[h];
      const screws = (slotted) => (loose ? [{ y: 0, slotted, turn: 0.5 + 1.7 * k }] : []);
      flankBar(local, BAR, (y) => -edge(y), () => -BX, -1, uRef, screws(true));
      flankBar(local, BAR, () => BX, edge, 1, uRef, screws(false));
      local.brushed.push(crossbar(s0));
      if (loose) local.dark.push(arrow((BX + edge(mid)) / 2, mid));
      bake(k);
      // dark tongues: from the crossbar into the centre pieces either side of it, and across to the next H
      const LOW = -0.3, deep = 0.45, out = edge(y1) - 0.75;
      local.dark.push(filler(tongue(at(k - 1, BAND.cPins + OVER.centre - 0.45, LOW), at(k, CROSS0 + 0.4, LOW), 0.3), -BX - 0.1, BX + 0.1));
      local.dark.push(filler(tongue(at(k, CROSS1 - 0.4, LOW), at(k + 1, -OVER.centre + 0.45, LOW), 0.3), -BX - 0.1, BX + 0.1));
      if (k + 2 < N) for (const s of [-1, 1]) local.dark.push(filler(tongue(at(k, y1 - deep), at(k + 2, y0 + deep), 0.3), s * (BX - 0.1), s * out));
      bake(null);
    }
  }

  // --- clearances at the loop's own angles, and how smooth the band is ---
  const put = (poly, k) => placed(poly, L.pins[k], L.heading[k]), outer = [], centre = [];
  for (let k = 0; k < N; k++) (k % 2 ? outer : centre).push(put(k % 2 ? BAR : k === N - 1 ? LAST : CENTRE, k));
  outer.forEach((p, i) => {
    if (i) gaps.push([polyGap(outer[i - 1], p), `${name} Hs ${i} and ${i + 1}`]);
    const cross = put(CROSS, 2 * i + 1);
    gaps.push([polyGap(centre[i], cross), `${name} centre piece ${i + 1} and the crossbar after it`], [polyGap(centre[i + 1], cross), `${name} centre piece ${i + 2} and the crossbar before it`]);
  });
  // The kit's check walks a smooth line through the pins. Its pitch is the mean distance between two pins, two to a link.
  return checkBand({ ...L, opts: { pitch: L.s[N] / N } }, { outer, centre, thickness: UP + DOWN, limits: LIMITS });
}

export function buildBracelet({ M, F, report } = {}) {
  const { halves, failures, summary } = solveBand(), warn = [...failures], gaps = [], set = { brushed: [], polished: [], dark: [] };
  const band = halves.map((L, h) => buildHalf(L, h, set, gaps, warn));
  band.forEach((b, h) => warn.push(...b.failures.map(f => `${h ? '6' : '12'} o'clock half: ${f}`)));
  for (const [d, name] of gaps) if (!(d >= CLEAR_MIN)) warn.push(`${name} are ${d.toFixed(3)} apart, under ${CLEAR_MIN}`);

  const group = new THREE.Group(), materials = { brushed: M && M.brushedAO, polished: F ? F.flankAO : M && M.polishedAO, dark: M && M.gasket };
  group.name = 'bracelet';
  let triangles = 0;
  for (const kind of Object.keys(set)) {
    const m = new THREE.Mesh(merge(set[kind]), materials[kind] || undefined);
    m.name = `bracelet, ${kind}`;
    m.castShadow = kind === 'brushed';      // the flanks' and fillers' shadows fall inside the bars' own
    m.receiveShadow = true;
    triangles += m.geometry.index.count / 3;
    group.add(m);
  }
  if (report) {
    const [ripple, step, mismatch] = ['worst', 'step', 'mismatch'].map(k => Math.max(...band.map(b => (k === 'worst' ? b.ripple.worst : b[k]))));
    report.bracelet = { ...summary, band: { ripple, step, mismatch, limits: LIMITS, halves: band.map(({ failures: f, ...b }) => b) }, clearanceMin: +Math.min(...gaps.map(g => g[0])).toFixed(3), triangles };
    if (!Array.isArray(report.warnings)) report.warnings = [];
    report.warnings.push(...warn.map(w => `bracelet: ${w}`));
  }
  return { group };
}
