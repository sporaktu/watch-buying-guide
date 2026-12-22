// The GM-2110D's bezel ring and glass: the octagon on top of the steel cover, its face brushed in circles, its flanks a mirror, with the
// two big words and the four button names cut into it. The skirt and lugs under it are case.js's. Sizes: dims.js; the lettering's
// places are measured on Casio's front picture turned square-on [R].
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, lathe, insetPoly, polyArea } from '../../kit/geo.js';
import { finishMaterial } from '../../kit/finishes.js';
import { D, octagon } from './dims.js';
import { STYLE, word, curve, move } from './letters.js';

const CHAMFER = 0.13, DEPTH = 0.17, SLOPE = 0.05;   // [E] the polished edge round the face; the engraving's depth and the lean of its walls
const BIG = 50;                                     // [R] the two big words run along the bowed edges at 12 and 6: an arc of 50 mm, not the dial's circle

/** Every letter on the face, as outlines in the watch's x and y. */
function lettering() {
  const big = (t, fit, w = STYLE.mark.w) => word(t, { ...STYLE.mark, w, t: 0.265, cap: 1.72, fit }), small = (t, fit) => word(t, { ...STYLE.button, cap: 1.16, fit }), R = 18.45;
  return [
    ...move(curve(big('G-SHOCK', 17.0), BIG, 0), 0.1, 18.45 - BIG),
    ...move(curve(big('PROTECTION', 17.9, 1.0), BIG, 180, true), 0, BIG - 18.3),
    ...curve(small('ADJUST', 7.5), R, -59.8), ...curve(small('LIGHT', 6.3), R, 60),
    ...curve(small('MODE', 6.1), R, -119.8, true), ...curve(small('START', 7.3), R, 120, true),
  ].map(l => ({ outer: polyArea(l.outer) < 0 ? l.outer.slice().reverse() : l.outer, holes: l.holes.map(h => (polyArea(h) < 0 ? h.slice().reverse() : h)) }));
}

const V2 = (p) => p.map(([x, y]) => new THREE.Vector2(x, y));
const circle = (r, n) => Array.from({ length: n }, (_, i) => [r * Math.cos(i / n * 2 * Math.PI), r * Math.sin(i / n * 2 * Math.PI)]);

/** Flat pieces in the plane z, each { outer, holes }. */
function flats(pieces, z) {
  const g = new THREE.ShapeGeometry(pieces.map(({ outer, holes }) => { const s = new THREE.Shape(V2(outer)); s.holes = holes.map(h => new THREE.Path(V2(h))); return s; }), 1);
  g.translate(0, 0, z);
  return g;
}

/** The walls between two loops of equal length at two heights, each strip with its own normal. */
function walls(pairs, z0, z1) {
  const pos = [], nor = [], n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  for (const { top, floor } of pairs) for (let i = 0; i < top.length; i++) {
    const j = (i + 1) % top.length, p = [...top[i], z1], q = [...top[j], z1], r = [...floor[j], z0], s = [...floor[i], z0];
    n.crossVectors(a.fromArray(q).sub(new THREE.Vector3(...p)), b.fromArray(s).sub(new THREE.Vector3(...p))).normalize();
    if (n.lengthSq() < 0.5) continue;
    const quad = [p, q, r, p, r, s];
    if (n.z < 0) n.negate();                                   // a cut's wall always leans open, so it looks up a little
    const turn = new THREE.Vector3().crossVectors(new THREE.Vector3(...q).sub(new THREE.Vector3(...p)), new THREE.Vector3(...r).sub(new THREE.Vector3(...p))).dot(n) < 0;
    for (const k of turn ? [0, 2, 1, 3, 5, 4] : [0, 1, 2, 3, 4, 5]) { pos.push(...quad[k]); nor.push(n.x, n.y, n.z); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
  return g;
}

/**
 * A STATED TRICK. Hairlines spread what they mirror across themselves, so a face brushed in circles shows a pale fan towards each light. The
 * kit's grain reads the room once, straight ahead, and a flat ring came out as one tone. Here seven readings across the hairline of two pale
 * walls, at 3 and at 9, set how strong the mirrored room is: Casio's picture is pale at 9 and 3 and grey at 12 [R]. It follows the eye.
 */
function spread(m) {
  const first = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (shader, renderer) => {
    first.call(m, shader, renderer);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRing, vEye;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRing = position; vEye = ( inverse( modelMatrix ) * vec4( cameraPosition, 1.0 ) ).xyz - position;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRing, vEye;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec2 out2 = normalize( vRing.xy ); vec3 eye = normalize( vEye ); float walls = 0.0;
        for ( int i = - 3; i <= 3; i ++ ) {
          float q = float( i ) / 3.5, slope = 0.59 * q / sqrt( 1.0 - q * q );          // equal shares of a GGX surface's slopes, as kit/brushed.js
          float x = reflect( - eye, normalize( vec3( out2 * slope, 1.0 ) ) ).x;
          walls += smoothstep( 0.12, 0.6, abs( x ) ) * ( x < 0.0 ? 1.0 : 0.85 ) / 7.0;
        }
        reflectedLight.indirectSpecular *= 0.72 + 1.5 * walls; }`);
  };
  m.customProgramCacheKey = () => key.call(m) + ' gm-2110d ring';
}

export async function buildBezel({ M, F }) {
  const group = new THREE.Group(), add = (g, m, name) => { const o = new THREE.Mesh(g, m); if (name) o.name = name; group.add(o); return o; };
  group.name = 'bezel';

  // The face: one flat ring with the letters cut out of it, and what stands inside an O or a P put back.
  const rim = octagon(D.faceCorners, { grow: -CHAMFER }), bore = circle(D.openR + 0.1, 220), text = lettering();
  const face = flats([{ outer: rim, holes: [bore, ...text.map(l => l.outer)] }, ...text.flatMap(l => l.holes.map(h => ({ outer: h, holes: [] })))], D.faceZ);
  // brushed in circles about the dial's middle [M] "circular hairline finish"
  const hairline = finishMaterial('grain', { color: 0xabb1b3, roughness: 0.3, anisotropy: 0.74, measures: [0.07, 0, 0, 0], relief: 0.07, tone: 0.2, glare: 0.4 });
  spread(hairline);
  add(face, hairline, 'face');

  // The engraving: leaning polished walls down to a pale, matt floor.
  const cut = text.map(l => ({ outer: insetPoly(l.outer, SLOPE), holes: l.holes.map(h => insetPoly(h, -SLOPE)) }));
  add(walls(text.flatMap((l, i) => [{ top: l.outer, floor: cut[i].outer }, ...l.holes.map((h, k) => ({ top: h, floor: cut[i].holes[k] }))]), D.faceZ - DEPTH, D.faceZ), F.steel, 'engraving walls');
  add(flats(cut, D.faceZ - DEPTH), new THREE.MeshPhysicalMaterial({ color: 0xe9eded, metalness: 0.55, roughness: 0.55, envMapIntensity: 1 }), 'engraving floor');

  // The polished edge and the mirror flank, which spreads a little on its way down and runs on under the skirt's top edge.
  const n = rim.length, prof = [[-CHAMFER, D.faceZ], [0, D.faceZ - CHAMFER]];
  const top = octagon(D.faceCorners), foot = octagon(D.ringCorners), under = 0.35;
  const ring = (rows, at) => gridGeo(rows, n, (i, j, o) => { const p = at(i, j); o[0] = p[0]; o[1] = p[1]; o[2] = p[2]; }, (i, j, o) => { o[0] = j / 9; o[1] = i / 9; }, { closedJ: true });
  add(ring(2, (i, j) => [...(i ? top : rim)[j], prof[i][1]]), F.steel, 'edge');
  const N = 10;
  add(ring(N + 1, (i, j) => { const t = i / N, s = t ** 1.7, z = D.faceZ - CHAMFER - t * (D.faceZ - CHAMFER - D.ringZ + under); return [top[j][0] + (foot[j][0] - top[j][0]) * s, top[j][1] + (foot[j][1] - top[j][1]) * s, z]; }), F.steel, 'flank');

  // (A lathe's profile faces up when it runs inward.)
  // The opening: a polished lip, the black ring, and the pale slope seen through the glass's edge down to the flange.
  const lip = 0.1, z = D.faceZ, r = D.openR;
  add(lathe([[[r + lip, z], [r, z - lip]], [[r, z - lip], [r, z - 1.5]]], { segs: 220 }), F.steel, 'lip');
  add(lathe([[[r + 0.02, D.glassTop - 0.12], [D.glassR - 0.02, D.glassTop - 0.12]], [[D.glassR - 0.02, D.glassTop - 0.12], [D.glassR - 0.02, D.glassUnder]]], { segs: 160 }), M.gasket, 'gasket');
  const slope = new THREE.MeshPhysicalMaterial({ color: 0x9fabb2, metalness: 0.25, roughness: 0.45 });   // stands for the glass's bright cut edge, so it is pale and not a mirror
  add(lathe([[[D.glassR, D.glassTop - 0.75], [D.flangeTopR - 0.02, D.flangeTopZ + 0.02]]], { segs: 220 }), slope, 'glass seat');

  // The glass: flat, with a cut edge; it only adds its reflections.
  const b = D.glassBevel, g1 = D.glassTop;
  const pane = lathe([[[D.glassR, g1 - 0.35], [D.glassR - b, g1]], [[D.glassR - b, g1], [(D.glassR - b) / 2, g1], [0, g1]]], { segs: 160 });
  add(pane, M.crystal, 'crystal').renderOrder = 6;
  add(lathe([[[D.glassR - 0.1, D.glassUnder], [D.glassR / 2, D.glassUnder], [0, D.glassUnder]]], { segs: 96 }), M.crystalInner, 'crystal inner').renderOrder = 5;
  return { group };
}
