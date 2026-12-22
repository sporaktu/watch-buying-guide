// Seven-row bracelet: fitted end links, long pillow links on shared pins, and a butterfly clasp.
//
// The rows are laid like bricks. A "segment" is the rigid body between two neighbouring pins, 4 mm apart, and every
// link is one segment long plus an overhang at each end: 8 mm from joint to joint, two pins to a link. Even segments
// carry the four brushed rows (1, 3, 5, 7), odd segments the three polished rows (2, 4, 6), so the joints of the one
// sit at the middles of the other. The end link's polished rows reach out as fingers and hold pin 0.
// A link's own frame has +Y along the bracelet and +Z outward, its first pin at the origin.
// Everything is baked in place and merged by material.
//
// Sources: [M] maker's text, [R] read off the maker's pictures, [P] press photograph, [E] estimate.
import * as THREE from '../../vendor/three.module.js';
import { DEG, BRUSH_TILE, bevelPlate, extrude, gridGeo, roundPoly, merge, xform } from '../../kit/geo.js';
import { solveLoop, widthAt, checkLoop, reportLoop } from '../../kit/loop.js';
import { densify, normals2, piece, placed, polyGap, roundCorners, sideBright, sideHair, smooth } from '../../kit/link.js';
import { lugTop } from './dims.js';
import { SCRIPT_B, penStroke } from './emblem.js';

/** Fixed bracelet dimensions, mm. */
export const BRACELET = {
  pitch: 4.0,          // pin to pin: half of a link's 8 mm [R]
  segments: 14,        // per half, pin 0 to pin 14: seven brushed links [R: counted on the rolled-up picture] and seven polished
  head: 8.75,          // [R] rigid half of the clasp, from pin 14 to the seam: its outer bars are 10.4 to 10.7 long
  pin0: [22.9, -0.95], // [R] (y, z) of the end link's pin
  heading0: -28 * DEG, // [R] the first link shows 7.2 of its 8 mm square on
  widthLug: 21.7,      // [R] 22 between the lugs, less a hairline each side
  widthClasp: 18,
  taperLength: 34,     // [R] with taperLinear: the width at the first two joints in the front picture
  taperLinear: 0.4,
  base: 1.2,           // the wrist's curve is shared out evenly enough that no pin turns more than 17 degrees
  thicknessUp: 1.45,   // top surface above the pin line; 2.9 thick in all [E]
  thicknessDown: 1.45,
  rowInner: [2.53, 2.42],   // [R] rows 2 to 6, at the lugs and at the clasp; the outer rows take the rest (4.5 at the lugs)
  rowGap: 0.09,        // [R] clearance between neighbouring rows
  endGap: 0.3,         // [E] clearance between consecutive links in a row
};

const B = BRACELET;
const UP = B.thicknessUp, DOWN = B.thicknessDown;
/** From a pin to the end of the link it holds. */
export const RHO = B.pitch / 2 - B.endGap / 2;

const SLANT = 0.19;        // [R] a link's ends lean this much along the bracelet per mm across it (0.5 on an inner row)
const CROWN = 0.38;        // [E] by eye from the press photograph of the rows: fall of a link's top from its middle to its ends
const ROLL_NEAR = [1.0, 1.05];    // [R] length and depth of the roll at the end nearer the head
const ROLL_FAR = [0.72, 0.85];    // [R] and at the other end
const UNDER_R = 0.95;      // [E] wrist-side corners: round enough that the links clear at the tightest joint
const HAIR = 0.12;         // [E] eased edge beside the hairline between two rows
const EDGE = 0.16;         // [P] edge between an outer row's top and the flank
const SCREW_R = 0.8;       // [R] slotted screw heads, 1.6 across on a 7.7 mm link
const SCREW_FROM = 6;      // [R] the first three brushed links show no screws
// end link
const END_HEADING = -24 * DEG;    // [E] direction of the fingers at pin 0
const CASE_CLEAR_R = 19.85;       // the case band is 19.75
const BEZEL_Z = 5.05;             // the bezel's underside, which reaches out to 20.5
const LUG_IN = 11;                // the lugs' inner faces
const TOP_GAP = 0.12;             // [P] the end link sits this far below the lug tops
// clasp, off its plate as laid straight in Fratello's picture; the scale is the plate's width, five rows [R]
const PLATE = { half: 4.45, up: 0.3, edge: 0.22, corner: 0.5 };   // half its length along the bracelet; how far it stands over the rows [E]
const PLATE_GAP = [0.45, 0.1];    // from the plate to the rows on the 12 o'clock half, which it only laps, and on the half it belongs to
const SEAM = 0.12;                // half the gap where the two outer bars meet
const SPLIT = 0.02;               // the fillers along the rows lap each other by this much: see fillers()

/** Finish of the rows, outside to centre to outside [R]. */
export const ROW_FINISH = ['brushed', 'polished', 'brushed', 'polished', 'brushed', 'polished', 'brushed'];

/** The seven rows across the bracelet at width w: [{ index, wide, x0, x1 }] left to right. `wide` marks the brushed ones. */
export function rowsAt(w, o = BRACELET) {
  const f = (o.widthLug - w) / (o.widthLug - o.widthClasp);
  const inner = o.rowInner[0] + (o.rowInner[1] - o.rowInner[0]) * f, outer = (w - 5 * inner) / 2;
  const rows = [];
  let x = -w / 2;
  for (let i = 0; i < 7; i++) {
    const rw = i === 0 || i === 6 ? outer : inner;
    rows.push({ index: i, wide: i % 2 === 0, x0: x + (i ? o.rowGap / 2 : 0), x1: x + rw - (i < 6 ? o.rowGap / 2 : 0) });
    x += rw;
  }
  return rows;
}

const rowsOn = (s) => rowsAt(widthAt(s, B));
/** Lean of the joint `j` pitches from pin 0: the first joint and the last, at the clasp's polished stubs, run straight across. */
const slantAt = (j) => (j < 0 || j > B.segments ? 0 : SLANT);

function mesh(geo, mat, name, receive = true) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = true; m.receiveShadow = receive;
  return m;
}

/** Give a geometry one grey in its vertex colours. */
function tint(g, grey = 1) {
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(grey), 3));
  return g;
}

/** Move every point by f(x, y, z) -> [y, z], and turn the normals to suit. */
function warp(g, f) {
  const P = g.attributes.position, N = g.attributes.normal, h = 1e-3;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    const q = f(x, y, z), qx = f(x + h, y, z), qy = f(x, y + h, z), qz = f(x, y, z + h);
    const yx = (qx[0] - q[0]) / h, zx = (qx[1] - q[1]) / h, yy = (qy[0] - q[0]) / h, zy = (qy[1] - q[1]) / h;
    const yz = (qz[0] - q[0]) / h, zz = (qz[1] - q[1]) / h, det = yy * zz - yz * zy;
    const nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i);
    const my = (ny * zz - nz * zy) / det, mz = (nz * yy - ny * yz) / det, mx = nx - yx * my - zx * mz;
    const l = Math.hypot(mx, my, mz) || 1;
    P.setXYZ(i, x, q[0], q[1]); N.setXYZ(i, mx / l, my / l, mz / l);
  }
  return g;
}

// Side profiles: closed polygons of [y, z], anticlockwise seen from +X.

/** A roll from the top surface down into an end: n + 1 points from the top to the end face at y = end. */
function roll(end, dir, [along, down], top, n = 9) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = (Math.PI / 2) * (i / n), y = end - dir * along * (1 - Math.sin(t));
    out.push([y, top(y) - down * (1 - Math.cos(t))]);
  }
  return out;
}

/** One link: pins at (0, 0) and (len, 0), a pillow along its length, rolled down at both ends. */
function linkProfile(len = B.pitch) {
  const y0 = -RHO, y1 = len + RHO, mid = len / 2, half = mid + RHO;
  const top = (y) => UP - CROWN * ((y - mid) / half) ** 2;
  const under = roundCorners([[y0, 0], [y0, -DOWN, UNDER_R, 6], [y1, -DOWN, UNDER_R, 6], [y1, 0]]).slice(1, -1);
  const far = roll(y1, 1, ROLL_FAR, top), near = roll(y0, -1, ROLL_NEAR, top);
  const a = y1 - ROLL_FAR[0], b = y0 + ROLL_NEAR[0], pts = [...under, ...far.reverse()];
  for (let k = 1; k < 12; k++) { const y = a + (b - a) * (k / 12); pts.push([y, top(y)]); }
  return densify([...pts, ...near], 0.9, 0.06, 0.6);
}

/** Grey of a link's profile points: dark down in the joint, a little shaded on the wrist side. */
function linkShade(prof, len = B.pitch) {
  return prof.map(([y, z]) => {
    if (z < -DOWN + 0.02) return 0.7;
    const into = Math.max(-RHO + ROLL_NEAR[0] - y, y - (len + RHO - ROLL_FAR[0])), depth = UP - CROWN - z;
    return into <= 0 ? 1 : 1 - 0.92 * smooth((depth - 0.03) / 0.7) * smooth(into / 0.3);
  });
}

/**
 * The end link's two side profiles in the watch's own (y, z), for an inner end at y = inner:
 * `stub` for a brushed row, which stops a gap short of link 1, and `finger` for a polished row, which holds pin 0.
 */
function endProfiles(inner) {
  const [py, pz] = B.pin0;
  const at = (h, u, v) => [py + u * Math.cos(h) - v * Math.sin(h), pz + u * Math.sin(h) + v * Math.cos(h)];
  const lug = (y) => lugTop(y) - TOP_GAP;
  // brushed stub: its end face stands square to link 1
  const h0 = B.heading0, e = -RHO - B.endGap;
  let v = 0;
  while (v < 3 && at(h0, e, v)[1] < lug(at(h0, e, v)[0])) v += 0.005;
  const tip = at(h0, e, v), heel = at(h0, e, -DOWN + 0.1);
  const slope = Math.tan(END_HEADING);
  const lineUnder = (y) => at(END_HEADING, 0, -DOWN)[1] + (y - at(END_HEADING, 0, -DOWN)[0]) * slope;
  const stub = [[inner, lineUnder(inner), 0.15, 3], [heel[0], heel[1], 0.35, 5], [tip[0], tip[1], 0.8, 9]];
  const run = tip[0] - 0.95;
  for (let k = 0; k < 6; k++) { const y = run + (inner + 0.2 - run) * (k / 5); stub.push([y, lug(y)]); }
  stub.push([inner, lug(inner) - 0.2]);
  // polished finger: along the lug's top line, then into the link line at pin 0
  const link = (y) => { const q = at(END_HEADING, 0, UP); return q[1] + (y - q[0]) * slope; };
  const top = (y) => { const w = smooth((y - 19.4) / 2.6); return lug(y) * (1 - w) + (link(y) - 0.02) * w; };
  const end = [[RHO, -DOWN, UNDER_R, 6], [RHO, UP - 0.13, 0.65, 9]].map(q => [...at(END_HEADING, q[0], q[1]), q[2], q[3]]);
  const finger = [[inner, lineUnder(inner), 0.15, 3], ...end];
  const from = end[1][0] - 1.15;
  for (let k = 0; k < 11; k++) { const y = from + (inner + 0.2 - from) * (k / 10); finger.push([y, top(y)]); }
  finger.push([inner, top(inner) - 0.2]);
  return { stub: densify(roundCorners(stub), 0.7, 0.06, 0.6), finger: densify(roundCorners(finger), 0.9, 0.06, 0.6) };
}

/**
 * One bar: a profile swept across x0(y)..x1(y). `open` names the side (-1 or +1) that is the bracelet's own flank: flat,
 * with a fine edge, its grain along the bracelet. The other sides face a hairline and are in shade. u0: where along
 * the bracelet the grain starts.
 */
function bar(prof, shade, x0, x1, { open = 0, u0 = 0, polished = false } = {}) {
  const flank = sideBright(EDGE, 0, { n: 3, rings: 1 }), hair = sideHair(HAIR);
  const g = piece(prof, shade, x0, x1, {
    a: open < 0 ? flank : hair, b: open > 0 ? flank : hair, crown: polished ? 0.02 : 0.025, nTop: 3, hairGrey: 0.3, uOff: u0,
  });
  for (const s of g.polished) {
    const p = s.attributes.position, uv = s.attributes.uv, n = s.attributes.normal, c = s.attributes.color;
    const right = s === g.polished[1], k = right ? 1 : -1, side = right ? x1 : x0;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), slope = (side(y + 0.05) - side(y - 0.05)) / 0.1, l = Math.hypot(1, slope);
      uv.setXY(i, (y + u0) / BRUSH_TILE, p.getZ(i) / BRUSH_TILE);
      if ((n.getX(i) * k - n.getY(i) * k * slope) / l < 0.97) continue;
      n.setXYZ(i, k / l, -k * slope / l, 0);
      if (open === k) c.setXYZ(i, 0.92, 0.92, 0.92);
    }
  }
  return merge([...g.skin, ...g.polished]);
}

/** Set a geometry made in a link's frame at its pin. */
const seat = (g, pin, heading) => xform(g, { rx: heading, t: [0, pin[0], pin[1]] });

/** A closed prism between two four-sided ends: a and b are lists of four [x, y, z], both anticlockwise seen from +X. */
function box(a, b) {
  const t = [], quad = (p, q, r, s) => t.push(...p, ...q, ...r, ...p, ...r, ...s);
  quad(b[0], b[1], b[2], b[3]); quad(a[3], a[2], a[1], a[0]);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(a[i], b[i], b[j], a[j]); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(t, 3));
  g.computeVertexNormals();
  return g;
}

/**
 * The slotted head of a screw on the plane x = 0, facing +X: two half-moons with an eased rim, and the dark slot and
 * the ring of shadow it sits in.
 */
function screwHead(turn, segs = 24) {
  const metal = [], dark = [], w = 0.13, rim = SCREW_R, r1 = rim - 0.1, proud = 0.045, c = Math.cos(turn), s = Math.sin(turn);
  const at = (u, v, x) => [x, u * c - v * s, u * s + v * c];
  const pol = (r, a, x) => at(r * Math.cos(a), r * Math.sin(a), x);
  const a0 = Math.asin(w / r1);
  for (const sg of [0, Math.PI]) {
    const m = at(0, sg ? -w : w, proud), n = segs / 2;
    for (let i = 0; i < n; i++) {
      const [p, q] = [i, i + 1].map(j => pol(r1, sg + a0 + (Math.PI - 2 * a0) * j / n, proud));
      metal.push(m, p, q);
    }
  }
  for (let i = 0; i < segs; i++) {
    const a = 2 * Math.PI * i / segs, b = 2 * Math.PI * (i + 1) / segs;
    metal.push(pol(rim, a, 0.004), pol(rim, b, 0.004), pol(r1, b, proud), pol(rim, a, 0.004), pol(r1, b, proud), pol(r1, a, proud));
    dark.push(pol(rim + 0.045, a, 0.02), pol(rim + 0.045, b, 0.02), pol(rim - 0.02, b, 0.02), pol(rim + 0.045, a, 0.02), pol(rim - 0.02, b, 0.02), pol(rim - 0.02, a, 0.02));
  }
  const l = r1 * Math.cos(a0), f = 0.022;
  dark.push(at(-l, -w, f), at(l, -w, f), at(l, w, f), at(-l, -w, f), at(l, w, f), at(-l, w, f));
  const geo = (t) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(t.flat(), 3));
    g.computeVertexNormals();
    return g;
  };
  const m = geo(metal), uv = new Float32Array(metal.length * 2);
  metal.forEach((p, i) => { uv[2 * i] = p[1] / BRUSH_TILE; uv[2 * i + 1] = p[2] / BRUSH_TILE; });
  m.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  m.setIndex(metal.map((_, i) => i));
  return { metal: tint(m, 0.95), dark: geo(dark) };
}

/** The end link: brushed stubs and polished fingers from the case wall out, continuing the seven rows. */
function endLink(out) {
  const wall = (x) => Math.sqrt(CASE_CLEAR_R ** 2 - x * x);
  rowsOn(0).forEach((r) => {
    const mid = (r.x0 + r.x1) / 2, inner = wall(mid), open = r.index === 0 ? -1 : r.index === 6 ? 1 : 0;
    const prof = endProfiles(inner)[r.wide ? 'stub' : 'finger'], last = Math.max(...prof.map(p => p[0]));
    const nor = normals2(prof);
    const shade = prof.map(([y, z], i) => {
      const under = 0.25 + 0.75 * smooth((y - inner - 0.05) / 1.1);             // under the bezel
      const joint = nor[i][0] > 0.5 ? 1 - 0.92 * smooth((nor[i][0] - 0.5) / 0.4) : 1;
      return nor[i][1] < -0.5 ? 0.6 : Math.min(under, joint);
    });
    const g = bar(prof, shade, () => r.x0, () => r.x1, { open, polished: !r.wide });
    // The inner end follows the round of the case, and the top stays on its line as the points move.
    warp(g, (x, y, z) => {
      const w = Math.min(1, Math.max(0, (last - y) / (last - inner)));
      const y1 = y + (wall(x) - inner) * w + (r.wide ? 0 : SLANT * (x - mid) * (1 - w));
      const h = smooth((z + 0.6) / 1.4) * smooth((21.6 - y) / 1.5);
      return [y1, z + (lugTop(y1) - lugTop(y)) * h];
    });
    out[ROW_FINISH[r.index]].push(g);
  });
}

/** Every link of one half, in the half's own frame, and the dark fillers that close the slits. */
function links(L, out, crownSide) {
  const prof = linkProfile(), shade = linkShade(prof), P = B.pitch;
  for (let k = 0; k < B.segments; k++) {
    // A link's sides are flat: they run straight between their places at its two joints.
    const ra = rowsOn((k - 0.5) * P), rb = rowsOn((k + 1.5) * P);
    const side = (i, key) => (y) => ra[i][key] + (rb[i][key] - ra[i][key]) * (y / P + 0.5) / 2;
    const sa = slantAt(k - 0.5), sb = slantAt(k + 1.5);
    for (let i = k % 2; i < 7; i += 2) {
      const open = i === 0 ? -1 : i === 6 ? 1 : 0, xa = side(i, 'x0'), xb = side(i, 'x1'), mid = (xa(P / 2) + xb(P / 2)) / 2;
      const g = bar(prof, shade, xa, xb, { open, u0: k * P + 1.7 * i, polished: k % 2 === 1 });
      warp(g, (x, y, z) => [y + (sa + (sb - sa) * smooth((y + 1) / (P + 2))) * (x - mid), z]);
      out[ROW_FINISH[i]].push(seat(g, L.pins[k], L.heading[k]));
      if (open === crownSide && k >= SCREW_FROM) {
        for (const y of [0, P]) {
          const x = open < 0 ? xa : xb, lean = Math.atan((x(y + 0.3) - x(y - 0.3)) / 0.6);
          const s = screwHead(0.5 + 1.9 * k + y);
          for (const [part, to] of [[s.metal, out.brushed], [s.dark, out.dark]]) {
            xform(part, { rz: (open < 0 ? Math.PI : 0) - lean, t: [x(y), y, 0] });
            to.push(seat(part, L.pins[k], L.heading[k]));
          }
        }
      }
    }
  }
  fillers(L, out);
}

/**
 * Dark fillers, sunk to the pin line: a tongue across each slit between two links of a row, and a ribbon along each
 * hairline between two rows. Without them the page shows through.
 */
function fillers(L, out) {
  const N = B.segments, P = B.pitch, z0 = -0.75, z1 = -0.35, into = 0.4;
  const quad = (x, a, ha, ya, b, hb, yb) => {
    const [p0, p3] = placed([[ya, z0], [ya, z1]], a, ha), [p1, p2] = placed([[yb, z0], [yb, z1]], b, hb);
    return [p0, p1, p2, p3].map(p => [x, p[0], p[1]]);
  };
  for (let j = 0; j <= N + 1; j++) {
    // joint j lies half a pitch before pin j: between segments j - 2 and j. The last two are the clasp's.
    const last = j >= N, a = L.pins[Math.max(0, j - 2)], ha = j < 2 ? (j ? END_HEADING : B.heading0) : L.heading[j - 2];
    const ya = j === 0 ? -RHO - B.endGap - into : j === 1 ? RHO - into : P + RHO - into;
    const b = L.pins[Math.min(j, N)], hb = last ? L.headHeading : L.heading[j], sl = slantAt(j - 0.5), yb = (j > N ? RHO + B.endGap : -RHO) + into;
    const rows = rowsOn((j - 0.5) * P);
    for (let i = j % 2; i < 7; i += 2) {
      const r = rows[i], mid = (r.x0 + r.x1) / 2, x0 = r.x0 + (i === 0 ? 0.35 : -0.02), x1 = r.x1 - (i === 6 ? 0.35 : -0.02);
      const end = (x) => quad(x, a, ha, ya + sl * (x - mid), b, hb, yb + sl * (x - mid));
      out.dark.push(box(end(x0), end(x1)));
    }
  }
  // Each stretch laps the next and shares no corner with it, so that the wrist view can tell link from link (kit/wrist.js).
  const spots = [[-1.9, END_HEADING, 0], ...L.pins.map((_, k) => [0, k < N ? L.heading[k] : L.headHeading, k]), [B.head / 2, L.headHeading, N], [B.head, L.headHeading, N]];
  for (let i = 0; i < 6; i++) {
    let prev = null;
    for (const [y, h, k] of spots) {
      const x = rowsOn(k * P + y)[i].x1 + B.rowGap / 2;
      const [lo, hi] = placed([[y, -0.8], [y, 0.1]], L.pins[k], h);
      const cut = [lo, hi];
      if (prev) {
        const lap = (p, q) => p.map((v, n) => v + (v - q[n]) * SPLIT);
        const ends = [lap(prev.cut[0], lo), lap(lo, prev.cut[0]), lap(hi, prev.cut[1]), lap(prev.cut[1], hi)];
        const end = (q, dx) => ends.map((p, n) => [(n === 0 || n === 3 ? q.x : x) + dx, p[0], p[1]]);
        out.dark.push(box(end(prev, -0.1), end(prev, 0.1)));
      }
      prev = { x, cut };
    }
  }
}

/** Evenly spaced points along seam -> pin N -> pin N-1 ..., smoothed, with the normal that points at the wrist. */
function claspPath(L, length, step = 0.35) {
  const raw = [L.seam, ...L.pins.slice().reverse()];
  const pts = [];
  let i = 0, carry = 0, done = 0;
  while (done <= length + 1e-6 && i < raw.length - 1) {
    const a = raw[i], b = raw[i + 1];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (carry > d) { carry -= d; i++; continue; }
    pts.push([a[0] + (b[0] - a[0]) * carry / d, a[1] + (b[1] - a[1]) * carry / d]);
    carry += step; done += step;
  }
  for (let pass = 0; pass < 6; pass++) {
    for (let k = 1; k < pts.length - 1; k++) {
      // the first few points stay on the flat run under the clasp so the two halves meet in a line
      if (k * step < 2) continue;
      pts[k] = [(pts[k - 1][0] + 2 * pts[k][0] + pts[k + 1][0]) / 4, (pts[k - 1][1] + 2 * pts[k][1] + pts[k + 1][1]) / 4];
    }
  }
  return pts.map((p, k) => {
    const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)];
    const tl = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ty = (b[0] - a[0]) / tl, tz = (b[1] - a[1]) / tl;
    return { p, n: [-tz, ty], u: k * step };
  });
}

function strip(path, u0, u1, d0, d1) {
  const use = path.filter(q => q.u >= u0 - 1e-6 && q.u <= u1 + 1e-6);
  const a = use.map(q => [q.p[0] + q.n[0] * d0, q.p[1] + q.n[1] * d0]);
  const b = use.map(q => [q.p[0] + q.n[0] * d1, q.p[1] + q.n[1] * d1]).reverse();
  return [...a, ...b];
}

/** One bar of the clasp from y0 to y1 in the frame of the last pin: it rises from a link's rounded end to a flat top. */
function claspBar(y0, y1) {
  const top = (y) => UP - CROWN * Math.max(0, 1 - (y - y0) / 4) ** 2, r = 0.14, run = y0 + ROLL_NEAR[0];
  const under = roundCorners([[y0, 0], [y0, -DOWN, UNDER_R, 6], [y1, -DOWN, 0.12, 3], [y1, 0]]).slice(1, -1);
  const pts = [...under, ...roll(y1, 1, [r, r], top, 4).reverse()], n = Math.ceil((y1 - r - run) / 0.8);
  for (let k = 1; k < n; k++) { const y = y1 - r + (run - y1 + r) * (k / n); pts.push([y, top(y)]); }
  return densify([...pts, ...roll(y0, -1, ROLL_NEAR, top)], 0.9, 0.06, 0.6);
}

/** Grey of a clasp bar's profile points: dark in the joint it starts from, a little shaded on the wrist side. */
const claspShade = (prof, y0) => prof.map(([y, z]) => (z < -DOWN + 0.02 ? 0.7 : 1 - 0.92 * smooth((UP - CROWN - z - 0.03) / 0.7) * smooth((y0 + ROLL_NEAR[0] - y) / 0.3)));

/** The clasp's side profiles in the half's (y, z): its bars and the blades on the wrist side. */
function claspProfiles(L) {
  const reach = 19.2, path = claspPath(L, 22), stub = RHO + B.endGap;
  const hinge = path.reduce((best, q) => (Math.abs(q.u - reach) < Math.abs(best.u - reach) ? q : best), path[0]);
  return {
    stub, hinge, outer: claspBar(-RHO, B.head - SEAM),
    inner: PLATE_GAP.map(gap => ({ brushed: claspBar(-RHO, B.head - PLATE.half - gap), polished: claspBar(stub, B.head - PLATE.half - gap) })),
    bridge: strip(path, 0, reach, DOWN + 0.98, DOWN + 1.62),
    arm: strip(path, 0.7, reach - 0.4, DOWN + 0.16, DOWN + 0.8),
  };
}

const tinted = (to, list, place = null, grey = 0.95) => list.forEach((g) => { if (place) place(g); if (!g.attributes.color) tint(g, grey); to.push(g); });

/**
 * One half of the butterfly clasp, in the frame of the first half of the bracelet (half 0 is the 12 o'clock side): the seven
 * rows run on into it as bars, the outer two to the seam and the inner five to the plate, over a base; blades underneath.
 */
function claspHalf(L, C, out, half, crownSide) {
  const N = B.segments, pin = L.pins[N], s = N * B.pitch, rows = rowsOn(s);
  const onHead = (g) => seat(g, pin, L.headHeading);
  for (const r of rows) {
    const open = r.index === 0 ? -1 : r.index === 6 ? 1 : 0, mid = (r.x0 + r.x1) / 2;
    const prof = open ? C.outer : C.inner[half][r.wide ? 'brushed' : 'polished'];
    const g = bar(prof, claspShade(prof, r.wide ? -RHO : C.stub), () => r.x0, () => r.x1, { open, u0: s + 1.7 * r.index, polished: !r.wide });
    if (r.wide) warp(g, (x, y, z) => [y + SLANT * (x - mid) * (1 - smooth((y + 1) / 2.5)), z]);   // the first joint leans like the others
    tinted(out[ROW_FINISH[r.index]], [g], onHead);
  }
  // The base that carries the inner rows and shows, in shade, between them and the plate.
  const x0 = rows[1].x0, x1 = rows[5].x1, base = extrude(roundPoly([[C.stub + 0.3, -DOWN + 0.06, 0.2], [B.head, -DOWN + 0.06, 0], [B.head, 0.75, 0], [C.stub + 0.3, 0.75, 0.2]], 0.2, 3), x1 - x0, { edge: 0.05, center: (x0 + x1) / 2 });
  tinted(out.brushed, [base.skin, base.capA, base.capB], onHead, 0.45);
  // Dark behind the seam of the two outer bars.
  for (const r of [rows[0], rows[6]]) {
    const end = (x) => [[B.head - 0.6, -0.9], [B.head + 0.05, -0.9], [B.head + 0.05, 0.2], [B.head - 0.6, 0.2]].map(([y, z]) => [x, y, z]);
    out.dark.push(onHead(box(end(r.x0 + (r.index ? 0 : 0.12)), end(r.x1 - (r.index ? 0.12 : 0)))));
  }
  // The screw of the last link's pin, on the crown's side as on the links [R].
  const x = crownSide < 0 ? rows[0].x0 : rows[6].x1, head = screwHead(1.1);
  for (const [part, to] of [[head.metal, out.brushed], [head.dark, out.dark]]) to.push(onHead(xform(part, { rz: crownSide < 0 ? Math.PI : 0, t: [x, 0, 0] })));

  // Folding parts on the wrist side, polished: the bridge against the wrist, and the arm that folds onto it.
  const bridge = extrude(C.bridge, 10.6, { edge: 0.12, crown: 0.05, nx: 6 }), arm = extrude(C.arm, 6.4, { edge: 0.1, nx: 2 });
  tinted(out.polished, [bridge.skin, bridge.capA, bridge.capB, arm.skin, arm.capA, arm.capB]);
  const h = C.hinge, d = DOWN + 0.9;
  tinted(out.polished, [new THREE.CylinderGeometry(0.78, 0.78, 11, 20).rotateZ(Math.PI / 2).translate(0, h.p[0] + h.n[0] * d, h.p[1] + h.n[1] * d)]);
}

/**
 * What the clasp has once, across the seam: the polished plate over the five inner rows with the script B engraved in it,
 * the letter's top toward the crown [R], and the two release buttons. Built with +Z outward and +Y along the bracelet.
 */
function claspMiddle(L, out) {
  const rows = rowsOn(B.segments * B.pitch), X = rows[5].x1 - 0.03, Y = PLATE.half, z = UP + PLATE.up, e = PLATE.edge, r = PLATE.corner;
  const onSeam = (g) => seat(g, L.seam, L.headHeading);
  // Flat in outline; its normals fan out by 4 degrees at the edges, so that light runs over it and does not fill it at once.
  const swell = (x, y) => { const n = [0.0117 * x, 0.012 * y, 1], l = Math.hypot(...n); return n.map(v => v / l); };
  const across = (y) => { const q = Math.max(0, Math.abs(y) - (Y - r)); return X - r + Math.sqrt(Math.max(0, (r - e) ** 2 - q * q)); };
  const ny = 25, nx = 9, at = (i) => (Y - e) * -Math.cos(Math.PI * i / (ny - 1));
  const top = gridGeo(ny, nx, (i, j, v) => { v[0] = across(at(i)) * (1 - 2 * j / (nx - 1)); v[1] = at(i); v[2] = z; }, (i, j, v) => { v[0] = v[1] = 0; });
  for (let k = 0, p = top.attributes.position, m = top.attributes.normal; k < p.count; k++) m.setXYZ(k, ...swell(p.getX(k), p.getY(k)));
  // The rim: once round the plate, from the top's edge over a quarter round and down the wall.
  const ring = [], turn = 6;
  for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) {
    for (let k = 0; k <= turn; k++) { const a = (a0 + k / turn) * Math.PI / 2; ring.push([sx * (X - r), sy * (Y - r), Math.cos(a), Math.sin(a)]); }
  }
  const long = [];   // points along the straight sides too, so that the plate bends with the rest on a wrist
  ring.forEach((p, k) => {
    const q = ring[(k + 1) % ring.length], n = p[0] === q[0] && p[1] === q[1] ? 1 : 10;
    for (let i = 0; i < n; i++) long.push([p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n, p[2], p[3]]);
  });
  const over = [0, 22.5, 45, 67.5, 90, 90].map(a => a * DEG);
  const rim = gridGeo(over.length, long.length, (i, j, v) => {
    const [cx, cy, c, s] = long[j], o = r - e + e * Math.sin(over[i]);
    v[0] = cx + o * c; v[1] = cy + o * s; v[2] = i === over.length - 1 ? 0.5 : z - e * (1 - Math.cos(over[i]));
  }, (i, j, v) => { v[0] = v[1] = 0; }, { closedJ: true });
  for (let k = 0, m = rim.attributes.normal, w = long.length + 1; k < m.count; k++) {
    const [, , c, s] = long[k % w % long.length], a = over[Math.floor(k / w)]; m.setXYZ(k, c * Math.sin(a), s * Math.sin(a), Math.cos(a));
  }
  tinted(out.polished, [top, rim], onSeam, 1);
  // The letter is laid on, not cut in: a frosted floor between two dark walls whose normals lean in, as a groove's do.
  const groove = (h) => { const w = Math.min(0.07, h * 0.4); return [[-h, 0.012, 1, 0.5, 0.22], [-h + w, 0.014, 1, 0.8, 0.5], [-h + w, 0.02, 0, 1, 1], [h - w, 0.02, 0, 1, 1], [h - w, 0.014, -1, 0.8, 0.5], [h, 0.012, -1, 0.5, 0.22]]; };
  for (const pen of SCRIPT_B) out.frosted.push(onSeam(penStroke(pen, groove).rotateZ(-Math.PI / 2).translate(0, 0, z)));

  // Release buttons: a low arc on each flank, below the links' middle and reaching past the blades [R: length and height].
  for (const side of [-1, 1]) {
    const w = B.widthClasp / 2, line = [[side * (w - 0.6), -4.2], [side * (w - 0.6), 4.2]], n = 14;
    for (let k = 0; k <= n; k++) { const t = 1 - 2 * k / n; line.push([side * (w + 0.9 * (1 - t ** 4)), 4.2 * t]); }
    const g = bevelPlate(line, -DOWN - 1.1, 0.05, 0.14, { under: true }), p = g.attributes.position, uv = g.attributes.uv;
    for (let k = 0; k < p.count; k++) uv.setXY(k, p.getY(k) / BRUSH_TILE, (p.getZ(k) + p.getX(k)) / BRUSH_TILE);
    g.setIndex([...Array(p.count).keys()]);
    tinted(out.brushed, [g], onSeam);
  }
}

/** Room between the parts that face each other, in the side plane. Returns the tightest joint, and adds failures to bad. */
function checkClearance(L, C, bad) {
  const N = B.segments, prof = linkProfile(), least = 0.05;
  const seg = (k) => placed(prof, L.pins[k], L.heading[k]);
  const head = (p) => placed(p, L.pins[N], L.headHeading);
  const inner = Math.sqrt(CASE_CLEAR_R ** 2 - 1), end = endProfiles(inner);
  const pairs = [['the end link\'s brushed rows and link 1', end.stub, seg(0)], ['the end link\'s fingers and the first polished link', end.finger, seg(1)]];
  for (let k = 2; k < N; k++) pairs.push([`segments ${k - 2} and ${k}`, seg(k - 2), seg(k)]);
  for (const c of C.inner) pairs.push(['the last brushed link and the clasp', seg(N - 2), head(c.brushed)], ['the last polished link and the clasp\'s stubs', seg(N - 1), head(c.polished)]);
  pairs.push(['the last brushed link and the clasp\'s outer bars', seg(N - 2), head(C.outer)]);
  for (let k = N - 4; k < N; k++) pairs.push([`segment ${k} and the clasp's arm`, seg(k), C.arm]);
  let tight = Infinity;
  for (const [name, a, b] of pairs) {
    const d = polyGap(a, b);
    tight = Math.min(tight, d);
    if (d < least) bad.push(`${name} are ${d.toFixed(3)} apart, under ${least}`);
  }
  if (Math.max(...end.stub.map(p => p[1]), ...end.finger.map(p => p[1])) > BEZEL_Z - 0.1) bad.push('the end link reaches the bezel');
  return tight;
}

export function buildBracelet({ M, report }) {
  const L = solveLoop(B), C = claspProfiles(L);
  const bad = checkLoop(L);
  const tight = checkClearance(L, C, bad);
  if (B.widthLug / 2 > LUG_IN - 0.05) bad.push('end link is wider than the gap between the lugs');
  L.pins.forEach((p, k) => {
    if (p[1] > -2.2 && p[1] < 12 && Math.abs(p[0]) < 20.5 + UP) bad.push(`pin ${k} sits inside the case`);
  });
  if (report) {
    report.bracelet = {
      failures: bad,
      pin0: B.pin0,
      seam: L.seam.map(v => +v.toFixed(4)),
      pins: L.pins.length * 2,
      links: B.segments * 2,
      length: +(2 * L.length).toFixed(1),
      maxTurnDeg: +(Math.max(...L.turns.map(Math.abs)) / DEG).toFixed(1),
      tightest: +tight.toFixed(3),
      widthAtLug: B.widthLug, widthAtClasp: +widthAt(L.s[B.segments], B).toFixed(2),
    };
  }
  reportLoop(report, 'bracelet', bad);   // into report.warnings, where the tools look, and the console

  const group = new THREE.Group(), clasp = new THREE.Group();
  group.name = 'bracelet'; clasp.name = 'clasp';
  const lists = () => ({ brushed: [], polished: [], dark: [], frosted: [] });
  const band = lists(), hook = lists();
  for (let h = 0; h < 2; h++) {
    const a = lists(), c = lists();
    endLink(a);
    links(L, a, h === 0 ? 1 : -1);   // the screw heads are on the crown's side of both halves [R]
    claspHalf(L, C, c, h, h === 0 ? 1 : -1);
    for (const [from, to] of [[a, band], [c, hook]]) {
      for (const key of Object.keys(from)) for (const g of from[key]) to[key].push(h ? g.rotateZ(Math.PI) : g);
    }
  }
  group.add(
    mesh(merge(band.brushed), M.brushedAO, 'brushed rows'),
    mesh(merge(band.polished), M.polishedAO, 'polished rows', false),   // a mirror shows no cast shadow
    mesh(merge(band.dark), M.dark, 'joint fillers'),
    clasp,
  );
  claspMiddle(L, hook);
  clasp.add(
    mesh(merge(hook.brushed), M.brushedAO, 'clasp bars and buttons'),
    mesh(merge(hook.polished), M.polishedAO, 'clasp plate, stubs and blades', false),
    mesh(merge(hook.dark), M.dark, 'clasp shadows'),
    mesh(merge(hook.frosted), M.frosted, 'clasp engraving'),
  );
  return { group, loop: L };
}
