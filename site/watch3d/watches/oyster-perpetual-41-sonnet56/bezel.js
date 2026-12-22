// Domed mirror bezel, engraved rehaut, gasket and sapphire crystal of the Oyster Perpetual 41 (124300).
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, gridGeo, lathe } from '../../kit/geo.js';
import { brightSteel } from './finish.js';
import { tentSteel } from './tent.js';
import { D } from './dims.js';
import { drawCoronet } from './coronet.js';

// NOT IN DIMS: lower edge of the dome (where it is widest) stands this far above bezelZ0, on a small round.
const FOOT_ROUND = 0.1;
// NOT IN DIMS: radius of the round between the dome's top and its inner wall.
const LIP_ROUND = 0.18;
// NOT IN DIMS: the dome's underside sits on the case seat inside this radius and reaches this far down into it.
const SEAT_IN = D.seatR - 0.1, SEAT_SINK = 0.25;
const SEGS = 240;

// NOT IN DIMS: rehaut lettering, from the polar unwrap of mono_2020_124300_6.jpg (letter pitch 5.9 deg at 12).
// 61 places: the coronet at 12, then ROLEX twelve times; the seam at 6 falls between two letters.
const PLACES = 61;
const CAP = 0.82;        // NOT IN DIMS: letter height along the cone
const LETTER_W = 0.58;   // NOT IN DIMS: letter width
const STROKE = 0.05;     // NOT IN DIMS: width of the engraved stroke
const CORONET_W = 0.78;  // NOT IN DIMS: coronet width at 12

// NOT IN DIMS: the zone between the rehaut's top and the bezel, seen through the crystal edge (mono_2020_124300_6):
// a mid-grey band r 16.5-16.8, a pale steel lip, a dark hairline at r 17.2-17.45.
const GASKET_OUT = 16.78, SLIT_IN = 17.18;

function part(geo, mat, name, { cast = false, receive = false, order = 0 } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = cast;
  m.receiveShadow = receive;
  m.renderOrder = order;
  return m;
}

/** Body of revolution from rows [r, z, nr, nz] with their own normals, listed anticlockwise in (r, z). */
function turned(rows, segs = SEGS) {
  const g = gridGeo(rows.length, segs, (i, j, out) => {
    const a = TAU * j / segs;
    out[0] = rows[i][0] * Math.cos(a); out[1] = rows[i][0] * Math.sin(a); out[2] = rows[i][1];
  }, null, { closedJ: true, flip: true });
  const N = g.attributes.normal;
  for (let i = 0; i < rows.length; i++) {
    for (let j = 0; j <= segs; j++) {
      const a = TAU * j / segs;
      N.setXYZ(i * (segs + 1) + j, rows[i][2] * Math.cos(a), rows[i][2] * Math.sin(a), rows[i][3]);
    }
  }
  return g;
}

/** The dome's section, outer foot to inner wall: a quarter ellipse, flat at the crest, upright at the rim. */
function domeSection() {
  const rows = [];
  const arcRows = (cr, cz, rad, a0, a1, n) => {
    for (let k = 0; k <= n; k++) {
      const a = (a0 + (a1 - a0) * k / n) * DEG;
      rows.push([cr + rad * Math.cos(a), cz + rad * Math.sin(a), Math.cos(a), Math.sin(a)]);
    }
  };
  const zs = D.bezelZ0 + FOOT_ROUND;
  arcRows(D.bezelR - FOOT_ROUND, zs, FOOT_ROUND, -90, 0, 4);
  const a = D.bezelR - D.bezelCrestR, h = D.bezelTop - zs;
  const N = 30;
  for (let k = 1; k <= N; k++) {
    const t = Math.PI / 2 * (1 - k / N);
    const nr = Math.sin(t) / a, nz = Math.cos(t) / h, l = Math.hypot(nr, nz);
    rows.push([D.bezelCrestR + a * Math.sin(t), zs + h * Math.cos(t), nr / l, nz / l]);
  }
  arcRows(D.bezelInnerR + LIP_ROUND, D.bezelTop - LIP_ROUND, LIP_ROUND, 90, 180, 6);
  rows.push([D.bezelInnerR, D.gasketZ - 0.25, -1, 0]);
  return rows;
}

function bezelRing(M, tent) {
  const g = new THREE.Group();
  g.add(part(turned(domeSection()), tentSteel(M, 'bezelSteel', tent), 'bezelDome', { cast: true, receive: false }));
  // underside: closes the ring and drops a spigot into the case so no slit shows
  g.add(part(lathe([
    [[SEAT_IN, D.bezelZ0 - SEAT_SINK], [SEAT_IN, D.bezelZ0]],
    [[SEAT_IN, D.bezelZ0], [D.bezelR - FOOT_ROUND, D.bezelZ0]],
  ], { segs: 120 }), M.polished, 'bezelFoot'));
  return g;
}

// ---------------------------------------------------------------- rehaut

const W = LETTER_W / 2, H = CAP / 2;
/** Slab-serif letters as strokes about their centre, mm, +y up. */
function glyph(x, ch) {
  const line = (...p) => { x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); };
  const serif = (cx, cy, half = 0.14) => line(cx - half, cy, cx + half, cy);
  const t = H - STROKE / 2, s = W - STROKE / 2;
  x.beginPath();
  if (ch === 'R') {
    const l = -s + 0.08;
    line(l, -t, l, t);
    x.moveTo(l - 0.12, t); x.lineTo(0.08, t);
    x.bezierCurveTo(s + 0.08, t, s + 0.08, 0, 0.08, 0); x.lineTo(l, 0);
    line(0.02, 0, s - 0.04, -t);
    serif(l, -t); serif(s - 0.04, -t);
  } else if (ch === 'O') {
    x.ellipse(0, 0, s, t, 0, 0, TAU);
  } else if (ch === 'L') {
    const l = -s + 0.1;
    line(l, t, l, -t); line(l - 0.14, -t, s, -t, s, -t + 0.3); serif(l, t, 0.17);
  } else if (ch === 'E') {
    const l = -s + 0.1;
    line(l, -t, l, t);
    line(l - 0.13, t, s - 0.02, t, s - 0.02, t - 0.26);
    line(l - 0.13, -t, s, -t, s, -t + 0.28);
    line(l, 0, 0.13, 0); line(0.13, -0.17, 0.13, 0.17);
  } else if (ch === 'X') {
    line(-s + 0.04, t, s - 0.04, -t); line(-s + 0.04, -t, s - 0.04, t);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) serif(sx * (s - 0.04), sy * t, 0.13);
  }
  x.stroke();
}

/** The engraving mask drawn as one strip: u clockwise from 6 o'clock (12 in the middle), top = crystal end. */
function strip(width, height, slant, circ, ground, ink) {
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  const x = c.getContext('2d', { willReadFrequently: true });   // kept in main memory: see the note in rehaut()
  x.fillStyle = ground; x.fillRect(0, 0, width, height);
  x.fillStyle = x.strokeStyle = ink;
  const kx = width / circ, ky = height / slant;
  for (let i = -30; i <= 30; i++) {
    const cx = width * (0.5 + i / PLACES), cy = height * 0.5;
    if (i === 0) { drawCoronet(x, cx, cy, CORONET_W * kx); continue; }
    x.save();
    x.translate(cx, cy);
    x.scale(kx, -ky);
    x.lineWidth = STROKE; x.lineCap = 'butt'; x.lineJoin = 'miter';
    // ROLEX runs clockwise from the coronet on both sides of it: the letter before the coronet is an X
    glyph(x, 'ROLEX'[(((i > 0 ? i - 1 : i) % 5) + 5) % 5]);
    x.restore();
  }
  return c;
}

function rehaut(M, renderer) {
  const slant = Math.hypot(D.rehautR - D.dialR, D.rehautZ - D.dialZ);
  const circ = TAU * (D.rehautR + D.dialR) / 2;
  const below = 0.2; // NOT IN DIMS: carried on under the dial's edge
  const dr = (D.rehautR - D.dialR) / (D.rehautZ - D.dialZ);
  const z0 = D.dialZ - below, z1 = D.rehautZ;
  const segs = 300;
  const geo = gridGeo(2, segs, (i, j, out) => {
    // i 0 = top, 1 = bottom; j runs clockwise from 6 o'clock
    const z = i ? z0 : z1, r = D.dialR + dr * (z - D.dialZ);
    const a = Math.PI + TAU * j / segs;
    out[0] = r * Math.sin(a); out[1] = r * Math.cos(a); out[2] = z;
  }, (i, j, out) => { out[0] = j / segs; out[1] = i ? -below / (D.rehautZ - D.dialZ) : 1; }, { closedJ: true });
  // NOT IN DIMS: shading normals stand 9 deg off the dial's axis. The true cone (17 deg from upright) would
  // mirror the back of the studio and read black head on; the real one is lit pale by the dial and the crystal.
  const N = geo.attributes.normal, P = geo.attributes.position;
  const tilt = 9 * DEG;
  for (let i = 0; i < N.count; i++) {
    const x = P.getX(i), y = P.getY(i), l = Math.hypot(x, y);
    N.setXYZ(i, -Math.sin(tilt) * x / l, -Math.sin(tilt) * y / l, Math.cos(tilt));
  }
  // the winding must face the axis: turn the triangles if gridGeo laid them outward
  const idx = geo.index.array;
  const va = new THREE.Vector3().fromBufferAttribute(P, idx[0]);
  const e1 = new THREE.Vector3().fromBufferAttribute(P, idx[1]).sub(va);
  const e2 = new THREE.Vector3().fromBufferAttribute(P, idx[2]).sub(va);
  if (e1.cross(e2).dot(va.setZ(0)) > 0) {
    for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
  }

  // The lettering canvases are kept in main memory (willReadFrequently in strip()). Drawn on the graphics card,
  // about one first frame in three showed no rehaut at all in headless Chrome, which left a hole in the share
  // preview. Cause not pinned down; with this, 16 first frames out of 16 had it.
  const aniso = renderer?.capabilities.getMaxAnisotropy() ?? 8;
  const tex = (ground, ink, colour) => {
    const t = new THREE.CanvasTexture(strip(8192, 160, slant, circ, ground, ink));
    if (colour) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.anisotropy = aniso;
    return t;
  };
  const mat = brightSteel(M, 'rehautSteel', 1.55);
  mat.map = tex('#eceef0', '#e0e3e6', true);        // polished ground; the cut letters are a frosted steel, barely darker
  mat.roughness = 1;
  mat.roughnessMap = tex('rgb(0,52,0)', 'rgb(0,66,0)'); // ground 0.2, frosted letters 0.26
  mat.bumpMap = tex('#ffffff', '#000000');          // letters cut in
  mat.bumpScale = 0.22;               // a shallow cut: it shows where the light catches it, hardly from the front
  return part(geo, mat, 'rehaut');
}

// ---------------------------------------------------------------- gasket, lip

/** Flat ring facing +Z. */
const ring = (r0, r1, z, segs = 160) => turned([[r1, z, 0, 1], [r0, z, 0, 1]], segs);

function gasket(M) {
  const g = new THREE.Group();
  // NOT IN DIMS: grey band colour and roughness, the lip's section, and the small radial and height offsets
  const grey = M.polished.clone();
  grey.color.setHex(0xc9cdd1);
  grey.roughness = 0.28;
  const shade = M.polished.clone();
  shade.color.setHex(0x5a6066);
  shade.roughness = 0.3;
  const z = D.gasketZ;
  // hairline of shadow at the top of the rehaut
  g.add(part(turned([[D.rehautR + 0.06, z, 0, 1], [D.rehautR - 0.01, D.rehautZ - 0.02, -0.7, 0.714]], 160), shade, 'gasketLine'));
  g.add(part(ring(D.rehautR + 0.05, GASKET_OUT, z), grey, 'gasket'));
  g.add(part(turned([[SLIT_IN, z + 0.04, 0, 1], [GASKET_OUT + 0.06, z + 0.09, -0.2, 0.98], [GASKET_OUT, z, -0.7, 0.714]], 160),
    M.polished, 'gasketLip'));
  g.add(part(ring(SLIT_IN - 0.02, D.bezelInnerR + 0.05, z + 0.06), shade, 'gasketSlit'));
  return g;
}

// ---------------------------------------------------------------- crystal

/** A faint milky body so the standing edge of the crystal shows against a pale page. */
function glassBody() {
  return new THREE.ShaderMaterial({
    uniforms: { tint: { value: new THREE.Color(0x989a9b) } },
    vertexShader: `varying vec3 n, v;
      void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalMatrix * normal; v = -p.xyz;
        gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform vec3 tint; varying vec3 n, v;
      void main() { float f = 1.0 - abs(dot(normalize(n), normalize(v)));
        gl_FragColor = vec4(tint, 0.08 + 0.22 * f * f);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  });
}

function crystal(M) {
  const g = new THREE.Group();
  g.name = 'crystal';
  const R = D.glassR, T = D.glassTop, c = D.glassChamfer, U = D.glassUnder;
  // NOT IN DIMS: the three reflection strengths, the edge's tint and opacity
  // low reflection on the flat faces so the dial stays crisp; the chamfer's is lower still, or it lays a bright
  // green arc on the dial at the edge of the glass (0.05 still showed one in the front three-quarter view)
  M.crystal.specularIntensity = 0.012;       // higher, and its reflection pales the whole dial from the 6 o'clock side
  M.crystalInner.specularIntensity = 0.008;
  const glint = M.crystal.clone();
  glint.specularIntensity = 0.008;
  g.add(part(lathe([[[R, U], [R, T - c]], [[R - c, T], [0, T]]], { segs: 180 }), M.crystal, 'crystalTop', { order: 20 }));
  g.add(part(lathe([[[R, T - c], [R - c, T]]], { segs: 180 }), glint, 'crystalChamfer', { order: 21 }));
  g.add(part(lathe([[[0, U], [R - 0.02, U]]], { segs: 120 }), M.crystalInner, 'crystalUnder', { order: 19 }));
  // the edge below the chamfer, sunk into the gasket
  g.add(part(lathe([[[R - 0.03, D.gasketZ - 0.05], [R - 0.03, T - c]], [[R - 0.03, T - c], [R - c, T - 0.03]]], { segs: 180 }),
    glassBody(), 'crystalEdge', { order: 18 }));
  return g;
}

export async function buildBezel({ M, renderer, report, tent }) {
  const group = new THREE.Group();
  group.name = 'bezel';
  group.add(bezelRing(M, tent), rehaut(M, renderer), gasket(M), crystal(M));
  if (report && !(D.gasketZ < D.glassUnder && D.rehautZ < D.gasketZ)) {
    report.warnings.push('bezel: gasket is not between the rehaut and the crystal');
  }
  return { group };
}
