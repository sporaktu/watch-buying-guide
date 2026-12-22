// Everything above the case top: the smooth polished bezel, the dark gasket inside it and the sapphire that stands proud.
//
// The bezel is one closed turned section, read off the maker's side view (S) and front view (F): a skirt that leans out from
// the seat, a tight round at the widest point, a steep narrow band, a crisp turn, the broad and almost straight slope, a
// crisp crest and a narrow bevel falling to the inner wall. A mirror this wide shows every fault, so each row of the section
// carries its own normal, taken from the curve and never from the triangles, and the crisp lines are true small rounds.
//
// A STATED TRICK: on F the two narrow faces, the steep band and the inner bevel, are not the slope's tone: they mirror the
// case and the crystal beside them, which the room of F.bezel does not hold. So those two carry a grey, by the angle round the
// dial, as F shows it. The crystal's rim is done the same way. The broad slope is plain mirror.
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, lathe, merge } from '../../kit/geo.js';
import { D } from './dims.js';

const SEGS = 320;
// NOT IN DIMS: the crest's radius. F has the line between slope and bevel at 16.80 to 16.90 on seven radii (dims: 17.0).
const CREST_R = 16.88;
const BOW = 0.04;            // [R] S: how far the slope stands out over a straight line, in its middle
// NOT IN DIMS: the inner bevel's foot. On F the bevel runs in to r 16.55 and leaves only a hairline beside the crystal, so it
// ends in a small lip that stands a little inside the wall at bezelInnerR (16.6).
const LIP_R = 16.56;
const BEVEL_Z = 7.8;         // [E] the lip's height
const SLIT_R = 19.2;         // [E] the wall under the foot
const FOOT_Z = 5.56;         // [E] the inner wall ends here, over the seat's floor and well below the ledge
const ROUND = { edge: 0.15, turn: 0.05, crest: 0.045, foot: 0.05 };   // [R] S, edge; [E] the others: they read as lines on F

// Tones of the narrow faces on F, 0 to 255, every ten degrees from 3 o'clock toward 12.
const BAND = [50, 53, 140, 109, 101, 108, 112, 141, 142, 142, 171, 197, 197, 184, 178, 199, 229, 248, 208, 141, 142, 141, 141, 142, 143, 139, 90, 69,
  69, 119, 193, 215, 162, 109, 50, 50];
const BEVEL = [150, 45, 60, 45, 31, 30, 31, 31, 31, 30, 39, 151, 190, 192, 148, 43, 42, 41, 36, 32, 20, 23, 80, 160, 200, 230, 233, 241, 244, 244, 244, 243,
  241, 235, 232, 220];
const RIM = [254, 199, 106, 104, 103, 103, 104, 104, 103, 100, 103, 104, 104, 103, 120, 254, 255, 255, 250, 140, 60, 24, 118, 193, 228, 248, 224, 205,
  211, 237, 225, 192, 165, 166, 201, 246];

const linear = (tone) => { const s = tone / 255; return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
/** A table's value at an angle in degrees, as light. */
function toneAt(table, deg) {
  const p = ((deg % 360) + 360) % 360 / 10, i = Math.floor(p), t = p - i;
  return linear(table[i % 36] * (1 - t) + table[(i + 1) % 36] * t);
}

// --- sections: rows of [r, z, a], a being the way the surface faces: 0 up out of the dial, 90 outward, -90 to the axis -----
const facing = (r0, z0, r1, z1) => Math.atan2(z1 - z0, r0 - r1) / DEG;   // of a line walked from the foot up to the crest
/** The corner p, where a face looking to a0 meets one looking to a1, as an arc of radius rad. */
function round([r, z], a0, a1, rad, n) {
  const n0 = [Math.sin(a0 * DEG), Math.cos(a0 * DEG)], n1 = [Math.sin(a1 * DEG), Math.cos(a1 * DEG)];
  const k = rad / (1 + n0[0] * n1[0] + n0[1] * n1[1]), c = [r - k * (n0[0] + n1[0]), z - k * (n0[1] + n1[1])];
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + (a1 - a0) * i / n;
    return [c[0] + rad * Math.sin(a * DEG), c[1] + rad * Math.cos(a * DEG), a];
  });
}

/** The bezel's section from its foot over the crest to the foot of the inner wall, in runs that share a tone. */
function section() {
  const base = [D.bezelBaseR, D.bezelZ0], turn = [D.bezelTurnR, D.bezelTurnZ], crest = [CREST_R, D.bezelTop], low = [LIP_R, BEVEL_Z];
  // the widest point's corner stands out a little, so that its round reaches bezelR
  let edge = [D.bezelR, D.bezelEdgeZ], skirt, band;
  for (let i = 0; i < 6; i++) {
    skirt = facing(...base, ...edge); band = facing(...edge, ...turn);
    const far = Math.max(...round(edge, skirt, band, ROUND.edge, 24).map(p => p[0]));
    edge = [edge[0] + D.bezelR - far, edge[1]];
  }
  const chord = facing(...turn, ...crest), length = Math.hypot(turn[0] - crest[0], turn[1] - crest[1]);
  const swing = 2 * Math.atan(2 * BOW / length) / DEG, big = length / 2 / Math.sin(swing * DEG), bevel = facing(...crest, ...low);
  const mid = [(turn[0] + crest[0]) / 2, (turn[1] + crest[1]) / 2], back = big * Math.cos(swing * DEG);
  const c = [mid[0] - back * Math.sin(chord * DEG), mid[1] - back * Math.cos(chord * DEG)];
  const slope = Array.from({ length: 9 }, (_, i) => { const a = chord + swing * (0.985 - 1.95 * i / 8); return [c[0] + big * Math.sin(a * DEG), c[1] + big * Math.cos(a * DEG), a]; });
  return {
    // under the foot a wall goes down past the seat's floor, so nothing shows through the slit there
    under: [[SLIT_R, D.seatZ - 0.08, 90], [SLIT_R, D.bezelZ0, 90], [SLIT_R, D.bezelZ0, 180]],
    skirt: [...round(base, 180, skirt, ROUND.foot, 3), ...round(edge, skirt, band, ROUND.edge, 8)],
    band: round(edge, skirt, band, ROUND.edge, 8).slice(-1),
    turn: round(turn, band, chord + swing, ROUND.turn, 4),
    slope,
    crest: round(crest, chord - swing, bevel, ROUND.crest, 4),
    bevel: [...round(low, bevel, -90, ROUND.foot, 3)],
    wall: [[D.bezelInnerR, BEVEL_Z - 0.12, -90], [D.bezelInnerR, FOOT_Z, -90]],
  };
}

/** Rows of [r, z, a, light(deg)] turned about the axis, with their own normals and a grey at each corner. */
function turned(rows, segs = SEGS) {
  const P = [], N = [], C = [], U = [], idx = [], w = segs + 1;
  rows.forEach(([r, z, a, light], i) => {
    for (let j = 0; j <= segs; j++) {
      const t = TAU * (j % segs) / segs, c = Math.cos(t), s = Math.sin(t), g = light ? light(360 * j / segs) : 1;
      P.push(r * c, r * s, z); N.push(Math.sin(a * DEG) * c, Math.sin(a * DEG) * s, Math.cos(a * DEG));
      C.push(g, g, g); U.push(j / segs, i / rows.length);
      // two rows in one place are only a change of grey, with no face between them
      if (i && j && (r !== rows[i - 1][0] || z !== rows[i - 1][1])) { const q = i * w + j; idx.push(q - 1 - w, q - w, q, q - 1 - w, q, q - 1); }
    }
  });
  const g = new THREE.BufferGeometry();
  for (const [name, list, size] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['uv', U, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
  g.setIndex(idx);
  return g;
}

/** A copy of one of this watch's steels that takes the greys. A plain clone() would lose what finish.js wrote into its shader. */
function greyed(m) {
  const c = m.clone();
  c.onBeforeCompile = m.onBeforeCompile;
  c.customProgramCacheKey = m.customProgramCacheKey;
  c.vertexColors = true;
  return c;
}

function bezelGeometry() {
  const s = section(), lit = (rows, light) => rows.map(([r, z, a]) => [r, z, a, light]);
  // what the room gives straight down there is 0.6 of white, and the band must also be dark from the side [R, S: black]
  const band = (deg) => Math.min(1, 1.35 * toneAt(BAND, deg)), bevel = (deg) => 0.9 * toneAt(BEVEL, deg);
  return turned([
    ...lit(s.under, () => 0.05), ...lit(s.skirt, () => 0.14), ...lit(s.band, band), ...lit(s.turn.slice(0, 1), band), ...lit(s.turn.slice(1)), ...lit(s.slope), ...lit(s.crest.slice(0, -1)),
    ...lit(s.crest.slice(-1), bevel), ...lit(s.bevel, bevel), ...lit(s.wall, () => 0.05),
  ]);
}

// --- the crystal ------------------------------------------------------------------------------------------------------
// Its section on S: flat to glassFlatR, a quarter of an ellipse to glassEdgeR, upright, then a foot that spreads to glassR beside
// the bezel. On F the foot's top is the opaque ring at r 16.36 to 16.55 with a dark hairline inside it; the round is clear.
const RIM_R = 16.35, RIM_Z = 8.06, HAIR = 0.035, LINE_R = 15.98;
const dome = (n) => Array.from({ length: n + 1 }, (_, i) => {
  const t = Math.PI / 2 * i / n, a = D.glassEdgeR - D.glassFlatR, b = D.glassTop - D.glassEdgeZ;
  return [D.glassFlatR + a * Math.cos(t), D.glassEdgeZ + b * Math.sin(t)];
});

const domeZ = (r) => D.glassEdgeZ + (D.glassTop - D.glassEdgeZ) * Math.sqrt(Math.max(0, 1 - ((r - D.glassFlatR) / (D.glassEdgeR - D.glassFlatR)) ** 2));

/** The edge as a tint laid over what is behind it: each corner carries its light and how much it covers. */
function edgeMaterial() {
  return new THREE.ShaderMaterial({
    name: 'crystal edge',
    uniforms: { lamp: { value: new THREE.Color(1, 1, 1) } },
    vertexShader: `attribute vec2 tone; varying vec2 vT; varying vec3 vN; varying vec3 vV;
      void main() { vec4 mv = modelViewMatrix * vec4( position, 1.0 ); vT = tone; vN = normalMatrix * normal; vV = - mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 lamp; varying vec2 vT; varying vec3 vN; varying vec3 vV;
      void main() {
        float f = 1.0 - abs( dot( normalize( vN ), normalize( vV ) ) );
        float a = vT.y * ( gl_FrontFacing ? 1.0 : 0.4 );
        gl_FragColor = vec4( vT.x * vec3( 0.985, 1.0, 1.0 ) * lamp * lamp * lamp, min( 1.0, a + ( 1.0 - a ) * 0.3 * f * f * f ) );
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  });
}

/** rows of [r, z, light, cover], the last two a number or a function of the angle in degrees, turned as one smooth face. */
function toned(rows, segs = 240) {
  const g = lathe([rows.map(([r, z]) => [r, z])], { segs }), t = [];
  const at = (v, j) => typeof v === 'function' ? v(360 * j / segs) : v;
  for (const [, , light, cover] of rows) for (let j = 0; j <= segs; j++) t.push(at(light, j), at(cover, j));
  g.setAttribute('tone', new THREE.Float32BufferAttribute(t, 2));
  return g;
}

function crystal(M) {
  const R = D.glassR, E = D.glassEdgeR, under = 0.02;
  const face = M.crystal.clone(), inner = M.crystalInner.clone();
  face.specularIntensity = 0.03; inner.specularIntensity = 0.006;   // no veil over the white dial
  const shell = lathe([
    [[R, D.glassUnder], [R, RIM_Z]], [[R, RIM_Z], [RIM_R, RIM_Z + 0.03]], [[RIM_R, RIM_Z + 0.03], [E + 0.05, RIM_Z + 0.12], [E, RIM_Z + 0.2], ...dome(12)],
    [[D.glassFlatR, D.glassTop], [0.2, D.glassTop], [0, D.glassTop]],
  ], { segs: 240 });
  const floor = lathe([[[0, D.glassUnder], [0.2, D.glassUnder], [R - 0.03, D.glassUnder]]], { segs: 160 });
  const rim = (deg) => toneAt(RIM, deg), pale = 0.62;
  // Under the round, toward 12, F shows a black line at r 15.96 with grey inside it: the top of the engraved ring, seen bent.
  // It is there from 60 to 120 degrees and faint elsewhere.
  const top = (deg) => 1 - THREE.MathUtils.smoothstep(Math.abs(deg - 90), 24, 40), line = (deg) => 0.15 + 0.75 * top(deg), inside = (deg) => 0.5 * top(deg);
  const edgeAt = (r, light, cover) => [r - under, domeZ(r) - under, light, cover];
  const edge = merge([
    toned([[R - under, D.glassUnder + 0.05, 0.3, 0.3], [R - under, RIM_Z - under, 0.3, 0.3]]),
    toned([[R - under, RIM_Z - under, rim, 0.92], [RIM_R, RIM_Z + 0.03 - under, rim, 0.92]]),
    toned([[RIM_R, RIM_Z + 0.03 - under, 0.03, 0.6], [RIM_R - HAIR, RIM_Z + 0.045 - under, 0.03, 0.6]]),
    toned([[RIM_R - HAIR, RIM_Z + 0.045 - under, pale, 0.25], [E + 0.03, RIM_Z + 0.1, pale, 0.3], [E - under, RIM_Z + 0.2, pale, 0.3], edgeAt(E - 0.03, pale, 0.28), edgeAt(LINE_R, pale, 0.26)]),
    toned([edgeAt(LINE_R, 0, line), edgeAt(LINE_R - 0.045, 0, line)]),
    toned([edgeAt(LINE_R - 0.045, 0.17, inside), edgeAt(15.72, 0.17, inside), edgeAt(15.62, 0.17, 0)]),
    toned([edgeAt(LINE_R - 0.045, pale, 0.2), edgeAt(15.7, pale, 0.12), edgeAt(15.4, pale, 0.04), edgeAt(D.glassFlatR + 0.02, pale, 0)]),
  ]);
  const g = new THREE.Group();
  g.name = 'crystal';
  const add = (geo, mat, name, order) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.renderOrder = order; g.add(m); };
  add(edge, edgeMaterial(), 'crystal edge', 18);
  add(floor, inner, 'crystal underside', 19);
  add(shell, face, 'crystal', 20);
  return g;
}

export async function buildBezel({ M, F, report }) {
  const group = new THREE.Group();
  group.name = 'bezel';
  const ring = new THREE.Mesh(bezelGeometry(), greyed(F.bezel));
  ring.name = 'bezel, polished ring';
  ring.castShadow = ring.receiveShadow = true;

  // Black, between the bevel's foot and the crystal, and down past the ledge, so no steel shows outside that.
  const top = BEVEL_Z - 0.03, r = D.glassR + 0.012;
  const gasket = new THREE.Mesh(lathe([[[D.bezelInnerR + 0.08, top], [r, top]], [[r, top], [r, D.ledgeZ - 0.2]]], { segs: 240 }), M.gasket);
  gasket.name = 'gasket';
  group.add(ring, gasket, crystal(M));

  let triangles = 0;
  group.traverse((o) => {
    if (!o.isMesh) return;
    triangles += o.geometry.index.count / 3;
    if (o.geometry.attributes.position.array.some(v => !Number.isFinite(v))) (report.warnings ||= []).push(`bezel: ${o.name} has a position that is not a number`);
  });
  const { max, min } = new THREE.Box3().setFromObject(ring);
  if (Math.abs(max.x - D.bezelR) > 0.02 || Math.abs(max.z - D.bezelTop) > 0.03 || min.z > D.bezelZ0) (report.warnings ||= []).push('bezel: the ring is not the size of dims.js');
  report.bezel = { across: +(2 * max.x).toFixed(3), top: +max.z.toFixed(3), triangles };
  return { group };
}
