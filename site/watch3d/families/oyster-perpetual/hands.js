// Hands: broad square-ended hour and minute hands and a slim seconds hand, polished gold in the markers' colour, each folded along its
// middle into two facets, with a lume strip let into the outer part of the hour and minute hands; a chamfered cap with a
// pin over the pivot, and the stepped post they all ride on.
// Every hand is drawn pointing at 12 (+Y), its ridge at the height dims.js gives, and turned about Z. One function,
// blade(), makes all three: a bar joined to a round hub, cut face by face so that every crease stays sharp.
//
// TWO STATED TRICKS, both so that the hands read as polished white gold: bright from the front and from the first view, one
// facet a little lighter than the other as in the photographs of real ones, and catching the dark only as the watch turns:
//   - the facets' shading normals lean LEAN from the axis, and fan out by FAN along the hand, so that a dark reflection
//     slides along a facet; the metal itself, held to 0.16 thick, can only lean about 5 degrees;
//   - the hands mirror a small light tent of their own (handsLight(), bright ahead with a dark ring round it), not the kit's
//     studio, which has nothing bright where the facets look.
// That is the first reference's. On a pale dial such hands are lost, and Rolex's pictures show one facet white and the other dark. The hands of
// the current bodies (SHINE.split in their size tables) lean a little more, mirror a plain bright tent and have the facet away from the lamp
// shaded (shaded()): in the display case too, which takes a material's own room away.
import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe, bevelPlate } from '../../kit/geo.js';
import { grain } from './finish.js';
import { FACES } from './faces.js';

/** The part file for one size of the Oyster Perpetual (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { D } = size;
  const BEAT = 8;            // 28,800 an hour
  // lean, fan: see LEAN and FAN. split: one facet light and the other dark, see shaded().
  const SHINE = size.own('hands', 'SHINE', { lean: 12, fan: 4, split: false });
  const LEAN = SHINE.lean * DEG;
  const FAN = SHINE.fan * DEG;       // the normals lean this much outward at the tip, and as much the other way at the same distance back
  const MIN_AIR = 0.095;     // between two things that pass each other
  const MIN_GLASS = 0.2;

  // Widths are half-widths: `half` at the pivot, less `taper` for every mm outward, and more by the same on the tail.
  // NOT IN DIMS: hour 1.59 across at the tail's end, 1.33 at r 2.7, 1.01 at the tip; minute 1.50, 1.31, 0.92;
  //   seconds 0.82, 0.61, 0.22: single straight tapers from end to end, scanned across the hands every mm or so.
  // NOT IN DIMS: lume r 4.78 to 8.08 (hour) and 4.80 to 13.03 (minute), from scans along the hands.
  const HOUR = size.own('hands', 'HOUR', {
    z: D.hourZ, thick: 0.16, slope: 0.075, tip: D.hourLen, tail: D.hourTail,
    half: 0.73, taper: 0.0247, hub: 1.2, edge: 0.04, lume: [4.78, 8.08, 0.31],
  });
  const MINUTE = size.own('hands', 'MINUTE', {
    z: D.minuteZ, thick: 0.15, slope: 0.08, tip: D.minuteLen, tail: D.minuteTail,
    half: 0.703, taper: 0.0174, hub: 1.06, edge: 0.04, lume: [4.8, 13.03, 0.255],
  });
  const SECONDS = size.own('hands', 'SECONDS', {
    z: D.secondsZ, thick: 0.12, slope: 0.1, tip: D.secondsLen, tail: D.secondsTail,
    half: 0.35, taper: 0.0165, hub: 0.87, edge: 0.025, lume: null,
  });
  const RECESS = 0.02;       // the lume's face below the metal beside it
  const LIP = 0.022;         // a line of steel left showing round the lume, the slot's floor
  const DOME = 0.03;         // how far the cap's top falls from its middle to its rim (estimate)
  const CAP = size.own('hands', 'CAP', { r: 0.8, bevel: 0.09, face: D.capZ - 0.03, holeR: 0.18, pinR: 0.13 });

  /**
   * One hand's metal. Its top is a roof, z - slope * |x|, over the bar and the hub alike; round the outline a narrow
   * chamfer, a wall and a flat underside.
   */
  function blade({ z, thick, slope, tip, tail, half, taper, hub, edge, lume }) {
    const P = [], N = [], U = [];
    const top = (x) => z - slope * Math.abs(x), z0 = z - thick, drop = edge * 0.8;
    const tri = (a, b, c, na, nb, nc) => {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const g = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      if (Math.hypot(...g) < 1e-9) return;
      const out = g[0] * na[0] + g[1] * na[1] + g[2] * na[2] > 0;
      for (const [p, n] of out ? [[a, na], [b, nb], [c, nc]] : [[a, na], [c, nc], [b, nb]]) { P.push(...p); N.push(...n); U.push(p[0], p[1]); }
    };
    // a, b lie on one row and c, d on the next, in order round the face; n2 is the normal on the second row
    const quad = (a, b, c, d, n, n2 = n) => { tri(a, b, c, n, n, n2); tri(a, c, d, n, n2, n2); };

    const bar = (y) => half - taper * y;
    const disc = (y, r) => Math.sqrt(Math.max(0, r * r - y * y));
    const outer = (y) => Math.max(bar(y), disc(y, hub)), inner = (y) => Math.max(bar(y) - edge, disc(y, hub - edge));
    // where the hub's circle leaves the bar, up and down
    const meet = (sign) => { let y = sign * hub * 0.8; for (let i = 0; i < 40; i++) y = sign * disc(bar(y), hub); return y; };
    const y0 = meet(-1), y1 = meet(1);
    const rows = [-tail, -tail + edge];
    for (let i = 0; i <= 48; i++) rows.push(y0 + (y1 - y0) * i / 48);
    if (lume) rows.push(lume[0], lume[1]);
    rows.push(tip - edge, tip);

    // The outline's normal in plan at row y, on the right-hand side; round the hub it turns with the circle.
    const plan = (y, round) => (round ? [disc(y, hub) / hub, y / hub] : [1, 0]);
    const S = Math.sin(LEAN), C = Math.cos(LEAN), up = Math.SQRT1_2;
    for (let i = 0; i < rows.length - 1; i++) {
      const a = rows[i], b = rows[i + 1], round = a >= y0 - 1e-9 && b <= y1 + 1e-9;
      const first = i === 0, last = i === rows.length - 2;
      const from = lume && a >= lume[0] - 1e-9 && b <= lume[1] + 1e-9 ? lume[2] : 0;
      for (const s of [-1, 1]) {
        const wa = outer(a), wb = outer(b), ia = inner(a), ib = inner(b);
        const pa = plan(a, round), pb = plan(b, round);
        const wall = (p) => [s * p[0], p[1], 0], cham = (p) => [s * p[0] * up, p[1] * up, up];
        const lean = (y) => { const f = Math.sin(FAN) * y / tip, l = Math.hypot(1, f); return [s * S / l, f / l, C / l]; };
        const face = lean(a), face2 = lean(b);
        const low = (w) => top(w) - drop;
        if (first || last) {                       // the chamfer across a square end, and the end wall
          const e = first ? a : b, f = first ? b : a, we = first ? wa : wb, wi = first ? ib : ia, wf = first ? wb : wa;
          const dir = first ? -1 : 1;
          quad([0, f, top(0)], [s * wi, f, top(wi)], [s * we, e, low(we)], [0, e, low(0)], [0, dir * up, up]);
          tri([s * wi, f, top(wi)], [s * wf, f, low(wf)], [s * we, e, low(we)], cham([1, 0]), cham([1, 0]), cham([1, 0]));
          quad([0, e, low(0)], [s * we, e, low(we)], [s * we, e, z0], [0, e, z0], [0, dir, 0]);
        } else {
          quad([s * from, a, top(from)], [s * ia, a, top(ia)], [s * ib, b, top(ib)], [s * from, b, top(from)], face, face2);
          quad([s * ia, a, top(ia)], [s * wa, a, low(wa)], [s * wb, b, low(wb)], [s * ib, b, top(ib)], cham(pa), cham(pb));
        }
        quad([s * wa, a, low(wa)], [s * wa, a, z0], [s * wb, b, z0], [s * wb, b, low(wb)], wall(pa), wall(pb));
        quad([0, a, z0], [s * wa, a, z0], [s * wb, b, z0], [0, b, z0], [0, 0, -1]);
        if (from) {                                // the slot's side, and the cut ends of the ridge
          const deep = top(from) - RECESS * 2;
          quad([s * from, a, top(from)], [s * from, a, deep], [s * from, b, deep], [s * from, b, top(from)], [-s, 0, 0]);
          quad([0, a, deep], [s * from, a, deep], [s * from, b, deep], [0, b, deep], [s * Math.sin(40 * DEG), 0, Math.cos(40 * DEG)]);
          for (const [y, dir] of [[a, 1], [b, -1]]) quad([0, y, top(0)], [s * from, y, top(from)], [s * from, y, deep], [0, y, deep], [0, dir, 0]);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    return g;
  }

  function strip({ z, slope, thick, lume: [a, b, w] }) {
    const x = w - LIP, face = z - slope * w - RECESS;
    return bevelPlate([[-x, a + LIP], [x, a + LIP], [x, b - LIP], [-x, b - LIP]], z - thick + 0.02, face);
  }

  /** A turned part from its section, listed from the bottom outside to the top middle; every corner is a crease. */
  const turned = (pts, segs = 64) => lathe(pts.slice(1).map((p, i) => [pts[i], p]), { segs });

  /**
   * What the hands mirror: a bright room ahead, lighter toward a line 24 degrees to the left of 12, so that of a hand's two
   * facets one is a little lighter than the other whichever way it points. RING degrees from the front it ends in a dark
   * ring, then the pale horizon for the chamfers: a facet meets the ring only when the watch is turned well off the front.
   */
  const RING = [60, 65, 74, 80];   // degrees from the front: the dark comes in over the first two and goes out over the last
  function handsLight(x, y, z) {
    const off = Math.acos(Math.max(-1, Math.min(1, z))) / DEG, step = THREE.MathUtils.smoothstep;
    const h = -x * Math.sin(24 * DEG) + y * Math.cos(24 * DEG);
    const dark = step(off, RING[0], RING[1]) * (1 - step(off, RING[2], RING[3]));
    const v = 0.84 + 0.42 * h * (1 - step(off, 40, 60)) + 0.12 * step(off, RING[2], RING[3]);
    return v * (1 - 0.6 * dark);
  }

  /** The tent of the two-toned hands: bright all over, a little more so toward 12, paler round the horizon, for the chamfers. */
  function plainLight(x, y, z) {
    const off = Math.acos(Math.max(-1, Math.min(1, z))) / DEG, step = THREE.MathUtils.smoothstep, v = 1.14 + 0.1 * y;
    return v + (0.8 - v) * step(off, 72, 80);
  }

  /**
   * Makes m, a metal of the hands, dark on the facet that leans away from a lamp LAMP degrees to the left of 12. SHADE: what that facet keeps of
   * its light, by metal, in bright light and in dim (the display case): about half as the eye counts, in gold a deeper gold [R: which facet; E: how
   * dark, Rolex's are near black]. SWING: how far the line between light and dark runs with the reflection as the watch is tipped. At 0 a facet would keep its tone
   * from every side; at 1 the opening view would find both facets of some hands on one side of the line.
   */
  const LAMP = 24 * DEG, SWING = 0.6, SHADE = {
    white: ['0.175, 0.175, 0.177', '0.4, 0.4, 0.405'], yellow: ['0.24, 0.156, 0.055', '0.42, 0.38, 0.1'],
  };
  function shaded(m, metal) {
    const before = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.onBeforeCompile = (sh, r) => {
      before.call(m, sh, r);
      sh.vertexShader = `varying vec3 vHandUp;\n${sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vHandUp = ( modelViewMatrix * vec4( 0.0, 0.0, 1.0, 0.0 ) ).xyz;`)}`;
      sh.fragmentShader = `varying vec3 vHandUp;\n${sh.fragmentShader.replace('#include <opaque_fragment>', `{
        vec3 up = normalize( vHandUp ), lamp = ( viewMatrix * vec4( ${(-Math.sin(LAMP)).toFixed(4)}, ${Math.cos(LAMP).toFixed(4)}, 0.0, 0.0 ) ).xyz;
        float square_ = dot( geometryNormal, up ), facet = smoothstep( 0.9, 0.94, square_ ) * ( 1.0 - smoothstep( 0.98, 0.99, square_ ) );   // neither chamfers nor flat tops
        float toward = 2.0 * dot( geometryNormal - up, lamp ) + ${SWING.toFixed(2)} * dot( reflect( - geometryViewDir, up ), lamp );
        vec3 low = min( outgoingLight, vec3( 0.04 ) );      // the page's tone curve takes this much off everything
        vec3 keep = mix( vec3( ${SHADE[metal][1]} ), vec3( ${SHADE[metal][0]} ), smoothstep( 0.2, 0.9, dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ) ) );
        outgoingLight = mix( outgoingLight, low + ( outgoingLight - low ) * keep, facet * ( 1.0 - smoothstep( -0.04, 0.04, toward ) ) );
      }
      #include <opaque_fragment>`)}`;
    };
    m.customProgramCacheKey = () => `${key}|op hand ${metal}`;
    return m;
  }

  /**
   * What the cap mirrors: bright above a line tilted 24 degrees to the left of 12 and dark below it, the line so low that
   * the cap stays bright out to 35 degrees from the front on every side; pale all round the horizon. The direction is
   * as seen from the watch.
   */
  function capLight(x, y, z, edge = -0.72) {
    const step = (a, b, v) => THREE.MathUtils.smoothstep(v, a, b), h = -x * Math.sin(24 * DEG) + y * Math.cos(24 * DEG);
    const light = 0.95 + 0.4 * step(0.1, 0.6, h), dark = 0.012 + 0.07 * step(0.3, 0.9, -h);
    const v = dark + (light - dark) * step(edge - 0.07, edge, h);
    return v + (0.75 - v) * (1 - step(0.12, 0.3, z));
  }

  async function buildHands({ F, report, model }) {
    const { metal: named } = size.own('faces', model.dial, FACES[model.dial]), gold = F.goldOf ? F.goldOf(named) : F.gold;
    const group = new THREE.Group();
    group.name = 'hands';
    const rooms = [SHINE.split ? F.room('hands plain', plainLight) : F.room('hands', handsLight), F.room('cap', capLight, 192, 96)];
    const [metal, capMetal] = rooms.map((room) => { const m = gold.clone(); m.envMap = room.texture; return m; });
    if (SHINE.split) shaded(metal, named);

    const lume = grain(F.lume.clone());
    lume.color.set(0xeef2f7);   // the same cool daytime white as the markers' pads in dial.js; the night glow is F.lume's

    const mesh = (geo, mat, name, cast = true) => {
      const m = new THREE.Mesh(geo, mat);
      m.name = name; m.castShadow = cast; m.receiveShadow = true;
      return m;
    };
    const hand = (name, spec) => {
      const g = new THREE.Group();
      g.name = name;
      g.add(mesh(blade(spec), metal, `${name} blade`));
      if (spec.lume) g.add(mesh(strip(spec), lume, `${name} lume`, false));
      group.add(g);
      return g;
    };
    const hour = hand('hour', HOUR), minute = hand('minute', MINUTE), seconds = hand('seconds', SECONDS);

    // The cap and everything round that stands still: it turns with nothing, and being round it need not.
    const cap = new THREE.Group();
    cap.name = 'cap';
    const { r, bevel, face, holeR, pinR } = CAP;
    // The top is very slightly domed, so that the reflection moves across it instead of switching all at once.
    const rim = r - bevel, lip = holeR + 0.06, dome = [];
    for (let i = 0; i <= 8; i++) { const q = rim + (lip - rim) * i / 8; dome.push([q, face - DOME * (q * q - lip * lip) / (rim * rim - lip * lip)]); }
    const creased = (pts) => pts.slice(1).map((p, i) => [pts[i], p]);
    cap.add(mesh(lathe([
      ...creased([[r, D.secondsZ - 0.09], [r, face - DOME - bevel * 0.7], dome[0]]), dome,
    ], { segs: 96 }), capMetal, 'cap'));
    // a small light pin in a thin grey ring: the ring has a steady grey of its own, or the cap's room breaks it into arcs
    const ring = capMetal.clone();
    ring.color.set(0x6f7275); ring.roughness = 0.5;
    cap.add(mesh(turned([[lip, face], [holeR, face - 0.018], [pinR, face - 0.018]]), ring, 'pin ring', false));
    cap.add(mesh(turned([[pinR, face - 0.02], [pinR, D.capZ - 0.02], [pinR - 0.03, D.capZ], [0, D.capZ]]), capMetal, 'pin'));
    cap.add(mesh(turned([
      [1.32, D.dialZ - 0.2], [1.32, D.dialZ + 0.1], [1.28, D.dialZ + 0.14], [1.08, D.dialZ + 0.14], [1.08, D.dialZ + 0.3],
      [1.04, D.dialZ + 0.34], [0.62, D.dialZ + 0.34], [0.62, D.secondsZ - 0.08], [0, D.secondsZ - 0.08],
    ]), metal, 'post'));
    group.add(cap);

    const under = (s) => s.z - s.thick;
    const gaps = {
      'post disc to hour': under(HOUR) - (D.dialZ + 0.34),
      'hour to minute': under(MINUTE) - HOUR.z,
      'markers to minute': under(MINUTE) - D.markerTop,
      'minute to seconds': under(SECONDS) - MINUTE.z,
      'cap to crystal': D.glassUnder - D.capZ,
    };
    const shown = { hour: 0, minute: 0, seconds: 0, triangles: 0, gaps };
    group.traverse((o) => { if (o.isMesh) shown.triangles += (o.geometry.index || o.geometry.attributes.position).count / 3; });
    if (report) {
      report.hands = shown;
      for (const [k, v] of Object.entries(gaps)) {
        const least = k === 'cap to crystal' ? MIN_GLASS : MIN_AIR;
        if (!(v >= least)) report.warnings.push(`hands: ${k}: ${v.toFixed(3)} mm, under ${least}`);
      }
    }

    function tick(date) {
      const s = date.getSeconds() + date.getMilliseconds() / 1000, m = date.getMinutes() + s / 60, h = (date.getHours() % 12) + m / 60;
      shown.hour = h * 30; shown.minute = m * 6; shown.seconds = Math.floor(s * BEAT + 1e-6) / BEAT * 6;
      hour.rotation.z = -shown.hour * DEG; minute.rotation.z = -shown.minute * DEG; seconds.rotation.z = -shown.seconds * DEG;
    }
    return { group, tick };
  }

  return { buildHands };
};
