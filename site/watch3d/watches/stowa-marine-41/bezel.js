// The polished bezel, the dark seam under it, the wall between dial and glass, the glass's seal and the domed sapphire.
// Read off maker-front.png and maker-gallery-2.png: a narrow upright strip at the foot with a crisp edge, one long convex slope, a
// rounded edge, a nearly flat land and a short fall to the glass, whose edge lies under the lip.
import * as THREE from '../../vendor/three.module.js';
import { TAU, gridGeo, lathe, merge } from '../../kit/geo.js';
import { D, glassIn, glassOut } from './dims.js';
import { smoothRows, turned } from './case.js';

const SEGS = 144;
const ROUND = 0.07;                      // NOT IN DIMS: [E] the round of the foot's lower edge
const SEAL = 0.2;                        // NOT IN DIMS: [P] press-monochrome-review-9.jpg: the thin dark line inside the lip
const LINE = 0.045, MINUTE = 0.092, HOUR = 0.45, LONG = [16.08, 17.47], WEDGE = [0.78, 17.4, 16.05];              // the dial's print, as in dial.js, for its mirror image in the wall
const SHINE = { face: 0.06, inner: 0.03, edge: 0.3 };       // how strongly each layer of the glass mirrors: a dome gathers the lamps, so low

/** A copy of the kit's glass that mirrors with `strength`. What it adds never passes `most` of white, or a lamp in it glows over the dial. */
export function glassShine(m, strength, most = 0.02) {
  const c = m.clone(); c.specularIntensity = strength;
  c.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      outgoingLight *= ${most.toFixed(3)} / ( ${most.toFixed(3)} + max( outgoingLight.r, max( outgoingLight.g, outgoingLight.b ) ) );
      #include <opaque_fragment>`);
  };
  c.customProgramCacheKey = () => `marine glass shine ${most}`;
  return c;
}

/**
 * Glass seen at a glance mirrors the whole room and hides what is behind it. This is that soft image as a grey-blue veil: nothing
 * up to `from` degrees off the straight view, then rising to `most` (its opacity) at 86. It is a matt skin that the room lights,
 * so it goes dark at night, and it is held under half of white, so it never glows.
 */
export function glassVeil(from, most) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xa9b8c6, metalness: 0, roughness: 1, specularIntensity: 0, transparent: true, opacity: most, depthWrite: false });
  const cos = (a) => Math.cos(a * Math.PI / 180).toFixed(4);
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      diffuseColor.a *= 1.0 - smoothstep( ${cos(86)}, ${cos(from)}, abs( dot( normal, normalize( vViewPosition ) ) ) );
      outgoingLight = min( outgoingLight, vec3( 0.5 ) );
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `marine glass veil ${from}`;
  return m;
}

/** The kit's glass only adds reflections. This gives its edge a faint grey-blue body, stronger where it turns away. */
const glassBody = (floor, gain, power) => new THREE.ShaderMaterial({
  name: 'glassBody', transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  uniforms: { tint: { value: new THREE.Color(0xbcc8d0) }, k: { value: new THREE.Vector3(floor, gain, power) } },
  vertexShader: `varying vec3 vN; varying vec3 vV;
    void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform vec3 tint; uniform vec3 k; varying vec3 vN; varying vec3 vV;
    void main() {
      gl_FragColor = vec4(tint, k.x + k.y * pow(1.0 - abs(dot(normalize(vN), normalize(vV))), k.z));
      #include <colorspace_fragment>
    }`,
});

export function buildBezel({ M, F, report }) {
  const group = new THREE.Group(), own = []; group.name = 'bezel';
  const mine = (m) => { own.push(m); return m; };
  const add = (g, m, name, glass = 0) => {
    const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = !glass; o.renderOrder = glass; group.add(o); return o;
  };
  const [[R, foot], [, step]] = D.bezelLine, [lip, lipZ] = D.bezelLine[D.bezelLine.length - 1];

  // --- the metal
  const strip = Array.from({ length: 5 }, (_, i) => { const t = (i / 4 - 1) * Math.PI / 2; return [R - ROUND + ROUND * Math.cos(t), foot + ROUND + ROUND * Math.sin(t)]; });
  add(lathe([[[D.bandR - 0.4, foot], strip[0]], [...strip, [R, step]]], { segs: SEGS }), F.steel, 'bezel foot');
  add(turned(smoothRows(D.bezelLine.slice(1), 17, 12), SEGS), F.steel, 'bezel');
  add(lathe([[[lip, lipZ], [lip, lipZ - 0.06]], [[lip, lipZ - 0.06], [D.rehautR + 0.05, lipZ - 0.06]]], { segs: SEGS }), F.steel, 'bezel lip');
  add(lathe([[[D.bandR - 0.22, D.bandTop - 0.1], [D.bandR - 0.22, foot + 0.05]]], { segs: 96 }), F.gasket, 'bezel seam');

  // --- the wall from the dial up to the glass. It is polished and shows the dial's edge and its minute track a second time, a little
  // greyer. A mirror's picture lies as far behind the mirror as the thing itself lies before it, so that picture is built there,
  // inside the bezel's metal where nothing else sees it, and the wall is a grey veil in front of it.
  const wallR = D.rehautR, top = lipZ - 0.05, low = D.dialTop - 0.05, floor = D.dialTop - 0.01, back = 20.2, grey = (v) => () => v;
  const tick = (i) => {      // counted from 3 o'clock; at 12 stands the triangle
    if (i === 15) { const [half, base, tip] = WEDGE; return gridGeo(2, 2, (a, b, o) => { o[0] = a ? 0 : half * (2 * b - 1); o[1] = 2 * wallR - (a ? tip : base); o[2] = floor + 0.02; }, (a, b, o) => { o[0] = a; o[1] = b; }, { color: (a, b, o) => { o[0] = o[1] = o[2] = 0.02; }, flip: true }); }
    const [a, b] = i % 15 ? [D.trackIn, D.trackOut] : LONG, w = (i % 5 ? MINUTE : HOUR) / (2 * wallR - a);
    return lathe([[[2 * wallR - a, floor + 0.02], [2 * wallR - b, floor + 0.02]]], { segs: 1, shade: grey(0.02), phi0: i / 60 * TAU - w / 2, phiLen: w });
  };
  const ring = (r) => lathe([[[r + LINE / 2, floor + 0.02], [r - LINE / 2, floor + 0.02]]], { segs: 128, shade: grey(0.02) });
  const seen = mine(new THREE.MeshPhysicalMaterial({ color: F.COL.lacquer, metalness: 0, roughness: 0.5, vertexColors: true }));
  const image = add(merge([lathe([[[wallR + 0.02, top], [back, floor]], [[back, floor], [wallR - 0.02, floor]]], { segs: 128, shade: grey(1) }),
    ring(2 * wallR - D.trackOut), ring(2 * wallR - D.trackIn), ...Array.from({ length: 60 }, (_, i) => tick(i))]), seen, 'rehaut mirror image');
  image.castShadow = image.receiveShadow = false;
  const up = image.geometry.attributes.normal; for (let i = 0; i < up.count; i++) up.setXYZ(i, 0, 0, 1);      // lit as the dial is
  const veil = mine(new THREE.MeshPhysicalMaterial({ color: 0x8b9095, metalness: 0.3, roughness: 0.22, vertexColors: true, transparent: true }));
  const wall = lathe([[[wallR, top - SEAL], [wallR, (top + low) / 2], [wallR, low]]], { segs: 128 }), at = wall.attributes.position, tone = new Float32Array(at.count * 4).fill(1);
  for (let i = 0; i < at.count; i++) tone[4 * i + 3] = 0.42 + 0.3 * (at.getZ(i) - low) / (top - low);      // thicker towards the top, where it mirrors the bezel's shade
  wall.setAttribute('color', new THREE.BufferAttribute(tone, 4));
  const front = add(wall, veil, 'rehaut'); front.renderOrder = 10; front.castShadow = false;
  add(lathe([[[wallR - 0.02, top], [wallR - 0.02, top - SEAL], [wallR + 0.02, top - SEAL]]], { segs: 128 }), F.gasket, 'glass seal');

  // --- the sapphire
  const G = D.glassR, under = glassIn(G - 0.25), rim = G - 0.15;
  const line = (f, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const r = a + (b - a) * i / n; return [r, f(r)]; });
  const glass = (m, k, most) => mine(glassShine(m, k, most));
  const side = [[G, under], [G, D.glassEdge - 0.12], [G - 0.05, D.glassEdge - 0.03], [rim, glassOut(rim)]];
  add(lathe([line(glassIn, 0, G, 6)], { segs: 64 }), glass(M.crystalInner, SHINE.inner), 'crystal underside', 19);
  add(lathe([line(glassOut, rim, 0, 9)], { segs: 96 }), glass(M.crystal, SHINE.face), 'crystal', 20);
  add(lathe([line((r) => glassOut(r) - 0.02, rim, 0, 4)], { segs: 64 }), mine(glassVeil(70, 0.3)), 'crystal veil', 18);
  add(lathe([side], { segs: 96 }), glass(M.crystal, SHINE.edge, 0.25), 'crystal edge', 21);
  add(lathe([side.map(([r, z]) => [r - 0.02, z - 0.015])], { segs: 96 }), mine(glassBody(0.06, 0.3, 2)), 'crystal edge body', 18);

  let triangles = 0; group.traverse((o) => { if (o.isMesh) triangles += o.geometry.index.count / 3; });
  report.bezel = { triangles };
  if (triangles > 14000) report.warnings.push(`bezel: ${triangles} triangles, over 14000`);
  return { group, dispose: () => own.forEach((m) => m.dispose()) };
}
