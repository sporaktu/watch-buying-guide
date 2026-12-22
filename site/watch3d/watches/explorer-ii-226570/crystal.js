// The flat sapphire and the Cyclops on it, for bezel.js. The kit's glass only adds its reflections to what lies under it.
// Over a white dial that is nearly invisible, so the edges, and only the edges, also carry a faint grey body: it draws
// the outline of the sapphire and of the lens and never lies over the date.
import * as THREE from '../../vendor/three.module.js';
import { TAU, lathe, gridGeo, merge } from '../../kit/geo.js';
import { D } from './dims.js';

// How much of the studio each skin sends back. The flat top is kept weak: at a glancing angle a strong one lays a pale panel
// over the whole dial and wipes out the print under a lamp.
const TOP = 0.07, UNDER = 0.02, EDGE = 0.42, DOME = 0.08;
const VEIL = 0.02, GLINT = 0.6;   // the most a flat face and an edge may add, as light (1 is white)

/** Glass body for edges: a tint blended over what is behind, `floor` face on and up to floor + gain where it turns away. */
function body(floor, gain, tint = 0x75787b) {
  return new THREE.ShaderMaterial({
    name: 'crystal edge body',
    uniforms: { tint: { value: new THREE.Color(tint) }, floor: { value: floor }, gain: { value: gain } },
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

// ---- the lens in plan: straight sides toward 12 and 6, bowed ends --------------------------------------------------------
// NOT IN DIMS: read on the maker's front picture: the straight sides are 4.45 long, the ground edge 0.16 to 0.2 wide, the
// corners small and soft. No picture shows the dome or the edge in section: FALL and DROP are estimates.
const CORNER = 0.22;     // the soft corner where a bowed end meets a straight side
const STRAIGHT = 2.2;    // half the straight side
const BEVEL = 0.16;      // the ground edge, seen from the front
const FALL = 0.36, DROP = 0.11;   // how far the dome falls from its middle to the far ends, and the ground edge below that
const SAG = D.lensHalfX - STRAIGHT, BOW = (D.lensHalfY ** 2 + SAG ** 2) / (2 * SAG), BOWX = D.lensHalfX - BOW;
const RD = D.lensHalfX ** 2 / (2 * FALL), dome = (x, y) => D.glassTop + D.lensRise - (x * x + y * y) / (2 * RD);
/** The height of the dome's rim, where it meets the ground edge: halfway between its lowest and highest points. */
export const RIM_Z = (dome(D.lensHalfX - BEVEL, 0) + dome(0, D.lensHalfY - BEVEL)) / 2;
/**
 * For a shader: does the line from the eye e to the point p, both in the watch's own axes, pass through the dome? The ground
 * edge does not count: there the eye looks past the lens. `more` widens the outline a little.
 */
export const IN_LENS = `
float lensOutside(vec2 q) {
  vec2 d = vec2(length(vec2(abs(q.x) - ${BOWX.toFixed(5)}, q.y)) - ${BOW.toFixed(5)}, abs(q.y) - ${D.lensHalfY.toFixed(5)}) + ${CORNER.toFixed(5)};
  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)) - ${CORNER.toFixed(5)};
}
bool inLens(vec3 p, vec3 e, float more) {
  if (e.z < ${(RIM_Z + 0.01).toFixed(5)}) return false;
  vec3 q = e + (p - e) * (e.z - ${RIM_Z.toFixed(5)}) / max(e.z - p.z, 0.001);
  return lensOutside(q.xy - vec2(${D.lensX.toFixed(5)}, 0.0)) < more - ${BEVEL.toFixed(5)};
}
`;

/** How far (x, y), from the middle of the lens, lies outside its outline; negative inside. */
function outside(x, y) {
  const p = Math.hypot(Math.abs(x) - BOWX, y) - BOW + CORNER, q = Math.abs(y) - D.lensHalfY + CORNER;
  return Math.min(Math.max(p, q), 0) + Math.hypot(Math.max(p, 0), Math.max(q, 0)) - CORNER;
}

/** The outline moved in by `inset`, n points, anticlockwise, closer together where the corners are. */
function outline(inset, n) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = TAU * i / n, c = Math.cos(a), s = Math.sin(a);
    let lo = 0, hi = 6;
    for (let k = 0; k < 32; k++) { const r = (lo + hi) / 2; if (outside(r * c, r * s) < -inset) lo = r; else hi = r; }
    pts.push([lo * c, lo * s]);
  }
  return pts;
}

/** `neutral` is bezel.js's own: it takes the tint out of a material's reflections and holds them down. */
export function buildCrystal({ M, neutral }) {
  const group = new THREE.Group();
  group.name = 'crystal';
  const skin = (geo, mat, name, order) => {
    const m = new THREE.Mesh(geo, mat);
    m.name = name; m.castShadow = m.receiveShadow = false; m.renderOrder = order;
    group.add(m);
  };
  // `most` is the brightest a skin may add to what lies under it; the lamps themselves are kept out of the flat faces
  const glass = (name, strength, most, lamps) => {
    const m = neutral(M.crystal.clone(), lamps, most);
    m.name = name; m.specularIntensity = strength; m.specularColor.setRGB(1, 1, 1);
    return m;
  };

  // ---- the sapphire
  const R = D.glassR, Z = D.glassTop, c = D.glassChamfer;
  const under = neutral(M.crystalInner.clone(), 0, VEIL);
  under.name = 'crystal underside'; under.specularIntensity = UNDER;
  const lip = 0.03;   // NOT IN DIMS, estimate: the chamfer's own two edges are eased, so each draws a hairline of light
  const edge = [
    [[R, D.glassUnder], [R, Z - c - lip]],
    [[R, Z - c - lip], [R - lip * 0.4, Z - c]],
    [[R - lip * 0.4, Z - c], [R - c + lip * 0.4, Z - lip * 0.4]],
    [[R - c + lip * 0.4, Z - lip * 0.4], [R - c - lip, Z]],
  ];
  skin(lathe([[[R - c - lip, Z], [R - c - 0.4, Z], [0.2, Z], [0, Z]]], { segs: 192 }), glass('crystal top', TOP, VEIL, 0.008), 'crystal top', 20);
  skin(lathe([[[0, D.glassUnder], [0.2, D.glassUnder], [R - 0.3, D.glassUnder], [R - 0.02, D.glassUnder]]], { segs: 128 }), under, 'crystal underside', 19);
  skin(lathe(edge, { segs: 256 }), glass('crystal edge', EDGE, GLINT, 0.6), 'crystal edge', 20);
  skin(lathe(edge, { segs: 256 }), body(0.1, 0.32), 'crystal edge body', 18);

  // ---- the Cyclops: a slice of a dome with a ground bevel and an upright wall, standing on the sapphire
  const N = 192, wall = outline(0, N), rim = outline(BEVEL, N), line = outline(BEVEL + 0.035, N);
  const put = (o, x, y, z) => { o[0] = D.lensX + x; o[1] = y; o[2] = z; };
  const uv = (i, j, o) => { o[0] = i / N; o[1] = j; };
  const opt = { closedI: true, flip: true };
  const foot = (i) => dome(...rim[i]) - DROP;    // where the bevel ends and the wall begins
  const top = gridGeo(N, 13, (i, j, o) => { const x = rim[i][0] * j / 12, y = rim[i][1] * j / 12; put(o, x, y, dome(x, y)); }, uv, opt);
  // the grid's rows meet in a point at the middle: give that point the dome's own normal
  for (let k = 0, p = top.attributes.position, n = top.attributes.normal; k < p.count; k++) if (Math.hypot(p.getX(k) - D.lensX, p.getY(k)) < 1e-6) n.setXYZ(k, 0, 0, 1);
  const bevel = gridGeo(N, 4, (i, j, o) => {
    const t = j / 3, x = rim[i][0] + (wall[i][0] - rim[i][0]) * t, y = rim[i][1] + (wall[i][1] - rim[i][1]) * t;
    put(o, x, y, dome(...rim[i]) - DROP * t * t);
  }, uv, opt);
  const side = gridGeo(N, 2, (i, j, o) => put(o, ...wall[i], j ? Z - 0.01 : foot(i)), uv, opt);
  // two thin grey lines, inside and outside the bright bevel, as the maker's picture draws the ground edge
  const lip2 = outline(0.03, N);
  const hair = merge([gridGeo(N, 2, (i, j, o) => { const [x, y] = j ? rim[i] : line[i]; put(o, x, y, dome(x, y) + 0.004); }, uv, opt),
    gridGeo(N, 2, (i, j, o) => { const [x, y] = j ? wall[i] : lip2[i]; put(o, x, y, foot(i) + (j ? 0.004 : 0.03)); }, uv, opt)]);
  skin(top, glass('crystal lens, dome', DOME, VEIL, 0.008), 'crystal lens, dome', 22);
  skin(bevel, glass('crystal lens, bevel', EDGE, GLINT, 0.6), 'crystal lens, bevel', 22);
  skin(side, glass('crystal lens, wall', 0.3, GLINT, 0.4), 'crystal lens, wall', 22);
  skin(bevel, body(0.1, 0.4), 'crystal lens, bevel body', 21);
  skin(side, body(0.17, 0.34), 'crystal lens, wall body', 21);
  skin(hair, body(0.5, 0.2, 0x505357), 'crystal lens, rim lines', 23);

  // ---- the soft grey the thick lens throws on the white dial round it, never inside its outline
  // nor where the dial is seen through it (lens.js)
  const at = new THREE.Vector3(D.lensX - 0.2, -0.2, D.dialZ + 0.03);
  const shade = new THREE.ShaderMaterial({
    name: 'crystal lens shade', transparent: true, depthWrite: false, toneMapped: false,
    uniforms: { at: { value: at } },
    vertexShader: `uniform vec3 at; varying vec2 p; varying vec3 onDial; varying vec3 eye;
      void main() {
        p = position.xy; onDial = position + at; eye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz + at;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `varying vec2 p; varying vec3 onDial; varying vec3 eye;
      ${IN_LENS}
      void main() {
        if (inLens(onDial, eye, 0.0)) discard;
        float away = lensOutside(p + vec2(0.0, 0.35)), k = 1.0 - smoothstep(0.0, 1.1, max(away, 0.0));
        gl_FragColor = vec4(vec3(0.0), 0.05 * k * k * smoothstep(-0.55, 0.45, lensOutside(p)));
        #include <colorspace_fragment>
      }`,
  });
  const patch = new THREE.PlaneGeometry(2 * D.lensHalfX + 2.6, 2 * D.lensHalfY + 3.4);
  skin(patch, shade, 'crystal lens shade', 1);
  group.children[group.children.length - 1].position.copy(at);
  return { group };
}
