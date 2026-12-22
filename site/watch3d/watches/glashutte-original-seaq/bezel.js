// The SeaQ's turning bezel (step ring, toothed ring, ceramic insert with its scale) and the fixed box crystal.
//
// The teeth are 120 round hollows cut straight down through a polished ring: each hollow is grained, the narrow ridge
// left between two of them is polished, and where a hollow cuts the ring's polished shoulder its top shows as an arch.
// The insert's scale is thin geometry lying on the ceramic, so it stays sharp at any distance.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, gridGeo, lathe, arc, roundPoly, merge } from '../../kit/geo.js';
import { D } from './dims.js';
import { COL } from './finish.js';

// NOT IN DIMS: on press-timew-blue-side-crown-04 the polished step ring under the teeth reaches down to z 4.18 (dims 4.58).
const STEP_Z = 4.18;
// NOT IN DIMS: on press-mono-review-14, unwrapped and scaled by the ridges' tips (r 19.75), the hollows' floor is at
// r 19.51 (dims toothRootR 19.45) and the ceramic ends at 19.25 (dims insertR1 19.2) after a dark rounded lip that
// starts at 18.88. The whole scale sits 0.6 % further in than the research file's figures, which SCALE_K corrects.
const ROOT_R = 19.51, HOLLOW_R = 0.5;    // this depth and radius leave ridges about 0.18 wide, as on press-abtw-blue-bezel-H
const RIM_R = 19.28, RIM_Z = 6.34, RIM_OUT_Z = 6.06;   // the polished shoulder, from beside the insert down to the ridges
const FOOT = 0.12;                       // the ridges' lower ends are cut back by this much
const INSERT_R = 19.25, LIP_R = 18.88, LIP_DROP = 0.36;
const SCALE_K = 0.994;

const clamp01 = (v) => Math.min(1, Math.max(0, v));

function part(geo, mat, name, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

// NOT IN DIMS: the lip stands 0.3 above the steel on the side picture, so the face starts higher (6.65 at r 18.88) and rises
// a little less steeply than from dims insertZ1.
/** Height of the insert's face: a cone rising inward, very slightly domed. */
const LIP_Z = 6.65, TOP_R = 16.42;
const insertZ = (r) => { const t = (LIP_R - r) / (LIP_R - TOP_R); return LIP_Z + (D.insertZ0 - LIP_Z) * t + 0.05 * t * (1 - t); };
const insertSlope = (r) => (insertZ(r + 0.01) - insertZ(r - 0.01)) / 0.02;

/** The toothed ring: { polished, grained }. */
function teeth() {
  const n = D.bezelTeeth, R = D.toothR, axis = ROOT_R + HOLLOW_R, pitch = TAU / n;
  // half the angle a hollow takes at the ridges' radius
  const half = Math.acos((R * R + axis * axis - HOLLOW_R * HOLLOW_R) / (2 * R * axis));
  const shoulderZ = (r) => RIM_Z + (RIM_OUT_Z - RIM_Z) * ((r - RIM_R) / (R - RIM_R)) ** 1.5;
  const footZ = (r) => D.toothZ0 + FOOT * clamp01((r - ROOT_R) / (R - ROOT_R));
  const hollow = (a) => axis * Math.cos(a) - Math.sqrt(Math.max(0, HOLLOW_R ** 2 - (axis * Math.sin(a)) ** 2));
  const nh = 10, nl = 6, DOME = 0.03, grain = [], ridge = [], rim = [];
  for (let k = 0; k < n; k++) {
    const mid = k * pitch;
    const cut = [], land = [];
    for (let i = 0; i <= nh; i++) { const u = -Math.cos(Math.PI * i / nh), a = half * u; cut.push([mid + a, Math.min(R - DOME, hollow(a))]); }
    // the ridge is a little domed across, so each one carries its own line of light
    for (let i = 0; i <= nl; i++) { const t = i / nl; land.push([mid + half + (pitch - 2 * half) * t, R - DOME + DOME * 4 * t * (1 - t)]); }
    land[0][1] = land[nl][1] = cut[0][1] = cut[nh][1] = R - DOME;
    const wall = (pts, color) => gridGeo(2, pts.length, (i, j, o) => {
      const [a, r] = pts[j]; o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = i ? shoulderZ(r) : footZ(r);
    }, (i, j, o) => { o[0] = i ? 1 : 0; o[1] = j / pts.length; }, { flip: true, color });
    // the hollows see mostly each other: matt and darker than the ridges, darkest low down
    grain.push(wall(cut, (i, j, o) => { o[0] = o[1] = o[2] = (i ? 0.62 : 0.36) + 0.12 * Math.abs(2 * j / nh - 1); }));
    ridge.push(wall(land));
    rim.push(...cut.slice(0, nh), ...land.slice(0, nl));
  }
  const m = rim.length, rows = 5;
  const top = gridGeo(rows, m, (i, j, o) => {
    const [a, re] = rim[j], r = RIM_R + (re - RIM_R) * (i / (rows - 1));
    o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = shoulderZ(r);
  }, (i, j, o) => { o[0] = j / m; o[1] = i / rows; }, { closedJ: true });
  // the shoulder is one turned surface: exact normals, so the cuts at its edge do not bend its reflections
  const p = top.attributes.position, N = top.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y), k = (shoulderZ(r + 0.005) - shoulderZ(Math.max(RIM_R, r - 0.005))) / 0.01, l = Math.hypot(k, 1);
    N.setXYZ(i, -k * x / r / l, -k * y / r / l, 1 / l);
  }
  const under = gridGeo(4, m, (i, j, o) => {
    const [a, re] = rim[j], r = i === 0 ? D.stepR - 0.2 : i === 1 ? ROOT_R - 0.02 : i === 2 ? ROOT_R - 0.01 : re;
    o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = footZ(r);
  }, (i, j, o) => { o[0] = j / m; o[1] = i; }, { closedJ: true, flip: true });
  return { polished: merge([...ridge, top, under]), grained: merge(grain) };
}

/** Cut a flat outline (with holes) into small triangles and lay it on the insert, `lift` above the ceramic. */
function lay(outline, holes, deg, lift, out) {
  const v2 = (q) => new THREE.Vector2(q[0], q[1]);
  const shape = outline.map(v2), hs = holes.map(h => h.map(v2));
  if (THREE.ShapeUtils.isClockWise(shape)) shape.reverse();
  for (const h of hs) if (!THREE.ShapeUtils.isClockWise(h)) h.reverse();
  const all = [...shape, ...hs.flat()], s = Math.sin(deg * DEG), c = Math.cos(deg * DEG);
  const put = (q) => {
    const x = SCALE_K * (q.x * c + q.y * s), y = SCALE_K * (-q.x * s + q.y * c), r = Math.hypot(x, y), k = insertSlope(r), l = Math.hypot(k, 1);
    out.P.push(x, y, insertZ(r) + lift); out.N.push(-k * x / r / l, -k * y / r / l, 1 / l);
  };
  const split = (a, b, d) => {
    const ab = a.distanceTo(b), bd = b.distanceTo(d), da = d.distanceTo(a), m = Math.max(ab, bd, da);
    if (m < 0.5) { put(a); put(b); put(d); return; }
    if (m === ab) { const q = a.clone().lerp(b, 0.5); split(a, q, d); split(q, b, d); }
    else if (m === bd) { const q = b.clone().lerp(d, 0.5); split(a, b, q); split(a, q, d); }
    else { const q = d.clone().lerp(a, 0.5); split(a, b, q); split(q, b, d); }
  };
  for (const f of THREE.ShapeUtils.triangulateShape(shape, hs)) {
    const [a, b, d] = f.map(i => all[i]);
    if ((b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x) > 0) split(a, b, d); else split(a, d, b);
  }
}
const bufferOf = ({ P, N }) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  return g;
};

// The insert's numerals, traced from press-mono-review-14 (31 px to the mm) after squaring the picture up on the six
// bars. x is mm clockwise from the numeral's own minute, y the distance from the middle of the watch.
const TENS = {
  1: [[-0.64, 17.35], [-0.64, 18.9], [-0.92, 18.9], [-1.42, 18.62], [-1.42, 18.27], [-1.28, 18.25], [-1.1, 18.36], [-1.04, 18.3], [-1.04, 17.35]],
  2: [[-1.68, 18.47], [-1.66, 18.72], [-1.46, 18.9], [-0.48, 18.9], [-0.27, 18.72], [-0.27, 18.34], [-0.36, 18.22], [-1.13, 17.71], [-0.27, 17.71], [-0.25, 17.36], [-1.73, 17.35], [-1.7, 17.7], [-1.6, 17.8], [-0.64, 18.4], [-0.64, 18.55], [-1.25, 18.55], [-1.28, 18.43]],
  3: [[-1.66, 18.5], [-1.6, 18.72], [-1.42, 18.9], [-0.45, 18.9], [-0.28, 18.7], [-0.28, 18.32], [-0.36, 18.21], [-0.25, 18.08], [-0.25, 17.6], [-0.5, 17.35], [-1.42, 17.35], [-1.68, 17.6], [-1.69, 17.78], [-1.36, 17.85], [-1.28, 17.72], [-0.66, 17.72], [-0.66, 17.98], [-1.12, 17.98], [-1.14, 18.34], [-0.66, 18.34], [-0.66, 18.55], [-1.3, 18.55], [-1.36, 18.44]],
  4: [[-0.44, 18.9], [-0.8, 18.9], [-1.7, 17.92], [-1.7, 17.58], [-0.82, 17.58], [-0.82, 17.35], [-0.44, 17.35], [-0.44, 17.58], [-0.17, 17.58], [-0.17, 17.96], [-0.44, 17.96]],
  5: [[-0.27, 18.9], [-1.64, 18.9], [-1.64, 17.98], [-0.66, 17.98], [-0.66, 17.71], [-1.28, 17.71], [-1.36, 17.84], [-1.69, 17.78], [-1.68, 17.6], [-1.42, 17.35], [-0.5, 17.35], [-0.25, 17.6], [-0.25, 18.1], [-0.48, 18.34], [-1.25, 18.34], [-1.25, 18.55], [-0.27, 18.55]],
};
const FOUR_HOLE = [[-0.82, 17.96], [-0.82, 18.36], [-1.18, 17.96]];
const box = (x0, x1, y0, y1, r) => roundPoly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], r, 4);

/** The white scale: bars, dots, numerals and the mark under each numeral. The triangle at 60 is separate, it glows. */
function scale() {
  const out = { P: [], N: [] }, lift = 0.02;
  for (let m = 1; m < 60; m++) {
    const deg = 6 * m;
    if (m % 10 === 5) lay(box(-0.26, 0.26, 16.65, 18.95, 0.04), [], deg, lift, out);
    else if (m % 10 === 0) {
      const d = m / 10, dx = d === 1 ? -0.33 : 0;
      lay(roundPoly(TENS[d], 0.1, 4), d === 4 ? [roundPoly(FOUR_HOLE, 0.03, 2)] : [], deg, lift, out);
      lay(box(0.23 + dx, 1.68 + dx, 17.35, 18.9, 0.25), [box(0.6 + dx, 1.31 + dx, 17.7, 18.56, 0.05)], deg, lift, out);
      // NOT IN DIMS: this mark measures 0.65 x 0.49, not a square; the dots below 0.50 across at r 16.88, not 0.45 at 16.9.
      lay(box(-0.325, 0.325, 16.68, 17.17, 0.04), [], deg, lift, out);
    } else lay(arc(0, 16.88, 0.25, 0, TAU, 22, true), [], deg, lift, out);
  }
  return bufferOf(out);
}

/** The triangle at 60: a filling standing a hair above the ceramic, with its own low sides. */
function triangle() {
  const poly = roundPoly([[-1.175, 18.8], [0, 16.7], [1.175, 18.8]], 0.09, 4), out = { P: [], N: [] }, lift = 0.05;
  lay(poly, [], 0, lift, out);
  const at = (q, h) => { const x = SCALE_K * q[0], y = SCALE_K * q[1]; return [x, y, insertZ(Math.hypot(x, y)) + h]; };
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length], nx = b[1] - a[1], ny = a[0] - b[0], l = Math.hypot(nx, ny);
    const A = at(a, -0.02), B = at(b, -0.02), C = at(b, lift), E = at(a, lift);
    for (const q of [A, B, C, A, C, E]) { out.P.push(...q); out.N.push(nx / l, ny / l, 0); }
  });
  return bufferOf(out);
}

// These two shaders take no light, so the room's going dark reaches them only through their tint, which the kit cuts to a
// tenth at night: still a grey ring on a black page. So the tint is stored as its square root and squared in the shader:
// the same by day, a hundredth by night.
const rootOf = (hex) => { const c = new THREE.Color(hex); return c.setRGB(Math.sqrt(c.r), Math.sqrt(c.g), Math.sqrt(c.b), THREE.LinearSRGBColorSpace); };

/** Additive light on the glass itself: a line along the shoulder's crest and a little more towards grazing angles. */
function glint(blend, tint, line, graze) {
  const m = new THREE.ShaderMaterial({
    name: 'crystal shoulder light',
    uniforms: { tint: { value: rootOf(tint) }, line: { value: line }, graze: { value: graze } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying float vT;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; vT = uv.y; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 tint; uniform float line; uniform float graze; varying vec3 vN; varying vec3 vV; varying float vT;
      void main() {
        float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        float crest = smoothstep(0.0, 0.5, vT) * smoothstep(1.0, 0.5, vT);
        gl_FragColor = vec4(tint * tint, crest * line + graze * f * f * smoothstep(1.0, 0.7, vT) * smoothstep(0.0, 0.2, vT));
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, toneMapped: false,
  });
  // blend as the stage set the kit's crystal, so it does not go opaque on a transparent page
  for (const k of ['blending', 'blendEquation', 'blendSrc', 'blendDst', 'blendSrcAlpha', 'blendDstAlpha']) m[k] = blend[k];
  return m;
}

/** A thin grey-blue veil that thickens where the glass is seen edge on. */
function glassBody(floor, gain) {
  return new THREE.ShaderMaterial({
    name: 'crystal body',
    uniforms: { tint: { value: rootOf(0x5f6c78) }, lo: { value: floor }, gain: { value: gain } },
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 tint; uniform float lo; uniform float gain; varying vec3 vN; varying vec3 vV;
      void main() {
        float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        gl_FragColor = vec4(tint * tint, lo + gain * f * f);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  });
}

/** The fixed box crystal. */
function crystal(M) {
  // NOT IN DIMS: the shoulder is a wide round one on press-timew-blue-side-crown-04, so the upright wall stops at z 8.3
  // (dims glassWallZ 8.45).
  const R = D.glassR, r = 0.56, wallZ = 8.3, foot = D.gasketZ - 0.12, body = 0.02;
  const g = new THREE.Group();
  g.name = 'crystal';
  const shoulder = arc(R - r, wallZ, r, 0, Math.PI / 2 - 0.05, 14);
  const [rs, zs] = shoulder[shoulder.length - 1], dome = [];
  for (let i = 0; i <= 24; i++) { const t = 1 - i / 24; dome.push([rs * t, D.glassTop - (D.glassTop - zs) * t * t]); }
  // Low reflection: the coated glass must not lay a grey veil over the blue dial.
  const face = M.crystal.clone(), inner = M.crystalInner.clone(), wall = M.crystal.clone();
  face.specularIntensity = 0.045; inner.specularIntensity = 0.016; wall.specularIntensity = 0.05;
  const add = (geo, mat, name, order) => { const m = part(geo, mat, name, { cast: false, receive: false }); m.renderOrder = order; g.add(m); };
  add(lathe([dome], { segs: 240 }), face, 'crystal dome', 20);
  add(lathe([[[R, foot], [R, wallZ], ...shoulder.slice(1)]], { segs: 240 }), wall, 'crystal wall', 21);
  const Ri = R - 0.75, under = [[Ri, foot + 0.05], ...arc(Ri - 0.4, D.glassUnder - 0.55, 0.4, 0, Math.PI / 2 - 0.05, 8)], last = under[under.length - 1];
  for (let i = 1; i <= 12; i++) { const t = 1 - i / 12; under.push([last[0] * t, D.glassUnder - (D.glassUnder - last[1]) * t * t]); }
  add(lathe([under], { segs: 200 }), inner, 'crystal underside', 19);
  // uv.y runs 0..1 over the shoulder here, so tile is the arc's own length
  const lit = arc(R - r, wallZ, r + 0.004, 0.1, Math.PI / 2 - 0.08, 14);
  add(lathe([lit], { segs: 240, tile: (r + 0.004) * (Math.PI / 2 - 0.18) }), glint(M.crystal, 0xc4d6e6, 0.2, 0.1), 'crystal shoulder', 22);
  // The glass's own body, so that the box's upright wall shows against the pale page as well as over the dial.
  add(lathe([[[R - body, D.gasketZ], [R - body, wallZ], ...arc(R - r, wallZ, r - body, 0.1, Math.PI / 2 - 0.06, 8)]], { segs: 240 }), glassBody(0.16, 0.5), 'crystal body', 18);
  return g;
}

function triangles(group) {
  let n = 0;
  group.traverse((o) => { if (o.isMesh) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  return Math.round(n);
}

export async function buildBezel({ M, F, report }) {
  const group = new THREE.Group(), ring = new THREE.Group();
  group.name = 'bezel'; ring.name = 'bezel ring';
  const T = teeth();
  const step = lathe([
    [[D.stepR - 2, STEP_Z], [D.stepR - 0.06, STEP_Z]],
    [[D.stepR - 0.06, STEP_Z], [D.stepR, STEP_Z + 0.06]],
    [[D.stepR, STEP_Z + 0.06], [D.stepR, D.toothZ0 + 0.1]],
  ], { segs: 240 });
  const seat = lathe([[[RIM_R, RIM_Z], [RIM_R, RIM_Z - 0.5]]], { segs: 240 });    // the ring's inner wall, beside the insert
  const hollows = F.grain.clone();
  hollows.vertexColors = true;
  const ceramic = F.ceramic.clone();
  ceramic.color.setHex(COL.insert);
  const face = [];
  for (let i = 0; i <= 16; i++) { const r = LIP_R + (TOP_R - LIP_R) * (i / 16); face.push([r, insertZ(r)]); }
  // The lip: a quarter turn from the face's own slope to upright, wider than it is deep.
  const lean = Math.atan(-insertSlope(LIP_R)), a0 = Math.PI / 2 - lean, lip = [];
  for (let i = 0; i <= 12; i++) {
    const a = a0 * (i / 12), w = (Math.cos(a) - Math.cos(a0)) / (1 - Math.cos(a0)), h = (Math.sin(a0) - Math.sin(a)) / Math.sin(a0);
    lip.push([LIP_R + (INSERT_R - LIP_R) * w, LIP_Z - LIP_DROP * h]);
  }
  const edge = (t) => [TOP_R - (TOP_R - D.insertR0) * Math.sin(t), D.insertZ0 - 0.12 * (1 - Math.cos(t))];
  const insert = lathe([
    [[INSERT_R, LIP_Z - LIP_DROP - 0.25], ...lip, ...face.slice(1), edge(0.5), edge(1), edge(1.5), [D.insertR0, D.insertZ0 - 0.4]],
  ], { segs: 300 });
  ring.add(
    part(T.polished, M.polished, 'bezel ridges and shoulder'),
    part(T.grained, hollows, 'bezel hollows'),
    part(merge([step, seat]), M.polished, 'bezel step ring'),
    part(insert, ceramic, 'bezel insert'),
    part(scale(), F.print, 'bezel scale', { cast: false }),
    part(triangle(), F.lume, 'bezel triangle', { cast: false }),
  );
  const gasket = lathe([[[D.insertR0 + 0.06, D.gasketZ], [D.glassR - 0.12, D.gasketZ]], [[D.glassR - 0.12, D.gasketZ], [D.glassR - 0.12, D.rehautZ]]], { segs: 200 });
  group.add(ring, part(gasket, M.gasket, 'crystal gasket', { cast: false }), crystal(M));

  const figures = {
    teeth: D.bezelTeeth, across: 2 * D.toothR, ridgeWidth: +(TAU * D.toothR / D.bezelTeeth - 2 * Math.sqrt(2 * HOLLOW_R * (D.toothR - ROOT_R) - (D.toothR - ROOT_R) ** 2)).toFixed(2),
    insertSlopeDeg: +(Math.atan((D.insertZ0 - LIP_Z) / (LIP_R - TOP_R)) / DEG).toFixed(1), crystalProud: +(D.glassTop - D.insertZ0).toFixed(2), triangles: triangles(group),
  };
  if (report) report.bezel = figures;
  const warn = (ok, text) => { if (!ok && report) report.warnings.push(`bezel: ${text}`); };
  warn(figures.ridgeWidth >= 0.12 && figures.ridgeWidth <= 0.3, `the ridges between the hollows are ${figures.ridgeWidth} wide, not about 0.18`);
  warn(LIP_Z - LIP_DROP < RIM_Z && LIP_Z > RIM_Z, 'the insert does not stand above the toothed ring');
  warn(STEP_Z > 4.05 + 0.1, 'the step ring reaches the case');
  warn(D.gasketZ > D.rehautZ + 0.05, 'the gasket is not above the rehaut');
  return { group, ring };
}
