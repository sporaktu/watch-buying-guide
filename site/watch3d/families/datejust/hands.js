// The three hands and the cap. Hour and minute hands are white-gold roofs, tapering from tail to square tip, each with a
// lume strip let into the ridge (plain roofs on the Roman and diamond dials); the seconds hand is a slim roofed needle with a broader bar tail. Every hand is drawn
// pointing at 12 (+Y), its ridge at the height dims.js gives, and is turned about Z only. Shapes are read off the maker's
// front picture (45.81 px a mm), scanned across each hand turned upright.
import * as THREE from '../../vendor/three.module.js';
import { crown } from '../../kit/facet.js';
import { DEG, lathe, merge } from '../../kit/geo.js';
import { faceOf } from './faces.js';
import { twin } from './finish.js';

/** The part file for one size of the Datejust (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { D } = size;

  const BEAT = 8;                          // steps a second, 28,800 an hour
  const SLOPE = Math.tan(13 * DEG);        // fall of each roof face; finish.js tells the faces apart by this lean
  const BEVEL = 0.035;
  const PROUD = 0.03;                      // the lume over the metal at its edges
  const HUB_OVER = 0.015;                  // a hub's flat top over its hand's ridge, so the two never share a plane

  // NOT IN DIMS: full widths at the tail's end and at the tip, straight between: hour 1.44 to 0.96, minute 1.31 to 0.82
  // (hourW and minuteW say 1.2 all along). The minute tip is at 13.05, not minuteLen 13.35.
  const HOUR = size.own('hands', 'HOUR', {
    z: D.hourZ, thick: 0.2, tail: D.hourTail, tip: D.hourLen, ends: [1.44, 0.96], hub: 1.0,
    lume: [D.hourLume0, D.hourLume1, 0.58],
  });
  const MINUTE = size.own('hands', 'MINUTE', {
    z: D.minuteZ, thick: 0.18, tail: D.minuteTail, tip: 13.05, ends: [1.31, 0.82], hub: 0.85,
    lume: [D.minuteLume0, D.minuteLume1, 0.48],
  });
  // NOT IN DIMS: seconds needle 0.48 wide at the pivot to 0.17 at its tip at 13.8 (secondsLen 14.25); tail bar 0.50 at the
  // pivot to 0.62 at its end at 4.25 (secondsTail 4.35).
  const SECONDS = size.own('hands', 'SECONDS', { z: D.secondsZ, thick: 0.12, hub: 0.66 });
  const NEEDLE = size.own('hands', 'NEEDLE', [[-4.25, 0.62], [0, 0.5], [13.8, 0.17]]);

  const ROOFED = size.own('hands', 'ROOFED', false);         // whether the hubs run on in the two faces of their hands, one pale and one dark, in place of a flat top
  const CAP = size.own('hands', 'CAP', 1);        // how much of the 41's cap and pin, across
  const PIN_GOLD = size.own('hands', 'PIN_GOLD', false);     // whether the line round the pin takes the gold's colour on a gold watch

  function geometry(P) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(P.filter((_, i) => i % 3 !== 2), 2));
    g.computeVertexNormals();              // no shared corners: every face stays flat and every crease sharp
    return crown(g);                       // but for the breath of roundness that lets a reflection run over a facet
  }
  const tri = (P, a, b, c) => P.push(...a, ...b, ...c);
  const quad = (P, a, b, c, d) => { tri(P, a, b, c); tri(P, a, c, d); };

  /**
   * A hand's metal. `pts` is [y, full width] from tail to tip. The top is a roof falling from a ridge at z, with a narrow
   * chamfer along both long sides and across both square ends. Between y = lume[0] and lume[1] the top is left open for
   * the lume, lume[2] wide.
   */
  function blade(pts, z, thick, lume = null) {
    const half = (y) => {
      let i = 1;
      while (i < pts.length - 1 && y > pts[i][0]) i++;
      const [a, wa] = pts[i - 1], [b, wb] = pts[i];
      return (wa + (wb - wa) * (y - a) / (b - a)) / 2;
    };
    const first = pts[0][0], last = pts[pts.length - 1][0], z0 = z - thick;
    const w = lume ? lume[2] / 2 : 0, roof = (x) => z - SLOPE * Math.abs(x);
    const ys = [first, first + BEVEL, ...pts.slice(1, -1).map((p) => p[0]), ...(lume ? lume.slice(0, 2) : []), last - BEVEL, last]
      .sort((a, b) => a - b);
    // the outline of one cut across the hand, from under the right side over the ridge to under the left
    const section = (y) => {
      const h = half(y), drop = y === first || y === last ? BEVEL : 0;
      const at = (x, dz = 0) => [x, y, roof(x) - drop - dz];
      const right = [[h, y, z0], at(h, BEVEL * 0.8), at(h - BEVEL), ...(w ? [at(w)] : [])];
      return [...right, at(0), ...right.map(([x, , zz]) => [-x, y, zz]).reverse()];
    };
    const P = [], rows = ys.map(section), n = rows[0].length, mid = (n - 1) / 2;
    for (let i = 0; i < rows.length - 1; i++) {
      const a = rows[i], b = rows[i + 1];
      const open = lume && ys[i] >= lume[0] && ys[i + 1] <= lume[1];
      for (let k = 0; k < n; k++) {
        if (open && (k === mid - 1 || k === mid)) continue;
        const j = (k + 1) % n;             // the last pair closes the underside
        quad(P, a[k], b[k], b[j], a[j]);
      }
    }
    const front = rows[0], back = rows[rows.length - 1];
    for (let k = 1; k < n - 1; k++) { tri(P, front[0], front[k], front[k + 1]); tri(P, back[0], back[k + 1], back[k]); }
    if (lume) {                            // the cut ends of the ridge, facing into the slot
      const end = (y) => [[w, y, roof(w)], [0, y, z], [-w, y, roof(w)]];
      const [a, b, c] = end(lume[0]), [d, e, f] = end(lume[1]);
      tri(P, a, c, b); tri(P, d, e, f);
    }
    return geometry(P);
  }

  /** The flat lume in its slot: a slab with a small chamfer round its top, its sides running down inside the hand. */
  function strip({ z, thick, lume: [a, b, width] }) {
    const w = width / 2, c = 0.02, top = z - SLOPE * w + PROUD, P = [];
    const ring = (inset, zz) => [[w - inset, a + 0.004 + inset, zz], [w - inset, b - 0.004 - inset, zz],
      [-w + inset, b - 0.004 - inset, zz], [-w + inset, a + 0.004 + inset, zz]];
    const rings = [ring(0, z - thick + 0.02), ring(0, top - c), ring(c, top)];
    for (let i = 0; i < 2; i++) {
      for (let k = 0; k < 4; k++) quad(P, rings[i][k], rings[i][(k + 1) % 4], rings[i + 1][(k + 1) % 4], rings[i + 1][k]);
    }
    quad(P, ...rings[2]);
    return geometry(P);
  }

  /** A turned part from its section, listed from the bottom outside to the top middle; every corner is a crease. */
  const turned = (pts, segs = 48) => lathe(pts.slice(1).map((p, i) => [pts[i], p]), { segs });
  /** A flat hub with a chamfered rim. */
  const disc = (r, z0, z1) => turned([[0, z0], [r - BEVEL, z0], [r, z0 + BEVEL], [r, z1 - BEVEL], [r - BEVEL, z1], [0, z1]]);

  /** A hub with its hand's own two faces: a round roof with a chamfered edge. */
  function roofed(r, z0, z, n = 40) {
    const P = [], at = (e, i, q, drop) => { const a = Math.PI * (i / n - 0.5), x = e * q * Math.cos(a); return [x, q * Math.sin(a), z - SLOPE * Math.abs(x) - drop]; };
    for (const e of [1, -1]) for (let i = 0; i < n; i++) {
      const [j, k] = e > 0 ? [i, i + 1] : [i + 1, i], a = at(e, j, r - BEVEL, 0), b = at(e, k, r - BEVEL, 0), c = at(e, j, r, BEVEL * 0.8), d = at(e, k, r, BEVEL * 0.8);
      tri(P, [0, 0, z], a, b);
      quad(P, a, c, d, b);
      quad(P, c, [c[0], c[1], z0], [d[0], d[1], z0], d);
    }
    return geometry(P);
  }

  async function buildHands({ F, report, model }) {
    const group = new THREE.Group(), lumed = faceOf(model, size.own('faces', 'FACES', {})).lume;
    group.name = 'hands';
    const mesh = (to, geo, mat, name) => {
      const m = new THREE.Mesh(geo, mat);
      m.name = name; m.castShadow = true; m.receiveShadow = true;
      to.add(m);
    };
    const child = (name) => { const g = new THREE.Group(); g.name = name; group.add(g); return g; };
    const hour = child('hour'), minute = child('minute'), seconds = child('seconds'), cap = child('cap');
    // The flat hubs and cap: F.hub's metal in the bezel's room, which is white square on with a black arc round it, so a flat top is
    // bright and its chamfer partly black, as on Rolex's picture [R]; in the studio they were dull grey.
    const hubs = F.hub.clone();
    hubs.onBeforeCompile = F.hub.onBeforeCompile; hubs.customProgramCacheKey = F.hub.customProgramCacheKey;   // clone() leaves out the gold
    hubs.envMap = F.bezelRoom;

    for (const [g, s] of [[hour, HOUR], [minute, MINUTE]]) {
      const pts = [[-s.tail, s.ends[0]], [s.tip, s.ends[1]]];
      mesh(g, blade(pts, s.z, s.thick, lumed ? s.lume : null), F.hand, `${g.name} hand`);
      if (lumed) mesh(g, strip(s), F.lume, `${g.name} lume`);
      if (ROOFED) mesh(g, roofed(s.hub, s.z - s.thick - 0.01, s.z + 0.006), F.hand, `${g.name} hub`);
      else mesh(g, disc(s.hub, s.z - s.thick - 0.01, s.z + HUB_OVER), hubs, `${g.name} hub`);
    }
    mesh(seconds, blade(NEEDLE, SECONDS.z, SECONDS.thick), F.hand, 'seconds hand');
    if (ROOFED) mesh(seconds, roofed(SECONDS.hub, SECONDS.z - SECONDS.thick - 0.01, SECONDS.z + 0.006), F.hand, 'seconds hub');
    else mesh(seconds, disc(SECONDS.hub, SECONDS.z - SECONDS.thick - 0.01, SECONDS.z + HUB_OVER), hubs, 'seconds hub');

    // The cap stands still, on the post all the hands turn round. Its top is slightly domed, with the pin in its middle.
    const top = D.capZ - 0.035;
    const round = (pts) => turned(pts.map(([r, z]) => [r * CAP, z]));
    mesh(cap, merge([
      round([[0.4, D.dialZ - 0.05], [0.4, top - 0.12]]),
      round([[0, top - 0.13], [0.62, top - 0.13], [0.66, top - 0.09], [0.66, top - 0.06], [0.6, top - 0.015], [0.42, top - 0.004], [0.25, top], [0, top]]),
      round([[0.2, top - 0.01], [0.2, D.capZ - 0.025], [0.175, D.capZ], [0, D.capZ]]),
    ]), hubs, 'cap and pin');
    // the fine shadow line round the pin, as the picture shows it
    const line = PIN_GOLD ? twin(F.hub) : F.hub.clone();
    line.envMap = hubs.envMap;
    line.color.set(0x55585c); line.roughness = 0.4;
    mesh(cap, round([[0.255, top - 0.005], [0.255, top + 0.008], [0.2, top + 0.008]]), line, 'pin line');

    function tick(date) {
      const s = Math.floor((date.getSeconds() + date.getMilliseconds() / 1000) * BEAT + 1e-6) / BEAT;
      const m = date.getMinutes() + s / 60, h = (date.getHours() % 12) + m / 60;
      hour.rotation.z = -h * 30 * DEG;
      minute.rotation.z = -m * 6 * DEG;
      seconds.rotation.z = -s * 6 * DEG;
      report.hands = { hour: h * 30, minute: m * 6, seconds: s * 6 };
    }

    return { group, tick };
  }

  return { buildHands };
};
