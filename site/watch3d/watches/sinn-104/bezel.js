// The Sinn 104's countdown bezel and the glass inside it. What turns is the group `ring`: the steel ring with its groups of
// teeth between plain lands, its three slotted screws, the black insert, its print and the luminous triangle. What stays:
// the polished ring round the crystal, the dark seat under the crystal's edge, and the domed crystal.
// Millimetres; +Z faces the viewer, 12 o'clock is +Y. The print is thin flat shapes, not a texture, so it stays sharp close up.
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, gridGeo, lathe, merge, bevelPlate, roundPoly } from '../../kit/geo.js';
import { D } from './dims.js';
import { COL } from './finish.js';

const [BOTTOM, TOP] = D.bezelZ;
// NOT IN DIMS: the teeth, off the maker's front picture unrolled at 24 px a degree. Between two lands lie seven notches,
// 3.2 degrees apart (65.5 to 84.7 degrees), the middle one half way.
const TEETH = { pitch: 3.2, count: 7, floorR: 20.08, floorHalf: 0.18, topHalf: 1.12, landHalf: 4.2 };
const RIM = { inner: 19.56, flat: 20.16, chamferZ: 8.79 };   // [R] the ring's flat top, and where its outer chamfer ends
// NOT IN DIMS: the screws sit in round recesses that break through the ring's lower edge, [R] both side pictures.
const SCREW = { at: [60, 180, 300], z: 7.42, hole: 0.8, head: 0.68, slot: 0.27, turn: [53, 118, 4], face: 20.24 };
// [R] the insert's print, radii; the numerals' tops and bottoms are the research file's.
const PRINT = { lift: 0.02, tick: [16.56, 17.56, 0.23], small: { r: [17.67, 19.24], block: 17.5 }, large: { r: [17.35, 19.28], block: 17.25 }, blockWide: 0.75 };

/** Height of the insert's face at radius r: it rises evenly towards the crystal. */
const insertZ = (r) => D.insertZ[0] + (D.insertZ[1] - D.insertZ[0]) * (r - D.insertR[0]) / (D.insertR[1] - D.insertR[0]);
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const clock = (deg) => (90 - deg) * DEG;      // degrees clockwise from 12, as an angle from 3 o'clock

/** An indexed copy with a grey `color`, so that every piece of a merged mesh has the same attributes. */
function dress(g, tone = () => 1) {
  const p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) c.fill(tone(p.getX(i), p.getY(i), p.getZ(i)), i * 3, i * 3 + 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2));
  if (!g.index) g.setIndex([...Array(p.count).keys()]);
  return g;
}

// ---------------------------------------------------------------------------------------------
// The steel ring

/** How far a notch has cut in at an angle: 0 on a tooth or a land, 1 on a notch's floor. */
function cut(deg) {
  const a = Math.abs(((deg % 30) + 45) % 30 - 15);                      // degrees from the nearest land's middle
  if (a <= TEETH.landHalf) return 0;
  const from15 = 15 - a, d = Math.abs(from15 - Math.round(from15 / TEETH.pitch) * TEETH.pitch);
  return 0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, (d - TEETH.floorHalf) / (TEETH.topHalf - TEETH.floorHalf))));
}

/** The angles of the grid's columns over one twelfth, close together where the outline bends. */
function columns() {
  const one = [-4.2, -4, -2.7, -1.4, 0, 1.4, 2.7, 4, 4.2];
  for (let k = -3; k <= 3; k++) {
    const mid = 15 + k * TEETH.pitch;
    for (const d of [-1.12, -1, -0.86, -0.7, -0.5, -0.3, -0.15, 0, 0.15, 0.3, 0.5, 0.7, 0.86, 1, 1.12]) one.push(mid + d);
    if (k < 3) one.push(mid + TEETH.pitch / 2);
  }
  one.sort((a, b) => a - b);
  return Array.from({ length: 12 }, (_, s) => one.map(a => a + s * 30)).flat();
}

function steelRing() {
  const cols = columns(), n = cols.length, R = D.bezelR, out = [];
  // Each column of the grid is the ring's outline at one angle: r is how far out the tooth, land or notch stands there. The
  // wall between the two chamfers ends exactly where it meets them, so every tooth has clean, crisp ends.
  const reach = cols.map(a => R - (R - TEETH.floorR) * cut(a)), hollow = cols.map(cut);
  const up = (r) => Math.min(1, (R - r) / (R - RIM.flat)) * (TOP - RIM.chamferZ) + RIM.chamferZ;    // the outer chamfer's height at r
  const lowIn = R - 0.12, low = (r) => BOTTOM + 0.13 * Math.max(0, (r - lowIn) / (R - lowIn));      // and the small lower one's
  const lands = SCREW.at.map(d => ((90 - d) + 360) % 360);
  const held = (v) => lands.some(m => Math.abs(((v - m) % 360 + 540) % 360 - 180) <= TEETH.landHalf + 1e-6);
  const grid = (rows, at, tone, skip = false) => {      // at(i, r) gives [r, z]
    const g = gridGeo(rows, n, (i, j, o) => {
      const [r, z] = at(i, reach[j]), a = cols[j] * DEG;
      o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = z;
    }, null, { closedJ: true, flip: true, color: (i, j, o) => { o[0] = o[1] = o[2] = tone(i, hollow[j]); } });
    if (skip) {      // leave out the three lands that hold a screw: screwLand() draws them, with the hole
      const keep = [], ix = g.index.array;
      for (let q = 0; q < ix.length; q += 6) if (!(held(cols[(q / 6) % n]) && held(cols[((q / 6) % n + 1) % n]))) for (let e = 0; e < 6; e++) keep.push(ix[q + e]);
      g.setIndex(keep);
    }
    out.push(g);
  };
  const mix = (a, b, t) => a + (b - a) * t;
  grid(2, (i, r) => (i ? [Math.min(r, lowIn), BOTTOM] : [19.3, BOTTOM]), () => 0.4);
  grid(3, (i, r) => { const q = mix(Math.min(r, lowIn), r, i / 2); return [q, low(q)]; }, (i, h) => 0.8 - 0.3 * h, true);
  grid(5, (i, r) => [r, mix(low(r), up(r), i / 4)], (i, h) => 1 - 0.5 * h, true);
  grid(4, (i, r) => { const q = mix(r, Math.min(r, RIM.flat), i / 3); return [q, up(q)]; }, () => 1);
  grid(3, (i, r) => [mix(Math.min(r, RIM.flat), RIM.inner + 0.06, i / 2), TOP], () => 1);
  grid(3, (i) => [[RIM.inner + 0.06, TOP], [RIM.inner + 0.015, TOP - 0.02], [RIM.inner, TOP - 0.07]][i], () => 1);
  grid(2, (i) => [RIM.inner, i ? 8.85 : TOP - 0.07], () => 0.4);
  return out;
}

/** One land with its recess and its slotted screw. Built at 3 o'clock: +X out, Y along the rim. */
function screwLand(k) {
  const R = D.bezelR, half = TEETH.landHalf * DEG * R, h = SCREW.hole, zc = SCREW.z, top = RIM.chamferZ, out = [];
  const on = (s, z, r = R) => [r * Math.cos(s / R), r * Math.sin(s / R), z];
  const a0 = Math.asin((BOTTOM - zc) / h), angles = [Math.atan2(top - zc, half), Math.atan2(top - zc, -half), Math.atan2(BOTTOM - zc, half), Math.PI - Math.atan2(BOTTOM - zc, half)];
  for (let i = 0; i <= 40; i++) angles.push(a0 + (Math.PI - 2 * a0) * i / 40);
  angles.sort((a, b) => a - b);
  const edge = (a) => {               // from the hole's middle to the land's border
    const c = Math.cos(a), s = Math.sin(a);
    return Math.min(c ? half / Math.abs(c) : 1e9, s > 0 ? (top - zc) / s : s < 0 ? (BOTTOM - zc) / s : 1e9);
  };
  const n = angles.length;
  // the land's face, with a narrow bevel round the hole
  const face = gridGeo(5, n, (i, j, o) => {
    const a = angles[j], e = Math.max(edge(a), h + 1e-4), q = i === 0 ? h : i === 1 ? Math.min(h + 0.05, e) : h + 0.05 + Math.max(0, e - h - 0.05) * (i - 1) / 3;
    [o[0], o[1], o[2]] = on(q * Math.cos(a), zc + q * Math.sin(a), i === 0 ? R - 0.04 : R);
  }, null, { flip: false });
  const p = face.attributes.position, nn = face.attributes.normal;
  for (let i = 0; i < 5; i++) for (let j = 0; j < n; j++) {
    const v = i * n + j, r = Math.hypot(p.getX(v), p.getY(v)), a = angles[j], b = i === 0 ? 0.7 : 0;
    const m = new THREE.Vector3(p.getX(v) / r, p.getY(v) / r - b * Math.cos(a), -b * Math.sin(a)).normalize();
    nn.setXYZ(v, m.x, m.y, m.z);
  }
  out.push(dress(face));
  out.push(dress(gridGeo(2, n, (i, j, o) => { const a = angles[j], s = on(h * Math.cos(a), zc + h * Math.sin(a), R - 0.04); o[0] = i ? 19.7 : s[0]; o[1] = s[1]; o[2] = s[2]; }, null, { flip: false }), x => 0.35 + 0.35 * smooth(19.7, 20.5, x)));
  // the screw: two halves of a round head with the slot between them, standing on a dark floor
  const lay = (g) => { g.rotateX(SCREW.turn[k] * DEG); g.translate(0, 0, zc); return g; };
  const stand = (g) => { g.rotateZ(Math.PI / 2); g.rotateY(Math.PI / 2); return g; };       // from +Z up to +X out
  const a1 = Math.asin(SCREW.slot / 2 / SCREW.head), halfDisc = [];
  for (let i = 0; i <= 24; i++) { const a = a1 + (Math.PI - 2 * a1) * i / 24; halfDisc.push([SCREW.head * Math.cos(a), SCREW.head * Math.sin(a)]); }
  for (const turn of [0, Math.PI]) {
    const g = bevelPlate(halfDisc, 19.7, SCREW.face, 0.05);
    g.rotateZ(turn);
    out.push(lay(stand(dress(g, (x, y, z) => (z < 19.9 ? 0.4 : 1)))));
  }
  const floor = (r, x, tone) => lay(stand(dress(new THREE.CircleGeometry(r, 32).translate(0, 0, x), () => tone)));
  out.push(floor(SCREW.head - 0.02, SCREW.face - 0.24, 0.45), floor(h, 19.72, 0.3));
  return out.map(g => g.rotateZ(clock(SCREW.at[k])));
}

// ---------------------------------------------------------------------------------------------
// The print. The numerals are drawn from the maker's front picture, unrolled at 90 px a millimetre: a plain grotesque with
// round bowls and a one with a slanted flag. Units here are those pixels, from the left and from the top; a numeral is 173 tall.

const TALL = 173, W = 15.5;                 // W: half a stroke
const TYPE = {
  0: { w: 122, ring: { c: [61, 86.5], outer: [61, 86.5], inner: [28.5, 59.5], n: 2.25 } },
  1: { w: 75, poly: [[73, 0], [73, 173], [40, 173], [40, 42], [17, 64], [0, 46], [45, 0]] },
  2: { w: 122, lines: [{ arc: [65, 55, 41.5, 41], from: 186, to: -45, then: [[17, 158]] }], poly: [[0, 146], [122, 146], [122, 173], [0, 173]] },
  3: { w: 124, lines: [{ arc: [64, 47.5, 37, 33.5], from: 189, to: -90 }, { arc: [61.5, 120, 47, 39], from: 90, to: -187 }], poly: [[47, 69], [70, 69], [70, 95], [47, 95]] },
  4: { w: 130, poly: [[110, 0], [110, 109], [130, 109], [130, 139], [110, 139], [110, 173], [77, 173], [77, 139], [0, 139], [0, 117], [86, 0]], hole: [[77, 109], [77, 46], [33, 109]] },
  5: { w: 125, lines: [{ arc: [64, 113, 45, 45], from: 150, to: -171 }], poly: [[13, 0], [119, 0], [119, 28], [42, 28], [38, 96], [7, 96]] },
};
const GAP = { 55: 6, 50: 13, 45: 11, 40: 12, 35: 10, 30: 13, 25: 6, 20: 7, 15: 32, 10: 32 };   // between a pair, in the same units

/** A flat set of triangles [[x, y], ...] for one numeral, y up, its left edge at 0 and its middle height at 0. */
function numeral(ch) {
  const t = TYPE[ch], tris = [], fix = ([x, y]) => [x, TALL / 2 - y];
  const strip = (a, b) => { for (let i = 0; i < a.length - 1; i++) tris.push([a[i], b[i], b[i + 1]], [a[i], b[i + 1], a[i + 1]]); };
  if (t.ring) {
    const { c, outer, inner, n } = t.ring, sup = (r, i) => {
      const a = TAU * i / 72, x = Math.cos(a), y = Math.sin(a), k = (Math.abs(x) ** n + Math.abs(y) ** n) ** (-1 / n);
      return fix([c[0] + r[0] * k * x, c[1] - r[1] * k * y]);
    };
    const at = [...Array(73).keys()];
    strip(at.map(i => sup(inner, i)), at.map(i => sup(outer, i)));
  }
  for (const l of t.lines || []) {
    const [cx, cy, rx, ry] = l.arc, mid = [], n = 48;
    for (let i = 0; i <= n; i++) { const a = (l.from + (l.to - l.from) * i / n) * DEG; mid.push([cx + rx * Math.cos(a), cy - ry * Math.sin(a)]); }
    const last = mid[n];
    if (l.then) for (let i = 1; i <= 4; i++) mid.push([last[0] + (l.then[0][0] - last[0]) * i / 4, last[1] + (l.then[0][1] - last[1]) * i / 4]);
    const side = (s) => mid.map((p, i) => {
      const a = mid[Math.max(0, i - 1)], b = mid[Math.min(mid.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], k = Math.hypot(dx, dy);
      return fix([p[0] + s * W * dy / k, p[1] - s * W * dx / k]);
    });
    strip(side(1), side(-1));
  }
  if (t.poly) {
    const v = p => new THREE.Vector2(...p), hole = t.hole || [], all = [...t.poly, ...hole];
    for (const f of THREE.ShapeUtils.triangulateShape(t.poly.map(v), t.hole ? [hole.map(v)] : [])) tris.push(f.map(i => fix(all[i])));
  }
  return tris;
}

/** Flat triangles in millimetres (x across, y outward from radius r) laid on the insert at a clock angle. */
function onInsert(tris, r, deg, P) {
  const a = clock(deg), c = Math.cos(a), s = Math.sin(a);
  for (const t of tris) {
    const w = (t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[2][0] - t[0][0]) * (t[1][1] - t[0][1]);
    for (const [x, y] of w > 0 ? t : [t[0], t[2], t[1]]) {
      const q = r + y, X = q * c + x * s, Y = q * s - x * c;
      P.push(X, Y, insertZ(Math.hypot(X, Y)) + PRINT.lift);
    }
  }
}

/** A small bar with its corners just rounded, from radius r0 to r1. */
function bar(r0, r1, wide, deg, P) {
  const h = (r1 - r0) / 2, w = wide / 2, p = roundPoly([[-w, -h], [w, -h], [w, h], [-w, h]], 0.035, 3), tris = [];
  for (let i = 1; i < p.length - 1; i++) tris.push([p[0], p[i], p[i + 1]]);
  onInsert(tris, r0 + h, deg, P);
}

function print() {
  const P = [];
  let ticks = 0, numbers = 0;
  for (let m = 1; m < 60; m++) {
    if (m % 5) { bar(PRINT.tick[0], PRINT.tick[1], PRINT.tick[2], m * 6, P); ticks++; continue; }
    const value = 60 - m, size = value % 10 ? PRINT.small : PRINT.large, [r0, r1] = size.r;      // a countdown: 55 at 1 o'clock, 5 at 11
    bar(PRINT.tick[0], size.block, PRINT.blockWide, m * 6, P);
    const str = String(value), k = (r1 - r0) / TALL, wide = [...str].reduce((s, ch) => s + TYPE[ch].w, 0) + (str.length > 1 ? GAP[value] : 0);
    let left = -wide / 2;
    for (const ch of str) {
      onInsert(numeral(ch).map(t => t.map(([x, y]) => [(x + left) * k, y * k])), (r0 + r1) / 2, m * 6, P);
      left += TYPE[ch].w + (GAP[value] || 0);
    }
    numbers++;
  }
  const g = new THREE.BufferGeometry(), N = new Float32Array(P.length), tilt = Math.atan2(D.insertZ[0] - D.insertZ[1], D.insertR[1] - D.insertR[0]);
  for (let i = 0; i < P.length; i += 3) { const r = Math.hypot(P[i], P[i + 1]); N[i] = P[i] / r * Math.sin(tilt); N[i + 1] = P[i + 1] / r * Math.sin(tilt); N[i + 2] = Math.cos(tilt); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setIndex([...Array(P.length / 3).keys()]);
  return { g, ticks, numbers };
}

/** The luminous triangle at 12: flat, a little proud of the insert, its corners round. The normals of its soft edge lean only a
 *  little, so that the edge does not draw a stepped line of its own beside the outline. */
function triangle() {
  const g = bevelPlate(roundPoly([[-1.88, 19.2, 0.16], [0, 16.77, 0.23], [1.88, 19.2, 0.16]], 0.2, 8), -0.05, 0.055, 0.05), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + insertZ(Math.hypot(p.getX(i), p.getY(i))));
  g.computeVertexNormals();
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) {
    if (n.getZ(i) < -0.5) continue;
    const x = n.getX(i) * 0.25, y = n.getY(i) * 0.25, l = Math.hypot(x, y, 1);
    n.setXYZ(i, x / l, y / l, 1 / l);
  }
  return g;
}

// ---------------------------------------------------------------------------------------------
// The crystal

/** Thick glass seen edge-on. The two additive shells cannot show against a pale page, so from the side, and only from
 *  there, the dome gets a grey body. `body` is a Color because the night view turns a material's colours down. */
function glassBody() {
  return new THREE.ShaderMaterial({
    name: 'crystal body', transparent: true, depthWrite: false, toneMapped: false,
    uniforms: { tint: { value: new THREE.Color(0.8, 0.81, 0.8) }, body: { value: new THREE.Color(0.7, 0, 0) } },
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main() {
        vec4 w = modelMatrix * vec4( position, 1.0 );
        vN = normal; vV = ( cameraPosition - w.xyz ) * mat3( modelMatrix );
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `uniform vec3 tint; uniform vec3 body; varying vec3 vN; varying vec3 vV;
      void main() {
        vec3 v = normalize( vV );
        float low = 1.0 - abs( v.z ), tone = 0.82 + 0.18 * clamp( 1.0 - 4.0 * dot( normalize( vN ), v ), 0.0, 1.0 );
        gl_FragColor = vec4( pow( tint * tone, vec3( 2.2 ) ), body.r * pow( low, 12.0 ) );
        #include <colorspace_fragment>
      }`,
  });
}

function crystal(M) {
  const R = D.crystalR, edge = R - 0.06, rise = D.glassTop - D.glassEdge, ball = (edge * edge + rise * rise) / (2 * rise);
  const dome = [];
  for (let i = 0; i <= 24; i++) { const r = edge * (1 - i / 24); dome.push([r, D.glassTop - ball + Math.sqrt(ball * ball - r * r)]); }
  const rim = [[R, D.glassUnder + 0.1], [R, D.glassEdge - 0.06]], bevel = [[R, D.glassEdge - 0.06], [edge, D.glassEdge]];
  const outer = M.crystal.clone(), inner = M.crystalInner.clone();
  outer.specularIntensity = 0.1; inner.specularIntensity = 0.04;        // coated on both sides [M]: the kit's 0.2 veils a white dial
  const part = (g, mat, name, order) => { const m = new THREE.Mesh(g, mat); m.name = name; m.renderOrder = order; return m; };
  const body = glassBody();
  return {
    meshes: [
      part(lathe([[[0, D.glassUnder], [R / 2, D.glassUnder], [R - 0.02, D.glassUnder]]], { segs: 128 }), inner, 'crystal underside', 19),
      part(lathe([[...rim], dome].map(run => run.map(([r, z]) => [Math.max(0, r - 0.01), z - 0.01])), { segs: 200 }), body, 'crystal body', 18),
      part(lathe([rim, bevel, dome], { segs: 200 }), outer, 'crystal', 20),
    ],
    materials: [outer, inner, body],
  };
}

/** The polished ring that holds the crystal, and the dark seat that shows through the crystal's edge. Both stand still. */
function crystalRing() {
  const [seat, R] = D.ringR, z = D.ringZ, lip = D.crystalR + 0.06;
  const steel = lathe([
    [[R, 9.2], [R, z - 0.17]],
    [[R, z - 0.17], [R - 0.015, z - 0.14], [R - 0.13, z - 0.02], [R - 0.17, z]],
    [[R - 0.17, z], [lip + 0.1, z + 0.02]],
    [[lip + 0.1, z + 0.02], [lip + 0.03, z], [lip, z - 0.06]],
    [[lip, z - 0.06], [lip, 9.24]],
  ], { segs: 300, shade: (r, h) => (h < 9.3 ? 0.35 : 1) });
  const dark = lathe([[[lip + 0.02, 9.3], [seat, 9.26]], [[seat, 9.26], [seat, 9.05]]], { segs: 200 });
  return { steel, dark };
}

export function buildBezel({ M, F, report }) {
  const group = new THREE.Group(), ring = new THREE.Group();
  group.name = 'bezel'; ring.name = 'bezel ring';
  const own = [], keep = (m, name) => { m.name = name; own.push(m); return m; };
  let triangles = 0;
  const add = (to, g, mat, name, { cast = true, receive = true } = {}) => {
    const m = new THREE.Mesh(g, mat);
    m.name = name; m.castShadow = cast; m.receiveShadow = receive;
    triangles += (g.index ? g.index.count : g.attributes.position.count) / 3;
    to.add(m);
  };

  const [ri, ro] = D.insertR, marks = print();
  add(ring, merge([...steelRing(), ...SCREW.at.flatMap((_, k) => screwLand(k))]), F.steelAO, 'bezel steel');
  add(ring, lathe([
    [[ro, 8.9], [ro, D.insertZ[1] - 0.05]],
    [[ro, D.insertZ[1] - 0.05], [ro - 0.02, D.insertZ[1] - 0.015], [ro - 0.08, insertZ(ro - 0.08)]],
    [[ro - 0.08, insertZ(ro - 0.08)], [(ri + ro) / 2, insertZ((ri + ro) / 2)], [ri + 0.06, insertZ(ri + 0.06)]],
    [[ri + 0.06, insertZ(ri + 0.06)], [ri + 0.015, D.insertZ[0] - 0.03], [ri, D.insertZ[0] - 0.08], [ri, 9.2]],
  ], { segs: 300 }), F.insert, 'bezel insert');
  // the black line round the insert, and the floor between it and the crystal's ring
  add(ring, lathe([[[RIM.inner + 0.03, 8.97], [ro - 0.03, 8.97]], [[ri + 0.03, 9.3], [D.ringR[1] - 0.03, 9.3]]], { segs: 200 }), M.gasket, 'bezel gaps', { cast: false });
  add(ring, marks.g, keep(new THREE.MeshStandardMaterial({ color: COL.numeral, metalness: 0, roughness: 0.6, envMapIntensity: 0.55 }), 'bezel print'), 'bezel print', { cast: false });
  add(ring, triangle(), F.lume, 'bezel triangle', { cast: false });
  group.add(ring);

  const hold = crystalRing(), glass = crystal(M);
  add(group, hold.steel, F.steelAO, 'crystal ring');
  // [R] through the crystal's edge the seat shows a deep blue-black with a soft sheen
  add(group, hold.dark, keep(new THREE.MeshPhysicalMaterial({ color: 0x10121a, metalness: 0.2, roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.2 }), 'glass seat'), 'glass seat', { cast: false });
  for (const m of glass.meshes) { triangles += m.geometry.index.count / 3; group.add(m); }
  own.push(...glass.materials);

  const must = (ok, what) => { if (!ok) report.warnings.push(`bezel: ${what}`); };
  must(marks.ticks === 48 && marks.numbers === 11, `${marks.ticks} minute ticks and ${marks.numbers} numerals, not 48 and 11`);
  const notches = columns().filter(a => cut(a) > 0.9999 && cut(a - 0.2) < 0.9999 && cut(a + 0.2) < 0.9999).length;
  must(notches === 12 * TEETH.count, `${notches} notches, not ${12 * TEETH.count}`);
  must(PRINT.large.r[1] < ro - 0.1 && PRINT.tick[0] > ri, 'the print runs off the insert');
  must(D.crystalR < D.ringR[1], 'the crystal is wider than its ring');
  must(triangles < 130000, `${triangles} triangles`);
  report.bezelBuild = { triangles, meshes: ring.children.length + group.children.length - 1 };
  return { group, ring, dispose() { for (const m of own) m.dispose(); } };
}
