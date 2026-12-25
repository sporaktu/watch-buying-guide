// The Tank's crown: a back cone close to the flank, a ring of long oval beads, a polished cone, and a bullet-shaped cabochon in a thin lip.
// The parts are turned about +Z and laid over onto +X at the end. [M] maker, [R] read off a picture, [E] estimate.
// The small beads one sees at its foot in the maker's pictures are these beads mirrored in the polished flank.
import * as THREE from '../../vendor/three.module.js';
import { gridGeo, lathe, merge, xform, TAU } from '../../kit/geo.js';

const { PI, sin, cos, min, max, abs, hypot } = Math;
const steps = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));

// NOT IN DIMS, all in mm [R] macro WSTA0106-4, 82.5 px a mm:
const BAND = 0.1;              // the band under the beads is this much wider than D.coneR0
const BEAD = { w: 0.63, l: 0.95 };   // a bead's width round the crown and its length along it
const LIP = 0.07;              // the steel shown round the stone
const EDGE = 0.13;             // the round where the cone meets the lip
const STEP = { in: 0.21, l: 0.32 };   // [R] the Louis Cartier's cone ends in a flat slant instead, this far in and along; the outline fits four of the maker's fronts within 0.1
const STUD = 0.82;             // [R] WSTA0141-3, WGTA0352-1: a round bead's width as a share of its band's; the band is D.coneR0 itself there
const SLANT = 0.35;            // [R] WGTA0352-1: the mini's slanted edge, its length along the crown
const FOOT = 0.05;             // [E] air between the crown's back and the flank
const TUBE = 1.3;              // [E] the tube it turns on, seen only in that gap

/** The stones by model.stone: how much of red, green and blue each takes away per mm of the light's way through it. */
export const STONES = {
  spinel: [2.8, 0.66, 0.3],      // the Must's blue synthetic spinel [R]: median of the maker's front pictures (3, 96, 151)
  sapphire: [2.6, 0.97, 0.54],   // [R] the gold Louis Cartier's: median (4, 62, 102)
  ruby: [0.35, 3.2, 2.2],        // [E] platinum's; not measured yet
};

/**
 * A clear coloured stone without a second render pass: each view ray is bent into the stone, thrown back by its seat and its skin, and let
 * out into the room; what it meets there is dimmed by the colour over the length of its way. So the middle, where the way is long, is
 * nearly black and the far edge gathers light. For this the stone counts as half an ellipsoid of the given length and radius.
 * deep: how much more a way along the crown counts than one across it, for a flat stone that is as dark in the middle as a tall one.
 */
export function cabochon(name, foot, z, length, radius, deep = 1) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0x000000, metalness: 0, roughness: 0.1, ior: 1.72, specularIntensity: 0.45 });
  m.onBeforeCompile = (s) => {
    s.uniforms.stoneAt = { value: new THREE.Vector3(foot, 0, z) }; s.uniforms.stoneSize = { value: new THREE.Vector2(length, radius) }; s.uniforms.stoneDeep = { value: deep }; s.uniforms.stoneTakes = { value: new THREE.Vector3(...STONES[name]) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 stoneAt; varying vec3 vStone, vStoneEye, vStoneNormal; varying mat3 vStoneTurn;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vStone = position - stoneAt; vStoneNormal = normal; vStoneEye = ( inverse( modelMatrix ) * vec4( cameraPosition, 1.0 ) ).xyz - stoneAt;
        vStoneTurn = mat3( modelMatrix ); vStoneTurn /= length( vStoneTurn[ 0 ] );`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 stoneSize; uniform float stoneDeep; uniform vec3 stoneTakes; varying vec3 vStone, vStoneEye, vStoneNormal; varying mat3 vStoneTurn;')
      .replace('#include <opaque_fragment>', `
      #if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
      {
        vec3 E = 1.0 / vec3( stoneSize.x, stoneSize.yy ), P = vStone, look = normalize( vStone - vStoneEye ), n = normalize( vStoneNormal );
        vec3 d = refract( look, n, 1.0 / 1.72 ), glow = vec3( 0.0 );
        float way = 0.0, left = 1.0 - pow( 1.0 - clamp( -dot( look, n ), 0.0, 1.0 ), 5.0 );
        for ( int i = 0; i < 5; i ++ ) {
          float toSeat = d.x < 0.0 ? max( P.x, 0.0 ) / -d.x : 1e5;
          vec3 a = P * E, b = d * E; float A = dot( b, b ), B = dot( a, b ), toSkin = max( ( sqrt( max( B * B - A * ( dot( a, a ) - 1.0 ), 0.0 ) ) - B ) / A, 1e-3 );
          float t = min( toSeat, toSkin ); P += d * t; way += t * length( d * vec3( stoneDeep, 1.0, 1.0 ) );
          if ( toSeat < toSkin ) { d.x = -d.x; left *= 0.75; continue; }
          vec3 m = normalize( P * E * E ), go = refract( d, -m, 1.72 );
          float back = 1.0;
          if ( dot( go, go ) > 0.5 ) {
            back = 0.07 + 0.93 * pow( 1.0 - clamp( dot( go, m ), 0.0, 1.0 ), 5.0 );
            // the room a little out of focus, never quite dark by day; from behind the stone comes what the crown and the flank throw back
            vec3 way3 = envMapRotation * ( vStoneTurn * go );
            vec3 room = mix( textureLod( envMap, way3, roughnessToMip( 0.25 ) ).rgb, textureLod( envMap, way3, roughnessToMip( 0.6 ) ).rgb, 0.4 ) * envMapIntensity;
            room = max( room, vec3( 0.35 * smoothstep( 0.05, 0.1, envMapIntensity ) ) ) * mix( 0.6, 1.0, smoothstep( -0.7, 0.0, go.x ) );
            glow += left * ( 1.0 - back ) * exp( -stoneTakes * way ) * min( room, vec3( 4.0 ) );
          }
          left *= back; d = reflect( d, -m );
        }
        outgoingLight += glow;
      }
      #else
      outgoingLight += exp( -stoneTakes * 1.6 ) * 0.4;
      #endif
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'tank cabochon';
  return m;
}

export default (size) => ({
  buildCrown({ metal, model }) {
    const D = size.of(model), F = metal(model), group = new THREE.Group(), own = []; group.name = 'crown';
    const X0 = D.crownX0, X = min(D.outerX + FOOT, X0 - 0.09), X1 = D.crownX1, X2 = D.crownX2, studs = D.crownBead === 'round', band = D.coneR0 + (studs ? 0 : BAND), N = D.crownBeads, lip = D.stoneR + LIP;
    // [R] crowns.png: on a slimmer crown the sixteen beads are narrower and as long as their band allows
    const wide = studs ? STUD * (X1 - X0) : BEAD.w * min(1, D.crownR / 2.5), long = studs ? wide : min(BEAD.l, X1 - X0), slant = !!D.flank;
    const lay = (g) => xform(g, { ry: PI / 2, t: [0, 0, D.crownZ] });
    const add = (g, m, name) => { const o = new THREE.Mesh(lay(g), m); o.name = name; o.castShadow = o.receiveShadow = true; group.add(o); return o; };
    /** A quarter round from a to b that leaves a along the direction of c. */
    const round = (a, c, b, n = 6) => steps(n, (t) => [(1 - t) ** 2 * a[0] + 2 * t * (1 - t) * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * c[1] + t * t * b[1]]);

    // --- the turned body: each run is [radius, place along the crown]
    const back = [band - 0.02, X0 - 0.03], cone0 = [band - 0.015, X1], cone1 = slant ? [lip + STEP.in, X2 - STEP.l] : [lip + EDGE * 1.6, X2 - EDGE];
    const end = slant ? [...round(cone1, [lip + STEP.in - 0.01, X2 - STEP.l + 0.06], [lip + STEP.in - 0.05, X2 - STEP.l + 0.1], 5), ...round([lip + 0.07, X2 - 0.04], [lip + 0.03, X2], [lip + 0.02, X2], 3)] : round(cone1, [lip + EDGE * 0.7, X2], [lip + 0.02, X2], 7);
    const cone = steps(10, (t) => [cone0[0] + (cone1[0] - cone0[0]) * t + 0.05 * t * (1 - t), cone0[1] + (cone1[1] - cone0[1]) * t]);   // [E] a little full, so that its light changes along it
    const hollow = [band - 0.16, X1 + 0.12];   // [R] WSTA0141-3: a thin step beside the band, then the flare
    const studded = !studs ? null : [
      [[TUBE, D.outerX - 0.9], [TUBE, X]],
      [[TUBE, X], [D.footR - 0.06, X]],
      [...round([D.footR - 0.06, X], [D.footR, X], [D.footR + 0.02, X + 0.04], 4), ...steps(5, (t) => [D.footR + 0.03 + (band - 0.05 - D.footR) * t, X + 0.05 + (X0 - 0.07 - X) * t]), ...round([band - 0.02, X0 - 0.02], [band, X0 - 0.01], [band, X0], 2)],
      ...(slant ? [[[band - 0.015, X1], ...steps(6, (t) => [band - 0.02 + (D.coneR1 + 0.02 - band) * t + 0.05 * t * (1 - t), X1 + 0.02 + (X2 - SLANT - 0.05 - X1) * t]), ...round([D.coneR1, X2 - SLANT - 0.03], [D.coneR1 - 0.01, X2 - SLANT], [D.coneR1 - 0.04, X2 - SLANT + 0.03], 4), ...round([lip + 0.04, X2 - 0.03], [lip + 0.01, X2], [lip, X2], 3)]]
        : [[[band - 0.015, X1], ...round([band - 0.09, X1 + 0.01], [band - 0.12, X1 + 0.01], [band - 0.12, X1 + 0.04], 3), [hollow[0] + 0.03, hollow[1] - 0.02]],
          [[hollow[0] + 0.03, hollow[1] - 0.02], [hollow[0], hollow[1]], ...round([hollow[0] - 0.01, hollow[1] + 0.01], [D.coneR1 + 0.2, X2 - 0.36], [D.coneR1, X2 - 0.07], 12), ...round([D.coneR1, X2 - 0.05], [D.coneR1 - 0.005, X2], [D.coneR1 - 0.06, X2], 4)],
          [[D.coneR1 - 0.06, X2], [lip, X2 - 0.004]]]),
      [[lip, X2 - (slant ? 0 : 0.004)], [D.stoneR + 0.02, X2 - 0.01]],
    ];
    add(lathe(studs ? [...studded, [[D.stoneR + 0.02, X2 - 0.01], [D.stoneR - 0.02, X2 - 0.12]]] : [
      [[TUBE, D.outerX - 0.9], [TUBE, X]],
      [[TUBE, X], [band - 0.24, X]],
      [...round([band - 0.24, X], [band - 0.17, X], [band - 0.15, min(X + 0.05, X0 - 0.045)], 4), ...round(back, [band, X0 - 0.03], [band, X0 - 0.01], 3)],
      [...cone, ...end.slice(1)],
      [[lip + 0.02, X2], [D.stoneR + 0.02, X2 - 0.01]],
      [[D.stoneR + 0.02, X2 - 0.01], [D.stoneR - 0.02, X2 - 0.12]],
    ], { segs: studs ? 112 : 128 }), F.polished, 'crown body');
    // the band under the beads, darker close to each of them, with a hairline at either side
    const near = (phi) => { const p = TAU / N, a = (((phi % p) + p) % p); return min(a, p - a) * band / (wide / 2); };   // 1 at a bead's edge
    const shade = (r, z, phi, t) => { const u = near(phi), v = abs(z - (X0 + X1) / 2) / (long / 2), e = studs ? hypot(u, v) : max(u, v), k = min(1, max(0, (e - 0.95) / 0.45)); return t < 0.02 || t > 0.98 ? 0.3 : 0.32 + 0.68 * k * k * (3 - 2 * k); };
    add(lathe([[[band, X0 - 0.01], [band - 0.03, X0], [band - 0.03, X0 + 0.01], [band, X0 + 0.02], ...steps(studs ? 11 : 6, (t) => [band, X0 + 0.04 + (X1 - X0 - 0.08) * t]), [band, X1 - 0.02], [band - 0.03, X1 - 0.01], [band - 0.03, X1 - 0.005], [band - 0.015, X1]]], { segs: N * 16, shade }), F.polishedAO, 'crown band');

    // --- the beads: half a rod with round ends, lying along the crown
    const w = wide / 2, half = long / 2 - w, high = D.crownR - band, mid = (X0 + X1) / 2, AROUND = studs ? 24 : 28, UP = studs ? 7 : 9, bead = [];
    const one = gridGeo(UP + 1, AROUND, (i, j, o) => {
      const a = (i / UP) * PI / 2 * 1.06 - 0.06 * PI / 2, f = (j / AROUND) * TAU, r = w * max(0, cos(a)), c = cos(f), e = i === UP ? 0 : 1;
      o[0] = band + high * sin(a); o[1] = r * e * sin(f); o[2] = mid + r * e * c + half * Math.tanh(c * 5);
    }, (i, j, o) => { o[0] = j / AROUND; o[1] = i / UP; }, { closedJ: true });
    for (let k = 0; k < N; k++) bead.push(one.clone().rotateZ(k * TAU / N));
    one.dispose();
    add(merge(bead), F.soft, 'crown beads');

    // --- the stone [R]: its outline fits the macro within 0.03
    const L = D.crownX3 - X2, outline = [[D.stoneR, X2 - 0.1], ...steps(36, (k) => { const t = 1 - (1 - k) ** 2; return [k === 1 ? 0 : D.stoneR * (1 - t ** 1.5) ** 0.56, X2 + L * t]; })];
    const stone = cabochon(STONES[model.stone] ? model.stone : 'spinel', X2, D.crownZ, L, D.stoneR); own.push(stone);
    add(lathe([outline], { segs: 72 }), stone, 'crown stone');
    return { group, dispose() { for (const m of own) m.dispose(); } };
  },
});
