// How the loose stones move: they slide, knock together and spin in the round room between the two sapphires.
// Pure maths (no three.js), so node runs it and checks it. diamonds.js draws what this file works out.
//
// Which way is down. The stage turns the camera, not the watch, so gravity comes from the camera: the reader holds the
// watch up in front of them, leaning back a little (LOOK), and what looks like turning the view is turning the watch in
// that hand. Straight from the front the stones lie at 6, as in the maker's pictures; turn the view and they run to
// whichever side is now the lower one. Where the camera has an up of its own (on the wrist, in a room), that room's own
// down is used instead.
//
// A stone is a disc; a heart is three round pieces joined. Each is set in a capsule like a spinning top [P, Revolution],
// so it stands on a point and whirls easily. Weights, friction and speed are set by eye [E]: the real ones cross the
// dial in about a tenth of a second, these take a few times as long, so that they can be watched.

const STEP = 1 / 240, PASSES = 12;       // s of the reckoning; how often each touch is worked over in a step
export const MOTION = {
  look: 52,                    // degrees between "down" and the picture's own down: 90 would be looking straight down on the watch
  pull: 1100,                  // mm/s2: gravity's strength, a ninth of the real one
  hold: 0.16, slide: 0.1,      // friction on the sapphire, at rest and on the move
  air: 0.5,                    // 1/s, what the speed loses besides
  bounce: 0.36, grip: 0.24,    // knocks: how much comes back, and the friction between two rims, which sets them spinning
  foot: 0.5,                   // how strongly sliding turns a stone on its point
  whirl: 0.9,                  // 1/s, what the spin loses
};
const DEG = Math.PI / 180, STILL = 0.1, REST = 0.25;    // mm and s: what has moved no farther in that time lies still

/** Down, in the watch's axes, as a unit vector. up and back: the camera's own axes; own: the room's up, where the view has one. */
export function downFrom(up, back, own = null, look = MOTION.look) {
  if (own) return own.map((v) => -v);
  const c = Math.cos(look * DEG), s = Math.sin(look * DEG);
  return up.map((v, i) => -c * v - s * back[i]);
}

/**
 * The stones. seats: [{ x, y, a, r }] for a round one, or { x, y, a, parts: [[x, y, r], ...] } for a shape made of
 * joined rounds about its own middle; x, y, a (rad) is where it lies at first. room: the radius of the wall they stop at.
 * Returns { stones: [{ x, y, a, ... }], step(down, dt), settle(down), reset() }.
 */
export function makeStones({ seats, room, o = MOTION }) {
  const stones = seats.map((s) => {
    const parts = s.parts || [[0, 0, s.r]], mass = parts.reduce((m, [, , r]) => m + r * r, 0);
    const turn = parts.reduce((m, [x, y, r]) => m + r * r * (x * x + y * y + r * r / 2), 0);
    return { x: s.x, y: s.y, a: s.a || 0, vx: 0, vy: 0, w: 0, parts, im: 1 / mass, ii: 1 / turn, reach: Math.max(...parts.map(([x, y, r]) => Math.hypot(x, y) + r)), spin: s.spin || 1 };
  });
  let owed = 0, asleep = null, still = 0, marks = [];
  const discs = (p) => { const c = Math.cos(p.a), s = Math.sin(p.a); return p.parts.map(([x, y, r]) => [c * x - s * y, s * x + c * y, r]); };

  /** Every touch: [p, q or null (the wall), the normal from p to q, the arms to the touch, how deep]. slack: also the nearly touching. */
  function touches(slack) {
    const out = [], at = stones.map(discs);
    for (let i = 0; i < stones.length; i++) {
      const p = stones[i];
      for (const [px, py, pr] of at[i]) {
        const x = p.x + px, y = p.y + py, d = Math.hypot(x, y), deep = d + pr - room;
        if (deep > -slack && d > 1e-9) out.push([p, null, x / d, y / d, px + pr * x / d, py + pr * y / d, 0, 0, deep]);
      }
      for (let j = i + 1; j < stones.length; j++) {
        const q = stones[j];
        if (Math.hypot(q.x - p.x, q.y - p.y) > p.reach + q.reach + slack) continue;
        for (const [px, py, pr] of at[i]) for (const [qx, qy, qr] of at[j]) {
          const x = q.x + qx - p.x - px, y = q.y + qy - p.y - py, d = Math.hypot(x, y) || 1e-9, deep = pr + qr - d;
          if (deep > -slack) out.push([p, q, x / d, y / d, px + pr * x / d, py + pr * y / d, qx - qr * x / d, qy - qr * y / d, deep]);
        }
      }
    }
    return out;
  }
  const heft = (p, q, nx, ny, ax, ay, bx, by) => { const c = ax * ny - ay * nx, e = q ? bx * ny - by * nx : 0; return p.im + c * c * p.ii + (q ? q.im + e * e * q.ii : 0); };

  /** Moves whatever overlaps apart, sharing it by weight. */
  function apart() {
    for (let n = 0; n < 200; n++) {
      let worst = 0;
      for (const [p, q, nx, ny, ax, ay, bx, by, deep] of touches(0)) {
        if (deep <= 2e-4) continue;
        worst = Math.max(worst, deep);
        const push = 0.9 * deep / heft(p, q, nx, ny, ax, ay, bx, by);
        p.x -= nx * push * p.im; p.y -= ny * push * p.im; p.a -= (ax * ny - ay * nx) * push * p.ii;
        if (q) { q.x += nx * push * q.im; q.y += ny * push * q.im; q.a += (bx * ny - by * nx) * push * q.ii; }
      }
      if (worst <= 2e-4) return;
    }
  }

  function once(down, h) {
    const gx = down[0] * o.pull, gy = down[1] * o.pull, press = Math.max(0.25, Math.abs(down[2])) * o.pull;     // pressed on one sapphire or the other
    for (const p of stones) {
      p.vx += gx * h; p.vy += gy * h;
      const v = Math.hypot(p.vx, p.vy), rub = Math.min(v, (v < 4 ? o.hold : o.slide) * press * h);
      if (v > 0) {
        p.vx -= p.vx / v * rub; p.vy -= p.vy / v * rub;
        if (v > 4) p.w += p.spin * o.foot * rub / Math.sqrt(p.im / p.ii);     // it stands on a point a hair off its middle, so sliding sets it whirling
      }
      const k = Math.exp(-o.air * h); p.vx *= k; p.vy *= k; p.w *= Math.exp(-o.whirl * h);
      p.w -= Math.sign(p.w) * Math.min(Math.abs(p.w), 0.9 * h);               // and what is left of a spin runs out for good
    }
    const all = touches(0.002).map((t) => {
      const [p, q, nx, ny, ax, ay, bx, by] = t;
      const vn = (p.vx - p.w * ay - (q ? q.vx - q.w * by : 0)) * nx + (p.vy + p.w * ax - (q ? q.vy + q.w * bx : 0)) * ny;
      return { t, back: vn > 14 ? o.bounce * vn : 0, mn: heft(...t.slice(0, 2), nx, ny, ax, ay, bx, by), mt: heft(p, q, -ny, nx, ax, ay, bx, by), sum: 0, side: 0 };
    });
    for (let n = 0; n < PASSES; n++) for (const c of all) {
      const [p, q, nx, ny, ax, ay, bx, by] = c.t;
      const give = (ix, iy) => {
        p.vx -= ix * p.im; p.vy -= iy * p.im; p.w -= (ax * iy - ay * ix) * p.ii;
        if (q) { q.vx += ix * q.im; q.vy += iy * q.im; q.w += (bx * iy - by * ix) * q.ii; }
      };
      const vx = p.vx - p.w * ay - (q ? q.vx - q.w * by : 0), vy = p.vy + p.w * ax - (q ? q.vy + q.w * bx : 0);
      const sum = Math.max(0, c.sum + (vx * nx + vy * ny + c.back) / c.mn), push = sum - c.sum; c.sum = sum;
      give(nx * push, ny * push);
      const ux = p.vx - p.w * ay - (q ? q.vx - q.w * by : 0), uy = p.vy + p.w * ax - (q ? q.vy + q.w * bx : 0);
      const most = o.grip * c.sum, side = Math.max(-most, Math.min(most, c.side + (uy * nx - ux * ny) / c.mt)), drag = side - c.side; c.side = side;
      give(-ny * drag, nx * drag);
    }
    for (const p of stones) { p.x += p.vx * h; p.y += p.vy * h; p.a += p.w * h; }
    apart();
    // lying still: nothing has gone anywhere for a while
    if (marks.length && stones.every((p, i) => Math.hypot(p.x - marks[i][0], p.y - marks[i][1]) < STILL)) still += h;
    else { marks = stones.map((p) => [p.x, p.y]); still = 0; }
    if (still > REST) { asleep = down.slice(); for (const p of stones) { p.vx = p.vy = 0; } }
  }
  /** Asleep, a stone may still whirl where it stands, if it is round. */
  function whirl(h) {
    let any = false;
    for (const p of stones) {
      if (p.parts.length > 1) p.w = 0;
      p.w *= Math.exp(-o.whirl * h); p.w -= Math.sign(p.w) * Math.min(Math.abs(p.w), 0.9 * h);
      p.a += p.w * h; any = any || p.w !== 0;
    }
    return any;
  }

  const reset = () => { owed = still = 0; asleep = null; marks = []; stones.forEach((p, i) => Object.assign(p, { x: seats[i].x, y: seats[i].y, a: seats[i].a || 0, vx: 0, vy: 0, w: 0 })); };
  return {
    stones, reset,
    /** Moves on by dt seconds. True while anything moves. */
    step(down, dt) {
      if (asleep && asleep.reduce((t, v, i) => t + v * down[i], 0) < Math.cos(0.4 * DEG)) { asleep = null; still = 0; marks = []; }
      if (asleep) return whirl(dt);
      owed = Math.min(owed + dt, 0.1);
      while (owed >= STEP && !asleep) { once(down, STEP); owed -= STEP; }
      return true;
    },
    /** Where they come to rest from their first places with that down: the same answer every time, for a pinned clock. */
    settle(down) {
      reset();
      for (let n = 0; n < 2400 && !asleep; n++) once(down, STEP);
      for (const p of stones) p.vx = p.vy = p.w = 0;
      return !!asleep;
    },
    /** How deep the deepest overlap is, mm: under 0 when none. */
    deepest: () => touches(1e3).reduce((m, t) => Math.max(m, t[8]), -1e3),
  };
}

/**
 * Runs the stones through a long, rough handling and lists what went wrong: one in another or in the wall, one that never
 * comes to rest, or a pinned picture that is not the same twice. bad is empty when nothing did.
 */
export function checkStones(setup, full = true) {
  const bad = [], S = makeStones(setup), need = (ok, t) => { if (!ok) bad.push(t); };
  need(S.deepest() <= 5e-4, `the stones' first places overlap by ${S.deepest().toFixed(3)}`);
  let deepest = -1, slid = 0, turned = 0, seed = 11, slowest = 0, restless = 0;
  const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (let n = 0; n < (full ? 24 : 2); n++) {
    const az = 6.283 * rnd(), tip = 1.5 * rnd(), down = [Math.sin(tip) * Math.cos(az), Math.sin(tip) * Math.sin(az), -Math.cos(tip)];
    for (let k = 0; k < 20; k++) {
      const was = S.stones.map((p) => [p.x, p.y, p.a]);
      S.step(down, 1 / 60);
      S.stones.forEach((p, i) => { slid += Math.hypot(p.x - was[i][0], p.y - was[i][1]); turned += Math.abs(p.a - was[i][2]); });
      deepest = Math.max(deepest, S.deepest());
    }
  }
  need(deepest < 0.01, `a stone ran ${deepest.toFixed(3)} into another or into the wall`);
  if (!full) return { bad, deepest: +deepest.toFixed(4) };
  need(slid > 60, 'the stones hardly slide'); need(turned > 6, 'the stones hardly spin');
  for (let n = 0; n < 16; n++) {
    const az = n * 0.3927, down = [0.62 * Math.cos(az), 0.62 * Math.sin(az), -0.785];
    let k = 0; while (k < 600 && S.step(down, 1 / 60)) k++;
    slowest = Math.max(slowest, k / 60); if (k >= 600) restless++;
  }
  need(!restless, `the stones never come to rest in ${restless} of 16 ways down`);
  const down = [0.3, -0.52, -0.8], print = () => JSON.stringify(S.stones.map((p) => [p.x, p.y, p.a]));
  S.settle(down); const one = print(); S.step([1, 0, 0], 0.3); S.settle(down);
  need(one === print(), 'a pinned picture is not the same twice');
  return { bad, deepest: +deepest.toFixed(4), slid: Math.round(slid), turns: +(turned / 6.283).toFixed(1), slowest: +slowest.toFixed(2) };
}
