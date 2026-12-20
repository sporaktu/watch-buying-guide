// Everything above the case top: the fluted, fixed, fully polished yellow-gold bezel, the flat sapphire crystal that stands
// proud of it, and the black gasket under the crystal's edge.
// The bezel is one turned section: an upright band, a gently domed slope up and in, a small rounded crest and the
// inner wall beside the crystal. Its seams (where it sits on the case, where the crystal and the rehaut meet it) are
// figures from dims.js; the roundings and the dome's bow are this file's own.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, gridGeo, lathe, arc } from '../../kit/geo.js';
import { D } from './dims.js';
import { makeGold } from './finish.js';

const FLUTES = 60;      // [E] flutes round the bezel face
const FLUTE_DEPTH = 0.16; // [E] radial depth of each flute

// Shapes this file chooses. All are estimates [E]; none is in dims.js.
const DOME_SAG = 0.06;      // how far the slope bows outward at its middle: it reads as one highlight, barely curved
const BAND_ROUND = 0.18;    // rounding where the upright band turns into the slope
const CREST_ROUND = 0.15;   // rounding where the slope reaches the flat of the crest
const WALL_ROUND = 0.12;    // rounding where the crest turns down into the inner wall
const FOOT_ROUND = 0.05;    // the band's bottom edge is just broken, not sharp
const WALL_FOOT = 7.25;     // the inner wall runs down to here, 0.2 below the gasket, so the two overlap
const UNDER_R = 16.9;       // the underside runs in to here, then a wall drops into the case top to close the slit
const SEGS = 360;           // round the axis: the outline's chords are under 0.001 mm off the circle
const STEP = 0.01;          // spacing along the section at which its direction is read, mm

// This watch's sapphire (M is this build's own copy of the kit's materials). The kit's glass returns 0.2 of the
// studio at a glancing angle, which on a flat crystal lays a bright panel over the whole dial when the watch is
// tipped. Here it returns `edge` at a glancing angle (`face` scales the tint that sets the face-on return), and the
// underside returns `inner` of that. Estimates, set by eye on this page.
const GLASS = { edge: 0.035, face: 1.1, inner: 0.35 };

function part(geo, mat, name, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

/** Arc of radius r rounding the corner a-v-b: points from the tangent point on v-a to the one on v-b. */
function fillet(a, v, b, r, n) {
  let ax = a[0] - v[0], ay = a[1] - v[1], bx = b[0] - v[0], by = b[1] - v[1];
  const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by);
  ax /= la; ay /= la; bx /= lb; by /= lb;
  const half = Math.acos(Math.min(1, Math.max(-1, ax * bx + ay * by))) / 2;
  const d = r / Math.tan(half), mx = ax + bx, my = ay + by, ml = Math.hypot(mx, my);
  const cx = v[0] + (mx / ml) * (r / Math.sin(half)), cy = v[1] + (my / ml) * (r / Math.sin(half));
  const s0 = Math.atan2(v[1] + ay * d - cy, v[0] + ax * d - cx);
  let da = Math.atan2(v[1] + by * d - cy, v[0] + bx * d - cx) - s0;
  while (da > Math.PI) da -= TAU;
  while (da < -Math.PI) da += TAU;
  return arc(cx, cy, r, s0, s0 + da, n);
}

/** Points from a to b bowed to the right of travel by `sag` at the middle (a circular arc), without the two ends. */
function bow(a, b, sag, n) {
  const dr = b[0] - a[0], dz = b[1] - a[1], c = Math.hypot(dr, dz);
  const R = (c * c / 4 + sag * sag) / (2 * sag), half = Math.asin(c / (2 * R));
  // The centre lies to the left of travel, R - sag from the chord.
  const cx = (a[0] + b[0]) / 2 - (dz / c) * (R - sag), cy = (a[1] + b[1]) / 2 + (dr / c) * (R - sag);
  const mid = Math.atan2((a[1] + b[1]) / 2 - cy, (a[0] + b[0]) / 2 - cx);
  return arc(cx, cy, R, mid - half, mid + half, n).slice(1, -1);
}

/**
 * The bezel's polished section as a dense line of [r, z], anticlockwise (r to the right, z up): from the foot of the
 * upright band, up it, over the domed slope and the crest, and down the inner wall. `out` pushes the band's top
 * corner outward so that, once rounded, the section is still D.bezelR at its widest.
 */
function section(out) {
  const foot = [D.bezelBaseR, D.bezelZ0], band = [D.bezelR + out, D.bezelBandZ];
  const crest = [D.bezelCrestR, D.bezelTop], wallTop = [D.bezelInnerR, D.bezelTop], wallFoot = [D.bezelInnerR, WALL_FOOT];
  const slope = bow(band, crest, DOME_SAG, 140);
  const start = [D.bezelBaseR - 0.12, D.bezelZ0];
  return [
    start,
    ...fillet(start, foot, band, FOOT_ROUND, 8),
    ...fillet(foot, band, slope[0], BAND_ROUND, 20),
    ...slope.slice(8, -6),
    ...fillet(slope[slope.length - 1], crest, wallTop, CREST_ROUND, 14),
    ...fillet(crest, wallTop, wallFoot, WALL_ROUND, 18),
    wallFoot,
  ];
}

/** A line of [r, z] stepped evenly at `step`, each point with the outward normal [nr, nz] of the line there. */
function evenly(line, step) {
  const len = [0];
  for (let i = 1; i < line.length; i++) len.push(len[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const total = len[len.length - 1], n = Math.ceil(total / step);
  const at = (s) => {
    let k = 1;
    while (k < line.length - 1 && len[k] < s) k++;
    const u = (s - len[k - 1]) / ((len[k] - len[k - 1]) || 1);
    return [line[k - 1][0] + (line[k][0] - line[k - 1][0]) * u, line[k - 1][1] + (line[k][1] - line[k - 1][1]) * u];
  };
  const pts = [];
  for (let i = 0; i <= n; i++) pts.push(at(total * i / n));
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 2)], b = pts[Math.min(n, i + 2)];
    const tr = b[0] - a[0], tz = b[1] - a[1], l = Math.hypot(tr, tz) || 1;
    return [p[0], p[1], tz / l, -tr / l];
  });
}

/**
 * Turn a section about Z with its true normals. Rows are kept only where the surface has turned by `bend` degrees
 * or run on by `reach` mm since the last one, so flats are cheap and roundings are smooth.
 */
function turned(rows, { segs = SEGS, bend = 3, reach = 0.35 } = {}) {
  const keep = [rows[0]];
  for (let i = 1; i < rows.length; i++) {
    const last = keep[keep.length - 1], p = rows[i];
    const turn = Math.acos(Math.min(1, last[2] * p[2] + last[3] * p[3])) / DEG;
    if (i === rows.length - 1 || turn >= bend || Math.hypot(p[0] - last[0], p[1] - last[1]) >= reach) keep.push(p);
  }
  const g = gridGeo(keep.length, segs, (i, j, o) => {
    const phi = TAU * j / segs;
    // Flutes: radial grooves on the sloped face only, fading in and out at its edges.
    const z = keep[i][1];
    const f = Math.min(1, Math.max(0, (z - D.bezelBandZ) / 0.35)) * Math.min(1, Math.max(0, (D.bezelTop - z) / 0.35));
    const r = keep[i][0] - FLUTE_DEPTH * f * (0.5 + 0.5 * Math.cos(FLUTES * phi));
    o[0] = r * Math.cos(phi); o[1] = r * Math.sin(phi); o[2] = z;
  }, (i, j, o) => { o[0] = j / segs; o[1] = i / (keep.length - 1); }, { closedJ: true, flip: true });
  // Normals from the displaced positions, not from the section alone: the flutes live only in the
  // displacement, so section normals would leave the sloped face reading smooth. Finite differences
  // along both grid directions, signed against the section normal so they stay outward.
  const P = g.attributes.position, N = g.attributes.normal, cols = segs + 1;
  const at = (i, j) => [P.getX(i * cols + j), P.getY(i * cols + j), P.getZ(i * cols + j)];
  for (let i = 0; i < keep.length; i++) {
    for (let j = 0; j < cols; j++) {
      const jm = (j - 1 + segs) % segs, jp = (j + 1) % segs;
      const a = at(i, jm), b = at(i, jp);
      const tj = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const im = Math.max(0, i - 1), ip = Math.min(keep.length - 1, i + 1);
      const c = at(im, j), d = at(ip, j);
      const ti = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
      let n = [tj[1] * ti[2] - tj[2] * ti[1], tj[2] * ti[0] - tj[0] * ti[2], tj[0] * ti[1] - tj[1] * ti[0]];
      const phi = TAU * j / segs;
      const ref = [keep[i][2] * Math.cos(phi), keep[i][2] * Math.sin(phi), keep[i][3]];
      if (n[0] * ref[0] + n[1] * ref[1] + n[2] * ref[2] < 0) n = [-n[0], -n[1], -n[2]];
      const l = Math.hypot(n[0], n[1], n[2]) || 1;
      N.setXYZ(i * cols + j, n[0] / l, n[1] / l, n[2] / l);
    }
  }
  return g;
}

function bezel(M) {
  // Two passes: the first shows how much the rounding takes off the widest point, the second gives it back.
  const widest = (line) => line.reduce((m, p) => Math.max(m, p[0]), 0);
  const lost = D.bezelR - widest(section(0));
  const line = section(lost);
  const rows = evenly(line, STEP);
  const body = turned(rows);
  // The underside, level and facing the case top, and the short wall that drops into the case top inside it, so
  // nothing can be seen through the 0.04 slit between bezel and case.
  const under = lathe([
    [[UNDER_R, D.caseTop - 0.15], [UNDER_R, D.bezelZ0]],
    [[UNDER_R, D.bezelZ0], [D.bezelBaseR - 0.1, D.bezelZ0]],
  ], { segs: 180 });
  // What the built section really is, for the report.
  const top = rows.reduce((m, p) => Math.max(m, p[1]), 0);
  const slope = rows.filter(p => p[1] > D.bezelBandZ + 0.3 && p[0] > D.bezelCrestR + 0.2).map(p => Math.atan2(p[2], p[3]) / DEG);
  const shape = {
    widest: widest(rows), top,
    slopeFrom: Math.min(...slope), slopeTo: Math.max(...slope),   // degrees from level, foot of the slope to its top
  };
  const gold = makeGold(M);
  return { meshes: [part(body, gold.polished, 'bezel'), part(under, gold.polished, 'bezel underside')], shape };
}

// The kit's glass only adds reflections, so against the pale page it cannot be seen. This gives the crystal's exposed
// edge a faint body: a grey-blue tint, normally blended, strongest where the surface turns away from the eye.
// `floor` is the tint it keeps face on (the edge never lies over the dial, so it may keep some).
function glassBody(floor, gain) {
  return new THREE.ShaderMaterial({
    name: 'glassBody',
    uniforms: { tint: { value: new THREE.Color(0x76838c) }, floor: { value: floor }, gain: { value: gain } },
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 tint; uniform float floor; uniform float gain; varying vec3 vN; varying vec3 vV;
      void main() {
        float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        gl_FragColor = vec4(tint, floor + gain * f * f);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  });
}

/** The Cyclops dome: a superellipse (rounded-rectangle) lens over the date window, apex 1.1 mm above the
 *  flat crystal, with a thin glass rim at its perimeter. Built in the watch frame, centred on the origin. */
function cyclopsDome(M) {
  const A = 2.0, B = 1.55, EXP = 4, RISE = 1.1, NR = 12, NT = 96;
  const pt = (rho, theta) => {
    const c = Math.cos(theta), s = Math.sin(theta);
    const x = A * rho * Math.sign(c) * Math.pow(Math.abs(c), 2 / EXP);
    const y = B * rho * Math.sign(s) * Math.pow(Math.abs(s), 2 / EXP);
    return [x, y, D.glassTop - 0.1 + RISE * (1 - Math.pow(rho, 4))];
  };
  const domeGeo = gridGeo(NR + 1, NT + 1,
    (i, j, out) => { const p = pt(i / NR, TAU * j / NT); out[0] = p[0]; out[1] = p[1]; out[2] = p[2]; },
    (i, j, out) => { out[0] = j / NT; out[1] = i / NR; }, { closedJ: true, flip: true });
  // Normals from the displaced positions, signed against up.
  const POS = domeGeo.attributes.position, N = domeGeo.attributes.normal, cols = NT + 1;
  const at = (i, j) => [POS.getX(i * cols + j), POS.getY(i * cols + j), POS.getZ(i * cols + j)];
  for (let i = 0; i <= NR; i++) {
    for (let j = 0; j <= NT; j++) {
      const jm = (j - 1 + NT) % NT, jp = (j + 1) % NT;
      const a = at(i, jm), b = at(i, jp);
      const tj = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const im = Math.max(0, i - 1), ip = Math.min(NR, i + 1);
      const c = at(im, j), d = at(ip, j);
      const ti = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
      let n = [tj[1] * ti[2] - tj[2] * ti[1], tj[2] * ti[0] - tj[0] * ti[2], tj[0] * ti[1] - tj[1] * ti[0]];
      if (n[2] < 0) n = [-n[0], -n[1], -n[2]];
      const l = Math.hypot(n[0], n[1], n[2]) || 1;
      N.setXYZ(i * cols + j, n[0] / l, n[1] / l, n[2] / l);
    }
  }
  const mat = M.crystal.clone();
  mat.name = 'crystalCyclopsMat';
  mat.specularIntensity = 0.14;
  mat.specularColor = new THREE.Color(0.86, 0.93, 1.0);
  mat.roughness = 0.006;
  const dome = part(domeGeo, mat, 'crystal cyclops', { cast: false, receive: false });
  dome.renderOrder = 21;
  // A body under the reflective shell: the kit's glass only adds reflections, so face-on the dome would
  // vanish against the pale dial. The fresnel tint keeps a little face-on and grows on the sloped sides,
  // which is where a raised lens shows.
  const body = part(domeGeo, glassBody(0.18, 0.55), 'crystal cyclops body', { cast: false, receive: false });
  body.renderOrder = 20;
  const rimGeo = gridGeo(2, NT + 1,
    (i, j, out) => { const p = pt(0.78 + 0.22 * i, TAU * j / NT); out[0] = p[0]; out[1] = p[1]; out[2] = p[2]; },
    (i, j, out) => { out[0] = j / NT; out[1] = i; }, { closedJ: true, flip: true });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x6f88a0, metalness: 0, roughness: 0.15, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide });
  const rim = part(rimGeo, rimMat, 'crystal cyclops rim', { cast: false, receive: false });
  rim.renderOrder = 22;
  const grp = new THREE.Group();
  grp.name = 'cyclops';
  grp.add(body, dome, rim);
  return grp;
}

/**
 * Flat sapphire with a chamfered top edge. Three layers, all drawn after everything else and none writing depth:
 * the outer shell (upright edge, chamfer, flat top) and the underside only add their reflections to what is behind
 * them, so the dial stays crisp; the body gives the exposed edge its faint tint, so the crystal can be seen to
 * stand proud of the bezel against the page.
 */
function crystal(M) {
  const R = D.glassR, c = D.glassChamfer, T = D.glassTop;
  const shell = lathe([
    [[R, D.glassUnder], [R, T - c]],
    [[R, T - c], [R - c, T]],
    [[R - c, T], [R - c - 0.2, T], [0.2, T], [0, T]],
  ], { segs: SEGS });
  const under = lathe([[[0, D.glassUnder], [0.2, D.glassUnder], [R - 0.25, D.glassUnder], [R - 0.05, D.glassUnder]]], { segs: 180 });
  // The body sits a hair inside the shell and only where the edge is in the open, above the bezel's crest.
  const edge = lathe([
    [[R - 0.03, D.bezelTop - 0.2], [R - 0.03, T - c - 0.01]],
    [[R - 0.03, T - c - 0.01], [R - c - 0.01, T - 0.03]],
  ], { segs: SEGS });
  const g = new THREE.Group();
  g.name = 'crystal';
  const a = part(shell, M.crystal, 'crystal', { cast: false, receive: false });
  const b = part(under, M.crystalInner, 'crystal underside', { cast: false, receive: false });
  const body = glassBody(0.3, 0.45);
  const e = part(edge, body, 'crystal edge body', { cast: false, receive: false });
  a.renderOrder = 20; b.renderOrder = 19; e.renderOrder = 18;
  g.add(a, b, e);
  // Cyclops: a magnifier dome over the date window at 3 o'clock, standing proud of the flat crystal.
  // A rounded-rectangle footprint hugging the window (4.0 x 3.1 mm), rising 1.1 mm, with a glass rim
  // at its edge and a fresnel body so it reads face-on, as the GMT's Cyclops does.
  const dome = cyclopsDome(M);
  dome.position.set(D.dateR, 0, 0);
  g.add(dome);
  return g;
}

/** The black ring under the crystal's edge: from just inside the rehaut's top out into the bezel's inner wall. */
function gasket(M) {
  const r0 = D.rehautR - 0.03;
  const ring = lathe([
    [[r0, D.rehautZ - 0.02], [r0, D.gasketZ]],                 // a lip down over the rehaut's top edge, facing the axis
    [[r0, D.gasketZ], [D.bezelInnerR + 0.1, D.gasketZ]],
  ], { segs: 240 });
  // Listed inner edge first, the ring's top comes out facing down and the lip facing outward: turn both to be seen.
  const idx = ring.index.array;
  for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
  const N = ring.attributes.normal;
  for (let i = 0; i < N.count; i++) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i));
  return part(ring, M.gasket, 'crystal gasket', { cast: false });
}

function tuneGlass(M) {
  for (const [glass, k] of [[M.crystal, 1], [M.crystalInner, GLASS.inner]]) {
    glass.specularIntensity = GLASS.edge * k;
    if (glass.specularColor) glass.specularColor.setRGB(0.72 * GLASS.face, 0.84 * GLASS.face, 1.0 * GLASS.face);
  }
}

export function buildBezel({ M, renderer, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'bezel';
  tuneGlass(M);
  const { meshes, shape } = bezel(M);
  const glass = crystal(M);
  group.add(...meshes, glass, gasket(M));

  if (report) {
    let triangles = 0;
    group.traverse((o) => { if (o.isMesh) triangles += o.geometry.index.count / 3; });
    const round = (v) => Math.round(v * 1e3) / 1e3;
    report.bezel = {
      triangles,
      widest: round(shape.widest), top: round(shape.top),
      slopeDegrees: [round(shape.slopeFrom), round(shape.slopeTo)],
      crystalProud: round(D.glassTop - D.bezelTop),
      glass: GLASS,
    };
    if (Math.abs(shape.widest - D.bezelR) > 0.005) report.warnings.push(`bezel: widest at r ${round(shape.widest)}, not ${D.bezelR}`);
    if (Math.abs(shape.top - D.bezelTop) > 0.005) report.warnings.push(`bezel: its top is at z ${round(shape.top)}, not ${D.bezelTop}`);
    if (D.gasketZ - WALL_FOOT < 0.15) report.warnings.push('bezel: the inner wall does not run below the gasket');
  }
  void renderer; void frozen;
  // The edge body's material is this file's own and sits on a mesh in the group, so the stage frees it with the group.
  return { group, crystal: glass };
}
