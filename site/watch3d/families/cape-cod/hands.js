// The hands: polished steel batons on a thin neck. On the picture each has a flat narrow top, round at both ends, and two flanks that
// slope away from it all round; the flank that looks to 6 is black and the rest is light, and that is what makes them stand out from
// the pale dial [R]. The minute hand's round hub lies on the hour hand's wider one, with the end of the pin in the middle.
//
// Every hand is drawn pointing to 12 and turned about the pin; heights and lengths come from dims.js. The tables are the Small's; dials.js
// gives the other sizes' and dials'. The time comes from the date passed to tick(), and nothing moves by dt.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, lathe, merge } from '../../kit/geo.js';
import { tablesFor } from './anchor.js';
import { brightSteel } from './finish.js';

const PALE = new THREE.Color(1.02, 1.2, 1.42);      // [R] gold on a dial is a paler yellow than the case's: (244, 227, 168) on the picture

/** The polished metal of hands and raised numerals, in the colour of the set of metals given (finish.js): steel or gold. tone: how light; card: how
 *  much of the dark side below is left; rough; floor: its own light in the display case; cap: the light above which it hardly grows brighter. */
export function cardSteel(M, rooms, trim, { tone = 1, card = 1, rough = 0.14, floor, cap = 0 } = {}) {
  // What a flank mirrors that looks to 6: a black card low on that side of the room. The polished steel's own room (rooms.js) is light all
  // round over the dial, and hands without a dark side sank into the pale plate; in the display case, where steel mirrors less, a paler one.
  const CARD = `
  #if defined( USE_ENVMAP )
  { vec3 away = inverseTransformDirection( reflect( - geometryViewDir, geometryNormal ), viewMatrix );
    float card = smoothstep( 0.12, 0.36, - away.y ) * ( 1.0 - smoothstep( 0.72, 0.9, away.z ) );
    outgoingLight *= 1.0 - ${card.toFixed(3)} * card * mix( 0.78, 0.93, smoothstep( 0.3, 0.7, envMapIntensity ) ); }
  #endif${cap ? `
  outgoingLight = min( outgoingLight, ${(cap * 0.92).toFixed(4)} + 0.08 * outgoingLight );` : ''}
  #include <opaque_fragment>`;
  const gold = trim.hand.emissive.getHex() !== 0xffffff, m = brightSteel(M.polished, rooms, { rough, floor: floor ?? (gold ? 0.26 : 0.14) }), base = m.onBeforeCompile;
  m.color.copy(trim.hand.color); m.emissive.copy(trim.hand.emissive);
  if (!gold) m.color.multiply(new THREE.Color(1.2, 1.17, 1.1));      // [R] steel: the flat tops and the hub are nearly as light as the dial on the picture
  else { m.color.multiply(PALE); m.emissive.multiply(PALE); }
  m.color.multiplyScalar(tone); m.emissive.multiplyScalar(tone);
  m.onBeforeCompile = (shader, renderer) => { base(shader, renderer); shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', CARD); };
  m.customProgramCacheKey = () => `cape-cod-hand ${card.toFixed(3)} ${cap}`;
  return m;
}

export default (size) => {
  const made = new Map();
  return { buildHands(kit) { const dial = kit.model?.dial || 'silver'; if (!made.has(dial)) made.set(dial, layout(size, dial)); return made.get(dial)(kit); } };
};

/** The hands of one dial of a size: gives their build(kit). */
function layout(size, dial) {
  const { D } = size, own = tablesFor(size, 'hands', dial), k = D.handW / 0.72;
  // NOT IN DIMS, mm on the Small, [R] on the front picture:
  //   top       half the width of the flat top          short   from the end of the top to the tip
  //   start     from the pin to where the baton is at its full width, hour and minute; round: how long its rounded end there is
  //   neck      the neck's half width
  const BATON = own('BATON', { top: 0.13 * k, short: 0.2 * k, start: [1.5 * k, 1.76 * k], round: 0.28 * k, neck: 0.1 * k });
  const HUB = own('HUB', { minute: 0.68 * k, hole: 0.25 * k, pin: 0.19 * k });      // [R] the minute hand's hub, the hole in it and the pin
  // White filling in place of the flat top, none on the Small: { half, from, short, lume } its half width, where it begins, how far short of the tip it ends, whether it glows
  const FILL = own('FILL', null), LENGTH = own('LENGTH', { hour: D.hourLen, minute: D.minuteLen });
  // Only for a size with D.secondsZ, and null for a dial of it that has none: { len, half, tail, tailHalf, hub, end }, end: its width at the tip against half; paddle { from, half }: a wide round end on the tail; color: lacquered
  const SECONDS = own('SECONDS', { len: D.secondsLen ?? LENGTH.minute * 0.85, half: 0.09 * k, tail: 2 * k, tailHalf: 0.13 * k, hub: 0.55 * k, end: 0.7 });
  // How light the metal is and how much of its dark side is left, where the pictures show it greyer and more even than the Small's
  const LOOK = own('LOOK', { tone: 1, card: 1, rough: 0.14 }), THIN = { tone: 0.62, card: 0.6, rough: 0.3, floor: 0.25 };      // [R] the steel seconds hand: an even grey line
  const EASE = 0.018, DROP = 0.55;       // [E] the eased edges; how much of a hand's thickness its flanks take
  // [E] each hand is as thick as the room to the next one allows
  const HOUR_T = Math.min(0.2, D.minuteZ - D.hourZ - 0.06), MINUTE_T = Math.min(0.2, (D.secondsZ ?? D.capZ) - D.minuteZ - 0.06);
  const SECONDS_T = D.secondsZ ? Math.min(0.1, D.capZ - D.secondsZ - 0.02) : 0;
  const ENDS = 14, RUN = 6;              // points on a round end and along a straight side

  /** The closed line of a baton, anticlockwise: half its width w, from y0 to y1, its two ends ovals r0 and r1 long. */
  function baton(w, y0, y1, r0, r1) {
    const p = [];
    for (let i = 0; i < RUN; i++) p.push([w, y0 + r0 + (y1 - r1 - y0 - r0) * i / RUN]);
    for (let i = 0; i < ENDS * 2; i++) { const a = Math.PI * i / (ENDS * 2); p.push([w * Math.cos(a), y1 - r1 + r1 * Math.sin(a)]); }
    for (let i = 0; i < RUN; i++) p.push([-w, y1 - r1 + (y0 + r0 - y1 + r1) * i / RUN]);
    for (let i = 0; i < ENDS * 2; i++) { const a = Math.PI * (1 + i / (ENDS * 2)); p.push([w * Math.cos(a), y0 + r0 + r0 * Math.sin(a)]); }
    return p;
  }
  /** The skin between lines of as many points at their heights, each [line, z], from the outside up and in. */
  const skin = (rows) => gridGeo(rows.length, rows[0][0].length, (i, j, o) => { const [p, z] = rows[i]; o[0] = p[j][0]; o[1] = p[j][1]; o[2] = z; }, null, { closedJ: true, flip: true });
  /** A line moved a part t of the way to another. */
  const toward = (a, b, t) => a.map((p, i) => [p[0] + t * (b[i][0] - p[0]), p[1] + t * (b[i][1] - p[1])]);

  /** A hand from z up: { steel, fill }. start: where it has its full width, hub: { r, hole } its round middle. */
  function hand(len, start, z, t, hub) {
    const w = D.handW / 2, { top, short, round, neck } = BATON, inner = FILL ? { half: FILL.half, from: FILL.from, short: FILL.short } : { half: top, from: start - round * 0.45, short };
    const y0 = start - round, zt = z + t, ze = zt - t * DROP;
    const out = baton(w, y0, len, round, w), lid = baton(inner.half, inner.from, len - inner.short, inner.half, inner.half), steep = Math.hypot(w - inner.half, t * DROP), e = EASE / steep;
    const flank = (s) => [toward(out, lid, s), ze + (zt - ze) * s], under = toward(out, lid, 0.3);
    const crown = 0.004, mid = lid.map(([, y]) => [0, Math.min(len - inner.short - inner.half, Math.max(inner.from + inner.half, y))]);
    // three lines close together round an edge give it a rounding that takes a light of its own
    const parts = [
      skin([[under, z], [out, z + EASE], [out, ze - EASE]]), skin([[out, ze - EASE], [toward(out, lid, e * 0.3), ze - EASE * 0.1], flank(e)]),
      skin([flank(e), flank(0.5), flank(1 - e)]), skin([flank(1 - e), [toward(out, lid, 1 - e * 0.15), zt - EASE * 0.12], [toward(lid, mid, 0.1), zt]]),
    ];
    let fill = null;
    if (FILL) {      // the steel ends in a low lip, and the white lies a little under it
      parts.push(skin([[toward(lid, mid, 0.1), zt], [toward(lid, mid, 0.12), zt - 0.05]]));
      fill = skin([[toward(lid, mid, 0.08), zt - 0.025], [mid, zt - 0.02]]);
    } else parts.push(skin([0.1, 0.4, 0.7, 1].map((s) => [toward(lid, mid, s), zt + crown * (1 - (1 - s) ** 2)])));
    // the neck: a slim bar with a round back, wider where it meets the baton, from under the hub into it
    const n = 9, r0 = hub.r - 0.12, r1 = start + 0.05, back = zt - t * 0.12;
    parts.push(gridGeo(12, n, (i, j, o) => {
      const r = r0 + (r1 - r0) * i / 11, a = Math.PI * j / (n - 1), grow = Math.max(0, (r - (y0 - 0.06)) / (r1 - y0 + 0.06)), half = neck + (w * 0.62 - neck) * grow * grow;
      o[0] = half * Math.cos(a); o[1] = r; o[2] = z + EASE + (back - z - EASE) * Math.sin(a) ** 0.7;
    }));
    parts.push(lathe([
      [[hub.hole, z], [hub.r - EASE, z]], [[hub.r - EASE, z], [hub.r, z + EASE], [hub.r, zt - 0.07]],
      [[hub.r, zt - 0.07], [hub.r - 0.012, zt - 0.045], [hub.r - 0.06, zt - 0.008]], [[hub.r - 0.06, zt - 0.008], [hub.r - 0.09, zt], [hub.hole + 0.02, zt]],
      [[hub.hole + 0.02, zt], [hub.hole, zt - 0.02], [hub.hole, z]],
    ], { segs: 96 }));
    return { steel: merge(parts), fill };
  }

  /** The wide round-ended piece behind the hub of the lacquered seconds hand, flat with an eased edge. */
  function paddleOf({ from, half }, tail, z, zt) {
    const line = baton(half, -tail, -from, half, half), mid = line.map(([, y]) => [0, Math.min(-from - half, Math.max(-tail + half, y))]);
    return skin([[toward(line, mid, 0.08), z], [line, z + EASE], [line, zt - EASE], [toward(line, mid, 0.08), zt], [toward(line, mid, 0.5), zt + 0.002], [mid, zt + 0.003]]);
  }

  /** The thin seconds hand with its tail: a flat top with a narrow bevel on either side, cut off square at both ends. */
  function needle(z) {
    const { len, half, end, tail, tailHalf, hub, paddle } = SECONDS, zt = z + SECONDS_T, rim = Math.min(0.04, SECONDS_T * 0.45), P = [], N = [], U = [], idx = [];
    const face = (n, ...v) => { const at = P.length / 3; for (const p of v) { P.push(...p); N.push(...n); U.push(0, 0); } for (let i = 2; i < v.length; i++) idx.push(at, at + i - 1, at + i); };
    const run = [[-tail, tailHalf], [-tail * 0.45, half], [len, half * end]], S = Math.SQRT1_2;
    // half the hand's section, from its foot over the bevel to the middle of the top
    const section = (s, [y, w]) => [[s * w, y, z], [s * w, y, zt - rim], [s * (w - rim), y, zt], [0, y, zt + 0.002]];
    for (const s of [1, -1]) {
      for (let i = 0; i < 2; i++) {
        const a = section(s, run[i]), b = section(s, run[i + 1]);
        [[s, 0, 0], [s * S, 0, S], [0, 0, 1]].forEach((n, k) => face(n, ...(s > 0 ? [a[k], b[k], b[k + 1], a[k + 1]] : [a[k + 1], b[k + 1], b[k], a[k]])));
      }
      for (const [at, d] of [[run[0], -1], [run[2], 1]]) { const c = [[0, at[0], z], ...section(s, at)]; face([0, d, 0], ...(s * d < 0 ? c : c.reverse())); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(idx);
    const more = paddle ? [paddleOf(paddle, tail, z, zt)] : [];
    return merge([g, ...more, lathe([[[HUB.hole, z], [hub, z], [hub, zt - 0.02]], [[hub, zt - 0.02], [hub - 0.03, zt], [HUB.hole, zt]], [[HUB.hole, zt], [HUB.hole, z]]], { segs: 72 })]);
  }

  return function buildHands({ M, metals, rooms, face, model }) {
    const group = new THREE.Group(), steel = cardSteel(M, rooms, metals.trim(model), LOOK), kept = [steel];
    const white = FILL && (FILL.lume ? M.lume.clone() : new THREE.MeshStandardMaterial({ metalness: 0, roughness: 0.6 }));
    if (white) { white.color.set(FILL.lume ? 0xa4a5a2 : 0xeeeeea); if (FILL.lume) white.userData.lume = { color: '#8fe6d2', strength: 0.7 }; kept.push(white); }
    const paint = SECONDS?.color && new THREE.MeshPhysicalMaterial({ color: SECONDS.color, metalness: 0, roughness: 0.45 });
    const thin = D.secondsZ && SECONDS && !paint && cardSteel(M, rooms, metals.trim(model), THIN);
    for (const m of [paint, thin]) if (m) kept.push(m);
    group.name = 'hands';
    const put = (name, parts) => {
      const h = new THREE.Group(); h.name = name; h.position.set(D.hubX, D.hubY, 0);
      for (const [geo, mat, what] of parts) if (geo) { const m = new THREE.Mesh(geo, mat); m.name = `${name}: ${what}`; m.castShadow = m.receiveShadow = true; h.add(m); }
      group.add(h); return h;
    };
    const h = hand(LENGTH.hour, BATON.start[0], D.hourZ, HOUR_T, { r: D.hubR, hole: HUB.hole }), m = hand(LENGTH.minute, BATON.start[1], D.minuteZ, MINUTE_T, { r: HUB.minute, hole: HUB.hole });
    const hour = put('hour', [[h.steel, steel, 'steel'], [h.fill, white, 'filling']]), minute = put('minute', [[m.steel, steel, 'steel'], [m.fill, white, 'filling']]);
    const seconds = D.secondsZ && SECONDS && put('seconds', [[needle(D.secondsZ), paint || thin, paint ? 'lacquer' : 'steel']]);
    // the pin with its domed end, on a post from the dial, and a dark floor in the hole round it
    const dome = Array.from({ length: 7 }, (_, i) => { const a = Math.PI / 2 * i / 6; return [HUB.pin * Math.cos(a), D.capZ - 0.06 + 0.06 * Math.sin(a)]; });
    const floor = D.minuteZ + MINUTE_T * 0.35;
    put('cap', [
      [merge([lathe([[[HUB.pin, D.hourZ], [HUB.pin, D.capZ - 0.06]], dome], { segs: 40 }), lathe([[[0.42 * k, D.dialZ - 0.02], [0.42 * k, D.hourZ + 0.03]]], { segs: 48 })]), steel, 'pin'],
      [lathe([[[HUB.hole + 0.03, floor], [HUB.pin - 0.02, floor]]], { segs: 40 }), metals.dark, 'hole'],
    ]);
    const turn = (deg) => -deg * Math.PI / 180;
    return { group, tick(date) {
      const s = date.getSeconds(), min = date.getMinutes() + (s + date.getMilliseconds() / 1000) / 60, hr = date.getHours() % 12 + min / 60;
      hour.rotation.z = turn(hr * 30); minute.rotation.z = turn(min * 6);
      if (seconds) seconds.rotation.z = turn((face(model).automatic ? Math.floor((s + date.getMilliseconds() / 1000) * 8) / 8 : s) * 6);      // quartz: a step a second; the automatic beats eight times
    }, dispose() { for (const m of kept) m.dispose(); } };
  };
}
