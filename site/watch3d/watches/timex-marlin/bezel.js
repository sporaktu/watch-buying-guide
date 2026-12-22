// What stands inside the slope: the steel ring round the dial, seen through the crystal's thick foot as fine grey and bright rings, and the
// crystal, one tall clear block of acrylic. Rings read off the maker's front picture (16.2 px a mm) and quillandpad-1 (28.9), by radius.
import * as THREE from '../../vendor/three.module.js';
import { geometry, rounded, turned, span, mix } from './case.js';

// NOT IN DIMS: [R] both front pictures, the median brightness by radius: bright 14.0 to 14.25, a dark line at 14.3, grey to 14.6, dark to 15.0,
// bright to 15.2, dark to the slope. [E] their heights: under the crystal's foot
const RINGS = [[13.9, 4.3, 0.1], [13.965, 4.3, 0.1], [13.97, 4.6, 0.8], [14.0, 4.68, 1], [14.25, 4.84, 1], [14.255, 4.8, 0.12], [14.335, 4.8, 0.12], [14.34, 4.87, 0.62], [14.62, 4.93, 0.55], [14.625, 4.88, 0.26], [15.0, 4.88, 0.2], [15.005, 4.91, 0.95], [15.2, 4.95, 0.95]];
const FOOT = 14.1;                       // NOT IN DIMS: [E] the crystal's inner wall ends here at its foot
const SHINE = { face: 0.09, shoulder: 0.2, inner: 0.05 };      // how strongly the outer face mirrors in the middle and at the shoulder, and the inner face

/**
 * Glass that only adds light. The sum is made on the finished picture, so over the pale page the faintest broad reflection burns out to white:
 * on the wall, and wherever one looks along the face, only narrow lines at the shoulder and the foot are let through, and true lamps, which are
 * many times as bright as a wall of the room.
 */
function clear(m, middle, edge, r0 = 13.4, r1 = 14.7) {
  m.specularIntensity = 1; m.specularColor.set(1, 1, 1); m.ior = 1.49;
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; varying float vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position; vUp = abs(normal.z);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; varying float vUp;').replace('#include <opaque_fragment>', `
      { float rim = smoothstep(${r0.toFixed(2)}, ${r1.toFixed(2)}, length(vAt.xy)), facing = abs(dot(normalize(normal), normalize(vViewPosition)));
        float room = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)) / (0.04 + 0.96 * pow(1.0 - facing, 5.0)), lamp = smoothstep(6.0, 20.0, room);
        float line = max(max(exp(-pow((vUp - 0.6) / 0.05, 2.0)), 0.7 * exp(-pow((vUp - 0.88) / 0.018, 2.0))), 1.0 - smoothstep(0.03, 0.1, vAt.z - 5.0));
        outgoingLight *= mix(${middle.toFixed(3)} * 5.0 * mix(0.12, 1.0, smoothstep(0.1, 0.6, facing)), ${edge.toFixed(3)} * 5.0 * mix(0.55, 1.0, smoothstep(0.05, 0.5, facing)), rim);
        diffuseColor.a *= max(lamp, mix(mix(0.06, 0.5, smoothstep(0.25, 0.7, facing)), max(line, 0.35 * smoothstep(0.6, 0.95, facing) * vUp), rim)); }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `marlin clear 3 ${middle} ${edge} ${r0} ${r1}`;
  return m;
}

/**
 * The body of the acrylic: grey where one looks along it, nearly nothing where one looks through, so the block shows on a light ground too.
 * Over the dial only a view along the face meets any of it.
 */
function block() {
  const m = new THREE.MeshPhysicalMaterial({ color: 0x7d8287, metalness: 1, roughness: 0.12, transparent: true, depthWrite: false });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <opaque_fragment>', `
      { float facing = abs(dot(normalize(normal), normalize(vViewPosition))), wall = smoothstep(13.5, 14.7, length(vAt.xy)), foot = 1.0 - smoothstep(0.0, 0.09, vAt.z - 5.0);
        float most = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b));
        outgoingLight *= min(1.0, mix(0.22, 0.8, smoothstep(1.5, 4.0, most)) / max(most, 1e-4));      // a grey, whatever the room; only lamps shine in it
        diffuseColor.a = mix(0.42 * pow(1.0 - facing, 3.0), mix(0.14, 0.5, pow(1.0 - facing, 1.6)) + 0.25 * foot, wall); }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'marlin block 2';
  return m;
}

export async function buildBezel({ M, F, D, report }) {
  const group = new THREE.Group(), own = []; group.name = 'bezel';
  const mine = (m) => { own.push(m); return m; };
  const add = (list, m, name, order = 0) => { const o = new THREE.Mesh(geometry(list), m); o.name = name; o.castShadow = o.receiveShadow = !order; o.renderOrder = order; group.add(o); };

  // --- the ring, softly polished so that its bands stay calm. The lift that keeps steel from going black is set again on the clone
  const ring = mine(F.steelAO.clone()); ring.roughness = 0.24; ring.onBeforeCompile = F.steelAO.onBeforeCompile; ring.customProgramCacheKey = F.steelAO.customProgramCacheKey;
  const bands = [];
  for (let i = 0; i + 1 < RINGS.length; i++) { const [r0, z0, g0] = RINGS[i], [r1, z1, g1] = RINGS[i + 1], l = Math.hypot(r1 - r0, z1 - z0), n = [(z0 - z1) / l, (r1 - r0) / l], g = Math.min(g0, g1) < 0.3 ? Math.min(g0, g1) : null; bands.push(turned([[r0, z0, ...n], [r1, z1, ...n]], 288, { grey: (r) => g ?? mix(g0, g1, (r - r0) / Math.max(1e-6, r1 - r0)) })); }
  add(bands, ring, 'ring round the dial');
  add(turned([[15.19, 4.9, 0, 1], [D.lipR + 0.02, 4.9, 0, 1]], 288), F.gasket, 'gasket');

  // --- the crystal: the outer face from the middle over the shoulder to the foot, the inner face, the wall's body, and the two lines that mark it
  const curve = (f, rs) => rs.map((r) => { const h = 1e-3, s = (f(r + h) - f(Math.max(0, r - h))) / (r > h ? 2 * h : h + r); return [r, f(r), ...((l) => [-s / l, 1 / l])(Math.hypot(s, 1))]; });
  const shoulder = 14.95, outer = curve(D.glassOut, [...span(0, 12.4, 22), ...span(12.6, shoulder, 14)]), wall = D.glass.filter(([r]) => r > shoulder), side = [];
  { // from the shoulder down the wall: a smooth line through the table's last points, its normals from its own direction
    const c = new THREE.CatmullRomCurve3([[14.65, D.glassOut(14.65)], [shoulder, D.glassOut(shoulder)], ...wall.reverse()].map(([r, z]) => new THREE.Vector3(r, z, 0)), false, 'centripetal');
    for (const t of span(0, 1, 20)) { const p = c.getPoint(t), d = c.getTangent(t); if (p.x >= shoulder - 1e-6 || t > 0.4) side.push([p.x, p.y, -d.y, d.x]); }
  }
  const skin = turned([...outer, ...side], 160);
  add(skin, mine(clear(M.crystal.clone(), SHINE.face, SHINE.shoulder)), 'crystal', 23);
  const last = 13.78, inner = curve(D.glassIn, span(0, last, 24));
  add(turned(inner, 128), mine(clear(M.crystalInner.clone(), SHINE.inner, SHINE.inner * 1.6, 12.6, 13.7)), 'crystal inner', 20);
  add(skin, mine(block()), 'crystal block', 22);
  // the inner wall, which one sees through the block as a second, smaller block
  const [r0, z0] = inner[inner.length - 1], core = rounded([[12.9, D.glassIn(12.9)], [13.5, D.glassIn(13.5), 0.4], [r0, z0, 0.25], [FOOT, 5.01]], 6), glint = mine(new THREE.MeshPhysicalMaterial({ color: 0xb9bdc1, metalness: 1, roughness: 0.1, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }));
  add(turned(core.slice(1), 200), glint, 'crystal core', 21);
  report.bezel = { triangles: group.children.reduce((n, m) => n + m.geometry.index.count / 3, 0) };
  return { group, dispose: () => { for (const m of own) m.dispose(); } };
}
