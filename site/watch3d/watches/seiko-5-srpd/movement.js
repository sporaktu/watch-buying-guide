// Calibre 4R36 behind the glass: main plate, barrel and ratchet wheel, train bridge, winding bridge, balance, rotor.
// Built as looked at from the back, 12 up, facing +Z; back.js turns it round. Every outline and height is in movement-shapes.js.
// Seiko's own finishing for this calibre is plain: straight-brushed bridges with bright edges, matt nickel under them, a brushed
// rotor with a turned heavy rim. No stripes and no gilding.
import * as THREE from '../../vendor/three.module.js';
import { DEG, TAU, lathe, merge } from '../../kit/geo.js';
import { makeFinishes, plate, domed, gearOutline, jewel, hairspring, beat, rotorSwing } from '../../kit/finishes.js';
import { arcLetters, mmCanvas, onCircle } from '../../kit/type.js';
import * as S from './movement-shapes.js';
import { ROTOR_WORD, FIVE } from './back-glyphs.js';

const { Z, ring, trace } = S;
const SWING = 2.3;                       // how far the balance swings to each side, radians [estimated: about 260 degrees in all]
const UP = 66 * DEG;                     // the way the bridges are brushed: the lines in both pictures lean 24 degrees from upright

/** Keep a flat plate that faces the room's big soft light from bleaching: the light it mirrors is eased toward `top`, never past it,
 *  and a lamp's own image is held to a soft sheen. */
export function quiet(m, gain = 1.5, top = 0.95) {
  const g = gain.toFixed(3), t = top.toFixed(3), make = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = (shader, renderer) => {
    make.call(m, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 q = reflectedLight.indirectSpecular * ${g}; reflectedLight.indirectSpecular = q / (1.0 + max(q.r, max(q.g, q.b)) / ${t});
        vec3 d = reflectedLight.directSpecular; reflectedLight.directSpecular = d / (1.0 + max(d.r, max(d.g, d.b)) / 0.22); }`);
  };
  m.customProgramCacheKey = () => `${key.call(m)}-quiet-${g}-${t}`;
  return m;
}

/** Only what every mesh here shares: position, normal, uv, no index. */
function plain(g, at = null) {
  const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count;
  for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k);
  if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  if (at) { const c = new Float32Array(n * 2); for (let i = 0; i < n; i++) { c[2 * i] = at[0]; c[2 * i + 1] = at[1]; } q.setAttribute('finCentre', new THREE.BufferAttribute(c, 2)); }
  return q;
}
export function flat(loop, z, holes = []) {
  const s = new THREE.Shape(loop.map(p => new THREE.Vector2(p[0], p[1]))); for (const h of holes) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], p[1]))));
  const g = new THREE.ShapeGeometry(s, 1); g.translate(0, 0, z); return g;
}
const turned = (runs, at = [0, 0], segs = 48) => { const g = lathe(runs, { segs }); g.translate(at[0], at[1], 0); return g; };
const move = (g, at) => { g.translate(at[0], at[1], 0); return g; };
const polar = (at, deg, l) => [at[0] + l * Math.cos(deg * DEG), at[1] + l * Math.sin(deg * DEG)];
const bar = (a, b, w) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = -(b[1] - a[1]) / l * w / 2, y = (b[0] - a[0]) / l * w / 2; return [[a[0] - x, a[1] - y], [b[0] - x, b[1] - y], [b[0] + x, b[1] + y], [a[0] + x, a[1] + y]]; };

/** The broad bright edge of a bridge: a strip inside its outline whose slope falls away outward. `line` runs anticlockwise round the part. */
function slope(line, wide, z) {
  const p = []; for (let i = 0; i + 1 < line.length; i++) for (let k = 0; k < 6; k++) p.push([0, 1].map(c => line[i][c] + (line[i + 1][c] - line[i][c]) * k / 6)); p.push(line[line.length - 1]);
  const soft = p.map((q, i) => { let x = 0, y = 0, n = 0; const e = Math.min(5, i, p.length - 1 - i); for (let k = -e; k <= e; k++) { const o = p[i + k]; if (o) { x += o[0]; y += o[1]; n++; } } return [x / n, y / n]; });
  const row = soft.map((q, i) => {
    const a = soft[Math.max(0, i - 1)], b = soft[Math.min(soft.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
    const t = Math.min(1, Math.min(i, soft.length - 1 - i) / 9); return { q, n, w: wide * t * (2 - t) };
  });
  const P = [], N = [], STEP = 3, put = (r, k) => { const t = k / STEP, lean = (25 - 5 * t) * DEG; P.push(r.q[0] - r.n[0] * r.w * t, r.q[1] - r.n[1] * r.w * t, z); N.push(r.n[0] * Math.sin(lean), r.n[1] * Math.sin(lean), Math.cos(lean)); };
  for (let i = 0; i + 1 < row.length; i++) for (let k = 0; k < STEP; k++) for (const [r, s] of [[row[i], k], [row[i + 1], k], [row[i + 1], k + 1], [row[i], k], [row[i + 1], k + 1], [row[i], k + 1]]) put(r, s);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g;
}

/** Soft dark under what lies above, since no lamp in the scene throws a shadow in here: outlines blurred on a clear film. */
function dusk(loops, { size = 512, half = 14, blur = .5, dark = .5, holes = [] }) {
  const { c, x, k } = mmCanvas(size, half), far = size * 4;
  x.shadowColor = `rgba(8,8,10,${dark})`; x.shadowBlur = blur * k * 2; x.shadowOffsetX = far; x.fillStyle = '#000';
  x.setTransform(k, 0, 0, -k, size / 2 - far, size / 2);
  // the holes belong to the first outline
  for (const [i, l] of loops.entries()) { x.beginPath(); for (const part of i ? [l] : [l, ...holes]) { part.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); } x.fill('evenodd'); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * half, 2 * half), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false })); m.name = 'shade'; return m;
}

/** A capital J that stands on the line, as both prints have it; Jost's hangs below. Centred on the pen, `heavy` its stroke against its height. */
export function jay(x, r, deg, cap, heavy, inward = false) {
  onCircle(x, r, deg, () => {
    const w = cap * heavy, bow = cap * .25; x.lineWidth = w; x.lineCap = 'butt'; x.beginPath(); x.moveTo(bow, cap / 2); x.lineTo(bow, -cap / 2 + w / 2 + bow); x.arc(0, -cap / 2 + w / 2 + bow, bow, 0, -160 * DEG, true); x.stroke();
  }, inward);
}

/** What is printed on the rotor in small type; the word and the 5 are outlines. */
function rotorPrint(maxAniso, size) {
  const { c, x } = mmCanvas(size, 4.1); x.fillStyle = '#0d0d0f';
  const w = { weight: 600 }, mm = (deg, r) => deg * DEG * r, r = 3.46;
  arcLetters(x, 'TWENTY', r, -56, .5, { ...w, fit: mm(55, r) }); arcLetters(x, '-', r, -22.6, .5, w); arcLetters(x, 'FOUR', r, 3.8, .5, { ...w, fit: mm(38, r) }); arcLetters(x, 'EWELS', r, 61.5, .5, { ...w, fit: mm(46, r) });
  // Angles read off work/ww-back.jpg, which shows no full stop after CORP.
  const line = { weight: 500, inward: true };
  arcLetters(x, '4R36A SEIKO TIME CORP', 3.5, 196.2, .4, { ...line, fit: mm(113, 3.5) }); arcLetters(x, 'APAN', 3.5, 114.6, .4, { ...line, fit: mm(27, 3.5) });
  x.strokeStyle = '#0d0d0f'; jay(x, r, 33, .5, .17); jay(x, 3.5, 131.7, .4, .14, true); x.lineWidth = .045; x.beginPath(); x.arc(0, 0, 3.03, 0, TAU); x.stroke();
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = maxAniso;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 8.2), new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .6 })); m.name = 'rotor print'; return m;
}

export function buildMovement({ M, F, renderer = null, frozen = false }) {
  const group = new THREE.Group(); group.name = 'calibre 4R36';
  const K = makeFinishes(M), fine = { fine: .015, tone: .1, relief: .05, glare: .05 };
  const ruby = K.ruby.clone(); ruby.color.set(0x5c2768); ruby.emissive.set(0x431a4e); ruby.emissiveIntensity = .36;       // Seiko's jewels are purple
  const metal = (color, roughness, gain, top) => quiet(new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness }), gain, top);
  const mats = {
    bridge: quiet(K.brushed({ ...fine, color: 0xe6e4e0, angle: UP, roughness: .38, tone: .24, relief: .07, fine: .02 }), 1.55),
    base: metal(0xcdc8c0, .56, 1.45, .8), under: metal(0x4b443d, .6, 1), cool: metal(0xc3c8d0, .3, 1.35, .9),
    wheel: quiet(K.grain({ ...fine, color: 0xc9c9ca, roughness: .42, ownCentre: true, tone: .07 }), 1.4, .8),
    dark: quiet(K.grain({ ...fine, color: 0x6b6c72, roughness: .4, ownCentre: true, tone: .16 }), 1.2, .6),
    bright: metal(0xe2e4e7, .24, 1.45, 1), polished: M.polished, gap: M.gasket, ruby, gold: metal(0xe9cf8a, .26, 1.6, 1),
    rotor: quiet(K.brushed({ ...fine, color: 0xc6c7ca, angle: 90 * DEG, roughness: .42, tone: .09 }), 1.4, .72),
    rim: quiet(K.grain({ ...fine, color: 0xe6e5e3, roughness: .4, tone: .09 }), 1.6, 1),
    ink: F.print?.clone?.() ?? new THREE.MeshStandardMaterial({ roughness: .6 }),
  };
  mats.ink.color.set(0x0d0d0f);
  const own = Object.values(mats).filter(m => m !== M.polished && m !== M.gasket);
  const bins = new Map(), CENTRED = ['wheel', 'dark'];
  const put = (to, mat, g, at = [0, 0]) => { const k = `${to}|${mat}`; if (!bins.has(k)) bins.set(k, []); bins.get(k).push(plain(g, CENTRED.includes(mat) ? at : null)); };
  const part = (to, mat, p, at = [0, 0], edge = 'polished') => { put(to, mat, move(p.top, at), at); put(to, edge, move(p.edge, at), at); };
  // a slotted head: two halves with a fine rolled edge, a trace of a dome so that it is never one flat mirror; `z` is its foot
  const slot = (at, r, z, deg, head = 'bright', { half = r * .13, dome = .09, tall = .09 } = {}) => {
    const a = Math.asin(half / r) / DEG, turn = [deg, deg + 180];
    for (const t of turn) { const p = plate(S.sweep(r, a, 180 - a, 44), { z0: z - .16, z1: z + tall, bevel: .035 }); for (const g of [domed(p.top, [0, 0], r, dome), p.edge]) { g.rotateZ(t * DEG); put('still', head, move(g, at), at); } }
    put('still', 'gap', flat(ring(r * .985, at, 48), z - .04));
  };

  // ---- the plate, what is let into it, and what stands on it
  const { RATCHET: R, SECOND, THIRD, BALANCE: B } = S;
  put('still', 'gap', flat(ring(13.95, [0, 0], 96), Z.floor));
  part('still', 'base', plate(trace(S.PLATE), { holes: [...S.HOLES.map(([p, r]) => ring(r, p, 28)), ring(R.well, R.at, 96), ring(B.well + .1, B.lipAt, 72)], z0: -3.36, z1: Z.plate, bevel: .07, holeBevel: .05 }), [0, 0], 'cool');
  part('still', 'base', plate(trace(S.PAD), { z0: Z.plate - .1, z1: Z.pad, bevel: .04 }), [0, 0], 'cool'); part('still', 'base', plate(trace(S.LEFT_PAD), { z0: Z.plate - .1, z1: Z.pad, bevel: .04 }), [0, 0], 'cool');
  for (const [p, r, deg] of S.HALVES) put('still', 'base', flat(S.sweep(r + .02, deg - 90, deg + 90, 20, p), Z.plate - .7));
  for (const [p, r0, r1] of S.COLLARS) put('still', 'bright', turned([[[r1, Z.plate - .02], [r1 - .03, Z.plate + .05], [r0 + .06, Z.plate + .03], [r0, Z.plate - .05], [r0, Z.plate - .4]]], p, 36));
  put('still', 'gap', turned([[[S.PIN.r, -1.6], [S.PIN.r, -1.02], [S.PIN.r - .06, -.96], [.42, -.96], [.36, -1.06], [.01, -1.06]]], S.PIN.at, 36)); put('still', 'bright', turned([[[.27, -1.1], [.27, -1.0], [.22, -.96], [.01, -.95]]], S.PIN.at, 20));
  put('still', 'gold', turned([[[S.POST.r, Z.plate - .1], [S.POST.r, Z.post - .06], [S.POST.r - .06, Z.post], [.2, Z.post + .01], [.15, Z.post - .06], [.01, Z.post - .08]]], S.POST.at, 32));
  S.WIRES.forEach((w, i) => put('still', 'bright', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(w.map(([x, y]) => new THREE.Vector3(x, y, i ? -.85 : .9))), 14, .05, 6)));
  { const g = lathe([[[.3, S.STEM.from], [.3, 11.6]], [[.3, 11.6], [.46, 11.6]], [[.46, 11.6], [.46, 12.2]], [[.46, 12.2], [.3, 12.2]], [[.3, 12.2], [.3, S.STEM.to]]], { segs: 20 }); g.rotateX(-Math.PI / 2); g.rotateZ(S.STEM.deg * DEG - Math.PI / 2); g.translate(0, 0, -2.0); put('still', 'bright', g); }

  // ---- barrel, ratchet wheel, washer and screw
  part('still', 'wheel', plate(gearOutline(R.barrel, R.barrelTeeth, .24), { z0: Z.barrel - .4, z1: Z.barrel, bevel: .02, steps: 1 }), R.at, 'bright');
  put('still', 'wheel', turned([[[5.36, Z.barrel - .02], [5.36, .22], [5.3, .34], [5.12, .44], [4.8, Z.dome - .02], [3.9, Z.dome]]], R.at, 120), R.at);
  const teeth = (w, z, thick) => plate(gearOutline(w.r, w.teeth, w.depth), { z0: z - thick, z1: z, bevel: .03, steps: 1 });
  part('still', 'wheel', teeth(R, Z.ratchet, .26), R.at, 'bright');
  put('still', 'dark', turned([[[R.washer, Z.ratchet - .02], [R.washer, Z.washer - .05], [R.washer - .05, Z.washer]], [[R.washer - .05, Z.washer], [R.cone + .03, Z.washer]]], R.at, 72), R.at);
  put('still', 'polished', turned([[[R.cone + .04, Z.washer - .005], [R.cone, Z.washer + .015], [R.cone - .05, Z.washer - .01], [R.head + .03, Z.washer - .17], [R.head - .02, Z.washer - .18]]], R.at, 64));
  slot(R.at, R.head, Z.washer - .03, R.deg, 'dark', { half: .11 });
  part('still', 'wheel', teeth(SECOND, Z.second, .2), SECOND.at, 'bright');
  part('still', 'wheel', teeth(THIRD, Z.second - .1, .2), THIRD.at, 'bright'); part('still', 'cool', plate(ring(THIRD.hub, THIRD.at, 40), { z0: Z.second - .12, z1: Z.second - .03, bevel: .03 }), [0, 0], 'bright');
  put('still', 'bright', turned([[[.3, Z.second - .05], [.27, Z.second + .03], [.14, Z.second + .05], [.01, Z.second + .02]]], THIRD.at, 20));

  // ---- the bridges, straight-brushed, with their bright sloping edges
  part('still', 'bridge', plate(trace(S.TRAIN), { z0: .2, z1: Z.train, bevel: .07 })); part('still', 'bridge', plate(trace(S.TRAIN_LEFT), { z0: .2, z1: Z.train, bevel: .07 }));
  part('still', 'bridge', plate(trace(S.BRIDGE), { holes: [ring(S.BRIDGE_HOLE[1], S.BRIDGE_HOLE[0], 28)], z0: 1.06, z1: Z.bridge, bevel: .07, holeBevel: .05 }));
  for (const [l, w, z] of [[S.TRAIN_RIM, .5, Z.train], [S.LEFT_RIM, .6, Z.train], [S.BRIDGE_RIM, .5, Z.bridge], [S.BRIDGE_FOOT, .5, Z.bridge]]) put('still', 'bright', slope(l, w, z + .012));
  for (const [p, r, deg, on] of S.SCREWS) { put('still', 'gap', flat(ring(r + .06, p, 40), Z[on] + .024)); slot(p, r, Z[on] + .03, deg); }
  for (const [p, r] of S.PLUGS) { put('still', 'gap', flat(ring(r + .03, p, 32), Z.train + .012)); put('still', 'cool', flat(ring(r, p, 32), Z.train + .03)); }
  const stone = (at, r, z, o) => { const j = jewel(at, r, z, o); put('still', 'ruby', j.stone); if (j.pivot) put('still', 'polished', j.pivot); if (j.chaton) put('still', 'polished', j.chaton); };
  put('still', 'gap', flat(ring(SECOND.jewel + .04, SECOND.at, 28), Z.bridge + .012)); stone(SECOND.at, SECOND.jewel, Z.bridge + .1, { segs: 28 });
  put('still', 'polished', turned([[[.15, Z.bridge], [.13, Z.bridge + .1], [.01, Z.bridge + .14]]], SECOND.at, 16));

  // ---- the balance: its well, wheel, spring, cock and regulator
  const c = B.at;
  put('still', 'under', flat(ring(B.well + .1, B.lipAt, 48), -2.2));
  put('still', 'cool', turned([[[B.lip, Z.plate - .05], [B.lip, Z.lip - .08], [B.lip - .06, Z.lip], [B.well + .08, Z.lip], [B.well, Z.lip - .07], [B.well - .02, Z.lip - .5], [B.well - .02, -2.3]]], B.lipAt, 96));
  part('still', 'base', plate(trace(S.COCK), { z0: .34, z1: Z.cock, bevel: .08 })); part('still', 'base', plate(trace(S.COCK_ARM), { z0: .4, z1: Z.cock - .06, bevel: .08 }));
  put('still', 'gap', flat(ring(B.bore + .02, c, 48), Z.cock + .012));
  part('still', 'base', plate(ring(B.disc, c, 56), { z0: Z.cock - .05, z1: Z.cock + .16, bevel: .05 }));
  for (const [a, b, w] of [[196, 236, .09], [318, 338, .09], [60, 84, .07]]) put('still', 'gap', flat([...S.sweep(1.18 + w, a, b, 10, c), ...S.sweep(1.18, b, a, 10, c)], Z.cock + .175));
  const reg = S.regulator().map(p => [p[0] + c[0], p[1] + c[1]]); part('still', 'cool', plate(reg, { holes: [ring(B.bore, c, 56)], z0: Z.regulator - .2, z1: Z.regulator, bevel: .045 }));
  for (const [deg, l] of B.arms) {
    put('still', 'gap', flat(bar(polar(c, deg, B.ring + .3), polar(c, deg, l - .5), .22), Z.regulator + .014));
    part('still', 'gold', plate(ring(B.stud, polar(c, deg, l), 8, (deg + 22.5) * DEG), { z0: Z.regulator - .3, z1: Z.regulator + .16, bevel: .06 }), [0, 0], 'gold');
  }
  put('still', 'polished', turned([[[.86, Z.cock + .14], [.84, Z.cock + .27], [.76, Z.cock + .3], [.62, Z.cock + .27], [.56, Z.cock + .12]]], c, 48)); stone(c, B.stone + .06, Z.cock + .27, { segs: 32 });
  { // the shock spring: a lyre-shaped clip over the stone
    const q = (w, h) => trace([[-w, -h, .12], [-w * .72, 0], [-w, h, .12], [w, h, .12], [w * .72, 0], [w, -h, .12]].reverse()).map(p => [p[0] + c[0], p[1] + c[1]]);
    const p = plate(q(.5, .78), { holes: [q(.36, .64)], z0: Z.cock + .27, z1: Z.cock + .33, bevel: .02, steps: 1 }); put('still', 'polished', p.top); put('still', 'polished', p.edge);
  }
  const wheel = new THREE.Group(); wheel.position.set(c[0], c[1], 0); group.add(wheel);
  part('wheel', 'cool', plate(ring(B.rim, [0, 0], 96), { holes: [ring(B.rim - B.rimWide, [0, 0], 96)], z0: Z.balance - .24, z1: Z.balance, bevel: .05 }));
  for (const a of [30, 150, 270]) part('wheel', 'cool', plate(bar(polar([0, 0], a, .3), polar([0, 0], a, B.rim - B.rimWide + .06), .34), { z0: Z.balance - .2, z1: Z.balance - .05, bevel: .04 }));
  put('wheel', 'polished', turned([[[.55, Z.balance - .2], [.55, Z.balance + .14], [.5, Z.balance + .19], [.1, Z.balance + .19]]], [0, 0], 32));
  const coil = hairspring({ r0: .56, r1: B.spring, turns: 13, width: .03, height: .12, z: Z.spring, color: 0x9aa3b2 }); coil.position.set(c[0], c[1], 0); group.add(coil); own.push(coil.material);

  // ---- the bearing in the middle: its fixed inside, then the rotor
  const H = S.HUB, top = Z.rotor;
  put('still', 'gap', flat(ring(H.race0 + .1, [0, 0], 48), top - .22)); for (const a of H.balls) put('still', 'polished', move(new THREE.SphereGeometry(.14, 14, 10).translate(0, 0, top - .13), polar([0, 0], a, (H.screw + H.race0) / 2)));
  slot([0, 0], H.screw, top - .06, H.deg, 'dark', { half: H.slot, dome: .06 });
  put('still', 'polished', turned([[[H.boss, top - .1], [H.boss, top + .08], [H.boss - .05, top + .12], [H.brass + .05, top + .12], [H.brass, top + .07], [H.brass, top - .1]]], [0, 0], 40));
  put('still', 'gold', turned([[[H.brass + .02, top + .1], [H.brass - .08, top + .075], [.17, top + .07], [.15, top + .05]]], [0, 0], 28)); put('still', 'gap', flat(ring(.18, [0, 0], 24), top + .06));

  const rotor = new THREE.Group(); rotor.name = 'rotor'; group.add(rotor);
  const loop = S.ROTOR, slots = S.SLOTS.map(p => S.slotLoop(p)), hole = ring(S.ROUND_HOLE[1], S.ROUND_HOLE[0], 36), W = S.WEIGHT;
  part('rotor', 'rotor', plate(trace(loop, 4), { holes: [...slots, hole, ring(H.seam - .03, [0, 0], 72)], z0: top - .3, z1: top, bevel: .045, holeBevel: .05 }));
  // the heavy rim: a lip under the plate and the deep outer ring, a hair apart in height, then its rolled outer edge
  part('rotor', 'rim', plate(S.weight(W.in, W.step + .04), { z0: W.lip, z1: Z.weight - .012, bevel: .01, steps: 1 }), [0, 0], 'rim'); part('rotor', 'rim', plate(S.weight(W.step, W.out - .05), { z0: W.foot, z1: Z.weight, bevel: .012, steps: 1 }), [0, 0], 'rim');
  { const a = Math.asin(W.end / W.out); put('rotor', 'polished', lathe([[[W.out, W.foot], [W.out, Z.weight - .07], [W.out - .02, Z.weight - .025], [W.out - .065, Z.weight + .002]]], { segs: 150, phi0: Math.PI - a, phiLen: Math.PI + 2 * a })); }
  put('rotor', 'rim', turned([[[H.race1, top + .03], [H.race0 + .04, top + .03]]], [0, 0], 72)); put('rotor', 'polished', turned([[[H.race0 + .045, top + .032], [H.race0, top - .01], [H.race0, top - .24]]], [0, 0], 72));
  { const s = plate(gearOutline(H.seam, 72, .05), { holes: [ring(H.race1 - .01, [0, 0], 72)], z0: top - .2, z1: top + .025, bevel: .02, steps: 1 }); put('rotor', 'polished', s.top); put('rotor', 'polished', s.edge); }
  for (const p of S.DIMPLES) put('rotor', 'polished', turned([[[.19, top - .01], [.17, top + .012], [.12, top + .014], [.08, top + .004], [.01, top + .003]]], p, 18));
  for (const [x, l] of ROTOR_WORD.letters) for (const { loop: o, hole: h } of l) { const g = flat(o, top + .02, h ? [h] : []); g.translate(x, ROTOR_WORD.base, 0); put('rotor', 'ink', g); }
  for (const { loop: o } of FIVE) put('rotor', 'ink', flat(o, top + .02));
  const small = rotorPrint(M.maxAniso ?? 8, Math.min(2048, renderer?.capabilities?.maxTextureSize ?? 2048)); small.position.z = top + .021; small.renderOrder = 6; rotor.add(small);

  // ---- soft shade under each storey
  const shades = [
    [group, dusk([trace(S.TRAIN), trace(S.TRAIN_LEFT), ring(R.barrel, R.at), ring(S.POST.r, S.POST.at, 20)], { blur: .7, dark: .55 }), Z.pad + .03],
    [group, dusk([trace(S.BRIDGE)], { blur: .4, dark: .55 }), Z.washer + .02], [group, dusk([ring(R.r, R.at)], { blur: .3, dark: .5 }), Z.dome + .015],
    [rotor, dusk([loop, S.weight(W.in, W.out)], { blur: .3, dark: .55, holes: [...slots, hole] }), Z.bridge + .06],
  ];
  shades.forEach(([to, m, z], i) => { m.position.z = z; m.renderOrder = 1 + i; to.add(m); });

  for (const [k, list] of bins) { const [to, mat] = k.split('|'), m = new THREE.Mesh(merge(list), mats[mat]); m.name = `${to} ${mat}`; ({ still: group, rotor, wheel })[to].add(m); }
  const hang = rotorSwing({ heavy: -Math.PI / 2, rest: 0, rotor, clear: 350 });
  return {
    group,
    tick(date, dt = 0, camera = null) {
      const a = frozen ? 0 : SWING * beat(date, 3).swing;           // 21,600 beats an hour: three whole swings a second
      wheel.rotation.z = a; coil.userData.wind(a); rotor.rotation.z = hang.step(dt, camera, group, frozen);
    },
    dispose() { group.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); }); for (const m of own) m.dispose(); for (const [, m] of shades) m.material.dispose(); small.material.dispose(); },
  };
}
