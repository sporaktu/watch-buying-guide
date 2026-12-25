// The hands: two swords of blued steel, of rhodium on the black and the grey dial, or of gold on the gold one. Each blade is a gentle dome across, straight sides widening from
// the hub to a shoulder, then a short sharp point; each sits on a round hub of its own with a rounded rim, the minute hand's on top, and a
// polished steel pin stands in the middle. Lengths and heights are D's; widths and hubs are read off the macros, see SHAPE.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';
import { lifted } from './finish.js';

const DEG = Math.PI / 180, f = (v) => v.toFixed(4);

// NOT IN DIMS: the hands' own shape. [R] WSTA0106-4 and WSTA0138-4 (82.4 px a mm), WSTA0107-3 and WSTA0137-4 (93.6), each hand turned
// upright: root: how wide 1 mm from the middle; wide: at the shoulder; point: from the shoulder to the tip; hub, disc: the radii of the hour
// hand's hub and of the minute hand's. D.hourW and D.minuteW (0.95 and 0.78, 0.86 and 0.62) are wider than any of the pictures show.
// date: WSTA0053-3 (67.9 px a mm), stamped: WGTA0346-3 (59.6), mini: WGTA0336-4 (90.8). open: D.openX, by which the shape is chosen. long: the
// hands' reach where D's is off (7.0 and 10.0, 5.4 and 8.4, 2.95 and 4.2). second: the seconds hand's bar [at the hub, at the end], its counterweight likewise, that one's corners, its hub; line: only for that line's watches; pin: its radius and 0.028 of air round it
const SHAPE = {
  date: { open: 11.1, hour: { root: 0.47, wide: 0.72, point: 0.75, long: 7.1 }, minute: { root: 0.43, wide: 0.67, point: 0.62, long: 10.1 }, hub: 1.28, disc: 0.97, pin: 0.32,
    second: { bar: [0.28, 0.19], tail: [0.33, 0.39], corner: 0.07, hub: 0.606 } },
  stamped: { open: 10, hour: { root: 0.42, wide: 0.75, point: 0.77, long: 5.53 }, minute: { root: 0.18, wide: 0.49, point: 0.5, long: 8.48 }, hub: 1.02, disc: 0.76, pin: 0.34 },
  mini: { open: 5.2, hour: { root: 0.34, wide: 0.59, point: 0.62, long: 3.06 }, minute: { root: 0.23, wide: 0.46, point: 0.48, long: 4.14 }, hub: 0.91, disc: 0.77, pin: 0.277 },
  large: { open: 9.1, hour: { root: 0.47, wide: 0.69, point: 0.69 }, minute: { root: 0.43, wide: 0.64, point: 0.77 }, hub: 1.01, disc: 0.79 },
  small: { open: 7.6, hour: { root: 0.38, wide: 0.6, point: 0.6 }, minute: { root: 0.25, wide: 0.49, point: 0.5 }, hub: 0.93, disc: 0.75 },
  // the Tank Française [R] macros flattened at 100 px a mm: WSTA0129-4, WSTA0105-3, WSTA0067-6
  francaiseSmall: { line: 'francaise', open: 7.05, hour: { root: 0.32, wide: 0.53, point: 0.53 }, minute: { root: 0.27, wide: 0.44, point: 0.48 }, hub: 0.86, disc: 0.65, pin: 0.258 },
  francaiseMedium: { line: 'francaise', open: 9, hour: { root: 0.41, wide: 0.65, point: 0.7 }, minute: { root: 0.41, wide: 0.61, point: 0.78 }, hub: 0.9, disc: 0.78, pin: 0.258 },
  francaiseLarge: { line: 'francaise', open: 10.35, hour: { root: 0.44, wide: 0.79, point: 0.8 }, minute: { root: 0.37, wide: 0.65, point: 0.87 }, hub: 1, disc: 0.78, pin: 0.228,
    second: { bar: [0.13, 0.13], tail: [0.14, 0.42], corner: 0.02, hub: 0.49 } },
  // the Tank Américaine [R] macros flattened at 100 px a mm: WSTA0083-3 (and WGTA0296-2), WSTA0117-3, WSTA0116-3; long where D is short of the picture (5.0, 3.55 and 5.0, 2.9)
  americaine: { line: 'americaine', open: 7.9, hour: { root: 0.5, wide: 0.81, point: 0.88, long: 5.32 }, minute: { root: 0.49, wide: 0.78, point: 1.08 }, hub: 1, disc: 0.78, pin: 0.358 },
  americaineSmall: { line: 'americaine', open: 6.05, hour: { root: 0.39, wide: 0.575, point: 0.67, long: 3.61 }, minute: { root: 0.37, wide: 0.54, point: 0.75, long: 5.16 }, hub: 0.89, disc: 0.74, pin: 0.268 },
  americaineMini: { line: 'americaine', open: 4.5, hour: { root: 0.38, wide: 0.585, point: 0.53, long: 3.05 }, minute: { root: 0.33, wide: 0.575, point: 0.62 }, hub: 0.85, disc: 0.655, pin: 0.262 },
  skeleton: { hour: { root: 0.48, wide: 0.79, point: 0.95 }, minute: { root: 0.45, wide: 0.71, point: 1.15 }, hub: 1.1, disc: 0.82 },      // the skeleton's [R] WHTA0040-3 (60.6 px a mm)
};
const DOME = 0.085;        // how far a blade falls from its ridge to its edge [E] from the light across it: bright, blue and navy side by side
const EDGE = 0.022;        // the soft edge between dome and side wall [R] a hairline of light in WSTA0138-4
const FLARE = 0.09;        // the hour blade widens where it runs into its hub [R]

// NOT IN DIMS: blued steel, screen colours from shade to light. [R] WSTA0106-4 and 0138-4 across the blades: (17,26,40) to (5,30,60) at the
// dark edge, (18,61,109) on the flat hub (which mirrors about 0.65 of white in the studio, seen from the front), (9,102,153) to (0,112,194), (30,160,198) to (0,169,231) in the light;
// the whole of WSTA0106-4's hands: median (23,70,117), lightest tenth (72,164,197). Navy with one narrow bright line, never cyan all over
const BLUES = [[0, [10, 24, 50]], [0.2, [14, 42, 78]], [0.7, [20, 66, 114]], [1.4, [12, 90, 144]], [2.6, [42, 152, 198]], [5, [120, 196, 222]]];

const GOLD = 0xead09a;      // [R] WGTA0211-2: the flat hub (206,182,133), the blades (232,218,173) to (172,141,94)

/** The shape of a watch's hands: of those read off its own line, else of the Must's and the Louis Cartier's, the one with the nearest dial. */
function shapeOf(D, line) {
  if (D.window) return SHAPE.skeleton;
  const all = Object.values(SHAPE).filter((s) => s.open), own = all.filter((s) => s.line === line && Math.abs(s.open - D.openX) < 0.8);
  return (own.length ? own : all.filter((s) => !s.line)).reduce((a, b) => (Math.abs(b.open - D.openX) < Math.abs(a.open - D.openX) ? b : a));
}

/** Steel that shows its own oxide: the room's light picks the place on the scale from navy to bright blue, so it is never black nor grey. */
function blued() {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: 0.24 });
  m.userData.sparkle = { room: 'soft', strength: 1 };
  const tone = ([r, g, b]) => { const c = new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace); return `vec3( ${f(c.r)}, ${f(c.g)}, ${f(c.b)} )`; };
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{
      float light = dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ), dawn = 1.0;
      #ifdef USE_ENVMAP
        dawn = smoothstep( 0.02, 0.1, envMapIntensity );        // at night the scale's dark end goes down with the room
        if ( envMapIntensity < 0.6 ) light = 0.38 * light * light;        // the display case is lit so evenly that the blade would show one blue
      #endif
      vec3 c = ${tone(BLUES[0][1])};
      ${BLUES.slice(1).map(([at, rgb], i) => `c = mix( c, ${tone(rgb)}, smoothstep( ${f(BLUES[i][0])}, ${f(at)}, light ) );`).join('\n      ')}
      c *= mix( clamp( light * 6.0, 0.0, 1.0 ), 1.0, dawn );
      float low = min( c.r, min( c.g, c.b ) );
      outgoingLight = c + ( low < 0.04 ? sqrt( max( low, 0.0 ) / 6.25 ) - low : 0.04 );      // the page's tone curve turned back
    }
    #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'tank blued steel';
  return m;
}

/** The matt rhodium of the Américaine's platinum watches [R] WGTA0296-2, WGTA0371-3: across a blade the light rolls softly from 247 on the side of the
 *  lamp over 210 on the level to 85 on the far side. The page's room is too even for that, so each spot is laid lighter or darker by how it faces the lamp. */
function matt() {
  const m = lifted(new THREE.MeshPhysicalMaterial({ color: 0xdcdcdb, metalness: 1, roughness: 0.36 }), 0.2, 0.2), lift = m.onBeforeCompile;
  m.onBeforeCompile = (s) => {
    lift(s);
    // the hand's own axis, square to the dial also when the watch lies on a wrist
    for (const [a, b] of [['void main() {', 'varying vec3 vLevel;\nvoid main() {'], ['#include <begin_vertex>', '#include <begin_vertex>\n  vLevel = normalize( ( modelViewMatrix * vec4( 0.0, 0.0, 1.0, 0.0 ) ).xyz );']]) s.vertexShader = s.vertexShader.replace(a, b);
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec3 vLevel;\nvoid main() {');
    const from = '#include <opaque_fragment>', at = s.fragmentShader.lastIndexOf(from); if (at < 0) throw new Error(`the page's shader has no ${from}`);
    s.fragmentShader = `${s.fragmentShader.slice(0, at)}{
      vec3 lamp = normalize( ( viewMatrix * vec4( -70.0, 89.0, 122.0, 0.0 ) ).xyz );      // the page's key lamp, kit/stage.js
      #if NUM_DIR_LIGHTS > 0
        lamp = directionalLights[ 0 ].direction;
      #endif
      float level = dot( normalize( vLevel ), lamp ), faces = max( dot( normal, lamp ), 0.05 ) / max( level, 0.3 );
      outgoingLight *= 0.8 * pow( faces, faces < 1.0 ? 3.2 : 1.2 );
    }
    ${s.fragmentShader.slice(at)}`;
  };
  m.customProgramCacheKey = () => 'tank matt rhodium';
  return m;
}

/** A surface from rows of [x, y, z, nx, ny, nz]. */
function sheet(rows, out) {
  const n = rows[0].length;
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < n; j++) {
    const a = rows[i][j], b = rows[i][j + 1], c = rows[i + 1][j + 1], d = rows[i + 1][j];
    for (const t of [[a, b, c], [a, c, d]]) {
      const u = [0, 1, 2].map((k) => t[1][k] - t[0][k]), v = [0, 1, 2].map((k) => t[2][k] - t[0][k]), m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      if (Math.hypot(...m) < 1e-9) continue;
      const right = m[0] * t[0][3] + m[1] * t[0][4] + m[2] * t[0][5] > 0;
      for (const p of right ? t : [t[0], t[2], t[1]]) { out.p.push(p[0], p[1], p[2]); const l = Math.hypot(p[3], p[4], p[5]); out.n.push(p[3] / l, p[4] / l, p[5] / l); }
    }
  }
}

/** A sword from y = start to y = long, its ridge at z = top, its underside at z = foot; round: no point but an end with corners of that radius. */
function blade({ long, root, wide, point, start, foot, top, flare = 0, round = 0, dome = DOME }) {
  if (round) point = round;
  const DOME = dome, out = { p: [], n: [] }, S = long - point, body = (y) => (root + (wide - root) * (y - 1) / (S - 1)) / 2, W = 0.012, N = 14;
  const swell = (y) => { const d = y - start; return flare && d < flare ? flare - Math.sqrt(Math.max(flare * flare - (flare - d) ** 2, 0)) : 0; };
  const side = [(y) => body(y) + swell(y), round ? (y) => Math.max(body(S) - round + Math.sqrt(Math.max(round * round - (y - S) ** 2, 0)), W) : (y) => W + (body(S) - W) * (long - y) / point];
  const parts = [[...(flare ? [0, 0.08, 0.25, 0.5, 0.75, 1].map((t) => start + flare * t) : [start]), ...[1, 2, 3, 4].map((t) => start + flare + (S - start - flare) * t / 4)], (round ? [0, 0.38, 0.71, 0.92, 1] : [0, 0.25, 0.5, 0.75, 1]).map((t) => S + point * t)];
  parts.forEach((ys, part) => {
    const edge = side[part], top_ = [], soft = [[], []], wall = [[], []], under = [];
    for (const y of ys) {
      const e = edge(y), h = body(y), g = 1e-4, sl = (edge(Math.min(y + g, ys[ys.length - 1])) - edge(Math.max(y - g, ys[0]))) / (Math.min(y + g, ys[ys.length - 1]) - Math.max(y - g, ys[0])), dh = (body(y + g) - body(y - g)) / (2 * g);
      const z = (x) => top - DOME * Math.min((x / h) ** 2, 1.3), inn = Math.max(e - EDGE, e * 0.3), row = [], low = [];
      for (let j = 0; j <= N; j++) { const x = inn * (2 * j / N - 1); row.push([x, y, z(x), 2 * DOME * x / (h * h), -2 * DOME * x * x * dh / h ** 3, 1]); low.push([e * (2 * j / N - 1), y, foot, 0, 0, -1]); }
      top_.push(row); under.push([low[0], low[N]]);
      [-1, 1].forEach((s, k) => {
        const o = [s, -Math.max(-1.5, Math.min(1.5, sl))], l = Math.hypot(...o), nx = o[0] / l, ny = o[1] / l, zi = z(inn), zo = zi - EDGE;
        soft[k].push([[s * inn, y, zi, nx * 0.55, ny * 0.55, 0.83], [s * e, y, zo, nx * 0.9, ny * 0.9, 0.43]]);
        wall[k].push([[s * e, y, zo, nx, ny, 0], [s * e, y, foot, nx, ny, 0]]);
      });
    }
    sheet(top_, out); sheet(under, out); for (const k of [0, 1]) { sheet(soft[k], out); sheet(wall[k], out); }
  });
  // the end that stands at the hub, and the blunt point
  for (const [y, e, h, n] of [[start, side[0](start), body(start), -1], [long, side[1](long), body(long), 1]]) {
    const row = [], low = [];
    for (let j = 0; j <= N; j++) { const x = e * (2 * j / N - 1); row.push([x, y, top - DOME * Math.min((x / h) ** 2, 1.3), 0, n, 0]); low.push([x, y, foot, 0, n, 0]); }
    sheet([row, low], out);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(out.n, 3));
  return g;
}

/** A round hub with a rounded rim, very slightly domed, bored for the pin. */
function hub(r, z0, z1, { round, hole, dome, segs = 72 }) {
  const rim = [], face = [];
  for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 2; rim.push([r - round + round * Math.cos(a), z1 - dome - round + round * Math.sin(a)]); }
  const top = (q) => z1 - dome * ((q - hole) / (r - round - hole)) ** 2;
  for (let i = 0; i <= 4; i++) { const q = r - round + (hole + 0.02 - r + round) * i / 4; face.push([q, top(q)]); }
  const g = lathe([[[hole, z0], [r, z0]], [[r, z0], rim[0]], rim, face, [face[4], [hole, z1 - 0.02]], [[hole, z1 - 0.02], [hole, z0]]], { segs });
  return clean(g);
}
/** Without index and picture places, so that turned and drawn pieces go into one mesh. */
function clean(g) { const o = g.index ? g.toNonIndexed() : g; if (o !== g) g.dispose(); o.deleteAttribute('uv'); return o; }

const BEAT = 8;      // steps a second: calibres 1847 MC (31 mm) and 1853 (30.5 mm), 28,800 beats an hour [P]

export default (size) => ({
  buildHands({ M, metal, face, model, report }) {
    const D = size.of(model), F = metal(model), kind = face(model).hands, shape = shapeOf(D, model.line), bore = shape.pin ?? D.pinR, group = new THREE.Group(), own = []; group.name = 'hands'; group.position.y = D.pivotY || 0;
    const steel = kind === 'blue' ? blued() : kind === 'gold' ? lifted(new THREE.MeshPhysicalMaterial({ color: GOLD, metalness: 1, roughness: 0.27 }), 0.2, 0.2) : kind === 'matt' ? matt()
      : lifted(M.rhodium.clone(), 0.14, 0.14);
    const pin = lifted(new THREE.MeshPhysicalMaterial({ color: 0xcbccce, metalness: 1, roughness: 0.2 }), 0.14, 0.12); own.push(steel, pin);      // [R] steel in the gold cases too
    const add = (to, g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; own.push(g); to.add(o); return o; };

    // from the dial up: the hour hand and its hub, 0.05 of air, the minute hand's hub and the hand on it, the pin
    const hourTop = D.minuteZ - 0.09, discTop = D.minuteZ + D.handT - 0.012, hole = bore, segs = D.secondsL ? 48 : 72, make = (name, parts) => { const g = new THREE.Group(); g.name = name; add(g, merge(parts), steel, name); group.add(g); return g; };
    const hour = make('hour hand', [blade({ long: D.hourL, ...shape.hour, start: shape.hub - 0.03, foot: D.hourZ, top: D.hourZ + D.handT, flare: FLARE }), hub(shape.hub, D.hourZ - 0.02, hourTop, { round: 0.05, hole, dome: 0.006, segs })]);
    const minute = make('minute hand', [blade({ long: D.minuteL, ...shape.minute, start: shape.disc - 0.075, foot: D.minuteZ, top: D.minuteZ + D.handT }), hub(shape.disc, D.minuteZ - 0.04, discTop, { round: 0.06, hole, dome: 0.012, segs })]);

    let seconds = null;
    if (D.secondsL && !shape.second) report.warnings.push('hands: no shape for the seconds hand');
    else if (D.secondsL) {
      const { bar, tail, corner, hub: r } = shape.second, z = D.secondsZ, top = z + 0.12, thin = { foot: z, top, dome: 0.035, start: r - 0.05 };
      const back = blade({ ...thin, long: D.secondsTail, root: tail[0], wide: tail[1], round: corner }); back.rotateZ(Math.PI);
      seconds = make('seconds hand', [blade({ ...thin, long: D.secondsL, root: bar[0], wide: bar[1], round: bar[1] / 2 }), back, hub(r, z - 0.03, top + 0.03, { round: 0.045, hole, dome: 0.01, segs })]);
    }

    const p = bore - 0.028, lip = D.pinTop - 0.045, crown = []; for (let i = 0; i <= 6; i++) { const a = i / 6; crown.push([p * (1 - a), lip + 0.045 * (1 - (1 - a) ** 2.4)]); } crown[6][0] = 0.0005;
    // [R] the pin of the automatic one is a tube with a rounded lip
    if (seconds) { crown.length = 0; const q = 0.12, m = (p + q) / 2, w = (p - q) / 2; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI; crown.push([m + w * Math.cos(a), lip + 0.045 * Math.sin(a)]); } crown.push([q, lip - 0.12], [0.0005, lip - 0.12]); }
    add(group, clean(lathe([[[p, D.dialTop - 0.05], [p, lip]], crown], { segs: 40 })), pin, 'pin');
    add(group, clean(lathe([[[0.42, D.dialTop - 0.05], [0.42, D.hourZ]]], { segs: 24 })), F.dark, 'cannon');

    const stack = [['the dial', D.dialTop], ['the hour hand', D.hourZ - 0.02], ['its hub', hourTop], ['the minute hand\'s hub', D.minuteZ - 0.04], ['its top', discTop], ...(seconds ? [['the seconds hand', D.secondsZ - 0.03], ['its hub', D.secondsZ + 0.15]] : []), ['the pin', D.pinTop], ['the crystal', D.glassTop - D.glassT]];
    for (let i = 1; i < stack.length; i++) if (stack[i][1] - stack[i - 1][1] < 0.02) report.warnings.push(`hands: ${stack[i][0]} does not clear ${stack[i - 1][0]}`);

    /** Local time. The hour and minute hands glide; the seconds hand steps with the movement, 28,800 beats an hour [P]. Nothing here moves by itself. */
    const tick = (now) => {
      const m = now.getMinutes() + (now.getSeconds() + now.getMilliseconds() / 1000) / 60, h = (now.getHours() % 12) + m / 60;
      minute.rotation.z = -m * 6 * DEG; hour.rotation.z = -h * 30 * DEG;
      if (seconds) seconds.rotation.z = -(now.getSeconds() + Math.floor(now.getMilliseconds() * BEAT / 1000) / BEAT) * 6 * DEG;
    };
    return { group, tick, hands: { hour, minute, ...(seconds && { seconds }) }, dispose() { for (const o of own) o.dispose(); } };
  },
});
