// The three hands. Hour and minute: a flat brushed face between broad polished slopes, cut off square at the tip; the hour
// hand has a shallow polished channel down its middle, and the minute hand's slopes meet in a ridge before its tip.
// The seconds hand is one polished sliver with a widening tail. It glides: Spring Drive has no beat, so its angle comes
// straight from the milliseconds. Shapes from Time+Tide's macros, sizes from dims.js; heights of the slopes are [E].
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';
import { D, HANDS } from './dims.js';
import { Facets } from './facets.js';

/**
 * A tapering bar along +Y. ends: [[y, half width]...] from tail to tip, the widest in between. slope: width and fall of the
 * polished sides; channel: half width and depth. The top is flat at z1 until the two slopes meet, then it runs down.
 */
function taperedHand({ ends, z0, z1, slope: [sw, fall], channel = null }) {
  const polished = new Facets(), brushed = new Facets();
  // add a station where the slopes meet, so the ridge starts at a clean point
  const st = [];
  ends.forEach(([y, w], i) => {
    st.push([y, w]);
    const n = ends[i + 1];
    if (n && (w - sw) * (n[1] - sw) < 0) { const t = (sw - w) / (n[1] - w); st.push([y + (n[0] - y) * t, sw]); }
  });
  const foot = z1 - fall, top = (w) => Math.min(z1, foot + fall * w / sw), flat = (w) => Math.max(0, w - sw);
  for (let i = 0; i + 1 < st.length; i++) {
    const [ya, wa] = st[i], [yb, wb] = st[i + 1], fa = flat(wa), fb = flat(wb), c = channel ? channel[0] : 0;
    for (const s of [1, -1]) {
      polished.face([[s * wa, ya, foot], [s * wb, yb, foot], [s * fb, yb, top(wb)], [s * fa, ya, top(wa)]], [s * fall, 0, sw]);
      polished.face([[s * wa, ya, z0], [s * wb, yb, z0], [s * wb, yb, foot], [s * wa, ya, foot]], [s, 0, 0]);
      brushed.face([[s * c, ya, z1], [s * c, yb, z1], [s * fb, yb, z1], [s * fa, ya, z1]], [0, 0, 1]);
      if (c) polished.face([[s * c, ya, z1], [s * c, yb, z1], [s * (c - 0.02), yb, z1 - channel[1]], [s * (c - 0.02), ya, z1 - channel[1]]], [-s, 0, 0.4]);
    }
    if (c) polished.face([[-c + 0.02, ya, z1 - channel[1]], [c - 0.02, ya, z1 - channel[1]], [c - 0.02, yb, z1 - channel[1]], [-c + 0.02, yb, z1 - channel[1]]], [0, 0, 1]);
    polished.face([[-wa, ya, z0], [wa, ya, z0], [wb, yb, z0], [-wb, yb, z0]], [0, 0, -1]);
  }
  for (const [y, w, s] of [[...st[0], -1], [...st[st.length - 1], 1]]) {
    const f = flat(w), t = top(w), c = channel ? channel[0] : 0;
    if (c) for (const q of [1, -1]) polished.face([[q * (c - 0.02), y, z1 - channel[1]], [q * c, y, z1], [q * f, y, t], [q * w, y, foot]], [0, s, 0]);
    polished.face([[-w, y, z0], [w, y, z0], [w, y, foot], ...(c ? [[c - 0.02, y, z1 - channel[1]], [-c + 0.02, y, z1 - channel[1]]] : [[f, y, t], [-f, y, t]]), [-w, y, foot]], [0, s, 0]);
  }
  return { polished: polished.geometry(), brushed: brushed.geometry() };
}

/** The seconds hand: a low roof from the needle's tip to the hub, a rounded bar for its tail, ending in a slanting cut. */
function secondsHand({ tip, half, tail, tailW }, [z0, z1]) {
  const f = new Facets([0, 0, (z0 + z1) / 2]);
  // across the needle and tail alike: seven points of a flattened round, scaled by the half width
  const sect = [[-1, 0], [-1, 0.45], [-0.62, 0.85], [0, 1], [0.62, 0.85], [1, 0.45], [1, 0]];
  const st = [[-tail, tailW / 2, 0.42], [-tail + 0.3, tailW / 2, 1], [-1.2, 0.2, 1], [0, half * 1.5, 1], [3, half, 0.95], [tip - 0.3, half * 0.62, 0.7], [tip, half * 0.3, 0.55]];
  const at = ([y, w, h], [u, v]) => [u * w, y, z0 + v * h * (z1 - z0)];
  for (let i = 0; i + 1 < st.length; i++) for (let k = 0; k < sect.length; k++) {
    const l = (k + 1) % sect.length, m = [(sect[k][0] + sect[l][0]) / 2, 0, (sect[k][1] + sect[l][1]) / 2 - 0.4];
    f.face([at(st[i], sect[k]), at(st[i], sect[l]), at(st[i + 1], sect[l]), at(st[i + 1], sect[k])], k === sect.length - 1 ? [0, 0, -1] : m);
  }
  f.face(sect.map(p => at(st[0], p)), [0, -1, 0]).face(sect.map(p => at(st[st.length - 1], p)), [0, 1, 0]);
  return f.geometry();
}

export async function buildHands({ M, F }) {
  const group = new THREE.Group(), hands = {}, H = HANDS;
  const hand = (name, parts) => {
    const g = new THREE.Group();
    g.name = name;
    for (const [geo, mat, label] of parts) { const m = new THREE.Mesh(geo, mat); m.name = `${name}, ${label}`; m.castShadow = m.receiveShadow = true; g.add(m); }
    group.add(g); hands[name] = g;
  };
  const h = taperedHand({
    ends: [[-H.hour.tail, 0.36], [-0.35, H.hour.wide / 2], [0.35, H.hour.wide / 2], [H.hour.tip, H.hour.tipW / 2]],
    z0: D.hourZ[0], z1: D.hourZ[1], slope: [0.2, 0.13], channel: [0.15, 0.05],                                      // [R] widths off the macro
  });
  const m = taperedHand({
    ends: [[-H.minute.tail, 0.27], [-0.3, H.minute.wide / 2], [0.4, H.minute.wide / 2], [H.minute.tip, 0.11]],
    z0: D.minuteZ[0], z1: D.minuteZ[1], slope: [0.27, 0.13],
  });
  hand('hour', [[h.brushed, M.brushed, 'brushed face'], [h.polished, F.silver, 'polished slopes']]);
  hand('minute', [[m.brushed, M.brushed, 'brushed face'], [m.polished, F.silver, 'polished slopes']]);
  const c = H.seconds.cap, z = D.capTop;
  // the hub under all three, and the seconds hand's own cap: a satin disc with a polished edge
  const post = lathe([[[0.34, z - 0.1], [0.34, D.dialZ + 0.02]]], { segs: 32 });
  const rim = lathe([[[c - 0.09, z], [c, z - 0.09]], [[c, z - 0.09], [c, D.secondsZ[0]]], [[c, D.secondsZ[0]], [0.3, D.secondsZ[0]]]], { segs: 64 });
  const disc = new THREE.CircleGeometry(c - 0.09, 64).translate(0, 0, z);
  const uv = disc.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * 0.11, uv.getX(i) * 0.11);
  hand('seconds', [[merge([secondsHand(H.seconds, D.secondsZ), rim.toNonIndexed(), post.toNonIndexed()].map(plain)), F.silver, 'polished'], [disc, M.satin, 'cap']]);
  return {
    group,
    tick(date) {
      const s = date.getSeconds() + date.getMilliseconds() / 1000, mi = date.getMinutes() + s / 60, ho = date.getHours() % 12 + mi / 60;
      hands.seconds.rotation.z = -s * Math.PI / 30; hands.minute.rotation.z = -mi * Math.PI / 30; hands.hour.rotation.z = -ho * Math.PI / 6;
    },
  };
}
const plain = (g) => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g; };
