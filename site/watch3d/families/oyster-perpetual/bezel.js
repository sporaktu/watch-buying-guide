// Everything above the case top: the smooth, domed, mirror-polished bezel, the black gasket line inside it, and the flat
// sapphire crystal that stands proud of it.
// The bezel is one closed turned section. A quarter of an ellipse springs from the widest point and rises to the crest,
// a tighter one rolls over from the crest to the inner wall, and a small one tucks the foot in under the widest point.
// Each is stepped by the angle of its own normal, so the normals are exact and the mirror runs unbroken over the joins.
// A STATED TRICK: a mirror this wide is only as good as its room, and the kit's studio is mostly dim walls, which turn a
// dome grey. The bezel alone mirrors a room of its own (whiteRoom): a photographer's white tent with one black flag.
// The crystal only adds its reflections to what is behind it; a thin body gives its edge and its chamfer their tone.
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, gridGeo, lathe, merge } from '../../kit/geo.js';

/** The part file for one size of the Oyster Perpetual (size.js): what it exports is made from that size's measurements. */
export default (size) => {
  const { D } = size;
  const SEGS = 320;
  const ROLL = 0.5;            // how far the inner roll falls from the crest to the wall
  const SKIRT_R = size.own('bezel', 'SKIRT_R', 19.2);   // under the bezel, a wall down into the case top closes the 0.04 slit
  const GASKET_Z = size.own('bezel', 'GASKET_Z', 7.86);   // top of the gasket, 0.14 below the crest
  // The references of today have no dome but a slope, slightly bowed: { lean: how far its normal leans out at the foot, in degrees; bow: its
  // radius; rim, rimZ: how far in and how high the rounding of the outer edge begins; seat: [r, z] of the inner edge of the crystal's white
  // seat, which lies between bezel and crystal }. null: the dome of the first reference.
  const SLOPE = size.own('bezel', 'SLOPE', null);
  const EDGE_TONE = size.own('bezel', 'EDGE_TONE', 0.93);   // how much the crystal's chamfer covers what is behind it

  // The black flag in the bezel's room, read off the maker's front picture: where the dome is black there, the normal at
  // that radius gives the direction it mirrors. Each row: [angle round the dial from 3 o'clock toward 12, from, to], the
  // last two being degrees away from the viewer's own direction.
  const FLAG = [[-180, 0, 0], [-165, 3, 26], [-150, 4, 76], [-135, 5, 100], [-120, 4, 64], [-105, 3, 18], [-90, 0, 0], [-45, 0, 0],
    [-30, 4, 24], [-15, 7, 62], [0, 4, 135], [18, 6, 150], [27, 34, 150], [35, 95, 150], [47, 128, 145], [60, 140, 140], [180, 0, 0]];

  // The same flag for the slope, read off the maker's front pictures of 134300 and 126000 as places on it: [angle, from, to], 0 at the inner
  // edge and 1 at the rim.
  const BAND = [[-180, 0, 0.11], [-165, 0, 0.37], [-150, 0, 0.7], [-135, 0, 0.86], [-120, 0, 0.7], [-105, 0, 0.41], [-90, 0, 0.18], [-75, 0, 0],
    [-45, 0, 0], [-30, 0, 0.42], [-15, 0, 0.64], [0, 0, 0.93], [14, 0, 1], [22, 0.3, 1], [30, 0.76, 1], [45, 0.86, 1], [60, 0.87, 1], [90, 0.89, 1],
    [110, 1, 1], [130, 0, 0], [165, 0, 0.03], [180, 0, 0.11]];
  const VIEW = [0, -Math.sin(6.2 * DEG), Math.cos(6.2 * DEG)];   // where the maker's camera stands

  const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

  /** Column c of FLAG (or BAND) at an angle, on a curve through the rows that never overshoots them. */
  function flagAt(deg, c, FLAG_ = FLAG) {
    const FLAG = FLAG_, n = FLAG.length;
    let i = 0;
    while (i < n - 2 && FLAG[i + 1][0] <= deg) i++;
    const slope = (k) => (k < 0 || k > n - 2 ? 0 : (FLAG[k + 1][c] - FLAG[k][c]) / (FLAG[k + 1][0] - FLAG[k][0]));
    const at = (k) => { const p = slope(k - 1), q = slope(k); return p * q <= 0 ? 0 : 2 * p * q / (p + q); };
    const h = FLAG[i + 1][0] - FLAG[i][0], t = (deg - FLAG[i][0]) / h, u = 1 - t;
    return FLAG[i][c] * (1 + 2 * t) * u * u + at(i) * h * t * u * u + FLAG[i + 1][c] * t * t * (3 - 2 * t) - at(i + 1) * h * t * t * u;
  }

  /** The light arriving from a direction in the bezel's room, grey, 1 = paper white. */
  function roomLight(x, y, z) {
    const away = Math.acos(Math.min(1, Math.max(-1, z))) / DEG, round = Math.atan2(y, x) / DEG;
    // brightest up and to the left, where the stage's key lamp is, falling away to grey opposite and to the sides
    const toKey = (-14 * x + 17 * y + 20 * z) / 29.75;
    let v = 0.95 + 0.4 * smooth(-0.8, 0.8, toKey);
    // the light falls off round the sides, so the dome shades from its crest to its outer edge
    v *= 1 - 0.3 * smooth(10, 135, away);
    if (SLOPE) return v * slopeLight(x, y, z);
    // behind the watch the tent is open: that is the thin black line at the dome's outer edge
    v *= 1 - 0.97 * smooth(0.62, 0.76, -z);
    const from = flagAt(round, 1), to = flagAt(round, 2), half = (to - from) / 2;
    if (half < 0.3) return v;
    // crisp, but softer toward the flag's lower right end, as in the picture
    const soft = 1.2 + 14 * smooth(0, -30, round) * smooth(-60, -40, round);
    const off = Math.abs(away - (from + to) / 2) - half;
    return v * (1 - (1 - 0.012) * (1 - smooth(-soft, soft, off)) * smooth(0.3, 2, half));
  }

  // The slope's section: from the rim's rounding (lean) up to the crest, a circle's arc. Everything else follows from its foot.
  const SL = SLOPE && (() => {
    const s1 = Math.sin(SLOPE.lean * DEG), c1 = Math.cos(SLOPE.lean * DEG), r1 = D.bezelR - SLOPE.rim, s0 = s1 - (r1 - D.bezelCrestR) / SLOPE.bow;
    const round = SLOPE.rim / (1 - s1);
    return { s1, s0, r1, cr: r1 - SLOPE.bow * s1, cz: SLOPE.rimZ - SLOPE.bow * c1, round, rz: SLOPE.rimZ - round * c1, top: SLOPE.rimZ + SLOPE.bow * (Math.sqrt(1 - s0 * s0) - c1) };
  })();

  /** What share of the room's light comes from a direction, for the slope: the place that mirrors it to the maker's camera says if it is black there. */
  function slopeLight(x, y, z) {
    const n = [x + VIEW[0], y + VIEW[1], z + VIEW[2]], l = Math.hypot(...n) || 1, s = Math.hypot(n[0], n[1]) / l, deg = Math.atan2(n[1], n[0]) / DEG;
    const at = n[2] < 0 ? 1.2 : (s - SL.s0) / (SL.s1 - SL.s0), dark = 1 - 0.97 * smooth(1.02, 1.08, at);   // past the foot: the black line round the rim
    const from = flagAt(deg, 1, BAND), to = flagAt(deg, 2, BAND), wide = to - from;
    if (wide < 0.01) return dark;
    const soft = 0.012 + 0.1 * smooth(-10, -28, deg) * smooth(-60, -40, deg);   // softer at its lower right end, as in the picture
    const inside = (from <= 0.001 ? 1 : smooth(from - soft, from + soft, at)) * (to >= 0.999 ? 1 : 1 - smooth(to - soft, to + soft, at));
    return dark * (1 - 0.988 * inside * smooth(0.01, 0.06, wide));
  }

  function whiteRoom(renderer) {
    const w = 1024, h = 512, px = new Uint16Array(w * h * 4), one = THREE.DataUtils.toHalfFloat(1);
    for (let j = 0; j < h; j++) {
      const lat = ((j + 0.5) / h - 0.5) * Math.PI, y = Math.sin(lat), c = Math.cos(lat);
      for (let i = 0; i < w; i++) {
        const a = ((i + 0.5) / w - 0.5) * TAU, v = roomLight(c * Math.cos(a), y, c * Math.sin(a)), k = (j * w + i) * 4;
        px[k] = THREE.DataUtils.toHalfFloat(v * 1.02); px[k + 1] = THREE.DataUtils.toHalfFloat(v);
        px[k + 2] = THREE.DataUtils.toHalfFloat(v * 0.985); px[k + 3] = one;
      }
    }
    const flat = new THREE.DataTexture(px, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
    flat.mapping = THREE.EquirectangularReflectionMapping;
    flat.minFilter = flat.magFilter = THREE.LinearFilter;
    flat.needsUpdate = true;
    const pmrem = new THREE.PMREMGenerator(renderer);
    const target = pmrem.fromEquirectangular(flat);
    pmrem.dispose(); flat.dispose();
    return target;
  }

  /**
   * Part of an ellipse about (cr, cz), half-axes a (along r) and b (along z), from normal angle t0 to t1 in degrees
   * (0 faces the viewer, 90 straight outward, -90 toward the axis). Rows of [r, z, nr, nz].
   */
  function curve(cr, cz, a, b, t0, t1, n) {
    const rows = [];
    for (let i = 0; i <= n; i++) {
      const t = (t0 + (t1 - t0) * i / n) * DEG, s = Math.sin(t), c = Math.cos(t), l = Math.hypot(a * s, b * c);
      rows.push([cr + a * a * s / l, cz + b * b * c / l, s, c]);
    }
    return rows;
  }

  // A STATED TRICK: around 3 o'clock the inner roll would mirror the bright left of the room, where the maker's picture
  // shows it black. There its normals (not its shape) are tipped outward, so that it mirrors the flag as the dome does.
  const TIP = 20;              // degrees outward, the least a normal leans there
  const tipAt = (deg) => smooth(-38, -20, deg) * smooth(32, 17, deg);

  /** Turns rows of [r, z, nr, nz] about Z. Normals are the rows' own, but for the tipped ones. */
  function turned(rows) {
    const g = gridGeo(rows.length, SEGS, (i, j, o) => {
      const phi = TAU * j / SEGS;
      o[0] = rows[i][0] * Math.cos(phi); o[1] = rows[i][0] * Math.sin(phi); o[2] = rows[i][1];
    }, (i, j, o) => { o[0] = j / SEGS; o[1] = i / (rows.length - 1); }, { closedJ: true, flip: true });
    const N = g.attributes.normal;
    rows.forEach(([, , nr, nz], i) => {
      for (let j = 0; j <= SEGS; j++) {
        const phi = TAU * j / SEGS;
        const lean = Math.atan2(nr, nz) / DEG, deg = 360 * j / SEGS;
        const t = (lean + (SLOPE ? 0 : 1) * Math.max(0, TIP - lean) * tipAt(deg > 180 ? deg - 360 : deg)) * DEG;
        N.setXYZ(i * (SEGS + 1) + j, Math.sin(t) * Math.cos(phi), Math.sin(t) * Math.sin(phi), Math.cos(t));
      }
    });
    return g;
  }

  function bezelGeometry() {
    const footA = D.bezelR - D.bezelBaseR, footB = D.bezelEdgeZ - D.bezelZ0;
    const foot = curve(D.bezelR - footA, D.bezelEdgeZ, footA, footB, 180, 90, 8);
    const t0 = SL ? Math.asin(SL.s0) / DEG : 0;
    const dome = SL ? [[D.bezelR, D.bezelEdgeZ, 1, 0], ...curve(D.bezelR - SL.round, SL.rz, SL.round, SL.round, 90, SLOPE.lean, 10), ...curve(SL.cr, SL.cz, SLOPE.bow, SLOPE.bow, SLOPE.lean, t0, 30).slice(1)]
      : curve(D.bezelCrestR, D.bezelEdgeZ, D.bezelR - D.bezelCrestR, D.bezelTop - D.bezelEdgeZ, 90, 0, 32);
    // the inner edge: from the crest over and down to the wall
    const roll = SL ? curve(D.bezelInnerR + (D.bezelCrestR - D.bezelInnerR) / (1 + SL.s0), SL.top - (D.bezelCrestR - D.bezelInnerR) / (1 + SL.s0) * Math.cos(t0 * DEG), (D.bezelCrestR - D.bezelInnerR) / (1 + SL.s0), (D.bezelCrestR - D.bezelInnerR) / (1 + SL.s0), t0, -90, 8)
      : curve(D.bezelCrestR, D.bezelTop - ROLL, D.bezelCrestR - D.bezelInnerR, ROLL, 0, -90, 14);
    const shut = lathe([
      [[D.bezelInnerR, roll[roll.length - 1][1]], [D.bezelInnerR, D.bezelZ0]],
      [[D.bezelInnerR, D.bezelZ0], [D.bezelR - footA, D.bezelZ0]],
      [[SKIRT_R, D.caseTop - 0.25], [SKIRT_R, D.bezelZ0 + 0.02]],
    ], { segs: 160 });
    return merge([turned([...foot, ...dome.slice(1), ...roll.slice(1)]), shut]);
  }

  // The crystal's edge as a tint laid over what is behind it. Each vertex carries its colour and how much it covers;
  // `lamp` is what night dims (to a tenth); cubed, so that the ring does not stand out as a pale hoop in the dark.
  function edgeMaterial() {
    return new THREE.ShaderMaterial({
      name: 'crystalEdge',
      uniforms: { lamp: { value: new THREE.Color(1, 1, 1) } },
      vertexShader: `attribute vec4 tone; varying vec4 vT; varying vec3 vN; varying vec3 vV;
        void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vT = tone; vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform vec3 lamp; varying vec4 vT; varying vec3 vN; varying vec3 vV;
        void main() {
          float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
          float a = vT.a * (gl_FrontFacing ? 1.0 : 0.4);
          gl_FragColor = vec4(vT.rgb * lamp * lamp * lamp, min(1.0, a + (1.0 - a) * 0.35 * f * f * f));
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    });
  }

  function toned(run, rgba) {
    const g = lathe([run], { segs: 240 }), n = g.attributes.position.count, t = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) t.set(rgba, i * 4);
    g.setAttribute('tone', new THREE.BufferAttribute(t, 4));
    return g;
  }

  function crystal(M) {
    const R = D.glassR, c = D.glassChamfer, T = D.glassTop, U = D.glassUnder, in_ = 0.02;
    const face = M.crystal.clone(), inner = M.crystalInner.clone();
    face.specularIntensity = 0.02; inner.specularIntensity = 0.006;
    const shell = lathe([
      [[R, U], [R, T - c]],
      [[R, T - c], [R - c, T]],
      [[R - c, T], [R - c - 0.2, T], [0.2, T], [0, T]],
    ], { segs: 240 });
    const under = lathe([[[0, U], [0.2, U], [R - 0.25, U], [R - 0.05, U]]], { segs: 160 });
    const edge = merge([
      toned([[R - in_, D.bezelTop - 0.3], [R - in_, T - c]], [0.30, 0.36, 0.39, 0.34]),
      toned([[R - in_, T - c], [R - c, T - in_]], [0.86, 0.88, 0.89, EDGE_TONE]),               // the white ring
      toned([[R - c, T - in_], [R - c - 0.045, T - in_]], [0.03, 0.04, 0.04, 0.6]),             // the dark line inside it
    ]);
    const g = new THREE.Group();
    g.name = 'crystal';
    const add = (geo, mat, name, order) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.renderOrder = order; g.add(m); };
    add(edge, edgeMaterial(), 'crystal edge', 18);
    add(under, inner, 'crystal underside', 19);
    add(shell, face, 'crystal', 20);
    return g;
  }

  async function buildBezel({ M, F, renderer, report }) {
    const group = new THREE.Group();
    const room = whiteRoom(renderer);
    const steel = F.bezel.clone();
    steel.name = 'bezel'; steel.envMap = room.texture; steel.envMapIntensity = 1;
    // By day the lamps' own glints would break the black band; at night, when envMapIntensity falls, the moon's return.
    const lit = steel.onBeforeCompile, key = steel.customProgramCacheKey();
    steel.onBeforeCompile = (sh) => {
      lit.call(steel, sh);
      sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>',
        '#include <lights_fragment_end>\n  reflectedLight.directSpecular *= 1.0 - 0.95 * min(1.0, envMapIntensity);');
    };
    steel.customProgramCacheKey = () => `op41-opus56-bezel ${key}`;
    const ring = new THREE.Mesh(bezelGeometry(), steel);
    ring.name = 'bezel';
    ring.castShadow = ring.receiveShadow = true;

    const gasket = new THREE.Mesh(lathe([
      [[D.bezelInnerR + 0.1, GASKET_Z], [D.glassR + 0.01, GASKET_Z]],
      [[D.glassR + 0.01, GASKET_Z], [D.glassR + 0.01, D.ledgeZ - 0.25]],
    ], { segs: 240 }), M.gasket);
    gasket.name = 'gasket';

    group.add(ring, gasket, crystal(M));
    let white = null;
    if (SLOPE) {
      // the crystal's white seat: one even pale ring between the bezel and the crystal, whatever stands round the watch
      white = M.gasket.clone(); white.name = 'gasket, white'; white.color = new THREE.Color(0xe6eaeb); white.roughness = 0.5;
      const [r, z] = SLOPE.seat, seat = new THREE.Mesh(lathe([[[D.bezelInnerR - 0.03, SL.top - 0.04], [r, z]], [[r, z], [r, D.ledgeZ - 0.1]]], { segs: 240 }), white);
      seat.name = 'gasket, white'; seat.receiveShadow = true; group.add(seat);
    }
    if (report) {
      let n = 0;
      group.traverse((o) => { if (o.isMesh) n += o.geometry.index.count / 3; });
      report.bezelTriangles = n;
    }
    return { group, wear: F.wearer([[ring, 'bezel']]), dispose: () => { room.dispose(); if (white) white.dispose(); } };
  }

  return { buildBezel };
};
