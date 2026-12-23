// The fixed bezel, the crystal and what the crystal stands on.
//   The bezel is satin steel, brushed from the dial outward, on a face that rises 15 degrees inwards. Its 24-hour scale is
//   really cut into the face: walls, and a floor filled matt black. Polished: the outer wall with its undercut, and
//   the narrow chamfer beside the crystal. Nothing turns.
//   The crystal is a tall domed sapphire with a well-rounded shoulder.
// TRICK, stated: three.js does not bend light, so the crystal's thick glass is painted: a grey body with the bright and dark
// lines that the maker's low view shows in it. It is there from the side and thins out as the eye rises.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, DEG, TAU, lathe } from '../../kit/geo.js';
import { FACES } from './finish.js';
import { D, bezelFace } from './dims.js';
import { area, numeral } from './numerals.js';

// This part's own figures
const SEGS = 360;                   // the face is laid out in whole degrees, and every cut sits in a patch of whole degrees
const PATCH0 = 16.5, PATCH1 = 19.08;   // the patches' inner and outer edge, a little past the numerals
const EASE = 0.028;                 // [E] the cuts' upper edge is broken by this much: a hair of bright steel
const SHOULDER = 0.75;              // [R] round between the crystal's wall and its dome, from the side photograph
// How much the crystal's two shells reflect, and the most each may add to the picture where it lies flat and on its
// wall (share of white on screen). Without the limit the key lamp wipes the pale dial out at some angles (Ranger's finding).
const GLASS = { outer: 0.09, inner: 0.04, flat: 0.045, wall: 0.3 };

const midR = (D.numeralR0 + D.numeralR1) / 2;
const lean = Math.atan2(D.faceZ0 - D.faceZ1, D.faceR1 - D.faceR0);   // the face's slope

function part(geo, mat, name, { cast = true, receive = true, order = 0 } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name; m.castShadow = cast; m.receiveShadow = receive; m.renderOrder = order;
  return m;
}

/** Loose triangles on the cone. A point is (deg clockwise from 12, r, depth under the face). */
function sheet() {
  const pos = [], nor = [], uv = [], idx = [];
  const reps = Math.round(TAU * midR / BRUSH_TILE);
  return {
    pos, idx,
    /** normal: null for the face's own, or [out along s, along r, up] in the face's frame. */
    at(deg, r, depth = 0, n = null) {
      const a = deg * DEG, sin = Math.sin(a), cos = Math.cos(a), sl = Math.sin(lean), cl = Math.cos(lean);
      const R = r - depth * sl, z = bezelFace(r) - depth * cl;
      pos.push(R * sin, R * cos, z);
      const [s, q, up] = n || [0, 0, 1], out = q * cl + up * sl, z1 = -q * sl + up * cl;   // q runs outward down the slope
      nor.push(out * sin + s * cos, out * cos - s * sin, z1);
      uv.push(r / BRUSH_TILE, deg / 360 * reps);                                            // the grain runs along the radius
      return pos.length / 3 - 1;
    },
    geo() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      return g;
    },
  };
}

/** Every cut: { deg, half (degrees of its patch), shapes in (s, r): s mm at midR clockwise, r from the watch's axis }. */
function cuts() {
  const out = [];
  for (let hour = 0; hour < 24; hour++) {
    const deg = hour * 15;
    if (hour % 2) {
      const w = D.hourTickW / 2, a = D.numeralR0, b = D.numeralR1;
      out.push({ deg, half: 1, shapes: [[[-w, a], [w, a], [w, b], [-w, b]]] });
      continue;
    }
    const n = numeral(String(hour || 24)), k = (D.numeralR1 - D.numeralR0) / n.height, flip = hour >= 8 && hour <= 16;
    // [R] 8 to 16 stand with their feet outward, the others with their feet to the dial
    const shapes = n.shapes.map(s => s.map(([x, y]) => (flip ? [-x, D.numeralR1 - y * k] : [x, D.numeralR0 + y * k])));
    out.push({ deg, half: Math.ceil((n.width / 2 + 0.15) / midR / DEG), shapes });
  }
  return out;
}

function face(list, warn) {
  const top = sheet(), wall = sheet(), floor = sheet(), toDeg = (s) => s / midR / DEG;
  const taken = new Uint8Array(SEGS);
  for (const c of list) for (let d = -c.half; d < c.half; d++) {
    const i = (c.deg + d + SEGS) % SEGS;
    if (taken[i]) warn.push(`bezel: two cuts share the degree ${i}`);
    taken[i] = 1;
  }
  const rows = [D.faceR0, PATCH0, (PATCH0 + PATCH1) / 2, PATCH1, D.faceR1], first = [];
  for (let i = 0; i <= SEGS; i++) first.push(rows.map(r => top.at(i, r)));
  for (let i = 0; i < SEGS; i++) for (let j = 0; j < 4; j++) {
    if ((j === 1 || j === 2) && taken[i]) continue;
    const a = first[i][j], b = first[i][j + 1], c = first[i + 1][j + 1], d = first[i + 1][j];
    top.idx.push(a, c, b, a, d, c);         // clockwise in deg, so this order faces out
  }
  const V = (p) => new THREE.Vector2(p[0], p[1]);
  for (const c of list) {
    const s = c.half * DEG * midR, edge = [];
    for (let d = -c.half; d <= c.half; d++) edge.push([d * DEG * midR, PATCH0]);
    edge.push([s, (PATCH0 + PATCH1) / 2]);
    for (let d = c.half; d >= -c.half; d--) edge.push([d * DEG * midR, PATCH1]);
    edge.push([-s, (PATCH0 + PATCH1) / 2]);
    // each outline as [on the face, eased edge], pushed apart by EASE square to the line; outlines run anticlockwise when solid
    const solid = c.shapes.filter(p => area(p) > 0), holes = c.shapes.filter(p => area(p) < 0);
    const grown = (p, by) => p.map((q, i) => {
      const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length];
      let u = [q[0] - a[0], q[1] - a[1]], v = [b[0] - q[0], b[1] - q[1]];
      const lu = Math.hypot(...u) || 1, lv = Math.hypot(...v) || 1;
      u = [u[0] / lu, u[1] / lu]; v = [v[0] / lv, v[1] / lv];
      const n = [u[1] + v[1], -u[0] - v[0]], f = by / Math.max(0.35, 1 + u[0] * v[0] + u[1] * v[1]);
      return [q[0] + n[0] * f, q[1] + n[1] * f];
    });
    // the face round the cut: the patch with the solid outlines taken out, and the islands inside 0, 4, 6 and 8 put back
    const lay = (sh, contour, inner, depth) => {
      const pts = [contour, ...inner].flat(), base = pts.map(p => sh.at(c.deg + toDeg(p[0]), p[1], depth));
      for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(contour.map(V), inner.map(q => q.map(V)))) {
        const a = pts[i], b = pts[j], d = pts[k], ccw = (b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1]) > 0;
        // s runs clockwise seen from the front, so anticlockwise in (s, r) is anticlockwise as seen too (s right, r up)
        if (ccw) sh.idx.push(base[i], base[j], base[k]); else sh.idx.push(base[i], base[k], base[j]);
      }
    };
    lay(top, edge, solid.map(p => grown(p, EASE)), 0);
    for (const p of holes) lay(top, grown(p, EASE).reverse(), [], 0);
    for (const p of solid) lay(floor, p, holes.filter(q => inside(q[0], p)), D.engraveDepth);
    for (const p of c.shapes) {
      const up = grown(p, EASE), n = p.length;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, dx = p[j][0] - p[i][0], dy = p[j][1] - p[i][1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;   // into the cut
        const quad = (sh, A, dA, B, dB, norm) => {
          const q = [[A[i], dA], [A[j], dA], [B[j], dB], [B[i], dB]].map(([v, d]) => sh.at(c.deg + toDeg(v[0]), v[1], d, norm));
          sh.idx.push(q[0], q[1], q[2], q[0], q[2], q[3]);
        };
        quad(wall, up, 0, p, EASE, [nx * 0.707, ny * 0.707, 0.707]);
        quad(floor, p, EASE, p, D.engraveDepth, [nx, ny, 0]);
      }
    }
  }
  return { top: top.geo(), wall: wall.geo(), floor: floor.geo() };
}

function inside(p, poly) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit;
  }
  return hit;
}

/** Points from a to b, bowed to the right of travel by `sag` in the middle, so a flat-looking facet has a sliding light. */
function bow(a, b, sag, n) {
  const dr = b[0] - a[0], dz = b[1] - a[1], c = Math.hypot(dr, dz), out = [];
  for (let i = 0; i <= n; i++) { const t = i / n, s = 4 * sag * t * (1 - t); out.push([a[0] + dr * t + (dz / c) * s, a[1] + dz * t - (dr / c) * s]); }
  return out;
}

function steel(M, F, report) {
  const list = cuts(), f = face(list, report.warnings);
  const foot = [D.bezelFootR, D.bezelZ0], crease = [D.bezelR, D.bezelWallZ], top = [D.bezelR - 0.02, D.bezelEdgeZ], edge = [D.faceR1, D.faceZ1], roll = [];
  for (let i = 0; i <= 6; i++) { const t = i / 6, u = 1 - t; roll.push([u * u * top[0] + 2 * u * t * (D.bezelR - 0.06) + t * t * edge[0], u * u * top[1] + 2 * u * t * (D.faceZ1 - 0.02) + t * t * edge[1]]); }
  const bright = lathe([
    bow(foot, crease, 0.02, 4), bow(crease, top, 0.015, 5), roll,
    bow([D.faceR0, D.faceZ0], [D.bezelInnerR + 0.03, D.bezelInnerZ + 0.04], 0.01, 3),
    [[D.bezelInnerR + 0.03, D.bezelInnerZ + 0.04], [D.bezelInnerR, D.bezelInnerZ], [D.bezelInnerR, D.seatZ - 0.1]],
  ], { segs: SEGS });
  const hidden = lathe([[[D.bezelFootR - 1.4, D.bezelZ0], foot]], { segs: 180 });
  return [
    part(f.top, M.brushed, 'bezel face'), part(f.wall, F.steel, 'bezel scale, edges', { cast: false }), part(f.floor, F.engraved, 'bezel scale, filled', { cast: false }),
    part(bright, F.steel, 'bezel wall and chamfer'), part(hidden, M.dark, 'bezel underside', { cast: false }),
  ];
}

// --- crystal ------------------------------------------------------------------------------------------------------------

/** Puts a soft ceiling on what one crystal shell adds to the picture. (Method: the Ranger's.) */
function capGlare(m, flat) {
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying float vGlassUp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlassUp = abs( normal.z );');
    // after the colour space, because the shells are added to the picture in screen values
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlassUp;')
      .replace('#include <colorspace_fragment>', `#include <colorspace_fragment>
        float glassCap = mix( ${GLASS.wall.toFixed(4)}, ${flat.toFixed(4)}, smoothstep( 0.75, 0.95, vGlassUp ) );
        gl_FragColor.rgb = glassCap * ( 1.0 - exp( - gl_FragColor.rgb / glassCap ) );`);
  };
  m.customProgramCacheKey = () => `black-bay-pro-crystal-${flat.toFixed(4)}`;
}

/** The thick glass seen from the side. `body`: strengths of the wall, its lines and the dome; a Color, because night turns those down. */
function thickGlass() {
  const z = (k) => (D.bezelInnerZ + (D.glassEdgeZ + 0.35 - D.bezelInnerZ) * k).toFixed(3);   // heights as shares of what shows of the wall
  return new THREE.ShaderMaterial({
    name: 'crystalBody',
    uniforms: { tint: { value: new THREE.Color(0.97, 1, 1.02) }, body: { value: new THREE.Color(0.8, 0.4, 0.6) } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying float vZ;
      void main() {
        vec4 w = modelMatrix * vec4( position, 1.0 );
        vN = normal; vZ = position.z;
        vV = ( cameraPosition - w.xyz ) * mat3( modelMatrix );
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `uniform vec3 tint; uniform vec3 body; varying vec3 vN; varying vec3 vV; varying float vZ;
      float line( float z, float w ) { float d = ( vZ - z ) / w; return exp( - d * d ); }
      void main() {
        vec3 n = normalize( vN ), v = normalize( vV );
        float low = 1.0 - abs( v.z ), front = clamp( dot( n, v ), 0.0, 1.0 );
        float bright = max( max( line( ${z(0.92)}, 0.04 ), line( ${z(0.6)}, 0.05 ) ), 0.8 * line( ${z(0.2)}, 0.06 ) );
        float dark = max( max( line( ${z(0.06)}, 0.05 ), 0.55 * line( ${z(0.42)}, 0.06 ) ), 0.4 * line( ${z(0.76)}, 0.04 ) );
        float tone = mix( 0.76, 0.6, front ) + front * ( 0.34 * bright - 0.4 * dark );
        float up = smoothstep( 0.75, 0.97, n.z );
        float a = mix( body.r * pow( low, 4.0 ) + body.g * bright * pow( low, 1.6 ), body.b * pow( low, 12.0 ), up );
        gl_FragColor = vec4( tint * pow( clamp( tone, 0.0, 1.0 ), 2.2 ), clamp( a, 0.0, 1.0 ) );
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, toneMapped: false,
  });
}

function crystal(M) {
  const R = D.glassR, rs = SHOULDER;
  // The dome is a sphere that leaves the shoulder's round without a crease; the shoulder starts rs below the dome's foot.
  let phi = 85 * DEG, re = 0, Rs = 0;
  const z0 = D.glassEdgeZ - rs * 0.55;
  for (let it = 0; it < 12; it++) {
    re = R - rs + rs * Math.cos(phi);
    const h = D.glassTop - (z0 + rs * Math.sin(phi));
    Rs = (re * re + h * h) / (2 * h);
    phi = Math.PI / 2 - Math.asin(re / Rs);
  }
  const run = [0, 0.5, 1].map(k => [R, D.seatZ + (z0 - D.seatZ) * k]);
  for (let k = 1; k <= 14; k++) { const t = phi * (k / 14); run.push([R - rs + rs * Math.cos(t), z0 + rs * Math.sin(t)]); }
  for (let k = 1; k <= 18; k++) { const r = re * (1 - Math.pow(k / 18, 0.85)); run.push([r, D.glassTop - Rs + Math.sqrt(Rs * Rs - r * r)]); }
  const u0 = D.glassTop - D.glassThick, uR = D.seatR0 - 0.35, uEdge = D.seatZ + 0.3, under = [];
  for (let k = 0; k <= 12; k++) { const r = uR * Math.pow(k / 12, 0.9); under.push([r, u0 - 0.35 * (r / uR) ** 2]); }
  for (let k = 1; k <= 7; k++) { const t = (Math.PI / 2) * (k / 7); under.push([uR + 0.33 * Math.sin(t), uEdge + (u0 - 0.35 - uEdge) * Math.cos(t)]); }
  const outer = M.crystal.clone(), inner = M.crystalInner.clone();
  outer.name = 'crystalOuter'; inner.name = 'crystalInner';
  outer.roughness = inner.roughness = 0.08;
  outer.specularIntensity = GLASS.outer; inner.specularIntensity = GLASS.inner;
  capGlare(outer, GLASS.flat); capGlare(inner, GLASS.flat / 2);
  const g = new THREE.Group(), off = { cast: false, receive: false };
  g.name = 'crystal';
  g.add(
    part(lathe([run.map(([r, z]) => [Math.max(0, r - 0.012), z - 0.01])], { segs: 220 }), thickGlass(), 'crystal body', { ...off, order: 18 }),
    part(lathe([under], { segs: 160 }), inner, 'crystal underside', { ...off, order: 19 }),
    part(lathe([run], { segs: 220 }), outer, 'crystal', { ...off, order: 20 }),
  );
  return g;
}

/** What shows between the rehaut and the bezel, through the crystal's foot: a pale steel ring and a hairline of black gasket. */
function seat(M, F) {
  const g0 = D.bezelInnerR - 0.16;
  return [
    part(lathe([[[g0, D.seatZ], [D.seatR0, D.seatZ + 0.02]], [[D.seatR0, D.seatZ + 0.02], [D.seatR0, D.rehautZ - 0.25]]], { segs: 220 }), F.steel, 'crystal seat', { cast: false }),
    part(lathe([[[D.bezelInnerR + 0.05, D.seatZ - 0.03], [g0 - 0.02, D.seatZ - 0.03]]], { segs: 160 }), M.gasket, 'crystal gasket', { cast: false }),
  ];
}

export function buildBezel({ M, F, report }) {
  const group = new THREE.Group();
  group.name = 'bezel';
  const glass = crystal(M);
  group.add(...steel(M, F, report), ...seat(M, F), glass);
  let triangles = 0;
  group.traverse(o => { if (o.isMesh) triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  report.bezel = { triangles, faceDegrees: +(lean / DEG).toFixed(1), numerals: 12 };
  if (triangles > 80000) report.warnings.push(`bezel: ${triangles} triangles, over its 80000`);
  /** The crystal stays when the dial changes, but not the way its reflection is laid over it (FACES in finish.js). */
  const wear = (model) => glass.traverse(({ material: m }) => {
    if (m && m.isMeshPhysicalMaterial) m.blendDst = FACES[model.dial].glass === 'screen' ? THREE.OneMinusSrcColorFactor : THREE.OneFactor;
  });
  return { group, wear };
}
