// The Land-Dweller's hands. Hour and minute hands are bars that narrow a little to a square tip: a flat top of one width with a strip of lume let
// into it, and along each side a steep facet that widens toward the root, where the outline steps in to a round hub with a beveled rim. The seconds
// hand is a slim needle; its tail ends in a long open pointed shape. It is blue on platinum, and steps ten times a second.
//
// Every hand is drawn pointing at 12 (+Y) and is only ever turned about Z. All shapes are read off F, the front pictures of the 127334, 127234 and
// 127336 (45.81 px a mm), across each hand turned upright.
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, insetPoly, lathe } from '../../kit/geo.js';
import { mesher, toned } from './dial.js';
import { twin } from './finish.js';

/** The part file for one size of the Land-Dweller (size.js). */
export default (size) => {
  const { D } = size;
  const BEAT = 10;                         // [M] steps a second: the 7135 runs at 5 Hz, 36,000 an hour

  // NOT IN DIMS, all [R, F]: tip; half the width at the tip, where the shoulder begins and on the hub; where the shoulder begins and ends; half the flat top;
  // the lume's half width and its ends; the hub's radius and that of its flat middle.
  const HOUR = size.own('hands', 'HOUR', { tip: 9.17, half: [0.59, 0.725, 0.53], step: [1.62, 1.17], flat: 0.365, lume: [0.25, 1.58, 8.84], hub: [1.29, 1.09] });
  const MINUTE = size.own('hands', 'MINUTE', { tip: 14.01, half: [0.575, 0.67, 0.5], step: [1.44, 0.93], flat: 0.32, lume: [0.195, 1.32, 13.68], hub: [1.04, 0.84] });
  // Needle: tip, half its width there and at the hub; the hub; half the tail's bar; then the open shape, outside and inside: near point, shoulders, half width, far shoulders, far point.
  const SECONDS = size.own('hands', 'SECONDS', { tip: 14.65, half: [0.09, 0.135], hub: 0.8, bar: 0.125, out: [2.42, 2.75, 0.45, 4.62, 5.03], open: [2.6, 2.83, 0.26, 4.52, 4.8] });
  const PIN = 0.19;                        // [R, F] the pin in the middle, with a dark line round it and a small hollow in it
  const THICK = 0.18, THIN = 0.12, DROP = 0.1;     // [E] hour and minute hand, seconds hand, how far a facet falls
  const LEAN = Math.sin(20 * DEG);         // the facets' normal, as finish.js tells the two sides of a hand apart: one pale, one dark

  const ring = (r, n = 64) => Array.from({ length: n }, (_, i) => [r * Math.cos(TAU * i / n), r * Math.sin(TAU * i / n)]);

  /** { flat, facets, lume }: a bar hand by what each part of it is made of. */
  function bar({ tip, half: [h0, h1, h2], step: [y1, y2], flat: f, lume: [w, a, b], hub: [r1, r0] }, z) {
    const flat = mesher(), facets = mesher(), lume = mesher(), low = z - THICK, bend = z - DROP, side = [[0.3, h2], [y2, h2], [y1, h1], [tip, h0]];
    const slot = [[-w, a], [w, a], [w, b], [-w, b]], up = Math.sqrt(1 - LEAN * LEAN), top = z + 0.02;
    flat.flat([[-f, 0.3], [f, 0.3], [f, tip], [-f, tip]], z, [slot]);
    lume.flat(slot.map(([x, y]) => [x + Math.sign(x) * 0.03, y + (y > 3 ? 0.03 : -0.03)]), z - 0.02);       // it runs on a little under the metal
    for (let i = 1; i < side.length; i++) {
      const [ya, xa] = side[i - 1], [yb, xb] = side[i], l = Math.hypot(xb - xa, yb - ya), nx = (yb - ya) / l, ny = (xa - xb) / l;
      for (const e of [1, -1]) {
        const face = (m, p, q, r, t, n) => { if (e > 0) { m.tri(p, q, r, n); m.tri(p, r, t, n); } else { m.tri(p, r, q, n); m.tri(p, t, r, n); } };
        face(facets, [e * xa, ya, bend], [e * xb, yb, bend], [e * f, yb, z], [e * f, ya, z], [e * LEAN, 0, up]);
        face(flat, [e * xa, ya, low], [e * xb, yb, low], [e * xb, yb, bend], [e * xa, ya, bend], [e * nx, ny, 0]);
      }
      flat.tri([-xa, ya, low], [-xb, yb, low], [xb, yb, low], [0, 0, -1]); flat.tri([-xa, ya, low], [xb, yb, low], [xa, ya, low], [0, 0, -1]);
    }
    const end = [[h0, tip, low], [-h0, tip, low], [-h0, tip, bend], [-f, tip, z], [f, tip, z], [h0, tip, bend]];
    for (let i = 1; i < 5; i++) flat.tri(end[0], end[i], end[i + 1], [0, 1, 0]);
    // the hub: its bevel carries on the two tones of the facets
    const o = ring(r1), m = ring(r0), n = (i) => [LEAN * Math.cos(TAU * i / o.length), LEAN * Math.sin(TAU * i / o.length), up];
    o.forEach((p, i) => { const j = (i + 1) % o.length; facets.tri([...p, bend], [...o[j], bend], [...m[j], top], n(i), n(j), n(j)); facets.tri([...p, bend], [...m[j], top], [...m[i], top], n(i), n(j), n(i)); });
    flat.flat(m, top); flat.band(o, low, o, bend, 0, 1, true);
    for (let i = 1; i < o.length - 1; i++) flat.tri([...o[0], low], [...o[i + 1], low], [...o[i], low], [0, 0, -1]);
    return { flat: flat.geometry(), facets: facets.geometry(), lume: lume.geometry() };
  }

  function needle({ tip, half: [h0, h1], hub, bar: b, out: [a0, a1, aw, a2, a3], open: [c0, c1, cw, c2, c3] }, z) {
    const m = mesher(), low = z - THIN, e = 0.028, right = [[aw, -a2], [aw, -a1], [b, -a0], [h1, 0], [h0, tip]];
    const l = [[0, -a3], ...right, ...right.map(([x, y]) => [-x, y]).reverse()], lid = insetPoly(l, e), hole = [[0, -c3], [cw, -c2], [cw, -c1], [0, -c0], [-cw, -c1], [-cw, -c2]], lip = insetPoly(hole, -e);
    m.band(l, low, l, z - e, 0); m.band(l, z - e, lid, z, Math.SQRT1_2); m.flat(lid, z, [lip]);
    m.band(lip, z, hole, z - e, Math.SQRT1_2, -1); m.band(hole, z - e, hole, low, 0, -1);
    const under = l.map(([x, y]) => [-x, y]);
    // the underside, seen only through a tipped crystal
    const g = mesher(); g.flat(under, 0, [hole]); const back = g.geometry(), p = back.attributes.position;
    for (let i = 0; i < p.count; i += 3) m.tri(...[0, 1, 2].map((k) => [-p.getX(i + k), p.getY(i + k), low]), [0, 0, -1]);
    const o = ring(hub), c = ring(hub - 0.05), top = z + 0.02;
    m.band(o, low - 0.01, o, top - 0.04, 0, 1, true); m.band(o, top - 0.04, c, top, 0.78, 1, true); m.flat(c, top);
    return m.geometry();
  }

  // The flat tops: an even pale gray, a little paler toward 12, and all but black where a face stands steep [R, F: 214 on the bars, 234 on the needle].
  const TOPS = 'return mix( 0.07, 0.74 + 0.35 * d.y, smoothstep( 0.35, 0.9, d.z ) );', NEEDLE = 'return mix( mix( 0.1, 0.95, smoothstep( - 0.35, 0.35, d.y - 0.5 * d.x ) ), 1.02 + 0.3 * d.y, smoothstep( 0.55, 0.9, d.z ) );';

  // The Datejust's two tones, held in the display case as well: there a pale side could mirror a dark corner of the room and turn gray, and a dark one went pure black.
  // [R, F: 238 and 30 of 255 on steel and platinum, 252,242,235 and 78,46,31 on Everose]
  function flanks(metal, everose) {
    const m = twin(metal), key = metal.customProgramCacheKey(), [pale, dark] = everose ? ['0.93, 0.86, 0.79', '0.115, 0.066, 0.052'] : ['0.86, 0.86, 0.86', '0.056, 0.053, 0.05'];
    m.onBeforeCompile = (s, renderer) => {
      metal.onBeforeCompile.call(m, s, renderer);
      s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      #if NUM_DIR_LIGHTS > 0
      {
        vec2 up = vec2( - 0.34, 0.94 );
        vec3 eye = inverseTransformDirection( normalize( vViewPosition ), viewMatrix );
        float lit = vHandSide * ( dot( vHandAcross, up ) < 0.0 ? - 1.0 : 1.0 ) * cos( 2.7 * dot( eye.xy, up ) );
        outgoingLight = max( outgoingLight, mix( vec3( ${dark} ), vec3( ${pale} ), smoothstep( - 0.05, 0.05, lit ) ) * smoothstep( 0.6, 0.9, abs( vHandSide ) ) * min( directionalLights[ 0 ].color.g / 1.8, 1.0 ) );
      }
      #endif
      #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => `${key}|land-dweller flanks ${pale}`;
    return m;
  }

  async function buildHands({ F, report, model }) {
    const group = new THREE.Group(); group.name = 'hands';
    const child = (name) => { const g = new THREE.Group(); g.name = name; group.add(g); return g; };
    const hour = child('hour'), minute = child('minute'), seconds = child('seconds'), cap = child('cap');
    const mesh = (to, g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = true; to.add(o); };
    const flats = toned(F.facet, { room: TOPS, share: 0.85, name: 'hand tops' }), sides = flanks(F.hand, model.material === 'everose');
    for (const [g, s, z] of [[hour, HOUR, D.hourZ], [minute, MINUTE, D.minuteZ]]) {
      const { flat, facets, lume } = bar(s, z);
      mesh(g, flat, flats, `${g.name} hand`); mesh(g, facets, sides, `${g.name} facets`); mesh(g, lume, F.lume, `${g.name} lume`);
    }
    const slim = toned(F.facet, { room: NEEDLE, share: 0.85, name: 'needle' });
    if (model.material === 'platinum') { slim.color.setRGB(0.0, 0.36, 0.56); slim.emissive.setRGB(0.0, 0.36, 0.56); }        // [R, F of the 127336: 0,171,207 on the tail, 0,122,162 on the hub]
    mesh(seconds, needle(SECONDS, D.secondsZ), slim, 'seconds hand');

    const z = D.secondsZ + 0.02, high = z + 0.05;
    mesh(cap, lathe([[[PIN + 0.12, D.dialZ - 0.05], [PIN + 0.12, z - 0.1]], [[PIN + 0.045, z + 0.004], [PIN, z + 0.004]], [[PIN, z], [PIN, high - 0.02]], [[PIN, high - 0.02], [PIN - 0.03, high]], [[PIN - 0.03, high], [0.09, high]], [[0.09, high], [0, high - 0.04]]], { segs: 40 }), flats, 'cap and pin');

    function tick(date) {
      const s = Math.floor((date.getSeconds() + date.getMilliseconds() / 1000) * BEAT + 1e-6) / BEAT, m = date.getMinutes() + s / 60, h = (date.getHours() % 12) + m / 60;
      hour.rotation.z = -h * 30 * DEG; minute.rotation.z = -m * 6 * DEG; seconds.rotation.z = -s * 6 * DEG;
      report.hands = { hour: h * 30, minute: m * 6, seconds: s * 6 };
    }
    return { group, tick };
  }

  return { buildHands };
};
