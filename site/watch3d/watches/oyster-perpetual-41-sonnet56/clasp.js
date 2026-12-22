// The Oysterclasp at the loop's seam: a cover with tall polished flanks and a brushed, stepped face, the applied
// coronet, the folding safety catch at the 12 o'clock end, the outer-row knuckles and screws that take the last
// links, and inside it the folding blades, their hinges and the Easylink arms.
//
// Built in a local frame (x across, y along the bracelet as on the watch, z = "o", outward from the pin line), then
// turned half about Y and set on the pin line: x is mirrored, y is kept, o points away from the watch.
import * as THREE from '../../vendor/three.module.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { BRUSH_TILE, arc, extrude, gridGeo, insetPoly } from '../../kit/geo.js';
import { BAND, rowsAt, solveBand } from './band.js';
import { coronet } from './coronet.js';
import { tentSteel } from './tent.js';

// NOT IN DIMS: every figure here, read from the three-quarter clasp picture or estimated.
const C = {
  half: 8.2,        // half width over the cover's flanks
  inner: 7.55,      // half width inside the flanks
  top: 3.15,        // face height above the pin line
  under: 1.62,      // ceiling of the cover, clear of the 1.5 mm link knuckles
  bottom: -1.5,     // lower edge of the flanks, flush with the links' wrist side
  bow: 0.9,         // how far the middle of the cover stands out: it follows the wrist
  over: 0.35,       // the cover runs this far past the last pin
  seam: 9.0,        // the safety catch starts here (toward 12)
  notch: 0.9,       // its tongue reaches this far into the cover
  gap: 0.18,
  bulge: 0.22,      // the flanks are slightly barrelled
  coronetW: 4.6,
  coronetY: 3.9,
  relief: 0.48,
};

export function buildClasp({ M, report, soft }) {
  const { L } = solveBand();
  const pin = L.pins[BAND.segments];           // (y, z) of the last pin on the 6 o'clock half
  const PIN = Math.abs(pin[0]);
  const END = PIN + C.over;
  const R = BAND.thicknessUp;
  const bow = (y) => C.bow * Math.max(0, 1 - (y / END) ** 2);
  const buckets = new Map();                   // material -> geometries
  const add = (mat, geo) => {
    let g = geo.index ? geo.toNonIndexed() : geo;
    if (!g.attributes.normal) g.computeVertexNormals();
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
    if (!buckets.has(mat)) buckets.set(mat, []);
    buckets.get(mat).push(g);
  };

  // ---- the cover and the catch: one hollow section swept along y ----
  const smooth = (t) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };
  // the flanks stop short of the pins so the screws and knuckles show
  const edgeAt = (y) => C.bottom + (C.under - 0.12 - C.bottom) * smooth((Math.abs(y) - 12.9) / 2.0);

  function shell(y0Of, y1Of, lift) {
    const T = C.top + lift, H = C.half, I = C.inner, U = C.under;
    const line = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);
    // outer strips and, pairwise, inner points (the end walls are ruled between them). B = lower edge at this y.
    const outer = (B) => {
      const left = [
        ['polished', line([-H + 0.3, B], [-H, B + 0.3], 1)],
        ['polished', Array.from({ length: 13 }, (_, i) => {
          const t = i / 12, o = B + 0.3 + (T - 0.6 - B - 0.3) * t;
          return [-H - C.bulge * Math.sin(Math.PI * t), o];
        })],
        ['polished', line([-H, T - 0.6], [-H + 0.6, T - 0.07], 1)],
        ['brushed', line([-H + 0.6, T - 0.07], [-5.15, T - 0.15], 3)],
        ['polished', line([-5.15, T - 0.15], [-4.9, T], 1)],
      ];
      const right = left.map(([m, p]) => [m, p.map(([x, o]) => [-x, o]).reverse()]).reverse();
      return [...left, ['brushed', line([-4.9, T], [4.9, T], 14)], ...right];
    };
    const inner = (B) => [
      ['polished', line([-H + 0.3, B], [-I, B], 1)],
      ['satin', line([-I, B], [-I, U], 2)],
      ['satin', line([-I, U], [I, U], 14)],
      ['satin', line([I, U], [I, B], 2)],
      ['polished', line([I, B], [H - 0.3, B], 1)],
    ];
    const RND = 0.34;
    // sample along y: dense at both rounded ends and where the flank edge turns up
    const ss = [];
    const nEnd = 6, len = y1Of(H) - y0Of(H);
    for (let i = 0; i < nEnd; i++) ss.push((RND * (1 - Math.cos(i / nEnd * Math.PI / 2))) / len);
    const n = Math.max(8, Math.ceil(len / 0.5));
    for (let i = 0; i <= n; i++) ss.push((RND + (len - 2 * RND) * i / n) / len);
    for (let i = nEnd - 1; i >= 0; i--) ss.push(1 - (RND * (1 - Math.cos(i / nEnd * Math.PI / 2))) / len);

    const at = (p, s, isOuter) => {
      const [x, o] = p;
      const a = y0Of(x), b = y1Of(x);
      const y = a + (b - a) * s;
      let X = x, O = o;
      if (isOuter) {
        const t = Math.min(y - a, b - y);
        if (t < RND) {
          const d = RND - Math.sqrt(Math.max(0, RND * RND - (RND - t) ** 2));
          X = x * (H - d) / H;
          if (o > U) O = U + (o - U) * (T - U - d) / (T - U);
        }
      }
      return [X, y, O + bow(y)];
    };
    // every strip, its points recomputed per row because the lower edge depends on y
    const sweep = (make, isOuter) => {
      const count = make(C.bottom).length;
      for (let q = 0; q < count; q++) {
        const [matName, base] = make(C.bottom)[q];
        const rows = ss.map((s) => {
          const y = y0Of(0) + (y1Of(0) - y0Of(0)) * s;
          return make(edgeAt(y) - bow(y))[q][1].map((p) => at(p, s, isOuter));
        });
        add(M[matName], gridGeo(rows.length, base.length,
          (i, j, out) => { out[0] = rows[i][j][0]; out[1] = rows[i][j][1]; out[2] = rows[i][j][2]; },
          (i, j, out) => { out[0] = rows[i][j][1] / BRUSH_TILE; out[1] = rows[i][j][0] / BRUSH_TILE; },
          { flip: isOuter }));
      }
    };
    sweep(outer, true);
    sweep(inner, false);
    // end walls: ruled between the outline and the inside
    for (const [s, sign] of [[0, -1], [1, 1]]) {
      const y = y0Of(0) + (y1Of(0) - y0Of(0)) * s;
      const B = edgeAt(y) - bow(y);
      for (const [, pts] of outer(B)) {
        const a = pts.map((p) => at(p, s, true));
        const b = pts.map(([x, o]) => at([Math.max(-C.inner, Math.min(C.inner, x)), Math.max(B, Math.min(U, o))], s, false));
        add(M.polished, gridGeo(2, pts.length,
          (i, j, out) => { const v = (i ? b : a)[j]; out[0] = v[0]; out[1] = v[1]; out[2] = v[2]; },
          (i, j, out) => { out[0] = j / 8; out[1] = i; },
          { flip: sign > 0 }));   // a runs outer -> inner, so the outward face of the far (+y) end is the flipped one
      }
    }
  }
  // the seam between cover and catch: the catch has a rounded tongue reaching into the cover
  const seamAt = (x) => C.seam - (Math.abs(x) < 4.6 ? C.notch * smooth((4.6 - Math.abs(x)) / 1.8) : 0);
  shell(() => -END, (x) => seamAt(x) - C.gap / 2, 0);
  shell((x) => seamAt(x) + C.gap / 2, () => END, 0.12);

  // ---- hardware helpers (local frame) ----
  // a bar from a side profile [y, o] between x0 and x1
  const bar = (profile, x0, x1, skinMat, capMat, edge = 0.3) => {
    const { skin, capA, capB } = extrude(profile, x1 - x0, { edge, center: (x0 + x1) / 2 });
    add(skinMat, skin); add(capMat, capA); add(capMat, capB);
  };
  // rounded slab in (y, o)
  const slab = (ya, yb, oa, ob) => {
    const r = Math.min((ob - oa) / 2, (yb - ya) / 2) * 0.9;
    return [
      ...arc(yb - r, oa + r, r, -Math.PI / 2, 0, 4), ...arc(yb - r, ob - r, r, 0, Math.PI / 2, 4),
      ...arc(ya + r, ob - r, r, Math.PI / 2, Math.PI, 4), ...arc(ya + r, oa + r, r, Math.PI, Math.PI * 1.5, 4),
    ];
  };
  // cylinder lying across the clasp
  const rod = (mat, x0, x1, y, o, r, seg = 24) => {
    const g = new THREE.CylinderGeometry(r, r, x1 - x0, seg, 1);
    g.rotateZ(-Math.PI / 2).translate((x0 + x1) / 2, y, o);
    add(mat, g);
  };

  // ---- the joints with the last links: outer knuckles round the pins, a centre tongue cut short of the link's ----
  const rows = rowsAt(BAND.widthClasp);
  // the knuckle flanks and screw heads mirror the same pale room as the bracelet's sides: in the dim studio they
  // showed as two black patches beside the hinge
  const knuckleSteel = tentSteel(M, 'claspKnuckleSteel', soft, 1, M.polished, 0.3);
  const clear = R + BAND.endGap;
  for (const e of [-1, 1]) {
    for (const row of rows) {
      if (row.outer) {
        const prof = [...arc(PIN, 0, R, -Math.PI / 2, Math.PI / 2, 24), [10.6, R], [10.6, -R]]
          .map(([y, o]) => [e * y, o]);
        bar(prof, row.x0, row.x1, M.brushed, knuckleSteel, 0.32);
        // the screw head in the flank of the knuckle: a disc, its rim groove and its slot
        const side = Math.sign(row.x0 + row.x1), xf = side > 0 ? row.x1 : row.x0;
        const flat = (geo, mat, dx) => { geo.translate(xf + side * dx, e * PIN, 0); add(mat, geo); };
        flat(new THREE.RingGeometry(0.86, 0.98, 40).rotateY(side * Math.PI / 2), M.dark, 0.025);
        flat(new THREE.CylinderGeometry(0.84, 0.86, 0.08, 40).rotateZ(Math.PI / 2), knuckleSteel, 0.0);
        flat(new THREE.BoxGeometry(0.04, 0.2, 1.55).rotateX(e * side * 1.25), M.dark, 0.045);
      } else {
        const prof = slab(10.6, PIN - clear, -R, R - 0.06).map(([y, o]) => [e * y, o]);
        bar(e > 0 ? prof : prof.reverse(), row.x0, row.x1, M.brushed, M.polished, 0.25);
      }
    }
    // the cross pin that the blade hangs from
    rod(M.polished, -C.inner, C.inner, e * 11.4, -0.55, 0.42);
  }

  // ---- inside: two folding leaves, their hinges, the Easylink arms ----
  // inner leaf (nearest the cover) with a long window, then the outer leaf as two rails on the wrist side
  for (const s of [-1, 1]) {
    bar(slab(-12.2, 12.4, -0.42, 0.12), s > 0 ? 2.2 : -4.6, s > 0 ? 4.6 : -2.2, M.satin, M.polished, 0.14);
    bar(slab(-11.8, 11.8, -1.48, -0.96), s > 0 ? 4.75 : -6.15, s > 0 ? 6.15 : -4.75, M.satin, M.polished, 0.18);
  }
  for (const [ya, yb] of [[-12.2, -9.6], [-1.2, 1.6], [9.8, 12.4]]) bar(slab(ya, yb, -0.4, 0.1), -2.3, 2.3, M.satin, M.satin, 0.1);
  for (const [ya, yb] of [[-4.6, -3.2], [6.2, 7.6]]) bar(slab(ya, yb, -1.44, -1.02), -4.8, 4.8, M.satin, M.satin, 0.1);
  // hinges: three knuckles on a pin, with the pin's ends showing
  const hinge = (y, o, r, half) => {
    const w = (2 * half) / 3;
    for (let k = 0; k < 3; k++) rod(k === 1 ? M.satin : M.polished, -half + k * w + 0.07, -half + (k + 1) * w - 0.07, y, o, r);
    rod(M.polished, -half - 0.25, half + 0.25, y, o, r * 0.45, 16);
  };
  hinge(-11.5, -0.86, 0.62, 6.1);
  hinge(11.5, -0.86, 0.62, 6.1);
  hinge(0.2, -0.72, 0.5, 4.6);
  // Easylink: the folding 5 mm link at the 6 o'clock end, two arms with eyes and a bridge
  for (const s of [-1, 1]) {
    bar(slab(-13.2, -6.2, -0.75, -0.1), s > 0 ? 6.35 : -7.05, s > 0 ? 7.05 : -6.35, M.polished, M.polished, 0.18);
    for (const y of [-13.0, -6.4]) {
      const eye = new THREE.TorusGeometry(0.56, 0.2, 10, 28).rotateY(Math.PI / 2).translate(s * 6.7, y, -0.55);
      add(M.polished, eye);
      rod(M.satin, s > 0 ? 6.2 : -7.3, s > 0 ? 7.3 : -6.2, y, -0.55, 0.28, 16);
    }
    // detent notches in the flank's inner face
    for (const y of [-8.6, -6.9, -5.2]) {
      add(M.dark, new THREE.BoxGeometry(0.06, 0.7, 1.1).translate(s * (C.inner - 0.035), y, 0.45 + bow(y)));
    }
  }
  rod(M.polished, -6.4, 6.4, -6.4, -0.55, 0.3, 16);
  // shadowed liner behind the catch's seam
  add(M.dark, new THREE.BoxGeometry(2 * C.inner - 0.1, 1.5, 0.1).translate(0, C.seam - 0.45, C.under - 0.08 + bow(C.seam)));

  // ---- the applied coronet: a polished relief with chamfered edges, spikes toward 12 ----
  {
    const { outline, hole } = coronet(C.coronetW);
    const holeCW = [...hole].reverse();
    const b = 0.11;
    const loops = [outline, holeCW];                    // insetPoly moves to the left of travel: into the metal
    const tops = loops.map((p) => insetPoly(p, b));
    const P = [], U = [], S = [];
    const face = C.top;
    const push = (x, y, z) => { P.push(x, y + C.coronetY, face + z + bow(y + C.coronetY)); U.push(x / BRUSH_TILE, y / BRUSH_TILE); };
    const zs = C.relief - 0.15;
    // the contact shadow round the applied piece: a dark sliver just outside its foot
    const halo = insetPoly([...outline].reverse(), 0.07).reverse();
    for (let i = 0; i < outline.length; i++) {
      const j = (i + 1) % outline.length;
      for (const v of [outline[i], halo[i], halo[j], outline[i], halo[j], outline[j]]) {
        S.push(v[0], v[1] + C.coronetY, face + 0.025 + bow(v[1] + C.coronetY));
      }
    }
    loops.forEach((loop, l) => {
      const top = tops[l];
      for (let i = 0; i < loop.length; i++) {
        const j = (i + 1) % loop.length, p = loop[i], q = loop[j], s = top[i], t = top[j];
        const quad = (a, az, bb, bz, c, cz, d, dz) => {
          push(a[0], a[1], az); push(bb[0], bb[1], bz); push(c[0], c[1], cz);
          push(a[0], a[1], az); push(c[0], c[1], cz); push(d[0], d[1], dz);
        };
        quad(p, -0.05, q, -0.05, q, zs, p, zs);
        quad(p, zs, q, zs, t, C.relief, s, C.relief);
      }
    });
    const V = (p) => p.map(([x, y]) => new THREE.Vector2(x, y));
    const all = [...tops[0], ...tops[1]];
    for (const tri of THREE.ShapeUtils.triangulateShape(V(tops[0]), [V(tops[1])])) {
      let [i, j, k] = tri;
      const A = all[i], B = all[j], D = all[k];
      if ((B[0] - A[0]) * (D[1] - A[1]) - (D[0] - A[0]) * (B[1] - A[1]) < 0) [j, k] = [k, j];
      for (const v of [all[i], all[j], all[k]]) push(v[0], v[1], C.relief);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.computeVertexNormals();
    add(M.polished, g);
    const sh = new THREE.BufferGeometry();
    sh.setAttribute('position', new THREE.Float32BufferAttribute(S, 3));
    sh.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(S.length / 3 * 2), 2));
    sh.computeVertexNormals();
    add(M.dark, sh);
  }

  // ---- assemble ----
  const group = new THREE.Group();
  group.name = 'clasp';
  let triangles = 0;
  for (const [mat, geos] of buckets) {
    const geo = mergeGeometries(geos, false);
    geo.rotateY(Math.PI).translate(0, 0, pin[1]);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    triangles += geo.attributes.position.count / 3;
  }
  if (report) {
    report.clasp = { triangles, width: 2 * C.half, length: 2 * END, pin: PIN, thickness: C.top + C.bow - C.bottom };
    if (Math.abs(PIN - BAND.head) > 1e-6) {
      if (!Array.isArray(report.warnings)) report.warnings = [];
      report.warnings.push(`clasp: last pin at ${PIN}, not ${BAND.head} from the seam`);
    }
  }
  return { group };
}
