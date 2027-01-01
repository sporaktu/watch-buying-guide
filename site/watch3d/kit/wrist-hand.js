// The fingers and thumb of the wrist view's arm (wrist-arm.js), each a surface of its own, so that no two can run together.
// A digit is a line through its bones, bent at its joints, with a cross-section that changes along it: broad and flat-topped
// at a joint, slimmer between, padded underneath, the nail set into its end. Its first few rings lie on the skin of the
// hand, so where the two meet no join shows. No three.js here. Axes and millimetres as in wrist-arm.js.
const D = Math.PI / 180, { min, max, abs, hypot, exp, sin, cos, sqrt, PI } = Math;
const clamp = (v, a, b) => max(a, min(b, v)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const bell = (v, s) => exp(-0.5 * (v / s) ** 2), unit = (v) => { const l = hypot(...v) || 1; return v.map(q => q / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Two surfaces that run into each other over k mm; [distance, how much of it is the second's]. */
export function meld(a, b, k, out) {
  if (k < 0.01 || abs(a - b) >= k) { out[0] = min(a, b); out[1] = b < a ? 1 : 0; return out; }
  const h = (k - abs(a - b)) / k; out[0] = min(a, b) - h * h * k * 0.25; out[1] = b < a ? 1 - h / 2 : h / 2; return out;
}

// Half its width, how far its back and its pad stand off the line of the bones, by joints: 0 the knuckle, 1 and 2 the next
// two, 3 the tip; for a finger 20.6 mm across its middle joint. The thumb has a joint fewer and starts at 1.
export const FINGER = [[-0.6, 4, 4, 4], [-0.28, 5, 5, 5], [-0.08, 7.6, 7.4, 8], [0.12, 9.4, 9, 10.2], [0.35, 9.8, 9, 10.9], [0.68, 9.5, 8.7, 10.2], [0.88, 10, 9.1, 9.2], [1, 10.3, 9.6, 8.5], [1.14, 9.9, 8.9, 8.9], [1.45, 9.0, 7.7, 9.3], [1.78, 8.8, 7.4, 8.5], [2, 9.1, 7.6, 7.6], [2.2, 8.8, 6.9, 8.0], [2.5, 8.5, 5.9, 8.8], [2.8, 8.2, 5.5, 8.4], [3, 7.9, 5.2, 7.8]];
// Stout: widest at the pad, just past its last joint, a little slimmer before that joint and full again at its root; from there the back steps down to the root of the nail and then runs
// level, while the pad curves up to a tip that stands high, just under the nail. An even tube with a round end is a toe.
export const THUMB = [[0, 4, 4, 4], [0.6, 6.4, 6.2, 6.4], [0.8, 8.2, 7.8, 8.2], [0.94, 9.9, 9.1, 9.9], [1.1, 11.6, 10.2, 11.6], [1.28, 12.2, 10.4, 12.4], [1.48, 11.8, 10.1, 12.2], [1.7, 11.3, 9.7, 11.3], [1.88, 11.3, 10.2, 10.7], [2, 11.6, 10.3, 10.5], [2.1, 12.1, 9.5, 11.1], [2.22, 12.6, 8.4, 11.9], [2.34, 12.6, 7.4, 12.1], [2.46, 12.1, 6.7, 11.7], [2.58, 11.3, 6.2, 10.8], [2.7, 10.2, 5.8, 9.5], [2.84, 9, 5.3, 8.1], [3, 7.9, 4.8, 6.6]];
const BACK = 3;        // how far a thumb's tip bends back off the line of its last bone

// The hand hangs loosely half closed, as it does when its owner reads the time: each finger more curled than the one before
// it, from the forefinger out, all leaning a little to the little finger's side. start: the knuckle, inside the hand;
// bones: from joint to joint, the last to the very tip; bend: how far down each points, degrees; lean: how far to the
// side; draw: how far the bent part comes in towards the middle of the palm; fat: its thickness; nail: half its length and width;
// soft: over how many millimetres it runs into the hand, if not 9.
export const DIGITS = [
  { name: 'fore', start: [103, -28, 9.3], bones: [44, 26, 24.5], bend: [25, 66, 90], lean: 9, draw: 0.05, fat: 1, nail: [6.3, 5.7] },
  { name: 'middle', start: [108, -7.5, 10.6], bones: [48, 30, 26], bend: [31, 80, 107], lean: 14, draw: 0, fat: 1.03, nail: [6.7, 6] },
  { name: 'ring', start: [101.5, 13.5, 9.2], bones: [44, 28, 26], bend: [35, 90, 119], lean: 17.5, draw: -0.04, fat: 0.97, nail: [6.4, 5.7] },
  { name: 'little', start: [92, 31.5, 5.2], bones: [35.5, 21, 23], bend: [35, 88, 117], lean: 25, draw: -0.1, fat: 0.85, nail: [5.2, 4.6] },
  { name: 'thumb', thumb: true, line: [[31, -21, -5], [71, -51.5, -9], [98.8, -68.5, -14.7], [128, -81, -23.1]], up: [0.1, -0.62, 0.78], fat: 1, nail: [8.1, 7] },
];
// Where on its finger's first bone what the ring finger wears sits, how far to either side of that it presses the finger in, how far
// off it the skin swells, how much larger it is round than the finger under it, half its width, and how far from its middle its shade reaches.
export const BAND = { at: 0.66, flat: 3, swell: 4.6, loose: 0.24, half: 2.4, near: [11, 15] };

/** One digit of DIGITS as a surface; table: its cross-sections, FINGER's or THUMB's; b: what it wears (BAND), or null. */
function make(d, table, b, [deep_, broad_]) {
  // the way each stretch points; the first is the bone inside the hand, on which the digit's first rings lie
  let ways, bones, start;
  if (d.thumb) { ways = d.line.slice(1).map((p, i) => unit(p.map((q, j) => q - d.line[i][j]))); bones = d.line.slice(1).map((p, i) => hypot(...p.map((q, j) => q - d.line[i][j]))); start = d.line[0]; ways.unshift(ways[0]); }
  else { const l = d.lean * D; ways = [2, ...d.bend].map((b, i) => unit([cos(b * D) * cos(i ? l : l * 0.4), cos(b * D) * sin(i ? l : l * 0.4) + d.draw * sin(b * D), -sin(b * D)])); bones = d.bones; start = d.start; }
  const knots = [0]; for (const b of bones) knots.push(knots[knots.length - 1] + b);
  const L = knots[knots.length - 1], S0 = d.thumb ? 0 : -16, STEP = 0.5, n = Math.round((L - S0) / STEP), turn = d.thumb ? [6, 7, 6] : [9, 6.5, 5];
  // the bend is spread over some millimetres either side of a joint
  const way = (s) => { let v = ways[0]; for (let j = 0; j < 3; j++) { const t = ease(knots[j] - turn[j], knots[j] + turn[j], s); if (t > 0) v = v.map((q, c) => q + (ways[j + 1][c] - q) * t); } return unit(v); };
  const C = [], T = [], U = [], E = []; let p = start.slice();
  { for (let s = 0; s > S0; s -= STEP) { const w = way(s - STEP / 2); p = p.map((q, c) => q - w[c] * STEP); } }
  let up = d.up || [0.3, 0, 1];
  for (let i = 0; i <= n; i++) {
    const s = S0 + i * STEP; let t = way(s); if (d.thumb) { const k = BACK * 2 / 20 * ease(L - 20, L, s); if (k > 0) t = unit(t.map((q, c) => q + k * up[c])); } if (i) { const w = d.thumb ? t : way(s - STEP / 2); p = p.map((q, c) => q + w[c] * STEP); }
    const u = unit(up.map((q, c) => q - t[c] * dot(up, t))); up = u;      // carried along, so that it never spins round the finger
    C.push(p); T.push(t); U.push(u); E.push(cross(u, t));
  }
  // the cross-section at each step, smoothed so that no ring shows where the table has a corner
  const along = (s) => { let j = 0; while (j < 2 && s > knots[j + 1]) j++; return j + (s - knots[j]) / (knots[j + 1] - knots[j]); };
  const raw = (u) => { u = clamp(u, table[0][0], 3); let i = 0; while (i < table.length - 2 && u > table[i + 1][0]) i++; const [a, ...p_] = table[i], [b, ...q_] = table[i + 1], t = (u - a) / (b - a); return p_.map((v, k) => v + (q_[k] - v) * t); };
  const size = Array.from({ length: n + 1 }, (_, i) => { const o = [0, 0, 0]; let w = 0; for (let k = -9; k <= 9; k++) { const g = bell(k, 4.2), v = raw(along(S0 + (i + k) * STEP)); w += g; for (let c = 0; c < 3; c++) o[c] += v[c] * g; } return o.map(q => q / w * d.fat); });
  const cap = d.thumb ? 9.5 : 9.5 * d.fat, sn = L - (d.thumb ? 1.7 : 1.1) - d.nail[0], band = b ? knots[1] * b.at : null;
  const wide = band === null ? 0 : (() => { const z = size[Math.round((band - S0) / STEP)]; return { r: (z[0] * 2 + z[1] + z[2]) / 4, off: (z[1] - z[2]) / 2 }; })();
  // how far the skin is from the line of the bones, s along it, in the direction round it whose sine and cosine are given (cosine 1: the back)
  const at = (s, A) => { const f = clamp((s - S0) / STEP, 0, n - 1e-6), i = f | 0, w = f - i; return A[i].map((q, c) => q + (A[i + 1][c] - q) * w); };
  const reach = (s, sn_, cs, plain, bare) => {
    const [w, hd, hp] = at(s, size), h = cs > 0 ? hd : hp, m = cs > 0 ? (d.thumb ? 2.25 - 0.25 * ease(knots[2] + 4, sn, s) : 2.25) : 2.15;
    let r = (abs(sn_ / w) ** m + abs(cs / h) ** m) ** (-1 / m);
    if (band !== null && !bare) { const o = wide.off, q = o * cs + sqrt(max(0, wide.r * wide.r - o * o * sn_ * sn_)), k = 1 - ease(b.flat, b.flat + 4, abs(s - band)); r += (q - r) * k + 0.4 * (bell(s - band - b.swell, 1.3) + bell(s - band + b.swell, 1.3)); }
    const t = (s - (L - cap)) / cap; if (t > 0) r *= max(0, 1 - min(1, t) ** (d.thumb ? 2.5 + 2 * ease(-0.2, 0.7, cs) : 2.5)) ** 0.5;
    if (plain) return r;
    // the creases inside each joint, and at the root
    const in_ = ease(0.15, -0.55, cs);
    if (in_ > 0) { const u = d.thumb ? [knots[2] - 4.2, knots[2] + 3.9, knots[1] + 9] : [knots[1] - 1.2, knots[1] + 2, knots[2]], v = d.thumb ? [0.85, 0.6, 0.6] : [0.75, 0.5, 0.6]; u.forEach((q, i) => { r -= deep_ * v[i] * (d.thumb && i === 2 ? ease(-0.25, -0.8, cs) : in_) * bell(s - q, (d.thumb ? 0.55 : 0.85) * broad_); }); if (!d.thumb) r -= deep_ * 0.8 * in_ * bell(s - knots[1] * 0.5, broad_); }
    // the knuckle's skin lies in loose rolls across its back
    if (cs > 0) {
      const over = ease(0.35, 0.9, cs), q = s - knots[d.thumb ? 2 : 1], q2 = s - knots[d.thumb ? 1 : 2];
      // a thumb's are fewer and deeper: narrow folds between flat rolls
      if (d.thumb) { const w_ = q * 1.9 + 0.7 * sin(sn_ * 2.6 + 0.6) + 0.12 * sin(sn_ * 6 + q), deep = 0.55 + 0.45 * sin(q * 1.15 + sn_ * 2.6 + 0.9); r += ease(0.1, 0.85, cs) * (0.08 - 0.36 * deep * (0.5 - 0.5 * cos(w_)) ** 4) * bell(q + 0.4, 3); }
      else r += over * 0.07 * cos(q * 2.05 + 0.5 * sin(sn_ * 5)) * bell(q, 3.4);
      r += over * 0.04 * cos(q2 * 2.4) * bell(q2, 2.2);
    }
    // the nail: a plate let into the skin, its folds standing a little proud at the sides and root, its free edge at the tip
    if (cs > 0 && s > sn - d.nail[0] - 5) {
      const a = (s - sn) / d.nail[0], b = r * sn_ / d.nail[1], x = d.thumb ? 2.6 : 3, e = (abs(a) ** x + abs(b) ** x) ** (1 / x);
      const plate = 1 - ease(0.88, 1.1, e), fold = bell(e - 1.22, 0.16) * (1 - ease(0.5, 1, a));
      r += d.thumb ? (-0.34 + 0.5 * ease(0.1, 0.95, a)) * plate + 0.42 * fold : -0.28 * plate + 0.26 * fold;      // a thumb's nail stands clear of the skin at its free edge
    }
    return max(0, r);
  };
  const box = [0, 1, 2].map(j => [min(...C.map(q => q[j])) - 13, max(...C.map(q => q[j])) + 13]);
  /** Roughly how far a place is from this digit's skin, negative inside it. */
  const near = (x, y, z) => {
    const out = hypot(max(box[0][0] - x, x - box[0][1], 0), max(box[1][0] - y, y - box[1][1], 0), max(box[2][0] - z, z - box[2][1], 0));
    if (out > 27) return out;      // farther than anything asks about; nearer, a rough answer would show as an edge in the shadows
    let best = 1e9, b = 0; const G = 6;
    for (let i = 0; i <= n; i += G) { const c = C[i], q = (x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2; if (q < best) { best = q; b = i; } }
    for (let i = max(0, b - G + 1); i < min(n + 1, b + G); i++) { const c = C[i], q = (x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2; if (q < best) { best = q; b = i; } }
    const c = C[b], u = U[b], e = E[b], px = x - c[0], py = y - c[1], pz = z - c[2], back = px * u[0] + py * u[1] + pz * u[2], side = px * e[0] + py * e[1] + pz * e[2], l = sqrt(best);
    const g = hypot(back, side) || 1e-6, [w, hd, hp] = size[b], h = back > 0 ? hd : hp, r = 1 / hypot(side / g / w, back / g / h), t = (S0 + b * STEP - (L - cap)) / cap;
    if (b === n || t > 0) { const q = (S0 + b * STEP) - (L - cap), a = b === n ? px * T[n][0] + py * T[n][1] + pz * T[n][2] : 0, v = hypot(g / r, (q + a) / cap); return (v - 1) * min(r, cap); }
    return g - r + 14 * (1 - ease(d.thumb ? 14 : S0 + 4, d.thumb ? 40 : 2, S0 + b * STEP));      // its hidden end fades in, so that it casts no edge
  };
  return { ...d, knots, L, S0, cap: L - cap, C, T, U, E, at, reach, near, sn, band, wide, joints: knots.map(s => at(s, C)) };
}
/** The four fingers and the thumb of a hand, and where its ring sits: its middle, the way the finger runs there, which way its back
 *  is, and its radius. hand: { digits, finger, thumb, band }, as DIGITS, FINGER, THUMB and BAND, and
 *  folds: how deep and how broad the creases inside the joints are, against his. */
export function makeHand({ digits: list, finger, thumb, band, folds = [1, 1] }) {
  const digits = list.map((d) => make(d, d.thumb ? thumb : finger, d.name === 'ring' ? band : null, folds));
  const f = digits.find((d) => d.band !== null), c = f.at(f.band, f.C), u = f.at(f.band, f.U), t = unit(f.at(f.band, f.T));
  return { digits, ring: { at: c.map((q, i) => q + u[i] * f.wide.off), way: t, up: unit(u), r: f.wide.r + band.loose, half: band.half, near: band.near } };
}

/** One digit as triangles, added to `to` ({ pos, nor, fin, index }). hand(x, y, z): the distance to the skin of the hand it
 *  grows from. bare: with no wedding band, so without what a band does to its finger; the corners are the same ones. A generator: it can be
 *  left after each ring (atOnce() in work.js runs it to its end). */
export function* sweep(f, hand, to, bare) {
  const { knots, L, S0, sn } = f, COL = f.thumb ? 60 : 34, rows = [], m2 = [0, 0], soft = f.soft || 9, last = f.thumb ? knots[1] + 27 : knots[1] * 0.82, first = f.thumb ? knots[1] - 7 : S0 + 3;
  // rings: closest at the joints, on the nail and round the tip
  const cap = f.cap;
  for (let s = first; s < cap;) { rows.push(s); const j = min(...knots.slice(f.thumb ? 1 : 1, 3).map(k => abs(s - k))), nail = s > sn - f.nail[0] - 2.5; s += f.thumb && abs(s - knots[2]) < 6.5 ? 0.6 : nail ? 0.95 : j < 5 ? 0.95 : j < 9 ? 1.5 : 2.3; }
  const END = f.thumb ? 20 : 13; for (let i = 0; i <= END; i++) rows.push(cap + (L - cap) * sin(i / END * PI / 2) * (i === END ? 1 : 0.9995));
  const base = to.pos.length / 3, R = rows.length, e = 0.12;
  const skin = (s, th) => { const a = sin(th), b = cos(th), r = f.reach(s, a, b, false, bare), c = f.at(s, f.C), u = f.at(s, f.U), v = f.at(s, f.E); return [0, 1, 2].map(j => c[j] + r * (b * u[j] + a * v[j])); };
  for (let i = 0; i < R; i++) {
    const s = rows[i], c = f.at(s, f.C), u = f.at(s, f.U), v = f.at(s, f.E), t = f.at(s, f.T), k = soft * ease(first, first + 17, s) * (1 - ease(last * 0.72, last, s)) + 0.02;
    const near = s < (knots[0] + knots[1]) / 2 ? 0 : s < (knots[1] + knots[2]) / 2 ? 1 : 2, root = sn - f.nail[0] - 3, mark = f.thumb ? near - 1 : near;      // a thumb's last joint is marked as a finger's middle one: deep folds, red
    for (let q = 0; q < COL; q++) {
      const th = q / COL * 2 * PI, a = sin(th), b = cos(th), dir = [0, 1, 2].map(j_ => b * u[j_] + a * v[j_]); let r = f.reach(s, a, b, false, bare), away = 99, mine = 1;
      // its own skin: across the ring and along it
      let n;
      if (s > L - 0.02) n = t.slice(); else { const p1 = skin(s, th + 0.03), p0 = skin(s, th - 0.03), q1 = skin(min(L, s + e), th), q0 = skin(s - e, th); n = unit(cross(p1.map((g, h) => g - p0[h]), q1.map((g, h) => g - q0[h]))); if (dot(n, dir) + dot(n, t) * ease(cap, L, s) < 0) n = n.map(g => -g); }
      if (f.thumb && s < last) {
        // the hand's own form follows the thumb out past its knuckle (thenar in wrist-arm.js), so here the thumb only comes out through it:
        // a clean line, over which the way the skin faces runs on
        away = hand(c[0] + r * dir[0], c[1] + r * dir[1], c[2] + r * dir[2]);
        const sunk = 1 - ease(first, first + 11, s); if (sunk > 0 && away > -0.35) { const in_ = sunk * (away + 0.35); r -= in_; away -= in_; }      // it starts just under the skin, or its first ring would stand out as a nick
        mine = ease(-0.2, 2.6, away);
      } else if (s < last) {
        // where it leaves the hand the two melt together; deeper than this it is out of sight
        const own = r;
        for (let pass = 0; pass < 10; pass++) { away = hand(c[0] + r * dir[0], c[1] + r * dir[1], c[2] + r * dir[2]); meld(away, r - own, k, m2); r = min(own + (f.soft || 7), r - m2[0]); if (abs(m2[0]) < 0.004) break; }
        mine = m2[1];
      }
      const p = [c[0] + r * dir[0], c[1] + r * dir[1], c[2] + r * dir[2]];
      if (s < last && mine < 0.999) { const g = 0.4, h = unit([hand(p[0] + g, p[1], p[2]) - hand(p[0] - g, p[1], p[2]), hand(p[0], p[1] + g, p[2]) - hand(p[0], p[1] - g, p[2]), hand(p[0], p[1], p[2] + g) - hand(p[0], p[1], p[2] - g)]); n = unit(n.map((w, i_) => w * mine + h[i_] * (1 - mine))); }
      // where the last joint's marks give way to the nail's: just before its root, but under a thumb at the fold, where the change does not show
      const J = s < (f.thumb ? knots[2] + 5 + (root - knots[2] - 5) * ease(-0.75, 0.25, b) : root) ? near : 3;
      // for the skin's own marks: 40 times the nearest joint's number, and the millimetres past it; to its side; to its back; how much finger.
      // Inside a thumb's last joint they are drawn out, so that the two lines there lie in its two creases
      const nail = J === 3 ? 6.6 / f.nail[0] : 1, x = J === 3 ? 113.6 + (s - sn) * nail : 40 * mark + clamp(s - knots[near], -19, 19) * (f.thumb && near === 2 ? 1 - 0.62 * ease(0.2, -0.4, b) : 1);
      let mx = x, my = r * a * (J >= 2 ? 5.6 / f.nail[1] : 1);
      // the skin's shader draws a nail with squarer corners than a thumb's: its places are drawn in or out to match the plate above
      if (f.thumb && J === 3) { const a_ = abs(x - 113.6) / 6.6, b_ = abs(my) / 5.6, g = a_ + b_ < 0.01 ? 1 : (a_ ** 2.6 + b_ ** 2.6) ** (1 / 2.6) / (a_ ** 3 + b_ ** 3) ** (1 / 3); mx = (x - 113.6) * g; my *= g; 
        // and its free edge is cut short; the corners keep their roundness
        if (mx > 3) { const was = (mx / 6.6) ** 3, b0 = abs(my) / 5.6; mx -= 0.85 * ease(2.6, 5.5, mx) * (1 - ease(5.2, 6.7, mx)); if (b0 > 0.01) my *= 1 + (max(0, was - (mx / 6.6) ** 3 + b0 ** 3) ** (1 / 3) / b0 - 1) * ease(0.15, 0.6, b0); }
        mx += 113.6; }
      to.pos.push(...p); to.nor.push(...n); to.fin.push(mx, my, r * b, s < last ? ease(0, 7, away) : 1);
    }
    yield;
  }
  for (let i = 0; i < R - 1; i++) for (let q = 0; q < COL; q++) { const a = base + i * COL + q, b = base + i * COL + (q + 1) % COL, c = a + COL, d_ = b + COL; to.index.push(a, d_, b, a, c, d_); }
  return R;
}
