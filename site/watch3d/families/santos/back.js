// The Santos's closed back: a square plate whose border rises evenly to a panel, eight screws, the engraving, and beside it the two
// gray bars that let go of the band (QuickSwitch). The large's back is hollowed along its length, the medium's is straight: size.js.
//
// Built facing +Z in a group turned half a turn about the 12-6 line: here +X is on the right as you look at the back with 12 up, and a
// height h is -z on the watch.
// The lettering is a painted map laid on the panel: how much of the plain metal each cut covers, and the slopes of its walls.
// [M] maker, [R] read off a picture, [E] estimate.
import * as THREE from '../../vendor/three.module.js';
import { BRUSH_TILE } from '../../kit/geo.js';
import { mmCanvas, letters } from '../../kit/type.js';
import { roundRect } from './size.js';
import { SCRIPT, trace } from './lettering.js';
import { Skin, sheet, screw, stand, slope, groupOf, freeing } from './case.js';

export default function (size) {
  const { D, own } = size;
  const edge = (y) => -size.backEdge(y), panel = (y) => -size.backFlat(y), below = (y) => -size.under(y);
  const END = D.bezel[D.bezel.length - 1][1] - 0.18;   // the body's end between the lugs, as in case.js
  const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // NOT IN DIMS: [R] slots of the screws, degrees counterclockwise seen from behind, off WSSA0039-06: clockwise from the one left of 12
  const TURNED = [-70, -25, 33, 65, -68, -15, 25, -42];
  // NOT IN DIMS: [R] the QuickSwitch bar, alike in both sizes: half its length, half its width, half the width of its middle, its distance from the 3-9 line
  const BAR = { x: 7.78, w: 0.85, mid: 4.1, y: 1.9 * D.lugX + 0.08 };

  // ---- the engraving. Places read off WSSA0039-06 (large), mm from the plate's middle; the medium's (WSSA0029-06) are the same less 2%
  const K = 0.8 + 0.2 * D.backPanelX / 12.9, CAP = 1.11, HALF = 10.7, PX = 2048;   // [R]
  // [M] the last line by metal: the case's metal and the watch's number. Read off WSSA0018-07, WGSA0029-07, WSSA0089-05 (large), WSSA0029-06, WGSA0030-05 (medium)
  const NUMBER = own('back', 'NUMBER', D.backHollowR ? { steel: '4072', gold: '4071', titanium: '4683' } : { steel: '4075', gold: '4073', titanium: '' });
  const SANS = "Arial, 'Liberation Sans', Helvetica, Roboto, sans-serif";
  /** One word between two places on a line. */
  const word = (x, text, a, b, y, cap = CAP) => { x.save(); x.translate((a + b) / 2, y); letters(x, text, cap, { weight: 400, family: SANS, fit: b - a }); x.restore(); };
  /** 000000XX in the wide round figures of the serial number. */
  function serial(x, a, b, y, hash = false) {
    const n = 8, p = (b - a) / n, w = p * 0.92, t = 0.16;
    x.save(); x.lineWidth = t; x.lineCap = 'butt';
    for (let i = 0; i < n; i++) {
      const c = a + p * (i + 0.5); x.beginPath();
      if (i >= 6 && hash) for (const s of [1, -1]) {   // the titanium watch is pictured with 000000##
        x.moveTo(c + s * 0.18 - 0.12, y - CAP / 2); x.lineTo(c + s * 0.18 + 0.12, y + CAP / 2); x.moveTo(c - w / 2, y + s * 0.19); x.lineTo(c + w / 2, y + s * 0.19);
      } else if (i < 6) x.ellipse(c, y, (w - t) / 2, (CAP - t) / 2, 0, 0, 2 * Math.PI);
      else for (const s of [1, -1]) { x.moveTo(c - w / 2, y - s * CAP / 2); x.lineTo(c + w / 2, y + s * CAP / 2); }
      x.stroke();
    }
    x.restore();
  }
  /** The three marks struck in gold: a head in an oval, the scales in their cartouche, a six-sided maker's mark. Too small in the pictures to read further. */
  function hallmarks(x, y) {
    x.save(); x.lineWidth = 0.1;
    const dots = (list) => { for (const [a, b, r] of list) { x.beginPath(); x.arc(a, y + b, r, 0, 2 * Math.PI); x.fill(); } };
    x.beginPath(); x.ellipse(-7.6, y, 0.6, 0.78, 0, 0, 2 * Math.PI); x.stroke(); x.beginPath(); x.ellipse(-7.6, y, 0.3, 0.45, 0, 0, 2 * Math.PI); x.stroke(); dots([[-7.5, 0.1, 0.16]]);
    x.beginPath(); x.ellipse(-0.65, y + 0.32, 0.62, 0.38, 0, 0, 2 * Math.PI); x.stroke(); x.beginPath(); x.ellipse(-0.65, y - 0.32, 0.62, 0.38, 0, 0, 2 * Math.PI); x.stroke(); dots([[-0.95, 0.3, 0.12], [-0.35, 0.3, 0.12], [-0.65, -0.32, 0.14]]);
    x.beginPath(); for (let i = 0; i <= 6; i++) { const a = Math.PI / 3 * i + Math.PI / 6; x[i ? 'lineTo' : 'moveTo'](1.5 + 0.6 * Math.cos(a), y + 0.72 * Math.sin(a)); } x.stroke(); dots([[1.5, 0.12, 0.17], [1.5, -0.25, 0.1]]);
    x.restore();
  }
  /** The cuts as two maps. floor: how much the floor of a cut hides the metal: little in pale steel, all of it in the black [R]. */
  function engraving(M, metal, floor) {
    const gold = metal === 'yellow' || metal === 'rose', titanium = metal === 'titanium';
    const { c, x } = mmCanvas(PX, HALF); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, PX, PX); x.restore();
    x.fillStyle = x.strokeStyle = '#fff'; x.scale(K, K);
    x.beginPath(); trace(x, SCRIPT, 14.5, 0, 7.68); x.fill('evenodd');
    word(x, 'SWISS MADE', -4.6, 4.57, -2.06);
    word(x, 'AUTOMATIC', -9.97, -1.56, -4.2); serial(x, 0.13, 9.94, -4.2, titanium);
    word(x, 'WATER RESISTANT', -9.97, 3.65, -6.35); word(x, '100m', 6.35, 9.97, -6.35);
    if (gold) { hallmarks(x, -8.5); word(x, 'Au 750', -6.2, -2.1, -8.5, 0.98); word(x, NUMBER.gold, 5.7, 9.1, -8.5); }
    else if (titanium) { word(x, 'TITANIUM', -6.04, 0.5, -8.5); if (NUMBER.titanium) word(x, NUMBER.titanium, 2.8, 5.9, -8.5); }
    else { word(x, 'STAINLESS STEEL', -8.95, 3.78, -8.5); word(x, NUMBER.steel, 5.4, 8.67, -8.5); }

    const src = x.getImageData(0, 0, PX, PX).data, W = PX, k = PX / 2 / HALF, m = new Float32Array(W * W), s = new Float32Array(W * W);
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) m[(W - 1 - j) * W + i] = src[(j * W + i) * 4] / 255;   // row 0 is the lowest
    for (let n = 0; n < 2; n++) {   // the walls lean: two passes over nine neighbors
      for (let j = 0; j < W; j++) for (let i = 1; i < W - 1; i++) { const q = j * W + i; s[q] = (m[q - 1] + m[q] + m[q + 1]) / 3; }
      for (let q = W; q < W * W - W; q++) m[q] = (s[q - W] + s[q] + s[q + W]) / 3;
    }
    const DEPTH = 0.05, col = new Uint8Array(W * W * 4), nrm = new Uint8Array(W * W * 4);   // [E]
    for (let q = 0; q < W * W; q++) { nrm[q * 4] = nrm[q * 4 + 1] = 128; nrm[q * 4 + 2] = nrm[q * 4 + 3] = 255; col[q * 4] = col[q * 4 + 1] = col[q * 4 + 2] = 255; }
    for (let j = 1; j < W - 1; j++) for (let i = 1; i < W - 1; i++) {
      const q = j * W + i, v = m[q], du = (m[q + 1] - m[q - 1]) * 0.5 * k, dv = (m[q + W] - m[q - W]) * 0.5 * k;
      if (!v && !du && !dv) continue;
      const nx = DEPTH * du, ny = DEPTH * dv, l = Math.hypot(nx, ny, 1), e = q * 4, wall = Math.min(1, Math.hypot(du, dv) * 0.06);
      nrm[e] = (nx / l * 0.5 + 0.5) * 255; nrm[e + 1] = (ny / l * 0.5 + 0.5) * 255; nrm[e + 2] = (1 / l * 0.5 + 0.5) * 255;
      col[e + 3] = 255 * Math.max(0.8 * wall, floor * v);
    }
    c.width = c.height = 1;
    const tex = (data, srgb) => { const t = new THREE.DataTexture(data, W, W, THREE.RGBAFormat); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = M.maxAniso || 8; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; return t; };
    return { map: tex(col, true), normalMap: tex(nrm, false) };
  }

  function buildBack({ M, metals, model, report }) {
    const satin = new Skin(), bright = new Skin(), dark = new Skin(), heads = new Skin(), slots = new Skin(), bars = new Skin(), sign = new Skin(), S = metals.of(model.metal), bad = [];
    const SEG = 20, SIDE = 40, A = roundRect(D.backX, D.backY, D.backR, SEG, SIDE), B = roundRect(D.backPanelX, D.backPanelY, D.backPanelR, SEG, SIDE), n = A.length, at = (l, i) => l[((i % n) + n) % n];
    const out = A.map((_, i) => { const a = at(A, i - 1), b = at(A, i + 1), t = unit([b[0] - a[0], b[1] - a[1]]); return [t[1], -t[0]]; });
    const CH = 0.1, SOFT = 0.07;   // [E] the plate's polished edge; the part of the border that rounds into the panel
    /** The border: t from the plate's edge (0) to the panel (1). */
    const rim = (i, t) => {
      const a = at(A, i), o = at(out, i), p = [a[0] - o[0] * CH, a[1] - o[1] * CH], b = at(B, i), x = p[0] + (b[0] - p[0]) * t, y = p[1] + (b[1] - p[1]) * t;
      const u = Math.max(0, t - 1 + SOFT) / SOFT, w = t - SOFT * u * u / 2, full = 1 - SOFT / 2;   // even rise, easing off into the panel
      return [x, y, edge(y) + (panel(y) - edge(y)) * w / full];
    };
    const T = [0, 0.12, 0.25, 0.38, 0.5, 0.62, 0.74, 0.85, 1 - SOFT, 1 - SOFT * 0.66, 1 - SOFT * 0.33, 1];
    satin.grid(n + 1, T.length, (i, j) => {
      const t = T[j], a = rim(i - 1, t), b = rim(i + 1, t), c = rim(i, Math.max(0, t - 0.01)), d = rim(i, Math.min(1, t + 0.01)), v = unit(cross(b.map((q, k) => q - a[k]), d.map((q, k) => q - c[k])));
      return { p: rim(i, t), n: v[2] < 0 ? v.map((q) => -q) : v };
    });
    if (sheet(satin, B, [], panel) > 1e-3) bad.push('the back\'s panel has a hole');
    bright.grid(n + 1, 5, (i, j) => { const a = at(A, i), o = at(out, i), f = Math.PI / 8 * j, d = CH * (1 - Math.sin(f)), y = a[1] - o[1] * d; return { p: [a[0] - o[0] * d, y, edge(y) - CH * (1 - Math.cos(f))], n: [o[0] * Math.sin(f), o[1] * Math.sin(f), Math.cos(f)] }; });
    satin.grid(n + 1, 2, (i, j) => { const a = at(A, i), o = at(out, i), h = j ? Math.min(below(a[1]), edge(a[1]) - CH) - 0.3 : edge(a[1]) - CH; return { p: [...a, h], n: [...o, 0], u: [i * 0.5 / BRUSH_TILE, h / BRUSH_TILE] }; });
    dark.grid(n + 1, 2, (i, j) => { const a = at(A, i), o = at(out, i), d = j ? 0.08 : -0.05, y = a[1] + o[1] * d; return { p: [a[0] + o[0] * d, y, below(y) + 0.02], n: [0, 0, 1] }; });

    // the screws, square to the border they stand in
    const one = screw({ r: D.backScrewR, wide: 0.24, deep: 0.15, high: 0.06 }), ringed = new Skin(), m = 40;
    ringed.grid(m + 1, 2, (i, j) => { const a = 2 * Math.PI * i / m, r = D.backScrewR + (j ? 0.1 : -0.1); return { p: [r * Math.cos(a), r * Math.sin(a), 0.025], n: [0, 0, 1] }; });
    const [ax, ay] = D.backScrewA, [bx, by] = D.backScrewB, dHollow = slope(edge), rise = (y) => panel(y) - edge(y);
    [[-bx, by], [bx, by], [ax, ay], [ax, -ay], [bx, -by], [-bx, -by], [-ax, -ay], [-ax, ay]].forEach(([x, y], k) => {
      const side = Math.abs(x) > Math.abs(y), w = side ? D.backX - CH - D.backPanelX : D.backY - CH - D.backPanelY, t = (side ? D.backX - CH - Math.abs(x) : D.backY - CH - Math.abs(y)) / w, up = rise(y) / w / (1 - SOFT / 2);
      const nrm = [side ? Math.sign(x) * up : 0, -dHollow(y) + (side ? 0 : Math.sign(y) * up), 1], put = stand(x, y, edge(y) + rise(y) * t / (1 - SOFT / 2), nrm, TURNED[k]);
      heads.add(one.head, put); slots.add(one.slot, put); dark.add(ringed, put);
    });

    // the bars that let go of the band: a round-ended bar with a wider middle toward the case, sunk a little below the lugs' underside
    const { x: hx, w: hw, mid, y: yc } = BAR, foot = END + 0.15, r = hw, arc = (cx, cy, rr, a0, a1, k = 8) => Array.from({ length: k + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / k) * Math.PI / 180; return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)]; });
    const shape = [...arc(-mid + 0.2, foot + 0.2, 0.2, 180, 270, 4), ...arc(mid - 0.2, foot + 0.2, 0.2, 270, 360, 4), ...(yc - hw - foot > 0.05 ? [[mid, yc - hw]] : []), ...arc(hx - r, yc, r, 270, 450, 14), ...arc(-hx + r, yc, r, 90, 270, 14), ...(yc - hw - foot > 0.05 ? [[-mid, yc - hw]] : [])];
    const lie = slope(below)(yc), level = (y) => Math.min(below(yc) - 0.12 + lie * (Math.abs(y) - yc), panel(y) - 0.03);   // [E] a little under the lugs, never past the back
    for (const sy of [1, -1]) {
      const c = shape.map(([x, y]) => [x, sy * y]);
      if (sheet(bars, c, [], level) > 1e-3) bad.push('a bar of the back has a hole');
      sheet(bars, c, [], (y) => level(y) - 1.1, { up: -1 });
      shape.forEach(([x, y], i) => { const [u, v] = shape[(i + 1) % shape.length], t = unit([u - x, v - y]), N = [t[1], -t[0], 0]; bars.grid(2, 2, (a, b) => { const q = a ? [u, v] : [x, y]; return { p: [...q, level(q[1]) - (b ? 1.1 : 0)], n: N }; }, 1, sy); });
    }

    const gold = model.metal === 'yellow' || model.metal === 'rose', cut = engraving(M, model.metal, model.metal === 'black' ? 0.97 : gold ? 0.6 : 0.42), black = model.metal === 'black';
    const like = (m) => Object.assign(m.clone(), { onBeforeCompile: m.onBeforeCompile, customProgramCacheKey: m.customProgramCacheKey });   // clone() leaves these behind
    // the coated back is a lighter gray than the front, with its cuts all but black [R, WSSA0039-06]; the metal's least light would fill them
    const ink = black ? new THREE.MeshStandardMaterial({ color: 0x030303, metalness: 0, roughness: 0.8 }) : like(S.engraved), plate = like(S.satin);
    if (black) plate.color.multiplyScalar(2.6);
    Object.assign(ink, { map: cut.map, normalMap: cut.normalMap, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const h = HALF - 0.05; sheet(sign, [[-h, -h], [h, -h], [h, h], [-h, h]], [], (y) => panel(y) + 0.008, { uv: (x, y) => [x / 2 / HALF + 0.5, y / 2 / HALF + 0.5] });
    const gray = new THREE.MeshStandardMaterial({ color: 0x737577, metalness: 0.55, roughness: 0.5 });   // [R]
    if (report?.warnings) report.warnings.push(...bad);

    const lettering = sign.mesh('back engraving', ink, false); lettering.renderOrder = 1;
    const group = groupOf('back', satin.mesh('back plate', plate), ...(S.polished === S.screw ? [heads.add(bright, new THREE.Matrix4()).mesh('back screws and edge', S.screw)] : [bright.mesh('back plate edge', S.polished), heads.mesh('back screws', S.screw)]), slots.mesh('back screw slots', S.slot), dark.mesh('back gaps', M.dark), bars.mesh('QuickSwitch bars', gray), lettering);
    group.rotation.y = Math.PI;
    return freeing(group, [ink, plate, gray, cut.map, cut.normalMap]);
  }
  return { buildBack };
}
