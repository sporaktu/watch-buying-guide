// The Royal's integrated bracelet, from the slots in the case to the two edges of the clasp (clasp.js). Where each piece
// lies is band.js's (solveBand); this file gives the pieces their shape.
//
// Five rows. What is called gold here is steel, polished alike, on the all-steel watches. Steel in the two outer rows and the centre, three pieces side by side with their joints in line; two slim
// gold rows between them, half a link further on, each piece bridging a steel joint. Read off the maker's own
// pictures and two press close-ups: a steel piece is a pill, 6.7 long and 3.0 thick, satin along the band, both ends
// fully round, so two neighbours meet in a small soft valley; its side is polished, with a fine bright round edge.
// A gold piece is polished, a hair lower than the steel, round at both ends, and between two of them the row dips to a
// sunken gold bridge. The gold is a cap 0.2 thick on the maker's own word, so the inside of the band is steel.
//
// The chain turns twice a pitch (at the pins where steel meets gold), so the pieces are baked in the drawn pose, merged by
// finish into one geometry a half. The two halves differ (8 and 6 steel links), so nothing is drawn twice.
//
// TRICK, stated: a real link's top is all but flat. Here each top is bowed by FOLLOW of the bend its own joints have in
// this loop (0.33 mm at the very most), so that the band closes round the wrist as one line.
import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe, merge, rng, roundPoly } from '../../kit/geo.js';
import { occl, smooth, densify, polyGap, piece, domeAt, sideHair, sideBright } from '../../kit/link.js';
import { checkBand, placeLink } from '../../kit/knuckle.js';
import band from './band.js';

/** The part file for one size of the Royal (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { BAND, bandWidth, metalOf, rowsAt, solveBand } = size.part(band);
  const { D, own, topZ } = size;

  const BRACELET = BAND;

  const B = BAND, P = B.pitch, R = B.steelR;

  // Sizes only this file uses, mm.
  const FOLLOW = 0.7;             // see TRICK above
  const EDGE = 0.2;               // [R] the bright round edge between a steel top and the bracelet's polished side
  const HAIR = 0.09;              // an edge beside the hairline between two rows
  const DOME = 0.003;             // [R] the polished side is all but flat: a pill with one even face inside a bright round edge
  const GOLD_END = own('bracelet', 'GOLD_END', 0.85);          // [R] radius of a gold piece's ends, at the top
  const GOLD_HEEL = own('bracelet', 'GOLD_HEEL', 0.8);          // ...and under
  const GOLD_EDGE = 0.14;         // [R] the soft long edges of the gold
  const BRIDGE_R = own('bracelet', 'BRIDGE_R', 0.95);          // [E] the sunken bridge between two gold pieces: a bar this round...
  const BRIDGE_TOP = own('bracelet', 'BRIDGE_TOP', 0.42);        // [E] ...whose top is this far above the pins (the gold's is 1.35)
  const SINK = 0.1;                // [E] the first gold piece's top lies this far under the facet it runs up
  const BAR = own('bracelet', 'BAR', [0.5, 0.42]);        // the dark bar in each steel joint: half its length along the band and its half height
  const SCREWS = own('bracelet', 'SCREWS', [3, 2]);          // [R] steel links with a screw in the side, next to the clasp: 12 o'clock half, 6 o'clock half
  const SCREW_R = own('bracelet', 'SCREW_R', 0.62), PIN_R = own('bracelet', 'PIN_R', 0.45);

  const tris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  const plain = (g) => { const o = g.index ? g.toNonIndexed() : g; o.deleteAttribute('color'); return o; };

  /** How far a top bows out at the share t of its length L, with the end slopes a and b: a cubic, 0 at both ends. */
  const bow = (t, L, a, b) => L * (Math.tan(a) * (t * t * t - 2 * t * t + t) - Math.tan(b) * (t * t * t - t * t));

  /**
   * The side profile of a piece, [y, z] anticlockwise seen from +X: ends at y0 and y1, `up` over the pins and `down` under
   * them, ends rounded by rt above and ru below, the top bowed with the slopes a (at y0) and b (at y1), the underside with
   * two thirds of them.
   */
  function profile({ y0, y1, up, down, rt, ru, a, b, nArc = 8, nTop = 5 }) {
    const pts = [], L = y1 - y0 - 2 * rt, Lu = y1 - y0 - 2 * ru, k = 2 / 3;
    const arc = (cy, cz, r, from, to, n) => { for (let i = 0; i <= n; i++) { const w = from + (to - from) * i / n; pts.push([cy + r * Math.cos(w), cz + r * Math.sin(w)]); } };
    // underside, left to right: it hollows with the bend, so that the inside follows the wrist
    const under = (t) => -down + bow(t, Lu, a * k, b * k);
    arc(y1 - ru, -down + ru, ru, -Math.PI / 2 - b * k, 0, nArc);
    arc(y1 - rt, up - rt, rt, 0, Math.PI / 2 - b, nArc);
    for (let i = nTop - 1; i > 0; i--) { const t = i / nTop; pts.push([y0 + rt + L * t, up + bow(t, L, a, b)]); }
    arc(y0 + rt, up - rt, rt, Math.PI / 2 + a, Math.PI, nArc);
    arc(y0 + ru, -down + ru, ru, Math.PI, 1.5 * Math.PI + a * k, nArc);
    for (let i = 1; i < nTop; i++) { const t = i / nTop; pts.push([y0 + ru + Lu * t, under(t)]); }
    return densify(pts.filter((p, i) => { const q = pts[(i + pts.length - 1) % pts.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-3; }), 1.6, 0.05, 0.6);   // the arcs are fine enough: only the long runs are cut up
  }

  /**
   * The light on a piece's top follows its bow evenly from one end to the other. Its corners lie on a few straight runs, and with their own normals a mirror
   * draws the edge of a reflection as a row of steps. No corner moves. The second: the numbers profile() was given.
   */
  function evenBow(g, { y0, y1, rt, a, b }) {
    const p = g.attributes.position, n = g.attributes.normal, L = y1 - y0 - 2 * rt, A = Math.tan(a), C = Math.tan(b);
    for (let i = 0; i < n.count; i++) {
      const t = (p.getY(i) - y0 - rt) / L, x = n.getX(i);
      if (n.getZ(i) < 0.7 || t < 0 || t > 1) continue;
      const slope = A * (3 * t * t - 4 * t + 1) - C * (3 * t * t - 2 * t), k = Math.sqrt(1 - x * x) / Math.hypot(1, slope);
      n.setXYZ(i, x, -slope * k, k);
    }
  }

  /**
   * The first gold piece in the same frame: it runs up its slot as one long piece, its top just under the end facet of the
   * case and its end against the slot's inner wall [R], and turns the first joint like the others.
   */
  function slotProfile(L, slope) {
    const h = L.heading[0], [py, pz] = L.pins[0], c = Math.cos(h), s = Math.sin(h);
    const local = (y, z) => [(y - py) * c + (z - pz) * s, -(y - py) * s + (z - pz) * c];
    const sink = (y) => topZ(B.goldX, y) - SINK / Math.cos(Math.atan(D.facetSlope));
    const y1 = P + B.goldOver, A = local(D.slotY + 0.05, sink(D.slotY + 0.05)), E = local(D.slotY + 0.6, sink(D.slotY + 0.6));
    // one smooth curve: along the facet at first, then over to the height and slope the other gold pieces have at the joint
    const m0 = (E[1] - A[1]) / (E[0] - A[0]), m1 = -Math.tan(slope), F = [y1 - GOLD_END, B.goldUp], w = F[0] - E[0];
    const top = Array.from({ length: 11 }, (_, i) => {
      const t = i / 10, u = t * t * t, v = t * t;
      return [E[0] + w * t, E[1] * (2 * u - 3 * v + 1) + m0 * w * (u - 2 * v + t) + F[1] * (3 * v - 2 * u) + m1 * w * (u - v), 0];
    });
    const pts = [[...local(D.slotUnderY + 0.12, D.noseZ + 0.45), 0.2], [y1, -B.goldDown, GOLD_HEEL], [y1, F[1] + m1 * GOLD_END, GOLD_END * 0.9], ...top.reverse(), [...A, 0.14]];
    return densify(roundPoly(pts, 0, 6), 1.2, 0.05, 0.6);
  }

  /** The profile of every segment of a half in its own frame (pin k at the origin, +Y to the next pin, +Z outward). */
  function profiles(L) {
    const N = L.pins.length - 1, turn = (k) => (k < 1 || k > N ? 0 : Math.abs(L.turns[k - 1]));
    return Array.from({ length: N }, (_, k) => {
      // from this piece to its neighbour of the same metal the chain turns twice: half of that is this piece's share
      const a = FOLLOW * (turn(k) + turn(k - 1)) / 2, b = FOLLOW * (turn(k + 1) + turn(k + 2)) / 2;
      const made = (q) => Object.assign(profile(q), { bow: q });
      if (metalOf(k) === 'steel') return made({ y0: -B.steelOver - R, y1: P + B.steelOver + R, up: R, down: R, rt: R, ru: R, a, b });
      // the last gold piece of the 6 o'clock half ends inside the clasp's end piece, just short of its polished bar
      const y1 = P + (k === N - 1 && N === B.segments6 ? 0.5 : B.goldOver);
      if (k === 0) return slotProfile(L, b);
      return made({ y0: -B.goldOver, y1, up: B.goldUp, down: B.goldDown, rt: GOLD_END, ru: GOLD_HEEL, a, b, nArc: 6 });
    });
  }

  /** A round bar across the band from x0 to x1, centred on [y, z]; grey for the AO materials, or none. */
  function bar(x0, x1, at, r, { segs = 24, grey = null, flat = 1 } = {}) {
    const g = lathe([[[r, 0], [r, x1 - x0]]], { segs, shade: () => grey ?? 1 });
    g.scale(flat, 1, 1).rotateY(Math.PI / 2).translate(x0, at[0], at[1]);
    return grey === null ? plain(g) : g;
  }

  /** A screw's slotted head (or the plain end of its pin) let into a side face at x. */
  function screw(x, side, slot, at) {
    const r = slot === null ? PIN_R : SCREW_R;
    const turn = (g) => g.rotateY(side * Math.PI / 2).translate(x, at[0], at[1]);
    const steel = turn(lathe([[[r, -0.12], [r, 0]], [[r, 0], [r - 0.05, 0.035]], [[r - 0.05, 0.035], [0, 0.035]]], { segs: 28, shade: () => 1 }));
    const dark = [turn(plain(lathe([[[r + 0.07, 0.014], [r - 0.02, 0.014]]], { segs: 28 })))];
    if (slot !== null) {
      const g = new THREE.PlaneGeometry(2 * r - 0.2, 0.2).toNonIndexed();
      g.rotateZ(slot).translate(0, 0, 0.043);
      dark.push(turn(g));
    }
    return { steel, dark };
  }

  /** Marks for the bracelet taken apart (apart.js): what only closes the joint to the next piece, and a side that is dark because the next row stands before it. */
  const joint = (g) => { g.userData.joint = true; return g; }, inner = (g) => { g.userData.inner = true; return g; };
  const SIDE_HAIR = sideHair(HAIR), SIDE_GOLD = { ...sideHair(GOLD_EDGE), n: 3 }, SIDE_BRIGHT = sideBright(EDGE, DOME, { n: 4, rings: 3 });

  /** One normal all over a flat side face that leans by `slope`: on the tapering links the kit's rings do not agree, and a mirror shows it. */
  function evenFace(g, rows, side, slope) {
    const N = g.attributes.normal, w = N.count / rows, l = Math.hypot(1, slope), flat = SIDE_BRIGHT.rings + 2;   // the face's own columns, and the first of the round edge
    for (let i = 0; i < N.count; i++) if (side < 0 ? i % w < flat : i % w >= w - flat) N.setXYZ(i, side / l, -side * slope / l, 0);
  }

  function steelLink(s0, prof, screws, rand) {
    const out = { brushed: [], polished: [], gold: [], dark: [] };
    const ys = prof.map(q => q[0]), lo = Math.min(...ys), hi = Math.max(...ys), gap = 2 * P - (hi - lo);
    const shade = prof.map(([y]) => occl(2 * Math.min(y - lo, hi - y) + gap));
    const at = (y) => rowsAt(bandWidth(s0 + y)), uRef = [P / 2, R, s0 + P / 2];
    for (const i of [0, 2, 4]) {
      const g = piece(prof, shade, (y) => at(y)[i].x0, (y) => at(y)[i].x1, {
        a: i === 0 ? SIDE_BRIGHT : SIDE_HAIR, b: i === 4 ? SIDE_BRIGHT : SIDE_HAIR, crown: 0.015, nTop: 2, uRef,
      });
      g.skin.forEach((one) => evenBow(one, prof.bow));
      // only the bracelet's own two sides are polished; a wall in the hairline between two rows stays dull, or it mirrors a lamp
      out.brushed.push(...g.skin);
      g.polished.forEach((face, end) => {
        const own = (i === 0 && end === 0) || (i === 4 && end === 1), edge = (y) => (end ? at(y)[i].x1 : at(y)[i].x0);
        if (own) evenFace(face, g.G.rows, end ? 1 : -1, (edge(hi) - edge(lo)) / (hi - lo));
        out[own ? 'polished' : 'brushed'].push(own ? face : inner(face));
      });
      if (screws && i !== 2) {
        const side = i === 0 ? -1 : 1, x = (side < 0 ? at(0)[0].x0 : at(0)[4].x1) + side * (domeAt(g.G, side, 0, 0, DOME) + 0.004);
        const s = screw(x, side, side > 0 ? rand() * Math.PI : null, [0, 0]);
        out.polished.push(s.steel); out.dark.push(...s.dark);
      }
    }
    // the sunken gold bridge half way along, between two gold pieces, let into the steel on both sides
    const r = at(P / 2);
    for (const i of [1, 3]) out.gold.push(bar(r[i].x0 - 0.12, r[i].x1 + 0.12, [P / 2, BRIDGE_TOP - BRIDGE_R], BRIDGE_R, { grey: 0.62 }));
    return out;
  }

  function goldLink(prof, first, which = [1, 3]) {
    const out = { brushed: [], polished: [], gold: [], dark: [] };
    const top = B.goldUp;
    // the ends stand in a gap 1.2 wide and 0.9 deep: darker the further down
    const shade = prof.map(([y, z]) => { const end = Math.min(first ? 9 : y + B.goldOver, P + B.goldOver - y); return end > GOLD_END ? 1 : 0.42 + 0.58 * smooth((z - 0.2) / (top - 0.35)); });
    const rows = rowsAt(B.widthClasp);
    for (const i of which) {
      const g = piece(prof, shade, () => rows[i].x0, () => rows[i].x1, { a: SIDE_GOLD, b: SIDE_GOLD, crown: 0.07, nTop: 4, satinUnder: [0, -1] });
      if (prof.bow) for (const one of [...g.skin, ...g.polished]) evenBow(one, prof.bow);
      out.gold.push(...g.skin, ...g.polished); out.brushed.push(...g.under);
    }
    return out;
  }

  /**
   * The bracelet piece by piece, for the watch taken apart (apart.js): [{ half: 0 (12 o'clock) | 1, k, kind: 'steel' | 'slim' | 'slot', loose: it can be taken
   * out to fit a wrist, at: its place in the watch, shape }]. A steel link is its three pieces with the bridges between them, a slim one each side by itself, each
   * about its own pin. Here the links are straight, without the bow their tops are given round the wrist (TRICK above), so those of one width share a shape.
   */
  function linkPieces({ L12, L6 } = solveBand()) {
    const level = (q) => Object.assign(profile(q), { bow: q }), steel = () => level({ y0: -B.steelOver - R, y1: P + B.steelOver + R, up: R, down: R, rt: R, ru: R, a: 0, b: 0 });
    const slim = () => level({ y0: -B.goldOver, y1: P + B.goldOver, up: B.goldUp, down: B.goldDown, rt: GOLD_END, ru: GOLD_HEEL, a: 0, b: 0, nArc: 6 });
    const shapes = new Map(), out = [], one = (key, make) => { if (!shapes.has(key)) shapes.set(key, make); return key; };
    for (const [half, L] of [L12, L6].entries()) {
      const N = L.pins.length - 1, turn = new THREE.Matrix4().makeRotationZ(half * Math.PI);
      for (let k = 0; k < N; k++) {
        const at = turn.clone().multiply(new THREE.Matrix4().makeTranslation(0, L.pins[k][0], L.pins[k][1])).multiply(new THREE.Matrix4().makeRotationX(L.heading[k]));
        if (metalOf(k) === 'steel') {
          const loose = k > N - 1 - 2 * SCREWS[half], s = L.s[k];
          out.push({ half, k, kind: 'steel', loose, at, shape: one(`steel ${bandWidth(s).toFixed(2)} ${bandWidth(s + P).toFixed(2)} ${loose}`, () => steelLink(s, steel(), loose, rng(284013))) });
          continue;
        }
        const kind = k ? 'slim' : 'slot', shape = one(kind, () => goldLink(k ? slim() : slotProfile(L12, 0), !k, [3]));
        for (const side of [-1, 1]) out.push({ half, k, kind, side, loose: false, at: at.clone().multiply(new THREE.Matrix4().makeTranslation(side * B.goldX, 0, 0)), shape });
      }
    }
    /** One of the shapes, by finish, lit as a piece that lies free: the dark of the joints it stands in round the wrist is all but gone. */
    const made = (key) => {
      const g = shapes.get(key)(), across = key === 'slim' || key === 'slot' ? -B.goldX : 0;
      for (const list of Object.values(g)) for (const o of list) { if (across) o.translate(across, 0, 0); const c = o.getAttribute('color'); if (c) for (let i = 0; i < c.array.length; i++) c.array[i] = 1 - 0.35 * (1 - c.array[i]); }
      return g;
    };
    return { list: out, made };
  }

  function buildBracelet({ M, report, steel: metals, model, trim, coat = () => null }) {
    const { L12, L6, failures, summary } = solveBand();
    if (report) {
      report.bracelet = summary;
      if (!Array.isArray(report.warnings)) report.warnings = [];
    }
    const fail = (text) => { failures.push(text); };   // summary.failures is this list: the loop check in node reads it
    const group = new THREE.Group();
    group.name = 'bracelet';
    const mats = { brushed: metals ? metals.band : null, polished: metals ? metals.sides : null, gold: trim ? trim(model).polishedAO : null, dark: M.dark };   // the loop check runs without materials
    const plate = coat(model);
    if (plate) for (const f of ['brushed', 'polished']) mats[f] = plate(mats[f]);
    const rand = rng(284013), count = {}, bands = [];
    let clearance = Infinity;

    [[L12, 0, '12 o\'clock half'], [L6, Math.PI, '6 o\'clock half']].forEach(([L, turn, name], h) => {
      const N = L.pins.length - 1, profs = profiles(L), parts = { brushed: [], polished: [], gold: [], dark: [] };
      const place = (g, k) => g.rotateX(L.heading[k]).translate(0, L.pins[k][0], L.pins[k][1]);
      for (let k = 0; k < N; k++) {
        const steel = metalOf(k) === 'steel';
        const g = steel ? steelLink(L.s[k], profs[k], k > N - 1 - 2 * SCREWS[h], rand) : goldLink(profs[k], k === 0);
        // the dark bar that shuts the steel joint (or the one at the case) in the middle of this gold piece, right across
        if (!steel && k < N - 1) {
          const w = bandWidth(L.s[k] + P / 2) / 2 - 0.22;
          g.dark.push(joint(bar(-w, w, [P / 2, 0], BAR[0], { segs: 12 })));
        }
        for (const f of Object.keys(parts)) for (const one of g[f]) parts[f].push(place(one, k));
      }
      // no steel piece may touch the next, nor a gold one: the polygons swept above, in the pose they are drawn in
      const placed = profs.map((q, k) => placeLink(L, k, q));
      for (let k = 0; k + 2 < N; k++) {
        const gap = polyGap(placed[k], placed[k + 2]);
        clearance = Math.min(clearance, gap);
        if (gap < 0.08) fail(`${name}: ${gap > 0 ? `only ${gap.toFixed(3)} mm` : 'no room'} between pieces ${k} and ${k + 2}`);
      }
      // the kit's smooth-band check, the steel as one kind of row and the gold as the other; the gold is 0.15 lower by design
      const band = checkBand(L, {
        outer: placed.filter((_, k) => metalOf(k) === 'steel'), centre: placed.filter((_, k) => metalOf(k) === 'gold'),
        thickness: 2 * R, from: 1.0, to: N - 1, limits: { mismatch: 0.04 + (R - B.goldUp) / (2 * R) },
      });
      for (const f of band.failures) fail(`${name}: ${f}`);
      bands.push({ ripple: band.ripple, step: band.step, mismatch: band.mismatch });

      const half = new THREE.Group();
      half.name = `bracelet, ${name}`;
      half.rotation.z = turn;
      for (const f of Object.keys(parts)) {
        const geo = merge(parts[f]);
        if (!geo) { fail(`${name}: the ${f} pieces could not be merged into one geometry`); continue; }
        count[f] = (count[f] || 0) + Math.round(tris(geo));
        const mesh = new THREE.Mesh(geo, mats[f]);
        mesh.name = { brushed: 'satin steel', polished: 'polished steel', gold: 'slim rows', dark: 'dark fillers' }[f];
        mesh.castShadow = mesh.receiveShadow = f !== 'dark';
        half.add(mesh);
      }
      group.add(half);
    });

    if (report) {
      Object.assign(report.bracelet, {
        clearance: +clearance.toFixed(3), band: bands, follow: FOLLOW,
        triangles: Object.values(count).reduce((s, v) => s + v, 0), trianglesByFinish: count,
      });
      report.warnings.push(...failures.map(f => `bracelet: ${f}`));
    }
    /** For the watch taken apart (apart.js): linkPieces(), each with its shapes and the materials they wear here, [[geometry, material], ...]. */
    const apart = () => {
      const { list, made } = linkPieces({ L12, L6 }), worn = new Map();
      for (const { shape } of list) if (!worn.has(shape)) worn.set(shape, Object.entries(made(shape)).flatMap(([f, all]) => all.map((g) => [g, mats[f]])));
      return list.map((l) => ({ ...l, shapes: worn.get(l.shape) }));
    };
    return { group, loops: [L12, L6], apart };
  }

  return { BRACELET, buildBracelet, linkPieces };
};
