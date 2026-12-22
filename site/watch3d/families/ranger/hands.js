// The Ranger's hands: arrow hour hand, pointed minute hand, lozenge seconds hand with a red tip. Black lacquer on the Dune dial,
// bright steel on the black one; the same shapes.
import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe, insetPoly, merge } from '../../kit/geo.js';
import { beat } from '../../kit/finishes.js';
import { RANGER_COLORS, lumeTag, satinLight } from './finish.js';

export default (size) => {
  const { D, own } = size;
  const [WIDE, LONG] = own('hands', 'SCALE', [1, 1]);   // the outlines below times this; the tips are in D
  /** An outline of the 39's at this size. end: where its last point is, from D. */
  const at = (outline, end) => outline.map(([x, y], i) => [x * WIDE, i === outline.length - 1 && end !== undefined ? end : y * LONG]);

  // NOT IN DIMS: every outline below, as [half-width, radius] in mm, read off 0008-front-steel-beige.png
  // (27.35 px/mm, pivot at pixel 903.0, 1237.3, each hand turned to 12).
  const HOUR = at([[0.72, 0], [0.72, 4.75], [1.70, 5.42], [1.72, 5.6], [1.60, 6], [1.44, 6.5], [1.27, 7], [1.07, 7.5],
    [0.855, 8], [0.62, 8.5], [0.35, 9], [0.07, 9.45]], D.hourLen);
  const HOUR_LUME = at([[0.41, 2.1], [0.41, 4.92], [1.31, 5.55], [1.33, 5.7], [1.28, 6], [1.115, 6.5], [0.945, 7],
    [0.745, 7.5], [0.535, 8], [0.315, 8.5], [0.03, 8.96]]);
  const MINUTE = at([[0.665, 0], [0.665, 10.8], [0.52, 12], [0.35, 13], [0.17, 14], [0.07, 14.4]], D.minuteLen);
  // square near end, rounded far corners
  const MINUTE_LUME = at([[0.42, 1.75], [0.42, 9.72], [0.37, 9.84], [0.25, 9.9]]);
  const STEM = at([[0.135, 0], [0.135, 8.25]]);
  const FRAME = at([[0.66, 8.15], [0.73, 8.27], [0.56, 10.34], [0.50, 10.45]]);
  const FRAME_LUME = at([[0.47, 8.40], [0.37, 10.20]]);
  const NEEDLE = at([[0.14, 10.35], [0.10, 14.3]], D.secondsLen);
  const TAIL = [[0.27, -D.secondsTail], [0.29, 0]];

  const THICK = 0.13;          // a hand's black body
  const PROUD = 0.035;         // lume above the body; the body's top sits this far under dims' height
  const EDGE = 0.045;          // rounded edge of the lacquer, where the light catches
  const COLLAR_R = 1.15 * WIDE;       // NOT IN DIMS: the step on the minute hub, from the ring of light in the same picture
  const PIN_R = 0.16;          // NOT IN DIMS: the bright pin, same picture
  const MIN_AIR = 0.1;

  const closed = (right) => [...right, ...right.slice().reverse().map(([x, y]) => [-x, y])];

  // A plate with a quarter-round top edge. Normals are smoothed along gentle curves and left sharp at corners.
  function slab(outline, z0, z1, r, segs = 3) {
    const n = outline.length, pos = [], nor = [], uv = [];
    const edge = outline.map((p, i) => {
      const q = outline[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
    });
    const smooth = (e, o) => {
      const a = edge[e], b = edge[(o + n) % n];
      if (a[0] * b[0] + a[1] * b[1] < 0.85) return a;
      const l = Math.hypot(a[0] + b[0], a[1] + b[1]);
      return [(a[0] + b[0]) / l, (a[1] + b[1]) / l];
    };
    const rings = [{ pts: outline, z: z0, c: 1, s: 0 }];
    for (let k = 0; k <= segs; k++) {
      const a = (k / segs) * Math.PI / 2;
      rings.push({ pts: k ? insetPoly(outline, r * (1 - Math.cos(a))) : outline, z: z1 - r * (1 - Math.sin(a)), c: Math.cos(a), s: Math.sin(a) });
    }
    const put = (x, y, z, nx, ny, nz) => { pos.push(x, y, z); nor.push(nx, ny, nz); uv.push(x, y); };
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, na = smooth(i, i - 1), nb = smooth(i, i + 1);
      for (let k = 0; k + 1 < rings.length; k++) {
        const lo = rings[k], hi = rings[k + 1];
        const v = (ring, p, m) => put(ring.pts[p][0], ring.pts[p][1], ring.z, m[0] * ring.c, m[1] * ring.c, ring.s);
        v(lo, i, na); v(lo, j, nb); v(hi, j, nb);
        v(lo, i, na); v(hi, j, nb); v(hi, i, na);
      }
    }
    const top = rings[rings.length - 1];
    for (const tri of THREE.ShapeUtils.triangulateShape(top.pts.map(([x, y]) => new THREE.Vector2(x, y)), [])) {
      for (const i of tri) put(top.pts[i][0], top.pts[i][1], top.z, 0, 0, 1);
    }
    // The underside is never seen, but shadows are cast by back faces: without it a hand throws only its outline.
    const foot = rings[0];
    for (const tri of THREE.ShapeUtils.triangulateShape(foot.pts.map(([x, y]) => new THREE.Vector2(x, y)), [])) {
      for (const i of [tri[0], tri[2], tri[1]]) put(foot.pts[i][0], foot.pts[i][1], foot.z, 0, 0, -1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    return g;
  }

  // A round hub with the same rounded edge.
  function disc(r, z0, z1, segs = 64) {
    const e = Math.min(EDGE, z1 - z0), round = [];
    for (let k = 0; k <= 4; k++) {
      const a = (k / 4) * Math.PI / 2;
      round.push([r - e + e * Math.cos(a), z1 - e + e * Math.sin(a)]);
    }
    return lathe([[[0, z0], [r, z0]], [[r, z0], [r, z1 - e]], round, [[r - e, z1], [0, z1]]], { segs }).toNonIndexed();
  }

  function buildHands({ M, frozen = false, report, model }) {
    const group = new THREE.Group();
    group.name = 'hands';

    // satin: weak reflection, or a face seen at a slant turns silver
    const steel = model.dial === 'black';
    const metal = steel ? satinLight(new THREE.MeshPhysicalMaterial({ color: RANGER_COLORS.handSteel, metalness: 1, roughness: 0.34 }), 1.45)
      : new THREE.MeshPhysicalMaterial({ color: RANGER_COLORS.hand, metalness: 0, roughness: 0.55,
        specularIntensity: 0.22, clearcoat: 0.08, clearcoatRoughness: 0.4 });
    // the steel hands are filled with the dial's own cream lume
    const lume = steel ? lumeTag(new THREE.MeshPhysicalMaterial({ color: RANGER_COLORS.blackLume, roughness: 0.8, metalness: 0, specularIntensity: 0.3 })) : M.lume;
    if (steel) lume.userData.sparkle = { room: 'soft', strength: 1 };
    // turned down in light, not hue: at full strength the tone mapping washes a lit red out to pink
    const red = new THREE.MeshPhysicalMaterial({ color: RANGER_COLORS.red, metalness: 0, roughness: 0.5,
      specularIntensity: 0.4 });
    red.color.multiplyScalar(0.62);

    let triangles = 0, meshes = 0, casters = 0;
    const mesh = (parent, geos, material, name, cast = true) => {
      const g = merge(geos);
      triangles += g.attributes.position.count / 3;
      const m = new THREE.Mesh(g, material);
      m.name = name;
      m.castShadow = cast;
      m.receiveShadow = true;
      meshes++;
      if (cast) casters++;
      parent.add(m);
    };
    const hand = (name) => {
      const g = new THREE.Group();
      g.name = name;
      group.add(g);
      return g;
    };
    const body = (right, top, r = EDGE) => slab(closed(right), top - PROUD - THICK, top - PROUD, r);
    const fill = (right, top) => slab(closed(right), top - PROUD - 0.01, top, 0.035);

    const hour = hand('hour hand');
    mesh(hour, [body(HOUR, D.hourZ), disc(D.hourHubR, D.hourZ - PROUD - THICK, D.hourZ)], metal, 'hour body');
    mesh(hour, [fill(HOUR_LUME, D.hourZ)], lume, 'hour lume', false);

    const minute = hand('minute hand');
    mesh(minute, [body(MINUTE, D.minuteZ),
      disc(D.minuteHubR, D.minuteZ - PROUD - THICK, D.minuteZ - PROUD),
      disc(COLLAR_R, D.minuteZ - PROUD - 0.01, D.minuteZ)], metal, 'minute body');
    mesh(minute, [fill(MINUTE_LUME, D.minuteZ)], lume, 'minute lume', false);

    const second = hand('seconds hand');
    mesh(second, [body(STEM, D.secondsZ, 0.035), body(FRAME, D.secondsZ), body(TAIL, D.secondsZ),
      disc(D.secondsHubR, D.secondsZ - PROUD - THICK, D.secondsZ)], metal, 'seconds body');
    mesh(second, [fill(FRAME_LUME, D.secondsZ)], lume, 'seconds lume', false);
    // a hair under the frame's face, so the two never fight where they overlap
    mesh(second, [body(NEEDLE, D.secondsZ - 0.004, 0.035)], red, 'seconds tip');
    const p0 = D.secondsZ - 0.01, ph = D.capZ;
    mesh(second, [lathe([[[PIN_R, p0], [PIN_R, ph - 0.09]],
      [[PIN_R, ph - 0.09], [PIN_R - 0.025, ph - 0.04], [PIN_R - 0.08, ph - 0.008], [0, ph]]], { segs: 32 }).toNonIndexed()],
    M.polished, 'centre pin', false);

    // the arbor the three tubes sit on, seen only in the gaps between the hubs
    mesh(group, [lathe([[[0.4, D.dialZ - 0.05], [0.4, D.secondsZ - PROUD - 0.05]]], { segs: 32 }).toNonIndexed()], M.dark, 'hand arbor', false);

    // air under each hand: [what, mm]
    const under = (top) => top - PROUD - THICK;
    const gaps = [
      ['hour hand over the markers', under(D.hourZ) - (D.dialZ + D.markerH)],
      ['minute hand over the hour hand', under(D.minuteZ) - D.hourZ],
      ['seconds hand over the minute hand', under(D.secondsZ) - D.minuteZ],
      ['centre pin under the crystal', D.glassUnder - D.capZ],
    ];
    const angles = {};
    if (report) {
      report.hands = { triangles, meshes, casters, angles, gaps: gaps.map(([what, g]) => [what, +g.toFixed(3)]) };
      for (const [what, g] of gaps) {
        if (!(g >= MIN_AIR - 1e-9)) report.warnings.push(`hands: ${what}: ${g.toFixed(3)} mm, under ${MIN_AIR}`);
      }
    }

    const turn = (g, degrees) => {
      g.rotation.z = -degrees * DEG;
      angles[g.name] = +(degrees % 360).toFixed(3);
    };
    const tick = (date) => {
      const { beats, step } = beat(date, 4);
      const s = date.getSeconds() + date.getMilliseconds() / 1000;
      const min = date.getMinutes() + s / 60;
      turn(hour, ((date.getHours() % 12) + min / 60) * 30);
      turn(minute, min * 6);
      // 480 beats a minute; a frozen clock shows the beat it is in, a running one eases into it
      turn(second, (((beats % 480) + 480) % 480 + (frozen ? 0 : step - 1)) * 0.75);
    };

    return { group, tick };
  }

  return { buildHands };
};
