// How the truck stands: on a flat floor by its springs and tires, on rough ground by letting it down and waiting until it has come to rest. Plain numbers,
// no three.js: the page, the bake and the checks all reckon with this one. mm, N, kg, s.
//
// Known: curb weight 5,814 lb, wheel travel 13 and 14 in. [Ford]. Worked out from photographs: how the travel divides into bump and droop (rig.js).
// Taken as likely, as nobody gives them: 53 % of the weight in front, 80 kg that moves with each front wheel and 206 kg with the rear axle, springs that
// still hold 15 % of their load with the wheel hanging, tires at street pressure, or let down for the trail where a ground says so (`air`, the share of their stiffness that is left; at half the pressure
// some 0.55 [E]).
import * as K from '../rigid.js';
import { frontCorner, rearAxle, movesOf, TRAVEL, REAR } from './rig.js';
import { GROUND, WHEELBASE as X, TIRE } from './dims.js';

const G = 9.81, GROW = 1.6, STEEL = 3600, CURB = 5814 * 0.45359, FRONT = 0.53, LOOSE = [80, 103], HELD = [CURB * FRONT / 2 - LOOSE[0], CURB * (1 - FRONT) / 2 - LOOSE[1]], BODY = 2 * (HELD[0] + HELD[1]);
const DROOP = [TRAVEL.front.droop, TRAVEL.rear.droop], BUMP = [TRAVEL.front.bump, TRAVEL.rear.bump], RATE = [0, 1].map(a => HELD[a] * G * 0.85 / DROOP[a]);      // N/mm at the wheel
const BAR = 22, CG = { x: X * HELD[1] / (HELD[0] + HELD[1]), roll: 545, pitch: 600 }, SPIN = [900e6, 3300e6], SPRUNG = REAR.shockFoot[2] / TIRE.rear;
/** The tires: outside radius, width, and how low the ground lies under a standing hub. */
export const TIRES = { ko2: { r: TIRE.r, w: TIRE.w, ground: GROUND }, grappler: { r: 505, w: 343, ground: GROUND - 40 } };
/** By how much a suspension raises the truck, front and rear. */
const NO_LIFT = [0, 0];

/** What a tread feels: spots over the outside, each with its place at the hub's own axes. */
const spotsOf = (() => { const kept = new Map(); return (T) => { if (kept.has(T)) return kept.get(T); const L = [], n = 72, m = 9, half = T.w * 0.43; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = 2 * Math.PI * i / n, w = half * (2 * (j + 0.5) / m - 1); L.push({ c: Math.cos(a), s: Math.sin(a), w, r: T.r - 9 * (w / half) ** 4, a: 2 * Math.PI * T.r / n * 2 * half / m }); } kept.set(T, L); return L; }; })();
/** How far the tread at a spot has to give way towards the hub until it is out of the ground; `at` the hub's place, `R` its turn. */
export function giveOf(high, at, R, c, s, w, r) {
  const px = (q) => [at[0] + R[0][0] * c * q + R[0][1] * s * q + R[0][2] * w, at[1] + R[1][0] * c * q + R[1][1] * s * q + R[1][2] * w, at[2] + R[2][0] * c * q + R[2][1] * s * q + R[2][2] * w], sunk = (q) => { const p = px(q); return high(p[0], p[2]) - p[1]; };
  let fa = sunk(r); if (fa <= 0) return 0; let a = 0, b = Math.min(200, r * 0.45), fb = sunk(r - b); if (fb > 0) return b; for (let i = 0; i < 5; i++) { const q = (a + b) / 2, f = sunk(r - q); if (f > 0) { a = q; fa = f; } else { b = q; fb = f; } } return a + (b - a) * fa / (fa - fb || 1);
}
/** The push of the ground on a tire, along `up`, for a tread as stiff as `k` (N a mm3). */
function press(high, T, k, at, R, up) { let f = 0; if (at[1] - T.r > (high.top ?? 1e9)) return 0; for (const p of spotsOf(T)) { const ny = (R[0][0] * p.c + R[0][1] * p.s) * up[0] + (R[1][0] * p.c + R[1][1] * p.s) * up[1] + (R[2][0] * p.c + R[2][1] * p.s) * up[2]; if (ny > -0.05) continue; const u = giveOf(high, at, R, p.c, p.s, p.w, p.r); if (u) f -= k * u * p.a * ny; } return f; }
/** So stiff that on the flat each hub stands where Ford's does. */
const stiff = (() => { const kept = new Map(); return (T) => { if (!kept.has(T)) { const flat = Object.assign(() => T.ground, { top: T.ground }), one = press(flat, T, 1, [0, 0, 0], K.ONE, [0, 1, 0]); kept.set(T, [0, 1].map(a => (HELD[a] + LOOSE[a]) * G / one)); } return kept.get(T); }; })();

/** A suspension's force at the wheel when it stands t above its place at Ford's ride height. lift: what the kit's springs are set up by. */
function spring(axle, t, lift) {
  let f = Math.max(0, HELD[axle] * G + RATE[axle] * (t + lift)); const soft = BUMP[axle] - 48, over = t - soft; if (over > 0) f += 12 * over + 4.2 * over * over + (t > BUMP[axle] - 3 ? STEEL * (t - BUMP[axle] + 3) : 0);       // the rubber stop, then steel
  if (t < 1 - DROOP[axle]) f -= STEEL * (1 - DROOP[axle] - t); return f;
}
const bodyMove = ({ y, roll, pitch }) => { const R = K.times(K.about([1, 0, 0], roll), K.about([0, 0, 1], pitch)), m = [X / 2, 0, 0]; return { R, t: K.sub([X / 2, y, 0], K.turn(R, m)) }; };
/** On a flat floor every wheel carries what it always does, so a kit only moves the body. */
function onFloor(T, lift) { const [a, b] = lift, pitch = Math.atan2(b - a, X), y = (a + b) / 2; return { tire: T === TIRES.grappler ? 'grappler' : 'ko2', body: bodyMove({ y, roll: 0, pitch }), travel: [-a, -a, -b, -b], rack: 0, load: [0, 0, 1, 1].map(k => (HELD[k] + LOOSE[k]) * G), low: T.ground, steps: 0 }; }

/** scene: { high(x, z): the ground's height, top: its highest place, rack: how far the front wheels are turned, bar: whether the stabilizer bar is joined }.
 *  Lets the truck down onto it and follows it until it rests. */
export function settle({ scene = null, tire = 'ko2', lift = NO_LIFT, seconds = 9 } = {}) {
  const T = TIRES[tire] || TIRES.ko2; if (!scene) return onFloor(T, lift);
  const rack = scene.rack || 0, k = stiff(T).map(v => v * (scene.air ?? 1)), dt = 0.004, S = { y: 0, roll: 0, pitch: 0 }, V = { y: 0, roll: 0, pitch: 0 }, t = lift.flatMap(v => [-v, -v]), v = [0, 0, 0, 0], load = [0, 0, 0, 0];
  // the hub's place and turn at each travel, once for all
  const step = 5, n0 = Math.ceil((DROOP[0] + 20) / step), tab = [rack, -rack].map(q => Array.from({ length: n0 + Math.ceil((BUMP[0] + 20) / step) + 1 }, (_, i) => { const c = frontCorner((i - n0) * step, q); return { hub: c.hub, R: c.knuckle.R }; }));
  const front = (side, q) => { const L = tab[side], x = Math.max(0, Math.min(L.length - 1.001, q / step + n0)), i = Math.floor(x), f = x - i, a = L[i], b = L[i + 1], hub = K.mix(a.hub, b.hub, f), R = a.R.map((r, y) => r.map((w, z) => w + (b.R[y][z] - w) * f)); return side ? { hub: K.flip(hub), R: K.flipped({ R, t: [0, 0, 0] }).R } : { hub, R }; };
  let axle = rearAxle(t[2], t[3]), B, quiet = 0, i = 0;
  const wheels = () => { B = bodyMove(S); const h = (t[2] + t[3]) / 2, d = Math.asin(Math.max(-0.5, Math.min(0.5, (t[3] - t[2]) / (2 * TIRE.rear)))), rear = [1, -1].map(s => { const h0 = axle.hubs[s > 0 ? '+' : '-']; return { hub: [h0[0], s > 0 ? t[2] : t[3], h0[2]], R: axle.axle.R }; }); void h; void d; return [front(0, t[0]), front(1, t[1]), ...rear].map(w => ({ at: K.go(B, w.hub), R: K.times(B.R, w.R) })); };
  // the ground grows under it from the flat, so that nothing falls
  const low = scene.low ?? T.ground; let grown = 0; const high = (x, z) => low + grown * (scene.high(x, z) - low); S.y = low - T.ground + (lift[0] + lift[1]) / 2;
  for (; i < seconds / dt; i++) {
    grown = Math.min(1, i * dt / GROW);
    if (i % 25 === 0) axle = rearAxle(t[2], t[3]); const W = wheels(), up = [B.R[0][1], B.R[1][1], B.R[2][1]], g = K.turn(K.back(B.R), [0, -G, 0]); for (let w = 0; w < 4; w++) load[w] = press(high, T, k[w >> 1], W[w].at, W[w].R, up);
    // springs, with a damper on each that brings the body to rest without a second swing
    const h = (t[2] + t[3]) / 2, d = (t[2] - t[3]) / 2, foot = [h + d * SPRUNG, h - d * SPRUNG], fv = [(v[2] + v[3]) / 2 + (v[2] - v[3]) / 2 * SPRUNG, (v[2] + v[3]) / 2 - (v[2] - v[3]) / 2 * SPRUNG], bar = scene.bar ? BAR * (t[0] - t[1]) / 2 : 0;
    const F = [spring(0, t[0], lift[0]) + bar + 7.5 * v[0], spring(0, t[1], lift[0]) - bar + 7.5 * v[1], spring(1, foot[0], lift[1]) + 6.5 * fv[0], spring(1, foot[1], lift[1]) + 6.5 * fv[1]];
    // the rear stops are reckoned at the wheels, so that neither goes further than Ford's figure
    const stop = [t[2], t[3]].map(q => (q > BUMP[1] - 3 ? STEEL * (q - BUMP[1] + 3) : q < 1 - DROOP[1] ? STEEL * (q + DROOP[1] - 1) : 0));
    for (const w of [0, 1]) v[w] += dt * 1000 * ((load[w] - F[w]) / LOOSE[0] + g[1]);
    { const m = LOOSE[1], up2 = (load[2] + load[3] - F[2] - F[3] - stop[0] - stop[1]) / (2 * m) + g[1], tilt = (load[2] - load[3] - (F[2] - F[3]) * SPRUNG - stop[0] + stop[1]) / (2 * m); v[2] += dt * 1000 * (up2 + tilt); v[3] += dt * 1000 * (up2 - tilt); }
    const sum = F[0] + F[1] + F[2] + F[3] + stop[0] + stop[1], zf = TIRE.front, zr = TIRE.rear;
    V.y += dt * 1000 * (sum / BODY + g[1]); V.roll += dt * 1000 * (-(F[0] - F[1]) * zf - ((F[2] - F[3]) * SPRUNG + stop[0] - stop[1]) * zr + CG.roll * BODY * g[2]) / SPIN[0]; V.pitch += dt * 1000 * ((F[0] + F[1]) * -CG.x + (F[2] + F[3] + stop[0] + stop[1]) * (X - CG.x) - CG.pitch * BODY * g[0]) / SPIN[1];
    const calm = Math.exp(-dt * 1.2), damp = Math.exp(-dt * 9); V.y *= calm; V.roll *= calm; V.pitch *= calm; for (let w = 0; w < 4; w++) { v[w] = Math.max(-1500, Math.min(1500, v[w] * damp)); t[w] += dt * v[w]; } S.y += dt * V.y; S.roll += dt * V.roll; S.pitch += dt * V.pitch;
    quiet = Math.abs(V.y) + 1000 * (Math.abs(V.roll) + Math.abs(V.pitch)) + Math.max(...v.map(Math.abs)) < 0.6 && grown === 1 ? quiet + 1 : 0; if (quiet > 20) break;
  }
  return { tire, body: bodyMove(S), travel: [...t], rack, load: [...load], low: scene.low ?? T.ground, steps: i, turned: [S.roll, S.pitch], y: S.y };
}
/** Where every part has come to for a stance. */
export const posed = (s) => { const m = movesOf({ fl: s.travel[0], fr: s.travel[1], rl: s.travel[2], rr: s.travel[3], rack: s.rack }); return { ...m, body: s.body, stance: s }; };
/** What part of its way each wheel has used, 1 at the stop: up against bump, down against droop. */
export const used = (s) => s.travel.map((t, i) => (t > 0 ? t / BUMP[i >> 1] : -t / DROOP[i >> 1]));
