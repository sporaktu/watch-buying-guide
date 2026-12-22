// Everything above the case top: the brushed base ring, the polished bezel with its six tabs (the half Maltese cross that
// gives the watch its face) and the sapphire crystal with the pale gasket under its bevelled edge.
// The bezel is one conical, very slightly domed face from the crystal out to the tabs' edge. Its outline is drawn once for a
// sixth of the turn: back wall of the notch, a rounded inner corner, the flared side, a rounded outer corner, the tab's rim.
// The face, a small chamfer and the upright walls are all built on that outline with their true normals.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, lathe, arc, merge } from '../../kit/geo.js';
import { D } from './dims.js';

const CH = 0.07;            // the chamfer that catches the light on every edge [E]
const SAG = 0.07;           // how far the face domes out of a true cone at its middle [E]
const WALL_FOOT = 7.2;      // the inner wall runs down behind the gasket
const TAB = 24, NOTCH = 14; // columns across half a tab and half a notch
// The kit's glass returns too much at a glancing angle for a flat crystal and veils the dial; this watch's returns less.
const GLASS = { edge: 0.035, face: 1.1, inner: 0.35 };

const R0 = D.bezelInR, R1 = D.tabR;
/** The face: height and normal at radius r. */
const faceZ = (r) => { const t = (r - R0) / (R1 - R0); return D.bezelInZ + (D.tabEdgeZ + CH - D.bezelInZ) * t + 4 * SAG * t * (1 - t); };
const faceN = (r) => { const s = (faceZ(r + 1e-4) - faceZ(r - 1e-4)) / 2e-4, l = Math.hypot(1, s); return [-s / l, 1 / l]; };

/** A surface from points with their own normals; each quad is wound to face the way its normals point. */
function sheet(rows, cols, at) {
  const P = [], N = [], U = [], I = [];
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const { p, n } = at(i, j);
    P.push(...p); N.push(...n); U.push(p[0] / 9, p[1] / 9);
  }
  const v = (k) => new THREE.Vector3().fromArray(P, k * 3), n = new THREE.Vector3();
  for (let i = 0; i < rows - 1; i++) for (let j = 0; j < cols - 1; j++) {
    const a = i * cols + j, b = a + cols, c = b + 1, d = a + 1;
    n.crossVectors(v(b).sub(v(a)).add(v(c)).sub(v(d)), v(d).sub(v(a)).add(v(c)).sub(v(b)));
    if (n.dot(new THREE.Vector3().fromArray(N, a * 3)) >= 0) I.push(a, b, d, b, c, d); else I.push(a, d, b, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  return g;
}

/** The arc of radius r that rounds the corner a-v-b, from its tangent point on va to the one on vb. */
function fillet(a, v, b, r, n) {
  const ua = [a[0] - v[0], a[1] - v[1]], ub = [b[0] - v[0], b[1] - v[1]], la = Math.hypot(...ua), lb = Math.hypot(...ub);
  for (const [u, l] of [[ua, la], [ub, lb]]) { u[0] /= l; u[1] /= l; }
  const half = Math.acos(ua[0] * ub[0] + ua[1] * ub[1]) / 2, d = r / Math.tan(half), h = r / Math.sin(half), m = [ua[0] + ub[0], ua[1] + ub[1]], lm = Math.hypot(...m);
  const c = [v[0] + m[0] / lm * h, v[1] + m[1] / lm * h];
  const s0 = Math.atan2(v[1] + ua[1] * d - c[1], v[0] + ua[0] * d - c[0]);
  let da = Math.atan2(v[1] + ub[1] * d - c[1], v[0] + ub[0] * d - c[0]) - s0;
  while (da > Math.PI) da -= TAU;
  while (da < -Math.PI) da += TAU;
  return { pts: arc(c[0], c[1], r, s0, s0 + da, n), c };
}

/**
 * Half a notch, from its middle to the middle of the tab beside it, in a frame where the notch's middle is on +Y and the
 * tab to the right: points { o: [x, y], n: outward normal }. `side` marks the first and last point of the notch's flank.
 */
function halfOutline() {
  const at = (r, deg) => [r * Math.sin(deg * DEG), r * Math.cos(deg * DEG)];
  const lineDeg = (r) => D.notchHalfOut + (D.notchHalfIn - D.notchHalfOut) * (20 - r) / 1.5;
  const inner = at(D.notchR, lineDeg(D.notchR)), outer = at(D.tabR, lineDeg(D.tabR));
  const tangent = (p, s) => [p[0] + s * p[1] / Math.hypot(...p), p[1] - s * p[0] / Math.hypot(...p)];
  const a = fillet(tangent(inner, -1), inner, outer, D.notchCorner, 9), b = fillet(inner, outer, tangent(outer, 1), D.notchCorner, 9);
  const flank = [
    ...a.pts.map(p => ({ o: p, n: [(a.c[0] - p[0]) / D.notchCorner, (a.c[1] - p[1]) / D.notchCorner] })),   // hollow corner: the metal is outside it
    ...b.pts.map(p => ({ o: p, n: [(p[0] - b.c[0]) / D.notchCorner, (p[1] - b.c[1]) / D.notchCorner] })),
  ];
  // The corners' ends sit on the two circles exactly.
  const snap = (q, r) => { const l = Math.hypot(...q.o); q.o = [q.o[0] * r / l, q.o[1] * r / l]; q.n = [q.o[0] / r, q.o[1] / r]; };
  snap(flank[0], D.notchR); snap(flank[flank.length - 1], D.tabR);
  const degOf = (p) => Math.atan2(p[0], p[1]) / DEG, a0 = degOf(flank[0].o), a1 = degOf(flank[flank.length - 1].o);
  const ring = (r, d) => { const p = at(r, d); return { o: p, n: [p[0] / r, p[1] / r] }; };
  const back = Array.from({ length: NOTCH }, (_, i) => ring(D.notchR, a0 * i / NOTCH));
  const rim = Array.from({ length: TAB }, (_, i) => ring(D.tabR, a1 + (30 - a1) * (i + 1) / TAB));
  return { back, flank, rim, a0, a1 };
}

function polished() {
  const H = halfOutline(), parts = [];
  const inset = (q) => [q.o[0] - CH * q.n[0], q.o[1] - CH * q.n[1]];
  const onFace = (x, y) => { const r = Math.hypot(x, y), [nr, nz] = faceN(r); return { p: [x, y, faceZ(r)], n: [nr * x / r, nr * y / r, nz] }; };
  const polar = (p) => [Math.hypot(...p), Math.atan2(p[0], p[1])];
  const flank = H.flank.map(q => polar(inset(q))), nr = D.notchR - CH, mid = 30 * DEG;
  // columns of the ring inside the notches: across half the notch, then across half the tab, the tab's own columns
  const phi = [...Array.from({ length: NOTCH + 1 }, (_, i) => flank[0][1] * i / NOTCH), ...Array.from({ length: TAB }, (_, i) => flank[0][1] + (mid - flank[0][1]) * (i + 1) / TAB)];
  const rings = [R0 + CH, 17.4, 17.8, nr];
  const face = [
    sheet(rings.length, phi.length, (i, j) => onFace(rings[i] * Math.sin(phi[j]), rings[i] * Math.cos(phi[j]))),
    sheet(flank.length, TAB + 1, (i, j) => { const [r, a] = flank[i], f = a + (mid - a) * j / TAB; return onFace(r * Math.sin(f), r * Math.cos(f)); }),
  ];
  // the chamfer and the upright wall follow the outline from the notch's middle to the tab's
  const line = [...H.back, ...H.flank, ...H.rim];
  const edge = [
    sheet(2, line.length, (i, j) => {
      const q = line[j], [x, y] = i ? q.o : inset(q), r = Math.hypot(...inset(q)), f = onFace(...inset(q)).n, n = [f[0] + q.n[0], f[1] + q.n[1], f[2]], l = Math.hypot(...n);
      return { p: [x, y, faceZ(r) - (i ? CH : 0)], n: n.map(v => v / l) };
    }),
    sheet(2, line.length, (i, j) => { const q = line[j]; return { p: [q.o[0], q.o[1], i ? D.bezelRingTop - 0.06 : faceZ(Math.hypot(...inset(q))) - CH], n: [q.n[0], q.n[1], 0] }; }),
  ];
  const sixth = [...face, ...edge], turn = new THREE.Matrix4(), flip = new THREE.Matrix4().makeScale(-1, 1, 1);
  for (let k = 0; k < D.notches; k++) for (const mirror of [false, true]) for (const g of sixth) {
    const c = g.clone();
    if (mirror) {
      c.applyMatrix4(flip);
      const I = c.index.array;
      for (let i = 0; i < I.length; i += 3) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; }
    }
    parts.push(c.applyMatrix4(turn.makeRotationZ(k * TAU / D.notches)));
  }
  // inside: a chamfer over to the wall beside the crystal
  parts.push(lathe([
    [[R0 + CH, faceZ(R0 + CH)], [R0, faceZ(R0 + CH) - CH]],
    [[R0, faceZ(R0 + CH) - CH], [R0, WALL_FOOT]],
  ], { segs: 288 }));
  for (const g of sixth) g.dispose();
  return { geo: merge(parts), H };
}

/** The faint grey body that lets the crystal's bare edge be seen against the pale page (the kit's glass only adds light). */
function edgeBody(floor, gain) {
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

function crystal(M) {
  const R = D.glassR, e = D.glassEdgeTop, f = D.glassFlatR, T = D.glassTop;
  const put = (geo, mat, name, order) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.renderOrder = order; return m; };
  const shell = lathe([
    [[R, D.glassUnder], [R, e]],
    [[R, e], [f, T - 0.02]],
    [[f, T - 0.02], [f * 0.66, T - 0.008], [f * 0.33, T - 0.002], [0, T]],
  ], { segs: 288 });
  const under = lathe([[[0, D.glassUnder], [0.2, D.glassUnder], [R - 0.05, D.glassUnder]]], { segs: 180 });
  const body = lathe([[[R - 0.03, D.bezelInZ - 0.2], [R - 0.03, e - 0.02]], [[R - 0.03, e - 0.02], [f, T - 0.05]]], { segs: 288 });
  for (const [m, k] of [[M.crystal, 1], [M.crystalInner, GLASS.inner]]) {
    m.specularIntensity = GLASS.edge * k;
    if (m.specularColor) m.specularColor.setRGB(0.72 * GLASS.face, 0.84 * GLASS.face, GLASS.face);
  }
  return [put(shell, M.crystal, 'crystal-shell', 20), put(under, M.crystalInner, 'crystal-under', 19), put(body, edgeBody(0.12, 0.3), 'crystal-edge', 18)];
}

/**
 * The studio hangs a small black flag above the lens. A flat face or a rod mirrors it as a passing shade, but this wide,
 * nearly flat cone mirrors it whole, as a black square that reads as a chip in the steel. Near that one direction the
 * bezel therefore reflects a blurred room; everywhere else it is the kit's mirror.
 */
function mirror(M) {
  const m = M.polished.clone();
  m.name = 'bezel polish';
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', `
      #ifdef USE_ENVMAP
        vec3 seen = envMapRotation * transformDirectionByInverseViewMatrix( reflect( - geometryViewDir, geometryNormal ), viewMatrix );
        material.roughness = mix( material.roughness, 0.42, smoothstep( 0.915, 0.968, dot( normalize( seen ), vec3( 0.314, 0.768, 0.558 ) ) ) );
      #endif
      #include <lights_fragment_maps>`);
  };
  m.customProgramCacheKey = () => 'overseas-bezel';
  return m;
}

export async function buildBezel({ M, F, report }) {
  const group = new THREE.Group();
  const add = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = true; group.add(m); return m; };
  const { geo, H } = polished();
  const shine = mirror(M);
  add(geo, shine, 'bezel');
  // The base ring, brushed round the watch: its top is the floor of the notches and a thin line outside the tabs.
  const top = D.bezelRingTop, out = D.bezelRingR;
  add(lathe([
    [[out, D.caseTop - 0.2], [out, top - 0.06]],
    [[out, top - 0.06], [out - 0.06, top]],
    [[out - 0.06, top], [D.notchR - 0.4, top]],
  ], { segs: 288 }), M.brushed, 'bezel base ring');
  // The pale gasket under the crystal's bevel, with a lip that hides the join to the flange.
  const pale = new THREE.MeshStandardMaterial({ color: 0x9d9a98, metalness: 0.1, roughness: 0.55 });
  add(lathe([[[R0 + 0.03, 7.72], [D.flangeR + 0.02, 7.72]], [[D.flangeR + 0.02, 7.72], [D.flangeR + 0.02, 7.42]]], { segs: 288 }), pale, 'crystal gasket').castShadow = false;
  const glass = crystal(M);
  group.add(...glass);

  if (report) {
    let triangles = 0;
    group.traverse((o) => { if (o.isMesh) triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
    const wall = H.flank.map(q => q.o), degAt = (r) => { const p = wall.reduce((m, v) => (Math.abs(Math.hypot(...v) - r) < Math.abs(Math.hypot(...m) - r) ? v : m)); return Math.atan2(p[0], p[1]) / DEG; };
    report.bezel = { triangles, tabHalf: 30 - H.a1, notchFrom: degAt(D.notchR), glass: GLASS };
    const box = new THREE.Box3().setFromBufferAttribute(geo.attributes.position), reach = Math.max(box.max.x, box.max.y);
    if (Math.abs(reach - D.tabR) > 0.05) report.warnings.push(`bezel: the tabs reach r ${reach.toFixed(3)}, not ${D.tabR}`);
    if (Math.abs(box.max.z - faceZ(R0 + CH)) > 0.05) report.warnings.push(`bezel: its top is at z ${box.max.z.toFixed(3)}`);
    if (!geo.attributes.normal.array.every(Number.isFinite)) report.warnings.push('bezel: a normal is not a number');
  }
  void F;
  return { group, dispose() { pale.dispose(); shine.dispose(); } };
}
