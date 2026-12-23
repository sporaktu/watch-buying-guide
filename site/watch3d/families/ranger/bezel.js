// Everything above the case top: the fixed satin bezel with its narrow polished edge, the tall box crystal, and the
// black gasket between them. Nothing is written on any of it.
import * as THREE from '../../vendor/three.module.js';
import { DEG, lathe, merge } from '../../kit/geo.js';
import { CRYSTAL, satinLight } from './finish.js';

export default (size) => {
  const { D } = size;

  // NOT IN DIMS: where the polished edge breaks into its three facets, [r, z]. Read off Tudor's side picture
  // (side-black-abtw-1, 25.36 px a mm): the tone steps 0.15 above and 0.25 below the widest line, and the outline there
  // is 0.02 and 0.08 inside it.
  const FACET_A = [D.bezelR - 0.02, D.bezelBandZ + 0.15], FACET_B = [D.bezelR - 0.08, D.bezelBandZ - 0.25];
  const FACET_SAG = 0.02;     // the upper and lower facets are very slightly full, so their light slides
  // NOT IN DIMS: the pale band seen through the crystal's foot runs from the rehaut out to here, then the black ring.
  // Tudor's front picture (27.35 px a mm), eight directions: pale to r 16.7 to 16.8, black to 17.0.
  const FOOT_R = D.glassR + 0.27;
  // NOT IN DIMS: refracted ends of the minute marks in that band, on the same picture: four between each two hours.
  const GHOST = { r0: D.rehautR + 0.17, r1: D.rehautR + 0.43, w: 0.13, tone: 0.8 };
  // NOT IN DIMS: rougher than M.brushed, so the two fans are broad and the steel between them is not dark.
  // `room` lifts it toward Tudor's front picture, whose median on the slope is 206 of 255: 174 without, 194 with it; more
  // than this and the slope looks like white ceramic from three-quarter.
  const CONE = { roughness: 0.5, anisotropy: 0.8, room: 1.36 };
  const WALL_POWER = 1.9;     // shoulder's roundness: with it the outline is within 0.05 of the side picture at z 8.3 to 9.2
  const UNDER_R = D.glassR - 0.9;      // [E] the underside's dome ends here and rounds down to the foot

  function part(geo, mat, name, { cast = true, receive = true, order = 0 } = {}) {
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    m.castShadow = cast; m.receiveShadow = receive; m.renderOrder = order;
    return m;
  }

  /** Points from a to b, bowed to the right of travel by `sag` in the middle. */
  function bow(a, b, sag, n) {
    const dr = b[0] - a[0], dz = b[1] - a[1], c = Math.hypot(dr, dz), out = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, s = 4 * sag * t * (1 - t);
      out.push([a[0] + dr * t + (dz / c) * s, a[1] + dz * t - (dr / c) * s]);
    }
    return out;
  }

  function steel(M) {
    const edge = [D.bezelEdgeR, D.bezelEdgeZ], crest = [D.bezelCrestR, D.bezelTop], neck = [D.bezelNeckR, D.bezelNeckZ];
    // lathe() runs U round the axis, so the satin's grain goes round the bezel.
    const cone = lathe([bow(edge, crest, 0, 4)], { segs: 360 });
    const bright = lathe([
      bow(neck, FACET_B, FACET_SAG, 5), [FACET_B, [D.bezelR, D.bezelBandZ], FACET_A], bow(FACET_A, edge, FACET_SAG, 5),
      [crest, [D.bezelInnerR, D.bezelTop]],
    ], { segs: 360 });
    const skirtR = D.bezelNeckR - 0.3;
    const shade = [
      [[skirtR, D.caseTop - 0.25], [skirtR, D.bezelZ0]],
      [[skirtR, D.bezelZ0], [D.bezelNeckR, D.bezelZ0]],
      [[D.bezelNeckR, D.bezelZ0], neck],
      [[D.bezelInnerR, D.bezelTop], [D.bezelInnerR, D.gasketZ - 0.2]],
    ];
    const satin = satinLight(M.brushed.clone(), CONE.room);
    satin.name = 'bezelSatin'; satin.roughness = CONE.roughness; satin.anisotropy = CONE.anisotropy;
    return [
      part(cone, satin, 'bezel cone'),
      part(bright, M.polished, 'bezel edge'),
      part(lathe(shade, { segs: 180 }), M.dark, 'bezel neck'),
    ];
  }

  const domeRadius = (D.glassShoulderR ** 2 + (D.glassTop - D.glassShoulderZ) ** 2) / (2 * (D.glassTop - D.glassShoulderZ));
  const domeZ = (r) => D.glassTop - domeRadius + Math.sqrt(domeRadius ** 2 - r * r);

  /** The crystal's outside from its foot up the wall, round the shoulder and in to the centre of the dome. */
  function outside(z0) {
    const run = [[D.glassR, z0]], w = D.glassR - D.glassShoulderR, n = 18;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI / 2, r = D.glassShoulderR + w * Math.pow(Math.cos(a), 2 / WALL_POWER);
      run.push([r, D.bezelTop + (domeZ(r) - D.bezelTop) * Math.pow(Math.sin(a), 2 / WALL_POWER)]);
    }
    for (let i = 1; i <= 12; i++) { const r = D.glassShoulderR * (1 - i / 12); run.push([r, domeZ(r)]); }
    return run;
  }

  // The two additive shells cannot show against the pale page, and three.js does not bend light, so the thick glass is
  // painted: grey with the bright and dark lines of Tudor's side picture, at the heights they have there. It is only
  // there from the side. It thins out fast as the eye rises, the dome's part first, so it never lies on the dial.
  // `body` holds three strengths (wall, lines, dome); it is a Color because night turns Color uniforms down.
  function thickGlass() {
    return new THREE.ShaderMaterial({
      name: 'crystalBody',
      uniforms: { tint: { value: new THREE.Color(1, 1, 1) }, body: { value: new THREE.Color(0.85, 0.35, 0.8) } },
      vertexShader: `varying vec3 vN; varying vec3 vV; varying float vZ;
        void main() {
          vec4 w = modelMatrix * vec4(position, 1.0);
          vN = normal; vZ = 8.2 + ( position.z - ${D.bezelTop.toFixed(4)} ) * ${(1.22 / (D.glassShoulderZ - D.bezelTop)).toFixed(5)};   // the heights below are the 39's, whose wall runs from 8.2 to 9.42
          vV = (cameraPosition - w.xyz) * mat3(modelMatrix);
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: `uniform vec3 tint; uniform vec3 body; varying vec3 vN; varying vec3 vV; varying float vZ;
        float line(float z, float w) { float d = (vZ - z) / w; return exp(-d * d); }
        void main() {
          vec3 n = normalize(vN), v = normalize(vV);
          float low = 1.0 - abs(v.z), front = clamp(dot(n, v), 0.0, 1.0);
          float bright = max(max(line(9.14, 0.03), line(8.87, 0.045)), line(8.5, 0.045));
          float dark = max(max(line(8.34, 0.07), 0.45 * line(8.7, 0.06)), 0.3 * line(9.02, 0.05));
          float tone = mix(0.74, 0.6, front) + front * (0.36 * bright - 0.42 * dark);
          float up = smoothstep(0.75, 0.97, n.z);
          float a = mix(body.r * pow(low, 5.0) + body.g * bright * pow(low, 1.6), body.b * pow(low, 14.0), up);
          gl_FragColor = vec4(tint * pow(clamp(tone, 0.0, 1.0), 2.2), clamp(a, 0.0, 1.0));
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false, toneMapped: false,
    });
  }

  /** Puts a soft ceiling on what one crystal shell adds: `top` where it lies flat, CRYSTAL.wall where it turns down. */
  function capGlare(m, top) {
    m.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying float vGlassUp;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlassUp = abs( normal.z );');
      // after the colour space, because the shells are added to the picture in screen values
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vGlassUp;')
        .replace('#include <colorspace_fragment>', `#include <colorspace_fragment>
          float glassCap = mix( ${CRYSTAL.wall.toFixed(4)}, ${top.toFixed(4)}, smoothstep( 0.75, 0.95, vGlassUp ) );
          gl_FragColor.rgb = glassCap * ( 1.0 - exp( - gl_FragColor.rgb / glassCap ) );`);
    };
    m.customProgramCacheKey = () => `ranger-crystal-${top.toFixed(4)}`;
  }

  function crystal(M) {
    const g = new THREE.Group();
    g.name = 'crystal';
    const outer = M.crystal.clone(), inner = M.crystalInner.clone();
    outer.name = 'rangerCrystal'; inner.name = 'rangerCrystalInner';
    outer.specularIntensity = CRYSTAL.outer; inner.specularIntensity = CRYSTAL.inner;
    capGlare(outer, CRYSTAL.glare);
    capGlare(inner, CRYSTAL.glare / 2);

    const fall = 0.3, under = [];     // [E] how far the underside's dome falls before it rounds down to the foot
    for (let i = 0; i <= 14; i++) { const r = UNDER_R * i / 14; under.push([r, D.glassUnder - fall * (r / UNDER_R) ** 2]); }
    const drop = D.glassUnder - fall - D.glassUnderEdge;
    for (let i = 1; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; under.push([UNDER_R + 0.4 * Math.sin(a), D.glassUnderEdge + drop * Math.cos(a)]); }

    // The foot of the crystal, as it shows from above: a pale band, with the minute marks' ends bent into it.
    const a0 = [D.rehautR + 0.02, D.rehautZ], a1 = [FOOT_R, D.glassUnderEdge];
    const footZ = (r) => a0[1] + (a1[1] - a0[1]) * (r - a0[0]) / (a1[0] - a0[0]);
    const foot = [lathe([[a1, a0]], { segs: 240, shade: () => 1 })];
    const half = GHOST.w / 2 / GHOST.r0;
    for (let m = 0; m < 60; m++) {
      if (m % 5 === 0) continue;
      foot.push(lathe([[[GHOST.r1, footZ(GHOST.r1) + 0.02], [GHOST.r0, footZ(GHOST.r0) + 0.02]]],
        { segs: 1, phi0: m * 6 * DEG - half, phiLen: 2 * half, shade: () => GHOST.tone }));
    }
    const pale = new THREE.MeshStandardMaterial({ name: 'crystalFoot', color: 0xa2a4a4, roughness: 0.6, metalness: 0, vertexColors: true });

    const off = { cast: false, receive: false };
    g.add(
      part(merge(foot), pale, 'crystal foot', off),
      part(lathe([outside(D.gasketZ - 0.1).map(([r, z]) => [Math.max(0, r - 0.01), z - 0.01])], { segs: 240 }), thickGlass(), 'crystal body', { ...off, order: 18 }),
      part(lathe([under], { segs: 160 }), inner, 'crystal underside', { ...off, order: 19 }),
      part(lathe([outside(D.gasketZ - 0.1)], { segs: 240 }), outer, 'crystal', { ...off, order: 20 }),
    );
    return g;
  }

  /** Dark ring: its top fills the gap beside the bezel, its inner wall drops behind the top of the rehaut. */
  function gasket(M) {
    const r0 = D.rehautR + 0.02;
    // Tudor's front picture has the ring at 70 to 91 of 255, a warm dark grey; the kit's gasket renders near black.
    const ring = M.gasket.clone();
    ring.name = 'gasketRing'; ring.color.set('#4b4743'); ring.roughness = 0.6;
    return part(lathe([
      [[D.bezelInnerR + 0.05, D.gasketZ], [FOOT_R, D.gasketZ]],
      [[FOOT_R, D.gasketZ], [FOOT_R, D.glassUnderEdge - 0.02]],
      [[r0, D.rehautZ], [r0, D.rehautZ - 0.2]],
    ], { segs: 200 }), ring, 'gasket', { cast: false });
  }

  function buildBezel({ M, report }) {
    const group = new THREE.Group();
    group.name = 'bezel';
    group.add(...steel(M), gasket(M), crystal(M));

    let triangles = 0, meshes = 0;
    group.traverse((o) => { if (o.isMesh) { triangles += o.geometry.index.count / 3; meshes++; } });
    if (report) {
      report.bezel = { triangles, meshes, coneDegrees: +(Math.atan2(D.bezelTop - D.bezelEdgeZ, D.bezelEdgeR - D.bezelCrestR) / DEG).toFixed(1), glass: CRYSTAL };
      if (triangles > 60000 || meshes > 12) report.warnings.push(`bezel: over budget (${triangles} triangles, ${meshes} meshes)`);
    }
    return { group };
  }

  return { buildBezel };
};
