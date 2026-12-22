// The sapphire that stands proud of the bezel, and the black gasket line round it. The same on every version of the watch.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';
import bezel from './bezel.js';

/** The part file for one size of the Datejust (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { D } = size;
  const { BEVEL_Z, toneAt } = size.part(bezel);

  // The crystal's rim on F, 0 to 255, every ten degrees from 3 o'clock toward 12.
  const RIM = size.own('crystal', 'RIM', [254, 199, 106, 104, 103, 103, 104, 104, 103, 100, 103, 104, 104, 103, 120, 254, 255, 255, 250, 140, 60, 24, 118, 193, 228, 248, 224, 205,
    211, 237, 225, 192, 165, 166, 201, 246]);
  // The clear wall inside it. On the 41 it is a faint veil with a black line toward 12; a size may give the wall's own tones instead, and has no line then.
  const WALL = size.own('crystal', 'WALL', null);

  // Its section on S: flat to glassFlatR, a quarter of an ellipse to glassEdgeR, upright, then a foot that spreads to glassR beside
  // the bezel. On F the foot's top is the opaque ring at r 16.36 to 16.55 with a dark hairline inside it; the round is clear.
  const RIM_R = size.own('crystal', 'RIM_R', 16.35), RIM_Z = size.own('crystal', 'RIM_Z', 8.06), HAIR = 0.035, LINE_R = size.own('crystal', 'LINE_R', 15.98);
  const dome = (n) => Array.from({ length: n + 1 }, (_, i) => {
    const t = Math.PI / 2 * i / n, a = D.glassEdgeR - D.glassFlatR, b = D.glassTop - D.glassEdgeZ;
    return [D.glassFlatR + a * Math.cos(t), D.glassEdgeZ + b * Math.sin(t)];
  });

  const domeZ = (r) => D.glassEdgeZ + (D.glassTop - D.glassEdgeZ) * Math.sqrt(Math.max(0, 1 - ((r - D.glassFlatR) / (D.glassEdgeR - D.glassFlatR)) ** 2));

  /** The edge as a tint laid over what is behind it: each corner carries its light and how much it covers. */
  function edgeMaterial() {
    return new THREE.ShaderMaterial({
      name: 'crystal edge',
      uniforms: { lamp: { value: new THREE.Color(1, 1, 1) } },
      vertexShader: `attribute vec2 tone; varying vec2 vT; varying vec3 vN; varying vec3 vV;
      void main() { vec4 mv = modelViewMatrix * vec4( position, 1.0 ); vT = tone; vN = normalMatrix * normal; vV = - mv.xyz; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform vec3 lamp; varying vec2 vT; varying vec3 vN; varying vec3 vV;
      void main() {
        float f = 1.0 - abs( dot( normalize( vN ), normalize( vV ) ) );
        float a = vT.y * ( gl_FrontFacing ? 1.0 : 0.4 );
        gl_FragColor = vec4( vT.x * vec3( 0.985, 1.0, 1.0 ) * lamp * lamp * lamp, min( 1.0, a + ( 1.0 - a ) * 0.3 * f * f * f ) );
        #include <colorspace_fragment>
      }`,
      transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    });
  }

  /** rows of [r, z, light, cover], the last two a number or a function of the angle in degrees, turned as one smooth face. */
  function toned(rows, segs = 240) {
    const g = lathe([rows.map(([r, z]) => [r, z])], { segs }), t = [];
    const at = (v, j) => typeof v === 'function' ? v(360 * j / segs) : v;
    for (const [, , light, cover] of rows) for (let j = 0; j <= segs; j++) t.push(at(light, j), at(cover, j));
    g.setAttribute('tone', new THREE.Float32BufferAttribute(t, 2));
    return g;
  }

  function crystal(M) {
    const R = D.glassR, E = D.glassEdgeR, under = 0.02;
    const face = M.crystal.clone(), inner = M.crystalInner.clone();
    face.specularIntensity = 0.03; inner.specularIntensity = 0.006;   // no veil over the white dial
    const shell = lathe([
      [[R, D.glassUnder], [R, RIM_Z]], [[R, RIM_Z], [RIM_R, RIM_Z + 0.03]], [[RIM_R, RIM_Z + 0.03], [E + 0.05, RIM_Z + 0.12], [E, RIM_Z + 0.2], ...dome(12)],
      [[D.glassFlatR, D.glassTop], [0.2, D.glassTop], [0, D.glassTop]],
    ], { segs: 240 });
    const floor = lathe([[[0, D.glassUnder], [0.2, D.glassUnder], [R - 0.03, D.glassUnder]]], { segs: 160 });
    const rim = (deg) => toneAt(RIM, deg), pale = WALL ? (deg) => toneAt(WALL, deg) : 0.62, veil = (thin, wall) => (WALL ? wall : thin);
    // Under the round, toward 12, F shows a black line at LINE_R with grey inside it: the top of the engraved ring, seen bent.
    // It is there from 60 to 120 degrees and faint elsewhere.
    const top = (deg) => WALL ? 0 : 1 - THREE.MathUtils.smoothstep(Math.abs(deg - 90), 24, 40), line = (deg) => WALL ? 0 : 0.15 + 0.75 * top(deg), inside = (deg) => 0.5 * top(deg);
    const edgeAt = (r, light, cover) => [r - under, domeZ(r) - under, light, cover];
    const edge = merge([
      toned([[R - under, D.glassUnder + 0.05, 0.3, 0.3], [R - under, RIM_Z - under, 0.3, 0.3]]),
      toned([[R - under, RIM_Z - under, rim, 0.92], [RIM_R, RIM_Z + 0.03 - under, rim, 0.92]]),
      toned([[RIM_R, RIM_Z + 0.03 - under, 0.03, 0.6], [RIM_R - HAIR, RIM_Z + 0.045 - under, 0.03, 0.6]]),
      toned([[RIM_R - HAIR, RIM_Z + 0.045 - under, pale, veil(0.25, 0.8)], [E + 0.03, RIM_Z + 0.1, pale, veil(0.3, 0.75)], [E - under, RIM_Z + 0.2, pale, veil(0.3, 0.7)], edgeAt(E - 0.03, pale, veil(0.28, 0.7)), edgeAt(LINE_R, pale, veil(0.26, 0.65))]),
      toned([edgeAt(LINE_R, 0, line), edgeAt(LINE_R - 0.045, 0, line)]),
      toned([edgeAt(LINE_R - 0.045, 0.17, inside), edgeAt(LINE_R - 0.26, 0.17, inside), edgeAt(LINE_R - 0.36, 0.17, 0)]),
      toned([...(WALL ? [edgeAt(LINE_R, pale, 0.65)] : []), edgeAt(LINE_R - 0.045, pale, veil(0.2, 0.65)), edgeAt(LINE_R - 0.28, pale, veil(0.12, 0.5)), edgeAt(LINE_R - 0.58, pale, veil(0.04, 0.08)), edgeAt(D.glassFlatR + 0.02, pale, 0)]),
    ]);
    const g = new THREE.Group();
    g.name = 'crystal';
    const add = (geo, mat, name, order) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.renderOrder = order; g.add(m); };
    add(edge, edgeMaterial(), 'crystal edge', 18);
    add(floor, inner, 'crystal underside', 19);
    add(shell, face, 'crystal', 20);
    return g;
  }

  async function buildCrystal({ M }) {
    const group = new THREE.Group();
    // Black, between the bevel's foot and the crystal, and down past the ledge, so no steel shows outside that.
    const top = BEVEL_Z - 0.03, r = D.glassR + 0.012;
    const gasket = new THREE.Mesh(lathe([[[D.bezelInnerR + 0.08, top], [r, top]], [[r, top], [r, D.ledgeZ - 0.2]]], { segs: 240 }), M.gasket);
    gasket.name = 'gasket';
    group.add(gasket, crystal(M));
    return { group };
  }

  return { buildCrystal };
};
