// The folding clasp with Tudor's "T-fit" adjustment, closed: one rigid body under the wrist, between the last pins of the
// two halves of the bracelet. It is off centre, because the halves have 8 and 6 links; it is level, because the loop was
// solved so (band.js).
//
// Read off the maker's own pictures, one of it closed and straight on (28.9 px to the mm), one of it open. From its
// 6 o'clock end:
//   the end piece   satin, 4.36 long on the 40 (its figures here, the others' in their dims.js), taking in the last two gold pieces; a fine joint runs 1.06 in from each side
//   the bar         polished, 9.1 wide, standing across the middle
//   the shield      Tudor's, gold (steel on the all-steel watches), raised on a polished plate between two satin blocks, its point to the cover
//   the lip         a short polished bar with a notch the shield's point drops into: the end of the safety catch
//   the cover       26.3 long: a polished plate between two satin strips, tall polished side walls
// Under it the two blades with their hinge, as the open picture shows them. The wider blade is engraved with the shield,
// TUDOR and GENEVE on its OUTER face, which lies against the cover when the clasp is shut: it cannot be seen here and is
// not drawn. The inner faces carry no wording in any picture found.
//
// Drawn in the clasp's own frame: x across, y along the bracelet as in the watch, and o outward from the line through the
// two last pins. The outside faces -Z, so the whole is turned half a turn about Y and set down at claspZ.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, bevelPlate, gridGeo, insetPoly, lathe, merge, roundPoly } from '../../kit/geo.js';
import { piece, sideBright, sideHair, smooth } from '../../kit/link.js';
import band from './band.js';
import { CLASP_HALF, shield, windows } from './emblem.js';

/** The part file for one size of the Royal (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { own } = size, { BAND, solveBand } = size.part(band);

  /** mm. s-lengths were read from the closed clasp's 6 o'clock end, which lies at y0. */
  const CLASP = own('clasp', 'CLASP', {
    y0: -21.75, y1: 14.65,    // [R] 36.4 long
    half: 8.95,               // [R] 17.9 wide
    strip: 4.54,              // [R] half the polished middle, 9.1
    wall: 1.06,               // [R] the side walls, and the fine joint on the end piece
    end: 1.3,                 // [E] outer face above the pins' line at the two ends...
    bow: 2.6,                 // [R] ...and this much more in the middle: 16 degrees of slope at each end, as the links have there
    deep: 3.3,                // [E] height of the side walls
    roof: 0.55,               // [E] thickness of the cover over the blades
    endLen: 4.36,             // [R]
    tongue: 2.3,              // [R] the steel between the two slim rows runs in to here...
    tongueFinish: 'brushed',  // [R] ...satin, or polished on the smaller sizes
    under: 2.6,               // [E] what is seen down the gaps starts here
    bar: [2.45, 5.17],        // [R]
    plate: [5.77, 9.28],      // [R]
    block: [4.39, 9.74],      // [R] the satin blocks beside bar and plate
    lip: [9.6, 11.6],         // [R]
    cover: 10.1,              // [R]
    shieldMid: 8.75,          // [R]
    shieldH: 3.79,            // [R] its width is 0.81 of this
  });

  /** [E] The parts under the cover, off the picture of the open clasp: y along the clasp, l and w half lengths and widths. */
  const INSIDE = own('clasp', 'INSIDE', {
    slide: 11.45,             // the T-fit's slide starts here
    hinge: 10.3, pin: 5.75,   // the hinge, and half the length of its pin
    tip: -18.2,               // free end of the wide blade
    oval: { y: -12.6, l: 4.3, w: 3.3, p: 2 }, fork: { y: 7.3, l: 1.7, w: 3.0, p: 4 },   // its two windows
    wide: [4.9, 0.35, 0.4],   // half its width, and how much wider it is at the free end and at the hinge
    walk: [-7.2, 5.4],        // its plain part between the windows
    narrow: [-9, 4.1],        // the narrow blade: its start and half its width
  });

  const C = CLASP, MID = (C.y0 + C.y1) / 2, HALF = (C.y1 - C.y0) / 2;
  const outer = (y) => C.end + C.bow * (1 - ((y - MID) / HALF) ** 2);
  const slope = (y) => Math.atan(-2 * C.bow * (y - MID) / (HALF * HALF));
  const at = (s) => C.y0 + s;
  const HAIR = sideHair(0.05), SHUT = sideHair(0.008), WALL = sideBright(0.22, 0, { n: 4, rings: 1 }), SOFT = sideHair(0.12);
  const tris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;

  /** Side profile [y, o], anticlockwise seen from +X, between two curves top(y) and low(y). */
  function profile(y0, y1, top, low, { r = 0.18, rLow = 0.1, step = 1.3, stations = null } = {}) {
    // one station just past each rounded corner, then an even walk: the curve is left whole, so it shades as a curve
    const walk = (c) => {
      if (stations) return stations;
      const a = y0 + 2.2 * c, b = y1 - 2.2 * c, m = Math.max(1, Math.ceil((b - a) / step));
      return [y0, ...Array.from({ length: m + 1 }, (_, i) => a + (b - a) * i / m), y1];
    };
    const run = (c, f) => walk(c).map((y, i, all) => [y, f(y), i === 0 || i === all.length - 1 ? c : 0]);
    const poly = roundPoly([...run(rLow, low), ...run(r, top).reverse()], 0, 4), out = [];
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length], h = Math.abs(q[1] - p[1]);
      out.push(p);
      if (h > 0.3 && h > Math.abs(q[0] - p[0])) for (const f of [0.05 / h, 0.5, 1 - 0.05 / h]) out.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]);
    });
    return out;
  }

  /** Grey of each profile point: light on top, dark down the ends, `under` on the wrist side. */
  function greys(prof, top, low, under, deep = 0.4) {
    return prof.map(([y, o]) => {
      const t = (o - low(y)) / Math.max(0.01, top(y) - low(y));
      return t < 0.04 ? under : deep + (1 - deep) * smooth((t - 0.45) / 0.5);
    });
  }

  /**
   * The flat side face of a swept piece, cut into triangles properly. The kit fans a side out from its middle point, and
   * the middle of a long thin bent piece lies outside it: the fan then folds over itself and shows as a dark star.
   */
  function sideFace(G, side, rings, grey) {
    const j = side < 0 ? rings + 1 : G.m - 2 - rings, ring = [], P = [], N = [], U = [], K = [];
    for (let i = 0; i < G.n; i++) { const o = (i * G.m + j) * 3; ring.push(new THREE.Vector3(G.P[o], G.P[o + 1], G.P[o + 2])); }
    const flat = ring.map(v => new THREE.Vector2(v.y, v.z));
    for (const t of THREE.ShapeUtils.triangulateShape(flat, [])) {
      const [a, b, c] = t.map(i => ring[i]), turn = (b.y - a.y) * (c.z - a.z) - (b.z - a.z) * (c.y - a.y);
      for (const v of turn * side > 0 ? [a, b, c] : [a, c, b]) { P.push(v.x, v.y, v.z); N.push(side, 0, 0); U.push(v.y / BRUSH_TILE, v.z / BRUSH_TILE); K.push(grey, grey, grey); }
    }
    const g = new THREE.BufferGeometry();
    for (const [name, list, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', K, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
    g.setIndex(Array.from({ length: P.length / 3 }, (_, i) => i));
    return g;
  }

  async function buildClasp({ M, report, steel, model, trim, coat }) {
    const group = new THREE.Group();
    group.name = 'clasp';
    const metal = trim(model);
    const filled = (apart = false) => {
    const parts = { brushed: [], polished: [], sides: [], bright: [], gold: [], groove: [], dark: [] };
    /** All that was made since the last call is of this piece of the clasp: for the watch taken apart (apart.js). */
    const is = (piece) => { for (const list of Object.values(parts)) for (const g of list) g.userData.piece ??= piece; };

    /** A piece between x0 and x1 (numbers or functions of y); finish of its skin; which of its sides are the clasp's own. */
    function add(finish, x0, x1, prof, shade, { a = HAIR, b = HAIR, crown = 0, nTop = 2, u = 0 } = {}) {   // a polished piece is satin inside
      const f = (v) => (typeof v === 'function' ? v : () => v);
      const g = piece(prof, shade, f(x0), f(x1), { a, b, crown, nTop, uRef: [MID, C.end + C.bow, u], satinUnder: finish === 'polished' ? [0, -1] : null });
      parts[finish].push(...g.skin);
      parts.brushed.push(...g.under);
      [a, b].forEach((e, end) => { const f = sideFace(g.G, end ? 1 : -1, e.rings, e.bright ? 0.95 : 0.3); f.userData.inner = !e.bright; parts[e.bright ? 'sides' : finish].push(f); });
      return g;
    }
    /** The same piece on both sides of the clasp: x from the inner edge to the outer one. */
    function pair(finish, x0, x1, prof, shade, own = false, opt = {}) {
      add(finish, x0, x1, prof, shade, { ...opt, a: opt.a || HAIR, b: own ? WALL : opt.b || HAIR });
      const minus = (v) => (typeof v === 'function' ? (y) => -v(y) : -v);
      add(finish, minus(x1), minus(x0), prof, shade, { ...opt, a: own ? WALL : opt.b || HAIR, b: opt.a || HAIR });
    }
    const down = (d) => (y) => outer(y) - d, face = down(0), foot = down(C.deep);
    const G = BAND.goldX + BAND.goldW / 2 + BAND.rowGap, IN = BAND.goldX - BAND.goldW / 2 - BAND.rowGap;

    // --- end piece: two walls, two blocks inside them, and the steel between the two gold pieces that run into it ---
    {
      const y0 = C.y0, y1 = at(C.endLen), low = down(3.05), p = profile(y0, y1, face, low, { r: 0.4, rLow: 0.3 }), g = greys(p, face, low, 0.9);
      pair('brushed', C.half - C.wall, C.half, p, g, true);
      pair('brushed', G, C.half - C.wall - 0.035, p, g);
      const q = profile(y0, at(C.tongue), face, low, { r: 0.4, rLow: 0.3 });
      add(C.tongueFinish, -IN, IN, q, greys(q, face, low, 0.9));
      is('end piece');
    }
    // --- the two satin blocks beside the shield, and the cover's strips: a wall with a thin roof run up to the middle.
    // The two overlap by 0.3 and share one top curve, so no joint shows between them; only the end piece has one. ---
    for (const [y0, y1, r] of [[at(C.block[0]), at(C.block[1]), 0.14], [at(C.cover), C.y1, 0.2]]) {
      const p = profile(y0, y1, face, foot, { r, rLow: 0.25 }), low = down(C.roof + 0.6), q = profile(y0, y1, face, low, { r });
      pair('brushed', C.half - C.wall, C.half, p, greys(p, face, foot, 0.95), true, { a: SHUT });
      pair('brushed', C.strip + 0.05, C.half - C.wall + 0.3, q, greys(q, face, low, 0.35), false, { b: SHUT });
      is(y1 === C.y1 ? 'cover' : 'catch');
    }
    // --- the polished middle: bar, shield plate, and the cover's long plate, sunk at the lip and proud further on ---
    {
      const bar = (y) => outer(y) + 0.14, low = down(1.6);
      const p = profile(at(C.bar[0]), at(C.bar[1]), bar, low, { r: 0.22, step: 0.7 });
      add('polished', -C.strip, C.strip, p, greys(p, bar, low, 0.4), { a: SOFT, b: SOFT, nTop: 6, crown: 0.06 });
      const plate = (y) => outer(y) + 0.02, q = profile(at(C.plate[0]), at(C.plate[1]), plate, low, { r: 0.14, step: 0.7 });
      add('polished', -C.strip, C.strip, q, greys(q, plate, low, 0.4), { a: SOFT, b: SOFT, nTop: 6, crown: 0.06 });
      is('catch');
      const long = (y) => outer(y) - 0.3 + 0.42 * smooth((y - at(C.lip[1])) / 5.5), roof = down(C.roof);
      const w = profile(at(C.lip[1] - 0.5), C.y1 - 0.02, long, roof, { r: 0.12 });
      // the lip throws its shadow on the start of the plate
      const shade = greys(w, long, roof, 0.55).map((v, i) => v * (0.45 + 0.55 * smooth((w[i][0] - at(C.lip[1]) + 0.1) / 0.9)));
      add('polished', -C.strip, C.strip, w, shade, { a: SOFT, b: SOFT, nTop: 6, crown: 0.1 });
      is('cover');
    }
    // --- what is seen down the gaps, and between the blocks and the cover ---
    {
      const top = down(0.75), low = down(2.9), p = profile(at(C.under), at(C.lip[1] + 1.4), top, low, { r: 0.1 });
      add('brushed', -C.half + C.wall + 0.03, C.half - C.wall - 0.03, p, p.map(([y, o]) => (o > top(y) - 0.3 ? (apart ? 0.8 : 0.3) : 0.8)));
      is('end piece');
      // the T-fit's slide, which carries the 12 o'clock half's last pin under the open end of the cover
      const st = down(C.roof + 0.65), sl = () => -1.25, q = profile(INSIDE.slide, C.y1 - 0.12, st, sl, { r: 0.12, rLow: 0.3 }), g = greys(q, st, sl, 0.8);
      pair('brushed', G, C.half - C.wall - 0.05, q, g);
      add('brushed', -IN, IN, q, g);
      is('slide');
    }

    // --- the gold shield on its plate, and the lip with the notch for its point ---
    const setDown = (g, s, lift) => { const y = at(s); return g.rotateX(slope(y)).translate(0, y, outer(y) + lift); };
    {
      const opt = { half: CLASP_HALF, n: 10 }, flip = (pts) => pts.map(([x, y]) => [-x, -y]);   // its top is towards 6 o'clock
      const plate = flip(shield(C.shieldH, 0, 0, opt)), top = 0.3;
      parts.gold.push(setDown(bevelPlate(plate, 0, top, 0.13), C.shieldMid, 0.02));
      for (const w of windows(C.shieldH, 0, 0, opt)) {
        const o = flip(w), i = insetPoly(o, 0.12), P = [];
        o.forEach((p, k) => { const n = (k + 1) % o.length, z = top + 0.006; P.push(...o[k], z, ...o[n], z, ...i[n], z, ...o[k], z, ...i[n], z, ...i[k], z); });
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(P.filter((_, k) => k % 3 !== 2), 2));
        g.computeVertexNormals();
        parts.groove.push(setDown(g, C.shieldMid, 0.02));
      }
      const mid = (C.lip[0] + C.lip[1]) / 2, len = C.lip[1] - C.lip[0], dy = C.shieldMid - mid, base = -len / 2;
      const cut = insetPoly(plate, -0.17).map(([x, y]) => [x, y + dy]), n = cut.length, notch = [];
      cut.forEach((p, k) => {
        const q = cut[(k + 1) % n], cross = (p[1] - base) * (q[1] - base) < 0;
        if (p[1] > base) notch.push(p);
        if (cross) { const t = (base - p[1]) / (q[1] - p[1]); notch.push([p[0] + (q[0] - p[0]) * t, base]); }
      });
      notch.sort((p, q) => p[0] - q[0]);
      const S = C.strip, lip = [[-S, base], ...notch, [S, base], [S, -base], [-S, -base]];
      parts.bright.push(setDown(bevelPlate(lip, -0.55, 0.1, 0.09), mid, 0));
      is('catch');
      parts.dark.push(setDown(bevelPlate(notch, -0.6, -0.42, 0), mid, 0));
      is('');          // it only closes the notch
    }

    // --- the blades and their hinge, seen from the wrist's side ---
    {
      const { hinge: HINGE, oval, fork, wide: [W0, W1, W2] } = INSIDE, stations = [INSIDE.tip];
      for (const o of [oval, fork]) for (let k = 0; k <= 14; k++) stations.push(o.y - o.l * Math.cos(Math.PI * k / 14));
      for (let y = INSIDE.walk[0]; y < INSIDE.walk[1]; y += 1.2) stations.push(y);
      stations.push(HINGE);
      stations.sort((p, q) => p - q);
      const win = (y) => Math.max(0, ...[oval, fork].map(o => { const t = Math.abs((y - o.y) / o.l); return t < 1 ? o.w * (1 - t ** o.p) ** (1 / o.p) : 0; }));
      const wide = (y) => W0 + W1 * smooth((-7 - y) / 3) + W2 * smooth((y - 2) / 5);
      const top = down(3.0), low = down(3.65), p = profile(0, 0, top, low, { stations, r: 0.1, rLow: 0.12 });
      // The kit closes a side with a fan to one middle point, which would stretch across the windows: the two halves meet
      // without that face, and each window gets a wall that follows its edge.
      const grey = p.map(() => 0.95), f = (y) => win(y) || -0.05;   // (the two overlap a little, so no seam shows)
      for (const side of [1, -1]) {
        const g = side > 0 ? piece(p, grey, f, wide, { a: SHUT, b: WALL, nTop: 1, uRef: [MID, C.end + C.bow, 0] })
          : piece(p, grey, (y) => -wide(y), (y) => -f(y), { a: WALL, b: SHUT, nTop: 1, uRef: [MID, C.end + C.bow, 0] });
        parts.brushed.push(...g.skin);
        parts.sides.push(sideFace(g.G, side, WALL.rings, 0.8));
        for (const o of [oval, fork]) {
          const n = 36, at2 = (j) => o.y - o.l * Math.cos(Math.PI * j / n);
          parts.sides.push(gridGeo(2, n + 1, (i, j, out) => { const y = at2(j); out[0] = side * win(y); out[1] = y; out[2] = i ? top(y) - 0.02 : low(y) + 0.02; },
            (i, j, out) => { out[0] = at2(j) / 9; out[1] = i * 0.07; }, { flip: side < 0, color: (i, j, out) => { out[0] = out[1] = out[2] = 0.6; } }));
        }
      }
      is('outer blade');
      const t2 = down(1.8), l2 = down(2.6), q = profile(INSIDE.narrow[0], HINGE, t2, l2, { r: 0.1 });
      add('brushed', -INSIDE.narrow[1], INSIDE.narrow[1], q, q.map(() => 0.6), { nTop: 1 });
      const L = INSIDE.pin, r = 0.8, oH = outer(HINGE) - 3.05;
      const pin = lathe([[[r, -L], [r, L]], [[r, L], [r * 0.8, L + 0.28], [r * 0.4, L + 0.42], [0, L + 0.46]], [[0, -L - 0.46], [r * 0.4, -L - 0.42], [r * 0.8, -L - 0.28], [r, -L]]], { segs: 28, shade: () => 0.95 });
      parts.sides.push(pin.rotateY(Math.PI / 2).translate(0, HINGE + 0.35, oH));
      is('inner blade');
    }
    // --- pins in the polished sides: one near each end of the catch ---
    for (const [y, d] of [[at(1.55), 1.5], [at(C.cover + 1.6), 1.05]]) for (const side of [-1, 1]) {
      const x = side * (C.half + 0.022), turn = (g) => g.rotateY(side * Math.PI / 2).translate(x, y, outer(y) - d);
      parts.sides.push(turn(lathe([[[0.36, 0], [0.32, 0.03]], [[0.32, 0.03], [0, 0.03]]], { segs: 24, shade: () => 1 })));
      parts.dark.push(turn(lathe([[[0.45, 0.012], [0.35, 0.012]]], { segs: 24 }).toNonIndexed()));
      is(d === 1.5 ? 'end piece' : 'cover');
    }
    // the pins the two halves of the bracelet hang on, which nobody sees while it is together [E]
    if (apart) for (const [y, piece] of [[MID - (BAND.head + BAND.head6) / 2, 'end piece'], [MID + (BAND.head + BAND.head6) / 2, 'slide']]) {
      const half = C.half - C.wall - 0.1; parts.sides.push(lathe([[[0.45, -half], [0.45, half]]], { segs: 20, shade: () => 1 }).rotateY(Math.PI / 2).translate(0, y, 0)); is(piece);
    }
    return parts;
    };
    const parts = filled();

    const mats = { brushed: steel.band, polished: steel.cover, sides: steel.sides, bright: steel.round, gold: metal.satin, groove: metal.groove, dark: M.dark };
    const plate = coat(model);
    if (plate) for (const f of ['brushed', 'polished', 'sides', 'bright']) mats[f] = plate(mats[f]);
    const names = { brushed: 'satin steel', polished: 'polished steel', sides: 'polished sides', bright: 'safety catch', gold: 'shield', groove: 'engraved lines of the shield', dark: 'gaps' };
    const inner = new THREE.Group();
    let total = 0;
    for (const f of Object.keys(parts)) {
      const list = f === 'dark' ? parts.dark.map(g => { const o = g.index ? g.toNonIndexed() : g; o.deleteAttribute('color'); return o; }) : parts[f];
      const geo = merge(list);
      if (!geo) { if (report) report.warnings.push(`clasp: the ${f} pieces could not be merged into one geometry`); continue; }
      total += Math.round(tris(geo));
      const mesh = new THREE.Mesh(geo, mats[f]);
      mesh.name = names[f];
      mesh.castShadow = f === 'brushed';
      mesh.receiveShadow = f === 'brushed';   // on a mirror a shadow's edge shows as a row of steps
      inner.add(mesh);
    }
    inner.rotation.y = Math.PI;
    // drawn with its middle at MID, which goes half way between the two last pins
    inner.position.set(0, (BAND.head - BAND.head6) / 2 - MID, solveBand().claspZ);
    group.add(inner);
    if (report) report.clasp = { triangles: total, length: +(C.y1 - C.y0).toFixed(1), width: C.half * 2 };
    /** For the watch taken apart (apart.js): the clasp's shapes made anew, each marked with its piece (userData.piece; '' for what only closes a gap), with the material it wears here. */
    const apart = () => { inner.updateMatrix(); return { at: inner.matrix.clone(), y0: C.y0, shapes: Object.entries(filled(true)).flatMap(([f, list]) => list.map((g) => [g, mats[f]])) }; };
    return { group, apart };
  }

  return { CLASP, buildClasp };
};
