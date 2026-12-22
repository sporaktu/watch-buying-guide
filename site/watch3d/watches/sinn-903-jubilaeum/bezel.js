// Everything over the case top of the Sinn 903 Ti II Jubilaeum: the turning bezel with its 60 flutes and three small
// screws, the slide-rule ring it carries round with it, and the domed crystal, which stands still. Millimetres; +Z faces
// the viewer, 12 o'clock is +Y.
//
// The flutes: the bezel's wall is a cone, narrower at the foot, and a cutter of one constant section ran straight down it.
// Because the wall leans in and the cut does not, each flute is widest at the top and runs out to a rounded point below.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, DEG, TAU, lathe, planarUV } from '../../kit/geo.js';
import { mmCanvas, onCircle } from '../../kit/type.js';
import { D, flangeZ, glassInner, glassOuter } from './dims.js';
import { COL } from './finish.js';
import { RING_NUMBERS, RING_RED, paint, ruleAngle, ruleMarks } from './figures.js';

const T = 1 / BRUSH_TILE, PITCH = TAU / D.flutes, HALF = Math.PI * D.bezelR / D.flutes;   // half a flute, mm along the edge

// The wall is not upright. Its outline on Sinn's side render falls from r 20.52 at z 8.3 to 20.30 at 7, 20.13 at 6 and
// 19.92 at 5.1: a lean of 0.17 in 1.
const LEAN = 0.17, WALL_TOP = 8.26;
const wallR = (z) => D.bezelR - LEAN * (WALL_TOP - z);
const DEPTH = D.fluteDepth, FLOOR = D.bezelR - DEPTH, FOOT = WALL_TOP - DEPTH / LEAN;   // FOOT, 5.52, is where wall and floor meet
const TIP_R = 0.35;                                       // the round of a tip seen from above
const SLOPE = 2 * Math.atan(DEPTH / HALF), HOLLOW = HALF / Math.sin(SLOPE) - TIP_R, BEND = HOLLOW * Math.sin(SLOPE);
/** The cutter's section: radius at y mm from a flute's middle, and its slope. */
function section(y) {
  const a = Math.min(Math.abs(y), HALF), s = Math.sign(y);
  if (a <= BEND) { const q = Math.sqrt(HOLLOW * HOLLOW - a * a); return [FLOOR + HOLLOW - q, s * a / q]; }
  const b = HALF - a, q = Math.sqrt(TIP_R * TIP_R - b * b);
  return [D.bezelR - TIP_R + q, s * b / q];
}
/** Half the flute's width where the wall is r from the axis. */
function halfWidth(r) {
  if (r >= D.bezelR) return HALF;
  if (r <= FLOOR) return 0;
  let a = 0, b = HALF;
  for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (section(m)[0] < r) a = m; else b = m; }
  return (a + b) / 2;
}
// The polished top: one shallow cone from the crystal's rim out, broken over the scalloped edge by a round of NOSE.
const RIM = 0.31, NOSE = 0.15, TURN = Math.PI / 2 - Math.atan(RIM);
const rimZ = (r) => D.bezelLipZ - RIM * (r - D.bezelInnerR);
const noseFoot = (r) => rimZ(r - NOSE + NOSE * Math.cos(TURN)) - NOSE * Math.sin(TURN);

// The screws, read off the pictures. One shows on each of Sinn's two side renders, each 30 degrees above the horizontal, so three, 120 apart.
const SCREW = { at: [30, 150, 270], z: 5.84, hole: 0.53, head: 0.46, slot: 0.13, turn: [40, -8, 65] };

const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

// ---------------------------------------------------------------------------------------------- the fluted bezel

function faces() {
  const pos = [], nor = [], tex = [], col = [], idx = [];
  return {
    /** A sheet through rows of corners { p, n, uv, s }, each wound to face its corners' normals. */
    sheet(rows) {
      const o = pos.length / 3, m = rows[0].length;
      for (const r of rows) for (const v of r) { const l = Math.hypot(...v.n); pos.push(...v.p); nor.push(v.n[0] / l, v.n[1] / l, v.n[2] / l); tex.push(...(v.uv || [0, 0])); col.push(v.s ?? 1, v.s ?? 1, v.s ?? 1); }
      const face = (a, b, c) => {
        const P = (i) => pos.slice(3 * i, 3 * i + 3), A = P(a), B = P(b), C = P(c), e = [0, 1, 2].map(k => B[k] - A[k]), f = [0, 1, 2].map(k => C[k] - A[k]);
        const x = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
        if (Math.hypot(...x) < 1e-9) return;
        const s = [0, 1, 2].reduce((t, k) => t + x[k] * (nor[3 * a + k] + nor[3 * b + k] + nor[3 * c + k]), 0);
        if (s > 0) idx.push(a, b, c); else idx.push(a, c, b);
      };
      for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < m - 1; j++) { const a = o + i * m + j, b = a + m; face(a, b, b + 1); face(a, b + 1, a + 1); }
    },
    geo() {
      const g = new THREE.BufferGeometry();
      for (const [name, list, size] of [['position', pos, 3], ['normal', nor, 3], ['uv', tex, 2], ['color', col, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
      g.setIndex(idx);
      return g;
    },
  };
}

function fluted() {
  const polished = faces(), satin = faces(), laps = Math.round(TAU * D.bezelR * T);
  const spin = (a, r, z, out, side, up) => { const c = Math.cos(a), s = Math.sin(a); return { p: [r * c, r * s, z], n: [out * c - side * s, out * s + side * c, up] }; };
  const levels = span(0, 1, 16).map(t => FOOT + (WALL_TOP - FOOT) * t * t * (3 - 2 * t));   // close together at both ends, where the width changes fastest
  const widths = levels.map(z => halfWidth(wallR(z)));
  // the columns stand at even turns of the section, 5 to the hollow's half and 5 to the tip's; lower down, where the flute
  // is narrower, they are cut off at its edge, so that every column runs straight up the cut as the cutter did
  const turn = SLOPE / 5, half = [...span(0, 5, 5).map(i => HOLLOW * Math.sin(i * turn)), ...span(4, 0, 4).map(i => HALF - TIP_R * Math.sin(i * turn))];
  const cols = [...half.slice(1).reverse().map(y => -y / HALF), ...half.map(y => y / HALF)];
  const wall = (a, z, s) => ({ ...spin(a, wallR(z), z, 1, 0, -LEAN), uv: [a / TAU * laps, z * T], s });
  for (let i = 0; i < D.flutes; i++) {
    const mid = (i + 0.5) * PITCH;                      // tips stand at 3 o'clock and every 6 degrees from there
    const cut = (y, z) => { const [r, k] = section(y); return { ...spin(mid + y / D.bezelR, r, z, 1, -k, 0), s: 0.8 + 0.2 * Math.min(1, (r - FLOOR) / DEPTH) }; };
    const rows = levels.map((z, k) => cols.map(u => cut(Math.max(-widths[k], Math.min(widths[k], u * HALF)), z)));
    rows.push(cols.map(u => cut(u * HALF, noseFoot(section(u * HALF)[0]))));
    polished.sheet(rows);
    // over the edge, and in across the top
    const top = span(0, TURN, 4).map(t => cols.map(u => {
      const [r, k] = section(u * HALF), l = Math.hypot(1, k), z = noseFoot(r);
      return spin(mid + u * HALF / D.bezelR, r - NOSE + NOSE * Math.cos(t), z + NOSE * Math.sin(t), Math.cos(t) / l, -k * Math.cos(t) / l, Math.sin(t));
    }));
    polished.sheet(top);
    polished.sheet([1, 0.5, 0].map(f => cols.map(u => {
      const r = D.bezelInnerR + f * (section(u * HALF)[0] - NOSE + NOSE * Math.cos(TURN) - D.bezelInnerR);
      return spin(mid + u * HALF / D.bezelR, r, rimZ(r), RIM, 0, 1);
    })));
    // the satin between this flute and the next, and the plain band under them
    const from = mid, w = HALF / D.bezelR;
    satin.sheet(levels.map((z, k) => span(0, 1, 4).map(f => { const b = widths[k] / D.bezelR; return wall(from + b + f * 2 * (w - b), z, 1); })));
    satin.sheet([D.bezelZ0 + 0.06, FOOT].map(z => span(0, 1, 4).map(f => wall(from + f * 2 * w, z, z < 5.2 ? 0.8 : 1))));
  }
  return { polished: polished.geo(), satin: satin.geo() };
}

/** A slotted screw, its face laid on the wall: a dark ring, the head, the slot. */
function screws(F, part) {
  const g = new THREE.Group(), tilt = Math.atan(LEAN);
  g.name = 'bezel screws';
  const flat = (r, z) => lathe([[[r, z], [0, z]]], { segs: 28, shade: () => 1 });
  const head = lathe([[[SCREW.head, 0.014], [SCREW.head - 0.05, 0.034]], [[SCREW.head - 0.05, 0.034], [0, 0.038]]], { segs: 28, shade: (r) => (r > SCREW.head - 0.06 ? 0.9 : 0.7) });
  const slot = new THREE.PlaneGeometry(SCREW.slot, SCREW.head * 1.92).translate(0, 0, 0.042);
  SCREW.at.forEach((deg, i) => {
    const s = new THREE.Group(), a = deg * DEG, r = wallR(SCREW.z), c = Math.cos(tilt), k = Math.sin(tilt);
    s.add(part(flat(SCREW.hole, 0.012), F.dark, 'bezel screw hole', { cast: false }), part(head, F.tiPolishedAO, 'bezel screw', { cast: false }), part(slot, F.dark, 'bezel screw slot', { cast: false }));
    const out = new THREE.Vector3(Math.cos(a) * c, Math.sin(a) * c, -k), side = new THREE.Vector3(-Math.sin(a), Math.cos(a), 0), up = new THREE.Vector3().crossVectors(out, side);
    s.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, up, out)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), SCREW.turn[i] * DEG));
    s.position.set(r * Math.cos(a), r * Math.sin(a), SCREW.z);
    g.add(s);
  });
  return g;
}

// ---------------------------------------------------------------------------------------------- the slide-rule ring

const MAP = 19.3, EDGE_R = 18.95;            // half the canvas, mm; where the thin line runs round
// Read off the ring unrolled from Sinn's front render: marks [inner r, outer r, width].
const MARK = { long: [16.6, 17.5, 0.235], mid: [16.6, 17.18, 0.11], short: [16.6, 17.0, 0.11] };
// The figures are wider and heavier than the dial's: 65 is 1.69 wide and 0.74 tall over its strokes.
const FIGURE = { r: 17.87, h: 0.585, opts: { weight: 0.265, gap: 0.2, squeeze: 1.25 } };
const POINT = { half: 0.255, base: 17.45, tip: 16.65 };
const hex = (c) => `#${c.toString(16).padStart(6, '0')}`;

/** The print, in mm from the centre, as seen from above. The same painter makes the colours and the metal's map. */
function print(x, black, red) {
  const ink = (c) => { x.fillStyle = c; x.strokeStyle = c; };
  ink(black);
  for (const { v, kind } of ruleMarks()) {
    if (v === 10 || v === 60) continue;                   // their red triangles stand in the marks' place
    const [r0, r1, w] = MARK[kind];
    onCircle(x, (r0 + r1) / 2, ruleAngle(v), () => x.fillRect(-w / 2, -(r1 - r0) / 2, w, r1 - r0));
  }
  for (const v of RING_NUMBERS) { ink(RING_RED.includes(v) ? red : black); onCircle(x, FIGURE.r, ruleAngle(v), () => paint(x, String(v), FIGURE.h, FIGURE.opts)); }
  ink(red);
  for (const v of RING_RED) {
    const up = v === 36 ? 0.58 : 0;                       // at 36 the mark stays and the triangle stands over it
    onCircle(x, 0, ruleAngle(v), () => { x.beginPath(); x.moveTo(-POINT.half, POINT.base + up); x.lineTo(POINT.half, POINT.base + up); x.lineTo(0, POINT.tip + up); x.closePath(); x.fill(); });
  }
}

function ringMaterial(F, M) {
  const m = F.neutral(F.tiSatin.clone());                            // its grain runs round the ring on the first set of coordinates
  m.name = 'slide-rule ring';
  m.color.set(0xffffff); m.roughness = 1; m.metalness = 1; m.normalScale = new THREE.Vector2(0.22, 0.22);
  if (typeof document === 'undefined') return m;          // in node, for checking the shapes
  const a = mmCanvas(4096, MAP), b = mmCanvas(2048, MAP);
  a.x.fillStyle = hex(COL.ring); a.x.fillRect(-MAP, -MAP, 2 * MAP, 2 * MAP);
  let seed = 9;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  a.x.lineWidth = 0.012;
  for (let i = 0; i < 2600; i++) {                        // the grain's own light and dark, faint
    const r = 16.25 + rnd() * 3, t = rnd() * TAU;
    a.x.strokeStyle = rnd() < 0.5 ? 'rgba(255,252,246,0.09)' : 'rgba(40,38,34,0.07)';
    a.x.beginPath(); a.x.arc(0, 0, r, t, t + 0.15 + rnd() * 0.9); a.x.stroke();
  }
  for (const [r, w, c] of [[EDGE_R - 0.025, 0.035, 'rgba(30,28,25,0.55)'], [EDGE_R + 0.01, 0.03, 'rgba(255,255,255,0.75)']]) { a.x.strokeStyle = c; a.x.lineWidth = w; a.x.beginPath(); a.x.arc(0, 0, r, 0, TAU); a.x.stroke(); }
  print(a.x, hex(COL.black), '#a81126');               // a little under finish.js's red: the crystal's reflection lightens it
  b.x.fillStyle = `rgb(0,${Math.round(0.4 * 255)},255)`; b.x.fillRect(-MAP, -MAP, 2 * MAP, 2 * MAP);
  print(b.x, 'rgb(0,128,0)', 'rgb(0,128,0)');
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.channel = 1; t.anisotropy = M.maxAniso || 1; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  m.map = tex(a.c, true); m.metalnessMap = m.roughnessMap = tex(b.c, false);
  return m;
}

function slideRing(F, M, part) {
  const g = new THREE.Group(), z = flangeZ;
  g.name = 'slide-rule ring';
  // listed from the outer edge in, so that the face looks up; past the thin line it rises a little more steeply
  const top = lathe([[[EDGE_R, z(EDGE_R) - 0.035], [17.6, z(17.6) - 0.02], [D.flangeR0, D.flangeZ0]], [[D.flangeR1, D.flangeZ1], [EDGE_R, z(EDGE_R) - 0.035]]], { segs: 240, rRef: 17.7 });
  const planar = planarUV(top.clone(), MAP).attributes.uv;
  top.setAttribute('uv1', planar);
  const shade = lathe([[[D.flangeR0, D.flangeZ0], [D.flangeR0, D.dialZ + 0.03]]], { segs: 180, shade: () => 0.6 });
  // the seat under the crystal's edge, out to the bezel's wall
  const seat = lathe([[[D.bezelInnerR, D.flangeZ1 + 0.03], [D.flangeR1 - 0.02, D.flangeZ1 + 0.03]]], { segs: 180, shade: () => 0.8 });
  g.add(part(top, ringMaterial(F, M), 'slide-rule ring', { cast: false }), part(shade, F.tiPolishedAO, 'slide-rule ring edge', { cast: false }), part(seat, F.tiSatinAO, 'crystal seat', { cast: false }));
  return g;
}

// ---------------------------------------------------------------------------------------------- the crystal

// The kit's glass only adds reflections, so the crystal's bare edge and chamfer would not be seen against the page or
// over the ring. This gives them a faint body, a grey-blue tint laid normally, stronger where the surface turns away.
function glassBody(floor, gain, power = 2) {
  return new THREE.ShaderMaterial({
    name: 'glassBody',
    uniforms: { tint: { value: new THREE.Color(0xbcc8d0) }, floor: { value: floor }, gain: { value: gain }, power: { value: power } },
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 tint; uniform float floor; uniform float gain; uniform float power; varying vec3 vN; varying vec3 vV;
      void main() {
        float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        gl_FragColor = vec4(tint, floor + gain * pow(f, power));
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  });
}

const GLASS = { face: 0.06, inner: 0.03, edge: 0.3 };     // how strongly each layer reflects: a dome gathers the lamps, so low
function crystal(M, part) {
  const R = D.glassR, r1 = R - 0.35, rs = span(r1, 0, 26), foot = D.bezelLipZ - 0.45, k = 0.02;
  const glass = (from, name, s) => { const m = from.clone(); m.name = name; m.specularIntensity = s; return m; };
  const dome = lathe([rs.map(r => [r, glassOuter(r)])], { segs: 200 });
  const under = lathe([rs.map(r => [r, glassInner(r)])], { segs: 160 });
  const R1 = R - 0.04;                                    // a hair of taper, or the edge breaks into dots seen from the front
  const sides = [[[R, foot], [R1, D.glassEdgeZ]], [[R1, D.glassEdgeZ], [r1, glassOuter(r1)]]];
  const inside = sides.map(run => run.map(([r, z]) => [r - k, z - k]));
  const g = new THREE.Group(), none = { cast: false, receive: false };
  g.name = 'crystal';
  g.add(
    part(under, glass(M.crystalInner, 'crystal inside', GLASS.inner), 'crystal underside', { ...none, order: 19 }),
    part(lathe(inside, { segs: 200 }), glassBody(0.3, 0.35), 'crystal edge body', { ...none, order: 18 }),
    // the dome itself: nothing from the front, a pale body when it is seen from the side
    part(lathe([span(r1, 0, 14).map(r => [r, glassOuter(r) - k])], { segs: 120 }), glassBody(0, 0.6, 4), 'crystal dome body', { ...none, order: 18 }),
    part(dome, glass(M.crystal, 'crystal face', GLASS.face), 'crystal', { ...none, order: 20 }),
    part(lathe(sides, { segs: 200 }), glass(M.crystal, 'crystal edge', GLASS.edge), 'crystal edge', { ...none, order: 21 }),
  );
  return g;
}

// ---------------------------------------------------------------------------------------------- the whole

const SPEED = 45, EASE = 0.15;                             // degrees a second; seconds to reach it, and to stop

export function buildBezel({ M, F, frozen, report }) {
  const group = new THREE.Group(), turning = new THREE.Group();
  group.name = 'bezel'; turning.name = 'turning';
  const part = (g, m, name, { cast = true, receive = true, order = 0 } = {}) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = cast; o.receiveShadow = receive; o.renderOrder = order; return o; };

  const { polished, satin } = fluted(), z0 = D.bezelZ0, r0 = wallR(z0 + 0.06);
  const plain = lathe([
    [[17.4, z0], [r0 - 0.06, z0]], [[r0 - 0.06, z0], [r0, z0 + 0.06]],                                 // underside and its broken edge
  ], { segs: 240, shade: (r) => (r > 19.8 ? 0.8 : 0.35) });
  // the wall round the crystal's edge, satin: it is seen through the glass from low down
  const inner = lathe([[[D.bezelInnerR, D.bezelLipZ], [D.bezelInnerR, D.flangeZ1]]], { segs: 240, shade: (r, z) => (z > 8 ? 0.8 : 0.55) });
  turning.add(part(polished, F.tiPolishedAO, 'bezel flutes'), part(satin, F.tiSatinAO, 'bezel wall'), part(plain, F.tiPolishedAO, 'bezel underside'), part(inner, F.tiSatinAO, 'bezel inner wall', { cast: false }), screws(F, part), slideRing(F, M, part));

  // the seal, seen as a thin black line between the crystal and the rim
  const seal = lathe([[[D.bezelInnerR + 0.03, D.bezelLipZ - 0.1], [D.glassR - 0.02, D.bezelLipZ - 0.1]]], { segs: 200 });
  group.add(turning, part(seal, M.gasket, 'crystal gasket', { cast: false }), crystal(M, part));

  // What the reader presses: two unseen half rings over the wall and the rim. They stand still while the bezel turns.
  let want = 0, speed = 0;
  const press = [['right', -Math.PI / 2, -1], ['left', Math.PI / 2, 1]].map(([side, phi0, way]) => {
    const object = part(lathe([[[20.7, D.bezelZ0], [20.7, D.bezelLipZ]], [[20.7, D.bezelLipZ], [19.7, D.bezelLipZ + 0.12]]], { segs: 60, phi0, phiLen: Math.PI }), F.dark, `bezel press ${side}`, { cast: false, receive: false });
    object.visible = false;
    group.add(object);
    return { object, down() { want = way; }, up() { want = 0; } };
  });
  const tick = (date, dt) => {
    if (frozen) return;
    const step = dt / EASE;
    speed = speed < want ? Math.min(want, speed + step) : Math.max(want, speed - step);
    if (speed) turning.rotation.z = (turning.rotation.z + speed * SPEED * DEG * dt) % TAU;
  };

  let triangles = 0;
  group.traverse(o => { if (o.isMesh) triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  polished.computeBoundingBox();
  const box = polished.boundingBox, warn = (ok, text) => { if (!ok && report) report.warnings.push(`bezel: ${text}`); };
  warn(triangles <= 90000, `${triangles} triangles, over 90,000`);
  warn(Math.abs(box.max.x - D.bezelR) < 0.01, `widest at r ${box.max.x.toFixed(3)}, not ${D.bezelR}`);
  warn(Math.abs(box.max.z - D.bezelLipZ) < 0.01, `its top is at z ${box.max.z.toFixed(3)}, not ${D.bezelLipZ}`);
  if (report) report.bezel = { triangles, flutes: D.flutes, foot: +FOOT.toFixed(2) };
  return { group, press, tick };
}
