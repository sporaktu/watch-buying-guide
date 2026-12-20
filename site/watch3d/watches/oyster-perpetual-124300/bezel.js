// Everything above the case top for the Rolex Oyster Perpetual 41 (ref. 124300-0005):
// - Smooth, fixed, mirror-polished Oystersteel domed bezel (tight rounded lower lip + strong convex dome)
// - Flat sapphire crystal standing 1.00 mm proud of the bezel, tuned for underside AR coating
// - Black gasket ring sealing the crystal edge between the rehaut top and bezel inner wall
//
// All shared seams come from dims.js; local curve shaping constants are marked below.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, gridGeo, lathe, arc } from '../../kit/geo.js';
import { D } from './dims.js';

// Local profile constants (not in dims.js). Measured/proportioned from bucherer_124300_0005_material.png
// (33.12 px/mm) and crop_side_head.png: the OP 41 bezel has a much fuller convex dome than Explorer's cone.
const DOME_SAG = 0.22;      // fuller convex dome outward from band-crest chord (matches OP 41 side profile)
const FOOT_ROUND = 0.06;    // tight bottom break where the lip rises from the case-top crease
const BAND_ROUND = 0.28;    // smooth curved shoulder rounding the lower lip into the convex dome
const CREST_ROUND = 0.22;   // fuller rounding where the dome meets the crest
const WALL_ROUND = 0.14;    // rounding where the crest turns down into the inner vertical wall
const WALL_FOOT = 7.25;     // inner wall extends 0.25 mm below D.gasketZ (7.50) to overlap cleanly
const UNDER_R = 16.45;      // underside runs in here, then a skirt drops into the case top to hide any slit
const SEGS = 360;           // angular resolution (chord error < 0.001 mm)
const STEP = 0.01;          // section sampling step for tangent/normal calculation, mm
// Local studio light-tent environment for the smooth mirror-polished domed bezel (mirrors kit/night.js line 63:
// a watch's own envMap is dimmed automatically at night). Keep the physical dome profile/width unchanged while
// shaping studio brightness by viewing/reflection elevation (Rz) so front, hero, and turned views all show:
//   - a bright mirror-polished mid-dome band with crisp sliding highlights (roughness 0.035),
//   - a soft darker slate band near the inner edge at the crystal (high +Z reflection cone),
//   - a thin dark outer line where the dome turns down to the case (horizon Rz ~ 0..0.10).
const BEZEL_TENT_SIZE = 512;

// Sapphire tuning on this build's own copies of M.crystal / M.crystalInner.
// Rolex OP 41 124300 has confirmed underside anti-reflective coating (The Watch Observer),
// so keep glancing reflection low so the glossy green lacquer dial never washes milky grey.
const GLASS = { edge: 0.032, face: 1.05, inner: 0.30 };

function part(geo, mat, name, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

/** Arc of radius r rounding corner a-v-b, returning points from tangent on v-a to tangent on v-b. */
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

/** Circular arc from a to b bowed outward (right of travel) by `sag` at its midpoint, excluding endpoints. */
function bow(a, b, sag, n) {
  const dr = b[0] - a[0], dz = b[1] - a[1], c = Math.hypot(dr, dz);
  const R = (c * c / 4 + sag * sag) / (2 * sag), half = Math.asin(c / (2 * R));
  const cx = (a[0] + b[0]) / 2 - (dz / c) * (R - sag), cy = (a[1] + b[1]) / 2 + (dr / c) * (R - sag);
  const mid = Math.atan2((a[1] + b[1]) / 2 - cy, (a[0] + b[0]) / 2 - cx);
  return arc(cx, cy, R, mid - half, mid + half, n).slice(1, -1);
}

/**
 * Bezel profile [r, z] ordered anticlockwise (r right, z up):
 * tucked foot -> low curved lip -> smooth convex dome -> crest -> inner wall down past gasket.
 * `out` compensates outward for the rounding loss so the finished rim measures exactly D.bezelR.
 */
function section(out) {
  const start = [D.bezelBaseR - 0.12, D.bezelZ0];
  const foot = [D.bezelBaseR, D.bezelZ0];
  const band = [D.bezelR + out, D.bezelBandZ];
  const crest = [D.bezelCrestR, D.bezelTop];
  const wallTop = [D.bezelInnerR, D.bezelTop];
  const wallFoot = [D.bezelInnerR, WALL_FOOT];
  const dome = bow(band, crest, DOME_SAG, 160);
  return [
    start,
    ...fillet(start, foot, band, FOOT_ROUND, 8),
    ...fillet(foot, band, dome[0], BAND_ROUND, 22),
    ...dome.slice(10, -8),
    ...fillet(dome[dome.length - 1], crest, wallTop, CREST_ROUND, 16),
    ...fillet(crest, wallTop, wallFoot, WALL_ROUND, 16),
    wallFoot,
  ];
}

/** Resample polyline at uniform arc-length `step` and compute outward unit normals [r, z, nr, nz]. */
function evenly(line, step) {
  const len = [0];
  for (let i = 1; i < line.length; i++) {
    len.push(len[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  }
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

function makeBezelTentEnv(renderer) {
  const studio = new THREE.Scene();
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const g = new THREE.SphereGeometry(60, 64, 48);
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) / 60, y = pos.getY(i) / 60, z = pos.getZ(i) / 60;
    // Map dome reflection bands cleanly in sphere Z (viewer sits at +Z in front view):
    //   outer lip (z <= 0.14): thin dark mirror line (0.045 -> 0.18) where dome rolls into mid-case
    //   mid-dome (z ~ 0.18..0.68): bright silvery studio tent (0.85..1.10) with slight top-to-bottom gradient
    //   inner crest near crystal (z >= 0.72): soft darker slate band (0.20..0.28) like gassan/deployant photos
    const outerRise = sstep(0.02, 0.24, z);
    const innerDip = 1 - sstep(0.64, 0.84, z);
    const backLift = sstep(-0.22, -0.55, z) * 0.48;
    const vertGrad = 0.80 + 0.30 * ((y + 1) / 2);
    // Subtle studio card modulation around azimuth so highlights visibly slide as the watch turns.
    const azMod = 0.90 + 0.20 * Math.cos(Math.atan2(y, x) * 2 - 0.9);
    const v = 0.045 + outerRise * innerDip * 0.96 * vertGrad * azMod + backLift * vertGrad + (1 - innerDip) * 0.18;
    col[i * 3] = v * 0.97; col[i * 3 + 1] = v * 0.99; col[i * 3 + 2] = v * 1.04;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  studio.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, toneMapped: false })));
  const card = (p, size, power, color = 0xffffff) => {
    const m = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, toneMapped: false });
    m.color.multiplyScalar(power);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size[0], size[1]), m);
    mesh.position.set(p[0], p[1], p[2]);
    mesh.lookAt(0, 0, 0);
    studio.add(mesh);
  };
  // Bright asymmetric softboxes positioned on the mid-dome ring so crisp mirror highlights glide on turn.
  card([-28, 30, 22], [22, 14], 4.8, 0xfff8ee);
  card([10, 42, 20], [32, 12], 3.4);
  card([40, 8, 22], [6, 30], 5.2, 0xf0f6ff);
  card([-38, -8, 18], [5, 22], 2.8);
  card([4, -36, 20], [28, 10], 2.2);
  // Crisp narrow dark flags for sculpted mirror-steel reflections as the watch turns.
  card([-34, 18, 6], [6, 28], 0.04);
  card([36, -18, 6], [6, 26], 0.04);
  card([12, 14, 52], [20, 20], 0.14);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(studio, 0, 0.1, 200, { size: BEZEL_TENT_SIZE });
  pmrem.dispose();
  studio.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  return { texture: rt.texture, dispose: () => rt.dispose() };
}

/** Revolve [r, z, nr, nz] section about Z with adaptive row keeping and exact analytic normals. */
function turned(rows, { segs = SEGS, bend = 2.8, reach = 0.35 } = {}) {
  const keep = [rows[0]];
  for (let i = 1; i < rows.length; i++) {
    const last = keep[keep.length - 1], p = rows[i];
    const turn = Math.acos(Math.min(1, last[2] * p[2] + last[3] * p[3])) / DEG;
    if (i === rows.length - 1 || turn >= bend || Math.hypot(p[0] - last[0], p[1] - last[1]) >= reach) {
      keep.push(p);
    }
  }
  const g = gridGeo(keep.length, segs, (i, j, o) => {
    const phi = TAU * j / segs;
    o[0] = keep[i][0] * Math.cos(phi);
    o[1] = keep[i][0] * Math.sin(phi);
    o[2] = keep[i][1];
  }, (i, j, o) => {
    o[0] = j / segs;
    o[1] = i / (keep.length - 1);
  }, { closedJ: true, flip: true });
  const N = g.attributes.normal, cols = segs + 1;
  for (let i = 0; i < keep.length; i++) {
    const [, , nr, nz] = keep[i];
    for (let j = 0; j < cols; j++) {
      const phi = TAU * j / segs;
      N.setXYZ(i * cols + j, nr * Math.cos(phi), nr * Math.sin(phi), nz);
    }
  }
  return g;
}

function buildSteelBezel(M, renderer) {
  const widest = (line) => line.reduce((m, p) => Math.max(m, p[0]), 0);
  const lost = D.bezelR - widest(section(0));
  const rows = evenly(section(lost), STEP);
  const body = turned(rows);

  // Underside and inner skirt dropping 0.15 mm into the case top so no gap ever shows at the seam.
  const under = lathe([
    [[UNDER_R, D.caseTop - 0.15], [UNDER_R, D.bezelZ0]],
    [[UNDER_R, D.bezelZ0], [D.bezelBaseR - 0.10, D.bezelZ0]],
  ], { segs: 180 });

  const top = rows.reduce((m, p) => Math.max(m, p[1]), 0);
  const slopeAngles = rows
    .filter((p) => p[1] > D.bezelBandZ + 0.25 && p[0] > D.bezelCrestR + 0.20)
    .map((p) => Math.atan2(p[2], p[3]) / DEG);
  const shape = {
    widest: widest(rows),
    top,
    slopeFrom: slopeAngles.length ? Math.min(...slopeAngles) : 0,
    slopeTo: slopeAngles.length ? Math.max(...slopeAngles) : 0,
  };
  // Clone M.polished (never mutating kit material) with a watch-local light-tent envMap so true
  // convex dome normals gleam silvery-white from every angle while staying mirror-crisp.
  const tent = makeBezelTentEnv(renderer);
  const bezelMat = M.polished.clone();
  bezelMat.name = 'bezelSteel';
  bezelMat.color.set(0xd2d6da);
  bezelMat.roughness = 0.035;
  bezelMat.envMap = tent.texture;
  bezelMat.envMapIntensity = 1.0;
  return {
    meshes: [part(body, bezelMat, 'bezel'), part(under, bezelMat, 'bezel underside')],
    shape,
    dispose: tent.dispose,
  };
}

/**
 * Subtle normally-blended grey-blue edge tint so the exposed sapphire wall & chamfer read
 * as crisp glass against the light studio page without veiling the green dial.
 */
function glassBody(floor, gain) {
  return new THREE.ShaderMaterial({
    name: 'glassBody',
    uniforms: {
      tint: { value: new THREE.Color(0x7a8891) },
      floor: { value: floor },
      gain: { value: gain },
    },
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalMatrix * normal;
        vV = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform vec3 tint; uniform float floor; uniform float gain;
      varying vec3 vN; varying vec3 vV;
      void main() {
        float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        gl_FragColor = vec4(tint, floor + gain * f * f);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}

/** Flat sapphire crystal with chamfered top edge, additive reflections, and subtle edge body tint. */
function buildCrystal(M) {
  const R = D.glassR, c = D.glassChamfer, T = D.glassTop;
  const shell = lathe([
    [[R, D.glassUnder], [R, T - c]],
    [[R, T - c], [R - c, T]],
    [[R - c, T], [R - c - 0.20, T], [0.20, T], [0, T]],
  ], { segs: SEGS });
  const under = lathe([
    [[0, D.glassUnder], [0.20, D.glassUnder], [R - 0.25, D.glassUnder], [R - 0.05, D.glassUnder]],
  ], { segs: 180 });
  const edge = lathe([
    [[R - 0.03, D.bezelTop - 0.20], [R - 0.03, T - c - 0.01]],
    [[R - 0.03, T - c - 0.01], [R - c - 0.01, T - 0.03]],
  ], { segs: SEGS });

  const g = new THREE.Group();
  g.name = 'crystal';
  const a = part(shell, M.crystal, 'crystal', { cast: false, receive: false });
  const b = part(under, M.crystalInner, 'crystal underside', { cast: false, receive: false });
  const e = part(edge, glassBody(0.18, 0.30), 'crystal edge body', { cast: false, receive: false });
  a.renderOrder = 20;
  b.renderOrder = 19;
  e.renderOrder = 18;
  g.add(a, b, e);
  return g;
}

/** Black crystal gasket overlapping rehaut top (D.rehautR) out to bezel inner wall (D.bezelInnerR). */
function buildGasket(M) {
  const r0 = D.rehautR - 0.03;
  const ring = lathe([
    [[r0, D.rehautZ - 0.02], [r0, D.gasketZ]],
    [[r0, D.gasketZ], [D.bezelInnerR + 0.10, D.gasketZ]],
  ], { segs: 240 });
  const idx = ring.index.array;
  for (let i = 0; i < idx.length; i += 3) {
    const t = idx[i + 1];
    idx[i + 1] = idx[i + 2];
    idx[i + 2] = t;
  }
  const N = ring.attributes.normal;
  for (let i = 0; i < N.count; i++) {
    N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i));
  }
  return part(ring, M.gasket, 'crystal gasket', { cast: false });
}

function tuneGlass(M) {
  for (const [glass, k] of [[M.crystal, 1], [M.crystalInner, GLASS.inner]]) {
    glass.specularIntensity = GLASS.edge * k;
    if (glass.specularColor) {
      glass.specularColor.setRGB(0.72 * GLASS.face, 0.84 * GLASS.face, 1.0 * GLASS.face);
    }
  }
}

export function buildBezel({ M, renderer, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'bezel';
  tuneGlass(M);
  const { meshes, shape, dispose } = buildSteelBezel(M, renderer);
  const crystal = buildCrystal(M);
  group.add(...meshes, crystal, buildGasket(M));

  if (report) {
    let triangles = 0;
    group.traverse((o) => {
      if (o.isMesh) triangles += o.geometry.index.count / 3;
    });
    const round = (v) => Math.round(v * 1e3) / 1e3;
    report.bezel = {
      triangles,
      widest: round(shape.widest),
      top: round(shape.top),
      slopeDegrees: [round(shape.slopeFrom), round(shape.slopeTo)],
      domeSag: DOME_SAG,
      crystalProud: round(D.glassTop - D.bezelTop),
      glass: GLASS,
    };
    if (triangles > 65000) report.warnings.push(`bezel: ${triangles} triangles exceeds 65000 budget`);
    if (Math.abs(shape.widest - D.bezelR) > 0.005) {
      report.warnings.push(`bezel: widest at r ${round(shape.widest)}, not ${D.bezelR}`);
    }
    if (Math.abs(shape.top - D.bezelTop) > 0.005) {
      report.warnings.push(`bezel: its top is at z ${round(shape.top)}, not ${D.bezelTop}`);
    }
    if (D.gasketZ - WALL_FOOT < 0.15) {
      report.warnings.push('bezel: the inner wall does not run below the gasket');
    }
  }
  void frozen;
  return { group, crystal, dispose };
}
