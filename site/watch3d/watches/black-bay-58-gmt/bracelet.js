// The rivet bracelet: two end links and 13 links (7 on the 12 o'clock half, 6 on the 6 o'clock half), up to the last
// pin of each half. The loop is band.js's (solveBand); the clasp between the last pins is clasp.js's.
//
// A link is one rigid piece of three bars (kit/knuckle.js): two outer bars, round at both ends like a curved capsule,
// and a centre bar set 3.1 further along that ends in a round about the next pin. Its frame has +Y along the link away
// from the case and +Z out from the wrist, with its own pin at the origin.
// TRICK, stated: each link's top is made for its own two joints (band.js, follow = 1); real links are all alike.
// The end link is two pieces, as on the watch: a body between the lugs (two outer blocks and a thinner centre plate,
// hollow behind) whose top is the lugs' own top line, and a short centre piece that starts at a crease in that line and
// runs out to the round about the first pin.
// Not modelled: the tiny stamp inside one link next to the case. That link is left plain.
import * as THREE from '../../vendor/three.module.js';
import { extrude, insetPoly, lathe, merge, roundPoly } from '../../kit/geo.js';
import { piece, sideBright, sideHair } from '../../kit/link.js';
import { placeLink } from '../../kit/knuckle.js';
import { reportLoop } from '../../kit/loop.js';
import { BAND, LINK, WIDTHS, headsOf, rivetsAt, rowsAt, solveBand } from './band.js';
import { D, lugTop, lugUnder, underLugTop } from './dims.js';

export const BRACELET = BAND;

const R = BAND.thickness / 2, P = BAND.pitch, GAP = BAND.endGap;

const {
  BEVEL, DOME, HAIR, CUP_R, HEAD_R, HEAD_H, FLAT_R, CREASE_Y, CREASE_GAP, TOP_DEPTH,
  BLOCK_IN, PLATE_IN, PLATE_T, RING_R, FLOOR, CLEAR, PIECE_BULGE, THIN, THIN_STEP, CLEAR_MIN,
} = LINK;

const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

function mesh(geo, mat, name) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = true; m.receiveShadow = true;
  return m;
}

function paint(g, grey) {
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(grey), 3));
  return g;
}

/** A filler, dark unless told otherwise: the polygon pushed from xa to xb. */
function filler(poly, xa, xb, grey = 0.06) {
  const e = extrude(poly, xb - xa, { center: (xa + xb) / 2 });
  return paint(merge([e.skin, e.capA, e.capB]), grey);
}

// --- side profiles of the end link, in the watch's own (y, z) ----------------------------------------------------------

/** Points on the line TOP_DEPTH under the lug top from y0 to y1, evenly spaced along the curve, not along y. */
function topLine(y0, y1, step = 0.3) {
  const fine = [];
  for (let i = 0; i <= 600; i++) fine.push(underLugTop(y0 + (y1 - y0) * i / 600, TOP_DEPTH));
  const out = [fine[0]];
  let acc = 0;
  for (let i = 1; i < 600; i++) {
    acc += Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]);
    if (acc >= step) { out.push(fine[i]); acc = 0; }
  }
  out.push(fine[600]);
  return out;
}

function endProfiles() {
  const pin = BAND.pin0, floor = (y) => lugUnder(y) + FLOOR;
  const clear = ([y, z]) => {
    const dy = y - pin[0], dz = z - pin[1], d = Math.hypot(dy, dz);
    return d >= CLEAR ? [y, z] : [pin[0] + dy / d * CLEAR, pin[1] + dz / d * CLEAR];
  };
  // outer block: along the underside, up round the tip, back along the lugs' top line
  const under = [];
  for (let i = 0; i <= 14; i++) { const y = BLOCK_IN + (23.0 - BLOCK_IN) * i / 14; under.push([y, floor(y), 0]); }
  const corner = [23.7, floor(23.7), 0.24];
  const top = topLine(23.82, BLOCK_IN).filter(p => p[1] > corner[1] + 0.6).map(p => [...clear(p), 0]);
  const block = roundPoly([...under, corner, ...top], 0, 6);

  // short centre piece: a round about the first pin, its top touching the lugs' line at the crease
  const K = underLugTop(CREASE_Y, TOP_DEPTH), dy = K[0] - pin[0], dz = K[1] - pin[1], dist = Math.hypot(dy, dz);
  const len = Math.sqrt(dist * dist - R * R), ang = Math.atan2(dz, dy) + Math.asin(R / dist);   // from the pin inwards
  const u = [Math.cos(ang), Math.sin(ang)], n = [u[1], -u[0]];                                   // n: outwards from the wrist
  const at = (s, v, r = 0) => [pin[0] + u[0] * s + n[0] * v, pin[1] + u[1] * s + n[1] * v, r];
  const raw = [];
  for (let i = 10; i > 0; i--) raw.push(at(len * 0.8 * i / 10, -R));
  for (let i = 0; i <= 24; i++) { const a = -Math.PI / 2 + Math.PI * i / 24; raw.push(at(-R * Math.cos(a), R * Math.sin(a))); }
  for (let i = 1; i <= 14; i++) { const t = i / 14 * 0.88; raw.push(at(len * t, R + PIECE_BULGE * Math.sin(Math.PI * t) ** 2)); }
  raw.push(at(len, R, 0.18), at(len, -R, 0.7));
  const tab = roundPoly(raw, 0, 7);

  // centre plate: from under the bezel to the crease, a gap short of the short piece
  const e = CREASE_Y - CREASE_GAP * 0.55;
  const outer = topLine(PLATE_IN, e, 0.25), cut = outer.slice(0, -2), end = outer[outer.length - 1];
  const s = 1e-3, q = underLugTop(e - s, TOP_DEPTH), l = Math.hypot(end[0] - q[0], end[1] - q[1]), t = [(end[0] - q[0]) / l, (end[1] - q[1]) / l];
  const inner = cut.map((p, i) => { const g = cut[Math.min(i + 1, cut.length - 1)], h = cut[Math.max(i - 1, 0)], m = Math.hypot(g[0] - h[0], g[1] - h[1]); return [p[0] + (g[1] - h[1]) / m * PLATE_T, p[1] - (g[0] - h[0]) / m * PLATE_T, 0]; });
  const plate = roundPoly([...inner, [end[0] + t[1] * PLATE_T, end[1] - t[0] * PLATE_T, 0.25], [end[0], end[1], 0.15], ...cut.reverse().map(p => [...p, 0])], 0, 6);
  return { block, tab, plate, floor };
}

// --- two bars that meet end to end --------------------------------------------------------------------------------------

function inside(p, poly) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit;
  }
  return hit;
}

/** Closest approach of two closed polygons and a thin tongue that shuts the slit there, its ends buried in both. */
function joint(A, B) {
  let d = Infinity, a, b;
  const scan = (V, E, swap) => {
    for (const p of V) for (let j = 0; j < E.length; j++) {
      const s = E[j], t = E[(j + 1) % E.length], vx = t[0] - s[0], vy = t[1] - s[1], l2 = vx * vx + vy * vy || 1;
      const f = Math.min(1, Math.max(0, ((p[0] - s[0]) * vx + (p[1] - s[1]) * vy) / l2)), q = [s[0] + vx * f, s[1] + vy * f];
      const e = Math.hypot(p[0] - q[0], p[1] - q[1]);
      if (e < d) { d = e; a = swap ? q : p; b = swap ? p : q; }
    }
  };
  scan(A, B, false); scan(B, A, true);
  if (A.some(p => inside(p, B)) || B.some(p => inside(p, A)) || d < 1e-6) return { d: 0, poly: null, shut: false };
  const n = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], w = 0.15;
  const pt = (x, y) => [m[0] + n[0] * x - n[1] * y, m[1] + n[1] * x + n[0] * y];
  // the closest point can lie at the bars' top corner: then the tongue moves along the slit until its ends are in steel
  let poly = null;
  for (const v of [0, 0.3, -0.3, 0.45, -0.45, 0.6, -0.6]) for (const h of [d / 2 + 0.3, d / 2 + 0.45]) {
    poly = [pt(-h, v - w), pt(h, v - w), pt(h, v + w), pt(-h, v + w)];
    if (inside(poly[0], A) && inside(poly[3], A) && inside(poly[1], B) && inside(poly[2], B)) return { d, poly, shut: true };
  }
  return { d, poly, shut: false };
}

// --- steel -------------------------------------------------------------------------------------------------------------

/** Grey of a profile point: darker low down on the end faces that look into a joint. ends: [{ e, d }], a point and a direction. */
function valley(p, ends) {
  let v = 1;
  for (const { e, d } of ends) {
    const a = (p[0] - e[0]) * d[0] + (p[1] - e[1]) * d[1], h = Math.abs((p[1] - e[1]) * d[0] - (p[0] - e[0]) * d[1]);
    if (a > -0.9 && a < 0.4) v = Math.min(v, 1 - 0.55 * smooth((a + 0.9) / 0.7) * (1 - smooth((h - 0.3) / 0.9)));
  }
  return v;
}

/** The profile without the points a gentle run does not need: none moves the outline by more than THIN. Shaded points stay. */
function thin(poly, ends) {
  const out = [poly[0]];
  let last = 0;
  for (let i = 1; i < poly.length; i++) {
    const a = poly[last], b = poly[(i + 1) % poly.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let keep = l > THIN_STEP || l < 1e-9 || valley(poly[i], ends) < 0.999;
    for (let j = last + 1; j <= i && !keep; j++) keep = Math.abs((poly[j][0] - a[0]) * (b[1] - a[1]) - (poly[j][1] - a[1]) * (b[0] - a[0])) / l > THIN;
    if (keep) { out.push(poly[i]); last = i; }
  }
  return out;
}

/** One bar. open: the side (-1, +1) that is the bracelet's own polished flank, 0 for none. */
function bar(full, ends, x0, x1, { open = 0, uRef, sideGrey = 0.8 }) {
  const poly = thin(full, ends);
  const bright = sideBright(BEVEL, DOME, { n: 6, rings: 3 }), hair = sideHair(HAIR);
  const fn = (x) => (typeof x === 'function' ? x : () => x);
  return piece(poly, poly.map(p => valley(p, ends)), fn(x0), fn(x1),
    { a: open < 0 ? bright : hair, b: open > 0 ? bright : hair, crown: 0.02, nTop: 3, hairGrey: sideGrey, uRef });
}

/** What shows at a rivet, facing +X from x = 0: { steel, dark }. */
function head(kind, turn) {
  const opts = (shade) => ({ segs: 24, shade }), steel = [], dark = [];
  const cup = (r, r1) => steel.push(lathe([[[r, -0.03], [r - 0.05, 0.05], [r - 0.12, 0.062]], [[r - 0.12, 0.062], [r1, 0.012]]], opts((q) => (q < r1 + 0.02 ? 0.5 : 1))));
  if (kind === 'dome') {
    cup(CUP_R, HEAD_R - 0.02);
    const run = [];
    for (let i = 0; i <= 7; i++) { const a = Math.PI / 2 * i / 7; run.push([HEAD_R * Math.cos(a), HEAD_H * Math.sin(a)]); }
    run[7][0] = 1e-4;
    steel.push(lathe([run], opts((r, z) => 0.45 + 0.55 * smooth(z / 0.16))));
  } else {
    cup(FLAT_R, 0.58);
    if (kind === 'pin') {   // flat end with a small dimple
      steel.push(lathe([[[0.56, 0], [0.54, 0.045], [0.5, 0.055]], [[0.5, 0.055], [0.26, 0.055]], [[0.26, 0.055], [0.1, 0.02], [1e-4, 0.015]]], opts((r) => (r < 0.27 ? 0.5 : 0.9))));
    } else {                // slotted screw: two half-moons over a dark floor
      const w = 0.1, r = 0.56, a0 = Math.asin(w / r);
      for (const s of [0, Math.PI]) {
        const moon = [];
        for (let i = 0; i <= 16; i++) { const a = a0 + (Math.PI - 2 * a0) * i / 16 + s; moon.push([r * Math.cos(a), r * Math.sin(a)]); }
        const e = extrude(moon, 0.06, { center: 0.03 });
        steel.push(paint(merge([e.skin, e.capA, e.capB]), 0.95).rotateY(-Math.PI / 2).rotateZ(-Math.PI / 2));
      }
      dark.push(paint(lathe([[[0.6, 0.02], [1e-4, 0.02]]], { segs: 24 }), 0.06));
    }
  }
  const lay = (g) => g.rotateZ(turn).rotateY(Math.PI / 2);
  return { steel: steel.map((g) => lay(g)), dark: dark.map(lay) };
}

function build(M, F, band) {
  const warn = [], group = new THREE.Group(), clearances = [], prof = endProfiles();
  group.name = 'bracelet';
  // Shadow inside the joints: takes the grey painted on it.
  const shadow = new THREE.MeshStandardMaterial({ color: 0x24262a, metalness: 0, roughness: 0.95, vertexColors: true, side: THREE.DoubleSide });
  shadow.envMapIntensity = 0.25;

  const meet = (A, B, name) => {
    const j = joint(A, B);
    clearances.push(j.d);
    if (j.d < CLEAR_MIN) warn.push(`${name}: the bars are ${j.d.toFixed(3)} apart, under ${CLEAR_MIN}`);
    if (!j.shut) warn.push(`${name}: the slit is not shut`);
    return j.poly;
  };
  const deepest = Math.min(...prof.block.map(([y, z]) => z - lugUnder(y))), highest = Math.max(...prof.block.map(([y, z]) => z - lugTop(y)));
  if (deepest < -1e-6) warn.push(`the end link hangs ${(-deepest).toFixed(3)} below the lugs`);
  if (highest > 1e-6) warn.push(`the end link stands ${highest.toFixed(3)} above the lug tops`);

  const collect = () => ({ brushed: [], polished: [], heads: [], dark: [] });
  // The bars, which cast the shadows, are one mesh a finish for each link. Rivet heads and dark fillers cast none (the
  // bars' own shadows cover theirs) and are gathered into one mesh of each for the whole half.
  const put = (parent, set, name, heading = 0, pin = [0, 0]) => {
    const g = new THREE.Group();
    g.name = name;
    g.add(mesh(merge(set.brushed), M.brushedAO, `${name}, brushed`), mesh(merge(set.polished), F ? F.flank : M.polishedAO, `${name}, polished`));
    g.position.set(0, pin[0], pin[1]);
    g.rotation.x = heading;
    g.updateMatrix();
    parent.add(g);
    return { heads: set.heads.map(q => q.applyMatrix4(g.matrix)), dark: set.dark.map(q => q.applyMatrix4(g.matrix)) };
  };

  for (const half of [12, 6]) {
    const side = new THREE.Group(), { L, links } = band.halves[half];
    side.name = `bracelet, ${half} o'clock half`;
    side.rotation.z = half === 6 ? Math.PI : 0;
    const heads = [], dark = [], gather = (small) => { heads.push(...small.heads); dark.push(...small.dark); };
    const here = links.map((p, k) => ({ outer: placeLink(L, k, p.outer), centre: placeLink(L, k, p.centre) }));
    // a slit between two placed bars, as a filler in link k's own frame
    const back = (poly, k) => { const c = Math.cos(L.heading[k]), s = Math.sin(L.heading[k]), [y0, z0] = L.pins[k]; return poly.map(([y, z]) => [(y - y0) * c + (z - z0) * s, -(y - y0) * s + (z - z0) * c]); };
    const slit = (poly, w, row, set) => {
      if (!poly) return;
      const q = rowsAt(w);
      if (row === 1) set.dark.push(filler(poly, q[1].x0 - 0.06, q[1].x1 + 0.06));
      else {
        set.dark.push(filler(poly, q[0].x0 + 0.95, q[0].x1 + 0.06), filler(poly, q[2].x0 - 0.06, q[2].x1 - 0.95));
        // from the side steel shows between two rounds, not a hole: the centre row's bar behind them [R]
        set.heads.push(filler(poly, q[0].x0 + 0.5, q[0].x0 + 0.97, 0.6), filler(poly, q[2].x1 - 0.97, q[2].x1 - 0.5, 0.6));
      }
    };

    // --- end link ---
    {
      const set = collect(), q = rowsAt(WIDTHS[0]), xi = q[2].x0, xo = BAND.widthEnd / 2, xc = q[1].x1;
      const ring = (y) => Math.min(xo - 0.4, Math.max(xi, Math.sqrt(Math.max(0, RING_R * RING_R - y * y))));
      const ref = [21, underLugTop(21, TOP_DEPTH)[1], 0], none = [];
      const tip = [{ e: [23.8, -1.5], d: [1, 0] }], down = Math.atan2(-1, 1.2), nose = prof.plate.length ? [{ e: underLugTop(CREASE_Y - 0.1, 0.9), d: [Math.cos(down), Math.sin(down)] }] : none;
      const tabEnds = [{ e: underLugTop(CREASE_Y + 0.1, 1.2), d: [-Math.cos(down), -Math.sin(down)] }];
      for (const g of [
        bar(prof.block, tip, ring, xo, { uRef: ref }), bar(prof.block, tip, -xo, (y) => -ring(y), { uRef: ref }),
        bar(prof.plate, nose, -xc, xc, { uRef: ref }), bar(prof.tab, tabEnds, -xc, xc, { uRef: ref }),
      ]) { set.brushed.push(...g.skin); set.polished.push(...g.polished); }
      // shadow in the hairlines beside the lugs and between the rows
      const web = insetPoly(prof.block.filter(([y]) => y > 18.6), 0.1);
      const cross = [[-0.5, 1.2], [0.5, 1.2], [0.5, 0.15], [-0.5, 0.15]].map(([d, depth]) => underLugTop(CREASE_Y + d, depth));   // over the crease
      const webs = [[web, xo - 0.06, D.lugGap / 2 + 0.05], ...[insetPoly(prof.plate, 0.1), insetPoly(prof.tab, 0.1), cross].map(b => [b.filter(q => inside(q, web)), xc - 0.05, xi + 0.05])];
      for (const s of [-1, 1]) for (const [poly, a, b] of webs) {
        if (poly.length < 3) warn.push(`${half} end link: a hairline between the rows is not filled`);
        else set.dark.push(filler(poly, Math.min(s * a, s * b), Math.max(s * a, s * b)));
      }
      // the blocks' inner walls are lined dark, as the recess behind the centre row looks from the wrist side
      for (const s of [-1, 1]) set.dark.push(filler(web, Math.min(s * (xi - 0.02), s * (xi + 0.05)), Math.max(s * (xi - 0.02), s * (xi + 0.05))));
      slit(meet(prof.plate, prof.tab, `${half} end link crease`), WIDTHS[0], 1, set);
      slit(meet(prof.block, here[0].outer, `${half} end link block to link 1`), WIDTHS[0], 0, set);
      slit(meet(prof.tab, here[0].centre, `${half} end link centre to link 1`), WIDTHS[0], 1, set);
      // the spring bar's notch in each block's underside, beside the lug
      for (const s of [-1, 1]) {
        const y = 22.6, z = prof.floor(y), slope = Math.atan((prof.floor(y + 0.1) - prof.floor(y - 0.1)) / 0.2);
        const move = (g) => g.rotateX(slope).translate(s * (xo - 0.95), y, z);
        const hole = roundPoly([[-0.85, -0.38], [0.85, -0.38], [0.85, 0.38], [-0.85, 0.38]], 0.2, 4);
        const e = extrude(hole, 0.04, { center: 0 });
        const lie = new THREE.Matrix4().set(0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1);   // the outline from (y, z) into (x, y)
        set.dark.push(move(paint(merge([e.skin, e.capA, e.capB]), 0.06).applyMatrix4(lie)));
        const pin = lathe([[[1e-4, 0.7], [0.2, 0.7]], [[0.2, 0.7], [0.2, -0.7]], [[0.2, -0.7], [1e-4, -0.7]]].map(r => r.slice().reverse()), { segs: 16, shade: () => 0.8 });
        set.heads.push(move(pin.rotateY(Math.PI / 2).translate(0, 0, 0.1)));
      }
      gather(put(side, set, 'end link'));
    }

    // --- links ---
    links.forEach((p, k) => {
      const set = collect(), rows = rowsAt(WIDTHS[k]), uRef = [P / 2, p.top(P / 2), (k + 0.5) * P + 8];
      const endsO = [{ e: [-R, 0], d: [-1, 0] }, { e: [P - R - GAP, 0], d: [1, 0] }], endsC = [{ e: [R + GAP, 0], d: [-1, 0] }, { e: [P + R, 0], d: [1, 0] }];
      for (const { index, outer, x0, x1 } of rows) {
        const g = bar(outer ? p.outer : p.centre, outer ? endsO : endsC, x0, x1, { open: index - 1, uRef });
        set.brushed.push(...g.skin); set.polished.push(...g.polished);
        if (!outer) continue;
        const s = index - 1, crown = half === 12 ? s : -s, kinds = headsOf(half, k, crown);
        rivetsAt().forEach((y, i) => {
          const h = head(i ? kinds.far : kinds.near, 0.6 + 1.9 * k), mid = i ? (p.top(y) + p.under(y)) / 2 : 0;
          const x = (s < 0 ? x0 : x1) + s * g.faceAt(s, y, mid);
          for (const [list, from] of [[set.heads, h.steel], [set.dark, h.dark]]) for (const m of from) { if (s < 0) m.rotateZ(Math.PI); list.push(m.translate(x, y, mid)); }
        });
        // the hairline to the centre row, filled from inside this bar
        // (in two parts: behind the last centre bar's round and behind this link's own, not in the valley between them)
        const a = s < 0 ? x1 - 0.05 : rows[1].x1 - 0.05, round = [];
        for (let i = 0; i < 16; i++) round.push([(R - 0.2) * Math.cos(Math.PI * i / 8), (R - 0.2) * Math.sin(Math.PI * i / 8)]);
        for (const web of [round, insetPoly(p.outer, 0.3).filter(([y]) => y > R + GAP + 0.35)]) set.dark.push(filler(web, a, a + BAND.rowGap + 0.1));
      }
      if (k + 1 < links.length) {
        for (const row of [0, 1]) {
          const kind = row ? 'centre' : 'outer', poly = meet(here[k][kind], here[k + 1][kind], `${half} joint ${k + 1}, ${kind}`);
          if (poly) slit(back(poly, k), Math.min(WIDTHS[k], WIDTHS[k + 1]), row, set);
        }
      }
      gather(put(side, set, `link ${k + 1}`, L.heading[k], L.pins[k]));
    });
    for (const m of [mesh(merge(heads), M.polishedAO, `${half} rivet heads`), mesh(merge(dark), shadow, `${half} gaps`)]) { m.castShadow = false; side.add(m); }
    group.add(side);
  }
  return { group, shadow, warn, clearance: Math.min(...clearances) };
}

export function buildBracelet({ M, F, report }) {
  const band = solveBand(BRACELET);
  report.bracelet = band.summary;
  reportLoop(report, 'bracelet', band.failures);
  const { group, shadow, warn, clearance } = build(M, F, band);
  let triangles = 0;
  group.traverse(o => { if (o.isMesh) triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  Object.assign(report.bracelet, { triangles: Math.round(triangles), barClearanceMin: +clearance.toFixed(3) });
  if (warn.length) (report.warnings ||= []).push(...warn.map(w => `bracelet: ${w}`));
  return { group, dispose() { shadow.dispose(); } };
}
