// Everything above the case top outside r 16: the notched bezel (solid yellow gold, or steel), the polished steel ring inside it
// and the slightly domed sapphire crystal. [R] measured on the reference pictures, [E] estimated.
//
// The bezel is one turned section (foot, upright band, short outer bevel, sloping face, inner bevel, inner wall) with
// 24 notches milled through the sloping face. Seen edge-on (press picture of the crown side) a notch is five V grooves
// with four crests between them, and those crests stand just BELOW the flats. The grooves are cut a little deeper towards
// the crystal and leave through the inner bevel and the outer one: that is what draws the row of points at each end.
// All of it is real geometry; every flank is its own strip, so valleys and crests keep hard edges.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, gridGeo, lathe, arc, merge } from '../../kit/geo.js';

/** The part file for one size of the Royal (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { D, own } = size;

  const STEP = 360 / D.bezelFlats;  // one flat and one notch, degrees
  // NOT IN DIMS: the notch, degrees either side of its middle and depths square to the sloping face, mm
  const FLAT_HALF = own('bezel', 'FLAT_HALF', 3.15);     // [R] the level part of a flat; its broken edge and the first flank take the rest
  const ROLL = 5;             // [E] degrees a flat's polish rolls over from the crystal's side to the outer edge
  const EDGE = 0.2;           // [E] width of the broken edge of a flat, degrees
  const EDGE_DROP = 0.045;    // [E] how far that edge falls (less at the outer end)
  // Each depth is [at the inner end, at the outer end] of the sloping face. Outer: the outline of the far side of the bezel
  // in the press picture of the crown side, 0.18 and 0.04 as seen. Inner: worked back from how far the points reach in the
  // front picture (0.4 past the flat, the crests half that), so it hangs on the estimated inner bevel.
  const GROOVE_DEPTH = own('bezel', 'GROOVE_DEPTH', [0.36, 0.20]); // inner [E], outer [R]: flat to groove bottom
  const CREST_DROP = own('bezel', 'CREST_DROP', [0.18, 0.04]);   // inner [E], outer [R]: flat to the crests between the grooves
  const FLOOR_HALF = own('bezel', 'FLOOR_HALF', 0.11);    // [R] each groove has a narrow floor (0.07 mm wide): the bright line at the foot of every V
  const BAND_Z = own('bezel', 'BAND_Z', 6.0);        // a point of the upright band, between its foot and its rounded top
  // NOT IN DIMS: roundings and the closed parts
  const INNER_Z = own('bezel', 'INNER_Z', 7.75);       // [E] foot of the inner bevel; with the groove depth it puts the points at r 17.38 [R 17.3]
  const FACE_ROUND = 0.07;    // [E]
  const BAND_ROUND = 0.12;    // [E]
  const RING_CROWN = 0.07;     // [E] the steel ring's middle stands this far above its edges
  const RING_TONE = own('bezel', 'RING_TONE', [[15, 0.4], [16.0, 0.5], [16.12, 0.95], [16.25, 1], [16.45, 0.95], [16.62, 0.6], [16.78, 0.45], [18, 0.45]]);   // [R] its brightness by radius
  const WALL_FOOT = own('bezel', 'WALL_FOOT', 7.0);      // [E] the inner wall runs down past the steel ring
  const UNDER_R = own('bezel', 'UNDER_R', 17.0);       // [E] the underside closes the slit over the case to here
  const GLASS_BEVEL = 0.16;   // [E]
  const GLASS_REFLECT = 0.035; // [E] the shell's return. It is specularIntensity: three r187 ignores envMapIntensity here
  const RIB_SHADE = 0.3;      // [E] light left on a flank at the bottom of its groove, where the next flank hides the lamps

  const SLOPE = (D.bezelTop - D.bezelFaceZ1) / (D.bezelFaceR1 - D.bezelFaceR0);
  const faceZ = (r) => D.bezelTop - SLOPE * (r - D.bezelFaceR0);
  const COS = 1 / Math.hypot(1, SLOPE);

  function part(geo, mat, name, cast = false, receive = true) {
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    m.castShadow = cast; m.receiveShadow = receive;
    return m;
  }

  /** Points rounding the corner a-v-b with radius r. */
  function fillet(a, v, b, r, n) {
    const la = Math.hypot(a[0] - v[0], a[1] - v[1]), lb = Math.hypot(b[0] - v[0], b[1] - v[1]);
    const A = [(a[0] - v[0]) / la, (a[1] - v[1]) / la], B = [(b[0] - v[0]) / lb, (b[1] - v[1]) / lb];
    const half = Math.acos(A[0] * B[0] + A[1] * B[1]) / 2, d = r / Math.tan(half);
    const m = Math.hypot(A[0] + B[0], A[1] + B[1]), h = r / Math.sin(half);
    const c = [v[0] + (A[0] + B[0]) / m * h, v[1] + (A[1] + B[1]) / m * h];
    const s0 = Math.atan2(v[1] + A[1] * d - c[1], v[0] + A[0] * d - c[0]);
    let da = Math.atan2(v[1] + B[1] * d - c[1], v[0] + B[0] * d - c[0]) - s0;
    while (da > Math.PI) da -= TAU;
    while (da < -Math.PI) da += TAU;
    return arc(c[0], c[1], r, s0, s0 + da, n);
  }

  /** A line of [r, z] as a function of its length: position and normal (left of travel is outward here). */
  function track(pts) {
    const len = [0];
    for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const seg = pts.slice(1).map((p, i) => { const l = len[i + 1] - len[i]; return [-(p[1] - pts[i][1]) / l, (p[0] - pts[i][0]) / l]; });
    // Normal at a point: the mean of the two segments beside it, so roundings shade smoothly.
    const nrm = pts.map((_, i) => {
      const a = seg[Math.max(0, i - 1)], b = seg[Math.min(seg.length - 1, i)], x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y);
      return [x / l, y / l];
    });
    return {
      len, total: len[len.length - 1],
      at(s) {
        let k = 1;
        while (k < pts.length - 1 && len[k] < s) k++;
        const u = Math.min(1, Math.max(0, (s - len[k - 1]) / (len[k] - len[k - 1])));
        const mix = (a, b) => a + (b - a) * u, n = [mix(nrm[k - 1][0], nrm[k][0]), mix(nrm[k - 1][1], nrm[k][1])], l = Math.hypot(n[0], n[1]);
        return [mix(pts[k - 1][0], pts[k][0]), mix(pts[k - 1][1], pts[k][1]), n[0] / l, n[1] / l];
      },
    };
  }

  /** Drop below the sloping face at radius r, for a pair [at the face's inner end, at its outer end]. */
  const dropAt = (h, r) => h[0] + (h[1] - h[0]) * (r - D.bezelFaceR0) / (D.bezelFaceR1 - D.bezelFaceR0);
  const mix2 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];

  /** Length along `t` at which the section passes under the sloping face lowered by the pair h (0: where the face begins). */
  function cut(t, h) {
    if (isFlat(h, h)) return 0;
    const f = (s) => { const p = t.at(s); return p[1] - (faceZ(p[0]) - dropAt(h, p[0])); };
    let a = 0, b = 0;
    while (b < t.total && f(b) > 0) { a = b; b += 0.02; }
    for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (f(m) > 0) a = m; else b = m; }
    return b;
  }

  /** Strips of one step: [angle from, angle to, drop from, drop to, columns], angles in degrees from the middle of a flat. */
  function strips() {
    const vert = (d) => d.map((v) => v / COS), flat = [0, 0];
    const g = vert(GROOVE_DEPTH), c = vert(CREST_DROP), e = vert([EDGE_DROP, Math.min(EDGE_DROP, CREST_DROP[1] * 0.6)]), mid = STEP / 2, out = [];
    out.push([-FLAT_HALF, FLAT_HALF, flat, flat, 6]);
    out.push([FLAT_HALF, FLAT_HALF + EDGE, flat, e, 1]);
    let a = FLAT_HALF + EDGE, h = e;
    for (let k = 0; k < D.bezelRibs; k++) {
      const v = mid + (k - (D.bezelRibs - 1) / 2) * D.bezelRibPitch;
      out.push([a, v - FLOOR_HALF, h, g, 2], [v - FLOOR_HALF, v + FLOOR_HALF, g, g, 1]);
      const last = k === D.bezelRibs - 1;
      a = last ? STEP - FLAT_HALF - EDGE : v + D.bezelRibPitch / 2; h = last ? e : c;
      out.push([v + FLOOR_HALF, a, g, h, 2]);
    }
    out.push([STEP - FLAT_HALF - EDGE, STEP - FLAT_HALF, e, flat, 1]);
    return out;
  }

  const isFlat = (h0, h1) => h0[0] === 0 && h1[0] === 0;

  /** The turned section with its notches cut, with the 24 flats and the ribs apart from it. */
  function bezelGeometry() {
    const crest = [D.bezelFaceR0, D.bezelTop], lip = [D.bezelFaceR1, D.bezelFaceZ1], band = [D.bezelR, D.bezelBandZ];
    const inner = [D.bezelBevelR, INNER_Z], foot = [D.bezelR, D.bezelZ0], wall = [D.bezelBevelR, WALL_FOOT];
    // Both tracks start on the sloping face and run away from it: `out` down the band, `inn` down the inner wall.
    const out = track([
      ...fillet(crest, lip, band, FACE_ROUND, 5), ...fillet(lip, band, foot, BAND_ROUND, 6),
      [D.bezelR, BAND_Z], ...fillet(band, foot, [D.bezelR - 1, D.bezelZ0], 0.05, 2), [D.bezelR - 0.3, D.bezelZ0],
    ]);
    const inn = track([...fillet(lip, crest, inner, FACE_ROUND, 5), ...fillet(crest, inner, wall, 0.06, 4), wall]);
    // Rows: the section's own points, so roundings are sampled where they are; each column skips what its groove removed.
    const list = strips(), cols = [];
    for (const [a0, a1, h0, h1, n] of list) for (let j = 0; j < n; j++) cols.push([a0 + (a1 - a0) * j / n, mix2(h0, h1, j / n)]);
    const nc = cols.length, NJ = nc * D.bezelFlats;
    const angle = (j) => (Math.floor(j / nc) * STEP + cols[j % nc][0]) * DEG;
    const skin = (t, sign) => {
      const s0 = cols.map(([, h]) => cut(t, h)), rows = t.len;
      const at = (i, j) => t.at(Math.max(rows[i], s0[j % nc]));
      const g = gridGeo(rows.length, NJ, (i, j, o) => {
        const p = at(i, j), a = angle(j);
        o[0] = p[0] * Math.cos(a); o[1] = p[0] * Math.sin(a); o[2] = p[1];
      }, (i, j, o) => { o[0] = j / 40; o[1] = rows[i]; }, { closedJ: true, flip: sign < 0 });
      const N = g.attributes.normal, w = N.count / rows.length;
      for (let i = 0; i < rows.length; i++) for (let j = 0; j < w; j++) {
        const p = at(i, j % NJ), a = angle(j % NJ);
        N.setXYZ(i * w + j, sign * p[2] * Math.cos(a), sign * p[2] * Math.sin(a), sign * p[3]);
      }
      return g;
    };
    const flats = [], ribs = [];
    const NI = 3;
    for (let k = 0; k < D.bezelFlats; k++) for (const [a0, a1, h0, h1, n] of list) {
      const ends = [];
      for (let j = 0; j <= n; j++) { const h = mix2(h0, h1, j / n); ends.push([inn.at(cut(inn, h))[0], out.at(cut(out, h))[0], h]); }
      const g = gridGeo(NI, n + 1, (i, j, o) => {
        const [r0, r1, h] = ends[j], r = r0 + (r1 - r0) * i / (NI - 1), a = (k * STEP + a0 + (a1 - a0) * j / n) * DEG;
        o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = faceZ(r) - dropAt(h, r);
      }, (i, j, o) => { o[0] = i / (NI - 1); o[1] = j / n; });
      if (isFlat(h0, h1)) {
        // A flat is polished nearly plane: its normals fan out by half of what a cone's would, and roll by ROLL from its inner end to its outer one, so it
        // flashes as one tile with one soft sweep across it.
        const N = g.attributes.normal;
        for (let q = 0; q < N.count; q++) {
          const a = -0.5 * (a0 + (a1 - a0) * (q % (n + 1)) / n) * DEG, x = N.getX(q), y = N.getY(q);
          const m = (k * STEP + (a0 + a1) / 2) * DEG, b = (Math.floor(q / (n + 1)) / (NI - 1) - 0.5) * ROLL * DEG;
          const v = [x * Math.cos(a) - y * Math.sin(a) + b * Math.cos(m), x * Math.sin(a) + y * Math.cos(a) + b * Math.sin(m), N.getZ(q)], l = Math.hypot(...v);
          N.setXYZ(q, v[0] / l, v[1] / l, v[2] / l);
        }
      }
      if (!isFlat(h0, h1)) {
        // Flanks darken towards the bottom of the groove; its narrow floor looks straight up and stays lit.
        const c = new Float32Array(g.attributes.position.count * 3), deep = GROOVE_DEPTH[0] / COS, floor = h0 === h1;
        for (let q = 0; q < c.length / 3; q++) {
          const u = floor ? 0 : ends[q % (n + 1)][2][0] / deep;
          c.fill(1 - (1 - RIB_SHADE) * u * u, q * 3, q * 3 + 3);
        }
        g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      }
      (isFlat(h0, h1) ? flats : ribs).push(g);
    }
    return { cut: merge([skin(out, 1), skin(inn, -1)]), flats: merge(flats), ribs: merge(ribs) };
  }

  /** The underside, and a short wall into the case top so the 0.04 slit under the bezel shows nothing. */
  function underside() {
    return lathe([
      [[UNDER_R, D.caseTop - 0.2], [UNDER_R, D.bezelZ0 + 0.01]],
      [[UNDER_R, D.bezelZ0 + 0.01], [D.bezelR - 0.25, D.bezelZ0 + 0.01]],
    ], { segs: 120 });
  }

  /**
   * Polished steel ring under the crystal's edge: a soft half round, brightest along its middle and darker to both edges, as
   * the maker's front picture unrolled shows it, with a thin dark joint against the gold. The two dark lines are painted
   * greys, so they are there at every heading.
   */
  function steelRing() {
    const z = D.ringZ, r0 = D.ringR0 - 0.15, mid = (D.ringR0 + D.ringR1) / 2 - 0.08, half = D.ringR1 - mid;
    const crown = Array.from({ length: 13 }, (_, i) => { const u = 1 - i / 6; return [mid + half * u, z - RING_CROWN * u * u]; });
    const low = crown[12];
    const grey = (r) => { const i = Math.max(1, RING_TONE.findIndex((p) => p[0] >= r)), [r0, a] = RING_TONE[i - 1], [r1, b] = RING_TONE[i]; return a + (b - a) * Math.min(1, Math.max(0, (r - r0) / (r1 - r0))); };
    return lathe([
      [[D.bezelBevelR + 0.2, z - RING_CROWN - 0.03], [D.ringR1, z - RING_CROWN - 0.03]],
      crown,
      [low, [r0 + 0.03, low[1] - 0.02], [r0, low[1] - 0.06], [r0, z - 0.35]],
    ], { segs: 200, shade: (r) => (r > D.ringR1 - 1e-6 ? 0.05 : grey(r)) });
  }

  function crystal(M) {
    const R = D.glassR, b = GLASS_BEVEL, top = D.glassTop, rb = R - b;
    const sag = top - D.glassEdgeZ, S = (rb * rb + sag * sag) / (2 * sag);
    const dome = [];
    for (let i = 0; i <= 10; i++) { const r = rb * (1 - i / 10); dome.push([r, top - S + Math.sqrt(S * S - r * r)]); }
    const shell = lathe([
      [[R, D.glassUnder], [R, D.glassEdgeZ - b]],
      [[R, D.glassEdgeZ - b], [rb, D.glassEdgeZ]],
      dome,
    ], { segs: 180 });
    const under = lathe([[[0, D.glassUnder], [6, D.glassUnder], [0.725 * R, D.glassUnder], [R - 0.05, D.glassUnder]]], { segs: 120 });
    M.crystal.specularIntensity = GLASS_REFLECT;
    M.crystalInner.specularIntensity = GLASS_REFLECT * 0.35;
    const g = new THREE.Group();
    g.name = 'crystal';
    const a = part(shell, M.crystal, 'crystal', false, false), u = part(under, M.crystalInner, 'crystal underside', false, false);
    // The shells only add light, so against a pale page the edge would vanish: a faint grey body, on the edge alone.
    const body = new THREE.MeshStandardMaterial({ color: 0x76838c, roughness: 0.4, transparent: true, opacity: 0.25, depthWrite: false });
    const e = part(lathe([
      [[R - 0.02, D.bezelTop - 0.3], [R - 0.02, D.glassEdgeZ - b]],
      [[R - 0.02, D.glassEdgeZ - b], [rb, D.glassEdgeZ - 0.02]],
    ], { segs: 180 }), body, 'crystal edge body', false, false);
    a.renderOrder = 20; u.renderOrder = 19; e.renderOrder = 18;
    g.add(a, u, e);
    return g;
  }

  async function buildCrystal({ M }) { return { group: crystal(M) }; }

  async function buildBezel({ report, steel, model, trim, coat }) {
    const group = new THREE.Group();
    group.name = 'bezel';
    const ring = bezelGeometry(), { body: metal, flat, rib } = trim(model), plate = coat(model);
    group.add(part(ring.cut, metal, 'bezel body', true), part(ring.flats, flat, 'bezel flats', true), part(ring.ribs, rib, 'bezel ribs', true), part(underside(), metal, 'bezel underside'), part(steelRing(), plate ? plate(steel.ring) : steel.ring, 'bezel steel ring'));
    if (report) {
      let triangles = 0, casters = 0;
      group.traverse((o) => {
        if (!o.isMesh) return;
        const n = o.geometry.index.count / 3;
        triangles += n; if (o.castShadow) casters += n;
      });
      const P = ring.cut.attributes.position;
      let widest = 0, top = -Infinity;
      for (let i = 0; i < P.count; i++) { widest = Math.max(widest, Math.hypot(P.getX(i), P.getY(i))); top = Math.max(top, P.getZ(i)); }
      report.bezel = { triangles, casters, widest: +widest.toFixed(3), top: +top.toFixed(3) };
      if (triangles > 75000) report.warnings.push(`bezel: ${triangles} triangles, over 75000`);
      if (Math.abs(widest - D.bezelR) > 0.01) report.warnings.push(`bezel: widest at r ${widest.toFixed(3)}, not ${D.bezelR}`);
      if (Math.abs(top - D.bezelTop) > 0.03) report.warnings.push(`bezel: its top is at z ${top.toFixed(3)}, not ${D.bezelTop}`);
    }
    return { group };
  }

  return { buildBezel, buildCrystal, steelRing, underside };      // the last two for the bezel with stones (gem-bezel.js)
};
