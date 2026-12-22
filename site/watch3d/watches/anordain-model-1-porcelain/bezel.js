// The Model 1's bezel and glass: the polished dome with its rounded edge, the dark seam under it with the thin bright line that
// runs in it, the pale ring round the dial, the glass's seat and black seal, and the domed sapphire standing proud.
// The dome was read off the side view of the maker's line drawing (34.01 px a mm), the seam off mainspring-crown-side.jpg (70 px a
// mm), the ring and the seal off the maker's front picture (39.85 px a mm).
import * as THREE from '../../vendor/three.module.js';
import { arc, lathe, merge } from '../../kit/geo.js';
import { curve } from './dims.js';

// NOT IN DIMS: the dome, [R] line drawing, columns at 9.43, 9.2, 8.8, 8.4, 8.0 and 7.6 over the back's plane: how far it has come in
// from the bezel's edge (a part of bezelR - glassR) at each depth under its top (a part of its height).
const DOME = [[0, 0.79], [0.112, 0.637], [0.306, 0.463], [0.5, 0.305], [0.694, 0.174], [0.888, 0.058], [1, 0]];
const SEGS = 240;

// The kit's glass only adds reflections, so against the page or over the ring the crystal's edge would not be seen. This gives it a
// faint grey-blue body, stronger where the surface turns away (as on sinn-903-jubilaeum).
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
const SHINE = { face: 0.06, inner: 0.03, edge: 0.3 };       // how strongly each layer of the glass mirrors: a dome gathers the lamps, so low

export async function buildBezel({ M, F, D, look = {}, report }) {
  const group = new THREE.Group(), u = D.bezelR / 19;      // the small figures below were read on the 38 mm: they grow with the bezel
  group.name = 'bezel';
  const add = (g, m, name, glass = 0) => {
    const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = !glass; o.renderOrder = glass; group.add(o); return o;
  };
  const top = D.bezelTop, foot = D.bezelFoot, R = D.bezelR, high = top - foot, wide = R - D.glassR;

  // --- the dome, from its underside round the edge and in to the seal; one smooth line, its joins eased by averaging
  const edge = 0.16 * u, bore = D.glassR + 0.11 * u;       // NOT IN DIMS: [E] the foot's round; [R] the seal is 0.11 wide
  let line = arc(R - edge, foot + edge, edge, -Math.PI / 2, -0.12, 8);
  for (let i = 1; i <= 30; i++) { const d = 0.86 * (1 - i / 30); line.push([R - wide * curve(DOME, d), top - high * d]); }
  line.push(...[0.66, 0.5, 0.33, 0.16].map((f) => [bore + 0.02 * u + f * (R - wide * DOME[0][1] - bore - 0.02 * u), top]));
  line.push([bore + 0.015 * u, top - 0.012 * u], [bore, top - 0.05 * u]);
  for (let k = 0; k < 3; k++) line = line.map((p, i) => (i === 0 || i === line.length - 1 ? p : [0, 1].map((c) => (line[i - 1][c] + 2 * p[c] + line[i + 1][c]) / 4)));
  add(lathe([[[R - 0.6 * u, foot], [R - edge, foot]], line, [[bore, top - 0.05 * u], [bore, D.glassIn(D.glassR) - 0.1]]], { segs: SEGS }), F.steel, 'bezel dome');

  // --- the seam: a dark neck, and in it the thin bright line seen in every side picture, 0.12 high
  const c0 = D.flankTop + 0.03 * u, c1 = c0 + 0.12 * u, rc = D.bandR - 0.03 * u, e = 0.03 * u, inn = R - 0.5 * u;
  add(lathe([[[inn, c0], [rc - e, c0]], [[rc - e, c0], [rc, c0 + e], [rc, c1 - e], [rc - e, c1]], [[rc - e, c1], [inn, c1]]], { segs: SEGS }), F.steel, 'bezel seam ring');
  add(lathe([[[R - 0.36 * u, D.flankTop - 0.15], [R - 0.36 * u, foot + 0.1]]], { segs: 120 }), F.gasket, 'bezel seam');

  // --- the pale ring from the dial up to the glass, with a skirt that goes down past the dial's falling rim, and the seat
  const seat = D.glassIn(D.glassR - 0.3) - 0.02, ringTop = D.glassR - 0.24 * u;
  const pale = new THREE.MeshPhysicalMaterial({ color: look.ring ?? 0xd9dee1, roughness: 0.36, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.25 });
  add(lathe([[[bore + 0.05, seat], [ringTop, seat]], [[ringTop, seat], [D.dialR, D.dialTop + 0.02]], [[D.dialR, D.dialTop + 0.02], [D.dialR, D.dialTop - 0.4]]], { segs: SEGS }), pale, 'rehaut');
  // the seal: the black line round the glass
  add(lathe([[[bore + 0.03, top - 0.1 * u], [D.glassR - 0.03, top - 0.1 * u]]], { segs: SEGS }), F.gasket, 'glass seal');

  // --- the sapphire: outside, rounded edge, inside, and the two faint bodies
  const G = D.glassR, round = 0.17 * u, low = D.glassIn(G - 0.3) + 0.01, sheet = (f, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const r = a + (b - a) * i / n; return [r, f(r)]; });
  const side = [[G, low], [G, top], ...arc(G - round, D.glassEdge - round * 0.85, round, 0, Math.PI / 2 - 0.17, 7)], rim = side[side.length - 1][0];
  const glass = (m, k) => { const c = m.clone(); c.specularIntensity = k; return c; }, bodies = [glassBody(0.3, 0.35, 2), glassBody(0, 0.6, 4)];
  add(lathe([sheet(D.glassIn, 0, G - 0.3, 18)], { segs: 160 }), glass(M.crystalInner, SHINE.inner), 'crystal underside', 19);
  add(lathe([sheet(D.glassOut, rim, 0, 26)], { segs: 200 }), glass(M.crystal, SHINE.face), 'crystal', 20);
  add(lathe([side], { segs: SEGS }), glass(M.crystal, SHINE.edge), 'crystal edge', 21);
  add(lathe([side.map(([r, z]) => [r - 0.02, z - 0.015])], { segs: SEGS }), bodies[0], 'crystal edge body', 18);
  add(lathe([sheet((r) => D.glassOut(r) - 0.02, rim, 0, 14)], { segs: 120 }), bodies[1], 'crystal dome body', 18);

  const triangles = group.children.reduce((n, m) => n + m.geometry.index.count / 3, 0);
  report.bezel = { triangles };
  if (triangles > 60000) report.warnings.push(`bezel: ${triangles} triangles, over 60000`);
  return { group };
}
