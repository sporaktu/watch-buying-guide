// The head without its dial: mid-case, lugs, scalloped bezel, crystal, crown and pushers.
// Shapes after Breitling's front, three-quarter and rolled pictures of the AB0139241C1A1, and the case macros in
// aBlogtoWatch and Fratello (NOTES.md has the addresses).
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, gridGeo, lathe, merge } from '../../kit/geo.js';
import { D, lugTop, lugUnder } from './dims.js';
import { facets } from './applied.js';
import { SCRIPT_B, penStroke } from './emblem.js';

// receive: false on the broad polished faces: a mirror shows no cast shadow, and the shadow map's steps showed on them.
function part(geo, mat, name, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

/** Mid-case: a brushed band with polished edge chamfers, slightly barrelled. */
function midCase(M) {
  const R = D.caseR, T = D.caseTop;
  const band = lathe([[
    [R - 0.13, 0.55], [R - 0.05, 1.3], [R, 2.1], [R, 2.9], [R - 0.05, 3.7], [R - 0.13, T - 0.55],
  ]], { segs: 240, rRef: R });
  const edges = lathe([
    [[R - 0.62, 0], [R - 0.5, 0.06], [R - 0.2, 0.36], [R - 0.13, 0.55]],
    [[R - 0.13, T - 0.55], [R - 0.2, T - 0.36], [R - 0.5, T - 0.06], [R - 0.62, T]],
  ], { segs: 240 });
  const flats = lathe([
    [[D.backR - 0.4, 0], [R - 0.62, 0]],
    [[R - 0.62, T], [18.2, T]],
  ], { segs: 240 });
  return [part(band, M.brushed, 'case band'), part(edges, M.polished, 'case chamfers'), part(flats, M.brushed, 'case flats')];
}

// ---------------------------------------------------------------------------------------------
// lugs

/** Value at t along a table of [t, value], smooth between the entries. */
function along(table, t) {
  let i = 0;
  while (i < table.length - 2 && t > table[i + 1][0]) i++;
  const p = (k) => table[Math.min(table.length - 1, Math.max(0, k))];
  const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)], w = c[0] - b[0], u = Math.min(1.2, (t - b[0]) / w);
  const m0 = c === a ? 0 : (c[1] - a[1]) / (c[0] - a[0]) * w, m1 = d === b ? 0 : (d[1] - b[1]) / (d[0] - b[0]) * w;
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * b[1] + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * c[1] + (u3 - u2) * m1;
}
// The lug from the front, [y, x]: the ridge where the flat top meets the bevel, and the outer edge, which runs out of the
// round of the case near y = 11 [R, to about 0.1 mm]; below that the lug lies inside the case. Then [y, drop]: how far the bevel falls [E, from the side macros].
const RIDGE = [[9, 16.9], [10, 16.45], [12, 15.35], [14, 14.6], [17, 13.75], [19.6, 13.0], [22.5, 12.3], [23.1, 12.15]];
const OUTER = [[9, 17.3], [10, 16.92], [12, 15.95], [14, 15.2], [17, 14.3], [19.6, 13.55], [21, 13.25], [22, 13.1], [23.1, 12.95]];
const DROP = [[9, 0.3], [12, 0.45], [15, 0.7], [18, 0.95], [21, 1.1], [23.1, 1.15]];
const LUG_FROM = 9.2, STATIONS = 48, SLANT = 1.1 / 2.1;

/** One lug, for x > 0 and y > 0, then mirrored: polished top, bevel, end and underside, a flank brushed along the lug. */
function lug(sx, sy) {
  const inner = D.lugGap / 2;
  // stations run square to the lug at the case and turn to lie along its slanted end at the tip
  const y0 = (i) => LUG_FROM + (D.lugTipY - LUG_FROM) * (i / (STATIONS - 1));
  const slant = (y) => SLANT * Math.pow(Math.min(1, Math.max(0, (y - 16) / (D.lugTipY - 16))), 1.5);
  const on = (table, i) => {        // the point of an edge that lies on station i, as [x, y]
    let y = y0(i), x = inner;
    for (let k = 0; k < 12; k++) { x = along(table, y); y = y0(i) - slant(y0(i)) * (x - inner); }
    return [x, y];
  };
  const edges = Array.from({ length: STATIONS }, (_, i) => {
    const r = on(RIDGE, i), o = on(OUTER, i), drop = along(DROP, y0(i));
    const start = Math.max(0, 1 - (o[1] - LUG_FROM) / 3);        // the lower edge, too, starts inside the case
    const hi = lugTop(o[1]) - drop, lo = lugUnder(o[1]) + 0.3 * start, x = o[0] - 0.15 * start;
    return {
      a: [inner, y0(i), lugTop(y0(i))], r: [...r, lugTop(r[1])], o: [...o, hi],
      m: [o[0] - 0.02, o[1], (hi + lo) / 2], f: [x - 0.09, o[1], lo + 0.45],
      g: [x - 0.18, o[1], lo + 0.17], h: [x - 0.42, o[1], lo], b: [inner, y0(i), lugUnder(y0(i))],
    };
  });
  const run = [0];
  for (let i = 1; i < STATIONS; i++) run.push(run[i - 1] + Math.hypot(...[0, 1, 2].map(k => edges[i].o[k] - edges[i - 1].o[k])));
  // a strip between rows of edge points, facing `out`; the normals are taken from the surface itself
  const strip = (keys, out) => {
    const build = (flip) => gridGeo(STATIONS, keys.length, (i, j, v) => {
      const p = edges[i][keys[j]]; v[0] = sx * p[0]; v[1] = sy * p[1]; v[2] = p[2];
    }, (i, j, v) => {
      const p = edges[i][keys[j]], q = edges[i][keys[0]];
      v[0] = run[i] / BRUSH_TILE; v[1] = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) / BRUSH_TILE;
    }, { flip });
    const g = build(false), n = g.attributes.normal, k = (STATIONS >> 1) * keys.length;
    return n.getX(k) * sx * out[0] + n.getY(k) * sy * out[1] + n.getZ(k) * out[2] > 0 ? g : build(true);
  };
  // A polished face between two edges, swelling by `rise` mm in the middle, so that a reflection runs along it instead of
  // filling it with one grey [E]. The swell dies out at the tip, where the flat end face meets it.
  const swell = (from, to, rise, out) => {
    const nj = 9, l = Math.hypot(...out);
    const build = (flip) => gridGeo(STATIONS, nj, (i, j, v) => {
      const p = edges[i][from], q = edges[i][to], t = j / (nj - 1);
      const h = rise * 4 * t * (1 - t) * Math.min(1, (STATIONS - 1 - i) / 6) / l;
      v[0] = sx * (p[0] + (q[0] - p[0]) * t + h * out[0]); v[1] = sy * (p[1] + (q[1] - p[1]) * t + h * out[1]); v[2] = p[2] + (q[2] - p[2]) * t + h * out[2];
    }, null, { flip });
    const g = build(false), n = g.attributes.normal, k = (STATIONS >> 1) * nj + (nj >> 1);
    return n.getX(k) * sx * out[0] + n.getY(k) * sy * out[1] + n.getZ(k) * out[2] > 0 ? g : build(true);
  };
  const tip = edges[STATIONS - 1];
  const end = ['a', 'r', 'o', 'f', 'g', 'h', 'b'].map(k => [sx * tip[k][0], sy * tip[k][1], tip[k][2]]);
  const plain = (g) => g.toNonIndexed();
  return {
    polished: [
      plain(swell('a', 'r', 0.07, [0, 0, 1])), plain(swell('r', 'o', 0.05, [1, 0, 0.8])),
      plain(strip(['f', 'g', 'h'], [1, 0, -1])), plain(strip(['h', 'b'], [0, 0, -1])),
      facets([sx * sy > 0 ? end.reverse() : end]),
    ],
    brushed: [strip(['o', 'm', 'f'], [1, 0, 0]), strip(['b', 'a'], [-1, 0, 0])],
  };
}

function lugs(M) {
  const all = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([x, y]) => lug(x, y));
  return [
    part(merge(all.flatMap(l => l.polished)), M.polished, 'lug tops and bevels', { receive: false }),
    part(merge(all.flatMap(l => l.brushed)), M.brushed, 'lug flanks'),
  ];
}

// ---------------------------------------------------------------------------------------------
// bezel

/** Height of the bezel's top at radius r: nearly flat, then rolling over to the outside. */
function bezelTop(r) {
  const u = Math.max(0, (r - D.bezelInR) / (D.beadTop - D.bezelInR));
  return D.bezelZ1 + 0.03 - 0.05 * (1 - u) * (1 - u) - 0.55 * Math.pow(u, 3.2);
}

/** Bezel: a polished ring with 56 rounded grooves cut down its edge, satin inside, and the grey wall under the glass. */
function bezel(M) {
  const n = D.beads, step = TAU / n, R = D.beadTop, half = D.scallopHalf / R, low = 5.55;
  // the outline of one groove and of the land after it, as [angle, radius] from the groove's middle
  const groove = [], land = [];
  for (let i = 0; i <= 14; i++) { const a = Math.PI * (i / 14); groove.push([-half * Math.cos(a), R - D.scallopDepth * Math.sin(a)]); }
  for (let i = 0; i <= 5; i++) land.push([half + (step - 2 * half) * (i / 5), R]);
  const lands = [], grooves = [], tops = [];
  const wall = (line, at, rows, shade) => gridGeo(rows.length, line.length, (i, j, v) => {
    const [a, r] = line[j], z = rows[i](r), rr = r - (z < low ? (low - z) * 0.8 : 0);
    v[0] = rr * Math.cos(at + a); v[1] = rr * Math.sin(at + a); v[2] = z;
  }, (i, j, v) => { v[0] = rows[i](line[j][1]) / BRUSH_TILE; v[1] = (at + line[j][0]) * R / BRUSH_TILE; },
  { flip: false, color: (i, j, v) => { v[0] = v[1] = v[2] = shade(i, line[j][1]); } });
  const rows = [() => D.bezelZ0 + 0.1, () => low, () => (low + D.bezelZ1) / 2, bezelTop];
  // The top is one turned face, so its normals come from the profile: worked out piece by piece they left 56 fine seams.
  const top = (line, at) => {
    const g = gridGeo(15, line.length, (i, j, v) => {
      const [a, r] = line[j], q = D.bezelInR + (r - D.bezelInR) * (i / 14);
      v[0] = q * Math.cos(at + a); v[1] = q * Math.sin(at + a); v[2] = bezelTop(q);
    }, (i, j, v) => { v[0] = v[1] = 0; }, { color: (i, j, v) => { v[0] = v[1] = v[2] = 1; } });
    const p = g.attributes.position, m = g.attributes.normal, up = m.getZ(8) > 0 ? 1 : -1;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), q = Math.hypot(x, y), fall = (bezelTop(q - 0.005) - bezelTop(q + 0.005)) / 0.01, l = up / Math.hypot(1, fall);
      m.setXYZ(i, fall * x / q * l, fall * y / q * l, l);
    }
    return g;
  };
  for (let k = 0; k < n; k++) {
    const at = k * step;                 // a groove is centred on 3 o'clock and on 12, as on the watch [R]
    lands.push(wall(land, at, rows, (i) => (i === 0 ? 0.55 : 1)));
    grooves.push(wall(groove, at, rows, (i, r) => (i === 0 ? 0.35 : 1 - 0.5 * (R - r) / D.scallopDepth)));
    tops.push(top([...groove, ...land.slice(1)], at));
  }
  const fix = (g, out) => {              // turn the faces outward whichever way the grid came out
    const p = g.attributes.position, m = g.attributes.normal;
    if (out(p, m) > 0) return g;
    for (let i = 0; i < m.count; i++) m.setXYZ(i, -m.getX(i), -m.getY(i), -m.getZ(i));
    const x = g.index.array;
    for (let i = 0; i < x.length; i += 3) { const t = x[i]; x[i] = x[i + 1]; x[i + 1] = t; }
    return g;
  };
  const outward = (p, m) => p.getX(8) * m.getX(8) + p.getY(8) * m.getY(8), upward = (p, m) => m.getZ(8);
  const satin = M.satin.clone();
  satin.vertexColors = true;

  const inside = lathe([[[D.glassR, D.bezelZ1 - 0.02], [D.bezelInR, bezelTop(D.bezelInR)]]], { segs: 200 });
  const seat = lathe([[[19.3, D.bezelZ1 - 0.02], [19.24, D.bezelZ1 - 0.14]]], { segs: 200 });
  const neck = lathe([[[19.4, D.caseTop - 0.05], [19.4, D.bezelZ0 + 0.12]], [[19.3, D.bezelZ0 + 0.1], [20.2, D.bezelZ0 + 0.1]]], { segs: 160 });
  const rehaut = lathe([[[19.26, D.bezelZ1 - 0.12], [D.ringR1 + 0.06, D.ringZ1 + 0.02]], [[D.ringR1 + 0.06, D.ringZ1 + 0.02], [D.ringR1 - 0.02, D.ringZ1 - 0.12]]], { segs: 240 });
  neck.computeVertexNormals();
  const g = new THREE.Group();
  g.name = 'bezel';
  const dark = M.dark.clone();
  dark.side = THREE.DoubleSide;
  g.add(
    part(merge([fix(merge(lands), outward), fix(merge(tops), upward)]), M.polishedAO, 'bezel ring', { receive: false }),
    part(fix(merge(grooves), outward), satin, 'bezel grooves'),
    part(merge([inside, seat, neck]), dark, 'bezel joints', { cast: false }),
    part(rehaut, M.rehaut, 'bezel inner wall', { cast: false }),
  );
  return g;
}

// ---------------------------------------------------------------------------------------------
// crystal

// The two shells below only add light, so against a pale page they cannot show, and three.js does not bend light. The
// thickness of the glass is therefore painted, as on the Ranger: a grey body with the bright and dark lines a thick edge
// shows. It is there only from the side and thins out fast as the eye rises, so it never lies on the dial.
// `body` holds three strengths (wall, lines, dome); it is a Color because night turns Color uniforms down.
function thickGlass() {
  const z = (v) => v.toFixed(3), W = D.glassWall, B = D.bezelZ1;
  return new THREE.ShaderMaterial({
    name: 'navitimerCrystalBody',
    uniforms: { tint: { value: new THREE.Color(0.96, 0.98, 1) }, body: { value: new THREE.Color(0.85, 0.4, 0.7) } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying float vZ;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vN = normal; vZ = position.z;
        vV = (cameraPosition - w.xyz) * mat3(modelMatrix);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `uniform vec3 tint; uniform vec3 body; varying vec3 vN; varying vec3 vV; varying float vZ;
      float line(float z, float w) { float d = (vZ - z) / w; return exp(-d * d); }
      void main() {
        vec3 n = normalize(vN), v = normalize(vV);
        float low = 1.0 - abs(v.z), front = clamp(dot(n, v), 0.0, 1.0);
        float bright = max(line(${z(W - 0.06)}, 0.045), line(${z(B + 0.12)}, 0.05));
        float dark = max(line(${z(B + 0.02)}, 0.05), 0.45 * line(${z((W + B) / 2)}, 0.07));
        float tone = mix(0.74, 0.6, front) + front * (0.36 * bright - 0.42 * dark);
        float up = smoothstep(0.75, 0.97, n.z);
        float a = mix(body.r * pow(low, 5.0) + body.g * bright * pow(low, 1.6), body.b * pow(low, 14.0), up);
        gl_FragColor = vec4(tint * pow(clamp(tone, 0.0, 1.0), 2.2), clamp(a, 0.0, 1.0));
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, toneMapped: false,
  });
}

/** Puts a soft ceiling on what one shell of the crystal adds: `top` where it lies flat, `wall` where it turns down. */
function capGlare(m, top, wall) {
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vGlassUp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlassUp = abs( normal.z );');
    // after the colour space, because the shells are added to the picture in screen values
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGlassUp;')
      .replace('#include <colorspace_fragment>', `#include <colorspace_fragment>
        float glassCap = mix( ${wall.toFixed(4)}, ${top.toFixed(4)}, smoothstep( 0.75, 0.95, vGlassUp ) );
        gl_FragColor.rgb = glassCap * ( 1.0 - exp( - gl_FragColor.rgb / glassCap ) );`);
  };
  m.customProgramCacheKey = () => `navitimer-crystal-${top.toFixed(4)}`;
}

/** Crystal: a domed sapphire with an upright edge and a rounded shoulder: two reflecting shells and a painted body. */
function crystal(M) {
  const R = D.glassR - 0.03, edge = R - 0.42, rise = D.glassApex - D.glassWall;
  const S = (edge * edge + rise * rise) / (2 * rise);
  const dome = (r) => D.glassApex - S + Math.sqrt(S * S - r * r);
  const lean = Math.asin(edge / S);      // the shoulder ends on the dome's own slope
  const outer = [[R, D.bezelZ1 - 0.1], [R, D.glassWall - 0.42]];
  const span = Math.PI / 2 - lean, rx = R - edge, k = rx / (1 - Math.sin(lean));
  for (let i = 1; i <= 8; i++) { const a = span * i / 8; outer.push([R - k * (1 - Math.cos(a)), D.glassWall - 0.42 + 0.42 * Math.sin(a) / Math.sin(span)]); }
  outer[outer.length - 1] = [edge, dome(edge)];
  for (let i = 1; i <= 30; i++) { const r = edge * (1 - i / 30); outer.push([r, dome(r)]); }
  const inner = [], thick = 1.5;
  for (let i = 0; i <= 26; i++) { const r = (R - 0.7) * (1 - i / 26); inner.push([r, dome(r) - thick + 0.3 * (r / R) ** 2]); }
  const over = M.crystal.clone(), under = M.crystalInner.clone();
  over.name = 'navitimerCrystal'; under.name = 'navitimerCrystalInner';
  capGlare(over, 0.16, 0.5);
  capGlare(under, 0.08, 0.25);
  const g = new THREE.Group();
  g.name = 'crystal';
  const off = { cast: false, receive: false };
  const add = (geo, mat, name, order) => { const m = part(geo, mat, name, off); m.renderOrder = order; g.add(m); };
  add(lathe([outer.map(([r, z]) => [Math.max(0, r - 0.01), z - 0.01])], { segs: 200 }), thickGlass(), 'crystal body', 18);
  add(lathe([inner], { segs: 120 }), under, 'crystal underside', 19);
  add(lathe([outer], { segs: 200 }), over, 'crystal', 20);
  return g;
}

// ---------------------------------------------------------------------------------------------
// crown and pushers, built along +Z and then turned to point outward

/** The letter on the crown stands up from the cap: flat on top, rounded at the edges. Across the stroke, from right to left. */
const raised = (h) => {
  const w = Math.max(h, 0.07), e = Math.min(0.06, w * 0.5), z = 0.13;
  return [[-w, 0, -1, 0.1, 0.6], [-w, z - e, -1, 0.1, 1], [-w + e * 0.3, z - e * 0.3, -1, 1, 1], [-w + e, z, -0.1, 1, 1], [w - e, z, 0.1, 1, 1], [w - e * 0.3, z - e * 0.3, 1, 1, 1], [w, z - e, 1, 0.1, 1], [w, 0, 1, 0.1, 0.6]];
};

/** Crown at 3 o'clock: 24 sharp teeth cut off in points at both ends, and a raised polished cap with the script B. */
function crown(M) {
  const R = D.crownR, root = R - 0.44, teeth = 24, z0 = 0, z1 = 2.52, cut = 0.42;
  const at = (r, a, z) => [r * Math.cos(a), r * Math.sin(a), z], faces = [];
  for (let k = 0; k < teeth; k++) {
    const a = k * TAU / teeth, h = Math.PI / teeth, e = h * 0.12;      // a narrow worn land along each tooth
    faces.push(
      [at(root, a - h, z0), at(R, a - e, z0 + cut), at(R, a - e, z1 - cut), at(root, a - h, z1)],
      [at(R, a - e, z0 + cut), at(R, a + e, z0 + cut), at(R, a + e, z1 - cut), at(R, a - e, z1 - cut)],
      [at(R, a + e, z0 + cut), at(root, a + h, z0), at(root, a + h, z1), at(R, a + e, z1 - cut)],
      [at(root, a - h, z1), at(R, a - e, z1 - cut), at(R, a + e, z1 - cut), at(root, a + h, z1)],
      [at(root, a + h, z0), at(R, a + e, z0 + cut), at(R, a - e, z0 + cut), at(root, a - h, z0)],
    );
  }
  const cap = lathe([
    [[root + 0.02, z1], [2.86, z1 + 0.02]], [[2.86, z1 + 0.02], [2.86, z1 + 0.3]],
    [[2.86, z1 + 0.3], [2.82, z1 + 0.4], [2.7, z1 + 0.46]], [[2.7, z1 + 0.46], [1.8, z1 + 0.56], [0.9, z1 + 0.61], [0, z1 + 0.63]],
    [[0, z0], [root + 0.02, z0]],
  ], { segs: 96 });
  const stem = lathe([[[2.0, -0.6], [2.0, 0.02]]], { segs: 48 });
  // [R] on the crown the letter is a little narrower for its height than on the clasp: 3.0 by 3.6 on the 5.72 cap
  const letter = SCRIPT_B.map((p) => {
    const t = penStroke(p, raised, { scale: [0.51, 0.65] }).toNonIndexed(), q = t.attributes.position;
    t.deleteAttribute('color');
    for (let i = 0; i < q.count; i++) q.setZ(i, q.getZ(i) + z1 + 0.62 - 0.0225 * (q.getX(i) ** 2 + q.getY(i) ** 2));   // it follows the cap's dome
    return t;
  });
  const g = new THREE.Group();
  g.name = 'crown';
  g.add(
    part(merge([facets(faces), cap.toNonIndexed(), ...letter]), M.polished, 'crown'),
    part(stem, M.dark, 'crown tube'),
  );
  g.rotation.y = Math.PI / 2;                          // +Z to +X, the letter's top toward 12
  g.position.set(D.caseR + 0.35, 0, D.sideZ);
  return g;
}

/** A pump pusher: a sleeve on the case, a narrow stem and a brushed cap with a polished end. */
function pusher(M, angleDeg, name) {
  const g = new THREE.Group();
  g.name = name;
  const R = D.pusherR, from = 21.4 - D.caseR + 0.1, len = 2.3;
  const collar = lathe([[[1.4, -0.9], [1.4, 0.3]], [[1.4, 0.3], [1.3, 0.4], [1.0, 0.41]]], { segs: 48 });
  const stem = lathe([[[1.0, -0.4], [1.0, from + 0.1]]], { segs: 40 });
  const capSide = lathe([[[R, 0.12], [R, len - 0.2]]], { segs: 64, rRef: R, tile: 3 });
  const capEnds = lathe([
    [[0.9, 0], [R - 0.12, 0]], [[R - 0.12, 0], [R, 0.12]],
    [[R, len - 0.2], [R - 0.05, len - 0.08], [R - 0.18, len]], [[R - 0.18, len], [1.0, len + 0.05], [0, len + 0.07]],
  ], { segs: 64 });
  const moving = new THREE.Group();
  moving.name = name + ' cap';
  const capGroup = new THREE.Group();
  capGroup.add(part(capSide, M.satin, name + ' cap side'), part(capEnds, M.polished, name + ' cap ends'));
  capGroup.position.z = from;
  moving.add(part(stem, M.polished, name + ' stem'), capGroup);
  g.add(part(collar, M.polished, name + ' collar'), moving);
  const a = angleDeg * DEG;
  // local +Z points outward along the radius
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(Math.cos(a), Math.sin(a), 0));
  g.position.set(Math.cos(a) * (D.caseR - 0.1), Math.sin(a) * (D.caseR - 0.1), D.sideZ);
  g.userData.moving = moving;
  g.userData.press = 0;
  return g;
}

export function buildCase(M) {
  const g = new THREE.Group();
  g.name = 'case';
  g.add(...midCase(M), ...lugs(M));
  const bz = bezel(M);
  const glass = crystal(M);
  const cr = crown(M);
  const start = pusher(M, D.pusherAngle, 'start pusher');
  const reset = pusher(M, -D.pusherAngle, 'reset pusher');
  g.add(bz, glass, cr, start, reset);
  return { group: g, bezel: bz, crystal: glass, crown: cr, pushers: { start, reset } };
}
