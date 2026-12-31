// The hand that wears the watch, round the handle of a cup of latte: the scene `latte` of wrist.js. The forefinger goes through the handle, the
// thumb lies on it, and the other fingers are curled under it. The cup is no part of the room, which is always out of focus: it stands in the picture
// with the arm and the watch, and is drawn in the arm's axes and millimetres (wrist-arm.js). No three.js in this part of it, so a worker can make it.
const D = Math.PI / 180, { min, max, abs, hypot, sin, cos, sqrt, PI, exp } = Math;
const clamp = (v, a, b) => max(a, min(b, v)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** How the arm is held: rolled over to the little finger's side, so that the thumb is up; the cup hangs level from it. */
export const HOLD = { tip: -50, slant: 24, lift: 0 };
/** The camera's stops while the cup is held, where they are not those of wrist.js: all with the arm in this one pose, or the latte would be spilled. */
export const STOPS = {
  wearer: { ...HOLD, dir: [-0.16, -0.47, 0.87], up: [0.5, 0.86, 0], dist: 410, target: [87, -8, -4], tall: 0.262, wide: 0.335 },
  far: { ...HOLD, dir: null, eye: [-0.2, 0.74, 0.64], up: null, dist: 505, target: [40, -4, -4], tall: 0.36, wide: 0.36, short: {} },
  above: { ...HOLD, dist: 360, target: [52, -8, 0], wide: 0.36 },
  side: { ...HOLD, dir: [0.12, -0.96, 0.26], dist: 370, target: [66, 0, -6], wide: 0.36 },
  cuff: { ...HOLD, dir: [0.5, 0.35, 0.79] },
};
/** What is up, for the arm: the room's own z in its axes. ahead: level, along the arm; side: level, to the little finger's side. */
const T = HOLD.tip * D, UP = [0, sin(T), cos(T)], SIDE = [0, cos(T), -sin(T)];
export const place = (x, w, h) => [x, w * SIDE[1] + h * UP[1], w * SIDE[2] + h * UP[2]];      // along the arm, to the side, up -> the arm's axes
export const level = (x, y, z) => [x, y * SIDE[1] + z * SIDE[2], y * UP[1] + z * UP[2]];      // and back

// How the fingers of each hand are bent round the handle. As DIGITS of wrist-hand.js; what is left out is as it is there.
const POSE = {
  m: {
    fore: { bend: [60.9, 107.6, 135.2], lean: 12.4, draw: -0.17 },
    middle: { bend: [55, 111.6, 148.6], lean: 16.5, draw: 0.01 },
    ring: { bend: [58, 135.6, 183.8], lean: 9.4, draw: 0 },
    little: { bend: [64.3, 125.7, 163.7], lean: 20, draw: -0.08 },
    thumb: { line: [[31, -21, -5], [73.2, -48, -10.9], [105.2, -56.2, -13.1], [137.5, -50.4, -13.5]], up: [0.12, -0.74, 0.66] },
  },
  f: {
    fore: { bend: [66.5, 114.3, 144.2], lean: 6.7, draw: -0.16 },
    middle: { bend: [64.3, 122.5, 161.2], lean: 9.6, draw: -0.01 },
    ring: { bend: [70.8, 117.1, 145.8], lean: 20.6, draw: -0.09 },
    little: { bend: [70.1, 123.5, 156.6], lean: 15.9, draw: -0.2 },
    thumb: { line: [[32.3, -24.1, -5.4], [80.8, -56.3, -15.6], [117.5, -68.2, -12.6], [153.8, -56.8, -17.4]], up: [-0.09, -0.84, 0.53] },
  },
};
// The handle: the middle of its hole in place()'s measures, how far the hole goes to either side of that along the arm and up, how it is turned
// about the upright, and how thick the clay is. In the arm's millimetres, so it is as large as the hand is.
export const EAR = {
  m: { at: [123.8, -45.6, -1.2], half: [11.6, 14.6], turn: 2.4, thick: 4.3 },
  f: { at: [137.8, -50.7, 2.7], half: [12.8, 15.9], turn: 10.1, thick: 4.3 },
};
/** The bowl, in the arm's millimetres too, so a smaller hand holds a smaller cup: its rim and its foot, half as wide as they are; how high it is; how far down the latte stands. */
export const BOWL = { rim: 50, foot: 23.5, tall: 58, wall: 2.8, full: 5 };

/** The measures of an arm whose hand holds the cup, from those of the arm on the wrist. */
export function grip(form, is) {
  const P = POSE[is];
  return { ...form, hand: { ...form.hand, digits: form.hand.digits.map((d) => ({ ...d, ...P[d.name] })) } };
}

/** Half the width of the bowl's outside at a height over its foot, both as shares of the whole. */
const profile = (t) => { const u = clamp(t, 0, 1); return BOWL.foot + (BOWL.rim - BOWL.foot) * (1 - (1 - u) ** 2.2) ** 0.74; };
/** The cup for an arm k times the size it is drawn: where it stands, in the arm's millimetres, and how far a place is from its clay (negative inside it). */
export function cup(is, k = 1) {
  const e = EAR[is], R = BOWL.rim / k, H = BOWL.tall / k, w = BOWL.wall / k, c = cos(e.turn * D), s = sin(e.turn * D), [ax, aw, ah] = e.at;
  // the handle's hole stands clear of the bowl by a wall and a little; its top is a little under the rim
  const hole = [e.half[0] + e.thick, e.half[1] + e.thick], top = ah + hole[1] + 5, foot = top - H, out = (h) => profile((h - foot) / H) / k, reach = out(ah) + hole[0] - 2.5;
  const mid = [ax + reach * c, aw + reach * s];      // the bowl's axis
  const near = (x, y, z) => {
    const [px, pw, ph] = level(x, y, z), dx = px - mid[0], dw = pw - mid[1], r = hypot(dx, dw);
    // the bowl as a shell: roughly
    const o = out(ph), slope = (out(ph + 0.5) - out(ph - 0.5)), n = sqrt(1 + slope * slope), wall = max(abs(r - (o - w / 2)) / n - w / 2, ph - top, foot - ph), floor = max(abs(ph - foot - 2) - 2, r - o), bowl = min(wall, floor);
    // the handle: an ellipse bent out of a round bar
    const u = -(dx * c + dw * s) - reach, v = -dx * s + dw * c, a = Math.atan2((ph - ah) / hole[1], u / hole[0]); let best = 1e9;
    for (let i = -6; i <= 6; i++) { const b = a + i * 0.06; best = min(best, hypot(u - (hole[0] - e.thick) * cos(b) - e.thick * cos(b), ph - ah - hole[1] * sin(b), v)); }
    const ear = r > o - w ? best - e.thick : 1e3;
    return min(bowl, ear);
  };
  return { near, mid, top, foot, R, H, w, reach, ear: { ...e, hole, c, s }, out, k };
}

/** The cup's clay as a mesh, in the arm's axes: { position, normal, kind, index }. kind: 0 outside and handle, 1 inside, 2 the latte. The latte's
 *  own corners also carry where they lie on it (uv). shade(p, n) gives how much light reaches a place, 0 to 1. */
export function cupMesh(is, k = 1, shade = () => 1) {
  const c = cup(is, k), position = [], normal = [], extra = [], uv = [], index = [], N = 112, tall = c.H, Rin = (h) => c.out(h) - c.w;
  const add = (l, n, kind, u = 0, v = 0) => { const p = place(...l), q = place(...n), s = hypot(...q) || 1, m = q.map((x) => x / s); position.push(...p); normal.push(...m); extra.push(kind, shade(p, m)); uv.push(u, v); return position.length / 3 - 1; };
  // turned parts: a line of [half width, height, the normal's way out, its way up]
  const turned = (line, kind) => {
    const first = position.length / 3, M = line.length;
    for (const [r, h, a, b] of line) for (let i = 0; i <= N; i++) { const t = i / N * 2 * PI, x = cos(t), y = sin(t); add([c.mid[0] + r * x, c.mid[1] + r * y, h], [a * x, a * y, b], kind, 0.5 + 0.5 * x * r / Rin(c.top - BOWL.full / k), 0.5 + 0.5 * y * r / Rin(c.top - BOWL.full / k)); }
    for (let j = 0; j < M - 1; j++) for (let i = 0; i < N; i++) { const a = first + j * (N + 1) + i, b = a + N + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
  };
  const slope = (h, f) => { const s = (f(h + 0.3) - f(h - 0.3)) / 0.6, n = sqrt(1 + s * s); return [1 / n, -s / n]; }, outside = [], inside = [], lip = c.w / 2;
  outside.push([0, c.foot + 1.6 / k, 0, -1], [BOWL.foot * 0.8 / k, c.foot + 1.6 / k, 0, -1], [BOWL.foot * 0.8 / k, c.foot + 1.6 / k, -1, 0], [BOWL.foot * 0.82 / k, c.foot, -0.6, -0.8], [BOWL.foot * 0.94 / k, c.foot, 0.3, -0.95]);
  for (let j = 0; j <= 34; j++) { const h = c.foot + 1 / k + (tall - lip - 1 / k) * (j / 34) ** 1.35; outside.push([c.out(h), h, ...slope(h, c.out)]); }
  const rim = c.out(c.top - lip) - lip; for (let j = 1; j <= 10; j++) { const a = j / 10 * PI; outside.push([rim + lip * cos(a), c.top - lip + lip * sin(a), cos(a), sin(a)]); }
  turned(outside, 0);
  const full = c.top - BOWL.full / k; for (let j = 0; j <= 8; j++) { const h = c.top - lip + (full - 1.2 / k - c.top + lip) * j / 8, [a, b] = slope(h, Rin); inside.push([Rin(h), h, -a, -b]); }
  turned(inside, 1);
  // the latte stands a little up its wall, where it wets the clay
  const R = Rin(full), top = []; for (let j = 0; j <= 22; j++) { const r = R * (1 - (1 - j / 22) ** 1.6), e = max(0, 1 - (R - r) * k / 1.6), h = full + 0.55 / k * e * e, s = r < R ? -1.1 * e / 1.6 : -0.7; top.push([r, h, s, 1]); }
  turned(top.reverse(), 2);
  // the handle: a bar bent into an ear that runs level into the bowl at both ends, a little flatter than round and wider where it joins
  const { hole, c: ct, s: st, thick, at } = c.ear, a0 = 1.4, line = [], V = 24, first = position.length / 3;
  const ear = (a) => [-c.reach + hole[0] * cos(a), at[2] + hole[1] * sin(a)], join = (sign) => {      // from the clay of the bowl to where the ear begins
    const [u, h] = ear(sign * a0), h0 = h + sign * 0.3, u0 = -c.out(h0) + c.w * 0.6, L = u0 - u, tu = -hole[0] * sin(a0), th = sign * hole[1] * cos(a0), l = hypot(tu, th), out = [];
    for (let i = 0; i < 12; i++) { const t = i / 12, t2 = t * t, t3 = t2 * t, A = 2 * t3 - 3 * t2 + 1, B = t3 - 2 * t2 + t, C = 3 * t2 - 2 * t3, E = t3 - t2; out.push([A * u0 - B * L + C * u + E * L * tu / l, A * h0 + C * h + E * L * th / l]); }
    return out;
  };
  line.push(...join(1)); for (let i = 0; i <= 64; i++) line.push(ear(a0 + (2 * PI - 2 * a0) * i / 64)); line.push(...join(-1).reverse());
  const U = line.length - 1, shell = (h) => c.out(h) - c.w * 0.4;
  line.forEach(([u, h], i) => {
    const p = line[max(0, i - 1)], q = line[min(U, i + 1)], l = hypot(q[0] - p[0], q[1] - p[1]), nu = (q[1] - p[1]) / l, nh = -(q[0] - p[0]) / l, end = 1 - ease(0, 8, -u - c.out(h)), wide = thick * (1.18 + 0.55 * end * end), deep = thick * (0.92 + 0.42 * end * end);
    for (let j = 0; j <= V; j++) {
      const b = j / V * 2 * PI, o = deep * cos(b), v = wide * sin(b), lh = min(h + o * nh, c.top - lip), lu = min(u + o * nu, -sqrt(shell(lh) ** 2 - v * v)), n = [cos(b) * nu / deep, sin(b) / wide, cos(b) * nh / deep];      // no further in than the clay
      const to = i === 0 || i === U ? -sqrt(shell(lh) ** 2 - v * v) : lu; add([c.mid[0] + to * ct - v * st, c.mid[1] + to * st + v * ct, lh], [n[0] * ct - n[1] * st, n[0] * st + n[1] * ct, n[2]], 0);
    }
  });
  for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) { const a = first + i * (V + 1) + j, b = a + V + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
  return { position: new Float32Array(position), normal: new Float32Array(normal), extra: new Float32Array(extra), uv: new Float32Array(uv), index: new Uint32Array(index), cup: c };
}

/** A ball round the cup, in the arm's axes, that the camera keeps out of: x, y, z, its radius. */
export function ball(is) { const c = cup(is); return [...place(c.mid[0], c.mid[1], (c.top + c.foot) / 2), hypot(c.R, c.H / 2)]; }

/** In the worker (wrist-ahead.js): the hand round the cup and the cup, each a little darker where the other is near. arm: what makeArm gave for grip(). */
export function gripped(arm, is) {
  const mesh = arm.armMesh(), c = cup(is), { position: P, normal: N, open } = mesh, E = P.length / open.length === 3 ? 1 : 0;
  // how much of the light a thing at the distance `near` says keeps from a place: looked for along the way out, at three distances
  const free = (near, p, n) => { let a = 1; for (const [d, k] of [[3, 0.34], [9, 0.3], [22, 0.26]]) a *= 1 - k * clamp((d - near(p[0] + n[0] * d, p[1] + n[1] * d, p[2] + n[2] * d)) / d, 0, 1); return a; };
  const middle = place(c.mid[0], c.mid[1], (c.top + c.foot) / 2), R = hypot(c.R, c.H / 2) + 30;
  if (E) for (let i = 0; i < open.length; i++) { const p = [P[3 * i], P[3 * i + 1], P[3 * i + 2]]; if (p[0] > 60 && hypot(p[0] - middle[0], p[1] - middle[1], p[2] - middle[2]) < R + 30) open[i] *= free(c.near, p, [N[3 * i], N[3 * i + 1], N[3 * i + 2]]); }
  const hand = (x, y, z) => { let d = x > 150 ? 99 : arm.skinAt(x, y, z); for (const f of arm.digits) d = min(d, f.near(x, y, z)); return d; };
  const { cup: _, ...clay } = cupMesh(is, 1, (p, n) => (p[0] > 190 ? 1 : free(hand, p, n)));
  return { mesh, clay, art: latteArt() };
}

/** The latte from above, as sRGB bytes: brown at the edge, paler towards the middle, and leaves of white milk laid one in another with a heart at their end. */
export function latteArt(side = 384) {
  const data = new Uint8Array(side * side * 4), noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, r = (a, b) => { const q = sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q); }, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v); return (r(i, j) * (1 - s) + r(i + 1, j) * s) * (1 - t) + (r(i, j + 1) * (1 - s) + r(i + 1, j + 1) * s) * t; };
  const heart = (x, y, w) => { const X = abs(x) / w, Y = y / w + 0.28; return (hypot(X - 0.42 * clamp(Y + 0.35, 0, 1), Y * 0.92 - 0.42 * X) - 0.62) * w; };      // less than 0 inside it
  const MILK = [0.80, 0.775, 0.69], PALE = [0.60, 0.43, 0.215], BROWN = [0.40, 0.205, 0.07], srgb = (v) => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055));
  for (let j = 0; j < side; j++) for (let i = 0; i < side; i++) {
    let x = (i + 0.5) / side * 2 - 1, y = (j + 0.5) / side * 2 - 1; const r = hypot(x, y); x += 0.03 * (noise(x * 3 + 5, y * 3) - 0.5); y += 0.03 * (noise(x * 3, y * 3 + 9) - 0.5);
    // the milk pushed out in rings by each pour, all drawn to the stem below
    let m = 0; for (let k = 0; k < 4; k++) { const at = -0.36 + 0.2 * k, w = 0.60 - 0.105 * k, d = heart(x, y - at, w), thick = (0.082 - 0.010 * k) * (0.55 + 0.45 * ease(0.62, 0.2, abs(x) / w) + 0.12 * (noise(x * 6 + k * 7, y * 6) - 0.5)); const ring = k === 3 ? 1 : ease(thick, thick - 0.035, abs(d + thick)), on = ease(0.018, -0.018, d); m += (ring - m) * on; }      // each lies over the one before
    m = max(m, ease(0.022, 0.006, abs(x + 0.012 * sin(y * 9))) * ease(-0.80, -0.70, y) * ease(0.30, 0.1, y));
    const rim = ease(0.70, 0.95, r + 0.06 * (noise(x * 4, y * 4 + 3) - 0.5)), streak = 0.5 + 0.5 * sin(26 * (hypot(x * 1.05, y + 0.1) + 0.05 * noise(x * 5, y * 5)));
    const fine = noise(i * 0.55, j * 0.55) - 0.5, base = PALE.map((v, k) => v + (BROWN[k] - v) * clamp(rim + 0.24 * streak * (1 - rim), 0, 1));
    for (let k = 0; k < 3; k++) data[4 * (j * side + i) + k] = srgb(clamp((base[k] + (MILK[k] - base[k]) * m * (1 - 0.6 * rim)) * (1 + 0.07 * fine), 0, 1)); data[4 * (j * side + i) + 3] = 255;
  }
  return { data, side };
}
