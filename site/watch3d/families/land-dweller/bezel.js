// The fluted bezel: 60 straight grooves on the 40, 56 on the 36 [P], [R] F, counted, each with two flat mirror faces and a ridge at 12 [R] F.
// Their crests fall outward from bezelTop to bezelEdgeZ; inside, a narrow funnel toward the crystal cuts them to a zigzag, and outside they run out
// on the slope of a smooth rim, which gives the small white triangles seen from the side [R] S. The rim stands upright on the case.
//
// The faces are truly flat, or their two tones would bend: the ridge's two ends and the valley's inner end give the plane, and the valley's outer
// end is where that plane meets the rim's slope.
import * as THREE from '../../vendor/three.module.js';
import { twin } from './finish.js';

const TAU = 2 * Math.PI, DEG = Math.PI / 180;

/** The part file for one size of the Land-Dweller (size.js). */
export default (size) => {
  const { D } = size, half = Math.PI / D.flutes, cos = Math.cos(half), sin = Math.sin(half);

  // NOT IN DIMS: the inner ends of valleys and ridges, [R] F at 12, 6 and 9 through its camera: 0.1 and 0.14 outside dims.js's 17.42 and 17.75. The
  // ridges' end agrees with bezelCrestR, read on S.
  const [VALLEY_R, RIDGE_R] = size.own('bezel', 'TIPS', [D.bezelTipR + 0.1, D.bezelTipR + 0.47]);
  const RIDGE_IN = [RIDGE_R, D.bezelTop], RIDGE_OUT = [D.bezelEdgeR, D.bezelEdgeZ];
  const VALLEY_IN = [VALLEY_R, D.bezelTop + 0.05];            // [R] S: as high as the ridges' ends within a pixel; so high, the valley's foot comes out where S has it
  const slopeR = (z) => D.bezelR - (D.bezelR - D.bezelEdgeR) * (z - D.bezelRimZ) / (D.bezelEdgeZ - D.bezelRimZ);      // the rim's slope
  const VALLEY_OUT = (() => {
    const a = [RIDGE_OUT[0] - RIDGE_IN[0], 0, RIDGE_OUT[1] - RIDGE_IN[1]], b = [VALLEY_IN[0] * cos - RIDGE_IN[0], VALLEY_IN[0] * sin, VALLEY_IN[1] - RIDGE_IN[1]];
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], off = (z) => n[0] * (slopeR(z) * cos - RIDGE_IN[0]) + n[1] * slopeR(z) * sin + n[2] * (z - RIDGE_IN[1]);
    let lo = D.bezelRimZ, hi = D.bezelEdgeZ; const up = Math.sign(off(hi)); for (let k = 0; k < 50; k++) { const m = (lo + hi) / 2; if (Math.sign(off(m)) === up) hi = m; else lo = m; }
    return [slopeR(lo), lo];
  })();
  // NOT IN DIMS: where the funnel ends, at the foot of the crystal's ground edge (crystal.js), 0.42 outside the crystal on both sizes [R] F.
  const LIP = [D.glassR + 0.42, D.bezelTop - 0.12], WALL_R = Math.min(LIP[0], D.openR) - 0.06, FUNNEL = -34;      // [E] how far the funnel's mirror leans in, degrees
  // [r, z, lean of the normal in degrees (0 up, 90 out, -90 in), grey] from the rim's slope down and round to its underside
  const RIM = [[D.bezelR - 0.02, D.bezelRimZ + 0.06, 71, 1], [D.bezelR, D.bezelRimZ - 0.05, 90, 0.9], [D.bezelR, D.bezelZ0 + 0.07, 90, 0.5], [D.bezelR - 0.07, D.bezelZ0, 150, 0.25], [D.bezelR - 0.3, D.bezelZ0, 180, 0.1], [WALL_R, D.bezelZ0, 180, 0.1]];
  // and from the funnel's foot down the inner wall, behind the crystal's edge, as far as below the case's top
  const INNER = [[LIP[0], LIP[1], -80, 0.3], [LIP[0], LIP[1] - 0.28, -90, 0.12], [WALL_R, LIP[1] - 0.36, -90, 0.12], [WALL_R, D.caseTop - 0.35, -90, 0.12]];

  /** { flutes, rest }: the flat faces, marked with the side of the ridge they are on (1 clockwise of it, -1 the other), and everything else. */
  function geometry() {
    const lists = { flutes: { P: [], N: [], U: [], X: [] }, rest: { P: [], N: [], U: [], X: [] } }, u = new THREE.Vector3(), v = new THREE.Vector3();
    const at = ([r, z], a) => [r * Math.sin(a), r * Math.cos(a), z], lean = (deg, a) => [Math.sin(deg * DEG) * Math.sin(a), Math.sin(deg * DEG) * Math.cos(a), Math.cos(deg * DEG)];
    /** One triangle of corners { p, n, x }, wound so that it is seen from the side its normals point to. x: its mark or its grey. */
    const tri = (list, ...c) => {
      u.fromArray(c[1].p).sub(v.fromArray(c[0].p)); const w = new THREE.Vector3().fromArray(c[2].p).sub(v); u.cross(w); if (u.length() < 1e-9) return;
      const way = c.reduce((s, q) => s + u.x * q.n[0] + u.y * q.n[1] + u.z * q.n[2], 0);
      for (const q of way < 0 ? [c[0], c[2], c[1]] : c) { list.P.push(...q.p); list.N.push(...q.n); list.U.push(q.p[0] / 10, q.p[1] / 10); if (list === lists.flutes) list.X.push(q.x); else list.X.push(q.x, q.x, q.x); }
    };
    const quad = (list, a, b, c, d) => { tri(list, a, b, c); tri(list, a, c, d); };
    const on = ([r, z, deg, x], a) => ({ p: at([r, z], a), n: lean(deg, a), x });
    for (let i = 0; i < D.flutes; i++) for (const s of [1, -1]) {
      const a = i * TAU / D.flutes, b = a + s * half, corners = [at(RIDGE_IN, a), at(VALLEY_IN, b), at(VALLEY_OUT, b), at(RIDGE_OUT, a)];
      const n = new THREE.Vector3().fromArray(corners[2]).sub(v.fromArray(corners[0])).cross(new THREE.Vector3().fromArray(corners[3]).sub(u.fromArray(corners[1]))).normalize(); if (n.z < 0) n.negate();
      quad(lists.flutes, ...corners.map((p) => ({ p, n: n.toArray(), x: s })));
      // the funnel inside the zigzag and the slope outside it, both cut to it
      quad(lists.rest, on([...RIDGE_IN, FUNNEL, 0.55], a), on([...VALLEY_IN, FUNNEL, 0.55], b), on([...LIP, FUNNEL, 0.4], b), on([...LIP, FUNNEL, 0.4], a));
      quad(lists.rest, on([...RIDGE_OUT, 71, 1], a), on([...VALLEY_OUT, 71, 1], b), on(RIM[0], b), on(RIM[0], a));
      for (const line of [RIM, INNER]) for (let k = 0; k + 1 < line.length; k++) quad(lists.rest, on(line[k], a), on(line[k], b), on(line[k + 1], b), on(line[k + 1], a));
    }
    const made = {};
    for (const [key, { P, N, U, X }] of Object.entries(lists)) {
      const g = made[key] = new THREE.BufferGeometry();
      for (const [name, list, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], key === 'flutes' ? ['flute', X, 1] : ['color', X, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
    }
    return made;
  }

  // The display case dims the drawn light of a metal to an eighth, and the bezel was gray on gray there. So the flutes take more of the case's light.
  const IN_CASE = 3;          // by eye beside F: the light faces nearly white, the dark ones still dark
  const inCase = (flutes) => { const m = twin(flutes); m.userData = { ...m.userData, sparkle: { room: 'sharp', strength: IN_CASE } }; return m; };

  async function buildBezel({ F, report }) {
    const group = new THREE.Group(), made = geometry(); group.name = 'bezel';
    let triangles = 0;
    for (const [key, material, name] of [['flutes', inCase(F.flutes), 'bezel, flutes'], ['rest', F.polishAO, 'bezel, rim and funnel']]) {
      const m = new THREE.Mesh(made[key], material); m.name = name; m.castShadow = m.receiveShadow = true; group.add(m); triangles += made[key].attributes.position.count / 3;
    }
    if (!(VALLEY_OUT[1] > D.bezelRimZ + 0.1)) (report.warnings ||= []).push(`bezel: the valleys end at z ${VALLEY_OUT[1].toFixed(2)}, on the rim`);
    report.bezel = { flutes: D.flutes, valleyFoot: VALLEY_OUT.map((q) => +q.toFixed(3)), triangles };
    return { group };
  }

  return { buildBezel, LIP };
};
