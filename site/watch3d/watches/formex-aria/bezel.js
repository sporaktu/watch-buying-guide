// The Aria's bezel, the sloping ring down to the dial, and the front crystal. All bodies of revolution about +Z, but the
// flat top is brushed straight from 12 to 6, not round the ring.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE, TAU, arc, gridGeo, lathe } from '../../kit/geo.js';
import { D } from './dims.js';

const SEGS = 360;
const BULGE = 0.07;              // NOT IN DIMS: [E] the polished slope stands this much proud of a straight cone
const EDGE = 0.045;              // NOT IN DIMS: [R] the bright line at each side of the brushed top
const BEVEL_Z = 4.86;            // NOT IN DIMS: [R] outer edge of the crystal's bevel
// NOT IN DIMS: how strongly each face of the crystal reflects. The kit's 0.2 veils a flat one, and at 0.05 a lamp seen
// along the glass still hid the dial.
const GLASS = { top: 0.02, inner: 0.006, bevel: 0.3 };

/** The slope from the band up to the top, a shallow arc: list of [r, z]. */
function slope(n = 14) {
  const a = [D.caseR, D.bezelBandZ], b = [D.bezelTopR + EDGE, D.bezelTopZ - EDGE * 0.7], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
  return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, h = 4 * BULGE * t * (1 - t); return [a[0] + dx * t + h * dz / l, a[1] + dz * t - h * dx / l]; });
}

export async function buildBezel({ M, F }) {
  const group = new THREE.Group(), made = [], own = [];
  group.name = 'bezel';
  const add = (g, m, name, { cast = true, receive = true, order = 0 } = {}) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = cast; o.receiveShadow = receive; o.renderOrder = order; made.push(g); group.add(o); return o; };
  const { caseR: R, bezelZ0: z0, bezelTopR: rt, bezelInR: ri, bezelTopZ: zt } = D, seat = D.glassIn - 0.03;

  // the upright band, brushed round the ring, with the underside that closes it
  add(lathe([[[16.9, z0], [R - 0.02, z0]], [[R - 0.02, z0], [R, z0 + 0.02], [R, D.bezelBandZ]]], { segs: SEGS }), F.ti, 'bezel band');
  // the flat top: grain straight up and down the dial
  const flat = gridGeo(3, SEGS, (i, j, o) => { const r = ri + EDGE + (rt - ri - 2 * EDGE) * i / 2, a = TAU * j / SEGS; o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = zt; },
    (i, j, o) => { const r = ri + EDGE + (rt - ri - 2 * EDGE) * i / 2, a = TAU * j / SEGS; o[0] = r * Math.sin(a) / BRUSH_TILE; o[1] = r * Math.cos(a) / BRUSH_TILE; }, { closedJ: true });
  add(flat, F.ti, 'bezel top');
  add(lathe([slope(), [[rt + EDGE, zt - EDGE * 0.7], [rt, zt - EDGE * 0.15], [rt - EDGE, zt]], [...arc(ri + EDGE, zt - EDGE, EDGE, Math.PI / 2, Math.PI, 4)], [[ri, zt - EDGE], [ri, seat]]], { segs: SEGS }), F.pol, 'bezel polished');
  // the dark line between bezel and case
  add(lathe([[[19.45, 2.95], [19.45, z0 + 0.1]]], { segs: 160 }), F.gap, 'bezel seam', { cast: false });
  // the seat under the crystal's edge, then the satin ring leaning in and down to the dial
  add(lathe([[[ri + 0.02, seat], [D.glassFlatR, seat]], [[D.glassFlatR, seat], [D.dialOpenR, D.dialZ - 0.02]]], { segs: SEGS }), F.ti, 'bezel rehaut', { cast: false });

  // the crystal: thin layers that only add reflections
  const glass = (from, k, name) => { const m = from.clone(); m.name = name; m.specularIntensity = k; own.push(m); return m; };
  const Rg = D.glassR, Rf = D.glassFlatR, T = D.glassTop, plain = { cast: false, receive: false };
  add(lathe([[[Rf, T], [Rf - 0.2, T], [0.2, T], [0, T]]], { segs: SEGS }), glass(M.crystal, GLASS.top, 'crystal top'), 'crystal top', { ...plain, order: 20 });
  add(lathe([[[Rg, D.glassIn], [Rg, BEVEL_Z]], [[Rg, BEVEL_Z], [Rf, T]]], { segs: SEGS }), glass(M.crystal, GLASS.bevel, 'crystal bevel'), 'crystal bevel', { ...plain, order: 21 });
  add(lathe([[[0, D.glassIn], [0.2, D.glassIn], [Rf, D.glassIn]]], { segs: 160 }), glass(M.crystalInner, GLASS.inner, 'crystal underside'), 'crystal underside', { ...plain, order: 19 });
  return { group, dispose() { for (const g of made) g.dispose(); for (const m of own) m.dispose(); } };
}
