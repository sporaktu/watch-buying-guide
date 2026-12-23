// The dial of the Explorer: a gloss black plate with its white print (print.js), the applied triangle, numerals and batons with their sunk lume, the
// engraved rehaut and the pale ledge under the crystal's edge. Nothing on it moves. The figures written here are the 36's; the 40 is no enlargement of
// it, and its own stand in its folder's dial-size.js.
// Pictures: N, Rolex's bare dial (32.4 px a mm on the 36, 29.3 on the 40), and F, its front (45.7). N looks up at the 36 by some 10 degrees and at the
// 40 by 5, F by 7, so what stands on the plate shows a little too far toward 12: that is taken out of the outlines below.
// STATED TRICK. Plate and rehaut are given the tones seen on F, not left to mirror the studio: true lacquer went slate grey under it, and the studio
// knows nothing of the black dial the rehaut mirrors. Both keep the light that falls on them: its strength, the hands' shadows and the night.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, lathe, arc } from '../../kit/geo.js';
import { relief } from '../datejust/relief.js';
import printOf, { sheet } from './print.js';

const DAY = '1.630';         // [R] families/datejust/dial.js: the light on a matt white dial by day; a tone is told against it
/** The light that has to leave a surface for the screen to show a linear colour: three's Neutral tone curve turned back (families/datejust/dial.js). */
const SENT = `vec3 sent( vec3 c ) {
  float top = max( c.r, max( c.g, c.b ) );
  if ( top > 0.76 ) {
    float seen = min( top, 0.93 ), peak = 0.0576 / ( 1.0 - seen ) + 0.52, grey = 1.0 - 1.0 / ( 0.15 * ( peak - seen ) + 1.0 );
    c = max( ( c * seen / top - seen * grey ) / ( 1.0 - grey ), 0.0 ) * peak / seen;
  }
  float low = min( c.r, min( c.g, c.b ) );
  return c + ( low < 0.04 ? sqrt( low / 6.25 ) - low : 0.04 );
}`;
const LIT = `( dot( outgoingLight, vec3( 0.2126, 0.7152, 0.0722 ) ) / ${DAY} )`;
const linear = (v) => new THREE.Color().setRGB(v / 255, v / 255, v / 255, THREE.SRGBColorSpace).r;
const f3 = (v) => v.toFixed(4);
const vec = (hex) => `vec3( ${new THREE.Color(hex).toArray().map(f3).join(', ')} )`;

// ------------------------------------------------------------------------------------------------------------- geometry
/**
 * A closed outline given by its corners [x, y, radius], the solid on the left of travel (the outside runs anticlockwise, a hole clockwise).
 * at(d): the outline moved d into the solid, as points P and unit normals N out of the solid, always as many of them.
 */
function outline(corners, tol = 0.0012) {
  const n = corners.length, bend = corners.map((p, i) => {       // how much of its two sides each rounded corner asks for; two that ask for more than a side has, share it
    const a = corners[(i + n - 1) % n], b = corners[(i + 1) % n], turn = Math.atan2(b[1] - p[1], b[0] - p[0]) - Math.atan2(p[1] - a[1], p[0] - a[0]);
    return (p[2] || 0) * Math.abs(Math.tan(turn / 2));
  }), share = (i) => { const j = (i + 1) % n; return Math.min(1, 0.995 * Math.hypot(corners[j][0] - corners[i][0], corners[j][1] - corners[i][1]) / (bend[i] + bend[j] || 1e-9)); };
  const parts = corners.map((p, i) => {
    const a = corners[(i + n - 1) % n], b = corners[(i + 1) % n], lu = Math.hypot(p[0] - a[0], p[1] - a[1]), lv = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const ux = (p[0] - a[0]) / lu, uy = (p[1] - a[1]) / lu, vx = (b[0] - p[0]) / lv, vy = (b[1] - p[1]) / lv;
    const phi = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy), half = Math.tan(Math.abs(phi) / 2);     // the turn: + to the left, an outside corner
    const r = (p[2] || 0) * Math.min(share(i), share((i + n - 1) % n)), t = r * half, s = phi < 0 ? -1 : 1;
    const steps = r > 1e-6 ? Math.max(5, Math.ceil(Math.abs(phi) / (2 * Math.acos(1 - Math.min(0.5, tol / r))))) : 1;
    return { p, ux, uy, vx, vy, phi, r, s, steps, cx: p[0] - ux * t - s * uy * r, cy: p[1] - uy * t + s * ux * r };
  });
  return (d) => {
    const P = [], N = [];
    for (const c of parts) {
      const m = 1 + c.ux * c.vx + c.uy * c.vy, meet = [c.p[0] - d * (c.uy + c.vy) / m, c.p[1] + d * (c.ux + c.vx) / m];   // where the two sides, moved in, meet
      for (let k = 0; k <= c.steps; k++) {
        const th = c.phi * k / c.steps, co = Math.cos(th), si = Math.sin(th), nx = c.ux * si + c.uy * co, ny = -(c.ux * co - c.uy * si), rr = c.r - c.s * d;
        P.push(rr > 0 ? [c.cx + c.s * nx * rr, c.cy + c.s * ny * rr] : meet);
        N.push([nx, ny]);
      }
    }
    return { P, N };
  };
}
/** Collects triangles for one material. */
function mesher() {
  const pos = [], nor = [], idx = [], col = [];
  return {
    /** Sweeps a section [how far in, height, smooth, tone] round an outline: flat bands, each in its lower point's tone; a point marked smooth is shaded as a rounded edge. */
    sweep(at, section, fade = false) {
      const rings = section.map(([d]) => at(d)), flat = section.slice(1).map(([d, z], s) => { const dd = d - section[s][0], dz = z - section[s][1], l = Math.hypot(dd, dz); return [dz / l, dd / l]; });
      for (let s = 0; s < flat.length; s++) {
        const base = pos.length / 3, cnt = rings[s].P.length;
        for (const e of [s, s + 1]) {
          let [a, b] = flat[s];
          const other = section[e][2] ? flat[e === s ? s - 1 : s + 1] : null;
          if (other) { a += other[0]; b += other[1]; const l = Math.hypot(a, b); a /= l; b /= l; }
          rings[e].P.forEach((p, i) => { const q = rings[e].N[i]; pos.push(p[0], p[1], section[e][1]); nor.push(q[0] * a, q[1] * a, b); const t = section[fade ? e : s][3] ?? 1; col.push(t, t, t); });
        }
        for (let i = 0; i < cnt; i++) { const j = (i + 1) % cnt; idx.push(base + i, base + j, base + cnt + j, base + i, base + cnt + j, base + cnt + i); }
      }
    },
    /** A level face at height z inside the first outline and outside the others. */
    cap(outlines, d, z, t = 1) {
      const [contour, ...holes] = outlines.map((at) => {
        const pts = [];
        for (const p of at(d).P) if (!pts.length || Math.hypot(p[0] - pts.at(-1).x, p[1] - pts.at(-1).y) > 1e-4) pts.push(new THREE.Vector2(...p));
        if (pts[0].distanceTo(pts.at(-1)) < 1e-4) pts.pop();
        return pts;
      });
      const all = contour.concat(...holes), base = pos.length / 3;
      for (const p of all) { pos.push(p.x, p.y, z); nor.push(0, 0, 1); col.push(t, t, t); }
      for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(contour, holes)) {
        const up = (all[b].x - all[a].x) * (all[c].y - all[a].y) - (all[b].y - all[a].y) * (all[c].x - all[a].x) > 0;
        idx.push(base + a, base + (up ? b : c), base + (up ? c : b));
      }
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
      return g;
    },
  };
}

/** The part file for one size of the Explorer (size.js). */
export default (size) => {
  const { D } = size, own = (name, value) => size.own('dial', name, value), print = size.part(printOf);
  const PLATE_R = D.dialR + 0.12, HALF = PLATE_R + 0.02, ACROSS = f3(2 * HALF);      // the plate runs on under the foot of the rehaut

  // ------------------------------------------------------------------------------------------------------------ markers
  // Each numeral's outline as corners [x, y, radius] in the dial's mm, read point by point off N and centred on the line from 9 to 3: the hollow curves
  // of its long sides are a corner with a very large radius. The 6 is the 9 turned half round: on N they agree within 0.05.
  const THREE_ = own('THREE', [[8.81, -1.35, 0.58], [10.42, -1.4, 28], [12.12, -1.35, 0.55], [12.13, -0.28, 0.18], [11.97, 0.08, 0.05], [12.12, 0.44, 0.2], [12.12, 1.34, 0.48],
    [10.42, 1.4, 28], [8.79, 1.33, 0.5], [8.79, 0.71, 0.03], [9.5, 0.71, 0.06], [9.6, 0.94, 0.12], [11.4, 0.94, 0.2], [11.4, 0.335, 0.2], [9.86, 0.325, 0.05], [9.86, -0.17, 0.05],
    [11.42, -0.175, 0.24], [11.425, -0.875, 0.24], [9.635, -0.89, 0.12], [9.51, -0.705, 0.08], [8.8, -0.72, 0.04]]);
  const NINE = own('NINE', [[-12.075, -1.35, 0.58], [-10.5, -1.405, 28], [-8.845, -1.345, 0.55], [-8.835, 1.34, 0.52], [-10.5, 1.405, 28], [-12.115, 1.34, 0.52], [-12.115, -0.235, 0.64],
    [-9.87, -0.245, 0.2], [-9.575, -0.135, 0.08], [-9.565, -0.88, 0.22], [-11.19, -0.905, 0.12], [-11.355, -0.69, 0.08], [-12.08, -0.725, 0.05]]);
  const NINE_HOLE = own('NINE_HOLE', [[-11.325, 0.27, 0.17], [-11.325, 0.975, 0.17], [-9.575, 0.975, 0.17], [-9.575, 0.27, 0.17]]);
  const SIX = own('SIX', { x: 0.03, y: -10.72 });                          // [R] N and F: the middle of the 6
  const BATON = own('BATON', { r0: 8.95, w: 1.07, round: 0.06 });          // [R] N, mean of eight
  const TRIANGLE = own('TRIANGLE', { w: 2.93, tip: 8.25, round: 0.07 });   // [R] N: the width of its base over the rounded corners, and its point
  // How wide the metal shows between a marker's edge and its lume [R] N and F: a steep outer facet, a flat top, and a short slope down to the lume.
  const RIM = own('RIM', { numeral: 0.155, baton: 0.165, triangle: 0.2, slim: 0 });         // slim: how much N's glow adds to an edge
  const TOP = D.markerTop, FOOT = D.dialZ - 0.02, SUNK = 0.06;             // SUNK [E]: how far the lume lies under the rims
  // the slope to the lume lies in its own shade: on F a thin dark line parts the bright rim from the lume all the way round
  const section = (rim) => { const e = RIM.slim, f = e + 0.36 * rim, r = e + rim; return [[e, FOOT], [e, TOP - 0.1], [f, TOP - 0.012], [f + 0.012, TOP, true], [r - 0.052, TOP, true], [r - 0.04, TOP - 0.008, false, 0.1], [r, TOP - SUNK - 0.02]]; };
  const LUME_TONE = { edge: 0.45, mid: 0.63, field: 0.8 };                  // [R] F: 234 to 249 in the middle beside rims of 255, greyer along its edge

  function markers() {
    const metal = mesher(), lume = mesher(), all = [];
    const turn = (list, deg) => { const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG); return list.map(([x, y, r]) => [x * c + y * s, -x * s + y * c, r]); };
    const h = TRIANGLE.w / 2, half = Math.atan(h / (D.markerR1 - TRIANGLE.tip)), r = TRIANGLE.round, out = r * (1 / Math.tan((90 * DEG - half) / 2) - 1);     // what rounding takes off the sharp corners
    all.push(['triangle', [[[h + out, D.markerR1, r], [-h - out, D.markerR1, r], [0, TRIANGLE.tip - r * (1 / Math.sin(half) - 1), r]]]]);
    const w = BATON.w / 2, q = BATON.round, bar = [[-w, BATON.r0, q], [w, BATON.r0, q], [w, D.markerR1, q], [-w, D.markerR1, q]];
    for (const hour of [1, 2, 4, 5, 7, 8, 10, 11]) all.push(['baton', [turn(bar, hour * 30)]]);
    const mx = (NINE.at(-7)[0] + NINE[3][0]) / 2, six = (list) => list.map(([x, y, e]) => [SIX.x - (x - mx), SIX.y - y, e]);
    all.push(['numeral', [THREE_]], ['numeral', [NINE, NINE_HOLE]], ['numeral', [six(NINE), six(NINE_HOLE)]]);
    for (const [kind, rings] of all) {
      const lines = rings.map((l) => outline(l)), rim = RIM[kind];
      for (const l of lines) metal.sweep(l, section(rim));
      const d = RIM.slim + rim - 0.012, wide = kind === 'numeral' ? 0.05 : 0.16;          // a numeral's strokes leave no room for a wider shade
      for (const l of lines) lume.sweep(l, [[d, TOP - SUNK, false, LUME_TONE.edge], [d + wide / 3, TOP - SUNK, false, LUME_TONE.mid], [d + wide, TOP - SUNK, false, LUME_TONE.field]], true);
      lume.cap(lines, d + wide, TOP - SUNK, LUME_TONE.field);
    }
    return { metal: metal.geometry(), lume: lume.geometry() };
  }
  /** What the frames mirror, as families/datejust/dial.js has it for its coronet: pale tops, flanks white toward 11 o'clock and black toward 5 [R] F. */
  const FRAME_ROOM = 'float side = dot( d.xy, vec2( - 0.5, 0.866 ) ); return mix( mix( 0.02, 1.35, smoothstep( - 0.3, 0.3, side ) ), 0.95 + 0.35 * side, smoothstep( 0.55, 0.85, d.z ) );';

  // -------------------------------------------------------------------------------------------------------------- plate
  // The lacquer's tone on F, of 255: `mid` in the middle, `lift` more toward the upper left (330 degrees) and as much less across from it, neutral with a
  // trace of blue. The bezel's edge throws a sickle of shadow from 10 to 1 o'clock: its edge on F is a circle of `edge` set off the middle.
  const BLACK = { mid: 40, lift: 10, tint: [0.955, 1, 1.05], lamp: 'vec3( -0.42, 0.728, 0.54 )' }, WHITE = '#efeeee';
  const RIM_SHADE = own('RIM_SHADE', { edge: 16.5, high: 3, key: 'vec3( -0.3135, 0.740, 0.595 )', lacquer: 0.04, ink: 0.42 });
  const AXES = `vDialX = ( modelMatrix * vec4( 1.0, 0.0, 0.0, 0.0 ) ).xyz; vDialY = ( modelMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz;
    vDialEye = cameraPosition - ( modelMatrix * vec4( 0.0, 0.0, ${f3(D.dialZ)}, 1.0 ) ).xyz; vAt = position;`;
  const VARY = 'varying vec3 vDialX; varying vec3 vDialY; varying vec3 vDialEye; varying vec3 vAt;\n';
  /** A matt white, whose light tells how much falls there, with `paint` (GLSL that sets outgoingLight) over it. */
  function toned(F, name, uniforms, head, paint) {
    const m = F.lacquer.clone();
    Object.assign(m, { clearcoat: 0, specularIntensity: 0, roughness: 1 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = VARY + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${AXES}`);
      s.fragmentShader = `${VARY}${SENT}\n${head}\n${s.fragmentShader.replace('#include <opaque_fragment>', `{
        vec3 dialZ = cross( vDialX, vDialY );
        ${paint}
      }
      #include <opaque_fragment>`)}`;
    };
    const key = `explorer ${name} ${D.dialR}`;      // sizes are written into the shader, so each has its own
    m.customProgramCacheKey = () => key;
    return m;
  }
  const lacquer = (F, plan) => toned(F, 'plate', { uPlan: { value: plan } }, 'uniform sampler2D uPlan;', `
        vec2 at = vAt.xy;
        vec3 lamp = ${BLACK.lamp}, key = ${RIM_SHADE.key};
        vec2 toLamp = vec2( dot( lamp, vDialX ), dot( lamp, vDialY ) );
        float lean = dot( at / ${f3(D.dialR)}, toLamp ) / 0.84;
        float grey = ( ${f3(BLACK.mid)} + ${f3(BLACK.lift)} * clamp( 1.9 * lean, - 1.0, 1.0 ) ) / 255.0;
        vec3 tone = pow( ( grey + 0.055 ) / 1.055, 2.4 ) * vec3( ${BLACK.tint.map(f3).join(', ')} );
        key = vec3( dot( key, vDialX ), dot( key, vDialY ), dot( key, dialZ ) );
        float rim = smoothstep( - 0.1, 0.1, length( at + key.xy / max( key.z, 0.25 ) * ${f3(RIM_SHADE.high)} ) - ${f3(RIM_SHADE.edge)} );
        // the corner at the foot of the rehaut keeps some light off
        rim = max( rim, 0.45 * smoothstep( ${f3(D.dialR - 0.3)}, ${f3(D.dialR)}, length( at ) ) );
        // Coverage, not colour, is what the picture holds, and it is mixed in light: so thin white strokes keep their strength in its small copies.
        float ink = pow( clamp( texture2D( uPlan, at / ${ACROSS} + 0.5, - 0.8 ).r, 0.0, 1.0 ), 0.85 );
        outgoingLight = mix( sent( tone * mix( 1.0, ${f3(RIM_SHADE.lacquer)}, rim ) ), sent( ${vec(WHITE)} ) * mix( 1.0, ${f3(RIM_SHADE.ink)}, rim ), ink ) * ${LIT};`);

  // ------------------------------------------------------------------------------------------------------------- rehaut
  // One letter to a minute, tops outward, a coronet at 12; plain from 26 to 34, where the real watch has its own serial number.
  const RING = Array.from({ length: 60 }, (_, i) => (i === 0 ? '*' : i <= 25 ? 'ROLEX'[(i - 1) % 5] : i >= 35 ? 'ROLEX'[i % 5] : ' ')), CELLS = ' *ROLEX';
  const TALL = Math.hypot(D.rehautR - D.dialR, D.rehautZ - D.dialZ), WIDE = TAU * (D.dialR + D.rehautR) / 2 / 60;
  // [R] F: the polished wall's tone between the letters every 18 degrees clockwise from 12, the mean of both sizes, which agree within 15. The letters are
  // frosted and one even grey, paler than the wall at 12 and darker than it at 4.
  const WALL = [65, 104, 158, 134, 108, 122, 172, 191, 186, 138, 125, 128, 164, 141, 110, 102, 62, 77, 146, 88], CUT = 126, TICKS_SEEN = 0.5;
  function engraving(most) {
    const k = Math.min(200, Math.floor(most / (WIDE * CELLS.length))), { c, x } = sheet(WIDE * CELLS.length, TALL, k, 0, 0);
    x.fillStyle = '#fff';
    [...CELLS].forEach((ch, i) => { if (ch !== ' ') { x.save(); x.translate((i + 0.5) * WIDE, TALL * 0.49); print.ringLetter(x, ch); x.restore(); } });
    x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#000'; x.fillRect(0, 0, WIDE * CELLS.length, TALL);     // the coronet's opening is cut out, so black goes under last
    return c;
  }
  const steel = (F, plan, cut) => toned(F, 'rehaut', { uPlan: { value: plan }, uCut: { value: cut } }, `uniform sampler2D uPlan; uniform sampler2D uCut; varying vec2 vCell;
const float WALL[ ${WALL.length} ] = float[ ${WALL.length} ]( ${WALL.map((v) => f3(linear(v))).join(', ')} );`, `
        vec2 out_ = normalize( vAt.xy );
        vec3 n = vec3( - out_ * ${f3((D.rehautZ - D.dialZ) / TALL)}, ${f3((D.rehautR - D.dialR) / TALL)} );
        vec3 eye = vec3( dot( vDialEye, vDialX ), dot( vDialEye, vDialY ), dot( vDialEye, dialZ ) );
        vec3 ray = reflect( normalize( vAt - vec3( 0.0, 0.0, ${f3(D.dialZ)} ) - eye ), n );
        // the tone goes by where the mirrored ray runs to, so it moves over the wall as the watch turns
        vec2 way = normalize( - ( ray.x * vDialX + ray.y * vDialY ).xy + vec2( 1e-5 ) );
        float turn = fract( ( atan( way.x, way.y ) / 6.28318 ) - 3.0 / 360.0 + 1.0 ) * ${WALL.length}.0;
        int i = int( floor( turn ) );
        float wall = mix( WALL[ i % ${WALL.length} ], WALL[ ( i + 1 ) % ${WALL.length} ], smoothstep( 0.0, 1.0, fract( turn ) ) );
        // it is polished: the white marks at its foot are seen in it
        vec2 hit = vAt.xy + ray.xy * min( ( vAt.z - ${f3(D.dialZ)} ) / max( - ray.z, 0.05 ), 6.0 );
        float mark = ray.z < 0.0 ? texture2D( uPlan, hit / ${ACROSS} + 0.5, 2.2 ).r : 0.0;
        wall = mix( wall, 0.75, ${f3(TICKS_SEEN)} * clamp( 1.4 * mark, 0.0, 1.0 ) );
        wall *= mix( 0.7, 1.0, smoothstep( 0.0, 0.3, vAt.z - ${f3(D.dialZ)} ) );
        float letter = texture2D( uCut, vCell, - 0.5 ).r;
        outgoingLight = sent( vec3( mix( wall, ${f3(linear(CUT))}, 0.85 * letter ) ) * vec3( 0.99, 1.0, 1.015 ) ) * ${LIT};`);
  function rehautGeometry(per = 6, rows = 4) {
    const P = [], N = [], U = [], I = [], dr = D.rehautR - D.dialR, dz = D.rehautZ - D.dialZ;
    for (let m = 0; m < 60; m++) {
      const cell = CELLS.indexOf(RING[m]), base = P.length / 3;
      for (let i = 0; i <= per; i++) {
        const a = (m - 0.5 + i / per) * 6 * DEG, s = Math.sin(a), c = Math.cos(a);
        for (let j = 0; j <= rows; j++) {
          const t = j / rows, r = D.dialR + dr * t;
          P.push(r * s, r * c, j ? D.dialZ + dz * t : D.dialZ - 0.04);
          N.push(0, 0, 1);                                   // it takes its light as the plate does; its true slope is worked out in the shader
          U.push((cell + 0.01 + 0.98 * i / per) / CELLS.length, 0.004 + 0.992 * t);
        }
      }
      for (let i = 0; i < per; i++) for (let j = 0; j < rows; j++) { const a = base + i * (rows + 1) + j, b = a + rows + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(I);
    return g;
  }
  /** The rounded lip on top of the rehaut (a thin bright line on F), a low step, and the pale ring out to the bezel. */
  function ledgeGeometry() {
    const r = D.rehautR, z = D.rehautZ, lip = 0.04, step = r + 0.34;
    return lathe([
      [[D.ledgeR, D.ledgeZ], [step + 0.03, z + 0.09]], [[step + 0.03, z + 0.09], [step, z + 0.02]],
      [[step, z + 0.02], [r + 2 * lip, z - 0.01]], arc(r + lip, z - 0.01, lip, 0, 200 * DEG, 10),
    ], { segs: 240 });
  }

  // -------------------------------------------------------------------------------------------------------------- build
  function buildDial({ M, F, renderer, report }) {
    const group = new THREE.Group(), began = performance.now();
    const add = (g, mat, name, cast = false) => { const o = new THREE.Mesh(g, mat); o.name = name; o.castShadow = cast; o.receiveShadow = true; group.add(o); return o; };
    const texture = (c) => { const t = new THREE.CanvasTexture(c); t.anisotropy = M.maxAniso; t.colorSpace = THREE.NoColorSpace; return t; };

    const across = Math.min(4096, renderer.capabilities.maxTextureSize), { c, x } = sheet(2 * HALF, 2 * HALF, across / (2 * HALF));
    x.fillStyle = '#fff';
    print.paintPrint(x);
    x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#000'; x.fillRect(-HALF, -HALF, 2 * HALF, 2 * HALF);
    const px = x.getImageData(Math.round(across * (0.5 + (D.trackR0 + D.trackR1) / 4 / HALF)), across >> 1, 1, 1).data[0];
    if (px < 200) report.warnings.push('dial: the print did not reach the canvas (no mark at 3 o\'clock)');
    const plan = texture(c), painted = performance.now() - began;

    const plate = new THREE.CircleGeometry(PLATE_R, 180);
    plate.translate(0, 0, D.dialZ);
    add(plate, lacquer(F, plan), 'dial plate');

    // the frames throw a shadow but take none: the shadow map is too coarse for faces this narrow
    const { metal, lume } = markers();
    const frames = relief(F.gold, { room: FRAME_ROOM, share: 0.95, name: 'explorer frames' }), glow = F.lume.clone();
    glow.onBeforeCompile = F.lume.onBeforeCompile; glow.customProgramCacheKey = F.lume.customProgramCacheKey;       // clone() leaves them behind
    frames.vertexColors = glow.vertexColors = true;
    add(metal, frames, 'marker frames', true).receiveShadow = false;
    add(lume, glow, 'marker lume').receiveShadow = false;

    const wall = steel(F, plan, texture(engraving(renderer.capabilities.maxTextureSize))), before = wall.onBeforeCompile;
    wall.onBeforeCompile = (s, r) => { before(s, r); s.vertexShader = `varying vec2 vCell;\n${s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCell = uv;')}`; };
    add(rehautGeometry(), wall, 'rehaut').receiveShadow = false;
    const pale = F.rehaut.clone();          // satin and pale: 205 to 218 on F
    pale.metalness = 0.5; pale.roughness = 0.45; pale.color.set(0xb4b8bc);
    add(ledgeGeometry(), pale, 'ledge');

    let triangles = 0;
    group.traverse((o) => { if (o.geometry) triangles += (o.geometry.index || o.geometry.attributes.position).count / 3; });
    metal.computeBoundingBox();
    const top = metal.boundingBox.max.z;
    if (top > D.markerTop + 1e-4) report.warnings.push(`dial: the markers reach ${top.toFixed(3)}, over D.markerTop`);
    if (print.ticks !== 59) report.warnings.push(`dial: ${print.ticks} minute marks, not 59`);
    report.dial = { triangles, meshes: group.children.length, canvas: across, paintMs: Math.round(painted), ms: Math.round(performance.now() - began), top: +top.toFixed(3) };
    return { group, dispose: () => { plan.dispose(); wall.dispose(); } };
  }
  return { buildDial, markers };
};
