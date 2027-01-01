// The light on the wrist: every condition it can be seen in, as numbers, and what the reader may change of it
// (docs/watch3d-wrist-view.md, "The light"). A condition is no room and builds nothing: it says how strong and what colour the sun,
// the moon, a lamp, the sky and a room's own light are, and wrist.js hands that to the lamps, the room and the eye.
//
// Light adds up. So a room that was drawn by day and at dusk needs no third shader for golden hour or for the moon: what
// comes in at its windows (its picture by day), what its lamps give (its picture at dusk) and the sun's patches are each
// weighed and coloured, and summed (`lightly`, below). A room made for this (`open`) is given the sky itself.
//
// Outdoors light spans a million to one, from 0.001 lux without a moon to 100,000 in the sun, and the eye gets used to all of
// it. The numbers here are what is left after it has: a white dial comes to about 0.9 in the sun, 0.5 under a lamp, 0.09 by
// the full moon. By the moon the eye sees with its rods, which know no colour and see blue-green best; that is done to the
// finished picture (makeEye), since a grey lamp would still leave a red dial red.
import * as THREE from '../vendor/three.module.js';

const D = Math.PI / 180;

/** The conditions, by the word the address has for each (?lit=). `day` is the one most rooms open in, and goes unsaid; `dusk` is evening with the lamps lit. Most
 *  rooms have figures of their own for the two (`lit` in wrist.js). N goes to NIGHT (below) and back.
 *    said     its name in a few words; word: on its button
 *    sun      where the light stands: [how high, which way], in degrees; which way: 0 straight ahead of the wearer, 90 to the right,
 *             180 behind. moves: what of it the reader can move ('sun', 'moon', 'lamp', 'way': only which way), or nothing
 *    key      the light that casts a shadow: [share of the stage's own key lamp, colour, how soft its shadow's edge is, how dark the shadow]
 *    rim, back   a second and a third lamp, fainter and without a shadow of their own: { at: [how high, which way], share, color, wide }, wide as `lens` is for the first
 *    room     for a room with a day and a dusk: how much of each, by colour, and of the sun's patches on its floor
 *    open     for a room under this very light: the sky overhead and at the horizon, what the ground sends back, the glow round
 *             the sun [colour, how tight], and which lamps are lit (`src`: 1 ceiling panels, 2 a window, 3 a lamp, 4 a flame, 5 street lamps, 6 a photographer's set of many small lamps)
 *    hot      how bright the sun or the moon itself is in what the steel mirrors
 *    dark     how far the eye is into the night, 0 to 1: what lights itself goes down by it; lume: how strong lume looks then
 *    rods     how much the eye sees with its rods; hair: how lit the hairs of the arm are; grey: what steel made neutral takes on
 *    mirror   how many times brighter metal sees what is round it than paint is lit by it, for a light whose own lamp does nearly all the lighting (1)
 *    lens     how many degrees across what the light comes from is, a lamp, a window or the sun: what a domed crystal makes of it (kit/dome.js). None: it comes from
 *             the whole sky, or from nowhere in particular. `rim` and `back` have it as `wide`, and none where they stand for what a room sends back
 *    hung     in a room with windows of its own, how many metres off the lamp hangs that lights the watch: it lights that room too
 *    pane     in a room with windows of its own, what metal sees where the light comes from: [degrees wide, degrees tall or 0 for a round lamp, how bright] */
export const LIGHTS = {
  day: { said: 'By day', word: 'Day', sun: [52, -50], key: [1.40, 0xfffbf5, 4, 1], lens: 36, rim: { at: [21, 109], share: 0.22, color: 0xeef3ff, wide: 20 }, back: { at: [14, -145], share: 0.10, color: 0xfff4e6, wide: 30 }, mirror: 1.3,
    room: { day: [0.63, 0.63, 0.63], dusk: [0, 0, 0], sun: 1 } },
  dusk: { said: 'Evening, lamps lit', word: 'Evening', sun: [52, -50], key: [1.30, 0xffebc6, 3.5, 1], lens: 36, rim: { at: [21, 109], share: 0.10, color: 0xffd9b0, wide: 20 }, mirror: 1.9,
    room: { day: [0, 0, 0], dusk: [1.12, 1.30, 1.50], sun: 0 }, dark: 0.4, lume: 0.02, rods: 0.03, hair: 0.45, grey: [1.03, 0.99, 0.93] },
  desk: { said: 'Desk lamp', word: 'Lamp', sun: [53, -12], key: [1.75, 0xffead0, 4, 0.95], moves: 'lamp', lens: 1, mirror: 3.4, rim: { at: [32, 73], share: 2, color: 0xffe2c2, wide: 0.4 },
    room: { day: [0.02, 0.022, 0.028], dusk: [0.92, 0.94, 0.98], sun: 0 }, open: { zen: [0.038, 0.041, 0.045], hor: [0.048, 0.050, 0.053], ground: [0.042, 0.043, 0.044], src: 3, lamp: [17, 14.2, 10.8] },
    hair: 0.6, grey: [1.06, 1.0, 0.92] },
  office: { said: 'Office panels', word: 'Office', sun: [68, -122], key: [0.50, 0xf0f6ff, 6, 0.5], lens: 26, rim: { at: [51, 105], share: 0.42, color: 0xf0f6ff, wide: 22 },
    open: { zen: [0.32, 0.335, 0.345], hor: [0.30, 0.312, 0.32], ground: [0.19, 0.194, 0.194], src: 1, lamp: [7.4, 7.9, 8.2] }, hair: 0.8 },
  window: { said: 'Window light', word: 'Window', sun: [42, -80], key: [1.05, 0xf0f4ff, 6, 0.8], moves: 'way', lens: 44,
    room: { day: [0.74, 0.77, 0.82], dusk: [0, 0, 0], sun: 0 }, open: { zen: [0.25, 0.255, 0.265], hor: [0.21, 0.215, 0.225], ground: [0.18, 0.18, 0.18], src: 2, lamp: [3.3, 3.5, 3.8] }, hair: 0.75 },
  sun: { said: 'Sunny day', word: 'Sunny', sun: [46, -45], key: [2.7, 0xfff4e2, 2, 1], moves: 'sun', lens: 0.53, hot: 110,
    room: { day: [0.44, 0.465, 0.50], dusk: [0, 0, 0], sun: 2.2 }, open: { zen: [0.145, 0.182, 0.232], hor: [0.47, 0.52, 0.565], ground: [0.36, 0.345, 0.31], glow: [2.2, 2.1, 1.95, 26] }, hair: 1.25 },
  overcast: { said: 'Overcast', word: 'Overcast', sun: [80, -90], key: [0.22, 0xf5f8ff, 6, 0.25],
    room: { day: [0.55, 0.575, 0.605], dusk: [0, 0, 0], sun: 0 }, open: { zen: [0.90, 0.93, 0.97], hor: [0.45, 0.47, 0.495], ground: [0.24, 0.245, 0.245] }, hair: 0.85 },
  shade: { said: 'Open shade', word: 'Shade', sun: [70, -20], key: [0.24, 0xe8f3ff, 6, 0.4],
    open: { zen: [0.36, 0.45, 0.55], hor: [0.55, 0.61, 0.66], ground: [0.26, 0.28, 0.29] }, hair: 0.7 },
  golden: { said: 'Golden hour', word: 'Golden', sun: [15, -112], key: [2.2, 0xffc08a, 2, 1], moves: 'sun', lens: 0.53, hot: 80,
    room: { day: [0.60, 0.46, 0.29], dusk: [0.9, 0.8, 0.7], sun: 0 }, open: { zen: [0.23, 0.245, 0.285], hor: [0.62, 0.50, 0.36], ground: [0.25, 0.205, 0.155], glow: [2.8, 1.75, 0.85, 12] }, hair: 1, grey: [1.06, 0.99, 0.90] },
  blue: { said: 'Blue hour', word: 'Blue hour', sun: [24, -20], key: [0.12, 0xb4c6ff, 6, 0.4],
    room: { day: [0.076, 0.108, 0.155], dusk: [0.4, 0.38, 0.38], sun: 0 }, open: { zen: [0.062, 0.098, 0.165], hor: [0.145, 0.172, 0.22], ground: [0.038, 0.044, 0.060], glow: [0.20, 0.115, 0.075, 4] }, dark: 0.4, lume: 0.05, rods: 0.35, hair: 0.16 },
  moon: { said: 'Full moon', word: 'Full moon', sun: [44, -46], key: [0.34, 0xdde4f4, 2, 1], moves: 'moon', lens: 0.53, hot: 9,
    room: { day: [0.017, 0.0195, 0.0245], dusk: [0, 0, 0], sun: 2.2 }, open: { zen: [0.014, 0.0175, 0.0250], hor: [0.025, 0.0285, 0.0375], ground: [0.0140, 0.0150, 0.0172], glow: [0.09, 0.10, 0.118, 60] }, dark: 0.9, lume: 0.75, rods: 1, hair: 0.05 },
  dark: { said: 'New moon', word: 'New moon', sun: [60, -40], key: [0.004, 0xb4c4e8, 6, 0], moves: 'since',
    room: { day: [0.0011, 0.0013, 0.0018], dusk: [0, 0, 0], sun: 0 }, open: { zen: [0.0010, 0.0013, 0.0019], hor: [0.0014, 0.0017, 0.0023], ground: [0.0006, 0.0007, 0.0009] }, dark: 1, lume: 0.92, rods: 1, hair: 0.004 },
  street: { said: 'Street lamps', word: 'Street', sun: [58, 40], key: [0.62, 0xffbe7c, 2, 1], moves: 'lamp', lens: 3, rim: { at: [43, -150], share: 0.4, color: 0xffbe7c, wide: 2.4 },
    open: { zen: [0.016, 0.0155, 0.018], hor: [0.064, 0.050, 0.041], ground: [0.058, 0.042, 0.027], src: 5, lamp: [9, 5.8, 3.0] }, dark: 0.5, lume: 0.02, rods: 0.3, hair: 0.2, grey: [1.12, 0.98, 0.80] },
  candle: { said: 'Candlelight', word: 'Candle', sun: [24, 40], key: [1.5, 0xffb06c, 3, 1], moves: 'lamp', lens: 3, rim: { at: [42, -58], share: 0.7, color: 0xffb06c, wide: 3 },
    room: { day: [0.0015, 0.0018, 0.0025], dusk: [0.62, 0.50, 0.38], sun: 0 }, open: { zen: [0.036, 0.024, 0.0135], hor: [0.075, 0.050, 0.028], ground: [0.090, 0.060, 0.033], src: 4, lamp: [15, 8.6, 3.4] }, dark: 0.4, lume: 0.015, rods: 0.12, hair: 0.2, grey: [1.14, 0.98, 0.78] },
  jewel: { said: 'Jeweller\u2019s lamps', word: 'Jewel box', sun: [56, -28], key: [1.15, 0xfffaf0, 1.1, 0.9], moves: 'lamp', lens: 2,
    open: { zen: [0.13, 0.133, 0.138], hor: [0.10, 0.102, 0.106], ground: [0.15, 0.15, 0.15], src: 6, lamp: [15, 14.8, 14.3] }, hair: 0.9 },
};
export const FIRST = { lit: '', sun: null, bright: 0, warm: 0 };
const has = (list, k) => Object.prototype.hasOwnProperty.call(list, k), hold = (n, a, b) => Math.max(a, Math.min(b, n));
/** How far each can be moved. since: minutes since the lume was last in the light. */
export const RANGE = { high: [3, 86], way: [-180, 180], bright: [-100, 100], warm: [-100, 100], since: [0, 600] };

/** The light N goes to out of any other, and out of it back to that one; ?night=1 in the address. By a full moon lume glows at nearly its strongest and the arm, the
 *  watch and the place are still there to be seen: under a new moon only the lume is, and by blue hour it hardly glows. Every scene has it. */
export const NIGHT = 'moon';
/** The light in `asked` (?lit=, ?sun=, ?bright=, ?warm=, ?night=), or `now`'s where it asks for none. One the scene has not got gives way to the scene's day, and evening to
 *  the scene's own evening. night: true or '1' for NIGHT, anything else said for the light before it. under: while it is NIGHT, the light to come back to, as it was left;
 *  ?lit= beside ?night=1 is that one, and the rest of the words are the night's. */
export function lightOf(asked, now, scene) {
  const a = asked || {}, said = a.lit !== null && a.lit !== undefined, was = now.lit === NIGHT ? now.under || FIRST : now;
  const offered = (k) => has(LIGHTS, k) && !!LIGHTS[k].key && scene.lights.includes(k), here = (k) => (offered(k) ? k : scene.own[k === 'dusk' ? 1 : 0]);
  const night = offered(NIGHT) && (a.night !== null && a.night !== undefined ? a.night === true || a.night === '1' : (said ? a.lit : now.lit) === NIGHT);
  const by = here(said && a.lit !== NIGHT ? a.lit : was.lit), day = by === was.lit ? was : { ...FIRST, lit: by }, lit = night ? NIGHT : by;
  const number = (v, r, n_) => { if (v === 'usual') return 0; const n = v === null || v === undefined || v === '' ? NaN : Number(v); return Number.isFinite(n) ? Math.round(hold(n, ...r)) : n_; };
  const usual = !night ? day : now.lit === NIGHT ? now : FIRST;      // another light begins as it is meant
  let sun = a.sun === undefined ? usual.sun : null;
  if (typeof a.sun === 'string' || Array.isArray(a.sun)) {
    const [h, w] = (Array.isArray(a.sun) ? a.sun : a.sun.split(',')).map(Number), m = LIGHTS[lit].moves;
    if (m === 'since') sun = Number.isFinite(h) ? [Math.round(hold(h, ...RANGE.since)), 0] : null;
    else if (m && Number.isFinite(h) && Number.isFinite(w)) sun = [Math.round(hold(h, ...RANGE.high)), Math.round(hold(w, ...RANGE.way))];
  }
  return { lit, sun, bright: number(a.bright, RANGE.bright, usual.bright), warm: number(a.warm, RANGE.warm, usual.warm), under: night ? { lit: day.lit, sun: day.sun, bright: day.bright, warm: day.warm } : null };
}
/** The same as the address has it: only what is not usual. */
export const inWords = (l) => {
  const night = l.lit === NIGHT, lit = night ? l.under && l.under.lit : l.lit;
  return { ...(night ? { night: '1' } : {}), ...(lit && lit !== 'day' ? { lit } : {}), ...(l.sun ? { sun: LIGHTS[l.lit].moves === 'since' ? String(l.sun[0]) : l.sun.join(',') } : {}), ...(l.bright ? { bright: String(l.bright) } : {}), ...(l.warm ? { warm: String(l.warm) } : {}) };
};

/** The way to a light that stands h degrees high and w degrees round, in the room's axes (x right, y ahead, z up). */
export const wayTo = ([h, w]) => [Math.sin(w * D) * Math.cos(h * D), Math.cos(w * D) * Math.cos(h * D), Math.sin(h * D)];
/** What is left of a low sun's light, and its colour: it comes through more air. h: degrees high; at: where the condition has it. */
function through(h, at) {
  const air = (x) => 1 / (Math.sin(Math.max(x, 1) * D) + 0.15 * (Math.max(x, 1) + 3.885) ** -1.253), more = air(h) - air(at);
  return [0.10, 0.17, 0.36].map((k) => Math.exp(-k * more * 0.55));
}
/** How strong lume looks, minutes after it was last in the light: it fades as one over the time, fast and then ever more slowly, and the
 *  eye, getting used to the dark over half an hour, makes up for a part of that. */
export const lumeAfter = (min) => (1 / (1 + min / 6) ** 0.85) ** 0.42;

/** How bright a dark place is beside a room by day, 0 to 1: the sky, the horizon and the ground as metal sees them, or what the lamps give a room that has no sky here, and
 *  what the lamps add. The room's map is made as bright as by day and its strength is this (mapOf and dusken in wrist.js), so what mirrors the room looks the same either
 *  way, and what a watch brings of its own, the room some gold and steel carries with it, goes down with the light. With the strength left at 1 it shone in the dark. */
/** What a lamp-lit room comes to beside the same room by day (the rooms' shaders). */
export const DUSK = 0.085;
const lum = (v) => 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
const amid = (c) => {
  const round = c.open ? 0.42 * lum(c.open.hor) + 0.30 * lum(c.open.zen) + 0.12 * lum(c.open.ground) : (lum(c.room.day) + DUSK * lum(c.room.dusk)) * (c.mirror || 1);
  return Math.min(1, (round + 0.05 * (c.key[0] + (c.rim ? c.rim.share : 0))) / 0.55);
};

const other = (l, dir) => (l ? { ...l, dir: wayTo(l.at) } : { dir, share: 0, color: 0xffffff });
/** A light as it is now in a scene: a condition with the reader's own changes and the scene's own numbers over it, all of it figures. */
export function resolve(look, scene, name = look.lit) {
  const c = { ...LIGHTS[name], ...((scene.lit || {})[name] || {}) }, at = c.moves === 'since' ? null : look.sun, sun = at ? (c.moves === 'way' ? [c.sun[0], at[1]] : at) : c.sun;
  const air = c.moves === 'sun' ? through(sun[0], c.sun[0]) : [1, 1, 1], color = new THREE.Color(c.key[1]); color.setRGB(color.r * air[0], color.g * air[1], color.b * air[2]);
  // a low sun reddens what is near it and dims the sky
  const o = c.open || {}, tinted = (v, k) => v && [0, 1, 2].map((i) => v[i] * ((1 - k) + k * air[i])).concat(v.slice(3));
  return { name, ...c, dir: wayTo(sun), stands: sun, key: { share: c.key[0], color, soft: c.key[2], shade: c.key[3], wide: c.lens || 0 },
    rim: other(c.rim, [-0.5, 0.6, 0.6]), back: other(c.back, [0.6, -0.2, -0.3]),
    room: c.room ? { ...c.room, day: tinted(c.room.day, 0.6) } : null, open: { zen: tinted(o.zen, 0.5), hor: tinted(o.hor, 0.7), ground: tinted(o.ground, 0.8), glow: tinted(o.glow, 1) || [0, 0, 0, 1], src: o.src || 0, lamp: o.lamp || [0, 0, 0] },
    dark: c.dark || 0, env: c.dark ? amid(c) : 1, lume: c.lume || 0, rods: c.rods || 0, hair: c.hair ?? 1, grey: c.grey || [1, 1, 1], lens: !!c.lens };
}

/** The sun or the moon itself in what the steel mirrors, as wide as the eye sees it: with the glare round it, some 2 degrees and not half a one. */
const BLAZE = 'uniform vec3 hot; vec3 blaze( vec3 d ) { float k = max( dot( d, sunWay ), 0.0 ); return hot * ( pow( k, 2600.0 ) + 0.05 * pow( k, 220.0 ) + 0.006 * pow( k, 30.0 ) ); }';
/** What stands where a room's light comes from, as metal sees it: a window with one bar, or a round lamp. Paint has its light from the lamp that casts the shadows. */
const PANE = `uniform vec3 lampLit; vec3 paneAt( vec3 d, vec3 c, float gain ) {
    float k = dot( d, sunWay ); if ( k < 0.1 ) return c;
    vec3 r = normalize( vec3( sunWay.y, - sunWay.x, 0.0 ) ), u = cross( r, sunWay ); vec2 q = vec2( dot( d, r ), dot( d, u ) ) / k, e = abs( q ) - pane.xy;
    float a = pane.y > 0.0 ? smoothstep( 0.012, -0.012, max( e.x, e.y ) ) * smoothstep( 0.008, 0.018, abs( q.x ) ) : smoothstep( pane.x, pane.x * 0.8, length( q ) );
    return mix( c, gain * vec3( pane.z ) * mix( vec3( 1.0 ), lampLit, 0.6 ) * ( pane.y > 0.0 ? 1.0 + 0.2 * q.y / pane.y : 1.0 ), a );
  }`;
/** Who wears the watch, as it sees them: how much of the way d is their shoulders and head. */
export const WEARER = `float wearer( vec3 d ) {
    float b = atan( d.x, - d.y ), h = asin( clamp( d.z, -1.0, 1.0 ) ), them = min( max( abs( b ) - 0.62, h - 0.62 + 0.25 * b * b ), length( vec2( b, ( h - 0.80 ) * 0.8 ) ) - 0.24 );
    return smoothstep( 0.05, -0.05, them ) * step( 0.0, - d.y );
  }`;
/** The sky and the lamps of a light as a shader reads them, for a room that stands under them (`open`): openAt(d) is what comes from the
 *  way d, in the room's axes; openOn(n) what falls on a matt face that looks along n, beside a white one in the day. */
export const OPEN = `
  uniform vec3 zen, hor, ground, sunWay, lamp; uniform vec4 glow, second; uniform float src, mirror;
  #ifdef STEEL
    #define SEEN mirror
    #define ONCE 1.0
  #else      // paint has a desk lamp's or a ceiling panel's light already, from the lamp that casts the shadows, and under a domed crystal it must come through the glass (dome.js): not a second time from here
    #define SEEN 1.0
    #define ONCE ( src == 3.0 ? 0.12 : src == 1.0 ? 0.35 : 1.0 )
  #endif
  ${BLAZE} ${WEARER}
  vec3 skyAt( vec3 d ) {
    float up = max( d.z, 0.0 ); vec3 c = mix( mix( hor, zen, pow( up, 0.55 ) ), ground, smoothstep( 0.02, -0.10, d.z ) ) * SEEN;
    float near = max( dot( d, sunWay ), 0.0 ); return c + glow.rgb * ( pow( near, glow.w ) + 0.30 * pow( near, max( glow.w * 0.12, 1.5 ) ) ) * smoothstep( -0.12, 0.05, d.z );
  }
  vec3 openAt( vec3 d ) {
    vec3 c = skyAt( d );
    if ( src == 0.0 ) {      // what stands on the horizon out of doors, low and dark: it is what draws a line in polished steel
      float a = atan( d.x, d.y ), rise = 0.075 + 0.030 * sin( a * 3.0 + 0.7 ) + 0.022 * sin( a * 7.0 + 2.0 ) + 0.012 * sin( a * 17.0 );
      c = mix( c, SEEN * ground * vec3( 0.46, 0.50, 0.47 ), smoothstep( rise + 0.010, rise - 0.010, d.z ) * smoothstep( -0.05, -0.02, d.z ) );
    }
    if ( src > 0.5 && src < 4.5 && d.z > -0.05 ) {      // a room's walls: doors, shelves and what stands before them, some pale and some dark
      float a = atan( d.x, d.y ) * 1.9, b = smoothstep( -0.12, 0.12, sin( a * 1.7 + 0.6 ) + 0.6 * sin( a * 3.1 + 2.0 ) ); c *= mix( mix( 0.50, 1.55, b ), 1.0, smoothstep( 0.46, 0.52, d.z ) );
    }
    {
      // and who wears the watch, between it and the sky behind
      c = mix( c, SEEN * ground * vec3( 0.32, 0.34, 0.38 ), wearer( d ) * ( src == 1.0 ? 0.6 : 1.0 ) );
    }
    c += blaze( d );
    if ( src == 1.0 && d.z > 0.2 ) {      // panels let into a ceiling
      vec2 q = d.xy / d.z * 1.55 + vec2( 0.55, 0.35 ), p = abs( fract( q / vec2( 1.8, 2.4 ) + 0.5 ) - 0.5 ) * vec2( 1.8, 2.4 ); float s = 0.012 + 0.01 * length( q );
      c = mix( c, max( ONCE * lamp, c ), smoothstep( 0.30 + s, 0.30 - s, p.x ) * smoothstep( 0.60 + s, 0.60 - s, p.y ) * smoothstep( 6.5, 4.5, length( q ) ) );
    } else if ( src == 2.0 ) {      // a window with two panes, brighter towards the sky
      vec3 a = normalize( vec3( sunWay.xy, 0.34 * length( sunWay.xy ) ) ), r = normalize( vec3( a.y, - a.x, 0.0 ) ), u = cross( r, a ); float k = dot( d, a );
      if ( k > 0.05 ) { vec2 q = vec2( dot( d, r ), dot( d, u ) ) / k, e = abs( q ) - vec2( 0.62, 0.52 );
        c = mix( c, lamp * mix( 0.62, 1.12, smoothstep( -0.5, 0.5, q.y ) ), smoothstep( 0.015, -0.015, max( e.x, e.y ) ) * smoothstep( 0.022, 0.034, abs( q.x ) ) ); }
    } else if ( src == 6.0 ) {      // rows of small lamps all round and over the watch, and two tall soft boxes
      float h = asin( clamp( d.z, -1.0, 1.0 ) ), row = floor( h / 0.26 ), a = atan( d.x, d.y ), n = max( floor( 6.2832 * cos( ( row + 0.5 ) * 0.26 ) / 0.30 ), 1.0 ), q = a / 6.2832 * n + 0.5 * mod( row, 2.0 );
      vec2 p = vec2( ( fract( q ) - 0.5 ) * 6.2832 / n * cos( h ), ( fract( h / 0.26 ) - 0.5 ) * 0.26 );
      if ( h > 0.10 ) c += lamp * smoothstep( 0.040, 0.030, length( p ) ) * ( 1.0 - 0.9 * wearer( d ) );
      vec2 b = abs( vec2( abs( a + 0.35 ) - 1.25, h - 0.62 ) ) - vec2( 0.11, 0.42 ); c = mix( c, 0.17 * lamp, smoothstep( 0.03, -0.03, max( b.x, b.y ) ) );
    } else if ( src > 2.5 ) {      // a lamp, a flame, a row of street lamps: what of it is wide enough to be seen in the steel, and the air round it
      float k = dot( d, sunWay ), wide = src == 3.0 ? 0.978 : src == 4.0 ? 0.9985 : 0.9975;
      c += ONCE * lamp * ( smoothstep( wide, mix( wide, 1.0, 0.35 ), k ) + ( src == 4.0 ? 0.030 : src == 3.0 ? 0.034 : 0.004 ) * pow( max( k, 0.0 ), 5.0 ) );
      #ifdef STEEL      // the other lamp or flame
        if ( src < 4.5 ) c += lamp * second.w * smoothstep( 0.9975, 0.9988, dot( d, second.xyz ) );
      #endif
      if ( src == 5.0 ) for ( int i = 0; i < 3; i ++ ) { float t = float( i ), s = i == 1 ? -1.0 : 1.0; vec3 a = normalize( vec3( sunWay.x * s - sunWay.y * 0.5 * s, sunWay.y * s + sunWay.x * 0.5, sunWay.z * ( 0.42 - 0.12 * t ) ) ); c += lamp * ( 0.8 - 0.2 * t ) * smoothstep( 0.9985, 0.9994, dot( d, a ) ); }
    }
    return c;
  }
  vec3 openOn( vec3 n ) {
    vec3 e = SEEN * mix( ground, 0.55 * hor + 0.45 * zen, 0.5 + 0.5 * n.z ) + glow.rgb * ( 3.0 / ( glow.w + 3.0 ) + 0.30 * 3.0 / ( max( glow.w * 0.12, 1.5 ) + 3.0 ) ) * max( dot( n, sunWay ), 0.0 );
    if ( src == 6.0 ) e += lamp * 0.044 * ( 0.5 + 0.5 * n.z ); else if ( src == 1.0 ) e += ONCE * lamp * 0.062 * max( 0.35 + 0.65 * n.z, 0.0 ); else if ( src == 2.0 ) e += lamp * 0.22 * max( dot( n, sunWay ), 0.0 ); else if ( src > 2.5 ) e += lamp * ( src == 3.0 ? 0.022 : 0.012 ) * max( dot( n, sunWay ), 0.0 );
    return e;
  }`;
/** After OPEN too. metal(c): light and dark pulled apart for metal, as in the other rooms (forSteel in wrist-room.js), round what the sky and the ground come to; most of
 *  the sky's blue goes, or gold turns olive. */
export const METAL = `
  vec3 metal( vec3 c ) {
    float l = max( dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ), 1e-5 ), middle = SEEN * dot( 0.42 * hor + 0.30 * zen + 0.12 * ground, vec3( 0.2126, 0.7152, 0.0722 ) );
    return mix( c, vec3( l ), mix( 0.2, 0.75, smoothstep( 0.0, 0.25, ( c.b - c.r ) / l ) ) ) * clamp( pow( l / middle, 0.8 ), 0.18, 1.7 );
  }`;
/** How much of the light with a shadow gets past the arm to p. */
const HELD = `
  uniform vec3 sunOn; uniform float spread, own; uniform mat3 toRoom;
  float limb_( vec3 A, vec3 B, float ra, float rb, float m, float rc ) {
    float far = max( dot( 0.5 * ( A + B ), sunWay ), 0.0 ), s = 0.004 + spread * far; if ( dot( B, sunWay ) < 0.0 && dot( A, sunWay ) < 0.0 ) return 1.0;
    A -= dot( A, sunWay ) * sunWay; B -= dot( B, sunWay ) * sunWay; vec3 w = B - A; float u = clamp( - dot( A, w ) / max( dot( w, w ), 1e-5 ), 0.0, 1.0 ), r = u < m ? mix( ra, rb, u / m ) : rc;
    return mix( 1.0 - min( 1.0, r / s * 1.2 ), 1.0, smoothstep( r - s, r + s, length( A + u * w ) ) );
  }
  float held( vec3 p ) {
    vec3 E = toRoom * own * vec3( -0.285, -0.001, -0.041 ) - p;
    return min( limb_( E, toRoom * own * vec3( 0.15, -0.005, -0.012 ) - p, 0.047 * own, 0.031 * own, 0.633, 0.042 * own ), limb_( E, toRoom * own * vec3( -0.76, -0.181, 0.059 ) - p, 0.047 * own, 0.06 * own, 1.0, 0.06 * own ) );
  }`;
/** In a room with windows of its own: the lamp that lights the watch hangs in that room, `hung` metres off, so it lights the table and the walls too, less the
 *  further they are. Only in what the camera sees: the map the watch is lit by is measured with that lamp apart. */
const HUNG = `
  uniform vec4 hung;
  vec3 overhead( vec3 p, vec3 n ) {
    vec3 l = sunWay * hung.w - p; float d2 = dot( l, l );
    return hung.rgb * hung.w * hung.w / max( d2, 0.16 ) * max( dot( n, l * inversesqrt( max( d2, 1e-4 ) ) ), 0.0 ) * held( p );
  }`;
/** For a place made for these lights (wrist-garden.js, wrist-office.js), after OPEN. sunOn: the light with a shadow, on a white face square to it. beyond: what is
 *  past the place, the sun on far trees or what a window shows. lamps: how much of its own lamps and screens is on. spread: how fast a shadow's edge softens
 *  with the distance. held(p): how much of that light gets past the arm to p, as wrist-room.js draws the arm's shadow. */
export const PLACE = `
  uniform vec3 beyond; uniform float lamps; ${HELD}`;
/** The uniforms of both kinds of room, and how a resolved light fills them. */
export const makeShine = () => ({ byDay: { value: new THREE.Vector3() }, byDusk: { value: new THREE.Vector3() }, bySun: { value: 1 }, zen: { value: new THREE.Vector3() }, hor: { value: new THREE.Vector3() }, ground: { value: new THREE.Vector3() }, sunWay: { value: new THREE.Vector3(0, 0, 1) }, hot: { value: new THREE.Vector3() },
  lamp: { value: new THREE.Vector3() }, glow: { value: new THREE.Vector4(0, 0, 0, 1) }, src: { value: 0 }, mirror: { value: 1 }, second: { value: new THREE.Vector4() }, pane: { value: new THREE.Vector3() }, lampLit: { value: new THREE.Vector3() }, hung: { value: new THREE.Vector4() }, sunOn: { value: new THREE.Vector3() }, beyond: { value: new THREE.Vector3() }, lamps: { value: 0 }, spread: { value: 0 } });
export function shine(u, l) {
  if (l.room) { u.byDay.value.set(...l.room.day); u.byDusk.value.set(...l.room.dusk); u.bySun.value = l.room.sun; }
  for (const k of ['zen', 'hor', 'ground', 'lamp']) u[k].value.set(...(l.open[k] || [0, 0, 0]));
  u.glow.value.set(...l.open.glow); u.src.value = l.open.src; u.mirror.value = l.mirror || 1; u.sunWay.value.set(...l.dir); u.hot.value.set(l.key.color.r, l.key.color.g, l.key.color.b).multiplyScalar(l.hot || 0); u.sunOn.value.set(l.key.color.r, l.key.color.g, l.key.color.b).multiplyScalar(l.key.share * 2.3 / Math.PI);
  u.second.value.set(...l.rim.dir, l.rim.wide ? Math.min(1, l.rim.share) : 0); const [across, tall, bright] = l.pane || [0, 0, 0]; u.pane.value.set(Math.tan(across * D / 2), Math.tan(tall * D / 2), bright);
  { const { r, g, b } = l.key.color, most = Math.max(r, g, b, 1e-4); u.lampLit.value.set(r / most, g / most, b / most); }
  { const on = l.hung ? u.sunOn.value : null; u.hung.value.set(...['x', 'y', 'z'].map((k) => (on ? on[k] / Math.max(u.byDusk.value[k], 1e-3) : 0)), l.hung || 0); }
  u.beyond.value.set(...(l.beyond || l.open.hor || [0, 0, 0])); u.lamps.value = l.lamps || 0; u.spread.value = Math.tan((l.key.wide || 40) * D / 2);
}

/** What a room's shader needs to be drawn in any light: its own text, twice. By day (dusk 0) it is what comes in at the windows, at
 *  dusk (1) what the lamps give; each is weighed (byDay, byDusk) and they are summed, as light is. The text itself is not changed for the
 *  two looks it has of its own: this is another program, made when it is first wanted. */
export function lightly(fragment) {
  return fragment.replace(/uniform (float own|mat3 toRoom);/g, '').replace(/uniform float dusk;/, `float dusk; uniform vec3 byDay, byDusk, sunWay; uniform float bySun, mirror; uniform vec3 pane; vec4 drawn_; ${BLAZE} ${PANE} ${HELD} ${HUNG}`)
    .replace('return e;', 'return hung.w > 0.0 && dusk > 0.5 && glare <= 1.0 ? e + overhead( p, n ) : e;')
    .replace(/void main\(\)\s*\{/, 'void one_() {').replaceAll('gl_FragColor', 'drawn_')
    .replace(/(float s = )(\( 1\.0 - dusk \) \* \( 1\.0 - dusk \) \* sunAt)/, '$1bySun * $2') + `
    void main() {
      dusk = 0.0; one_(); vec4 a = drawn_;
      dusk = 1.0; one_(); gl_FragColor = vec4( a.rgb * byDay + drawn_.rgb * byDusk, a.a );
      #ifdef STEEL
        gl_FragColor.rgb *= mirror;
        if ( glare > 1.0 && pane.z > 0.0 ) gl_FragColor.rgb = paneAt( normalize( vP - vec3( 0.0, 0.0, 0.02 ) ), gl_FragColor.rgb, gain );
      #endif
      if ( glare > 1.0 ) gl_FragColor.rgb += gain * blaze( normalize( vP - vec3( 0.0, 0.0, 0.02 ) ) );      // the watch is in the sun, so it sees it
    }`;
}

/** The colours a warmer or cooler light gives a white wall: warm, -100 (cool) to 100, about 2,000 K either way. */
export const warmth = (n) => { const k = n / 100; return k >= 0 ? [1 + 0.10 * k, 1 - 0.035 * k, 1 - 0.36 * k] : [1 + 0.20 * k, 1 + 0.045 * k, 1 - 0.20 * k]; };
/** How many times brighter: two stops at the most, either way. */
export const brighter = (n) => 2 ** (n / 50);

/** The eye, over the finished picture and before the lume's halo: how much of it is seen with the rods, and the light made warmer or
 *  cooler. Drawn only when there is some of either. */
export function makeEye(renderer) {
  let copy = null, w = 0, h = 0; const size = new THREE.Vector2(), at = new THREE.Vector2();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending,
    uniforms: { seen: { value: null }, rods: { value: 0 }, tint: { value: new THREE.Vector3(1, 1, 1) }, from: { value: at }, over: { value: new THREE.Vector2() } },
    vertexShader: 'void main() { gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
    fragmentShader: `uniform sampler2D seen; uniform float rods; uniform vec3 tint; uniform vec2 from, over;
      void main() {
        vec4 was = texture2D( seen, ( gl_FragCoord.xy - from ) * over ); vec3 c = was.rgb;
        c = mix( c / 12.92, pow( ( c + 0.055 ) / 1.055, vec3( 2.4 ) ), step( 0.04045, c ) );
        c *= mix( tint, vec3( 1.0 ), smoothstep( 0.8, 1.0, min( c.r, min( c.g, c.b ) ) ) );      // what is burnt out stays white
        // rods see no red, and blue-green best; what is bright enough for the cones, as lume is, keeps its colour
        float y = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ), v = dot( c, vec3( 0.05, 0.53, 0.42 ) );
        c = mix( c, v * vec3( 0.74, 0.92, 1.24 ), rods * ( 1.0 - smoothstep( 0.10, 0.42, max( y, 0.6 * max( c.g, c.b ) ) ) ) );
        c = clamp( c, 0.0, 1.0 ); c = mix( c * 12.92, 1.055 * pow( max( c, 1e-5 ), vec3( 1.0 / 2.4 ) ) - 0.055, step( 0.0031308, c ) );
        // no steps in a dark wall: a grain finer than one step of the screen's
        float n = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) - 0.5;
        gl_FragColor = vec4( c + n / 255.0, was.a );
      }` });
  const quad = new THREE.Mesh(g, m), scene = new THREE.Scene(), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; scene.add(quad);
  return {
    /** box: the part of the picture it is for, { x, y, w, h } in the canvas's pixels from its lower left; all of it if left out. */
    look({ rods, tint }, box = null) {
      if (!rods && !tint) return false;
      renderer.getDrawingBufferSize(size); const x = box ? box.x : 0, y = box ? box.y : 0, bw = box ? box.w : size.x, bh = box ? box.h : size.y;
      if (!copy || w !== bw || h !== bh) { if (copy) copy.dispose(); copy = new THREE.FramebufferTexture(bw, bh); copy.minFilter = copy.magFilter = THREE.NearestFilter; w = bw; h = bh; }
      renderer.copyFramebufferToTexture(copy, at.set(x, y));
      m.uniforms.seen.value = copy; m.uniforms.rods.value = rods; m.uniforms.over.value.set(1 / bw, 1 / bh); if (tint) m.uniforms.tint.value.set(...tint); else m.uniforms.tint.value.set(1, 1, 1);
      const clear = renderer.autoClear, shadows = renderer.shadowMap.autoUpdate; renderer.autoClear = false; renderer.shadowMap.autoUpdate = false;
      try { renderer.render(scene, flat); } finally { renderer.autoClear = clear; renderer.shadowMap.autoUpdate = shadows; }
      return true;
    },
    dispose() { if (copy) copy.dispose(); g.dispose(); m.dispose(); },
  };
}
