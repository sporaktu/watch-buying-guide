// The smooth polished bezel. The crystal and its gasket, which every bezel shares, are in crystal.js.
//
// The bezel is one closed turned section, read off the maker's side view (S) and front view (F): a skirt that leans out from
// the seat, a tight round at the widest point, a steep narrow band, a crisp turn, the broad and almost straight slope, a
// crisp crest and a narrow bevel falling to the inner wall. A mirror this wide shows every fault, so each row of the section
// carries its own normal, taken from the curve and never from the triangles, and the crisp lines are true small rounds.
//
// A STATED TRICK: on F the two narrow faces, the steep band and the inner bevel, are not the slope's tone: they mirror the
// case and the crystal beside them, which the room of F.bezel does not hold. So those two carry a grey, by the angle round the
// dial, as F shows it. The crystal's rim is done the same way. The broad slope is plain mirror.
//
// TWO SHAPES. The 41's ring is a cone, all but straight in section. The smaller sizes wear a dome (size table bezel, DOMED): the
// section is an arc, so its black fields sweep across the ring where the cone's stand square to it. What the dome mirrors was read off
// the maker's front picture of 126200-0002, each pixel put back to the direction it shows, and is drawn with hard edges (relief.js).
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU } from '../../kit/geo.js';
import { relief } from './relief.js';

// The dome's room [R]: a is the direction's angle round the dial, 0 at 3 o'clock and + toward 12, p its angle off the dial's axis.
const DOME = `float a = degrees( atan( d.y, d.x ) ), p = degrees( acos( clamp( d.z, - 1.0, 1.0 ) ) ), b = a > 100.0 ? a - 360.0 : a;
  float v = mix( mix( 1.3, 0.72, smoothstep( 48.0, 112.0, p ) ), mix( 1.6, 1.08, smoothstep( 60.0, 112.0, p ) ), smoothstep( - 0.25, 0.45, d.y ) );
  float l1 = - 180.0 + 0.86 * ( p - 62.0 ), x = p - 45.6, r1 = - 80.0 - min( 1.42 * x, 8.0 + 0.83 * x );
  float l2 = - 42.0 + 0.7 * ( p - 48.0 ), y = max( 0.0, p - 97.5 ), r2 = 23.0 + 0.16 * ( p - 60.0 ) + 0.07 * y * y;
  v *= 1.0 - 0.42 * smoothstep( - 215.0, - 165.0, b ) * ( 1.0 - smoothstep( - 150.0, - 120.0, b ) );
  v *= 1.0 - 0.66 * step( 0.0, a ) * ( 1.0 - smoothstep( r2 - 4.0, r2 + 42.0, a ) );
  v *= 1.0 - 0.1 * smoothstep( 58.0, 64.0, a ) * ( 1.0 - smoothstep( 82.0, 88.0, a ) );
  v *= 1.0 - 0.28 * smoothstep( - 34.0, - 24.0, a ) * step( a, 10.0 );
  v = mix( v, 0.004, smoothstep( l1 - 0.7, l1 + 0.7, b ) * ( 1.0 - smoothstep( r1 - 6.0, r1 + 5.0, b ) ) );
  v = mix( v, mix( 0.5, 0.004, smoothstep( - 41.0, - 21.0, a ) ), smoothstep( l2 - 0.6, l2 + 0.6, a ) * ( 1.0 - smoothstep( r2 - 0.7, r2 + 0.7, a ) ) );
  return mix( 1.0, mix( v, 1.0, smoothstep( 118.0, 124.0, p ) ), smoothstep( 30.0, 42.0, p ) );`;      // outside the dome the vertex greys say it all

/** The part file for one size of the Datejust (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { D } = size;

  const SEGS = 320;
  // NOT IN DIMS: the crest's radius. F has the line between slope and bevel at 16.80 to 16.90 on seven radii (dims: 17.0).
  const CREST_R = size.own('bezel', 'CREST_R', 16.88);
  const DOMED = size.own('bezel', 'DOMED', false);
  const BOW = size.own('bezel', 'BOW', 0.04);   // [R] S: how far the slope stands out over a straight line, in its middle
  // NOT IN DIMS: the inner bevel's foot. On F the bevel runs in to r 16.55 and leaves only a hairline beside the crystal, so it
  // ends in a small lip that stands a little inside the wall at bezelInnerR (16.6).
  const LIP_R = size.own('bezel', 'LIP_R', 16.56);
  const BEVEL_Z = size.own('bezel', 'BEVEL_Z', 7.8);         // [E] the lip's height
  const SLIT_R = size.own('bezel', 'SLIT_R', 19.2);         // [E] the wall under the foot
  const FOOT_Z = size.own('bezel', 'FOOT_Z', 5.56);         // [E] the inner wall ends here, over the seat's floor and well below the ledge
  const LEDGE = size.own('bezel', 'LEDGE', 0);           // [R] F: inside the dome's black groove a flat pale lip runs in to the crystal: its inner radius
  const ROUND = size.own('bezel', 'ROUND', { edge: 0.15, turn: 0.05, crest: 0.045, foot: 0.05 });   // [R] S, edge; [E] the others: they read as lines on F

  // Tones of the narrow faces on F, 0 to 255, every ten degrees from 3 o'clock toward 12.
  const BAND = DOMED ? [20, 8, 8, 8, 8, 8, 8, 8, 8, 8, 12, 60, 230, 240, 240, 230, 120, 70, 150, 150, 12, 8, 8, 8, 8, 8, 12, 60, 190, 200, 200, 190, 120, 12, 8, 8] : [50, 53, 140, 109, 101, 108, 112, 141, 142, 142, 171, 197, 197, 184, 178, 199, 229, 248, 208, 141, 142, 141, 141, 142, 143, 139, 90, 69,
    69, 119, 193, 215, 162, 109, 50, 50];
  const BEVEL = size.own('bezel', 'BEVEL', DOMED ? Array(36).fill(8) : [150, 45, 60, 45, 31, 30, 31, 31, 31, 30, 39, 151, 190, 192, 148, 43, 42, 41, 36, 32, 20, 23, 80, 160, 200, 230, 233, 241, 244, 244, 244, 243,
    241, 235, 232, 220]);

  const linear = (tone) => { const s = tone / 255; return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
  /** A table's value at an angle in degrees, as light. */
  function toneAt(table, deg) {
    const p = ((deg % 360) + 360) % 360 / 10, i = Math.floor(p), t = p - i;
    return linear(table[i % 36] * (1 - t) + table[(i + 1) % 36] * t);
  }

  // --- sections: rows of [r, z, a], a being the way the surface faces: 0 up out of the dial, 90 outward, -90 to the axis -----
  const facing = (r0, z0, r1, z1) => Math.atan2(z1 - z0, r0 - r1) / DEG;   // of a line walked from the foot up to the crest
  /** The corner p, where a face looking to a0 meets one looking to a1, as an arc of radius rad. */
  function round([r, z], a0, a1, rad, n) {
    const n0 = [Math.sin(a0 * DEG), Math.cos(a0 * DEG)], n1 = [Math.sin(a1 * DEG), Math.cos(a1 * DEG)];
    const k = rad / (1 + n0[0] * n1[0] + n0[1] * n1[1]), c = [r - k * (n0[0] + n1[0]), z - k * (n0[1] + n1[1])];
    return Array.from({ length: n + 1 }, (_, i) => {
      const a = a0 + (a1 - a0) * i / n;
      return [c[0] + rad * Math.sin(a * DEG), c[1] + rad * Math.cos(a * DEG), a];
    });
  }

  /** The bezel's section from its foot over the crest to the foot of the inner wall, in runs that share a tone. */
  function section() {
    const base = [D.bezelBaseR, D.bezelZ0], turn = [D.bezelTurnR, D.bezelTurnZ], crest = [CREST_R, D.bezelTop], low = [LIP_R, BEVEL_Z];
    // the widest point's corner stands out a little, so that its round reaches bezelR
    let edge = [D.bezelR, D.bezelEdgeZ], skirt, band;
    for (let i = 0; i < 6; i++) {
      skirt = facing(...base, ...edge); band = facing(...edge, ...turn);
      const far = Math.max(...round(edge, skirt, band, ROUND.edge, 24).map(p => p[0]));
      edge = [edge[0] + D.bezelR - far, edge[1]];
    }
    const chord = facing(...turn, ...crest), length = Math.hypot(turn[0] - crest[0], turn[1] - crest[1]);
    const swing = 2 * Math.atan(2 * BOW / length) / DEG, big = length / 2 / Math.sin(swing * DEG), bevel = facing(...crest, ...low);
    const mid = [(turn[0] + crest[0]) / 2, (turn[1] + crest[1]) / 2], back = big * Math.cos(swing * DEG);
    const c = [mid[0] - back * Math.sin(chord * DEG), mid[1] - back * Math.cos(chord * DEG)];
    const rows = DOMED ? 32 : 8, slope = Array.from({ length: rows + 1 }, (_, i) => { const a = chord + swing * (0.985 - 1.95 * i / rows); return [c[0] + big * Math.sin(a * DEG), c[1] + big * Math.cos(a * DEG), a]; });
    return {
      // under the foot a wall goes down past the seat's floor, so nothing shows through the slit there
      under: [[SLIT_R, D.seatZ - 0.08, 90], [SLIT_R, D.bezelZ0, 90], [SLIT_R, D.bezelZ0, 180]],
      skirt: [...round(base, 180, skirt, ROUND.foot, 3), ...round(edge, skirt, band, ROUND.edge, 8)],
      band: round(edge, skirt, band, ROUND.edge, 8).slice(-1),
      turn: round(turn, band, chord + swing, ROUND.turn, 4),
      slope,
      crest: round(crest, chord - swing, bevel, ROUND.crest, 4),
      bevel: [...round(low, bevel, -90, LEDGE ? 0.02 : ROUND.foot, 3)],
      ledge: LEDGE ? [[LIP_R, BEVEL_Z + 0.02, 0], [LEDGE, BEVEL_Z + 0.02, 0]] : [],
      wall: [[D.bezelInnerR, BEVEL_Z - 0.12, -90], [D.bezelInnerR, FOOT_Z, -90]],
    };
  }

  /** Rows of [r, z, a, light(deg)] turned about the axis, with their own normals and a grey at each corner. */
  function turned(rows, segs = SEGS) {
    const P = [], N = [], C = [], U = [], idx = [], w = segs + 1;
    rows.forEach(([r, z, a, light], i) => {
      for (let j = 0; j <= segs; j++) {
        const t = TAU * (j % segs) / segs, c = Math.cos(t), s = Math.sin(t), g = light ? light(360 * j / segs) : 1;
        P.push(r * c, r * s, z); N.push(Math.sin(a * DEG) * c, Math.sin(a * DEG) * s, Math.cos(a * DEG));
        C.push(g, g, g); U.push(j / segs, i / rows.length);
        // two rows in one place are only a change of grey, with no face between them
        if (i && j && (r !== rows[i - 1][0] || z !== rows[i - 1][1])) { const q = i * w + j; idx.push(q - 1 - w, q - w, q, q - 1 - w, q, q - 1); }
      }
    });
    const g = new THREE.BufferGeometry();
    for (const [name, list, size] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['uv', U, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
    g.setIndex(idx);
    return g;
  }

  /** A copy of one of this watch's steels that takes the greys. A plain clone() would lose what finish.js wrote into its shader. */
  function greyed(m) {
    const c = m.clone();
    c.onBeforeCompile = m.onBeforeCompile;
    c.customProgramCacheKey = m.customProgramCacheKey;
    c.vertexColors = true;
    return c;
  }

  function bezelGeometry() {
    const s = section(), lit = (rows, light) => rows.map(([r, z, a]) => [r, z, a, light]);
    // what the room gives straight down there is 0.6 of white, and the band must also be dark from the side [R, S: black]
    const band = (deg) => Math.min(1, 1.35 * toneAt(BAND, deg)), bevel = (deg) => 0.9 * toneAt(BEVEL, deg);
    return turned([
      ...lit(s.under, () => 0.05), ...lit(s.skirt, () => 0.14), ...lit(s.band, band), ...lit(s.turn.slice(0, 1), band), ...lit(s.turn.slice(1)), ...lit(s.slope), ...lit(s.crest.slice(0, -1)),
      ...lit(s.crest.slice(-1), bevel), ...lit(s.bevel, bevel), ...lit(s.ledge, () => 0.98), ...lit(s.wall, () => 0.05),
    ]);
  }

  async function buildBezel({ M, F, report }) {
    const group = new THREE.Group();
    group.name = 'bezel';
    const metal = greyed(F.bezel), ring = new THREE.Mesh(bezelGeometry(), DOMED ? relief(metal, { room: DOME, share: 1, name: 'dome' }) : metal);
    ring.name = 'bezel, polished ring';
    ring.castShadow = ring.receiveShadow = true;

    group.add(ring);

    let triangles = 0;
    group.traverse((o) => {
      if (!o.isMesh) return;
      triangles += o.geometry.index.count / 3;
      if (o.geometry.attributes.position.array.some(v => !Number.isFinite(v))) (report.warnings ||= []).push(`bezel: ${o.name} has a position that is not a number`);
    });
    const { max, min } = new THREE.Box3().setFromObject(ring);
    if (Math.abs(max.x - D.bezelR) > 0.02 || Math.abs(max.z - D.bezelTop) > 0.03 || min.z > D.bezelZ0) (report.warnings ||= []).push('bezel: the ring is not the size of dims.js');
    report.bezel = { across: +(2 * max.x).toFixed(3), top: +max.z.toFixed(3), triangles };
    return { group };
  }

  return { BEVEL_Z, linear, toneAt, turned, greyed, buildBezel };
};
