// The Constellation's folding clasp, closed as on the wrist: a brushed plate with a polished crescent at each end and the engraved omega
// over OMEGA, two polished pushers in its sides, an end piece at each end (bracelet.js gives their shape), and inside it the polished
// frame with two windows, in which the two blades lie folded: a short one hinged at each end of the frame.
//
// Which way round [R]: Monochrome's photograph of the closed 29 from behind, crown up, shows the feet of the letters towards the 12 o'clock
// half. The plate is fixed to that half's end piece; a dot in the side of each marks the spring bar of the comfort setting between them.
// The frame's end with the two small release buttons lies on the 6 o'clock side, under the second link.
//
// Everything is built in a frame of its own: x as on the watch, s along the band from the clasp's middle, towards the 6 o'clock half, n out
// of the band. Plate, end pieces and pins lie on one arc (band.js's claspTilt); the frame lies on a rounder one inside it, searched so that
// it clears the links it runs under.
//
// Measured [R] on the flat picture of 131.10.28.60.05.001 (54.9 px/mm): the plate, crescents, letters, pushers. The frame, the blades and
// the block are read by eye off the pictures of the open clasp, so good to about half a millimetre; their wrist side is in no picture, and
// is plain here [E]. Left out because nothing of it can be seen closed: the stud, the S and L beside the release buttons, the blade's number.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, DEG, gridGeo, merge, xform } from '../../kit/geo.js';
import { mmCanvas } from '../../kit/type.js';
import band from './band.js';
import bracelet from './bracelet.js';
import { OMEGA, scaled, wordmark, fillShapes } from './letters.js';
import { copyOf, fit } from './finish.js';

const mix = (a, b, t) => a + (b - a) * t;
const value = (v, s) => (typeof v === 'function' ? v(s) : v);

/** The part file for one size (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { own } = size, { BAND, solveBand } = size.part(band), { JOINT, endPiece } = size.part(bracelet);
  const fig = (name, v) => own('clasp', name, v);
  const PLATE = BAND.plate / 2 - 0.03;                             // half its length
  const WIDE = BAND.widths.at(-1) / 2 - fig('NARROW', 0.07);       // [R] half its width, 13.26
  const BEVEL = 0.38, CRESCENT = 0.67, DROP = Math.tan(24 * DEG);  // [R] the side bevel, how far a crescent reaches in; [E] how steeply it falls
  const SKIRT = JOINT.down, WALL = 1.1;                            // the plate's sides reach as deep as the links; how thick they are [E]
  const SIGN = { w: 2.31, h: 2.02, at: 0.31 }, WORD = { w: 8.4, h: 1.68, at: -1.79 };     // [R] sizes, and where their feet stand
  const PUSH = { s: -0.55, half: 2.15, out: 1.1, n: -0.05, up: 0.78 };                     // [R] where, half its length, how far it stands out, half its height
  const FRAME = { half: 17, wide: WIDE - 0.5, thick: 1.0, rail: 3.1, mid: 2.65, end: 1.5 };    // [R, by eye]
  const BLOCK = 3.8;                                               // [R] half the width of the end piece's block
  const JOIN = 12 * DEG;

  /** An arc through the clasp: s along it, n off it. top: its height in the middle. */
  const arcMap = (R, top) => ([x, s, n]) => { const f = s / R; return [x, (R + n) * Math.sin(f), (R + n) * Math.cos(f) - R + top]; };

  const put = (P, map) => { const [x, y, z] = map(P); return [x, y, z]; };
  const grey = (v) => (i, j, o) => { o[0] = o[1] = o[2] = value(v, i); };

  /**
   * A bar bent along the arc: a rounded rectangle x0..x1 by n0..n1 (numbers or functions of s) carried from s0 to s1, its ends rounded in
   * by `cap` and closed. grain: which way the brushing runs, 'long' or 'across'.
   */
  function bar(map, { x, n, s: [s0, s1], r = 0.12, cap = 0.1, step = 1, grain = 'long', shade = 1 }) {
    const M = 4, st = [];
    for (let i = 0; i <= 4; i++) { const a = i / 4 * Math.PI / 2; st.push([s0 + cap * (1 - Math.sin(a)), cap * (1 - Math.cos(a))]); }
    st.reverse(); st.forEach((v) => { v[1] = cap - v[1]; });
    const ends = Array.from({ length: 5 }, (_, i) => { const a = i / 4 * Math.PI / 2; return [cap * (1 - Math.sin(a)), cap * (1 - Math.cos(a))]; });     // [in from the end, inset]
    const list = [[s0, cap, true], ...ends.slice().reverse().map(([a, b]) => [s0 + a, b]).sort((p, q) => p[0] - q[0])];
    const k = Math.max(1, Math.ceil((s1 - s0 - 2 * cap) / step));
    for (let i = 1; i < k; i++) list.push([mix(s0 + cap, s1 - cap, i / k), 0]);
    list.push(...ends.map(([a, b]) => [s1 - a, b]).sort((p, q) => p[0] - q[0]), [s1, cap, true]);
    const ring = 4 * (M + 1);
    const at = (i, j) => {
      const [s, q, shut] = list[i], x0 = value(x[0], s), x1 = value(x[1], s), n0 = value(n[0], s), n1 = value(n[1], s);
      if (shut) return [(x0 + x1) / 2, s, (n0 + n1) / 2];
      const a = (x1 - x0) / 2 - q, b = (n1 - n0) / 2 - q, c = Math.min(r, a * 0.98, b * 0.98), side = Math.floor(j / (M + 1)), f = (side + (j % (M + 1)) / M) * Math.PI / 2;
      const cx = [1, -1, -1, 1][side] * (a - c), cn = [1, 1, -1, -1][side] * (b - c);
      return [(x0 + x1) / 2 + cx + c * Math.cos(f), s, (n0 + n1) / 2 + cn + c * Math.sin(f)];
    };
    const round = Array.from({ length: ring + 1 }, (_, j) => { const [a, , b] = at(4, j % ring), [c, , d] = at(4, (j + ring - 1) % ring); return j ? Math.hypot(a - c, b - d) : 0; });
    for (let j = 1; j <= ring; j++) round[j] += round[j - 1];
    return gridGeo(list.length, ring, (i, j, o) => { [o[0], o[1], o[2]] = put(at(i, j), map); },
      (i, j, o) => { const a = list[i][0] / BRUSH_TILE, b = round[j] / BRUSH_TILE; [o[0], o[1]] = grain === 'long' ? [a, b] : [b, a]; }, { closedJ: true, color: grey(shade) });
  }

  /** A sheet over a grid: at(i, j) in x, s, n. The grain runs with x ('across') or with s ('long'). */
  const sheet = (map, ni, nj, at, { flip = false, grain = 'across', shade = 1 } = {}) => gridGeo(ni, nj, (i, j, o) => { [o[0], o[1], o[2]] = put(at(i, j), map); },
    (i, j, o) => { const p = at(i, j); [o[0], o[1]] = grain === 'across' ? [p[0] / BRUSH_TILE, p[1] / BRUSH_TILE] : [p[1] / BRUSH_TILE, (p[0] + p[2]) / BRUSH_TILE]; }, { flip, color: grey(shade) });

  /** A flat disc facing along x, on the plate's or an end piece's side. */
  const dot = (map, x, s, n, r, shade) => { const side = Math.sign(x); return sheet(map, 3, 25, (i, j) => { const a = 2 * Math.PI * j / 24; return [x + side * 0.02, s + i / 2 * r * Math.cos(a), n + i / 2 * r * Math.sin(a)]; }, { flip: side < 0, shade }); };

  function plate(map) {
    const up = JOINT.up, X = WIDE - BEVEL, low = up - BEVEL * 0.85, satin = [], polished = [], N = 24, S = 20;
    const line = (x) => PLATE - CRESCENT * (1 - (x / X) ** 2);         // where a crescent begins
    const top = (x, s) => up - Math.max(0, Math.abs(s) - line(x)) * DROP;
    satin.push(sheet(map, N + 1, S + 1, (i, j) => { const x = mix(-X, X, i / N); return [x, mix(-line(x), line(x), j / S), up]; }));
    for (const e of [-1, 1]) {
      polished.push(sheet(map, N + 1, 5, (i, j) => { const x = mix(-X, X, i / N), s = mix(line(x), PLATE, j / 4); return [x, e * s, top(x, s)]; }, { flip: e < 0 }));
      // the end faces: from the crescent's edge down to the wall's foot
      const foot = (x) => (Math.abs(x) > WIDE - 0.01 ? -SKIRT + 0.22 : Math.abs(x) >= WIDE - WALL - 1e-6 ? -SKIRT : -0.4), xs = [-WIDE, -WIDE + 0.22, -X, -WIDE + WALL, -WIDE + WALL + 0.01];
      for (let i = 1; i < 16; i++) xs.push(mix(-WIDE + WALL, WIDE - WALL, i / 16));
      xs.push(WIDE - WALL - 0.01, WIDE - WALL, X, WIDE - 0.22, WIDE);
      satin.push(sheet(map, xs.length, 2, (i, j) => { const x = xs[i]; return [x, e * PLATE, j ? foot(x) : Math.abs(x) > X ? mix(up, low, (Math.abs(x) - X) / BEVEL) : top(x, PLATE)]; }, { flip: e < 0, shade: 0.75 }));
      // bevel, side, foot and inner wall of each long side
      const w = (a) => e * a, along = (j) => mix(-PLATE, PLATE, j / S);
      polished.push(sheet(map, 2, S + 1, (i, j) => [i ? w(WIDE) : w(X), along(j), i ? low : up], { flip: e < 0, grain: 'long' }));
      satin.push(sheet(map, 2, S + 1, (i, j) => [w(WIDE), along(j), i ? -SKIRT + 0.22 : low], { flip: e < 0, grain: 'long' }));
      polished.push(sheet(map, 2, S + 1, (i, j) => [i ? w(WIDE - 0.22) : w(WIDE), along(j), i ? -SKIRT : -SKIRT + 0.22], { flip: e < 0, grain: 'long' }));
      satin.push(sheet(map, 2, S + 1, (i, j) => [i ? w(WIDE - WALL) : w(WIDE - 0.22), along(j), -SKIRT], { flip: e < 0, grain: 'long', shade: 0.8 }));
      satin.push(sheet(map, 2, S + 1, (i, j) => [w(WIDE - WALL), along(j), i ? -0.4 : -SKIRT], { flip: e < 0, grain: 'long', shade: 0.5 }));
    }
    satin.push(sheet(map, 2, S + 1, (i, j) => [i ? WIDE - WALL : WALL - WIDE, mix(-PLATE, PLATE, j / S), -0.4], { flip: true, grain: 'long', shade: 0.45 }));
    return { satin, polished };
  }

  /** The omega over the maker's name, cut into the plate: a grey floor, its upper walls in shade and its lower ones catching the light. */
  function engraving(maxAniso, px) {
    const H = 4.6, { c, x } = mmCanvas(px, H), shapes = [scaled(OMEGA, SIGN.h, 0, SIGN.at, SIGN.w / 1.15), ...wordmark(0.205).map((q) => scaled(q, WORD.h, 0, WORD.at, WORD.w / 5.75))];
    const pass = (tone, dy) => { x.save(); x.translate(0, dy); x.fillStyle = tone; fillShapes(x, shapes); x.restore(); };
    pass('#ffffff', -0.035); pass('#3f4043', 0.012); 
    x.save(); x.beginPath(); for (const s of shapes) for (const l of [s.outline, ...s.holes]) { l.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); } x.clip('evenodd');
    pass('#85868a', -0.03); x.restore();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso || 8;
    return { t, H };
  }

  /** The pusher: a capsule standing out of the plate's side, rounded over at its edge, in a dark slot. */
  function pusher(map, side) {
    const { half, up } = PUSH, r = up, st = [[-0.25, 0], [PUSH.out - 0.42, 0], ...Array.from({ length: 5 }, (_, i) => { const a = (i + 1) / 5 * Math.PI / 2; return [PUSH.out - 0.42 + 0.34 * Math.sin(a), 0.34 * (1 - Math.cos(a))]; }), [PUSH.out, 0.5], [PUSH.out + 0.01, r]];
    const n = 40, rim = (q, a) => { const c = Math.cos(a), k = half - r; return [PUSH.s + Math.sign(c || 1) * k * (q >= r ? 1 : 1) + (r - q) * c, PUSH.n + (r - q) * Math.sin(a)]; };
    const at = (i, j) => { const [d, q] = st[i], a = 2 * Math.PI * (j + 0.5) / n, [s, m] = rim(q, a); return [side * (WIDE + d), s, m]; };
    const slot = (i, j) => { const a = 2 * Math.PI * (j + 0.5) / n, [s, m] = rim(i ? 0 : -0.09, a); return [side * (WIDE + 0.015), s, m]; };
    return {
      polished: gridGeo(st.length, n, (i, j, o) => { [o[0], o[1], o[2]] = put(at(i, j), map); }, (i, j, o) => { o[0] = j / n; o[1] = st[i][0] / 9; }, { closedJ: true, flip: side > 0, color: grey(1) }),
      dark: gridGeo(2, n, (i, j, o) => { [o[0], o[1], o[2]] = put(slot(i, j), map); }, null, { closedJ: true, flip: side > 0 }),
    };
  }

  function buildClasp({ M, renderer, metals, surface, model, report }) {
    const { L, claspZ } = solveBand(), group = new THREE.Group(), inner = new THREE.Group(), steel = metals.steel, polish = surface(model) === 'polished';
    group.name = 'clasp'; inner.name = 'clasp, inner'; inner.rotation.x = Math.PI; inner.position.set(0, L.seam[0], claspZ); group.add(inner);
    const warn = (t) => report?.warnings?.push(`clasp: ${t}`), S = { satin: [], polished: [], inside: [], dark: [], under: [] };
    const R = L.head / Math.sin(BAND.claspTilt), rise = R * (1 - Math.cos(BAND.claspTilt)), arc = arcMap(R, rise);

    const p = plate(arc); S.satin.push(...p.satin); S[polish ? 'polished' : 'satin'].push(...[]); S.polished.push(...p.polished);
    for (const side of [-1, 1]) { const q = pusher(arc, side); S.polished.push(q.polished); S.dark.push(q.dark); S.dark.push(dot(arc, side * WIDE, -PLATE + 0.9, -0.3, 0.24, 0.2)); }

    // The frame's arc: as flat as it can be while it clears the underside of the links it runs under.
    const under = [];
    L.pins.forEach((pin, k) => { if (k >= L.pins.length - 4) under.push([Math.abs(pin[0] - L.seam[0]), claspZ - pin[1]]); });
    under.sort((a, b) => a[0] - b[0]);
    const line = [];
    for (let v = 0; v <= FRAME.half + 0.6; v += 0.4) {
      if (v <= L.head) { const f = Math.asin(v / R); line.push([v - JOINT.down * Math.sin(f), Math.cos(f) * (R - JOINT.down) - R + rise]); continue; }
      const i = under.findIndex((q) => q[0] > v), a = under[i - 1], b = under[i], t = (v - a[0]) / (b[0] - a[0]), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const bow = 0.35 * 4 * t * (1 - t) * 0; line.push([v - JOINT.down * (a[1] - b[1]) / l, mix(a[1], b[1], t) - bow - JOINT.down * (b[0] - a[0]) / l]);
    }
    const AIR = 0.09, topAt = rise - JOINT.down - AIR, clear = (r) => Math.min(...line.map(([v, h]) => h - (Math.sqrt(r * r - v * v) - r + topAt)));
    let lo = 18, hi = 200; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (clear(m) >= AIR) lo = m; else hi = m; }
    const r2 = lo, f = arcMap(r2, topAt), T = FRAME.thick, W = FRAME.wide, inW = W - FRAME.rail;
    if (!(clear(r2) > 0.03) || r2 < 20) warn(`the frame does not clear the links (radius ${r2.toFixed(1)}, air ${clear(r2).toFixed(2)})`);
    const E = FRAME.half, bulge = (s) => W + 0.4 * Math.min(1, Math.max(0, (s - (E - 3.6)) / 0.7));
    for (const side of [-1, 1]) {
      const a = (s) => (side > 0 ? inW : -bulge(s)), b = (s) => (side > 0 ? bulge(s) : -inW);
      S.inside.push(bar(f, { x: [a, b], n: [-T, 0], s: [-E, E], r: 0.2, cap: 0.45, step: 0.7 }));
      // the pin's head at the 12 o'clock end, the release button at the other
      S.inside.push(xform(headOf(f, side, W, -E + 0.75, -T / 2, 0.42, 0.16)), xform(headOf(f, side, W + 0.4, E - 1.75, -T / 2, 0.42, 0.75, 1.1)));
    }
    S.inside.push(bar(f, { x: [-inW - 0.4, inW + 0.4], n: [-T + 0.03, -0.03], s: [-FRAME.mid, FRAME.mid], r: 0.08, cap: 0.05 }));
    for (const s of [-E + 0.75, E - 1.2]) S.inside.push(bar(f, { x: [-inW - 0.3, inW + 0.3], n: [-T + 0.12, -0.12], s: [s - 0.4, s + 0.4], r: 0.36, cap: 0.36, step: 0.4 }));
    // the two blades, each in its window: from the frame's end to what it carries
    const slim = inW - 0.14, wave = (s, a, b) => 0.18 * Math.sin(Math.PI * Math.min(1, Math.max(0, (s - a) / (b - a))));
    const blade = (a, b, lift) => S.inside.push(bar(f, { x: [-slim, slim], n: [(s) => -T + 0.2 + wave(s, a, b), (s) => -0.12 + lift(s)], s: [a, b], r: 0.1, cap: 0.1, step: 0.5 }));
    const rising = (from, to, h) => (s) => h * Math.min(1, Math.max(0, (s - from) / (to - from)));
    blade(-E + 1.25, -FRAME.mid - 0.5, rising(-PLATE - 1, -PLATE + 1.5, 0.45)); blade(FRAME.mid + 0.5, E - 1.7, rising(PLATE + 1, PLATE - 1.5, 0.45));
    // the block on the 6 o'clock end piece, under the plate
    S.under.push(bar(arc, { x: [-BLOCK, BLOCK], n: [-JOINT.down + 0.02, -0.46], s: [1.4, PLATE + 0.6], r: 0.16, cap: 0.2, grain: 'across', shade: 0.7 }));

    const mesh = (list, mat, name) => { if (!list.length) return; const g = merge(list.map((q) => q)); if (!g) { warn(`the ${name} pieces could not be merged`); return; } const m = new THREE.Mesh(g, mat); m.name = name; m.castShadow = m.receiveShadow = true; inner.add(m); return m; };
    // on the polished versions the plate shines too, as their links do
    mesh(S.satin, polish ? steel.polishedAO : steel.satinAO, 'clasp plate'); mesh(S.polished, steel.polishedAO, 'clasp, polished edges');
    mesh(S.inside, steel.polishedAO, 'clasp frame and blades'); mesh(S.under, steel.satinAO, 'clasp block');
    mesh(S.dark.map((g) => { g.deleteAttribute('color'); return g; }), M.dark, 'clasp slots');

    const { t, H } = engraving(M.maxAniso, fit(renderer, 1536)), ink = copyOf(steel.satin), drop = JOINT.up + 0.012;
    ink.map = t; ink.emissiveMap = t; ink.normalMap = null; ink.transparent = true; ink.depthWrite = false; ink.polygonOffset = true; ink.polygonOffsetFactor = -2; ink.name = 'clasp engraving';
    const words = new THREE.Mesh(gridGeo(2, 25, (i, j, o) => { [o[0], o[1], o[2]] = arc([i ? H : -H, mix(-H, H, j / 24), drop]); }, (i, j, o) => { o[0] = i; o[1] = j / 24; }), ink);
    words.name = 'clasp engraving'; words.receiveShadow = true; inner.add(words);

    // the end pieces, in the band's own frame
    const N = L.pins.length - 1, own3 = { satin: [], polished: [] }, made = endPiece(L), e = made.out ?? made, place = (g) => g.rotateX(L.headHeading).translate(0, ...L.pins[N]);
    for (const g of e.under) own3.satin.push(place(g));
    for (const g of [...e.top, ...e.side]) own3[polish ? 'polished' : 'satin'].push(place(g));
    for (const g of e.polished) own3.polished.push(place(g));
    const geo = Object.fromEntries(Object.entries(own3).map(([k, l]) => [k, merge(l)]));
    for (const [turn, name] of [[0, '12'], [Math.PI, '6']]) for (const [k, g] of Object.entries(geo)) {
      if (!g) { warn(`the end piece's ${k} faces could not be merged`); continue; }
      const m = new THREE.Mesh(g, k === 'satin' ? steel.satinAO : steel.polishedAO); m.name = `clasp end piece, ${name} o'clock, ${k}`; m.rotation.z = turn; m.castShadow = m.receiveShadow = true; group.add(m);
    }
    if (report) report.clasp = { frameRadius: +r2.toFixed(1), frameAir: +clear(r2).toFixed(3), deepest: +(claspZ - (topAt - T)).toFixed(2), wide: +(2 * WIDE).toFixed(2) };
    return { group, dispose() { t.dispose(); ink.dispose(); } };
  }

  /** The round or long head at the side of the frame: at s, r half its height, `out` beyond x, long half its length. */
  function headOf(map, side, x, s, n, r, out, long = 0) {
    const st = [[-0.1, 0], [out - 0.1, 0], [out - 0.03, 0.03], [out, 0.1], [out + 0.01, r]], K = 28;
    return gridGeo(st.length, K, (i, j, o) => { const [d, q] = st[i], a = 2 * Math.PI * (j + 0.5) / K, c = Math.cos(a); [o[0], o[1], o[2]] = map([side * (x + d), s + Math.sign(c) * Math.max(0, long - r) + (r - q) * c, n + (r - q) * Math.sin(a)]); },
      (i, j, o) => { o[0] = j / K; o[1] = i / 9; }, { closedJ: true, flip: side > 0, color: grey(1) });
  }
  return { buildClasp };
};
