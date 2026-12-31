// Three hands, in the metal of the dial's markers, on stacked round hubs with a small pin in the middle, a ring with a steel dot in it. Hour and minute are straight
// batons with a ridge down the middle, so one half is light while the other is dark, a square tail, a rounded tip, and
// a rectangular slot filled with cream lume; the seconds hand is a plain narrow bar with no lume.
// Every hand is drawn pointing at 12 (+Y) and turned about Z; heights and lengths come from dims.js.
// The time comes from the Date passed to tick() and nothing moves by dt, so a pinned clock needs no special case.
// Calibre MT5633 beats at 4 Hz: the seconds hand takes 8 steps a second.
import * as THREE from '../../vendor/three.module.js';
import { DEG, bevelPlate, lathe } from '../../kit/geo.js';
import { makeLume } from './finish.js';

/** The part file for one size of the Royal (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { D, own } = size;

  const BEAT = 8;
  // mm, read off the maker's own picture (research file); thick and drop are estimates from the angled dial photos
  const HOUR = own('hands', 'HOUR', { slot: [1.97, 7.87, 0.75], thick: 0.24, drop: 0.13, hub: 1.2, tip: 0.55 });
  const MINUTE = own('hands', 'MINUTE', { slot: [4.7, 12.25, 0.5], thick: 0.22, drop: 0.1, hub: 1.0, tip: 0.42 });
  const SECONDS = own('hands', 'SECONDS', { thick: 0.12, hub: 0.825 });
  const PIN = own('hands', 'PIN', 0.25), EDGE = 0.035;

  function mesh(geo, mat, name, cast = true) {
    const m = new THREE.Mesh(geo, mat);
    m.name = name; m.castShadow = cast; m.receiveShadow = true;
    return m;
  }

  /** A flat disc with a small chamfer round its top edge. */
  const disc = (r, z0, z1, c = 0.025, segs = 72) => lathe([
    [[r, z0], [r, z1 - c]], [[r, z1 - c], [r - c, z1]], [[r - c, z1], [0, z1]],
  ], { segs });

  /** Right half of a baton's outline from the middle of its tail to the middle of its tip; the tip is part of an ellipse. */
  function halfOutline(w, tail, len, tip, inset) {
    const x = w / 2 - inset, pts = [[0, -tail + inset], [x, -tail + inset]];
    for (let k = 0; k <= 8; k++) { const t = (Math.PI / 2) * k / 8; pts.push([x * Math.cos(t), len - tip + (tip - inset) * Math.sin(t)]); }
    pts[pts.length - 1][0] = 0;
    return pts;
  }

  /** A baton with a ridge down the middle: two flat facets, a fine bright edge, upright walls, and a slot cut through it. */
  function baton({ w, tail, len, tip, slot, thick, drop }, z1) {
    const roof = (x) => z1 - drop * Math.abs(x) / (w / 2), z0 = z1 - thick, [s0, s1, sw] = slot, pos = [];
    const tri = (a, b, c) => pos.push(...a, ...b, ...c);
    const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
    const out = halfOutline(w, tail, len, tip, 0), top = halfOutline(w, tail, len, tip, EDGE), h = sw / 2;
    for (const s of [1, -1]) {
      const v = (x, y, z) => [s * x, y, z], face = (...p) => (s > 0 ? p : p.reverse());
      const poly = [...top, [0, s1], [h, s1], [h, s0], [0, s0]].map(([x, y]) => new THREE.Vector2(x, y));
      for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(poly, [])) {
        tri(...face(...[a, b, c].map(i => v(poly[i].x, poly[i].y, roof(poly[i].x)))));
      }
      for (let i = 0; i + 1 < out.length; i++) {
        const [p, q, a, b] = [out[i], out[i + 1], top[i], top[i + 1]];
        const low = (o) => roof(o[0]) - EDGE;
        quad(...face(v(p[0], p[1], low(p)), v(q[0], q[1], low(q)), v(b[0], b[1], roof(b[0])), v(a[0], a[1], roof(a[0]))));
        quad(...face(v(p[0], p[1], z0), v(q[0], q[1], z0), v(q[0], q[1], low(q)), v(p[0], p[1], low(p))));
      }
      // the slot's walls, seen from inside it
      for (const [p, q] of [[[h, s0], [h, s1]], [[h, s1], [0, s1]], [[0, s0], [h, s0]]]) {
        quad(...face(v(p[0], p[1], z0), v(p[0], p[1], roof(p[0])), v(q[0], q[1], roof(q[0])), v(q[0], q[1], z0)).reverse());
      }
      quad(...face(v(0, -tail, z0), v(0, len, z0), v(w / 2, len - tip, z0), v(w / 2, -tail, z0)));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(pos.filter((_, i) => i % 3 !== 2).map(n => n / 6), 2));
    g.computeVertexNormals();
    return { geo: g, lume: bevelPlate([[-h, s0], [h, s0], [h, s1], [-h, s1]], z0 + 0.02, roof(h) - 0.012, 0) };
  }

  async function buildHands({ M, report, model, face }) {
    const group = new THREE.Group();
    group.name = 'hands';
    const { metals: metal, lume: day } = face(model), lume = makeLume(M, day);
    const lumed = (name, spec, z, hubFrom) => {
      const hand = new THREE.Group(), b = baton(spec, z);
      hand.name = name;
      hand.add(mesh(b.geo, metal.facet, `${name}: metal`), mesh(b.lume, lume, `${name}: lume`, false),
        mesh(disc(spec.hub, hubFrom, z + 0.02), metal.hub, `${name}: hub`));
      return hand;
    };
    const hour = lumed('hour hand', { ...HOUR, w: D.hourW, tail: D.hourTail, len: D.hourLen }, D.hourZ, D.hourZ - HOUR.thick);
    const minute = lumed('minute hand', { ...MINUTE, w: D.minuteW, tail: D.minuteTail, len: D.minuteLen }, D.minuteZ, D.hourZ + 0.05);
    const seconds = new THREE.Group(), half = D.secondsW / 2, z = D.secondsZ;
    seconds.name = 'seconds hand';
    seconds.add(
      mesh(bevelPlate([[-half, -D.secondsTail], [half, -D.secondsTail], [half, D.secondsLen], [-half, D.secondsLen]], z - SECONDS.thick, z, 0.03, { under: true }), metal.facet, 'seconds hand: metal'),
      mesh(disc(SECONDS.hub, D.minuteZ + 0.05, z + 0.02), metal.hub, 'seconds hand: hub'),
    );
    // [R] the pin: a low ring in the hands' metal, hollowed, with the steel end of the arbor in it
    const top = z + 0.02 + 0.3 * (D.capZ - z), ring = lathe([[[PIN, z], [PIN, top - 0.03]], [[PIN, top - 0.03], [PIN - 0.03, top]], [[PIN - 0.03, top], [PIN * 0.72, top]], [[PIN * 0.72, top], [PIN * 0.42, z + 0.03]]], { segs: 48 });
    const pin = new THREE.Group(); pin.name = 'centre pin';
    pin.add(mesh(ring, metal.hub, 'centre pin: ring', false), mesh(disc(PIN * 0.44, z, z + 0.05, 0.02, 32), M.polished, 'centre pin: arbor', false));
    group.add(hour, minute, seconds, pin);
    if (report) {
      let n = 0;
      group.traverse(o => { if (o.isMesh) n += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
      report.hands = { triangles: n };
    }
    const tick = (date) => {
      const s = date.getSeconds() + Math.floor(date.getMilliseconds() * BEAT / 1000) / BEAT, m = date.getMinutes() + s / 60;
      hour.rotation.z = -((date.getHours() % 12) * 30 + m * 0.5) * DEG;
      minute.rotation.z = -m * 6 * DEG;
      seconds.rotation.z = -s * 6 * DEG;
    };
    return { group, tick };
  }

  return { buildHands };
};
