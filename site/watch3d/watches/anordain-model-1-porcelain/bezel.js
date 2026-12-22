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

export async function buildBezel({ M, F, D, report }) {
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
  const pale = new THREE.MeshPhysicalMaterial({ color: 0xd9dee1, roughness: 0.36, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.25 });
  add(lathe([[[bore + 0.05, seat], [ringTop, seat]], [[ringTop, seat], [D.dialR, D.dialTop + 0.02]], [[D.dialR, D.dialTop + 0.02], [D.dialR, D.dialTop - 0.4]]], { segs: SEGS }), pale, 'rehaut');
  // the seal: the black line round the glass
  add(lathe([[[bore + 0.03, top - 0.1 * u], [D.glassR - 0.03, top - 0.1 * u]]], { segs: SEGS }), F.gasket, 'glass seal');

  // --- the sapphire: outside, rounded edge, inside. The kit's glass only adds reflections, so the edge gets a faint body as well
  const G = D.glassR, round = 0.17 * u, low = D.glassIn(G - 0.3) + 0.01, dome = (f, r0, r1, n) => Array.from({ length: n + 1 }, (_, i) => { const r = r0 + (r1 - r0) * i / n; return [r, f(r)]; });
  const side = [[G, low], [G, top], ...arc(G - round, D.glassEdge - round * 0.85, round, 0, Math.PI / 2 - 0.17, 7)];
  add(lathe([side], { segs: SEGS }), M.crystal, 'crystal edge', 21);
  add(lathe([dome(D.glassOut, side[side.length - 1][0], 0, 22)], { segs: 160 }), M.crystal, 'crystal', 20);
  add(lathe([dome(D.glassIn, 0, G - 0.3, 18)], { segs: 160 }), M.crystalInner, 'crystal underside', 19);
  const body = new THREE.MeshPhysicalMaterial({ color: 0xe4eced, roughness: 0.15, metalness: 0, transparent: true, opacity: 0.3, depthWrite: false });
  add(lathe([side.map(([r, z]) => [r - 0.015, z - 0.01])], { segs: SEGS }), body, 'crystal edge body', 18);

  const triangles = group.children.reduce((n, m) => n + m.geometry.index.count / 3, 0);
  report.bezel = { triangles };
  if (triangles > 60000) report.warnings.push(`bezel: ${triangles} triangles, over 60000`);
  return { group, dispose() { pale.dispose(); body.dispose(); } };
}
