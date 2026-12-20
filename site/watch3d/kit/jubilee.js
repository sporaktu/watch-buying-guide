// The Jubilee bracelet for any watch that wears one: its five-piece links, its two end links, and the checks that the
// pieces clear each other. The watch gives its own figures (band.js), its solved loop, its lugs (dims.js) and its
// materials; the link's shape is kit/link.js's JUBILEE. The clasp is the watch's own.
//
// A "segment" is the rigid body between two neighbouring pins. Even segments carry rows 2 and 4, odd segments rows 1, 3
// and 5, so the rows are laid like bricks and every pin ties all five. Each piece is one pitch between its pin holes
// and runs half a pitch past each, so a visible link is two pitches long. Seen from the side a piece is a half-moon:
// flat on the wrist side, one arc over the top from end to end. Between two pieces of one row lie two joints, so the
// room between their lower corners closes as the bracelet wraps the wrist: checked below at the loop's own angles.
//
// Units mm. A piece's own frame: +X across the bracelet, +Y along it towards the clasp, +Z outward, pins at (0, 0)
// and (pitch, 0).
import * as THREE from '../vendor/three.module.js';
import { merge, polyArea } from './geo.js';
import { JUBILEE, linkSizes, linkProfile, piece, sideHair, sideBright, occl, placed, polyGap } from './link.js';

const CROWN_IN = 0.04;      // fall of an outer piece's top towards the hairline beside it
const PLATE_IN = 0.15;      // the joint shadow stops this far inside the bracelet's edges
const HEAD_R = 0.55, SLOT_HALF = 0.09, PROUD = 0.02;   // the slotted screw head on a removable link's side
const CLEAR_MIN = 0.02;     // two pieces closer than this are reported

function mesh(geo, mat, name) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = true; m.receiveShadow = true;
  return m;
}

/** Triangles given as a list of [x, y, z], three points each, as a geometry with the attributes piece() gives. */
function triGeo(pts, grey) {
  const n = pts.length, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3).fill(grey), idx = [];
  for (let i = 0; i < n; i += 3) {
    const a = pts[i], b = pts[i + 1], c = pts[i + 2];
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(m[0], m[1], m[2]) || 1;
    for (let j = 0; j < 3; j++) for (let q = 0; q < 3; q++) { pos[(i + j) * 3 + q] = pts[i + j][q]; nor[(i + j) * 3 + q] = m[q] / l; }
    idx.push(i, i + 1, i + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

/**
 * A slotted screw head lying on a side face: triangles of [out, along, up], `out` from the face. Returns the steel
 * (the chamfered rim and the two halves of the face) and the shade (the slot's floor and a line round the head).
 */
function screwHead(turn, segs = 24) {
  const steel = [], dark = [];
  const r1 = HEAD_R - 0.07, c = Math.cos(turn), s = Math.sin(turn);
  const at = (u, v, x) => [x, u * c - v * s, u * s + v * c];   // (u, v) in the head's own plane, u along the slot
  const a0 = Math.asin(SLOT_HALF / r1);
  for (const sg of [1, -1]) {
    const pts = [];
    for (let i = 0; i <= segs / 2; i++) { const a = a0 + (Math.PI - 2 * a0) * i / (segs / 2); pts.push([r1 * Math.cos(a), sg * r1 * Math.sin(a)]); }
    const m = [0, sg * SLOT_HALF];
    for (let i = 0; i < pts.length - 1; i++) {
      const p = pts[i], q = pts[i + 1];
      if (sg > 0) steel.push(at(m[0], m[1], PROUD), at(p[0], p[1], PROUD), at(q[0], q[1], PROUD));
      else steel.push(at(m[0], m[1], PROUD), at(q[0], q[1], PROUD), at(p[0], p[1], PROUD));
    }
  }
  for (let i = 0; i < segs; i++) {
    const a = 2 * Math.PI * i / segs, b = 2 * Math.PI * (i + 1) / segs;
    const ring = (ra, xa, rb, xb, list) => {
      const A = at(ra * Math.cos(a), ra * Math.sin(a), xa), B = at(ra * Math.cos(b), ra * Math.sin(b), xa);
      const C = at(rb * Math.cos(b), rb * Math.sin(b), xb), D = at(rb * Math.cos(a), rb * Math.sin(a), xb);
      list.push(A, B, C, A, C, D);
    };
    ring(HEAD_R, 0.004, r1, PROUD, steel);            // the chamfered rim
    ring(HEAD_R + 0.06, 0.006, HEAD_R, 0.006, dark);  // the line round the head
  }
  const f = 0.007, l = r1 * Math.cos(a0);
  dark.push(at(-l, -SLOT_HALF, f), at(l, -SLOT_HALF, f), at(l, SLOT_HALF, f), at(-l, -SLOT_HALF, f), at(l, SLOT_HALF, f), at(-l, SLOT_HALF, f));
  return { steel, dark };
}

/** Triangles of [out, along, up] set on the side face `side` (-1 or +1) whose edge is at x, about (y, z). */
function onSide(tris, side, x, y, z) {
  const out = tris.map(([o, u, v]) => [x + side * o, y + u, z + v]);
  if (side < 0) for (let i = 0; i < out.length; i += 3) { const t = out[i + 1]; out[i + 1] = out[i + 2]; out[i + 2] = t; }
  return out;
}

function interp(xs, ys, x) {
  let lo = 0, hi = xs.length - 1;
  if (x <= xs[0]) return ys[0];
  if (x >= xs[hi]) return ys[hi];
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (xs[m] <= x) lo = m; else hi = m; }
  return ys[lo] + (ys[hi] - ys[lo]) * (x - xs[lo]) / (xs[hi] - xs[lo]);
}

/**
 * Build the bracelet.
 *   band       the written figures: pitch (pin to pin, half a visible link), endGap (between two links of a row),
 *              thicknessUp and thicknessDown (above and below the pin line; JUBILEE.pin says how to split them),
 *              widthLug, rowOuter, rowCentre, topGap (end link's top below the lug tops), pinBaseY (where along the
 *              lug-top curve the first pin hangs)
 *   rowsAt(w)  the five rows at bracelet width w: [{ x0, x1 }], left to right
 *   rowsOf(k)  the rows segment k carries: [1, 3] or [0, 2, 4]. Segment 0 and the last one carry [1, 3], so the end
 *              link and the clasp hold their pins in rows 0, 2 and 4
 *   bandWidth(s)   the bracelet's width s along the chain from pin 0
 *   loop       kit/loop.js's solution: pins, heading, s
 *   dims       the watch's lugs: underLugTop(y, depth), lugUnder(y), lugSlope(y)
 *   end        the end link's own figures: in (it runs in to this y, inside the case), floor (its underside is this far
 *              above the lugs' undersides), knuckleR (steel under the first pin), coreIn
 *   materials  outerTop, outerEdge (the bracelet's polished sides), centreTop, centreUnder: all four take the shade
 *              from vertex colours. Buckets that share a material share a mesh
 *   screwLinks the last so many links of each half show a slotted screw head on the 9 o'clock side
 *   merged     false: one object per segment, placed by pose(loop). true: the whole bracelet baked into one mesh per
 *              material (halves is then empty and pose does nothing)
 * Returns { group, pose, halves, checks }; checks = { linkClearanceMin, endLinkClearanceMin, triangles, warnings }.
 */
export function buildJubilee({ band, rowsAt, rowsOf, bandWidth, loop: L, dims, end, materials = {}, screwLinks = 4, merged = false }) {
  const P = band.pitch, GAP = band.endGap, UP = band.thicknessUp, DOWN = band.thicknessDown;
  const RHO = P / 2 - GAP / 2;          // from a pin to the end of the piece beyond it
  const HALF = P - GAP / 2, LEN = 2 * HALF;   // a visible link, end to end
  const SZ = linkSizes(JUBILEE, { length: LEN, thickness: UP + DOWN, width: band.rowOuter });
  const SZC = linkSizes(JUBILEE, { length: LEN, thickness: UP + DOWN, width: band.rowCentre });
  const VB = UP - SZ.endDown;           // the floor of the valley between two links, from the pin line
  const E = { in: 15.5, floor: 0.14, knuckleR: DOWN, coreIn: 0.3, ...end };
  const N = L.pins.length - 1;          // segments per half, pin 0 to pin N; pin N is the clasp's
  const warnings = [];

  const BRIGHT = sideBright(SZ.edge, SZ.dome, { n: 4, rings: 2 }), HAIR = sideHair(SZ.hair);
  const prof = linkProfile({ y0: -RHO, y1: P + RHO, up: UP, down: DOWN, endAlong: HALF, endDown: SZ.endDown, sq: SZ.sq, underR: SZ.underR, nEnd: 14, nUnder: 4, step: 0.5 });
  const valley = (y) => occl(2 * Math.min(y + RHO, P + RHO - y) + GAP);
  const shade = prof.map(([y]) => valley(y));
  // The joint shadow: a dark sheet in each segment, level with the links' end faces. It shuts the hairlines between
  // the rows and the slit between two links of a row, which would otherwise show the page from straight above.
  const plateZ = (VB - DOWN + SZ.underR) / 2;

  /** Geometry of segment k in its own frame, in the four buckets. headSide: the side that shows a screw head, or 0. */
  function segment(k, headSide) {
    const s0 = L.s[k], at = (y) => rowsAt(bandWidth(s0 + y));
    const out = { outerTop: [], outerEdge: [], centreTop: [], centreUnder: [] };
    for (const i of rowsOf(k)) {
      const outer = i === 0 || i === 4;
      const xa = (y) => at(y)[i].x0, xb = (y) => at(y)[i].x1;
      const g = piece(prof, shade, xa, xb, {
        a: i === 0 ? BRIGHT : HAIR, b: i === 4 ? BRIGHT : HAIR,
        crown: i === 0 ? [SZ.crownAcross, CROWN_IN] : i === 4 ? [CROWN_IN, SZ.crownAcross] : SZC.crownAcrossCentre,
        nTop: outer ? 3 : 4, uOff: s0, satinUnder: outer ? null : [0, -1],
      });
      if (!outer) { out.centreTop.push(...g.skin, ...g.polished); out.centreUnder.push(...g.under); continue; }
      out.outerTop.push(...g.skin);
      out.outerEdge.push(...g.polished);
      if (headSide && (headSide < 0 ? i === 0 : i === 4)) {   // the screw is the pin towards the clasp
        const head = screwHead(0.5 + 1.9 * k), x = (headSide < 0 ? xa(P) : xb(P)) + headSide * g.faceAt(headSide, P, 0);
        out.outerEdge.push(triGeo(onSide(head.steel, headSide, x, P, 0), 1), triGeo(onSide(head.dark, headSide, x, P, 0), 0.06));
      }
    }
    const r0 = at(0), r1 = at(P), a0 = r0[0].x0 + PLATE_IN, b0 = r0[4].x1 - PLATE_IN, a1 = r1[0].x0 + PLATE_IN, b1 = r1[4].x1 - PLATE_IN;
    const q = [[a0, 0, plateZ], [b0, 0, plateZ], [b1, P, plateZ], [a1, P, plateZ]];
    out.centreUnder.push(triGeo([q[0], q[1], q[2], q[0], q[2], q[3], q[0], q[2], q[1], q[0], q[3], q[2]], 0.06));
    return out;
  }

  /**
   * Profiles of the end link in the watch's own (y, z). Its top is laid out along the "pin line", the line under the
   * lug tops on which pin 0 sits: s is the distance along it from pin 0 (+ outward), v the height above it. So its top
   * is topGap under the lug tops and rolls down into each valley exactly as a link does.
   *   knuckle - rows 1, 3, 5: wraps pin 0 with the far half of a link, a false valley one link back (the rows read as
   *             links right up to the case), then on into the case
   *   short   - rows 2, 4: cut one link end short of pin 0 to leave room for segment 0, rolled over like a link's end
   *   core    - one body right across inside all five rows, so the hairlines between them are not slots
   */
  function endLinkProfiles(P0) {
    const depth = band.topGap + UP, e = 2 / SZ.sq;
    const ys = [], ss = [];
    let prev = null, acc = 0;
    for (let y = E.in - 2; y <= band.pinBaseY + RHO + 1; y += 0.02) {
      const q = dims.underLugTop(y, depth);
      if (prev) acc += Math.hypot(q[0] - prev[0], q[1] - prev[1]);
      ys.push(y); ss.push(acc); prev = q;
    }
    const sPin = interp(ys, ss, band.pinBaseY);
    const baseY = (s) => interp(ss, ys, s + sPin);
    const pt = (s, v) => dims.underLugTop(baseY(s), depth - v);
    const floor = (y) => dims.lugUnder(y) + E.floor;
    const sIn = interp(ys, ss, E.in) - sPin;
    const th = Math.atan(dims.lugSlope(band.pinBaseY));
    const make = () => ({ pts: [], sh: [] });
    const push = (o, p, grey) => { o.pts.push(p); o.sh.push(grey); };
    // The top from a valley's edge at s inward: one half-moon after another, a valley between, cut off at the inner end.
    const rollIn = (o, sStart, n = 28) => {
      for (let a = sStart; a > sIn; a -= LEN + GAP) {
        for (let i = 0; i <= n; i++) {
          const t = Math.PI * i / n, c = Math.cos(t), sn = Math.sin(t);
          const s = a - HALF + HALF * Math.sign(c) * Math.abs(c) ** e, v = VB + SZ.endDown * Math.abs(sn) ** e;
          if (s < sIn) { push(o, pt(sIn, v), 1); return; }
          push(o, pt(s, v), occl(2 * Math.min(a - s, s - a + LEN) + GAP));
        }
      }
    };

    // --- rows 1, 3, 5 ---
    const K = make(), KR = E.knuckleR;
    const B0 = [P0[0] + KR * Math.sin(th), P0[1] - KR * Math.cos(th)];   // under the pin, square to the lug top
    const under = (y) => {
      const f = floor(y), l = B0[1] + (y - B0[0]) * Math.tan(th);
      return 0.5 * (f + l - Math.sqrt((f - l) * (f - l) + 0.02));
    };
    const nU = 14;
    for (let i = 0; i < nU; i++) { const y = E.in + (B0[0] - E.in) * i / nU; push(K, [y, under(y)], 1); }
    const Q = pt(RHO, VB);
    const rQ = Math.hypot(Q[0] - P0[0], Q[1] - P0[1]), aQ = Math.atan2(Q[1] - P0[1], Q[0] - P0[0]), aB = th - Math.PI / 2;
    const nK = 10;
    for (let i = 0; i < nK; i++) {
      const f = i / nK, r = KR + (rQ - KR) * f * f, a = aB + (aQ - aB) * f;
      push(K, [P0[0] + r * Math.cos(a), P0[1] + r * Math.sin(a)], occl(2 * (RHO - r * Math.cos(a - th)) + GAP));
    }
    rollIn(K, RHO);

    // --- rows 2, 4 ---
    const S = make();
    const sE = -(RHO + GAP);
    // The face stops at a toe that runs on under segment 0's end, outside the circle that end sweeps about pin 0: it
    // shuts the slit between the two, which would otherwise show the page from straight above.
    const sweep = Math.max(...prof.filter(([y, z]) => y < P / 2 && z < 0).map(([y, z]) => Math.hypot(y, z))) + 0.07;
    const far = (d) => { const q = pt(sE, -d); return Math.hypot(q[0] - P0[0], q[1] - P0[1]); };
    let d0 = 0.12 - VB;
    while (d0 < 4 && far(d0) < sweep) d0 += 0.01;
    const toeR = far(d0), Q0 = pt(sE, -d0), a0 = Math.atan2(Q0[1] - P0[1], Q0[0] - P0[0]);
    const toe = (a) => [P0[0] + toeR * Math.cos(a), P0[1] + toeR * Math.sin(a)];
    let a1 = a0;
    while (a1 < a0 + 1.4 && toe(a1)[1] > floor(toe(a1)[0]) + 0.02) a1 += 0.01;
    const nF = 10, nT = 6;
    for (let i = 0; i <= nF; i++) { const y = E.in + (toe(a1)[0] - 0.12 - E.in) * i / nF; push(S, [y, floor(y)], 1); }
    for (let i = 0; i <= nT; i++) push(S, toe(a1 + (a0 - a1) * i / nT), 0.35 - 0.25 * i / nT);
    rollIn(S, sE);

    // --- the core ---
    const C = [], sC = sE - 0.06, top = VB - 0.1, yC = pt(sC, top)[0], nC = 10, yIn = E.in + E.coreIn;
    let sC0 = sIn;   // its inner end stops short of the rows' own, top and underside
    while (pt(sC0, top)[0] < yIn) sC0 += 0.02;
    for (let i = 0; i <= nC; i++) { const y = yIn + (yC - yIn) * i / nC; C.push([y, floor(y) + E.coreIn]); }
    for (let i = 0; i <= nC; i++) C.push(pt(sC + (sC0 - sC) * i / nC, top));
    return { knuckle: K, short: S, core: C };
  }

  function endLink(ep) {
    const rows = rowsAt(band.widthLug);
    const out = { outerTop: [], outerEdge: [], centreTop: [], centreUnder: [] };
    rows.forEach((r, i) => {
      let { pts, sh } = i % 2 === 0 ? ep.knuckle : ep.short;
      if (polyArea(pts) < 0) { pts = pts.slice().reverse(); sh = sh.slice().reverse(); }
      const outer = i === 0 || i === 4;
      const g = piece(pts, sh, () => r.x0, () => r.x1, {
        a: HAIR, b: HAIR, crown: outer ? CROWN_IN : SZC.crownAcrossCentre, nTop: outer ? 3 : 4, satinUnder: outer ? null : [0, -1],
      });
      if (outer) { out.outerTop.push(...g.skin); out.outerEdge.push(...g.polished); }
      else { out.centreTop.push(...g.skin, ...g.polished); out.centreUnder.push(...g.under); }
    });
    if (polyArea(ep.core) > 0.2) {   // a prism right across, in shade
      const c = ep.core, xa = rows[0].x0 + 0.3, xb = rows[4].x1 - 0.3, tris = [];
      for (let i = 0; i < c.length; i++) {
        const p = c[i], q = c[(i + 1) % c.length];
        tris.push([xa, p[0], p[1]], [xb, p[0], p[1]], [xb, q[0], q[1]], [xa, p[0], p[1]], [xb, q[0], q[1]], [xa, q[0], q[1]]);
      }
      out.centreUnder.push(triGeo(tris, 0.07));
    }
    return out;
  }

  // --- the checks: every piece against the next piece of its own row, at the angles the loop gives them ---
  const world = (k) => placed(prof, L.pins[k], L.heading[k]);
  let linkClear = Infinity, linkAt = -1;
  for (let k = 0; k + 2 < N; k++) {
    const d = polyGap(world(k), world(k + 2));
    if (d < linkClear) { linkClear = d; linkAt = k; }
  }
  if (linkClear < CLEAR_MIN) warnings.push(`links ${linkAt + 1} and ${linkAt + 3} are ${linkClear.toFixed(3)} apart (less than ${CLEAR_MIN}): they touch as the loop bends there`);
  const ep = endLinkProfiles(L.pins[0]);
  const endClear = { knuckle: polyGap(ep.knuckle.pts, world(1)), short: polyGap(ep.short.pts, world(0)) };
  for (const [name, d] of Object.entries(endClear)) {
    if (!(d >= CLEAR_MIN)) warnings.push(`the end link's ${name === 'knuckle' ? 'rows 1, 3 and 5 are' : 'rows 2 and 4 are'} ${Number(d).toFixed(3)} from the first link of their rows (less than ${CLEAR_MIN})`);
  }
  if ([...ep.knuckle.pts, ...ep.short.pts, ...ep.core].some(p => !Number.isFinite(p[0]) || !Number.isFinite(p[1]))) warnings.push('the end link has a point that is not a number: the lug curve does not reach that far');

  // --- the objects ---
  const BUCKETS = [['outerTop', 'outer rows'], ['outerEdge', 'outer rows, polished sides'], ['centreTop', 'centre rows'], ['centreUnder', 'centre rows, wrist side and joint shadow']];
  /** The buckets of one or more pieces as meshes: buckets with the same material are one mesh. */
  const meshes = (list, prefix = '') => {
    const by = new Map();
    for (const [key, name] of BUCKETS) {
      const geos = list.flatMap(o => o[key]);
      if (!geos.length) continue;
      const mat = materials[key];
      if (!by.has(mat)) by.set(mat, { geos: [], names: [] });
      by.get(mat).geos.push(...geos); by.get(mat).names.push(name);
    }
    return [...by].map(([mat, { geos, names }]) => mesh(merge(geos), mat, prefix + names.join(' and ')));
  };
  const group = new THREE.Group();
  group.name = 'bracelet';
  const plain = [];
  for (let k = 0; k < N; k++) plain.push(segment(k, 0));
  const firstScrew = N - 2 * screwLinks;
  const endGeo = endLink(ep);
  const halves = [], baked = [];
  let triangles = 0;
  for (let h = 0; h < 2; h++) {
    const half = new THREE.Group();
    half.name = h === 0 ? 'bracelet, 12 o\'clock half' : 'bracelet, 6 o\'clock half';
    half.rotation.z = h * Math.PI;
    // the half at 6 o'clock is the other one turned half a turn, so its 9 o'clock side is its own +X
    const geos = plain.map((g, k) => (k % 2 === 1 && k >= firstScrew && screwLinks > 0 ? segment(k, h === 0 ? -1 : 1) : g));
    const links = [];
    if (merged) {
      const bake = (g, k) => {
        const o = {};
        for (const [key] of BUCKETS) {
          o[key] = g[key].map((q) => {
            q = q.clone();
            if (k >= 0) q.rotateX(L.heading[k]).translate(0, L.pins[k][0], L.pins[k][1]);
            return h ? q.rotateZ(Math.PI) : q;
          });
        }
        return o;
      };
      baked.push(bake(endGeo, -1), ...geos.map(bake));
    } else {
      const el = new THREE.Group();
      el.name = 'end link';
      el.add(...meshes([endGeo], 'end link '));
      half.add(el);
      geos.forEach((g, k) => {
        const s = new THREE.Group();
        s.name = `link ${k + 1}`;
        s.add(...meshes([g]));
        half.add(s);
        links.push(s);
      });
    }
    if (merged) continue;
    halves.push({ half, links });
    group.add(half);
  }
  if (merged) group.add(...meshes(baked));
  group.traverse((o) => { if (o.isMesh) triangles += o.geometry.index.count / 3; });

  /** Place every link on a solved loop. */
  function pose(loop) {
    for (const { links } of halves) {
      links.forEach((s, k) => {
        s.position.set(0, loop.pins[k][0], loop.pins[k][1]);
        s.rotation.x = loop.heading[k];
      });
    }
  }
  pose(L);
  const round = (v) => +Number(v).toFixed(3);
  return {
    group, pose, halves,
    checks: {
      linkClearanceMin: round(linkClear), linkClearanceAt: `links ${linkAt + 1} and ${linkAt + 3}`,
      endLinkClearance: { rows135: round(endClear.knuckle), rows24: round(endClear.short) },
      linkLength: round(LEN), linkThickness: round(UP + DOWN), triangles: Math.round(triangles), warnings,
    },
  };
}
