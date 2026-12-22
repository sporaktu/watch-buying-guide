// Everything over the case: the polished bezel with the dark hairline under it, the steel ring between dial and crystal, the crystal's
// black seal, and the box-like domed sapphire with its thick clear edge. Marks: [R] read off a picture, [E] estimate.
import * as THREE from '../../vendor/three.module.js';
import { arc, lathe, merge } from '../../kit/geo.js';
import { D, glassInner, glassOuter } from './dims.js';

const SEGS = 256;
// NOT IN DIMS: the bezel's slope is two facets, not one. [R] every straight front of this generation (card, Worn & Wound, 01WMB_1) has a
// sharp bright line round the slope at r 18.78, with another tone each side of it. Its height is [E], from the side picture's outline.
const CREASE = [18.78, 6.98];
const SOFT = 0.035;           // [E] how far each break is rounded
const WALL_IN = 17.25;        // [R] 01WMB_1: the crystal's thick edge shows as a bright glassy zone from about here to the bezel
const SEAT_Z = 6.5;           // [E] what the crystal's edge stands on
// How much of the room each face of the sapphire returns, 0.07 to 0.2; the dome is wide and would veil the dial at more.
const GLASS = { outer: 0.09, inner: 0.07, edge: 0.13 };

/** Straight runs between the points, each corner turned into a small round of its own. */
function broken(pts, soft) {
  const runs = [], toward = (p, q, d) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) * d / l, p[1] + (q[1] - p[1]) * d / l]; };
  let from = pts[0];
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], a = toward(p, pts[i - 1], soft), b = toward(p, pts[i + 1], soft);
    runs.push([from, a], [0, 1, 2, 3, 4].map((k) => { const t = k / 4, u = 1 - t; return [0, 1].map((c) => u * u * a[c] + 2 * u * t * p[c] + t * t * b[c]); }));
    from = b;
  }
  runs.push([from, pts[pts.length - 1]]);
  return runs;
}
// The kit's glass only adds light, so against a pale page the edge of the dome would vanish. This gives it a faint grey body that
// is next to nothing face on and gathers where the glass turns away. `wall` is what an upright face has besides, most at its foot: from
// the side the real one is a clear grey block, darker towards the bezel, not a white one.
const glassBody = (floor, gain, power, wall = 0) => new THREE.ShaderMaterial({
  name: 'glass body', transparent: true, depthWrite: false, toneMapped: false,
  uniforms: { tint: { value: new THREE.Color(0x8b969d) }, k: { value: new THREE.Vector4(floor, gain, power, wall) } },
  vertexShader: `varying vec3 vN; varying vec3 vV; varying vec2 vW;
    void main() { vW = vec2(1.0 - abs(normal.z), position.z); vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform vec3 tint; uniform vec4 k; varying vec3 vN; varying vec3 vV; varying vec2 vW;
    void main() {
      gl_FragColor = vec4(tint, min(0.85, k.x + k.y * pow(1.0 - abs(dot(normalize(vN), normalize(vV))), k.z)
        + k.w * smoothstep(0.3, 1.0, vW.x) * mix(1.0, 0.45, smoothstep(${D.bezelTop.toFixed(2)}, ${D.glassTop.toFixed(2)}, vW.y))));
      #include <colorspace_fragment>
    }`,
});

export function buildBezel({ M, F, report }) {
  const group = new THREE.Group(), own = [];
  const add = (g, m, name, order = 0) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = !order; o.renderOrder = order; group.add(o); return o; };
  const bore = D.glassR + 0.07, z0 = D.bezelZ0, top = D.bezelTop;
  add(lathe([[[18.4, z0], [D.bezelR - 0.05, z0]], ...broken([[D.bezelR - 0.05, z0], [D.bezelR, z0 + 0.05], [D.bezelR, D.bezelBreakZ], CREASE, [D.bezelTopR, top], [bore, top - 0.02], [bore, SEAT_Z - 0.1]], SOFT).slice(1)], { segs: SEGS }), F.steel, 'bezel');
  // the hairline's dark floor, and the wall behind the steel ring down to the case
  add(lathe([[[18.7, D.bandTop - 0.1], [18.7, z0 + 0.1]], [[17.3, 5.3], [17.3, D.bandTop - 0.1]], [[17.35, D.bandTop - 0.1], [17.35, 5.3]]], { segs: 128 }), F.dark, 'bezel seam');
  // the steel ring: a slope up from the dial, then the ledge under the crystal's edge, turned in three narrow steps so that the clear
  // edge over it shows several thin rings of light and shade, as in the pictures
  add(lathe([[[D.ringR, SEAT_Z - 0.3], [D.ringR, D.ringZ - 0.25]], [[17.36, SEAT_Z - 0.18], [D.ringR, SEAT_Z - 0.3]], [[17.58, SEAT_Z - 0.2], [17.36, SEAT_Z - 0.18]], [[17.74, SEAT_Z - 0.04], [17.58, SEAT_Z - 0.2]], [[17.9, SEAT_Z - 0.09], [17.74, SEAT_Z - 0.04]], [[bore + 0.05, SEAT_Z + 0.03], [17.9, SEAT_Z - 0.09]]], { segs: SEGS }), F.flange, 'rehaut');
  add(lathe([[[bore + 0.02, top - 0.12], [D.glassR - 0.03, top - 0.12]]], { segs: SEGS }), F.gasket, 'seat gasket');

  const glass = (from, k) => { const m = from.clone(); m.specularIntensity = k; own.push(m); return m; }, body = (...k) => { const m = glassBody(...k); own.push(m); return m; };
  const line = (f, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const r = a + (b - a) * i / n; return [r, f(r)]; }), S = D.glassShoulderR;
  // the shoulder in even steps of its own angle, because it ends upright
  const shoulder = Array.from({ length: 13 }, (_, i) => { const r = S + (D.glassR - S) * Math.cos(Math.PI / 2 * i / 12); return [r, glassOuter(r)]; }), edge = [[D.glassR, SEAT_Z + 0.05], ...shoulder];
  const rIn = 16.4, zIn = glassInner(rIn), w = WALL_IN - rIn, wallIn = arc(rIn, zIn - w, w, Math.PI / 2, 0, 7, true).map(([r, z]) => [r, z - 0.02]);
  add(lathe([[...line(glassInner, 0, rIn, 14), ...wallIn, [WALL_IN, SEAT_Z - 0.1]].reverse()], { segs: 160 }), glass(M.crystalInner, GLASS.inner), 'crystal inner', 19);
  add(lathe([line(glassOuter, S, 0, 20)], { segs: 192 }), glass(M.crystal, GLASS.outer), 'crystal outer', 21);
  add(lathe([edge], { segs: SEGS }), glass(M.crystal, GLASS.edge), 'crystal edge', 22);
  add(merge([lathe([edge.map(([r, z]) => [r - 0.02, z - 0.02])], { segs: SEGS })]), body(0.1, 0.4, 2, 0.42), 'crystal edge body', 18);
  add(lathe([line((r) => glassOuter(r) - 0.02, S - 0.02, 0, 12)], { segs: 128 }), body(0, 0.5, 3.5), 'crystal outer body', 18);

  const triangles = group.children.reduce((n, m) => n + m.geometry.index.count / 3, 0);
  if (report) { report.bezel = { triangles }; if (triangles > 50000) report.warnings.push(`bezel: ${triangles} triangles, over 50000`); }
  return { group, dispose() { for (const m of own) m.dispose(); } };
}
