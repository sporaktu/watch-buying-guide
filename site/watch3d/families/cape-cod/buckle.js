// The buckle: a polished frame lying on the buckled pair, its tongue, the pin the short piece is folded round, and the two keepers.
//
// The frame is one stiff shape, the same on every wrist. It is drawn flat, in (l, y, h): l mm along from the cross bar, + towards the front
// rail; y across; h over its top face; and then bent along one curve: nearly straight at the front, and behind the cross bar down past
// the strap's edges in two horns that end at the pin. It hangs on the pin and is turned about it until the bar or the rail comes to lie
// on the long piece. The keepers are leather and follow the strap.
import * as THREE from '../../vendor/three.module.js';
import { TAU } from '../../kit/geo.js';
import { skins } from './leather.js';
import { brightSteel } from './finish.js';
import { HOLE, keepersOf, onPath, sectionOf } from './strap.js';

// [R]: 055548 side-6, back-5 and back-7, the Small on its single strap, with the cameras worked out from the case; and 044312 back-6, the
// Small's double one, seen square on: 62 pixels a mm across the strap and 73 along it.
const ROOM = 0.32;           // NOT IN DIMS [R] between the strap's edge and the frame, each side: 12.6 inside on a 12 mm strap
const ARM = 1.3;             // NOT IN DIMS [R] the arms' width
const RAIL = 1.95;           // NOT IN DIMS [R] the front rail's width
const BAR = 1.7;             // NOT IN DIMS [R] the cross bar's width
const HIGH = [1.5, 1.9, 2.75];   // NOT IN DIMS [R] the frame's height at the rail, at the cross bar, at the horns' ends
const CORNER = [4.8, 3.4, 1.8];  // NOT IN DIMS [R] the front corners: outside along and across, inside
const BEND = 0.66;           // NOT IN DIMS [E] how far the way from bar to rail turns down from the way from pin to bar: the double tour's pair, on this path
const PAST = 1.35;           // NOT IN DIMS [R] the horns end this far past the pin
const TONGUE = [1.7, 1.1];  // NOT IN DIMS [R] the tongue's width at the bar and at its tip
const WORD = [7.9, 1.05];    // NOT IN DIMS [R] the name's length and its capitals' height
const THICK = 0.75;          // NOT IN DIMS [E] half the cross bar's height; its top is level with the arms'
const SQUARE = 3.5;          // [R] by eye: how square the frame's section is: faces a little full, edges round
const HIDE = 0.85;           // NOT IN DIMS [R] the keepers' leather

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = (x) => { const t = clamp(x); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const add = (a, b, k = 1) => a.map((x, i) => x + b[i] * k), sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
/** A rounded box's outline: k points, each -1 to 1 both ways; the higher n, the squarer. */
const loop = (k, n) => Array.from({ length: k }, (_, i) => { const t = TAU * (i + 0.5) / k, c = Math.cos(t), s = Math.sin(t); return [Math.sign(c) * Math.abs(c) ** (2 / n), Math.sign(s) * Math.abs(s) ** (2 / n)]; });

/** A skin over a net of places, n by m, closed or not either way, its ups from the places' own differences. With `solid` it is turned
 *  the right way out by its volume; else `flip` says. */
function net(n, m, at, { closedI = false, closedJ = false, uv, solid = false, flip = false } = {}) {
  const P = new Float32Array(n * m * 3), N = new Float32Array(n * m * 3), U = new Float32Array(n * m * 2), ix = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { P.set(at(i, j), (i * m + j) * 3); if (uv) U.set(uv(i, j), (i * m + j) * 2); }
  const I = (i) => (closedI ? (i + n) % n : clamp(i, 0, n - 1)), J = (j) => (closedJ ? (j + m) % m : clamp(j, 0, m - 1)), p = (i, j, c) => P[(I(i) * m + J(j)) * 3 + c];
  for (let i = 0; i < (closedI ? n : n - 1); i++) for (let j = 0; j < (closedJ ? m : m - 1); j++) { const a = i * m + j, b = I(i + 1) * m + j, c = i * m + J(j + 1), d = I(i + 1) * m + J(j + 1); ix.push(a, b, c, c, b, d); }
  let turn = flip;
  if (solid) { let v = 0; for (let t = 0; t < ix.length; t += 3) { const [a, b, c] = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3]; v += P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) - P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c]); } turn = v < 0; }
  if (turn) for (let t = 0; t < ix.length; t += 3) { const q = ix[t + 1]; ix[t + 1] = ix[t + 2]; ix[t + 2] = q; }
  // each place's up: the mean of the four faces round it, each weighed alike, so that a long flat keeps its up to its very edge
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    let x = 0, y = 0, z = 0;
    for (const [e, f] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
      const u = [0, 1, 2].map((c) => (p(i + e, j, c) - p(i, j, c)) * e), w = [0, 1, 2].map((c) => (p(i, j + f, c) - p(i, j, c)) * f), g = cross(u, w), l = Math.hypot(...g); if (l < 1e-9) continue;
      const near = Math.hypot(...w) ** -0.7 * Math.hypot(...u) ** -0.7; x += g[0] / l * near; y += g[1] / l * near; z += g[2] / l * near;
    }
    const l = (Math.hypot(x, y, z) || 1) * (turn ? -1 : 1), k = (i * m + j) * 3; N[k] = x / l; N[k + 1] = y / l; N[k + 2] = z / l;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(ix); g.userData.turn = turn; return g;
}
function together(list) {
  const g = new THREE.BufferGeometry(), index = []; let n = 0;
  for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) { const all = new Float32Array(list.reduce((t, q) => t + q.attributes[name].array.length, 0)); let k = 0; for (const q of list) { all.set(q.attributes[name].array, k); k += q.attributes[name].array.length; } g.setAttribute(name, new THREE.BufferAttribute(all, size)); }
  for (const q of list) { for (const i of q.index.array) index.push(i + n); n += q.attributes.position.count; }
  g.setIndex(index); return g;
}

/** The name in slab letters, in units of a capital's height: s are straight strokes [x0, y0, x1, y1, width] in a letter's own (x, y), y up;
 *  c are bows, lists of [x, y, width] along their middles; w is the letter's width. */
const T = 0.25, H = 0.105;                                         // the stems, the hairlines and slabs
const foot = (x, y, w = 0.36) => [x - w / 2, y, x + w / 2, y, H], stem = (x) => [x, 0, x, 1, T];
const E = { w: 0.86, s: [stem(0.22), [0, H / 2, 0.84, H / 2, H], [0, 1 - H / 2, 0.8, 1 - H / 2, H], [0.22, 0.52, 0.6, 0.52, H], [0.8, 0.05, 0.8, 0.32, H], [0.76, 0.7, 0.76, 0.95, H], [0.58, 0.38, 0.58, 0.66, H]] };
const bow = (x, y, a, b, t0, t1, w, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = mix(t0, t1, i / n), c = Math.cos(t), k = Math.sin(t); return [x + a * c, y + b * k, mix(H, w, Math.abs(c) ** 1.3)]; });
const LETTERS = {
  H: { w: 1.02, s: [stem(0.2), stem(0.82), foot(0.2, H / 2, 0.42), foot(0.82, H / 2, 0.42), foot(0.2, 1 - H / 2, 0.42), foot(0.82, 1 - H / 2, 0.42), [0.2, 0.52, 0.82, 0.52, H]] },
  E, È: { w: E.w, s: [...E.s, [0.29, 1.15, 0.53, 1.15, 0.1]] },
  R: { w: 0.98, s: [stem(0.22), foot(0.22, H / 2, 0.44), [0, 1 - H / 2, 0.5, 1 - H / 2, H], [0.22, 0.47, 0.5, 0.47, H], [0.48, 0.47, 0.76, 0.06, T * 0.92], [0.72, H / 2, 0.98, H / 2, H]], c: [bow(0.48, 0.709, 0.2, 0.239, Math.PI / 2, -Math.PI / 2, T)] },
  M: { w: 1.2, s: [[0.18, 0, 0.18, 1, H * 1.15], stem(1.0), foot(0.18, H / 2, 0.38), foot(1.0, H / 2, 0.42), [0, 1 - H / 2, 0.3, 1 - H / 2, H], [0.92, 1 - H / 2, 1.2, 1 - H / 2, H], [0.26, 0.86, 0.58, 0.12, T], [0.58, 0.12, 0.92, 0.95, H * 1.1]] },
  S: { w: 0.76, s: [[0.67, 0.68, 0.67, 1, H], [0.09, 0, 0.09, 0.34, H]], c: [[...bow(0.385, 0.735, 0.255, 0.213, 0.3, Math.PI, T * 0.9), ...[[0.15, 0.66, T * 0.95], [0.22, 0.585, T], [0.38, 0.51, T * 1.05], [0.54, 0.435, T], [0.61, 0.36, T * 0.95]], ...bow(0.375, 0.265, 0.255, 0.213, 0, -Math.PI + 0.3, T * 0.9)]] },
};

export default (size) => {
  const S = size.strap, own = (n, v) => size.own('buckle', n, v);
  const room = own('ROOM', ROOM), arm = own('ARM', ARM), rail = own('RAIL', RAIL), bar = own('BAR', BAR), high = own('HIGH', HIGH), corner = own('CORNER', CORNER), bend = own('BEND', BEND), past = own('PAST', PAST), tongue = own('TONGUE', TONGUE), word = own('WORD', WORD), hide = own('HIDE', HIDE);
  const K = keepersOf(size), hole = size.own('strap', 'HOLE', HOLE), inside = S.half1 + room, outside = inside + arm, toRail = S.railA - S.barA, front = toRail + rail / 2;

  // ---- the frame's curve: its top face from the side, as places (x, z) and slants for every l; the bar at 0
  const curve = (() => {
    const STEP = 0.05, n = Math.ceil((S.barA * 1.5 + past) / STEP), m = Math.ceil((front + 0.5) / STEP), of = (l) => (l > 0 ? mix(0.9, 0.25, ease(l / toRail)) : mix(0.9, 1.25, ease(-l / S.barA)));
    const make = (k) => { const at = new Array(n + m + 1); at[n] = [0, 0, 0]; for (let i = n + 1; i <= n + m; i++) { const [x, z, a] = at[i - 1], b = a - k * of((i - n) * STEP) * STEP; at[i] = [x + Math.cos(b) * STEP, z + Math.sin(b) * STEP, b]; } for (let i = n - 1; i >= 0; i--) { const [x, z, a] = at[i + 1], b = a + k * of((i - n) * STEP) * STEP; at[i] = [x - Math.cos(b) * STEP, z - Math.sin(b) * STEP, b]; } return at; };
    const read = (at) => (l, h) => { const u = clamp(l / STEP + n, 0, n + m - 1e-6), i = Math.floor(u), f = u - i, a = at[i], b = at[i + 1], s = mix(a[2], b[2], f); return [mix(a[0], b[0], f) - Math.sin(s) * h, mix(a[1], b[1], f) + Math.cos(s) * h]; };
    const pinH = -high[2] / 2, barH = -0.06 - THICK, away = S.barA + 0.3;
    // the pin lies as far from the bar as the strap has it: how far back along the curve that is
    const pinL = (f) => { const b = f(0, barH); let lo = S.barA * 0.7, hi = S.barA * 1.5; for (let i = 0; i < 24; i++) { const l = (lo + hi) / 2, p = f(-l, pinH); if (Math.hypot(b[0] - p[0], b[1] - p[1]) < away) lo = l; else hi = l; } return -hi; };
    const turned = (f) => { const p = f(pinL(f), pinH), b = f(0, barH), r = f(toRail, -high[0] / 2); return Math.atan2(b[1] - p[1], b[0] - p[0]) - Math.atan2(r[1] - b[1], r[0] - b[0]); };
    let lo = 0, hi = 0.25; for (let i = 0; i < 30; i++) { const k = (lo + hi) / 2; if (turned(read(make(k))) < bend) lo = k; else hi = k; }
    const at = read(make((lo + hi) / 2)); return { at, pinH, barH, pinL: pinL(at) };
  })();
  const deep = (l) => (l > 0 ? mix(high[1], high[0], ease(l / toRail)) : mix(high[1], high[2], ease(l / curve.pinL)));

  /** Lays the frame on this strap: { to(x, y, z) of the frame -> world, from(world) -> the frame's }. */
  function lay(band, longAt, longCut) {
    const B = band.buckle.point, pin = B(0, 0, S.pinLoop / 2), e = unit(sub(B(S.barA, 0, S.pinLoop / 2), pin)), y0 = unit(add(sub(B(0, 1, 0), B(0, -1, 0)), sub(B(S.barA, 1, 0), B(S.barA, -1, 0)))), y = unit(sub(y0, e.map((v) => v * dot(e, y0))));
    let up = cross(e, y); if (dot(up, sub(B(4, 0, 1), B(4, 0, 0))) < 0) up = up.map((v) => -v);
    const p0 = curve.at(curve.pinL, curve.pinH), turned = (t) => { const c = Math.cos(t), s = Math.sin(t); return { x: add(e.map((v) => v * c), up, s), z: add(up.map((v) => v * c), e, -s) }; };
    // the long piece's top round the bar and the rail, as places from the pin
    const topOf = []; for (let s = band.hole - 14; s <= band.hole + 2; s += 0.25) for (const v of [-1, -0.6, -0.2, 0, 0.2, 0.6, 1]) topOf.push([sub(longAt(s, v * S.half1 * 0.97, longCut.top(s)), pin), v]);
    const free = (t) => {
      const { x, z } = turned(t); let least = Infinity, which = '';
      for (const [d, v] of topOf) for (const [name, l, w, h] of [['bar', 0, bar / 2, curve.barH - (v === 0 || Math.abs(v) < 0.1 ? 0.9 : THICK)], ['rail', toRail - rail * 0.3, rail * 0.2, -high[0]], ['rail', toRail, rail * 0.2, -high[0]], ['rail', toRail + rail * 0.3, rail * 0.2, -high[0]]]) { const c = curve.at(l, h), dx = dot(d, x) - (c[0] - p0[0]); if (Math.abs(dx) > w) continue; const gap = c[1] - p0[1] - dot(d, z); if (gap < least) { least = gap; which = name; } }
      return [least, which];
    };
    let lo = -0.9, hi = 0.9; for (let i = 0; i < 24; i++) { const t = (lo + hi) / 2; if (free(t)[0] < 0.05) lo = t; else hi = t; }
    const { x, z } = turned(hi);
    return { rests: free(hi), to: (a, b, c) => [0, 1, 2].map((i) => pin[i] + x[i] * (a - p0[0]) + y[i] * b + z[i] * (c - p0[1])), from: (w) => { const d = sub(w, pin); return [dot(d, x) + p0[0], dot(d, y), dot(d, z) + p0[1]]; } };
  }

  function frame(lie) {
    const box = loop(40, SQUARE), put = (l, y, h) => { const [x, z] = curve.at(l, h); return lie.to(x, y, z); };
    // one side's stations from the horn's end to the middle of the rail: the inner and the outer line of the frame seen from above
    const end = curve.pinL - past, side = [], cut = 1.05;
    for (let i = 0; i <= 9; i++) { const a = i / 9 * Math.PI / 2, k = Math.sin(a) ** 0.7; side.push({ i: [end + cut * (1 - Math.cos(a)), inside], o: [end + cut * (1 - Math.cos(a)), outside - 0.12], k }); }
    const from = end + cut, oEnd = front - corner[0], iEnd = front - rail - corner[2];
    for (let i = 1; i <= 26; i++) { const f = i / 26, r = 0.12 * (1 - ease(f * 1.4)); side.push({ i: [mix(from, iEnd, f), inside], o: [mix(from, oEnd, f), outside - r], k: 1 }); }
    for (let i = 1; i <= 16; i++) { const a = i / 16 * Math.PI / 2, s = Math.sin(a), c = Math.cos(a); side.push({ i: [iEnd + corner[2] * s, inside - corner[2] * (1 - c)], o: [oEnd + corner[0] * s, outside - corner[1] * (1 - c)], k: 1 }); }
    for (let i = 1; i <= 8; i++) { const f = i / 8; side.push({ i: [front - rail, (inside - corner[2]) * (1 - f)], o: [front, (outside - corner[1]) * (1 - f)], k: 1 }); }
    const all = [...side.map((s) => ({ ...s, y: 1 })), ...side.slice(0, -1).reverse().map((s) => ({ ...s, y: -1 }))];
    const body = net(all.length, box.length, (i, j) => {
      const s = all[i], [a, b] = box[j], u = 0.5 + a / 2 * mix(0.55, 1, s.k), l = mix(s.i[0], s.o[0], u), y = mix(s.i[1], s.o[1], u) * s.y, d = deep(l); return put(l, y, -d / 2 + b * d / 2 * s.k);
    }, { closedJ: true, solid: true });
    // the cross bar: flares into the arms, and is slimmer where the tongue goes round it
    const Y = [-0.2, 0, 0.07, 0.14, 0.22, 0.31, 0.41, 0.52, 0.64, 0.8, 0.5 * inside, 0.8 * inside].map((d) => d - inside), slim = tongue[0] / 2 + 0.1, ys = [Y[0] - 0.25, ...Y, -slim - 0.09, -slim, -slim + 0.03, 0]; ys.push(...ys.slice(0, -1).reverse().map((v) => -v));
    const round = loop(32, SQUARE);
    const across = net(ys.length, round.length, (i, j) => { const y = ys[i], a = Math.abs(y), [p, q] = round[j], flare = 1 + 0.34 * clamp(1 - (inside - a) / 0.8) ** 2.6, thin = a < slim ? 0.5 / THICK : a < slim + 0.05 ? 0.9 : 1; return put(p * bar / 2 * flare * (thin < 0.8 ? 0.5 / (bar / 2) : thin), y, curve.barH + q * THICK * thin); }, { closedJ: true, solid: true });
    return together([body, across]);
  }

  function name(lie) {
    const cap = word[1], text = [...'HERMÈS'], gap = 0.2, long = text.reduce((t, c) => t + LETTERS[c].w, 0) + gap * (text.length - 1), wide = word[0] / (long * cap), P = [], ix = [];
    let x = -long / 2;
    const place = (u, v, lift) => { const l = toRail + (v - 0.58) * cap, y = u * cap * wide, f = Math.min(0.98, Math.abs(l - toRail) / (rail / 2)), d = deep(l), [a, c] = curve.at(l, -d / 2 + d / 2 * (1 - f ** SQUARE) ** (1 / SQUARE) + lift); return lie.to(a, y, c); };
    // which way the letters run: from the side of 9 o'clock to that of 3, their tops towards the front
    // a cut letter: its dark walls are the whole stroke, its floor, where light comes in, a narrower one just over it
    const shade = [], ribbon = (list, thin, lift, tone) => {
      const k = P.length / 3, n = list.length - 1;
      list.forEach(([u, v, w], i) => { const a = list[Math.max(0, i - 1)], b = list[Math.min(n, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], g = Math.hypot(dx, dy) || 1, half = Math.max(0.012, (w - thin) / 2), end = Math.min(thin / 2, g * 0.4) * (i === 0 ? 1 : i === n ? -1 : 0); for (const s of [1, -1]) { P.push(...place(x + u + dx / g * end - dy / g * half * s, v + dy / g * end + dx / g * half * s, lift)); shade.push(tone, tone, tone); } });
      for (let i = 0; i < n; i++) { const a = k + i * 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    };
    const straight = ([x0, y0, x1, y1, w]) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.25)); return Array.from({ length: n + 1 }, (_, i) => [mix(x0, x1, i / n), mix(y0, y1, i / n), w]); };
    for (const c of text) { const L = LETTERS[c], all = [...(L.c || []), ...L.s.map(straight)]; for (const q of all) ribbon(q, 0, 0.02, 0.16); for (const q of all) ribbon(q, 0.075, 0.04, 1); x += L.w + gap; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2));
    const up = sub(lie.to(0, 0, 1), lie.to(0, 0, 0)), v = (i) => P.slice(ix[i] * 3, ix[i] * 3 + 3); if (dot(cross(sub(v(1), v(0)), sub(v(2), v(0))), up) < 0) for (let t = 0; t < ix.length; t += 3) { const q = ix[t + 1]; ix[t + 1] = ix[t + 2]; ix[t + 2] = q; }
    g.setAttribute('color', new THREE.Float32BufferAttribute(shade, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }

  function prong(lie, band, longAt, longCut) {
    const [bx, bz] = curve.at(0, curve.barH), s = band.hole, t = longCut.top(s), mouth = lie.from(longAt(s, 0, t)), low = lie.from(longAt(s, 0, t - 1)), along = lie.from(longAt(s + 1, 0, t)), path = [];
    const dn = unit([low[0] - mouth[0], 0, low[2] - mouth[2]]), ta = unit([along[0] - mouth[0], 0, along[2] - mouth[2]]);
    const ring = (a, thick) => { const r = 0.52 + thick / 2; return [bx + Math.cos(a) * r, bz + Math.sin(a) * r, thick]; };
    for (let i = 0; i <= 16; i++) { const f = i / 16, a = mix(-2.35, 1.35, f); path.push([...ring(a, mix(0.36, 0.72, ease((f - 0.35) / 0.65))), 0]); }
    const a = path[path.length - 1], tip = [mouth[0] + dn[0] * 0.95 + ta[0] * 0.12, mouth[2] + dn[2] * 0.95 + ta[2] * 0.12], away = Math.hypot(tip[0] - a[0], tip[1] - a[1]);
    const c1 = [a[0] - Math.sin(1.35) * away * 0.5, a[1] + Math.cos(1.35) * away * 0.5], c2 = [tip[0] - dn[0] * away * 0.62 - ta[0] * away * 0.16, tip[1] - dn[2] * away * 0.62 - ta[2] * away * 0.16];
    for (let i = 1; i <= 22; i++) { const f = i / 22, g = 1 - f, q = [0, 1].map((c) => g * g * g * a[c] + 3 * g * g * f * c1[c] + 3 * g * f * f * c2[c] + f * f * f * tip[c]); path.push([...q, mix(0.72, 0.92, Math.sin(Math.PI * Math.min(1, f * 1.1)) ** 0.8) * mix(1, 0.86, f), f]); }
    const box = loop(24, 2.8), n = path.length, ends = 5, all = [];
    for (let i = 0; i < ends; i++) all.push({ ...{ p: 0 }, k: Math.sin(Math.PI / 2 * i / ends), back: 0.1 * (1 - Math.sin(Math.PI / 2 * i / ends)) }); for (let i = 0; i < n; i++) all.push({ p: i, k: 1, back: 0 }); for (let i = ends - 1; i >= 0; i--) all.push({ p: n - 1, k: Math.sin(Math.PI / 2 * i / ends), back: 0.42 * Math.cos(Math.PI / 2 * i / ends) });
    return net(all.length, box.length, (i, j) => {
      const { p, k, back } = all[i], q = path[p], a1 = path[Math.max(0, p - 1)], b1 = path[Math.min(n - 1, p + 1)], g = Math.hypot(b1[0] - a1[0], b1[1] - a1[1]), dx = (b1[0] - a1[0]) / g, dz = (b1[1] - a1[1]) / g, out = i < ends ? -1 : 1, [u, w] = box[j], kk = Math.max(k, 0.02);
      const wide = mix(tongue[0], tongue[1], ease(q[3] * 1.05)) / 2;
      return lie.to(q[0] + dx * back * out - dz * w * q[2] / 2 * kk, u * wide * kk + mouth[1] * q[3], q[1] + dz * back * out + dx * w * q[2] / 2 * kk);
    }, { closedJ: true, solid: true });
  }

  /** A keeper round both straps, a its middle from the pin: { face, edge }. */
  function keeper(a, band, tile) {
    const w = K.wide, Vi = Math.max(...[-w / 2, w / 2].flatMap((x) => [band.short.half(band.short.length + a + x), band.long.half(band.hole)])) + 0.2, top = (x) => band.over(band.pin + x) + band.long.thick(band.hole) + 0.1, line = [];
    // the way round, inside and outside together: [v, up from the bottom 0 to the top 1 (and what is added), the same outside]
    const r0 = 0.3, r1 = 1.15, arc = (cv, side, t0) => { for (let i = 0; i <= 8; i++) { const t = t0 + i / 8 * Math.PI / 2, c = Math.cos(t), s = Math.sin(t); line.push([side * 0 + cv * (Vi - r0) + r0 * c, s > 0 || (i === 0 && t0 < 1) ? 1 : 0, s, cv * (Vi + hide - r1) + r1 * c, c]); } };
    const flat = (n, f) => { for (let i = 1; i < n; i++) line.push(f(i / n)); };
    void flat; arc(1, 1, 0); const T0 = line.length; arc(-1, -1, Math.PI / 2); arc(-1, -1, Math.PI); arc(1, 1, Math.PI * 1.5); void T0;
    const pts = [], rBottom = 0.55;
    line.forEach(([vi, , s, vo, c], i) => { const q = Math.floor(i / 9), high_ = q < 2, ro = high_ ? r1 : rBottom, sv = q === 0 || q === 3 ? 1 : -1; pts.push({ vi, vo: sv * (Vi + hide - ro) + ro * c, wi: (x) => (high_ ? top(x) - r0 + r0 * s : K.low + 0.02 + r0 + r0 * s), wo: (x) => (high_ ? top(x) + hide - r1 + r1 * s : 0.02 + rBottom + rBottom * s) }); });
    // fill the straights
    const way = []; pts.forEach((p, i) => { way.push(p); const q = pts[(i + 1) % pts.length], g = Math.abs(p.vo - q.vo) + Math.abs(p.wo(a) - q.wo(a)); if (i % 9 === 8) { const n = Math.max(2, Math.ceil(g / 1.1)); for (let k = 1; k < n; k++) { const f = k / n; way.push({ vi: mix(p.vi, q.vi, f), vo: mix(p.vo, q.vo, f), wi: (x) => mix(p.wi(x), q.wi(x), f), wo: (x) => mix(p.wo(x), q.wo(x), f) }); } } });
    const put = (i, x, e) => { const p = way[i]; return band.buckle.point(x, mix(p.vi, p.vo, e), mix(p.wi(x), p.wo(x), e)); };
    const run = [0]; for (let i = 1; i < way.length; i++) { const b = put(i, a, 1), c = put(i - 1, a, 1); run.push(run[i - 1] + Math.hypot(b[0] - c[0], b[1] - c[1], b[2] - c[2])); }
    const cols = [], h = w / 2; for (const d of [0.07, 0.13, 0.22, 0.34, 0.5, 0.6, 0.7, 0.8, 0.92, 1.3, 1.9]) cols.push([-h + d, d]); cols.push([0, h]); for (let i = cols.length - 2; i >= 0; i--) cols.push([-cols[i][0], cols[i][1]]);
    const low = (d) => -(d < 0.35 ? 0.35 * (1 - Math.sqrt(1 - (1 - d / 0.35) ** 2)) : 0) - 0.05 * Math.exp(-(((d - 0.7) / 0.13) ** 2));
    const thickness = (i) => { const p = way[i]; return Math.hypot(p.vo - p.vi, p.wo(a) - p.wi(a)); };
    const face = net(way.length + 1, cols.length, (i, j) => { const k = i % way.length, t = thickness(k); return put(k, a + cols[j][0], 1 + low(cols[j][1]) * Math.min(1, t / 0.6) / t); }, { uv: (i, j) => [(i < way.length ? run[i] : run[way.length - 1] + 1) / tile, cols[j][0] / tile] });
    const rim = low(0.07); const bulge = [[-h + 0.07, 'o'], [-h + 0.02, 0.9], [-h, 0.7], [-h, 0.35], [-h + 0.02, 0.1], [-h + 0.09, 0], [-h + 0.4, 0], [0, 0], [h - 0.4, 0], [h - 0.09, 0], [h - 0.02, 0.1], [h, 0.35], [h, 0.7], [h - 0.02, 0.9], [h - 0.07, 'o']];
    const top1 = (i) => { const t = thickness(i % way.length); return 1 + rim * Math.min(1, t / 0.6) / t; };
    const edge = net(way.length + 1, bulge.length, (i, j) => { const [x, e] = bulge[j], k = i % way.length; return put(k, a + x, (e === 'o' ? 1 : e) * top1(k)); });
    // out is away from the keeper's middle
    const c = band.buckle.point(a, 0, top(a) / 2), P = face.attributes.position, N = face.attributes.normal, at = 4 * cols.length + 11, d = sub([P.getX(at), P.getY(at), P.getZ(at)], c), wrong = d[0] * N.getX(at) + d[1] * N.getY(at) + d[2] * N.getZ(at) < 0;
    const turn = (g) => { for (let i = 0; i < g.attributes.normal.array.length; i++) g.attributes.normal.array[i] *= -1; const q = g.index.array; for (let t = 0; t < q.length; t += 3) { const z = q[t + 1]; q[t + 1] = q[t + 2]; q[t + 2] = z; } };
    if (wrong) turn(face); else turn(edge);
    return { face, edge };
  }

  /** How deep each corner of a part lies in the leather it only touches: goes through both pieces' sections. Says one line for a part. */
  function touches(parts, band, cuts, report) {
    for (const [p, at, cut, from, to] of [[band.short, null, cuts.short, band.short.length - 22, band.short.length + 1.5], [band.long, cuts.at, cuts.long, band.hole - 16, band.hole + 24]]) {
      const read = at || onPath(p, from - 4, to + 4), line = []; for (let s = from; s <= to; s += 1) line.push([s, read(s, 0, 1)]);
      for (const [label, g] of parts) {
        const P = g.attributes.position; let worst = 0, where = '';
        for (let i = 0; i < P.count; i++) {
          const q = [P.getX(i), P.getY(i), P.getZ(i)]; let s = 0, m = Infinity; for (const [t, c] of line) { const d = (c[0] - q[0]) ** 2 + (c[1] - q[1]) ** 2 + (c[2] - q[2]) ** 2; if (d < m) { m = d; s = t; } } if (m > 100) continue;
          let v = 0, w = 1; for (let k = 0; k < 3; k++) { const o = read(s, v, w), a = sub(read(s + 0.1, v, w), o).map((x) => x * 10), b = sub(read(s, v + 0.1, w), o).map((x) => x * 10), n = sub(read(s, v, w + 0.1), o).map((x) => x * 10), d = sub(q, o), D = dot(a, cross(b, n)) || 1; s += dot(d, cross(b, n)) / D; v += dot(a, cross(d, n)) / D; w += dot(a, cross(b, d)) / D; }
          const h = p.half(clamp(s, 0, p.length)); if (Math.abs(v) >= h || s < from || s > to || (p === band.long && s > p.length)) continue;
          if (p === band.long && band.holes.some((c) => ((s - c) / hole[0]) ** 2 + (v / hole[1]) ** 2 < 1)) continue;                 // in a hole
          let into = -1; const across = h - Math.abs(v);
          if (p === band.short) { if (s <= cut.foldAt) into = Math.min(w - cut.press(s), cut.top(s) - w); else if (s <= p.length) into = Math.max(Math.min(w - cut.press(s), cut.main(s) - w), Math.min(w - cut.inner(s), cut.lap(s) - w)); else { const r = Math.hypot(s - p.length, w - cut.pw); into = Math.min(r - cut.pr, cut.pw - r); } }
          else into = Math.min(w, cut.top(s) - w);
          into = Math.min(into, across); if (into > worst) { worst = into; where = `s ${s.toFixed(1)}, v ${v.toFixed(1)}, w ${w.toFixed(2)}`; }
        }
        if (worst > 0.06) report.warnings.push(`buckle: ${label} lies ${worst.toFixed(2)} mm in the ${p.name} piece at ${where}`);
      }
    }
  }

  async function buildBuckle({ metals, rooms, path, model, leather, report, M }) {
    const band = path(model), group = new THREE.Group(), skin = await skins(THREE, report, leather(model), M); group.name = 'buckle';
    const long = sectionOf(size, band, band.long), short = sectionOf(size, band, band.short), at = onPath(band.long, band.hole - 22, band.hole + 30), lie = lay(band, at, long);
    const mesh = (g, m, n) => { const o = new THREE.Mesh(g, m); o.name = n; o.castShadow = o.receiveShadow = true; group.add(o); return o; };
    const ink = metals.dark.clone(); ink.color.setHex(0x6d6e70); ink.metalness = 0.35; ink.roughness = 0.5; ink.vertexColors = true; ink.name = 'buckle, letters';
    // the case's metal, a little livelier: the buckle hangs below the watch, where its room is dim
    const of = metals.trim ? metals.trim(model) : metals, steel = brightSteel(M.polished, rooms, { rough: 0.1 }); steel.color.copy(of.polish.color); steel.emissive.copy(of.polish.emissive); steel.envMapIntensity = 1.35; steel.name = 'buckle, polished';
    const body = frame(lie), tong = prong(lie, band, at, long);
    const p = curve.at(curve.pinL, curve.pinH), pin = net(2, 24, (i, j) => { const t = TAU * j / 24; return lie.to(p[0] + 0.55 * Math.cos(t), (i ? 1 : -1) * (inside + 0.5), p[1] + 0.55 * Math.sin(t)); }, { closedJ: true, solid: true });
    mesh(body, steel, 'buckle-frame'); mesh(tong, steel, 'buckle-tongue'); mesh(pin, steel, 'buckle-pin'); mesh(name(lie), ink, 'buckle-frame, name').castShadow = false;
    const parts = [['the frame', body], ['the tongue', tong], ['the pin', pin]];
    for (const [i, a] of K.at.entries()) { const { face, edge } = keeper(a, band, skin.tile.hide); for (const [g, m, n] of [[face, skin.hide, `keeper-${i + 1}`], [edge, skin.edge, `keeper-${i + 1}, edge`]]) { g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); mesh(g, m, n); parts.push([n, g]); } }
    touches(parts, band, { short, long, at }, report);
    group.userData.rests = lie.rests;
    return { group };
  }
  return { buildBuckle };
};
