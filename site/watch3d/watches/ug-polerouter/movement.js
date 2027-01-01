// Calibre UG-110 as it shows through the sapphire back: three striped bridges round the opening the micro-rotor turns in, the balance under its
// cock, two barrels, the grey bridge with the jewel count and the brushed plate on it, and the rose gold rotor over them.
//
// plan.js holds where everything lies and how high, and how that was read. Here z runs up toward the glass from the striped bridges' top, which
// lies LEVEL mm behind the watch's own z 0. Every part is built whole, under the rotor too, from frames of real watches whose rotors stand elsewhere.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, merge } from '../../kit/geo.js';
import { makeFinishes, plate, gearOutline, wheel, jewel, screw, hairspring, beat, rotorSwing, ringPts, centred } from '../../kit/finishes.js';
import { deepWall, underside, bentBar } from '../../kit/deep-wall.js';
import { regions, inside } from '../../kit/carve.js';
import { movementShade } from '../../kit/movement-shade.js';
import { D } from './dims.js';
import { word, wordRound } from './letters.js';
import * as P from './plan.js';

const { Z, AX, R, hole, arcD, smooth, angleOf } = P, LEVEL = -D.moveZ0 - 0.9;     // the emblem's top, the highest part, lies at D.moveZ0

// ------------------------------------------------------------------------------------------- tones: change these first
// Read off the picture [P]: the rotor's plain rim 206 163 133, barrel sunray 207 161 127 and its rim 229 196 173, bridges 190 to 216,
// grey bridge 185, brushed plate 222, circular grain 172.
const TONE = {
  rose: '#f4c9a8',       // the rotor
  gilt: 0xf4cba9,        // barrel wheels, balance
  bridge: '#dadada',     // striped bridges and cock
  plate: 0xc4c4c4,       // circular-grained plate
  matt: '#c3c3c3',       // grey bridge and ledges
  satin: 0xe6e6e5,       // brushed plate under the hub
  wall: 0x8d8d90,        // the bridges' upright walls
  cock: 0xb0b0b1,        // the cock's middle and the stud's arm
  polish: 0xf6f7f7,      // screws, bevels, pins
  ink: '#ffd6ba', inkEdge: '#4a3226',        // gilt lettering, and the shaded wall on its upper left
  roseInk: '#dfb595', roseEdge: '#7d4c30',   // the name on the rotor's rim, and the shaded wall on its upper left
  fluteDeep: 0.12,       // how dark the bottom of a flute is
};
// How bright the room stands on each metal: raise one of these when a finish reads too dark.
const LIT = { bridge: 1.14, plate: 1.3, matt: 1.1, satin: 1.35, cock: 1.1, polish: 1.5, bevel: 0.95, gilt: 1.15, rose: 1.12 };
const LAMP = 0.12;       // how much of the lamps' own glare the grained metals keep
// How strongly the two patterns model: dish is how hollow a stripe or a spot is, tone how much its scratches vary. Lower dish if they read hard.
const STRIPES = { width: 2.55, angle: 42 * DEG, centre: [0, 15.02], dish: 0.2, arc: 1.85, tone: 0.1, relief: 0.03, roughness: 0.3, glare: LAMP };   // [P] width, angle, and an edge that runs through (0, 15.3)
const SPOTS = { pitch: 0.98, spot: 0.86, dish: 0.24, tone: 0.2, roughness: 0.32, glare: 0.3 };                                        // [P] pitch

// ------------------------------------------------------------------------------------------- small tools
const loose = g => (g.index ? g.toNonIndexed() : g);
const join = list => merge(list.map(loose));
const shift = (pts, at) => pts.map(p => [p[0] + at[0], p[1] + at[1]]);
/** One grey for every vertex of a part whose metal takes its shade from its colours. */
const tint = (g, c) => g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(c), 3));
const box = (w, h = w) => [[-w, -h], [w, -h], [w, h], [-w, h]];
const tinted = (g, c) => { tint(g, c); return g; };
/** A flat sheet over an outline at height z, facing the glass, uv in mm. */
const sheet = (pts, z, holes = []) => plate(pts, { holes, z0: z - 0.01, z1: z, bevel: 0, holeBevel: 0 }).top;
/** Quads and triangles with one normal a corner, uv in mm. */
function builder() {
  const P = [], N = [], U = [], E = [];
  const put = (p, n, e) => { P.push(...p); N.push(...n); U.push(p[0], p[1]); if (e) E.push(...e); };
  return {
    quad(a, b, c, d, na, nb = na, nc = nb, nd = na, ea, eb, ec, ed) { put(a, na, ea); put(b, nb, eb); put(c, nc, ec); put(a, na, ea); put(c, nc, ec); put(d, nd, ed); },
    geometry(extra) {
      const g = new THREE.BufferGeometry();
      for (const [name, list, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
      if (extra) g.setAttribute(extra, new THREE.Float32BufferAttribute(E, 2));
      return g;
    },
  };
}
/** A raised half-round line along a path: `w` half its width, standing `h` over z. */
function ridge(path, w, z, h, closed = false, k = 4) {
  const b = builder(), n = path.length, side = path.map((p, i) => {
    const a = closed ? path[(i + n - 1) % n] : path[Math.max(0, i - 1)], c = closed ? path[(i + 1) % n] : path[Math.min(n - 1, i + 1)];
    let u = [p[0] - a[0], p[1] - a[1]], v = [c[0] - p[0], c[1] - p[1]];
    const lu = Math.hypot(...u), lv = Math.hypot(...v); u = lu ? [u[0] / lu, u[1] / lu] : [v[0] / lv, v[1] / lv]; v = lv ? [v[0] / lv, v[1] / lv] : u;
    const m = [-(u[1] + v[1]), u[0] + v[0]], l = 1 + u[0] * v[0] + u[1] * v[1];
    return [m[0] / l, m[1] / l];
  });
  const at = (i, j) => { const a = Math.PI * j / k, s = side[i], c = Math.cos(a); return [path[i][0] + s[0] * w * c, path[i][1] + s[1] * w * c, z + h * Math.sin(a)]; };
  const no = (i, j) => { const a = Math.PI * j / k, s = side[i], l = Math.hypot(...s), c = Math.cos(a) * h, v = Math.sin(a) * w, q = Math.hypot(c, v) || 1; return [s[0] / l * c / q, s[1] / l * c / q, v / q]; };
  for (let i = 0; i < (closed ? n : n - 1); i++) { const i2 = (i + 1) % n; for (let j = 0; j < k; j++) b.quad(at(i, j), at(i, j + 1), at(i2, j + 1), at(i2, j), no(i, j), no(i, j + 1), no(i2, j + 1), no(i2, j)); }
  return b.geometry();
}
/** A profile of [r, z] points swept about the origin from a0 to a1 (degrees); lean is each point's normal, degrees up from outward. */
function swept(profile, a0, a1, segs) {
  const b = builder();
  const at = (i, j) => { const a = (a0 + (a1 - a0) * j / segs) * DEG, [r, z] = profile[i]; return [r * Math.cos(a), r * Math.sin(a), z]; };
  const no = (i, j) => { const a = (a0 + (a1 - a0) * j / segs) * DEG, t = profile[i][2] * DEG; return [Math.cos(a) * Math.cos(t), Math.sin(a) * Math.cos(t), Math.sin(t)]; };
  for (let i = 0; i + 1 < profile.length; i++) {
    if (Math.hypot(profile[i][0] - profile[i + 1][0], profile[i][1] - profile[i + 1][1]) < 1e-6) continue;   // a corner
    for (let j = 0; j < segs; j++) b.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), no(i, j), no(i + 1, j), no(i + 1, j + 1), no(i, j + 1));
  }
  return b.geometry();
}

// ------------------------------------------------------------------------------------------- lettering
/**
 * A canvas `half` mm either way round `at` in the metal's own tone, with the lettering painted on it. It holds the whole colour, so
 * the metal under it is left white. Not the kit's `engrave`: its cut walls are a pixel wide and broke small letters up from afar.
 * `paint` runs twice: shifted by `edge` mm in the edge's tone for the lit or shaded wall, then in the ink.
 */
function lettered(at, half, size, aniso, ground, inks, edge, paint) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d', { willReadFrequently: true }), k = size / (2 * half);   // drawn by the processor: the card's canvas has come back blank here
  x.setTransform(k, 0, 0, -k, size / 2 - at[0] * k, size / 2 + at[1] * k);
  x.fillStyle = ground; x.fillRect(at[0] - half, at[1] - half, 2 * half, 2 * half);
  for (const [tone, d] of [[inks[1], edge], [inks[0], 0]]) { x.save(); x.translate(d, -d); x.fillStyle = x.strokeStyle = tone; paint(x); x.restore(); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  t.repeat.set(1 / (2 * half), 1 / (2 * half)); t.offset.set(0.5 - at[0] / (2 * half), 0.5 - at[1] / (2 * half));
  return t;
}
/** The emblem's two lines: a round U inside a U whose foot comes to a point. half: the outer one's half width; up: its arms' end. */
function emblemPaths(half, up, down) {
  const u = (w, low, point) => {
    const mid = low + w, out = [[-w, up]];
    for (let i = 0; i <= 24; i++) { const a = Math.PI * (1 + i / 24), px = w * Math.cos(a); out.push([px, mid + w * Math.sin(a) - point * Math.max(0, 1 - Math.abs(px) / (0.2 * w))]); }
    return [...out, [w, up]];
  };
  return [u(half, down + half * 0.08, half * 0.08), u(half * 0.6, down + half * 0.54, 0)];
}
function paintLeft(x) {
  x.lineJoin = 'miter';
  x.save(); x.translate(-11.2, 4.31);
  x.lineWidth = 0.1; x.strokeRect(-0.81, -0.8, 1.62, 1.6);
  x.lineWidth = 0.12;
  for (const p of emblemPaths(0.5, 0.6, -0.58)) { x.beginPath(); p.forEach((q, i) => (i ? x.lineTo(...q) : x.moveTo(...q))); x.stroke(); }
  x.restore();
  word(x, 'UNIVERSAL', [-11.23, 2.45], 0.84, 4.9);
  word(x, 'GENEVE', [-11.23, 1.54], 0.46, 1.76);
  word(x, 'SWISS', [-11.36, -1.62], 0.64, 2.38, { turn: -7 });
}
function paintBottom(x) {
  word(x, 'CAL.', [0.5, -10.0], 0.54, 1.17, { turn: -6 });
  word(x, 'UG-110', [3.0, -10.13], 0.87, 3.2, { turn: -3 });
  word(x, 'P41', [2.4, -11.4], 0.68, 1.34, { turn: -4 });
}
function paintGrey(x) {
  x.save(); x.translate(...AX);
  wordRound(x, '28 TWENTY-EIGHT JEWELS', 6.36, 56.8, 0.72, 11.1);
  x.restore();
}

// ------------------------------------------------------------------------------------------- the rotor, in its own frame, heavy side to -y
const HUB = R.hub, BORE = R.bore, FLUTE_R = R.flutes, FLAT_R = R.flat, FLUTES = R.count, BAND = R.band, SQUARE = R.square, SQUARE_H = R.half, EDGE_RUN = R.edge, ROTOR_Z = Z.rotor;
const DROP = -EDGE_RUN[0][1], END = Math.asin(DROP / FLAT_R) / DEG;     // its straight edge lies this far below the axis
const mirror = pts => pts.map(p => [-p[0], p[1]]).reverse();
function rotorOutline() {
  const a = angleOf(...EDGE_RUN[EDGE_RUN.length - 1]);
  return [...EDGE_RUN, ...arcD([0, 0], HUB, a, 180 - a, 4).slice(1, -1), ...mirror(EDGE_RUN), ...arcD([0, 0], FLAT_R, 180 + END, 360 - END, 2).slice(1, -1)];
}
/** The upper edge moved in by the plain border: [degrees below level, radius], from the rim inward. */
const BORDER = 0.27;
const FAN = EDGE_RUN.map((p, i) => {
  const a = EDGE_RUN[Math.max(0, i - 1)], b = EDGE_RUN[Math.min(EDGE_RUN.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const q = [p[0] - (b[1] - a[1]) / l * -BORDER, p[1] + (b[0] - a[0]) / l * BORDER];
  return [-angleOf(...q), Math.hypot(...q)];
}).filter(([d, r], i, all) => r > HUB + 0.12 && all.slice(0, i).every(o => o[0] < d));
/** Where the flute that lies `d` degrees below level begins. */
function fluteStart(d) {
  if (d >= FAN[FAN.length - 1][0]) return HUB + 0.1;
  for (let i = 1; i < FAN.length; i++) if (d <= FAN[i][0]) { const t = (d - FAN[i - 1][0]) / (FAN[i][0] - FAN[i - 1][0]); return FAN[i - 1][1] + (FAN[i][1] - FAN[i - 1][1]) * Math.max(0, t); }
  return HUB + 0.1;
}
const FAN_FROM = Math.asin((DROP + BORDER + 0.02) / FLUTE_R) / DEG;     // the first flute's angle below level
function fluteWindow() {
  const side = [];
  for (let d = FAN_FROM; d < 90; d += d < 32 ? 1 : 4) { const r = Math.min(FLUTE_R - 0.02, fluteStart(d)); side.push([r * Math.cos(d * DEG), -r * Math.sin(d * DEG)]); }
  return [...arcD([0, 0], FLUTE_R, 180 + FAN_FROM, 360 - FAN_FROM, 2), ...side, ...mirror(side)];
}
/** The flutes as real grooves: a flat crest and two walls each. `flute`: the count along the turn, and how near the crest. */
function flutes() {
  const b = builder(), pitch = 360 / FLUTES, CREST = 0.34, z = ROTOR_Z - 0.05, up = [0, 0, 1];
  const tan = 0.016 / (TAU / FLUTES * (1 - CREST) / 2), lean = Math.hypot(tan, 1);    // a wall falls 0.016 r over its own width
  const row = (deg, deep, f) => {
    const below = deg <= 270 ? deg - 180 : 360 - deg, r0 = Math.min(FLUTE_R, fluteStart(Math.max(FAN_FROM, below)) - 0.03), c = Math.cos(deg * DEG), s = Math.sin(deg * DEG);
    return [r0, FLUTE_R + 0.03].map(r => ({ p: [r * c, r * s, z - (deep ? 0.016 * r : 0)], e: [f, deep ? 0 : 1] }));
  };
  const strip = (d0, d1, deep0, deep1, f0, f1) => {
    const [a, A] = row(d0, deep0, f0), [c, C] = row(d1, deep1, f1), m = (d0 + d1) / 2 * DEG, w = deep0 === deep1 ? 0 : deep1 ? 1 : -1;
    const n = w ? [-Math.sin(m) * w * tan / lean, Math.cos(m) * w * tan / lean, 1 / lean] : up;
    b.quad(a.p, A.p, C.p, c.p, n, n, n, n, a.e, A.e, C.e, c.e);
  };
  const half = Math.floor((90 - FAN_FROM) / pitch);
  for (let k = -half; k <= half; k++) {
    const c = 270 + k * pitch, w = CREST * pitch / 2, h = pitch / 2;
    strip(c - h, c - w, true, false, k - 0.5, k - CREST / 2); strip(c - w, c + w, false, false, k - CREST / 2, k + CREST / 2); strip(c + w, c + h, false, true, k + CREST / 2, k + 0.5);
  }
  return b.geometry('flute');
}
/** Rose gold for the flutes: the kit's sunray, with the grooves shaded dark. Smaller than a pixel they become their mean, so no moire. */
function fluted(fin) {
  const m = fin.sunburst({ rays: 1200, color: TONE.rose, roughness: 0.22, tone: 0.1, relief: 0.02, glare: 0.4 }), kit = m.onBeforeCompile;
  const mean = 0.34 + 0.66 * (1 + TONE.fluteDeep) / 2;
  m.onBeforeCompile = s => {
    kit(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 flute;\nvarying vec2 vFlute;\nvarying vec3 vFluteUp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlute = flute; vFluteUp = normalize( normalMatrix * vec3( 0.0, 0.0, 1.0 ) );');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vFlute;\nvarying vec3 vFluteUp;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float fluteFar = smoothstep( 0.22, 0.6, length( vec2( dFdx( vFlute.x ), dFdy( vFlute.x ) ) ) );
        diffuseColor.rgb *= mix( mix( ${TONE.fluteDeep.toFixed(3)}, 1.0, vFlute.y * vFlute.y ), ${mean.toFixed(3)}, fluteFar );`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize( mix( normal, normalize( vFluteUp ), fluteFar ) );');
  };
  m.customProgramCacheKey = () => 'ug-polerouter flutes';
  return m;
}

/** The cutter's scratches lie aslant over each stripe on the picture, not square across it: that is what makes a stripe run from dark at one edge to
 *  light at the other, with a hard step to the next. `f` runs across a stripe, -0.5 to 0.5. */
function leaning(m) {
  const base = m.onBeforeCompile, key = m.customProgramCacheKey(), was = 'float sn = clamp( f * w / rho';
  m.onBeforeCompile = (s, r) => { base.call(m, s, r); if (!s.fragmentShader.includes(was)) console.error('movement: the stripes do not lean'); s.fragmentShader = s.fragmentShader.replace(was, 'float sn = clamp( ( f + 1.05 ) * w / rho'); };
  m.customProgramCacheKey = () => `${key}-lean`;
  return m;
}

// ------------------------------------------------------------------------------------------- the movement
export function buildMovement({ M, F, renderer, frozen = false, report = {} }) {
  const fin = makeFinishes(M), own = [], warn = (ok, text) => { if (!ok) (report.warnings ||= []).push(`movement: ${text}`); };
  const aniso = Math.min(8, renderer?.capabilities?.getMaxAnisotropy?.() ?? 1);
  // every metal here mirrors the movement's own pale room (rooms.js), `lit` times as bright as it is painted
  const keep = (m, lit = 1) => { own.push(m); if (m.map) own.push(m.map); if (m.metalness > 0.5 && F?.movementRoom) { m.envMap = F.movementRoom; m.envMapIntensity = lit; } return m; };
  const metal = (color, roughness, lit, more = {}) => keep(new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, ...more }), lit);
  const group = new THREE.Group(), seat = new THREE.Group(), calibre = new THREE.Group();   // built facing +z, then turned to face the back; seat: about the movement's middle, which the plan's own axes miss by P.MID
  calibre.name = 'calibre UG-110'; seat.rotation.y = Math.PI; seat.position.z = -LEVEL; group.add(seat); calibre.position.set(-P.MID[0], -P.MID[1], 0); seat.add(calibre);
  const add = (geo, mat, name, to = calibre) => {
    const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = false; to.add(m); return m;
  };

  // ---- materials
  const STRIPE = { ...STRIPES, color: TONE.bridge };
  const stripes = keep(leaning(fin.stripes(STRIPE)), LIT.bridge);
  const stripesLeft = keep(leaning(fin.stripes({ ...STRIPE, color: 0xffffff, tint: true, map: lettered([-11.35, 2], 4.4, 1024, aniso, TONE.bridge, [TONE.ink, TONE.inkEdge], -0.03, paintLeft) })), LIT.bridge);
  const stripesBottom = keep(leaning(fin.stripes({ ...STRIPE, color: 0xffffff, tint: true, map: lettered([2.4, -10.6], 3, 1024, aniso, TONE.bridge, [TONE.ink, TONE.inkEdge], -0.03, paintBottom) })), LIT.bridge);
  const grained = keep(fin.perlage({ ...SPOTS, color: TONE.plate }), LIT.plate);
  const matt = metal(0xffffff, 0.5, LIT.matt, { vertexColors: true, map: lettered(AX, 7.6, 2048, aniso, TONE.matt, [TONE.ink, TONE.inkEdge], -0.03, paintGrey) });
  const satin = keep(fin.brushed({ angle: 40 * DEG, color: TONE.satin, roughness: 0.3, glare: LAMP }), LIT.satin);
  const cockGrey = keep(fin.brushed({ angle: 118 * DEG, color: TONE.cock, roughness: 0.3, glare: LAMP }), LIT.cock);
  const sunGilt = keep(fin.sunburst({ rays: 520, color: TONE.gilt, roughness: 0.28, tone: 0.24, relief: 0.09, glare: LAMP, ownCentre: true }), LIT.gilt);
  const gilt = metal(TONE.gilt, 0.2, LIT.gilt), ruby = keep(fin.ruby.clone()); ruby.color.set(0xb0407c); ruby.emissive.set(0x3c142c);        // [P] pinker than the kit's stone
  const steelSun = keep(fin.sunburst({ rays: 520, color: TONE.satin, roughness: 0.28, tone: 0.2, glare: LAMP, ownCentre: true }), LIT.satin);
  const frosted = metal(TONE.rose, 0.4, LIT.rose), rosePolish = metal(TONE.rose, 0.12, LIT.rose);
  const roseBand = keep(fin.grain({ fine: 0.05, color: 0xffffff, roughness: 0.3, glare: LAMP, tint: true,
    map: lettered([0, 0], 11.2, 2048, aniso, TONE.rose, [TONE.roseInk, TONE.roseEdge], -0.03, x => wordRound(x, 'UNIVERSAL GENEVE', R.name.r, 179.4, R.name.cap, R.name.wide, { inward: true, style: 'round', line: 0.1 })) }), LIT.rose);
  const roseFlutes = keep(fluted(fin), LIT.rose);
  const bevels = metal(TONE.polish, 0.1, LIT.bevel), walls = metal(TONE.wall, 0.3, 1), polished = metal(TONE.polish, 0.12, LIT.polish), dark = fin.shadow;
  own.push(fin.gold, fin.rose, fin.blued, fin.ruby, fin.shadow);

  // what goes in each of the still meshes, and apart from them what comes off with the rotor
  const bins = () => ({ stripes: [], matt: [], satin: [], grained: [], polished: [], bevels: [], walls: [], gilt: [], sunGilt: [], ruby: [], dark: [], steelSun: [], cockGrey: [] });
  const still = bins(), held = bins();
  const put = (p, where, edge = 'bevels', shade = 1) => { if (where === 'matt') tint(p.top, shade); still[where].push(p.top); still[edge].push(p.edge); return p; };
  const fix = (at, r, z0, z1, deg, to = still) => { const s = screw(at, r, z0, z1, deg, { slot: 0.115 }); to.polished.push(s.head); to.dark.push(s.slot); };
  const stone = (at, r, z, ring = 0) => { const j = jewel(at, r, z, { chaton: ring }); still.ruby.push(j.stone); still.polished.push(j.pivot); if (j.chaton) still.polished.push(j.chaton); };
  const floor = (pts, z) => still.dark.push(sheet(pts, z));
  /** A thick part: a bright bevel round its top, and below it upright walls down to `foot`, inside its openings too where they are `deep`. */
  const LIP = 0.16;
  const block = (outline, { holes = [], deep = [], z1, foot, bevel = 0.1, holeBevel = 0.06 }) => {
    const p = plate(outline, { holes: [...holes, ...deep], z0: z1 - LIP, z1, bevel, holeBevel, steps: 3 });
    still.walls.push(deepWall(outline, foot, z1 - LIP + 0.005), ...deep.map(l => deepWall(l, foot, z1 - LIP + 0.005, { inside: true })));
    return p;
  };
  /** A screw in its own round hole: a polished cone, the hole's wall, its floor and the head. */
  const sunk = (at, deg, z, { r = P.HEAD, room = P.SINK, down = 0.24, high = 0.3 } = {}) => {
    still.walls.push(deepWall(hole(at, room, 36), z - down - high, z - P.CONE + 0.005, { inside: true })); still.satin.push(sheet(hole(at, room + 0.01, 36), z - down - high));
    fix(at, r, z - down - high, z - down, deg);
  };
  const coned = (pts, { screws = [], deep = [], z1 = Z.bridge, foot, bevel }) => {
    const p = plate(pts, { holes: [...screws.map(at => hole(at, P.SINK, 36)), ...deep], z0: z1 - P.CONE, z1, bevel, holeBevel: P.CONE, steps: 3 });
    still.walls.push(deepWall(pts, foot, z1 - P.CONE + 0.005), ...deep.map(l => deepWall(l, foot, z1 - P.CONE + 0.005, { inside: true })));
    return p;
  };

  // ---- the plate: a dished floor, its outer rim, and the circular-grained upper level with its openings
  still.grained.push(sheet(hole(P.MID, 15.4, 120), Z.well));
  { const rim = plate(hole(P.MID, P.EDGE, 180), { holes: [hole(P.MID, 15.38, 180)], z0: Z.rail - 0.12, z1: Z.rail, bevel: 0.05 }); still.matt.push(tinted(rim.top, 0.6), tinted(rim.edge, 0.6)); still.walls.push(deepWall(hole(P.MID, P.EDGE, 180), Z.floor, Z.rail - 0.11), deepWall(hole(P.MID, 15.38, 180), Z.well, Z.rail - 0.11, { inside: true })); }
  const CS = P.CORNER.screw, inEdge = hole(P.MID, P.EDGE - 0.004, 200);
  /** Flat pieces of a plate: a top, a small bevel, and walls down to the floor, round each opening too. big: a screw in its own ring, sunk in it. stones: the jewels set in it. */
  const level = (list, z, where, shade = 1, big = null, stones = []) => { for (const s of list) {
    const has = big && inside(big[0], s.outer), set = stones.filter(([at]) => inside(at, s.outer)).map(([at, r]) => hole(at, r + 0.02, 30)), p = plate(s.outer, { holes: [...s.holes, ...set, ...(has ? [hole(big[0], 1.02, 36)] : [])], z0: z - 0.1, z1: z, bevel: 0.045, holeBevel: has ? 0.07 : 0.045 });
    put(p, where, 'bevels', shade); still.walls.push(deepWall(s.outer, Z.well, z - 0.095), ...s.holes.map(l => deepWall(l, Z.well, z - 0.095, { inside: true })));
    for (const l of set) floor(l, z - 0.2);
    if (has) { still.walls.push(deepWall(hole(big[0], 1.02, 36), z - 0.5, z - 0.095, { inside: true })); still.satin.push(sheet(hole(big[0], 1.03, 36), z - 0.5)); fix(big[0], 0.76, z - 0.5, z + 0.04, big[1]); }
  } };
  const upper = regions([P.PLATE, hole(P.BAR1, P.BAR_HOLE, 100), hole(P.BAR2, P.BAR_HOLE, 100), P.SEAT, hole(P.WHEEL3, 2.16, 48), inEdge]);
  level(upper.where((p, a, b, c, w, all) => p && !a && !b && !c && !w && all), Z.plate, 'grained', 1, [CS, 0], [[P.STONES.plate, 0.52]]);
  for (const s of upper.where((p, a, b, c, w, all) => c && all)) { const q = plate(s.outer, { holes: [hole(P.CORNER.hole, 0.5, 26)], z0: Z.seat - 0.1, z1: Z.seat, bevel: 0, holeBevel: 0.08 }); put(q, 'matt', 'bevels', 0.7); still.walls.push(deepWall(hole(P.CORNER.hole, 0.5, 26), Z.well, Z.seat - 0.09, { inside: true })); }
  // the train bridge under the rotor: circular grain, a round recess where the grey bridge passes, and a lobe left standing in it round a jewel
  const train = regions([P.TRAIN, P.KIDNEY, hole(P.BAR2, P.BAR_HOLE - 0.003, 100), hole(AX, P.RECESS_R, 140), hole(P.STONES.lobe, P.LOBE_R, 48), hole(P.STONES.collar, 0.975, 44)]);
  level(train.where((t, k, b, r, l, c) => t && !k && !b && !r && !c), Z.plate, 'grained', 1, P.TRAIN_SCREW, [[P.STONES.low, 0.57]]);
  level(train.where((t, k, b, r, l, c) => t && !k && !b && r && !l && !c), Z.recess, 'matt', 0.86);
  level(train.where((t, k, b, r, l, c) => t && !k && !b && r && l && !c), Z.plate, 'matt', 0.92, null, [[P.STONES.lobe, 0.6]]);
  const step = regions([P.STEP, hole(AX, P.RECESS_R + 0.05, 140), hole(P.WHEEL3, 2.15, 48), [[-9, 2.5], [1, 2.5], [1, 9], [-9, 9]]]);
  for (const [grain, list] of [[true, step.where((t, r, w, up) => t && !r && !(w && up))], [false, step.where((t, r, w, up) => t && r && !(w && up))]]) for (const s of list) { const top = sheet(s.outer, Z.step, s.holes); if (grain) still.grained.push(top); else still.matt.push(tinted(top, 0.86)); still.walls.push(deepWall(s.outer, Z.well, Z.step)); }
  for (const at of [P.BAR1, P.BAR2]) floor(hole(at, P.BAR_HOLE, 90).map(q => { const x = q[0] - P.MID[0], y = q[1] - P.MID[1], k = Math.min(1, 15.3 / Math.hypot(x, y)); return [P.MID[0] + x * k, P.MID[1] + y * k]; }), Z.well + 0.03);
  still.matt.push(tinted(sheet(P.KIDNEY, Z.well + 0.025), 0.3));
  {
    const w = wheel({ r: P.WHEEL4_R, teeth: 78, depth: 0.2, rim: 0.34, hub: 0.7, spokes: 5, spokeW: 0.36, z0: Z.train - 0.14, z1: Z.train, phase: -14 * DEG }), at = P.STONES.lobe;
    still.gilt.push(w.top.translate(at[0], at[1], 0), w.edge.translate(at[0], at[1], 0));
  }

  // ---- the striped bridges
  const sinks = list => list.map(([at]) => at);
  const ROOT = Z.well - 0.02;
  put(coned(P.top(), { screws: sinks([P.SCREWS.top]), foot: ROOT, bevel: 0.1 }), 'stripes');
  put(coned(P.right(), { screws: sinks([P.SCREWS.right]), deep: [hole(P.WELLS[1], P.WELL_R - 0.19, 32)], foot: ROOT, bevel: 0.13 }), 'stripes');
  const l = coned(P.left(), { screws: sinks([P.SCREWS.left]), deep: [hole(P.WELLS[0], P.WELL_R - 0.19, 32), hole(P.TUBE, 0.54)], foot: ROOT, bevel: 0.13 });
  const b = coned(P.bottom(), { screws: [...sinks([P.SCREWS.bottom])], deep: [hole(P.STONE_LOW, 0.46, 30)], foot: ROOT, bevel: 0.13 });
  still.bevels.push(l.edge, b.edge);
  add(l.top, stripesLeft, 'left bridge'); add(b.top, stripesBottom, 'lower bridge');
  for (const [at, deg] of Object.values(P.SCREWS)) sunk(at, deg, Z.bridge);
  for (const [at, deg] of [[P.TAB_L, 16], [P.TAB_B, 18]]) fix(at, 0.9, Z.ledge - 0.3, Z.bridge - 0.06, deg);
  P.WELLS.forEach((at, i) => { floor(hole(at, 0.7), Z.well + 0.02); fix([at[0], at[1] - 0.05], 0.58, Z.well + 0.03, Z.low + 0.1, i ? 0 : 82); });
  { const pin = plate(hole(P.PIN, 0.31, 24), { z0: -0.1, z1: 0.1, bevel: 0.16, steps: 4 }); put(pin, 'polished'); floor(hole(P.PIN, 0.36), 0.004); }
  put(plate(hole(P.TUBE, 0.5), { holes: [hole(P.TUBE, 0.27, 20)], z0: -0.5, z1: Z.bridge - 0.1, bevel: 0.07 }), 'polished'); floor(hole(P.TUBE, 0.55), -0.5);
  stone(P.STONE_LOW, 0.45, Z.bridge - 0.16); floor(hole(P.STONE_LOW, 0.5), Z.bridge - 0.36);
  // the grooves between the bridges: a grey floor well down
  for (const g of [[[-7.9, 6.4], [-8.3, 8], [-8.9, 9.6], [-9.6, 11.0], [-10.4, 12.1], [-11.1, 11.5], [-10.2, 10.0], [-9.3, 9.0], [-9.2, 6.6]], [[5.2, -8.4], [6.0, -10.6], [6.15, -14.4], [7.0, -14.0], [6.9, -12], [6.6, -9.8], [6.1, -8.4]]]) still.matt.push(tinted(sheet(g, -0.95), 0.55));

  // ---- the lower ledges round the cock, and the deck the click lies on
  const ledge = (pts, z, shade, holes = []) => { const p = plate(pts, { holes, z0: z - 0.1, z1: z, bevel: 0.05 }); still.matt.push(tinted(p.top, shade)); still.bevels.push(p.edge); still.walls.push(deepWall(pts, Z.well, z - 0.095), ...holes.map(h => deepWall(h, Z.well, z - 0.095, { inside: true }))); };
  ledge(P.LEDGE_L, Z.ledge, 0.72); ledge([[-2.3, -12.4], [-0.9, -12.3], [-0.8, -15.3], [-2.1, -15.2]], Z.ledge - 0.2, 0.6);
  for (const s of regions([P.DECK, hole(P.WHEEL3, 2.12, 48)]).where((d, w) => d && !w)) ledge(s.outer, Z.deck, 0.9, s.holes);
  put(plate(P.CLICK, { z0: Z.deck, z1: Z.click, bevel: 0.03 }), 'satin');
  for (const at of P.CLICK_PINS) put(plate(hole(at, 0.28, 22), { z0: Z.click - 0.1, z1: Z.click + 0.07, bevel: 0.05 }), 'polished'); fix(P.CLICK_SCREW, 0.62, Z.click - 0.05, Z.click + 0.1, 62);
  { const p = plate(P.COVER3, { holes: [hole(P.WHEEL3, 0.62)], z0: Z.cover - 0.14, z1: Z.cover, bevel: 0.05 }); put(p, 'matt', 'bevels', 0.9); still.dark.push(underside(P.COVER3, Z.cover - 0.14)); }
  stone(P.WHEEL3, 0.6, Z.cover - 0.01); floor(hole(P.WHEEL3, 0.64), Z.cover - 0.13);

  // ---- two steel wheels at the edge of the left bridge. A stated trick: of each only the part that shows is built
  put(plate(shift(gearOutline(2.5, 52, 0.27), P.CROWN).filter(p => p[0] < -7.8), { z0: Z.crown - 0.14, z1: Z.crown, bevel: 0 }), 'satin');
  put(plate(shift(gearOutline(2.08, 42, 0.26), [-10.08, 3.75]).filter(p => p[0] > -8.7), { z0: Z.ledge - 0.14, z1: Z.ledge, bevel: 0 }), 'satin');
  put(plate(hole([-8.1, 7.0], 0.42, 20), { z0: Z.crown - 0.4, z1: Z.crown - 0.2, bevel: 0.04 }), 'gilt', 'gilt');

  // ---- the barrels: a gilt wheel each, with a sunray lid let into a bright rim
  for (const [i, at] of [P.BAR1, P.BAR2].entries()) {
    const teeth = shift(gearOutline(P.BAR_R, 96, 0.28, { phase: i * 0.03 }), at), w = plate(teeth, { z0: Z.barrel - 0.3, z1: Z.barrel, bevel: 0 });
    still.gilt.push(w.top, w.edge);
    const face = plate(hole(at, P.LID_R, 96), { z0: Z.barrel - 0.01, z1: Z.lid, bevel: 0.04 });
    still.sunGilt.push(centred(face.top, i ? at : [2.2, 10.4])); still.gilt.push(face.edge);      // the first one's rays meet above its middle on the picture
  }

  // ---- the grey bridge with the jewel count, the brushed plate on it, and the wheels beside them
  const grey = P.grey(), G = P.STONES, S = P.SATIN, SUNK = 0.72;
  put(block(grey, { holes: G.grey.map(at => hole(at, 0.55)), z1: Z.grey, foot: Z.greyLow, bevel: 0.05 }), 'matt', 'bevels', 1); still.dark.push(underside(grey, Z.greyLow));
  // the seat the bearing is screwed to, a low ring round a threaded hole: no picture shows it [E]
  put(block(hole(AX, P.SATIN_R, 96), { holes: [...G.satin.map(at => hole(at, 0.53)), ...S.screws.map(([at]) => hole(at, 0.66)), hole(AX, 0.42, 30)], deep: [hole(G.sunk, SUNK, 32)], z1: Z.satin, foot: Z.grey - 0.01, bevel: 0.05 }), 'satin');
  put(plate(hole(AX, 1.15, 48), { holes: [hole(AX, 0.42, 30)], z0: Z.satin - 0.02, z1: Z.satin + 0.14, bevel: 0.05 }), 'satin', 'polished');
  still.walls.push(deepWall(hole(AX, 0.42, 30), Z.greyLow, Z.satin, { inside: true })); floor(hole(AX, 0.44), Z.greyLow + 0.02);
  for (const [at, z] of [...G.grey.map(at => [at, Z.grey]), ...G.satin.map(at => [at, Z.satin])]) { floor(hole(at, 0.57), z - 0.2); stone(at, 0.52, z - 0.02); }
  still.satin.push(sheet(hole(G.sunk, SUNK + 0.01, 32), Z.satin - 0.22, [hole(G.sunk, 0.52, 28)])); floor(hole(G.sunk, 0.54), Z.satin - 0.34); stone(G.sunk, 0.5, Z.satin - 0.16);
  stone(G.plate, 0.42, Z.plate + 0.02, 0.1); stone(G.lobe, 0.6, Z.plate - 0.01); stone(G.low, 0.57, Z.plate - 0.01);
  // the collar jewel, in a bright ring on a small neck of its own
  put(plate(hole(G.collar, 0.97, 44), { holes: [hole(G.collar, 0.72, 40)], z0: Z.recess - 0.3, z1: Z.plate - 0.04, bevel: 0.04 }), 'matt', 'bevels', 0.9); still.walls.push(deepWall(hole(G.collar, 0.97, 44), Z.train + 0.05, Z.recess - 0.29)); still.dark.push(underside(hole(G.collar, 0.97, 44), Z.train + 0.05));
  put(plate(hole(G.collar, 0.73, 40), { holes: [hole(G.collar, 0.6, 36)], z0: Z.recess - 0.1, z1: Z.plate + 0.02, bevel: 0.04 }), 'polished', 'polished'); floor(hole(G.collar, 0.64), Z.plate - 0.2); stone(G.collar, 0.6, Z.plate - 0.03);
  for (const at of S.pins) put(plate(hole(at, 0.25, 20), { z0: Z.satin - 0.02, z1: Z.satin + 0.07, bevel: 0.05 }), 'polished');
  for (const [at, deg] of S.screws) { still.satin.push(sheet(hole(at, 0.67), Z.satin - 0.2)); fix(at, 0.55, Z.satin - 0.2, Z.satin + 0.05, deg); }
  const third = wheel({ r: 1.98, teeth: 42, depth: 0.2, rim: 0.3, hub: 0.6, spokes: 5, spokeW: 0.32, z0: Z.train - 0.12, z1: Z.train });
  still.gilt.push(third.top.translate(...P.WHEEL3, 0), third.edge.translate(...P.WHEEL3, 0)); floor(hole(P.WHEEL3, 2.14, 40), Z.well + 0.02);
  const winder = wheel({ r: 1.78, teeth: 26, depth: 0.34, spokes: 0, z0: Z.winder - 0.2, z1: Z.winder });
  still.satin.push(winder.top.translate(...P.WINDER, 0)); still.polished.push(winder.edge.translate(...P.WINDER, 0));

  // ---- under the balance: a dark bridge, two screws, the escape wheel, the fork and its stones. The picture shows these only in part [E]
  {
    const down = Z.low - 0.25, pts = [[-5.7, -4.3], [-4.6, -3.8], [-2.6, -5.2], [-2.0, -7.4], [-2.4, -8.8], [-1.4, -10.8], [-1.3, -12.3], [-2.4, -12.3], [-3.6, -10.8], [-4.7, -9.4], [-5.6, -7.2], [-6.1, -5.5]];
    const p = plate(pts, { z0: down - 0.1, z1: down, bevel: 0.05 }); still.matt.push(tinted(p.top, 0.5)); still.bevels.push(p.edge); still.walls.push(deepWall(pts, Z.well, down - 0.095));
    for (const [at, deg] of [[[-4.92, -5.42], 27], [[-6.88, -11.02], 7]]) {
      put(plate(hole(at, 1.05, 36), { holes: [hole(at, 0.84, 32)], z0: Z.well, z1: down + 0.16, bevel: 0.05, holeBevel: 0.08 }), 'matt', 'bevels', 0.55);
      floor(hole(at, 0.9), down - 0.05); fix(at, 0.75, down - 0.05, down + 0.14, deg);
    }
    const bar = (at, half, wide, deg, z) => { const q = plate(box(half, wide), { z0: z, z1: z + 0.12, bevel: 0.03 }); for (const g of [q.top, q.edge]) g.rotateZ(deg * DEG).translate(at[0], at[1], 0); return q; };
    const z = Z.low + 0.02;
    put(bar([-3.9, -7.05], 0.52, 0.17, 62, z), 'satin'); put(bar([-4.0, -6.6], 0.3, 0.14, 10, z), 'satin');
    for (const [at, half, deg] of [[[-3.75, -7.45], 0.5, -64], [[-3.55, -8.15], 0.3, 25]]) put(bar(at, half, 0.12, deg, z + 0.05), 'ruby', 'ruby');
    stone([-4.5, -8.95], 0.42, z); stone([-2.3, -10.65], 0.5, z);
  }
  const escape = wheel({ r: 1.22, teeth: 20, depth: 0.25, club: true, spokes: 4, rim: 0.13, hub: 0.3, spokeW: 0.14, z0: Z.low - 0.06, z1: Z.low + 0.02 });
  const escapement = new THREE.Group(); escapement.name = 'escape wheel'; escapement.position.set(-4.3, -7.55, 0); calibre.add(escapement);
  add(join([escape.top, escape.edge]), gilt, 'escape wheel teeth', escapement);

  // ---- the cock: two striped feet on the plate, and the brushed middle that bridges the balance and holds its jewel and spring
  const feet = P.cockFeet(), B = P.BALANCE, over = ([x, y]) => (Math.hypot(x - B[0], y - B[1]) < P.BALANCE_R + 0.35 ? Z.cockLow : Z.well);   // the feet too are cut away over the balance
  for (const [i, pts] of feet.entries()) {
    const [at, deg] = P.COCK_SCREWS[i];
    put(plate(pts, { holes: [hole(at, P.SINK, 36)], z0: Z.cock - P.CONE, z1: Z.cock, bevel: 0.12, holeBevel: P.CONE, steps: 3 }), 'stripes');
    still.walls.push(deepWall(pts, over, Z.cock - P.CONE + 0.005)); still.dark.push(underside(pts, Z.cockLow)); sunk(at, deg, Z.cock);
    // where the cut-away ends: the foot's wall across it
    still.walls.push(deepWall(P.footUnder[i], Z.well, Z.cockLow + 0.01));
  }
  const middle = P.cockMiddle();
  put(plate(middle, { holes: [hole(B, 0.86, 32), ...P.COCK_SMALL.map(([at]) => hole(at, 0.6))], z0: Z.cock - 0.16, z1: Z.cock + 0.03, bevel: 0.1, holeBevel: 0.07, steps: 3 }), 'cockGrey');
  still.walls.push(deepWall(middle, Z.cockLow, Z.cock - 0.155)); still.dark.push(underside(middle, Z.cockLow));
  for (const [at, deg] of P.COCK_SMALL) { floor(hole(at, 0.62), Z.cock - 0.2); fix(at, 0.53, Z.cock - 0.2, Z.cock + 0.01, deg); }
  floor(hole(B, 0.9), Z.stone - 0.25); put(plate(hole(B, 0.8, 32), { holes: [hole(B, 0.46, 24)], z0: Z.stone - 0.25, z1: Z.stone + 0.04, bevel: 0.08 }), 'gilt', 'gilt');
  { const j = jewel(B, 0.48, Z.stone - 0.02, { pivot: false }); still.ruby.push(j.stone, sheet(hole(B, 0.3, 16), Z.stone - 0.08)); }
  still.gilt.push(...[1, -1].map(s => ridge(shift(smooth([[-0.5, -0.42], [-0.44, 0.02], [-0.2, 0.18], [-0.34, 0.48]].map(([x, y]) => [s * x, y]), 4), B), 0.045, Z.stone + 0.01, 0.06)));
  // the stud's arm below it, open round the spring's outer coil, with its polished pin and its small bolt
  { const p = plate(P.STUD_ARM, { z0: Z.stud - 0.14, z1: Z.stud, bevel: 0.07 }); put(p, 'cockGrey'); still.walls.push(deepWall(P.STUD_ARM, Z.studLow - 0.05, Z.stud - 0.135)); still.dark.push(underside(P.STUD_ARM, Z.studLow - 0.05)); }
  put(plate(hole(P.STUD, 0.27, 20), { z0: Z.stud - 0.05, z1: Z.stud + 0.06, bevel: 0.05 }), 'polished'); put(plate(hole(P.BOLT, 0.22, 6), { z0: Z.studLow - 0.1, z1: Z.stud - 0.06, bevel: 0.04 }), 'polished');

  // ---- the balance: gilt, four arms [P], a timing weight near the end of each
  const balance = new THREE.Group(); balance.name = 'balance'; balance.position.set(B[0], B[1], 0); calibre.add(balance);
  {
    const PHASE = 74 * DEG, top = Z.balance - 0.06, parts = [], slots = [];
    const w = wheel({ r: P.BALANCE_R, rim: 0.27, hub: 0.55, spokes: 4, spokeW: 0.5, z0: top - 0.2, z1: top, bevel: 0.07, phase: PHASE, round: 128 });
    const rim = plate(ringPts(P.BALANCE_R, 128), { holes: [ringPts(P.BALANCE_R - 0.27, 128)], z0: top - 0.42, z1: Z.balance, bevel: 0.07 });
    parts.push(w.top, w.edge, rim.top, rim.edge);
    for (let k = 0; k < 4; k++) {
      const a = PHASE + k * TAU / 4, at = [3.88 * Math.cos(a), 3.88 * Math.sin(a)], p = plate(hole(at, 0.42, 24), { z0: top - 0.02, z1: top + 0.12, bevel: 0.03 }); parts.push(p.top, p.edge);
      slots.push(sheet([[-0.05, -0.3], [0.05, -0.3], [0.05, 0.3], [-0.05, 0.3]].map(([x, y]) => [at[0] + x * Math.cos(a) - y * Math.sin(a), at[1] + x * Math.sin(a) + y * Math.cos(a)]), top + 0.135));
    }
    add(join(parts), gilt, 'balance wheel', balance);
    const staff = plate(ringPts(0.3, 20), { z0: top - 0.1, z1: Z.cockLow + 0.02, bevel: 0.04 });
    add(join([staff.top, staff.edge]), polished, 'balance staff', balance);
    add(join(slots), dark, 'balance timing slots', balance);
  }
  const spring = hairspring({ r0: 0.42, r1: 2.75, turns: 12, width: 0.03, height: 0.12, z: Z.spring, segs: 32, color: 0xa4a5a9 });
  { const p = spring.geometry.attributes.position; spring.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i)]).flat(), 2)); }
  spring.position.set(B[0], B[1], 0); spring.rotation.z = 232 * DEG; keep(spring.material);   // its outer end is held at the stud
  calibre.add(spring);

  // ---- the bearing's still middle: a sunray disc and the slotted screw that holds it down. It comes off with the rotor
  {
    const d = plate(hole(AX, R.race - 0.06, 64), { holes: [hole(AX, 0.85, 40)], z0: Z.satin + 0.14, z1: Z.bearing, bevel: 0.05, holeBevel: 0.22, steps: 3 });
    held.steelSun.push(centred(d.top, AX)); held.polished.push(d.edge); held.dark.push(sheet(hole(AX, 0.9), Z.bearing - 0.3), sheet(hole(AX, R.bore - 0.1, 48), Z.satin + 0.17)); fix(AX, 0.74, Z.bearing - 0.3, Z.bearing + 0.02, 40, held);
  }

  const mats = { stripes, matt, satin, grained, polished, bevels, walls, gilt, sunGilt, ruby, dark, steelSun, cockGrey }, fixed = [], bare = [];
  for (const [from, to, name] of [[still, fixed, 'movement'], [held, bare, 'bearing']]) for (const [key, list] of Object.entries(from)) if (list.length) to.push(add(join(list), mats[key], `${name} ${key}`));
  fixed.push(...calibre.children.filter(o => / bridge$/.test(o.name)));

  // ---- the rotor
  const rotor = new THREE.Group(); rotor.name = 'rotor'; rotor.position.set(AX[0], AX[1], 0); calibre.add(rotor);
  const rotorWall = frosted.clone(); own.push(rotorWall);
  {
    const flat = [], bright = [], steel = [], black = [], side = [], out = rotorOutline();
    const body = plate(out, { holes: [ringPts(BORE, 64), fluteWindow()], z0: ROTOR_Z - 0.14, z1: ROTOR_Z, bevel: 0.05, holeBevel: 0.03 });
    flat.push(body.top); bright.push(body.edge); side.push(deepWall(out, Z.under, ROTOR_Z - 0.135), deepWall(ringPts(BORE, 64), Z.under, ROTOR_Z - 0.135, { inside: true }), underside(out, Z.under, [ringPts(BORE, 64)]));
    add(flutes(), roseFlutes, 'rotor flutes', rotor);
    // the band with the name, its ends short of the straight edges
    const end = r => Math.asin((DROP + 0.34) / r) / DEG;
    const band = plate([...arcD([0, 0], BAND[1], 180 + end(BAND[1]), 360 - end(BAND[1]), 2), ...arcD([0, 0], BAND[0], 360 - end(BAND[0]), 180 + end(BAND[0]), 2)], { z0: ROTOR_Z - 0.03, z1: ROTOR_Z + 0.02, bevel: 0.03 });
    add(band.top, roseBand, 'rotor band with the name', rotor); bright.push(band.edge);
    // the heavy rim: a polished slope outside the face, then an upright frosted wall down past the bridges' top. How far in it reaches is an estimate
    const IN = 9.3, lip = ROTOR_Z - 0.2, a0 = Math.PI + END * DEG, a1 = TAU - END * DEG;
    bright.push(swept([[FLAT_R - 0.02, ROTOR_Z, 72], [FLAT_R + 0.28, ROTOR_Z - 0.09, 70], [R.outer - 0.03, lip + 0.01, 66], [R.outer, lip - 0.03, 10]], 180 + END, 360 - END, 160));
    const rim = bentBar([[IN, Z.rim], [R.outer, Z.rim], [R.outer, lip - 0.03], [FLAT_R - 0.02, lip - 0.03], [FLAT_R - 0.02, Z.under + 0.02], [IN, Z.under + 0.02]], a0, a1, 140);
    side.push(rim.faces[0], rim.faces[1], rim.faces[5], rim.ends);
    for (const [s, a] of [[-1, a0], [1, a1]]) {        // the slope's own cut ends
      const cut = builder(), c = Math.cos(a), d = Math.sin(a), at = (r, z) => [r * c, r * d, z], q = [at(FLAT_R - 0.02, lip - 0.03), at(R.outer, lip - 0.03), at(R.outer - 0.03, lip + 0.01), at(FLAT_R - 0.02, ROTOR_Z)];
      cut.quad(...(s > 0 ? q : q.reverse()), [-s * d, s * c, 0]); flat.push(cut.geometry());
    }
    // the small point in the middle of the rim: the face runs out over the slope
    const tip = plate([...smooth([[-1.9, -FLAT_R + 0.14], [-1.1, -FLAT_R - 0.02], [-0.5, -FLAT_R - 0.14], [-0.2, -FLAT_R - 0.3], [0, -R.outer + 0.02]], 3), ...smooth([[0, -R.outer + 0.02], [0.2, -FLAT_R - 0.3], [0.5, -FLAT_R - 0.14], [1.1, -FLAT_R - 0.02], [1.9, -FLAT_R + 0.14]], 3).slice(1), [0.9, -FLAT_R + 0.2], [-0.9, -FLAT_R + 0.2]], { z0: lip - 0.03, z1: ROTOR_Z + 0.004, bevel: 0 });
    flat.push(tip.top); bright.push(tip.edge);
    // the emblem: a square with a raised frame, and the U of two lines
    const sq = plate(shift(box(SQUARE_H), SQUARE), { z0: Z.under + 0.1, z1: Z.emblem, bevel: 0.05 }), zs = Z.emblem;
    flat.push(sq.top); bright.push(sq.edge);
    bright.push(ridge(shift(box(1.6), SQUARE), 0.08, zs, 0.06, true), ridge(shift(box(1.4), SQUARE), 0.03, zs, 0.03, true));
    for (const p of emblemPaths(1.0, 1.14, -1.17)) bright.push(ridge(shift(p, SQUARE), 0.1, zs, 0.065));
    bright.push(ridge(ringPts(2.86, 72), 0.035, ROTOR_Z, 0.02, true, 3));      // a fine turned line on the hub
    // the bearing's outer race: a steel ring with black notches, and a polished ring inside it
    const notched = plate(gearOutline(BORE - 0.01, 42, 0.17), { holes: [ringPts(2.36, 48)], z0: Z.under, z1: ROTOR_Z - 0.11, bevel: 0, holeBevel: 0.02 }), hi = ROTOR_Z - 0.12;
    steel.push(notched.top, notched.edge, swept([[2.16, Z.under, 180], [2.16, hi - 0.06, 180], [2.16, hi - 0.06, 150], [2.2, hi - 0.01, 110], [2.28, hi, 80], [2.38, hi - 0.05, 50]], 0, 360, 72));
    black.push(sheet(ringPts(BORE + 0.02, 48), ROTOR_Z - 0.29, [ringPts(2.36, 48)]), underside(ringPts(BORE + 0.02, 48), Z.under, [ringPts(2.16, 48)]));
    for (let k = 0; k < 26; k++) { const a = TAU * k / 26; steel.push(new THREE.SphereGeometry(0.08, 8, 6).translate(2.04 * Math.cos(a), 2.04 * Math.sin(a), Z.bearing - 0.1)); }   // the balls, which go round with the race
    add(join(flat), frosted, 'rotor frosted faces', rotor); add(join(bright), rosePolish, 'rotor polished edges', rotor); add(join(side), rotorWall, 'rotor walls', rotor);
    add(join(steel), polished, 'rotor ball race', rotor); add(join(black), dark, 'rotor dark notches', rotor);
  }

  // ---- checks
  {
    const room = new THREE.Box3().setFromObject(seat), r = new THREE.Vector3(), reach = m => { const p = m.geometry.attributes.position; let v = 0; for (let i = 0; i < p.count; i++) v = Math.max(v, Math.hypot(r.fromBufferAttribute(p, i).x, r.y)); return v; };
    warn(room.min.z >= D.moveZ0 - 0.001 && room.max.z <= D.moveZ1 + 0.001, `heights ${room.min.z.toFixed(2)} to ${room.max.z.toFixed(2)} leave the room of dims.js`);
    const far = Math.max(...rotor.children.map(reach)); warn(far <= D.rotorR + 0.001, `the rotor reaches ${far.toFixed(2)}`);
    calibre.traverse(o => { if (o.isMesh) warn(o.geometry.attributes.uv && o.geometry.attributes.normal, `${o.name} lacks uv or normals`); });
  }

  // ---- the shade, and the motion
  const hang = rotorSwing({ heavy: -Math.PI / 2, rest: 0, rotor, clear: 74, bare }), SWING = 2.4;      // the balance swings about 137 degrees either way [E]
  const shade = movementShade({ frame: seat, still: [...fixed, ...bare, ...balance.children, ...escapement.children], rotor, bare, wall: { r: 16.2, h: LEVEL + 1.3 }, floor: Z.floor });
  calibre.traverse(o => { if (o.isMesh && o !== spring && o.material !== dark) o.material = shade.on(o.material, o.material === rotorWall ? { as: 'side' } : {}); });
  const tick = (date, dt, camera) => {
    const now = beat(date, 4);                                                 // from the clock, so a frozen clock gives a still movement
    balance.rotation.z = SWING * now.swing; spring.userData.wind(SWING * now.swing);
    escapement.rotation.z = -((now.beats % 40) - 1 + now.step) * TAU / 40;
    rotor.rotation.z = hang.step(dt, camera, calibre, frozen); shade.update();
  };
  return { group, tick, dispose: () => { shade.dispose(); for (const o of new Set(own)) o.dispose(); } };
}
