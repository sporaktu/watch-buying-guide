// The fluted bezel: 74 straight grooves cut into the slope, each with two flat faces, a plain cone inside them toward the crystal
// and a smooth skirt outside. It stands where the smooth bezel does and is no wider.
//
// Read off two of Rolex's pictures: the front of 126334-0001 unwrapped round the dial's centre (the count, the ridge at 12, the
// radii where the faces end) and the side view of 126333-0010 (heights). The zigzag at either end of the flutes is where the plain
// cone and the skirt cut them, so both of those pass through the ends of the ridge and of the valley.
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU } from '../../kit/geo.js';

/** The part file for one size of the Datejust (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { D } = size;

  const FLUTES = size.own('fluted', 'FLUTES', 74);                                        // [M] counted by fitting even spacing to 126334-0001: next best fits 4 times worse
  const RIDGE = size.own('fluted', 'RIDGE', [[17.06, 8.3], [19.26, 7.1]]);                      // [R] r, z at the inner and the outer end; a ridge stands at 12
  const VALLEY = size.own('fluted', 'VALLEY', [[16.8, 7.97], [19.4, 6.84]]);                     // [R]
  const LAND = 0.022;                                              // [E] half the width of the polished line along a ridge
  const LIP = size.own('fluted', 'LIP', [16.57, 7.68]), FOOT_Z = size.own('fluted', 'FOOT_Z', 5.56), SLIT_R = size.own('fluted', 'SLIT_R', 19.2);         // [E] foot of the inner cone, inner wall and slit as the smooth bezel's
  // the skirt from under the valley's foot to the bezel's underside, r and z, on the side view [R]
  const SKIRT = size.own('fluted', 'SKIRT', [[19.5, 6.6], [19.57, 6.35], [19.6, 6.1], [19.57, 5.9], [19.47, 5.72], [19.32, D.bezelZ0]]);

  /**
   * The ring as triangles, with flat faces on the flutes and turned normals elsewhere: 'flutes' gives only the flat faces, marked
   * with the side of the ridge they are on (attribute flute, 1 clockwise of it, -1 the other), 'rest' all but those, no word the lot.
   */
  function flutedGeometry(which) {
    const P = [], N = [], U = [], S = [];
    let side = 0;
    const at = ([r, z], a) => [r * Math.sin(a), r * Math.cos(a), z];
    const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), o = new THREE.Vector3();
    /** One triangle, wound so that it is seen from the side its normals point to. */
    const tri = (p, n) => {
      if (which && (which === 'flutes') !== (side !== 0)) return;
      o.fromArray(p[0]); e1.fromArray(p[1]).sub(o).cross(e2.fromArray(p[2]).sub(o));
      const way = e1.x * (n[0][0] + n[1][0] + n[2][0]) + e1.y * (n[0][1] + n[1][1] + n[2][1]) + e1.z * (n[0][2] + n[1][2] + n[2][2]);
      for (const i of way < 0 ? [0, 2, 1] : [0, 1, 2]) { P.push(...p[i]); N.push(...n[i]); U.push(p[i][0] / 10, p[i][1] / 10); S.push(side); }
    };
    const quad = (a, b, c, d, na, nb = na, nc = nb, nd = na) => { tri([a, b, c], [na, nb, nc]); tri([a, c, d], [na, nc, nd]); };
    const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
    const flat = (a, b, c, d) => {        // the normal of a face from its diagonals, turned to the outside
      A.fromArray(c).sub(B.fromArray(a)); C.fromArray(d).sub(B.fromArray(b)); A.cross(C).normalize();
      if (A.z < 0) A.negate();
      return A.toArray();
    };
    const face = (a, b, c, d) => quad(a, b, c, d, flat(a, b, c, d));
    const leaning = (deg, a) => [Math.sin(deg * DEG) * Math.sin(a), Math.sin(deg * DEG) * Math.cos(a), Math.cos(deg * DEG)];
    const turned = (p0, p1, a0, a1, deg0, deg1 = deg0) => {   // a turned strip between two lines of the section, p0 above p1
      quad(at(p0[0], a0), at(p1[0], a0), at(p1[1], a1), at(p0[1], a1), leaning(deg0, a0), leaning(deg1, a0), leaning(deg1, a1), leaning(deg0, a1));
    };
    const step = TAU / FLUTES, out = (p, q) => Math.atan2(p[1] - q[1], q[0] - p[0]) / DEG;    // of a line from p out and down to q
    const cone = -(90 - Math.atan2(RIDGE[0][0] - LIP[0], RIDGE[0][1] - LIP[1]) / DEG);
    for (let i = 0; i < FLUTES; i++) {
      const a = i * step;
      // the ridge's polished line, then the two faces down to the valleys on either side
      const [ri, ro] = RIDGE, li = LAND / ri[0], lo = LAND / ro[0];
      for (const s of [1, -1]) face(at(ri, a), at(ri, a + s * li), at(ro, a + s * lo), at(ro, a));
      for (const s of [1, -1]) {
        const v = a + s * step / 2, pi = at(ri, a + s * li), po = at(ro, a + s * lo), vi = at(VALLEY[0], v), vo = at(VALLEY[1], v);
        side = s;
        face(pi, vi, vo, po);
        side = 0;
        // under them the plain cone inside and the first strip of the skirt outside, cut to the same zigzag
        const [x0, x1] = s > 0 ? [a, v] : [v, a], on = (deg, ...as) => as.map((x) => leaning(deg, x));
        quad(pi, vi, at(LIP, v), at(LIP, a), ...on(cone, a, v, v, a));
        tri([at(ri, a), pi, at(LIP, a)], on(cone, a, a, a));
        const lean = 90 - 22;             // [R] the skirt's lean where the flutes run out
        quad(po, vo, at(SKIRT[0], v), at(SKIRT[0], a), ...on(lean, a, v), ...on(lean + 6, v, a));
        tri([at(ro, a), po, at(SKIRT[0], a)], [...on(lean, a, a), ...on(lean + 6, a)]);
        const dir = SKIRT.map((p, k) => { const q = SKIRT[Math.max(0, k - 1)], n = SKIRT[Math.min(SKIRT.length - 1, k + 1)]; return 90 - Math.atan2(n[0] - q[0], q[1] - n[1]) / DEG; });
        dir[0] = lean + 6;
        for (let k = 0; k + 1 < SKIRT.length; k++) turned([SKIRT[k], SKIRT[k]], [SKIRT[k + 1], SKIRT[k + 1]], x0, x1, dir[k], dir[k + 1]);
        const last = SKIRT[SKIRT.length - 1], slit = [SLIT_R, D.bezelZ0], low = [SLIT_R, D.seatZ - 0.08];
        turned([last, last], [slit, slit], x0, x1, 180);
        turned([slit, slit], [low, low], x0, x1, 90);
        const wall = [D.bezelInnerR, LIP[1] - 0.05], end = [D.bezelInnerR, FOOT_Z];
        for (const [p, q] of [[LIP, wall], [wall, end]]) quad(at(p, x0), at(p, x1), at(q, x1), at(q, x0), leaning(-90, x0), leaning(-90, x1), leaning(-90, x1), leaning(-90, x0));
      }
    }
    const g = new THREE.BufferGeometry();
    for (const [name, list, size] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ...(which === 'flutes' ? [['flute', S, 1]] : [])]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
    return g;
  }

  async function buildFluted({ F, report }) {
    const group = new THREE.Group();
    let triangles = 0;
    for (const [which, mat, name] of [['flutes', F.flutes, 'bezel, flutes'], ['rest', F.bezel, 'bezel, fluted ring']]) {
      const mesh = new THREE.Mesh(flutedGeometry(which), mat);
      mesh.name = name;
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
      triangles += mesh.geometry.attributes.position.count / 3;
    }
    report.bezel = { flutes: FLUTES, triangles };
    return { group };
  }

  return { FLUTES, flutedGeometry, buildFluted };
};
