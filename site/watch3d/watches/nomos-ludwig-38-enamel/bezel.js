// The Ludwig's bezel and glass: one polished shoulder without a crease, the dark joint under it, the narrow lip round the glass that shows the
// minute track again, the wall between dial and glass, the glass's speckled seat, and the sapphire standing a little proud with a sloping edge.
// Read off the side picture of refs. 234 and 235 (53.5 px a mm), the maker's front picture (24.0) and the macro picture of ref. 234 (82).
import * as THREE from '../../vendor/three.module.js';
import { lathe, flatRing, merge, rng } from '../../kit/geo.js';

// NOT IN DIMS: [R] the front picture unrolled round its middle, at 24.0 px a mm and with the height's perspective taken out, and the macro picture: going
// outwards the dial is followed by the speckled seat from 16.92 (dims: 17.05), a white band with the sixty strokes 17.20 to 17.31, a grey one to 17.42, a dark
// hairline, and only then the shoulder (dims: from 17.3). So the glass ends at 17.19 (dims: 17.25, the same line without the perspective), and the wall
// under the seat stands at 16.93 (dims: 17.05), on the dial's rim.
const SEAT0 = 16.92, WALL = 16.93, GLASS = 17.19, LIP = [17.205, 17.31, 17.42], LINE = 17.46;
const SEGS = 288, SHINE = { face: 0.06, inner: 0.03, edge: 0.28 };        // how strongly each layer of the glass mirrors

/** Points read off a picture, as one even curve: through them all, then averaged over `soft` mm so that no reflection breaks at one. */
function even(points, step, soft) {
  const c = new THREE.CatmullRomCurve3(points.map(([r, z]) => new THREE.Vector3(r, z, 0)), false, 'centripetal'); c.arcLengthDivisions = 2000; c.updateArcLengths();
  const n = Math.round(c.getLength() / step), p = c.getSpacedPoints(n), s = soft / step;
  return p.map((_, i) => { const m = Math.min(Math.ceil(3 * s), i, n - i); let k = 0, r = 0, z = 0; for (let j = -m; j <= m; j++) { const w = Math.exp(-0.5 * (j / s) ** 2); k += w; r += w * p[i + j].x; z += w * p[i + j].y; } return [r / k, z / k]; });
}

/**
 * The polished wall stands at a right angle to the dial and shows it upside down. Each point of it looks up what lies on the dial in the
 * mirrored line of sight: the white, and the minute track's two rings and sixty strokes, at the places dial.js prints them.
 */
function mirrorWall(D, F) {
  const m = new THREE.MeshPhysicalMaterial({ color: F.COL ? F.COL.dial : 0xf7f7f7, roughness: 0.3, specularIntensity: 0.3 }), f = (v) => v.toFixed(4);
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; varying vec3 vEye; varying vec3 vUp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position; vEye = (inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz; vUp = normalize(normalMatrix * vec3(0.0, 0.0, 1.0));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; varying vec3 vEye; varying vec3 vUp;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 look = normalize(vAt - vEye), side = vec3(-normalize(vAt.xy), 0.0), back = reflect(look, side);
          vec3 q = vAt + back * max(0.0, (vAt.z - ${f(D.dialTop)}) / max(0.02, -back.z));
          float r = length(q.xy), blur = fwidth(r) + 0.004, a = abs(fract(atan(q.x, q.y) / 6.2831853 * 60.0 + 0.5) - 0.5) / 60.0 * 6.2831853 * r, blurA = fwidth(length(q.xy - vAt.xy)) + 0.01;
          float minute = floor(mod(atan(q.x, q.y) / 6.2831853 * 60.0 + 60.5, 60.0)), wide = mod(minute, 5.0) < 0.5 ? ${f(D.tick5 / 2)} : ${f(D.tick / 2)};
          float ring = 1.0 - min(smoothstep(${f(D.trackW / 2)} - blur, ${f(D.trackW / 2)} + blur, abs(r - ${f(D.trackIn)})), smoothstep(${f(D.trackW / 2)} - blur, ${f(D.trackW / 2)} + blur, abs(r - ${f(D.trackOut)})));
          float stroke = (1.0 - smoothstep(wide - blurA, wide + blurA, a)) * step(${f(D.trackIn)}, r) * step(r, ${f(D.trackOut)});
          float foot = mix(0.34, 0.62, smoothstep(0.0, 0.5, vAt.z - ${f(D.dialTop)}));
          diffuseColor.rgb *= mix(foot, 0.05, max(ring, stroke)); }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(vUp);');
  };
  m.customProgramCacheKey = () => 'ludwig mirror wall';
  return m;
}

/** The lip: polished steel that shows the dial's white rim with the ends of its strokes, and outside that the grey of the glass's own edge. */
function mirrorLip(D, F) {
  const m = new THREE.MeshPhysicalMaterial({ color: F.COL ? F.COL.dial : 0xf7f7f7, roughness: 0.3, specularIntensity: 0.4 }), f = (v) => v.toFixed(4);
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <color_fragment>', `#include <color_fragment>
        { float r = length(vAt.xy), t = atan(vAt.x, vAt.y) / 6.2831853 * 60.0, a = abs(fract(t + 0.5) - 0.5) / 60.0 * 6.2831853 * r, e = fwidth(r) * 0.7 + 0.004, ea = fwidth(a) * 0.7 + 0.012;
          float wide = mod(floor(mod(t + 60.5, 60.0)), 5.0) < 0.5 ? ${f(D.tick5 / 2)} : ${f(D.tick / 2)};
          float stroke = (1.0 - smoothstep(wide - ea, wide + ea, a)) * smoothstep(${f(LIP[0] + 0.02)} - e, ${f(LIP[0] + 0.02)} + e, r);
          diffuseColor.rgb *= mix(mix(0.95, 0.16, stroke), 0.27, smoothstep(${f(LIP[1])} - e, ${f(LIP[1])} + e, r)); }`);
  };
  m.customProgramCacheKey = () => 'ludwig mirror lip';
  return m;
}

/** Fine salt and pepper: the ground glass over its seat. NOT IN DIMS: [R] the macro picture: grains of 0.02 to 0.04 mm, from (95) to (235). */
function speckle() {
  const n = 256, r = rng(236), d = new Uint8Array(n * n * 4), h = Float32Array.from({ length: n * n }, () => r()), at = (x, y) => h[((y + n) % n) * n + ((x + n) % n)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const v = 0.5 * at(x, y) + 0.25 * (at(x + 1, y) + at(x, y + 1)), g = 255 * Math.min(1, 0.36 + 0.95 * Math.pow(v, 1.6)); d.set([g, g, g, 255], (y * n + x) * 4);
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

/** A face of the glass that mirrors with strength k, and less the flatter you look at it: a real one would turn white there and hide the dial. */
export function calm(m, k) {
  m.specularIntensity = k;
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight *= mix(0.1, 1.0, smoothstep(0.12, 0.62, abs(dot(normalize(normal), normalize(vViewPosition)))));\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'ludwig calm glass';
  return m;
}

export async function buildBezel({ M, F, D, report }) {
  const group = new THREE.Group(), own = []; group.name = 'bezel';
  const mine = (x) => { own.push(x); return x; };
  const add = (g, m, name, glass = 0) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = !glass; o.renderOrder = glass; group.add(o); return o; };

  // --- the shoulder, one line from its foot over the top to the lip, and the bore down to the glass's seat
  const line = even(D.bezel, 0.055, 0.09).filter(([r, z]) => r > LINE + 0.02 || z < 5), lip = [LINE, 5.572], foot = line[0], seatZ = D.glassIn(0) - 0.03, bore = GLASS + 0.015;
  add(merge([
    lathe([[[D.wallR + 0.3, foot[1]], [foot[0] - 0.02, foot[1]]], [[foot[0] - 0.02, foot[1]], ...line, lip], [lip, [LINE, lip[1] - 0.03]]], { segs: SEGS, shade: () => 1 }),
    lathe([[[bore, lip[1] - 0.05], [GLASS + 0.005, seatZ]]], { segs: SEGS, shade: () => 0.8 }),
  ]), F.steelAO, 'bezel');
  // the lip, a hair lower than the shoulder and sloping in to the glass, and the hairline between them
  add(lathe([[[LIP[2], lip[1] - 0.006], [LIP[1], lip[1] - 0.02], [bore, lip[1] - 0.045]]], { segs: SEGS }), mine(mirrorLip(D, F)), 'bezel lip');
  // the joint: a dark neck behind the hairline between case and bezel
  add(merge([lathe([[[foot[0] - 0.09, D.bandTop - 0.1], [foot[0] - 0.09, foot[1] + 0.05]]], { segs: 160 }), lathe([[[LINE + 0.01, lip[1] - 0.025], [LIP[2] - 0.01, lip[1] - 0.025]]], { segs: SEGS })]), F.gasket, 'bezel joint');

  // --- between dial and glass
  const wall = add(lathe([[[WALL, seatZ + 0.005], [WALL, D.dialTop + 0.3], [WALL, D.dialTop], [WALL, D.dialTop - 0.25]]], { segs: SEGS }), mine(mirrorWall(D, F)), 'wall round the dial');
  wall.castShadow = wall.receiveShadow = false;
  const seat = mine(F.seat.clone()); seat.map = mine(speckle());
  add(flatRing(SEAT0, GLASS + 0.02, seatZ, { segs: SEGS, tile: 4 }), seat, 'glass seat');

  // --- the sapphire
  const shell = (m, k) => calm(mine(m.clone()), k), E = D.glassFlatR, G = GLASS, sheet = (f, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const r = a + (b - a) * i / n; return [r, f(r)]; });
  add(lathe([sheet(() => D.glassIn(), 0, SEAT0 + 0.1, 8)], { segs: 160 }), shell(M.crystalInner, SHINE.inner), 'crystal underside', 19);
  add(lathe([sheet((r) => D.glassOut(r), E - 0.02, 0, 24)], { segs: 200 }), shell(M.crystal, SHINE.face), 'crystal', 20);
  add(lathe([[[G, D.glassOut(G) - 0.1], [G, D.glassOut(G) - 0.03], [G - 0.02, D.glassOut(G - 0.02)], ...sheet((r) => D.glassOut(r), G - 0.06, E + 0.03, 4), [E, D.glassEdge - 0.006], [E - 0.02, D.glassOut(E - 0.02)]]], { segs: SEGS }), shell(M.crystal, SHINE.edge), 'crystal edge', 21);

  const triangles = group.children.reduce((n, m) => n + m.geometry.index.count / 3, 0);
  report.bezel = { triangles };
  if (triangles > 60000) report.warnings.push(`bezel: ${triangles} triangles, over 60000`);
  if (seatZ <= D.dialTop + 0.3) report.warnings.push('bezel: no wall left between the dial and the glass');
  return { group, dispose: () => { for (const x of own) x.dispose(); } };
}
