// The turning bezel (a steel ring with 90 teeth round a blue sapphire insert) and the double-domed crystal in its brushed seat.
// `ring` holds what turns.
//
// The insert is a STATED TRICK, like the dial (dial.js, drawnLight): sapphire is clear and its blue lies underneath, so the
// colour is deep and only slides from a lighter blue, where it faces the light above, to a navy that is nearly black. Lit as
// plain paint it went one flat grey-blue in the studio. The mirror on top of it is the real one.
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, lathe, merge } from '../../kit/geo.js';
import { polar } from '../../kit/type.js';
import { D, glassZ } from './dims.js';
import { lit } from './finish.js';
import { bezelFigures } from './glyphs.js';
import { drawnLight, glsl, grainUV, grained, raised, traced } from './dial.js';
import { alike, buffer, circle, part } from './shapes.js';

// NOT IN DIMS: the ring's section, read off the clear edge of side.png (16.65 px/mm, z = 0 at y 1038). It stands at 19.5 from
// z 5.95 up to 7.6 (dims: 5.9 to 7.33), leans in to 18.95 at 8.3 (dims: 19.0 at 8.05), then runs on nearly flat to the insert;
// below, it falls in to 18.6 at 5.4.
const EDGE = { z0: 5.96, z1: 7.58, inR: 18.93, inZ: 8.33, footR: 18.62, footZ: 5.36 };
const TOOTH = { land: 0.8, round: 0.89, base: 1.14 };      // half widths in degrees; a tooth every 4 [R]
// the insert's face between its two ground edges
const FACE = { r1: 18.4, z1: 8.55, r0: 15.98, z0: 8.88 };
const faceZ = (r) => FACE.z1 + (FACE.r1 - r) * (FACE.z0 - FACE.z1) / (FACE.r1 - FACE.r0);
const FIG = { r: 17.22, h: 2.01 }, DOT = { r: 17.19, half: 0.35 }, TRI = { r0: 16.24, r1: 18.07, half: 1.5 };
// [R] the figures seen again in the insert's two edges: mm along the edge, clockwise, from the figure's middle. Inner 30 [E]
const BARS = [[0, [[-1.5, 1.5]], []], [90, [[-1, -0.49], [-0.13, 1.07]], [[-0.8, -0.5], [-0.06, 0.92]]],
  [180, [[-1.33, -0.42], [0.42, 1.33]], [[-1.2, -0.6], [0.55, 1.2]]], [270, [[-1.15, -0.25], [0.17, 1.34]], [[-0.53, -0.25], [0.32, 1.2]]]];

/** The toothed edge from its foot to the crease of the top, in flat facets: { steel, bright }, the thin rounded edges apart. */
function teeth() {
  const E = EDGE, g = D.notchR, R = D.toothR, S = { P: [], U: [], C: [] }, B = { P: [], U: [], C: [] };
  // each level: radius and height on a tooth, and in the notch
  const rows = [[E.footR, E.footZ, E.footR, E.footZ], [R - 0.045, E.z0 - 0.04, g, E.z0 + 0.24], [R, E.z0 + 0.03, g, E.z0 + 0.3], [R, E.z1 - 0.03, g, 7.97], [R - 0.045, E.z1 + 0.04, g - 0.02, 8.02], [E.inR, E.inZ, E.inR, E.inZ]];
  const cols = [[-TOOTH.base, 0], [-TOOTH.round, 0.9], [-TOOTH.land, 1], [TOOTH.land, 1], [TOOTH.round, 0.9], [TOOTH.base, 0]];
  const at = (row, deg, v) => { const r = row[2] + (row[0] - row[2]) * v, a = (90 - deg) * DEG; return [r * Math.cos(a), r * Math.sin(a), row[3] + (row[1] - row[3]) * v, a, r]; };
  for (let k = 0; k < D.teeth; k++) for (let c = 0; c < 6; c++) {
    const mid = D.toothPhase + k * 360 / D.teeth, [da, va] = cols[c], [db, vb] = c < 5 ? cols[c + 1] : [cols[0][0] + 360 / D.teeth, 0];
    for (let j = 0; j + 1 < rows.length; j++) {
      const round = c === 1 || c === 3, top = j === 4, thin = (round && !top && j) || ((j === 1 || j === 3) && c === 2);
      const q = [at(rows[j], mid + db, vb), at(rows[j], mid + da, va), at(rows[j + 1], mid + da, va), at(rows[j + 1], mid + db, vb)];
      // the teeth are a little darker than the floor between them, their sides darker still
      const grey = thin || top ? 1 : j === 0 ? 0.4 : c === 2 ? 0.8 : c === 5 ? 1 : 0.42, to = thin ? B : S;
      for (const i of [0, 1, 2, 0, 2, 3]) {
        const [x, y, z, a, r] = q[i]; to.P.push(x, y, z); to.C.push(grey, grey, grey);
        if (top) to.U.push(a * D.toothR / 9, r / 9); else to.U.push(z / 9, a * D.toothR / 9);        // turned on top, brushed upright on the teeth
      }
    }
  }
  return { steel: buffer(S.P, null, S.U, S.C), bright: buffer(B.P, null, B.U) };
}

/** Puts a flat shape (x along the ring, y outward from the middle, h up) on the insert's face at a clock angle. */
const onFace = (deg, y0 = 0) => { const s = Math.sin(deg * DEG), c = Math.cos(deg * DEG); return (x, y, h) => { const v = y + y0; return [x * c + v * s, -x * s + v * c, faceZ(Math.hypot(x, v)) + h]; }; };
/** A piece of a ring between two points of its section, from t0 to t1 mm clockwise of a clock angle. */
const bar = (deg, t0, t1, a, b) => { const r = (a[0] + b[0]) / 2; return lathe([[a, b]], { phi0: Math.PI / 2 - deg * DEG - t1 / r, phiLen: (t1 - t0) / r, segs: 8 }); };

/** The insert's blue: how far each spot leans toward the light over the watch. [R] in front it is dark by 100 degrees;
 *  turned away its dark is a little bluer, (0,25,58) on three-quarter-beads-of-rice.png. */
const blue = (dark, turned, light) => `
  vec3 low = mix( ${glsl(dark)}, ${glsl(turned)}, smoothstep( 0.03, 0.3, 1.0 - abs( dot( geometryViewDir, geometryNormal ) ) ) );
  vec3 to = inverseTransformDirection( reflect( - geometryViewDir, geometryNormal ), viewMatrix );
  drawn = diffuseColor.rgb * mix( low, ${glsl(light)}, smoothstep( - 0.06, 0.4, to.y ) );
  reflectedLight.directDiffuse = reflectedLight.indirectDiffuse = reflectedLight.directSpecular = vec3( 0.0 );
`;

export async function buildBezel({ M, F, report }) {
  const group = new THREE.Group(), ring = new THREE.Group(), own = []; group.name = 'bezel'; ring.name = 'bezel ring'; group.add(ring);
  const SEG = 240, keep = (m) => { own.push(m); return m; };

  // ---- steel
  const { steel, bright } = teeth();
  // [R] the ring is an even light satin all round, (207,207,207) to (218,218,217): the studio's dark walls left it mid grey, so it
  // mirrors the pale room of the hands
  const pale = (m) => keep(lit(m.clone(), F.broad, 1.2, 0.85, 'sharp')), top = lathe([[[EDGE.inR, EDGE.inZ], [18.56, 8.455]], [[18.56, 8.455], [18.53, 8.3]]], { segs: SEG, shade: () => 1 });
  ring.add(part(merge(alike([steel, top], ['position', 'normal', 'uv', 'color'])), pale(F.satinAO), 'bezel teeth'), part(bright, F.bevel, 'bezel tooth edges', { cast: false }));
  // The crystal's seat stands still on the real watch; turned with the rest it looks no different, being round and plain
  ring.add(part(lathe([[[15.76, 8.78], [15.735, 8.945]], [[15.735, 8.945], [15.27, D.ringZ]], [[15.27, D.ringZ], [D.ringR0, D.ringZ - 0.07]]], { segs: SEG }), F.satin, 'seat', { cast: false }));

  // ---- insert
  const glass = (name, ...blues) => {
    const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, metalness: 0, roughness: 0.07, ior: 1.77, specularIntensity: 0.42 });
    return keep(drawnLight(lit(m, F.window, 1, 0.14, 'sharp'), `insert-${name}`, blue(...blues), { shop: 0.95, wrist: 0.95 }));
  };
  const shade = (r) => { const q = Math.min((r - FACE.r0) / 0.24, (FACE.r1 - r) / 0.16); return 0.42 + 0.58 * Math.min(1, Math.max(0, q)); };   // [R] darker just inside each edge
  const rows = []; for (const r of [18.4, 18.32, 18.24, 17.8, 17.2, 16.6, 16.22, 16.1, 15.98]) rows.push([r, faceZ(r)]);
  ring.add(part(lathe([rows], { segs: SEG, shade }), glass('face', '#000928', '#001535', '#073352'), 'bezel insert', { cast: false }));
  const outer = [[18.53, 8.42], [FACE.r1, FACE.z1]], inner = [[FACE.r0, FACE.z0], [15.74, 8.78]];
  ring.add(part(lathe([outer, inner], { segs: SEG, shade: () => 1 }), glass('edge', '#00182f', '#062a44', '#123f5c'), 'bezel insert edges', { cast: false }));

  // ---- what is printed under it: real shapes a hair above the face, so that they glow by themselves at night
  const paste = keep(grained(F.lumeBezel, M, '#d0bf9f', 23, 0.09)), cream = keep(grained(F.lumeBezel, M, '#c4a97c', 29, 0.09));   // [R] they show (224,193,140); the triangle is paler
  const triangle = raised([{ outer: [[-TRI.half, TRI.r1], [0, TRI.r0], [TRI.half, TRI.r1]], holes: [] }], 0, 0.03, onFace(0));
  const marks = [];
  for (let h = 1; h < 12; h++) if (h % 3) marks.push(raised([{ outer: circle(DOT.half, 40), holes: [] }], 0, 0.022, onFace(h * 30, DOT.r)));
  for (const [deg, str] of [[90, '15'], [180, '30'], [270, '45']]) {
    const shapes = traced((x) => bezelFigures(x, str, FIG.h), 1.7, 220);
    if (!shapes.length) report.warnings.push(`bezel: ${str} did not reach its canvas`);
    marks.push(raised(shapes, 0, 0.022, onFace(deg, FIG.r)));
  }
  ring.add(part(triangle, paste, 'bezel triangle', { cast: false }), part(merge(marks), cream, 'bezel figures', { cast: false }));
  const gold = keep(new THREE.MeshStandardMaterial({ color: '#c9b083', roughness: 0.5, metalness: 0 })), bars = [];
  for (const [deg, out, inn] of BARS) {
    for (const [a, b] of out) bars.push(bar(deg, a, b, [18.52, 8.452], [18.425, 8.55]));
    for (const [a, b] of inn) bars.push(bar(deg, a, b, [15.96, 8.89], [15.8, 8.825]));
  }
  ring.add(part(merge(bars), gold, 'bezel edge images', { cast: false }));

  // ---- in the dark: under the ring, and the black wall from the seat down to the dial. The wall and the insert do not
  // shade the dial: the crystal's dome sends light in over them on the real watch
  const black = keep(new THREE.MeshPhysicalMaterial({ color: 0x030304, metalness: 0, roughness: 0.85, specularIntensity: 0.12 }));
  group.add(part(merge([lathe([[[17.6, EDGE.footZ], [EDGE.footR, EDGE.footZ]], [[18.3, 4.95], [18.3, EDGE.footZ + 0.1]]], { segs: 160 }),
    lathe([[[D.ringR0 + 0.02, D.ringZ - 0.05], [15.16, 8.55], [14.9, 7.6], [14.58, D.dialZ - 0.25]]], { segs: 160 })]), black, 'inner wall and underside', { cast: false }));

  // ---- the crystal: a steep shoulder and a flat dome, two additive skins, no light bent
  const n = 44, R = D.glassR, skin = Array.from({ length: n + 1 }, (_, i) => { const r = R * (1 - (i / n) ** 2.4); return [r, glassZ(r)]; });
  const Ri = D.glassInR, low = 8.55, under = Array.from({ length: 25 }, (_, i) => { const r = Ri * (1 - (i / 24) ** 2.2); return [r, low + (D.glassInZ - low) * (1 - (r / Ri) ** 2.4) ** 0.6]; });
  // [R] on Baltic's pictures a soft bright arc lies along the dome's upper edge. It is drawn, outside 12.7 mm only, so that it
  // never crosses the 12; the lamps' own hard stars are left out, and the room's window is faint
  const ARC = `
    vec3 n = inverseTransformDirection( geometryNormal, viewMatrix ), to = reflect( - inverseTransformDirection( geometryViewDir, viewMatrix ), n );
    drawn = vec3( 0.12, 0.13, 0.14 ) * smoothstep( 0.46, 0.82, to.y ) * ( 1.0 - smoothstep( 0.93, 0.995, to.y ) ) * smoothstep( 0.975, 0.925, n.z );
    reflectedLight.directSpecular = vec3( 0.0 );`;
  const clear = keep(drawnLight(lit(M.crystal.clone(), F.window, 1, 0.05, 'sharp'), 'crystal', ARC, { shop: 0.9, wrist: 0.8 })), inside = keep(drawnLight(lit(M.crystalInner.clone(), F.window, 0.7, 0.05, 'sharp'), 'crystal-inner', 'reflectedLight.directSpecular = vec3( 0.0 );'));
  clear.specularIntensity = 0.14; inside.specularIntensity = 0.06;
  // what the glass keeps back where one looks along it: without it the dome cannot be told from air on a pale page
  const tint = keep(new THREE.MeshStandardMaterial({ color: 0x27323a, roughness: 1, metalness: 0, envMapIntensity: 0, transparent: true, opacity: 0.42, depthWrite: false }));
  tint.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float along = 1.0 - abs( dot( normal, normalize( vViewPosition ) ) );\ndiffuseColor.a *= along * along;\n#include <opaque_fragment>'); };
  tint.customProgramCacheKey = () => 'baltic-crystal-edge';
  const bare = { cast: false, receive: false }, dome = lathe([[[R, 8.6], ...skin]], { segs: 160 });
  const glasses = [part(dome, tint, 'crystal edge', bare), part(lathe([under], { segs: 128 }), inside, 'crystal inner', bare), part(dome, clear, 'crystal', bare)];
  glasses.forEach((g, i) => { g.renderOrder = 4 + i; });
  group.add(...glasses);

  let triangles = 0, calls = 0;
  group.traverse((o) => { if (o.isMesh) { calls++; triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
  report.bezel = { triangles, calls };
  if (triangles > 90000) report.warnings.push(`bezel: ${triangles} triangles`);
  return { group, ring, dispose() { for (const m of own) m.dispose(); } };
}
