// The head's steel and glass: the satin caseband with its groove and thin polished bezel, the four lugs, the domed
// crystal with its arched edge and the seat under it, the crown with its emblem, and the two pushers.
//
// The caseband, groove and bezel are bodies of revolution. Each lug is one closed section swept from inside the
// caseband to its tip, a strip of the sweep for each face, so that neighbouring faces share their edge points and
// the join with the caseband is the real inside corner where the two solids cross. The crown and the pushers are
// turned about their own axes and laid on the watch.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, BRUSH_TILE, gridGeo, lathe, merge, planarUV } from '../../kit/geo.js';
import { D, lugTop, lugUnder, lugOuterX, glassOuter, glassInner } from './dims.js';

// Shapes this file chooses (estimates by eye from the profile and three-quarter pictures; none is in dims.js).
const SEGS = 288;              // steps round the case, the bezel and the crystal
const BAND_CHAMFER = 0.3;      // the polished chamfer under the caseband
const BEZEL_FOOT_R = 20.2;     // the bezel's lower edge, where the groove ends
const BEZEL_BULGE_Z = 7.9;     // height of the bezel's widest point
const BEZEL_BEVEL = 0.05;      // the bevel from the bezel's top inner edge down to the crystal
const LUG_ROOT_R = 19.3;       // the lug's solid starts on this circle, inside the caseband's wall and outside the back
const LUG_STEP = 0.06;         // spacing of the sweep's sections, mm
const LUG_CHAMFER = 0.32;      // the polished chamfer along the outer top edge
const LUG_EDGE_IN = 0.08;      // the softened inner top edge
const LUG_UNDER_OUT = 0.3;     // the chamfer under the outer flank, carrying on the caseband's
const LUG_UNDER_IN = 0.1;      // and under the inner face
const LUG_TIP_R = 0.3;         // how far the squared-off tip's edges are rounded
const LUG_BURIED_LIFT = 0.05;  // the underside is lifted by this inside the caseband, clear of the caseband's own
const CROWN_NECK_R = 1.6;
const CROWN_DEPTH = 0.42;      // from a tooth's tip to the valley beside it
const CROWN_RIM_R = 2.42;      // outer edge of the end face's raised rim
const CROWN_FIELD_R = 2.02;    // the sunk field inside the rim, which carries the emblem
const CROWN_RELIEF = 0.1;      // how far the field is below the rim
const EMBLEM_TURN = 55;        // the emblem is turned this many degrees anticlockwise, as in the profile picture
const EMBLEM_GROUND = 0.6;      // how bright the emblem's sunk ground is beside its raised lettering
const EMBLEM_PX = 2048;        // size of the emblem's maps (about 500 px to the mm)
const COLLAR_R = 1.85;         // the pusher's collar on the caseband
const COLLAR_TOP = 20.36;      // its outer end, as a distance from the watch's axis
const STEM_IN = 18.9;          // the stem's inner end, inside the caseband
const HIT_MARGIN = 1.0;        // the unseen press area is this much larger than the cap all round

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

function part(geo, mat, name, { cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

/** Points from a to b, n steps, without a itself: a straight stretch of a lathe run. */
function line(a, b, n) {
  const out = [];
  for (let k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * (k / n), a[1] + (b[1] - a[1]) * (k / n)]);
  return out;
}

/** Points of an arc of an ellipse, centre (cr, cz), from angle a0 to a1, without its first point. */
function sweep(cr, cz, ar, az, a0, a1, n) {
  const out = [];
  for (let k = 1; k <= n; k++) { const t = a0 + (a1 - a0) * (k / n); out.push([cr + ar * Math.cos(t), cz + az * Math.sin(t)]); }
  return out;
}

/** The caseband with its underside and chamfer, the groove and bezel, and the seat under the crystal's edge. */
function body(M) {
  const R = D.bandR, c = BAND_CHAMFER;
  const brushed = lathe([
    [[D.backR - 0.3, 0], [R - c, 0]],
    [[R, c], [R, D.bandTop]],
  ], { segs: SEGS, rRef: R });

  // The groove: a hollow from the caseband's top edge in to grooveR and out again to the bezel's foot.
  const groove = [[R, D.bandTop]];
  const dip = (R + BEZEL_FOOT_R) / 2 - D.grooveR, gn = 20;
  for (let k = 1; k <= gn; k++) {
    const t = k / gn;
    groove.push([R + (BEZEL_FOOT_R - R) * t - dip * Math.sin(Math.PI * t), D.bandTop + (D.bezelZ0 - D.bandTop) * t]);
  }
  // The bezel: out to its bulge, then over the top in to its inner edge, one convex curve.
  const lowR = 0.6, a0 = -60 * DEG, lowZ = (BEZEL_BULGE_Z - D.bezelZ0) / Math.sin(-a0);
  const bezel = [[BEZEL_FOOT_R, D.bezelZ0]];
  bezel.push(...sweep(D.bezelR - lowR, BEZEL_BULGE_Z, lowR, lowZ, a0, 0, 14));
  bezel.push(...sweep(D.bezelInnerR, BEZEL_BULGE_Z, D.bezelR - D.bezelInnerR, D.bezelTop - BEZEL_BULGE_Z, 0, Math.PI / 2, 26));
  const polished = lathe([
    [[R - c, 0], [R, c]],
    groove,
    bezel,
    [[D.bezelInnerR, D.bezelTop], [D.glassR, D.bezelTop - BEZEL_BEVEL]],
    [[D.glassR, D.bezelTop - BEZEL_BEVEL], [D.glassR, D.seatZ - 0.02]],
  ], { segs: SEGS });

  // The dark ring the crystal's rim rests on, with a skirt that drops behind the top of the dial's flange.
  const seat = lathe([
    [[D.glassR + 0.03, D.seatZ], [D.flangeR1 - 0.02, D.seatZ]],
    [[D.flangeR1 - 0.02, D.seatZ], [D.flangeR1 - 0.02, D.seatZ - 0.3]],
  ], { segs: SEGS });
  return [
    part(brushed, M.brushed, 'caseband'),
    part(polished, M.polished, 'bezel, groove and chamfer'),
    part(seat, M.gasket, 'crystal seat', { cast: false }),
  ];
}

/**
 * The lug's section at |y|, as [x, z] round the loop: inner face, softened inner edge, top, chamfer, outer flank,
 * its lower chamfer, underside, inner lower chamfer. `d` draws every face in by that much (the tip's rounding).
 */
function lugSection(y, d) {
  const k = 1 - 0.6 * d / LUG_TIP_R;
  const c1 = LUG_CHAMFER * k, c2 = LUG_EDGE_IN * k, c3 = LUG_UNDER_OUT * k, c4 = LUG_UNDER_IN * k;
  const xi = D.lugGap / 2 + d, xo = lugOuterX(y) - d, zt = lugTop(y) - d;
  const zu = lugUnder(y) + LUG_BURIED_LIFT * (1 - smooth(13.6, 14.6, y)) + d;
  return [[xi, zu + c4], [xi, zt - c2], [xi + c2, zt], [xo - c1, zt], [xo, zt - c1], [xo, zu + c3], [xo - c3, zu], [xi + c4, zu]];
}

// Which finish each face of the section takes, and for the satin ones which of x or z runs across the grain.
const LUG_FACES = [
  { satin: true, across: 2 }, { satin: false }, { satin: false }, { satin: false },
  { satin: true, across: 2 }, { satin: false }, { satin: true, across: 0 }, { satin: false },
];

/** One lug, mirrored by sx and sy. Returns its polished and its satin geometry. */
function lug(sx, sy) {
  const y0 = Math.sqrt(LUG_ROOT_R * LUG_ROOT_R - lugOuterX(0) * lugOuterX(0));
  const yEnd = D.lugTipY - LUG_TIP_R, n = Math.round((yEnd - y0) / LUG_STEP), tipSteps = 10;
  const stations = [];
  for (let k = 0; k <= n; k++) stations.push([y0 + (yEnd - y0) * (k / n), 0]);
  for (let k = 1; k <= tipSteps; k++) {
    const t = (Math.PI / 2) * (k / tipSteps);
    stations.push([yEnd + LUG_TIP_R * Math.sin(t), LUG_TIP_R * (1 - Math.cos(t))]);
  }
  // The sections as swept, which give each face its normals, and the same with every point held back to the root
  // circle, so that the lug's open end lies inside the caseband's wall.
  const swept = stations.map(([y, d]) => lugSection(y, d).map(([x, z]) => [sx * x, sy * y, z]));
  const rows = stations.map(([y, d], i) => lugSection(y, d).map(([x, z], f) => {
    const yr = Math.sqrt(LUG_ROOT_R * LUG_ROOT_R - x * x);
    return y >= yr ? swept[i][f] : [sx * x, sy * yr, lugSection(yr, d)[f][1]];
  }));
  const middle = rows.map(row => row.reduce((s, p) => [s[0] + p[0] / row.length, s[1] + p[1] / row.length, s[2] + p[2] / row.length], [0, 0, 0]));

  const polished = [], satin = [];
  LUG_FACES.forEach((face, f) => {
    const a = f, b = (f + 1) % LUG_FACES.length;
    const pos = (i, j, out) => { const p = swept[i][j ? b : a]; out[0] = p[0]; out[1] = p[1]; out[2] = p[2]; };
    // The grain runs along the lug: U is the distance along it.
    const uv = (i, j, out) => { const p = rows[i][j ? b : a]; out[0] = p[1] / BRUSH_TILE; out[1] = p[face.across ?? 0] / BRUSH_TILE; };
    let g = gridGeo(rows.length, 2, pos, uv);
    // Turn the strip to face away from the middle of the lug.
    const i = rows.length >> 1, N = g.attributes.normal, p = rows[i][a], m = middle[i];
    if (N.getX(i * 2) * (p[0] - m[0]) + N.getY(i * 2) * (p[1] - m[1]) + N.getZ(i * 2) * (p[2] - m[2]) < 0) g = gridGeo(rows.length, 2, pos, uv, { flip: true });
    const P = g.attributes.position;
    rows.forEach((row, r) => { P.setXYZ(r * 2, ...row[a]); P.setXYZ(r * 2 + 1, ...row[b]); });
    (face.satin ? satin : polished).push(g);
  });

  // The flat of the tip, inside its rounded edges.
  const end = rows[rows.length - 1], m = middle[middle.length - 1];
  const P = [m, ...end], pos = [], nor = [], uv = [], idx = [];
  for (const p of P) { pos.push(p[0], p[1], p[2]); nor.push(0, sy, 0); uv.push(p[0] / BRUSH_TILE, p[2] / BRUSH_TILE); }
  for (let k = 0; k < end.length; k++) {
    const u = 1 + k, v = 1 + (k + 1) % end.length;
    // Seen from outside the tip the loop runs clockwise on one pair of lugs and anticlockwise on the other.
    if (sx * sy > 0) idx.push(0, u, v); else idx.push(0, v, u);
  }
  const cap = new THREE.BufferGeometry();
  cap.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  cap.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  cap.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  cap.setIndex(idx);
  satin.push(cap);
  return { polished: merge(polished), satin: merge(satin) };
}

function lugs(M) {
  const all = [];
  for (const sx of [1, -1]) for (const sy of [1, -1]) all.push(lug(sx, sy));
  return [
    part(merge(all.map(l => l.polished)), M.polished, 'lug tops and chamfers'),
    part(merge(all.map(l => l.satin)), M.brushed, 'lug flanks and inner faces'),
  ];
}

// The kit's glass only adds reflections, so against the pale page it cannot be seen. This gives glass a faint
// body: a grey-blue tint, normally blended, that is strongest where the surface turns away from the eye and
// nothing where it faces it, so the dial is not veiled from the front.
function glassBody(gain) {
  return new THREE.ShaderMaterial({
    name: 'glassBody',
    uniforms: { tint: { value: new THREE.Color(0x76838c) }, gain: { value: gain } },
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 tint; uniform float gain; varying vec3 vN; varying vec3 vV;
      void main() {
        float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        gl_FragColor = vec4(tint, gain * f * f * f);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  });
}

/**
 * The domed sapphire: its outside (the shallow dome and the arched edge down to the bezel) and its underside with
 * the inner wall down to the seat, as reflecting shells, and the outside again as the glass's faint body.
 */
function crystal(M) {
  const rs = D.glassShoulderR, w = D.glassR - rs;
  // The arch is stepped by angle, because at the bezel it stands upright; then the dome in to the centre.
  const outer = [[D.glassR - 0.01, D.bezelTop - 0.08]];
  const na = 28, nd = 10;
  for (let k = 0; k <= na; k++) { const r = rs + w * Math.cos((Math.PI / 2) * (k / na)); outer.push([r, glassOuter(r)]); }
  for (let k = 1; k < nd; k++) { const r = rs * (1 - k / nd); outer.push([r, glassOuter(r)]); }
  outer.push([0.2, glassOuter(0.2)], [0, glassOuter(0)]);
  const shell = lathe([outer], { segs: SEGS });

  // The underside, from the centre out: the dome, a rounded corner, and the wall that slopes down to the seat.
  const inner = [[0, glassInner(0)], [0.2, glassInner(0.2)]];
  const rc = 18.0, r0 = rc - 0.45, ni = 14;
  for (let k = 1; k <= ni; k++) { const r = r0 * (k / ni); inner.push([r, glassInner(r)]); }
  const foot = [D.flangeR1 + 0.03, D.seatZ + 0.02], corner = [rc, glassInner(rc)];
  const wl = Math.hypot(foot[0] - corner[0], foot[1] - corner[1]);
  const p1 = [corner[0] + (foot[0] - corner[0]) * (0.45 / wl), corner[1] + (foot[1] - corner[1]) * (0.45 / wl)];
  const p0 = [r0, glassInner(r0)];
  for (let k = 1; k <= 10; k++) {
    const t = k / 10, u = 1 - t;
    inner.push([u * u * p0[0] + 2 * u * t * corner[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * corner[1] + t * t * p1[1]]);
  }
  inner.push(...line(p1, foot, 4));
  const under = lathe([inner], { segs: SEGS / 2 });

  const g = new THREE.Group();
  g.name = 'crystal';
  const opt = { cast: false, receive: false };
  const a = part(shell, M.crystal, 'crystal', opt);
  const b = part(under, M.crystalInner, 'crystal underside', opt);
  const e = part(shell, glassBody(GLASS.body), 'crystal body', opt);
  a.renderOrder = 20; b.renderOrder = 19; e.renderOrder = 18;
  g.add(a, b, e);
  return g;
}

// This watch's sapphire (M is this build's own copy of the kit's materials). A domed crystal always has some part
// that mirrors a lamp, so it returns a little less than the kit's glass at a glancing angle (`edge`), and its
// underside `inner` of that. `body` is the strength of the glass's own tint where it turns away from the eye.
const GLASS = { edge: 0.09, inner: 0.4, body: 0.5 };
function tuneGlass(M) {
  M.crystal.specularIntensity = GLASS.edge;
  M.crystalInner.specularIntensity = GLASS.edge * GLASS.inner;
}

/** A word set round a circle of radius r about the origin, centred on clock angle `deg`; narrow capitals. */
function arcWord(x, str, r, deg, cap, { squeeze = 0.75, track = 0.05, inward = false } = {}) {
  const px = 100;
  x.font = `700 ${(cap / 0.7) * px}px Jost`;
  x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  const widths = [...str].map(ch => x.measureText(ch).width / px * squeeze);
  const total = widths.reduce((s, v) => s + v, 0) + track * (widths.length - 1), dir = inward ? -1 : 1;
  let at = -total / 2;
  [...str].forEach((ch, i) => {
    const a = (deg + dir * ((at + widths[i] / 2) / r) / DEG) * DEG;
    x.save();
    x.translate(r * Math.sin(a), r * Math.cos(a));
    x.rotate(-a + (inward ? Math.PI : 0));
    x.scale(squeeze / px, -1 / px);
    x.fillText(ch, 0, (cap / 2) * px);
    x.restore();
    at += widths[i] + track;
  });
}

/** The letters IWC as serif capitals `h` tall, centred on the origin: thick and thin strokes with slab serifs. */
function drawIWC(x, h) {
  const top = h / 2, bot = -h / 2, serif = 0.055, thick = 0.14, thin = 0.06;
  const poly = (pts) => { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); x.fill(); };
  const slab = (cx, y, wd) => poly([[cx - wd / 2, y], [cx + wd / 2, y], [cx + wd / 2, y + serif], [cx - wd / 2, y + serif]]);
  const stroke = (xt, xb, t) => poly([[xt - t / 2, top], [xt + t / 2, top], [xb + t / 2, bot], [xb - t / 2, bot]]);
  // I
  const ix = -0.74;
  stroke(ix, ix, thick); slab(ix, top - serif, 0.34); slab(ix, bot, 0.34);
  // W: four strokes, the first and third thick
  const w0 = -0.5, ww = 0.82;
  stroke(w0 + 0.06 * ww, w0 + 0.3 * ww, thick); stroke(w0 + 0.52 * ww, w0 + 0.3 * ww, thin);
  stroke(w0 + 0.5 * ww, w0 + 0.74 * ww, thick); stroke(w0 + 0.96 * ww, w0 + 0.74 * ww, thin);
  slab(w0 + 0.06 * ww, top - serif, 0.3); slab(w0 + 0.5 * ww, top - serif, 0.26); slab(w0 + 0.96 * ww, top - serif, 0.24);
  // C: a crescent open to the right, thick at its back, with an upright serif on its upper end
  const cx = 0.66, ro = h / 2 + 0.015, open = 40 * DEG, pts = [];
  for (let k = 0; k <= 48; k++) { const t = open + (TAU - 2 * open) * (k / 48); pts.push([cx + ro * Math.cos(t), ro * Math.sin(t)]); }
  for (let k = 48; k >= 0; k--) { const t = open + (TAU - 2 * open) * (k / 48); pts.push([cx + 0.045 + (ro - 0.115) * Math.cos(t), (ro - 0.05) * Math.sin(t)]); }
  poly(pts);
  const ex = cx + ro * Math.cos(open), ey = ro * Math.sin(open);
  poly([[ex - 0.06, ey + 0.03], [ex, ey + 0.03], [ex, ey - 0.15], [ex - 0.03, ey - 0.15]]);
}

/**
 * The crown's emblem as maps for its sunk field: PROBUS and SCAFUSIA round a pointed oval that holds IWC, all
 * standing in relief. Drawn white on black as a height, softened so that the relief has sloped sides, and turned
 * into a normal map and a map of shading.
 */
function emblemMaps(M) {
  const S = EMBLEM_PX, half = CROWN_FIELD_R;
  // A canvas in millimetres from its centre, +Y up, kept in memory because its pixels are read back.
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.setTransform(S / (2 * half), 0, 0, -S / (2 * half), S / 2, S / 2);
  x.fillStyle = '#000';
  x.fillRect(-half, -half, 2 * half, 2 * half);
  x.fillStyle = x.strokeStyle = '#fff';
  x.rotate(EMBLEM_TURN * DEG);
  // The pointed oval: two arcs that meet at a point on each side, just inside the rim.
  const a = 1.9, b = 0.66, R = (a * a + b * b) / (2 * b), span = Math.asin(a / R);
  x.lineWidth = 0.1; x.lineJoin = 'miter';
  x.beginPath();
  for (let k = 0; k <= 60; k++) { const t = -span + 2 * span * (k / 60); x.lineTo(R * Math.sin(t), R * Math.cos(t) - (R - b)); }
  for (let k = 0; k <= 60; k++) { const t = span - 2 * span * (k / 60); x.lineTo(R * Math.sin(t), (R - b) - R * Math.cos(t)); }
  x.closePath();
  x.stroke();
  arcWord(x, 'PROBUS', 1.4, 0, 0.5);
  arcWord(x, 'SCAFUSIA', 1.4, 180, 0.5, { squeeze: 0.7, inward: true });
  drawIWC(x, 0.68);

  // Height, 0 to 1, with row 0 at the bottom; softened by two passes of a box blur each way.
  const src = x.getImageData(0, 0, S, S).data;
  let h = new Float32Array(S * S), tmp = new Float32Array(S * S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) h[j * S + i] = src[((S - 1 - j) * S + i) * 4] / 255;
  const rad = 5, win = 2 * rad + 1;
  const across = (from, to) => {
    for (let o = 0; o < S * S; o += S) {
      let sum = 0;
      for (let k = -rad; k <= rad; k++) sum += from[o + Math.min(S - 1, Math.max(0, k))];
      for (let k = 0; k < S; k++) {
        to[o + k] = sum / win;
        sum += from[o + Math.min(S - 1, k + rad + 1)] - from[o + Math.max(0, k - rad)];
      }
    }
  };
  // down the columns a row at a time, every column's sum kept: the same sums in the same order, far kinder to memory
  const sums = new Float64Array(S);
  const down = (from, to) => {
    sums.fill(0);
    for (let k = -rad; k <= rad; k++) {
      const o = Math.min(S - 1, Math.max(0, k)) * S;
      for (let i = 0; i < S; i++) sums[i] += from[o + i];
    }
    for (let k = 0; k < S; k++) {
      const me = k * S, next = Math.min(S - 1, k + rad + 1) * S, last = Math.max(0, k - rad) * S;
      for (let i = 0; i < S; i++) {
        const sum = sums[i];
        to[me + i] = sum / win;
        sums[i] = sum + (from[next + i] - from[last + i]);
      }
    }
  };
  for (let pass = 0; pass < 2; pass++) { across(h, tmp); down(tmp, h); }

  const nrm = new Uint8Array(S * S * 4), shade = new Uint8Array(S * S * 4);
  const slope = CROWN_RELIEF * 0.55 * S / (2 * half);   // height differences between pixels, as slopes
  const H = (i, j) => h[Math.min(S - 1, Math.max(0, j)) * S + Math.min(S - 1, Math.max(0, i))];
  for (let j = 0; j < S; j++) {
    for (let i = 0; i < S; i++) {
      const dx = (H(i + 1, j) - H(i - 1, j)) * 0.5 * slope, dy = (H(i, j + 1) - H(i, j - 1)) * 0.5 * slope;
      const l = Math.hypot(dx, dy, 1), k = (j * S + i) * 4, v = h[j * S + i];
      nrm[k] = (-dx / l * 0.5 + 0.5) * 255; nrm[k + 1] = (-dy / l * 0.5 + 0.5) * 255; nrm[k + 2] = (1 / l * 0.5 + 0.5) * 255; nrm[k + 3] = 255;
      // The sunk ground is in shade; the raised lettering is as bright as the rim.
      shade[k] = shade[k + 1] = shade[k + 2] = (EMBLEM_GROUND + (1 - EMBLEM_GROUND) * v) * 255; shade[k + 3] = 255;
    }
  }
  c.width = c.height = 1;
  const tex = (data) => {
    const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.anisotropy = M.maxAniso;
    t.needsUpdate = true;
    return t;
  };
  return { normal: tex(nrm), shade: tex(shade) };
}

// How far a point round the crown is from a tooth's tip (0) towards the valley (1): rounded at both.
function toothCut(phi) {
  const t = Math.abs(((phi * D.crownTeeth / TAU) % 1 + 1) % 1 * 2 - 1);   // 1 at a tip, 0 in a valley
  const v = 1 - t;
  return 0.45 * v + 0.55 * v * v * (3 - 2 * v);
}

/** Crown: built along +Z from the wheel's inner face, then laid along +X with its end face reading upright. */
function crown(M) {
  const R = D.crownR, L = D.crownX1 - D.crownX0, valley = R - CROWN_DEPTH;
  // The wheel's outline without its teeth: a chamfer at the case end, the straight run, and a rounded shoulder in to
  // the end face's rim. The teeth are cut into it, so they die away where the outline is inside the valleys.
  const run = [[valley - 0.1, 0], ...line([valley - 0.1, 0], [R, 0.5], 6), ...line([R, 0.5], [R, L - 0.8], 6)];
  run.push(...sweep(CROWN_RIM_R, L - 0.8, R - CROWN_RIM_R, 0.8, 0, Math.PI / 2, 14));
  const wheel = lathe([run], {
    segs: D.crownTeeth * 20,
    mod: (r, z, phi) => [Math.min(r, R - CROWN_DEPTH * toothCut(phi)), z],
    shade: (r, z, phi) => 1 - 0.45 * toothCut(phi) * clamp01((r - valley) / CROWN_DEPTH),
  });
  const zf = L - CROWN_RELIEF;
  const plain = lathe([
    [[CROWN_NECK_R, -1.3], [CROWN_NECK_R, 0.02]],
    [[CROWN_NECK_R - 0.05, 0], [valley - 0.1, 0]],
    // The end face's raised rim: its flat top and the wall down to the sunk field.
    [[CROWN_RIM_R, L], [CROWN_FIELD_R + 0.07, L]],
    [[CROWN_FIELD_R + 0.07, L], [CROWN_FIELD_R - 0.01, zf - 0.01]],
  ], { segs: 144 });
  const field = planarUV(lathe([[[CROWN_FIELD_R, zf], [CROWN_FIELD_R * 0.6, zf], [0.2, zf], [0, zf]]], { segs: 96 }), CROWN_FIELD_R);
  const maps = emblemMaps(M);
  const relief = M.polished.clone();
  relief.name = 'crownEmblem';
  relief.normalMap = maps.normal;
  relief.normalScale = new THREE.Vector2(1, 1);
  relief.map = maps.shade;
  relief.roughness = 0.3;

  const g = new THREE.Group();
  g.name = 'crown';
  g.add(part(wheel, M.polishedAO, 'crown teeth'), part(plain, M.polished, 'crown neck and rim'), part(field, relief, 'crown emblem'));
  // The crown's own x, y, z lie along the watch's y, z, x: seen from 3 o'clock with the dial up, the emblem is upright.
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)));
  g.position.set(D.crownX0, 0, D.crownZ);
  return g;
}

/**
 * A pusher on the radial axis `deg` from 3 o'clock. Its own +Z points outward and z is the distance from the watch's
 * axis. The collar is fixed to the caseband; the stem and the mushroom cap travel.
 */
function pusher(M, deg, name) {
  const a = deg * DEG, sr = D.pusherStemR, cr = D.pusherCapR, z0 = D.pusherCap0, z1 = D.pusherCap1;
  const collar = lathe([
    [[COLLAR_R, D.bandR - 1], ...line([COLLAR_R, D.bandR - 1], [COLLAR_R, COLLAR_TOP - 0.1], 3), [COLLAR_R - 0.1, COLLAR_TOP]],
    [[COLLAR_R - 0.1, COLLAR_TOP], [sr - 0.05, COLLAR_TOP]],
  ], { segs: 96 });

  // Stem and cap, one smooth outline: the stem, a fillet into the cap's flat underside, a rounded lower edge, the
  // cap's side, a rounded upper edge, and the gently domed face.
  const fil = 0.2, low = 0.3, edge = 0.5, turn = 80 * DEG;
  const rEdge = cr - edge + edge * Math.cos(turn), k = (Math.cos(turn) / Math.sin(turn)) / (2 * rEdge);
  const sideTop = z1 - k * rEdge * rEdge - edge * Math.sin(turn);
  const run = [[sr, STEM_IN], ...line([sr, STEM_IN], [sr, z0 - fil], 4)];
  run.push(...sweep(sr + fil, z0 - fil, fil, fil, Math.PI, Math.PI / 2, 8));
  run.push(...line([sr + fil, z0], [cr - low, z0], 4));
  run.push(...sweep(cr - low, z0 + low, low, low, -Math.PI / 2, 0, 10));
  run.push(...line([cr, z0 + low], [cr, sideTop], 4));
  run.push(...sweep(cr - edge, sideTop, edge, edge, 0, turn, 14));
  for (let i = 1; i <= 10; i++) { const r = rEdge * (1 - i / 11); run.push([r, z1 - k * r * r]); }
  run.push([0, z1]);
  const cap = lathe([run], { segs: 96 });

  const g = new THREE.Group();
  g.name = name;
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(
    new THREE.Vector3(-Math.sin(a), Math.cos(a), 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(Math.cos(a), Math.sin(a), 0)));
  g.position.set(0, 0, D.pusherZ);
  const moving = new THREE.Group();
  moving.name = `${name} cap and stem`;
  // An unseen, fatter cylinder round the cap, so that the pusher is easy to press.
  const reach = z1 + HIT_MARGIN - D.bandR;
  const hitGeo = new THREE.CylinderGeometry(cr + HIT_MARGIN, cr + HIT_MARGIN, reach, 24).rotateX(Math.PI / 2).translate(0, 0, D.bandR + reach / 2);
  const hit = part(hitGeo, new THREE.MeshBasicMaterial({ visible: false }), `${name} press area`, { cast: false, receive: false });
  moving.add(part(cap, M.polished, `${name} cap`), hit);
  g.add(part(collar, M.polished, `${name} collar`), moving);
  g.userData.moving = moving;
  return g;
}

/** Checks of this part's own seams; each failure is a line in the report. */
function check(report, group) {
  const bad = (text) => report.warnings.push(`case: ${text}`);
  if (COLLAR_TOP > D.pusherCap0 - D.pusherTravel - 0.02) bad('a pressed pusher cap would run into its collar');
  if (STEM_IN > D.bandR - D.pusherTravel - 0.3) bad('a pusher stem is too short to stay inside the caseband');
  if (Math.abs(glassOuter(D.glassR) - D.bezelTop) > 0.02) bad('the crystal does not come out of the bezel at its top edge');
  if (glassInner(18) - D.seatZ < 0.3) bad('the crystal\'s underside is below its seat');
  if (LUG_ROOT_R > D.grooveR - 0.2 || LUG_ROOT_R < D.backR + 0.2) bad('the lugs do not start inside the caseband\'s wall');
  if (Math.abs((D.bandTop + D.bezelZ0) / 2 - 6.75) > 0.01) bad('the groove\'s deepest point is not at z 6.75');
  if (lugTop(14.2) > D.bandTop) bad('a lug top stands above the caseband where it leaves it');
  let triangles = 0;
  group.traverse((o) => { if (o.isMesh && o.material.visible !== false) triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  report.case = { triangles: Math.round(triangles) };
  if (triangles > 180000) bad(`${Math.round(triangles)} triangles, over the 180000 budget`);
}

export async function buildCase({ M, report }) {
  const group = new THREE.Group();
  group.name = 'head';
  await document.fonts.load('700 40px Jost');   // the weight the crown's lettering is drawn in
  tuneGlass(M);
  const start = pusher(M, D.pusherDeg, 'start pusher'), reset = pusher(M, -D.pusherDeg, 'reset pusher');
  group.add(...body(M), ...lugs(M), crown(M), crystal(M), start, reset);
  check(report, group);
  return { group, pushers: { start, reset } };
}
