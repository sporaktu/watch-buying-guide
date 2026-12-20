// Folding Oysterclasp with 5 mm Easylink comfort extension link for the Rolex Oyster Perpetual 41 (ref. 124300-0005).
// NO Oysterlock flip-lock safety catch! ONE rigid body across the bracelet loop seam at z = L.seam[1] (-44.44),
// from the 6 o'clock half's last screw (y = -BAND.head) to the 12 o'clock half's (y = +BAND.head).
//
// Outer geometry (built facing +Z (`o`), then rotated Math.PI around Y and translated to (0, 0, pin[1])):
//   Note: rotating half a turn about Y flips X, so clasp +x is watch 9 o'clock (-X), clasp -x is watch 3 o'clock (+X).
//   - Main brushed curved cover (17.6 mm wide, ~0.7 mm overhang per side over entering 16.2 mm links) with subtle
//     longitudinal stepped creases framing a slightly raised centre band matching the centre link row (~8.4 mm).
//   - Sleek thin polished vertical outer side walls (~2.45 mm tall, bowed subtly outward so studio reflections band)
//     with crisp chamfered top edges and gently arched longitudinal profile.
//   - Convex curved front lip on the cover (at the 6 o'clock end, y < 0) meeting a matching concave crescent recess
//     on the flush brushed end-cap / latch block across a crisp thin dark seam gap.
//   - Raised embossed 5-point Rolex coronet (M.polished) seated on the brushed centre band just behind the crescent
//     lip (specific to 124300, unlike 2025 CNC-etched clasps). Orientation matches bucherer_124300_0005_bracelet.png,
//     ablogtowatch_124300_clasp_closed.jpg & fratello_op_134300_126000_underside_clasp.jpg: the 5 prongs/balls fan
//     toward the crescent seam / end cap (6 o'clock, y < 0) and the oval base points down the long cover (12 o'clock).
//   - Outer-row knuckles at both ends holding the terminal screws: slotted heads on 3 o'clock flank (-x in clasp frame),
//     plain stub ends on 9 o'clock flank (+x in clasp frame).
//
// Inner / wrist side (ALL ESTIMATES, blades left plain — no invented reference/serial/clasp codes!):
//   - Folding middle blade & inner blade (M.satin) with three-knuckle hinges (M.polished).
//   - Easylink 5 mm fold-out side arms & ball-headed pin peeking beside the 12 o'clock knuckles.
//   - Three recessed micro-adjust spring-bar pin holes along each inner cover wall near the 12 o'clock end.
//   - Thin bridge plates under the entering centre bars at both ends.
import * as THREE from '../../vendor/three.module.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { BRUSH_TILE, arc, extrude, roundPoly, bevelPlate, insetPoly, gridGeo } from '../../kit/geo.js';
import { BAND, rowsAt, barsOf, solveBand } from './band.js';
import { coronetShapes, coronetAperture } from './coronet.js';

/** Clasp dimensions (mm). Pin-to-pin span and link rows come from band.js. */
export const CLASP = {
  width: 17.6,             // NOT IN DIMS: [E]/[R] overall Oysterclasp cover width (1.4 wider than 16.2 mm links)
  coverY1: 13.55,          // NOT IN DIMS: [E] 12 o'clock end of cover, stops just short of entering centre bar tip
  seamEdgeY: -8.40,        // NOT IN DIMS: [R] crescent seam at outer wall edges (ablogtowatch_124300_clasp_closed)
  crescentDepth: 1.35,     // NOT IN DIMS: [R] convex arch projection of cover front lip toward 6 o'clock (to -9.75)
  seamGap: 0.28,           // NOT IN DIMS: [E] crisp dark gap between cover crescent lip and end-cap concave edge
  capY0: -13.60,           // NOT IN DIMS: [E] 6 o'clock end of brushed latch/end-cap block (stops short of centre bar)
  capInset: 0.14,          // NOT IN DIMS: [E] end cap sits slightly narrower per side for natural shadow step

  // Outer heights (outward `o` from pin line) — sleek thin OP Oysterclasp profile (hodinkee profile photo).
  face: 1.92,              // NOT IN DIMS: [E] brushed outer wing strips (links top out at BAND.thicknessUp = 1.6)
  bandStep: 0.09,          // NOT IN DIMS: [R] subtle raised height of centre band (matches ablogtowatch closed clasp)
  bandHalf: 4.22,          // NOT IN DIMS: [R] half width of centre band (8.44 wide, matching centre row 8.34)
  creaseHalf: 0.16,        // NOT IN DIMS: [E] softer angled step bevel framing the centre band
  coverUnder: 1.25,        // NOT IN DIMS: [E] inner floor of the cover channel
  capUnder: 1.30,          // NOT IN DIMS: [E] inner floor of the end-cap block
  lip: -0.58,              // NOT IN DIMS: [E] lower edge of outer polished walls (~2.50 mm tall)
  wall: 0.72,              // NOT IN DIMS: [E] outer wall thickness (sits cleanly outside entering 16.2 mm links)
  bulge: 0.14,             // NOT IN DIMS: [E] gentle outward bow on polished walls so reflections band cleanly
  chamfer: 0.26,           // NOT IN DIMS: [E] crisp polished chamfer along outer long edges
  bow: 0.26,               // NOT IN DIMS: [E] gentle longitudinal arch across cover & end cap
  bowSpan: 15.6,           // NOT IN DIMS: [E] arch smoothly reaches zero near the pin knuckles

  // Raised embossed 5-point Rolex coronet on cover just behind curved crescent lip (specific to ref. 124300).
  coronet: 4.35,           // NOT IN DIMS: [R] coronet height (~4.2 wide across balls on 8.44 mm centre band)
  coronetY: -6.15,         // NOT IN DIMS: [R] balls reach -8.33 (~1.42 behind crescent lip -9.75); base at -3.98
  relief: 0.34,            // NOT IN DIMS: [E] embossed relief height above brushed centre band
  embolden: 0.13,          // NOT IN DIMS: [E] thicken slim dial coronet prongs for crisp stamped clasp relief

  // Outer-row knuckles at both ends holding the terminal screws at y = +-BAND.head.
  padTop: BAND.thicknessUp, // [E] matches link top height cleanly
  padUnder: -1.70,          // NOT IN DIMS: [E] bites into wrist-side bridge plates
  padClear: 0.30,           // NOT IN DIMS: [E] clearance from last link's outer bar end
  pinR: 0.45,               // NOT IN DIMS: [E] terminal screw shaft radius

  // Inner / wrist-side folding mechanism (ALL ESTIMATES; left plain with NO invented codes).
  blade1: { y0: -11.9, y1: 12.6, o0: -0.72, o1: -0.08, w: 9.6 },   // middle blade
  blade2: { y0: -11.9, y1: 12.2, o0: -1.96, o1: -1.26, w: 11.2 },  // inner blade against wrist
  plate: [-2.00, -1.64],                                            // thin bridge & Easylink plates
  plateEnd: 16.55,                                                  // stops short of centre bar dip
  microY: [1.8, 4.8, 7.8],                                          // 3 micro-adjust spring-bar dimples
  maxWrist: BAND.thicknessDown + 0.55,                              // brief: <= BAND.thicknessDown + 0.55 (2.15)
};

const C = CLASP;
const PIN = BAND.head;
const HW = C.width / 2;
const XI = HW - C.wall;
const Q = Math.PI / 2;
const BAND_TOP = C.face + C.bandStep;

/** Longitudinal arch lift `bow(y)` and its slope `d(bow)/dy`. */
const bow = (y) => {
  const u = y / C.bowSpan;
  return Math.abs(u) >= 1 ? 0 : C.bow * (1 - u * u) ** 2;
};
const bowSlope = (y) => {
  const u = y / C.bowSpan;
  return Math.abs(u) >= 1 ? 0 : -4 * C.bow * u * (1 - u * u) / C.bowSpan;
};

/** Circular arc for the cover's convex front lip (y < 0, curving toward 6 o'clock in the middle). */
const CRESCENT_R = (HW * HW + C.crescentDepth * C.crescentDepth) / (2 * C.crescentDepth);
const CRESCENT_CY = C.seamEdgeY - C.crescentDepth + CRESCENT_R;
const crescentY = (x) => {
  const dx = Math.min(Math.abs(x), CRESCENT_R);
  return CRESCENT_CY - Math.sqrt(Math.max(0, CRESCENT_R * CRESCENT_R - dx * dx));
};

const mesh = (geo, mat, name) => {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
};

/** Join geometries of mixed kinds: unindexed, keeping position/normal/uv (and vertex color when asked). */
function join(geos, withColor = false) {
  const list = geos.flat(Infinity).map((g0) => {
    const g = g0.index ? g0.toNonIndexed() : g0;
    const n = g.attributes.position.count;
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    for (const k of Object.keys(g.attributes)) {
      if (!['position', 'normal', 'uv'].includes(k) && !(withColor && k === 'color')) g.deleteAttribute(k);
    }
    if (withColor && !g.attributes.color) {
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
    }
    return g;
  });
  return list.length === 1 ? list[0] : mergeGeometries(list, false);
}

/** Bend a finished geometry onto the longitudinal arch and tilt normals to match. */
function arch(g) {
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), k = bowSlope(y);
    p.setZ(i, p.getZ(i) + bow(y));
    if (k !== 0) {
      const nx = n.getX(i), ny = n.getY(i) - k * n.getZ(i), nz = n.getZ(i);
      const l = Math.hypot(nx, ny, nz) || 1;
      n.setXYZ(i, nx / l, ny / l, nz / l);
    }
  }
  return g;
}

/** Subdivide long straight polygon runs slightly so flat faces shade cleanly under arching. */
function relieve(poly, long = 0.7, inset = 0.1) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    out.push(a);
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d > long) {
      const k = inset / d;
      out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
      const mid = Math.floor(d / 1.4);
      for (let j = 1; j <= mid; j++) {
        const f = j / (mid + 1);
        out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
      }
      out.push([b[0] - (b[0] - a[0]) * k, b[1] - (b[1] - a[1]) * k]);
    }
  }
  return out;
}

function across(profile, width, { center = 0, edge = 0.1, crown = 0 } = {}) {
  const e = extrude(profile, width, { edge, crown, nx: crown > 0 ? 6 : 1, center });
  return { skin: e.skin, flanks: [e.capA, e.capB] };
}

function slab(y0, y1, o0, o1, width, { r = 0.14, edge = 0.1, crown = 0, center = 0 } = {}) {
  const a = across(relieve(roundPoly([[y0, o0], [y1, o0], [y1, o1], [y0, o1]], r, 4)), width, { center, edge, crown });
  return [a.skin, ...a.flanks];
}

function barrel(y, o, r, length, x = 0) {
  return new THREE.CylinderGeometry(r, r, length, 28).rotateZ(Q).translate(x, y, o);
}

function hinge(y, o, r, length) {
  const side = length * 0.3 - 0.04, mid = length * 0.4 - 0.04;
  return [
    barrel(y, o, r, side, -(length - side) / 2),
    barrel(y, o, r * 0.93, mid),
    barrel(y, o, r, side, (length - side) / 2),
  ];
}

/** Top face height at x: subtle flat centre band flanked by crisp stepped creases and brushed wings. */
function topZ(x) {
  const ax = Math.abs(x);
  const c0 = C.bandHalf - C.creaseHalf;
  const c1 = C.bandHalf + C.creaseHalf;
  if (ax <= c0) return BAND_TOP + 0.025 * (1 - (ax / c0) ** 2);
  if (ax < c1) {
    const t = (ax - c0) / (c1 - c0);
    return BAND_TOP - C.bandStep * (t * t * (3 - 2 * t));
  }
  return C.face;
}

/**
 * Build one shell (main cover OR flush end-cap latch block) whose longitudinal span [y0(x), y1(x)] may follow
 * the curved crescent seam at either end. Returns grouped geometries { brushed, polished, inside, shadow }.
 */
function buildCrescentShell({ hw, xi, under, y0Fn, y1Fn, r0 = 0.16, r1 = 0.16, ny = 14, seam0 = false, seam1 = false }) {
  const brushed = [], polished = [], inside = [];
  const xEdge = hw - C.bulge - C.chamfer;
  const c0 = C.bandHalf - C.creaseHalf;
  const c1 = C.bandHalf + C.creaseHalf;

  // Build brushed top strips separately so longitudinal step creases catch crisp specular lines.
  const brushStrip = (xA, xB, nx, zFn) => {
    const g = gridGeo(nx, ny, (i, j, o) => {
      const x = xA + (xB - xA) * (i / (nx - 1));
      const yA = y0Fn(x), yB = y1Fn(x);
      const t = j / (ny - 1);
      o[0] = x;
      o[1] = yA + (yB - yA) * t;
      o[2] = zFn(x);
    }, (i, j, o) => {
      const x = xA + (xB - xA) * (i / (nx - 1));
      const yA = y0Fn(x), yB = y1Fn(x);
      const y = yA + (yB - yA) * (j / (ny - 1));
      o[0] = y / BRUSH_TILE;
      o[1] = x / BRUSH_TILE;
    });
    // Ensure outward (+o) winding: gridGeo flips when i goes -x or +x; fix if average normal.z < 0.
    g.computeVertexNormals();
    const nrm = g.attributes.normal;
    let avgZ = 0;
    for (let k = 0; k < nrm.count; k++) avgZ += nrm.getZ(k);
    if (avgZ < 0) flipGeo(g);
    brushed.push(g);
  };

  brushStrip(-xEdge, -c1, 6, () => C.face);
  brushStrip(-c0, c0, 12, (x) => BAND_TOP + 0.025 * (1 - (x / c0) ** 2));
  brushStrip(c1, xEdge, 6, () => C.face);

  // Subtle angled longitudinal step bevels framing the raised centre band (polished edge catches light).
  const creaseStrip = (xA, xB, zA, zB) => {
    const g = gridGeo(3, ny, (i, j, o) => {
      const u = i / 2;
      const x = xA + (xB - xA) * u;
      const yA = y0Fn(x), yB = y1Fn(x);
      const y = yA + (yB - yA) * (j / (ny - 1));
      o[0] = x; o[1] = y; o[2] = zA + (zB - zA) * u;
    }, (i, j, o) => {
      const u = i / 2;
      const x = xA + (xB - xA) * u;
      const yA = y0Fn(x), yB = y1Fn(x);
      o[0] = (yA + (yB - yA) * (j / (ny - 1))) / BRUSH_TILE;
      o[1] = x / BRUSH_TILE;
    });
    g.computeVertexNormals();
    const nrm = g.attributes.normal;
    let avgZ = 0;
    for (let k = 0; k < nrm.count; k++) avgZ += nrm.getZ(k);
    if (avgZ < 0) flipGeo(g);
    brushed.push(g);
  };
  creaseStrip(-c1, -c0, C.face, BAND_TOP);
  creaseStrip(c0, c1, BAND_TOP, C.face);

  // Top-to-wall polished chamfers & bowed outer vertical walls (left side = -1, right side = +1).
  for (const sd of [-1, 1]) {
    const yA = y0Fn(sd * hw), yB = y1Fn(sd * hw);
    const stations = [];
    const K = 3;
    for (let k = 0; k <= K; k++) {
      const a = Q * k / K;
      stations.push([yA + r0 * (1 - Math.cos(a)), r0 * (1 - Math.sin(a))]);
    }
    const inner = Math.max(2, Math.ceil((yB - yA - r0 - r1) / 1.4));
    for (let k = 1; k < inner; k++) {
      stations.push([yA + r0 + (yB - yA - r0 - r1) * (k / inner), 0]);
    }
    for (let k = K; k >= 0; k--) {
      const a = Q * k / K;
      stations.push([yB - r1 * (1 - Math.cos(a)), r1 * (1 - Math.sin(a))]);
    }

    // Outer polished wall (bowed outward for crisp three-tone reflections)
    const wallN = 12;
    const wg = gridGeo(wallN, stations.length, (i, j, o) => {
      const s = i / (wallN - 1);
      const u = 2 * s - 1;
      const [y, d] = stations[j];
      const wx = hw - C.bulge * (0.45 * u * u + 0.55 * u ** 6) - d;
      o[0] = sd * wx;
      o[1] = y;
      o[2] = C.lip + (C.face - C.chamfer - C.lip) * s;
    }, (i, j, o) => {
      o[0] = stations[j][0] / BRUSH_TILE;
      o[1] = (i / (wallN - 1)) * 0.25;
    });
    wg.computeVertexNormals();
    if (avgNormalComponent(wg, 0) * sd < 0) flipGeo(wg);
    polished.push(wg);

    // Polished top chamfer connecting brushed wing edge to outer wall top
    const cg = gridGeo(3, stations.length, (i, j, o) => {
      const t = i / 2;
      const [y, d] = stations[j];
      const xOuter = hw - C.bulge - d;
      const xInner = xEdge - d * 0.41;
      o[0] = sd * (xOuter + (xInner - xOuter) * t);
      o[1] = y;
      o[2] = (C.face - C.chamfer) + C.chamfer * t - d * 0.41 * (1 - t);
    }, (i, j, o) => {
      o[0] = stations[j][0] / BRUSH_TILE;
      o[1] = (i / 2) * 0.1;
    });
    cg.computeVertexNormals();
    if (avgNormalComponent(cg, 2) < 0) flipGeo(cg);
    polished.push(cg);

    // Inner channel lip (facing -o) & inner wall (facing -sd*x) with AO shading
    const lipG = gridGeo(2, ny, (i, j, o) => {
      const u = i;
      const x = sd * (xi + (hw - C.bulge - xi) * u);
      o[0] = x;
      o[1] = yA + (yB - yA) * (j / (ny - 1));
      o[2] = C.lip;
    }, (i, j, o) => { o[0] = (j / ny); o[1] = i; }, {
      color: (i, j, o) => { o[0] = o[1] = o[2] = 0.85; },
    });
    lipG.computeVertexNormals();
    if (avgNormalComponent(lipG, 2) > 0) flipGeo(lipG);
    inside.push(lipG);

    const inG = gridGeo(3, ny, (i, j, o) => {
      const t = i / 2;
      o[0] = sd * xi;
      o[1] = yA + (yB - yA) * (j / (ny - 1));
      o[2] = C.lip + (under - C.lip) * t;
    }, (i, j, o) => { o[0] = j / ny; o[1] = i / 2; }, {
      color: (i, j, o) => { o[0] = o[1] = o[2] = 0.9 - 0.45 * (i / 2); },
    });
    inG.computeVertexNormals();
    if (avgNormalComponent(inG, 0) * sd > 0) flipGeo(inG);
    inside.push(inG);
  }

  // Curved end faces following y0Fn(x) (facing -Y) and y1Fn(x) (facing +Y), closing top down to `under` inside
  // and `lip` on the outer wall legs so every angle (including crescent seam) looks completely solid.
  const endSamples = [];
  const sampleSeg = (a, b, n) => { for (let i = 0; i < n; i++) endSamples.push(a + (b - a) * (i / n)); };
  sampleSeg(-xEdge, -c1, 5);
  sampleSeg(-c1, -c0, 3);
  sampleSeg(-c0, c0, 10);
  sampleSeg(c0, c1, 3);
  sampleSeg(c1, xEdge, 5);
  endSamples.push(xEdge);

  const buildEndFace = (yFn, plusY, seamDark = false) => {
    const target = seamDark ? inside : polished;
    const fg = gridGeo(endSamples.length, 2, (i, j, o) => {
      const x = endSamples[i];
      const zTop = topZ(x);
      const zBot = Math.abs(x) >= xi ? C.lip : under;
      o[0] = x;
      o[1] = yFn(x);
      o[2] = zBot + (zTop - zBot) * j;
    }, (i, j, o) => {
      o[0] = endSamples[i] / BRUSH_TILE;
      o[1] = j * 0.2;
    }, seamDark ? { color: (i, j, o) => { o[0] = o[1] = o[2] = 0.24; } } : {});
    fg.computeVertexNormals();
    if (avgNormalComponent(fg, 1) * (plusY ? 1 : -1) < 0) flipGeo(fg);
    target.push(fg);

    // Outer wall thickness triangle/quad tabs between xEdge and hw - bulge at both ends
    for (const sd of [-1, 1]) {
      const tg = gridGeo(2, 2, (i, j, o) => {
        const x = sd * (xEdge + (hw - C.bulge - xEdge) * i);
        const zTop = i === 0 ? C.face : C.face - C.chamfer;
        o[0] = x;
        o[1] = yFn(sd * hw);
        o[2] = C.lip + (zTop - C.lip) * j;
      }, (i, j, o) => { o[0] = i * 0.1; o[1] = j * 0.2; }, seamDark ? { color: (i, j, o) => { o[0] = o[1] = o[2] = 0.28; } } : {});
      tg.computeVertexNormals();
      if (avgNormalComponent(tg, 1) * (plusY ? 1 : -1) < 0) flipGeo(tg);
      target.push(tg);
    }
  };
  buildEndFace(y0Fn, false, seam0);
  buildEndFace(y1Fn, true, seam1);

  // Inner channel ceiling (underside at z = under, facing -o)
  const ceilG = gridGeo(10, ny, (i, j, o) => {
    const x = -xi + 2 * xi * (i / 9);
    const yA = y0Fn(x), yB = y1Fn(x);
    o[0] = x;
    o[1] = yA + (yB - yA) * (j / (ny - 1));
    o[2] = under;
  }, (i, j, o) => { o[0] = j / ny; o[1] = i / 9; }, {
    color: (i, j, o) => { o[0] = o[1] = o[2] = 0.48; },
  });
  ceilG.computeVertexNormals();
  if (avgNormalComponent(ceilG, 2) > 0) flipGeo(ceilG);
  inside.push(ceilG);

  return { brushed, polished, inside };
}

function flipGeo(g) {
  const idx = g.index;
  if (idx) {
    const arr = idx.array;
    for (let i = 0; i < arr.length; i += 3) {
      const tmp = arr[i + 1];
      arr[i + 1] = arr[i + 2];
      arr[i + 2] = tmp;
    }
    idx.needsUpdate = true;
  } else {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i += 3) {
      for (const k of ['position', 'normal', 'uv', 'color']) {
        const a = g.attributes[k];
        if (!a) continue;
        for (let c = 0; c < a.itemSize; c++) {
          const v1 = a.array[(i + 1) * a.itemSize + c];
          a.array[(i + 1) * a.itemSize + c] = a.array[(i + 2) * a.itemSize + c];
          a.array[(i + 2) * a.itemSize + c] = v1;
        }
      }
    }
  }
  g.computeVertexNormals();
}

function avgNormalComponent(g, axis) {
  const n = g.attributes.normal;
  let sum = 0;
  for (let i = 0; i < n.count; i++) {
    sum += axis === 0 ? n.getX(i) : axis === 1 ? n.getY(i) : n.getZ(i);
  }
  return sum;
}

/** Terminal screw end facing +z: slotted head on 3 o'clock flank, plain stub on 9 o'clock flank. */
function screwEnd(slotted, k = 1) {
  if (!slotted) return bevelPlate(arc(0, 0, 0.78 * k, 0, Math.PI * 2, 28, true), -0.1, 0.04, 0.05);
  const headR = 0.95 * k, slot = 0.13 * k, a0 = Math.asin(slot / headR);
  const half = arc(0, 0, headR, a0, Math.PI - a0, 14);
  return join([
    bevelPlate(half, -0.1, 0.05, 0.05),
    bevelPlate(half.map(([x, y]) => [-x, -y]), -0.1, 0.05, 0.05),
    bevelPlate(arc(0, 0, headR - 0.02, 0, Math.PI * 2, 24, true), -0.2, -0.06, 0),
  ]).rotateZ(0.45);
}

/**
 * Raised embossed 5-point Rolex coronet seated on the brushed centre band.
 * Rotated Math.PI ([-x, -y]) so the 5 prongs/balls fan toward the 6 o'clock crescent seam (y < 0)
 * and the oval base points toward the 12 o'clock long cover (y > 0), matching both live & official OP 41 photos.
 */
function buildEmbossedCoronet(baseO) {
  const polished = [];
  const dark = [];
  const rawShapes = coronetShapes(C.coronet, 0, 0, 16).map((poly) =>
    poly.map(([x, y]) => [-x, -y])
  );
  // Base oval ring centre & radii (prongs start right on this ring so zero gap shows).
  const rx = 0.34 * C.coronet, ry = 0.145 * C.coronet, ringCy = 0.335 * C.coronet;
  const surfLift = 0.04; // sit squarely above the slightly crowned centre band (+0.025)

  // Build each prong cleanly from inside the oval ring to the centre of its ball tip.
  for (let i = 0; i < 5; i++) {
    const prong = rawShapes[i * 2];
    const ball = rawShapes[i * 2 + 1];
    const bx = ball.reduce((s, p) => s + p[0], 0) / ball.length;
    const by = ball.reduce((s, p) => s + p[1], 0) / ball.length;
    const br = Math.hypot(ball[0][0] - bx, ball[0][1] - by) + 0.05;

    // coronetShapes prongs are [footR, tipR, tipL, footL] -> end midpoints are (0,3) and (1,2).
    const m03 = [(prong[0][0] + prong[3][0]) / 2, (prong[0][1] + prong[3][1]) / 2];
    const m12 = [(prong[1][0] + prong[2][0]) / 2, (prong[1][1] + prong[2][1]) / 2];
    const rawFoot = Math.hypot(m03[0] - bx, m03[1] - by) > Math.hypot(m12[0] - bx, m12[1] - by) ? m03 : m12;
    // Tuck the foot slightly deeper into the oval ring band so zero daylight or gap ever shows.
    const fdx = rawFoot[0] - bx, fdy = rawFoot[1] - by, fl = Math.hypot(fdx, fdy);
    const foot = [rawFoot[0] + (fdx / fl) * 0.22, rawFoot[1] + (fdy / fl) * 0.22];
    const dx = bx - foot[0], dy = by - foot[1];
    const len = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx) - Q;

    // Tapered rod (+Y goes from foot to ball): radiusTop=narrower at ball, radiusBottom=wider at ring.
    const rod = new THREE.CylinderGeometry(0.11, 0.22, len, 18, 1);
    rod.scale(1, 1, 0.85);
    rod.rotateZ(ang);
    rod.translate((foot[0] + bx) / 2, (foot[1] + by) / 2, surfLift + 0.13);
    polished.push(rod);

    // Smooth domed ball seated cleanly on the tip of the prong, matching prong crest height.
    polished.push(
      new THREE.SphereGeometry(br, 20, 12)
        .rotateX(Q)
        .scale(1, 1, 0.68)
        .translate(bx, by, surfLift + 0.16)
    );
  }

  // Smooth rounded oval ring base (embedded into cover so zero gap shows, crest matches prongs).
  const ringPts = [];
  for (let k = 0; k < 28; k++) {
    const a = (Math.PI * 2 * k) / 28;
    ringPts.push(new THREE.Vector3(Math.cos(a) * rx, ringCy + Math.sin(a) * ry, 0));
  }
  const ringCurve = new THREE.CatmullRomCurve3(ringPts, true);
  const ringGeo = new THREE.TubeGeometry(ringCurve, 48, 0.17, 14, true);
  ringGeo.scale(1, 1, 0.90);
  ringGeo.translate(0, 0, surfLift + 0.12);
  polished.push(ringGeo);

  // Subtle dark hollow eyelet strictly inside the oval ring base (flush above cover).
  const eye = new THREE.CylinderGeometry(1, 1, 0.08, 24)
    .rotateX(Q)
    .scale(rx * 0.78, ry * 0.68, 1)
    .translate(0, ringCy, surfLift + 0.02);
  dark.push(eye);

  const tilt = Math.atan(bowSlope(C.coronetY));
  return {
    polished: join(polished).rotateX(tilt).translate(0, C.coronetY, baseO),
    dark: join(dark).rotateX(tilt).translate(0, C.coronetY, baseO),
  };
}

export function buildClasp({ M, renderer, frozen, report }) {
  const group = new THREE.Group();
  group.name = 'clasp';
  const { L } = solveBand();
  const N = BAND.segments;
  const pin = L.pins[N];
  const rows = rowsAt(BAND.widthClasp);
  const outerRows = rows.filter(r => r.outer);

  const parts = []; // [name, mat, geos, exemptFromTrespass]
  const add = (name, mat, geos, exempt = false) => parts.push([name, mat, geos, exempt]);

  // Last entering link geometry in clasp (u, o) frame (mirrored symmetrically at both ends).
  const h = L.heading[N - 1];
  const along = [Math.cos(h), -Math.sin(h)];
  const normal = [-Math.sin(h), -Math.cos(h)];
  const bars = barsOf(N - 1), s0 = N * BAND.pitch;
  const centreBar = [bars.centre[0] - s0, bars.centre[1] - s0];
  const outerBar = [bars.outer[0] - s0, bars.outer[1] - s0];
  const noseA = outerBar[1] + C.padClear;
  const noseU = (o) => {
    const b = (o - noseA * along[1]) / normal[1];
    return noseA * along[0] + b * normal[0];
  };
  const kneeO = noseA * along[1] + BAND.thicknessUp * normal[1];

  const padProfile = (sg, top, uIn, rIn) => {
    const bot = C.padUnder;
    const pts = [
      [uIn, bot, 0.38],
      [noseU(bot), bot, 0.42],
      [noseU(kneeO), kneeO, 0.55],
      [noseU(kneeO) - 0.25, top, Math.min(0.85, (top - kneeO) * 0.6)],
      [uIn, top, rIn],
    ];
    return relieve(roundPoly(pts, 0, 6)).map(([u, o]) => [sg * (PIN + u), o]);
  };

  // --- 1. Main curved brushed cover (crescent convex front lip -> 12 o'clock end) ---
  const cover = buildCrescentShell({
    hw: HW,
    xi: XI,
    under: C.coverUnder,
    y0Fn: (x) => crescentY(x),
    y1Fn: () => C.coverY1,
    r0: 0.14,
    r1: 0.22,
    ny: 16,
    seam0: true,
  });

  // --- 2. Flush brushed end-cap / latch block (6 o'clock end -> concave crescent recess) ---
  const capHW = HW - C.capInset;
  const capXI = capHW - C.wall;
  const cap = buildCrescentShell({
    hw: capHW,
    xi: capXI,
    under: C.capUnder,
    y0Fn: () => C.capY0,
    y1Fn: (x) => crescentY(x) - C.seamGap,
    r0: 0.22,
    r1: 0.12,
    ny: 10,
    seam1: true,
  });

  add('clasp cover and cap, brushed', M.brushed, [...cover.brushed, ...cap.brushed]);
  add('clasp cover and cap, polished walls and chamfers', M.polished, [...cover.polished, ...cap.polished]);
  add('clasp cover and cap, inside', M.brushedAO || M.satin, [...cover.inside, ...cap.inside]);

  // Dark recessed seam floor under the crescent gap so zero daylight leaks between cover and end cap.
  const seamFloor = gridGeo(16, 2, (i, j, o) => {
    const x = -capHW + 0.35 + (2 * (capHW - 0.35)) * (i / 15);
    const cy = crescentY(x);
    o[0] = x;
    o[1] = cy - C.seamGap - 0.15 + (C.seamGap + 0.32) * j;
    o[2] = C.face - 0.35;
  }, (i, j, o) => { o[0] = i / 15; o[1] = j; });
  seamFloor.computeVertexNormals();
  if (avgNormalComponent(seamFloor, 2) < 0) flipGeo(seamFloor);

  // Subtle recessed micro-adjust spring-bar dimples on each inner wall near the 12 o'clock end.
  const dimples = [];
  for (const sd of [-1, 1]) {
    for (const my of C.microY) {
      dimples.push(
        new THREE.CylinderGeometry(0.28, 0.28, 0.08, 12)
          .rotateZ(Q)
          .translate(sd * (XI - 0.02), my, 0.45)
      );
    }
  }

  // --- 3. Raised embossed 5-point Rolex coronet on the cover ---
  const cr = buildEmbossedCoronet(BAND_TOP + 0.01);
  add('clasp coronet', M.polished, [cr.polished]);
  add('clasp seam shadow and pin holes', M.dark, [seamFloor, cr.dark, dimples]);

  // --- 4. Outer-row knuckles at both ends holding the terminal screws ---
  const knuckleSkins = [], knuckleFlanks = [];
  const addKnuckles = (sg, uIn, rIn) => {
    const prof = padProfile(sg, C.padTop, uIn, rIn);
    for (const r of outerRows) {
      const a = across(prof, r.x1 - r.x0, { center: (r.x0 + r.x1) / 2, edge: 0.11, crown: 0.025 });
      knuckleSkins.push(a.skin);
      knuckleFlanks.push(a.flanks);
    }
  };
  // Catch end (6 o'clock, y < 0): knuckles begin just outside the end cap
  addKnuckles(-1, -C.capY0 - 0.05 - PIN, 0.20);
  // Hinge end (12 o'clock, y > 0): knuckles begin just outside the cover
  addKnuckles(1, C.coverY1 + 0.08 - PIN, 0.80);
  add('clasp knuckles', M.brushed, knuckleSkins);
  add('clasp knuckles, flanks', M.polished, knuckleFlanks);

  // --- 5. Inner wrist-side mechanism (ESTIMATE; blades left plain — no invented codes) ---
  const A = C.blade1, B = C.blade2, [p0, p1] = C.plate, innerW = 2 * XI - 0.3;
  add('clasp blades and plates', M.satin, [
    slab(A.y0, A.y1, A.o0, A.o1, A.w, { r: 0.18 }),
    slab(B.y0, B.y1, B.o0, B.o1, B.w, { r: 0.18, crown: 0.025 }),
    // Easylink 5 mm fold-out plate under the 12 o'clock centre bar tip
    slab(B.y1, C.plateEnd, p0, p1, innerW, { r: 0.12 }),
    // Catch-end bridge plate under the 6 o'clock centre bar tip
    slab(-C.plateEnd, A.y0 - 0.5, p0, p1, innerW, { r: 0.12 }),
  ]);

  const midA = (A.o0 + A.o1) / 2, midB = (B.o0 + B.o1) / 2;
  // Easylink side arms & ball-headed pin peeking beside the 12 o'clock knuckles
  const armProfile = relieve(roundPoly([
    [C.coverY1 - 0.7, p0 + 0.02, 0.18],
    [PIN - 0.4, p0, 0.30],
    [PIN - 0.4, p1 + 0.34, 0.30],
    [C.coverY1 - 0.7, C.lip - 0.06, 0.14],
  ], 0, 6));
  const arms = [-1, 1].map(sd => {
    const a = across(armProfile, 0.46, { center: sd * (XI + 0.28), edge: 0.07 });
    return [a.skin, ...a.flanks];
  });
  const balls = [-1, 1].map(sd =>
    new THREE.SphereGeometry(0.32, 16, 10).scale(0.8, 1, 1).translate(sd * (XI + 0.52), PIN - 0.9, (p0 + p1 + 0.34) / 2)
  );
  add('clasp hinges and Easylink arms', M.polished, [
    hinge(A.y1, midA + 0.22, 0.56, innerW),
    hinge(A.y0, (midA + midB) / 2, 0.72, B.w + 0.25),
    hinge(B.y1, midB + 0.10, 0.48, B.w + 0.25),
    arms,
    balls,
  ]);

  // --- 6. Terminal screws: slotted on 3 o'clock flank (-x in clasp frame), plain stub on 9 o'clock flank (+x) ---
  const flank = outerRows[1].x1;
  add('clasp screws', M.satin, [
    barrel(-PIN, 0, C.pinR, 2 * flank - 0.02),
    barrel(PIN, 0, C.pinR, 2 * flank - 0.02),
  ], true);
  const sEnd = (slotted, x, y) => screwEnd(slotted, 0.95).rotateY(x > 0 ? Q : -Q).translate(x, y, 0);
  add('clasp screw ends', M.polished, [
    sEnd(true, -flank, -PIN),
    sEnd(false, flank, -PIN),
    sEnd(true, -flank, PIN),
    sEnd(false, flank, PIN),
  ], true);

  // --- 7. Arch, trespass & clearance checks in clasp frame, then transform into watch frame ---
  const margin = 0.05;
  let tris = 0, oMin = Infinity, oMax = -Infinity, trespass = 0, worst = '';
  for (const [name, mat, geos, exempt] of parts) {
    const g = arch(join(geos, mat === M.brushedAO));
    const p = g.attributes.position;
    tris += p.count / 3;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), o = p.getZ(i);
      if (o < oMin) oMin = o;
      if (o > oMax) oMax = o;
      if (exempt) continue;
      const u = Math.abs(y) - PIN;
      const a = u * along[0] + o * along[1];
      const b = u * normal[0] + o * normal[1];
      if (b > BAND.thicknessUp + margin || b < -BAND.thicknessDown - margin) continue;
      const inCentre = x > rows[1].x0 + 0.01 && x < rows[1].x1 - 0.01;
      const inOuter = outerRows.some(r => x > r.x0 + 0.01 && x < r.x1 - 0.01);
      if (
        (inCentre && a > centreBar[0] - margin && a < centreBar[1] + margin) ||
        (inOuter && a > outerBar[0] - margin && a < outerBar[1] + margin)
      ) {
        trespass++;
        worst = name;
      }
    }
    g.rotateY(Math.PI).translate(0, 0, pin[1]);
    group.add(mesh(g, mat, name));
  }

  if (report) {
    const r2 = (v) => +v.toFixed(2);
    report.clasp = {
      type: 'Oysterclasp (folding, no flip-lock)',
      triangles: Math.round(tris),
      drawCalls: parts.length,
      coverWidth: C.width,
      coverLengthEdge: r2(C.coverY1 - C.seamEdgeY),
      coverLengthCentre: r2(C.coverY1 - crescentY(0)),
      endCapLengthEdge: r2((C.seamEdgeY - C.seamGap) - C.capY0),
      endCapLengthCentre: r2((crescentY(0) - C.seamGap) - C.capY0),
      coronetOrientation: 'prongs toward 6 o\'clock crescent seam (y < 0)',
      thickness: r2(oMax - oMin),
      outside: r2(oMax),
      wristSide: r2(-oMin),
      beyondLinks: r2(-oMin - BAND.thicknessDown),
      trespass,
    };
    const warn = (t) => report.warnings.push(`clasp: ${t}`);
    if (Math.abs(pin[0] - PIN) > 1e-6) warn(`the loop's last pin is at y ${pin[0]}, not ${PIN}`);
    if (Math.abs(L.headHeading + Math.PI) > 1e-9) warn('the loop does not arrive level at the clasp');
    if (trespass) warn(`${trespass} points sit where the last link's bars go (${worst})`);
    if (-oMin > C.maxWrist) warn(`it reaches ${(-oMin).toFixed(2)} into the wrist side, more than ${C.maxWrist}`);
  }
  return { group };
}
