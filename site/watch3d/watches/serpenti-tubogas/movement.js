// Calibre BVS 100 through the automatic's window: satin steel bridges, the ratchet and the gold wheel, the brass barrel under them, gilt
// words, and the rotor with its frosted snake scales on a steel hub. Where everything lies: movement-parts.js. The case is closed not far
// behind the window, so the calibre is a relief 1.2 deep, not its full 3.9; the picture shows no more. Built facing +Z in a group turned half
// a turn about Y, so x is right and y up as the back shows it, heights towards the glass.
import * as THREE from '../../vendor/three.module.js';
import { TAU, DEG, merge, rng } from '../../kit/geo.js';
import { makeFinishes, gearOutline, screw, jewel, crossings, centred, beat, rotorSwing } from '../../kit/finishes.js';
import { cut, face, turned, ring, loose, shade } from '../octo-finissimo/rotor.js';
import { sheet, place } from '../octo-finissimo/logo.js';
import { word, bvlgari, round } from './movement-print.js';
import * as P from './movement-parts.js';

const { Z } = P, O = [0, 0], LEVEL = 0.36;                     // the hub's top over the watch's z 0

/** Straight into the lamp a satin face burns out to plain white, and the words on it and the wheels before it are lost. This holds the light it
 *  throws back under a ceiling, before the pattern's own light and dark are laid on it (as the Octo's movement does). */
function calm(m, knee, span, tone = '1.0') {
  const base = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => { base.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{
    vec3 thrown = outgoingLight / ${tone}; float top = max( thrown.r, max( thrown.g, thrown.b ) ), over = max( top - ${knee.toFixed(3)}, 0.0 );
    if ( over > 0.0 ) outgoingLight *= ( ${knee.toFixed(3)} + ${span.toFixed(3)} * ( 1.0 - exp( - over / ${span.toFixed(3)} ) ) ) / top; }
  #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => `${key}-calm${knee}-${span}-${tone}`; return m;
}
const FIN = 'max( finTone, 0.05 )';
/** The frost in the scales: small bright grains without direction, as a normal map a millimetre across. */
function frost(size = 128) {
  const r = rng(100), h = new Float32Array(size * size), d = new Uint8Array(size * size * 4), at = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let i = 0; i < size * size / 7; i++) { const x = (r() * size) | 0, y = (r() * size) | 0, a = r() - 0.35; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) h[((y + v + size) % size) * size + ((x + u + size) % size)] += a * Math.exp(-(u * u + v * v) / 1.6); }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const a = at(x - 1, y) - at(x + 1, y), b = at(x, y - 1) - at(x, y + 1), l = Math.hypot(a, b, 1.1), k = (y * size + x) * 4; d[k] = 127.5 * (a / l + 1); d[k + 1] = 127.5 * (b / l + 1); d[k + 2] = 127.5 * (1.1 / l + 1); d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.repeat.set(0.85, 0.85); t.needsUpdate = true; return t;
}

function materials(M) {
  const K = makeFinishes(M), metal = (color, roughness, o) => new THREE.MeshPhysicalMaterial({ color, metalness: 1, roughness, ...o }), lit = (m, strength, room = 'soft') => { m.userData.sparkle = { gem: false, room, strength }; return m; };
  const violet = K.ruby.clone(); violet.color.setHex(0x7a2084); violet.emissive.setHex(0x8a2c96); violet.emissiveIntensity = 0.5;
  const mat = {
    bridge: calm(lit(metal(0xe7e4df, 0.42), 1.3), 0.46, 0.2), plate: calm(lit(metal(0x948e8a, 0.45), 1), 0.18, 0.12), wall: lit(metal(0x4a4b4f, 0.36), 0.8), edge: lit(metal(0xd4d5d8, 0.14), 1, 'sharp'), head: calm(lit(metal(0xe2dfda, 0.3), 1.2), 0.42, 0.22),
    rotor: calm(lit(K.grain({ color: 0xe1deda, fine: 0.045, tone: 0.24, relief: 0.06, roughness: 0.36, anisotropy: 0.6 }), 1.3), 0.42, 0.18, FIN), frost: calm(lit(metal(0xd9d6d1, 0.34, { normalMap: frost(), normalScale: new THREE.Vector2(1.9, 1.9) }), 0.7), 0.26, 0.42),
    sun: calm(lit(K.sunburst({ color: 0xd8d3cb, rays: 700, tone: 0.34, relief: 0.08, roughness: 0.3 }), 1.2), 0.42, 0.24, FIN), ratchet: calm(lit(K.grain({ centre: P.RATCHET.at, color: 0xd5d0d0, tone: 0.08, relief: 0.02, roughness: 0.36, anisotropy: 0.5 }), 1.2), 0.34, 0.16, FIN),
    gilt: calm(lit(metal(0xf6cb8c, 0.22), 1.3), 0.6, 0.28), drum: calm(lit(K.grain({ centre: P.DRUM.at, color: 0xe2b36c, fine: 0.07, tone: 0.5, relief: 0.1, roughness: 0.34 }), 1.2), 0.42, 0.18, FIN), ink: calm(lit(metal(0xe0a552, 0.4), 1.2), 0.44, 0.16), inkShade: metal(0x5b3d14, 0.5),
    violet, dark: new THREE.MeshStandardMaterial({ color: 0x0b0b0c, metalness: 0.3, roughness: 0.6 }), under: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }),
  };
  return { mat, spare: [K.gold, K.rose, K.blued, K.ruby, K.shadow] };
}

function buildMovement({ M, frozen, report }) {
  const group = new THREE.Group(), mv = new THREE.Group(); group.name = 'movement'; mv.name = 'calibre BVS 100'; mv.rotation.y = Math.PI; mv.position.z = LEVEL; group.add(mv);
  const { mat, spare } = materials(M);
  const clip = (l, r) => l.map(([x, y]) => { const k = Math.min(1, r / Math.hypot(x, y)); return [x * k, y * k]; });
  /** Gathers geometry by material and hangs it on a group. */
  const gather = (into, name) => { const bag = {}; return {
    add(key, ...gs) { for (const g of gs) if (g) (bag[key] ||= []).push(loose(g)); },
    cut(key, c, wall = 'wall', bevel = 'edge') { this.add(key, c.top); this.add(bevel, c.bevel); this.add(wall, c.wall); },
    done() { for (const [k, list] of Object.entries(bag)) { const o = new THREE.Mesh(merge(list), mat[k]); o.name = `${name} ${k}`; o.renderOrder = k === 'under' ? 1 : 0; o.receiveShadow = k !== 'under'; into.add(o); } },
  }; };
  const still = gather(mv, 'movement'), within = (g, r = P.R - 0.02) => { const a = g.getAttribute('position'); for (let i = 0; i < a.count; i++) { const l = Math.hypot(a.getX(i), a.getY(i)); if (l > r) a.setXY(i, a.getX(i) * r / l, a.getY(i) * r / l); } return g; };
  const flat = (g) => { const n = g.getAttribute('normal'); for (let i = 0; i < n.count; i++) if (n.getZ(i) > 0.9) { const x = n.getX(i) * 0.3, y = n.getY(i) * 0.3, l = Math.hypot(x, y, 1); n.setXYZ(i, x / l, y / l, 1 / l); } return g; };       // the kit domes them too much
  const set = (b, at, r, z0, z1, deg, o) => { const s = screw(at, r, z0, z1, deg, { slot: 0.13, bevel: 0.04, ...o }); b.add('head', flat(s.head)); b.add('wall', s.slot); };
  const gild = (b, c, z, d = 0.016) => { b.add('ink', sheet(c, z + 0.012)); b.add('inkShade', sheet(place(c, { x: -d, y: d }), z + 0.006)); };

  // ---- the floor, the plate with its sunk screws, the barrel in its pit, and the black ring round it all
  still.add('dark', turned(O, [[0, Z.floor], [9.655, Z.floor]], 96), turned(O, [[9.36, Z.plate + 0.09], [9.44, Z.plate + 0.13], [9.5, Z.plate + 0.09], [9.5, Z.floor]], 128));
  still.cut('plate', cut(ring(9.3, 160), { holes: P.SUNK.map((s) => ({ loop: ring(s.r, 40, s.at), b: 0.04 })), z0: Z.floor, z1: Z.plate, b: 0.04 }));
  for (const s of P.SUNK) if (s.screw) set(still, s.at, s.screw, Z.floor, Z.plate - 0.04, s.slot);
  still.add('dark', face(clip(ring(P.DRUM.pit, 160, P.DRUM.at), 9.3), [], Z.plate + 0.012));
  still.cut('inkShade', cut(clip(gearOutline(P.DRUM.tip, P.DRUM.teeth, 0.1).map(([x, y]) => [x + P.DRUM.at[0], y + P.DRUM.at[1]]), 9.29), { z0: Z.plate, z1: Z.drum - 0.01, b: 0 }), 'inkShade'); still.add('drum', face(clip(ring(P.DRUM.r, 160, P.DRUM.at), 9.28), [], Z.drum));
  still.add('dark', face(clip(ring(3.75, 120, P.RATCHET.at), P.BRIDGE - 0.12), [], Z.foot + 0.004));                        // nothing of it shows in the ratchet's room

  // ---- the bridge: satin, with a fine polished edge
  const b = P.BALANCE, holes = [...P.BEARINGS, ...P.JEWELS].map((s) => ({ loop: ring(s.r, 44, s.at), b: 0.035 })), rooms = [{ loop: ring(P.TRAIN.room, 72, P.TRAIN.at), b: 0.05 }, { loop: ring(b.room, 72, b.at), b: 0.05 }];
  still.cut('bridge', cut(P.MAIN, { holes: [...holes, ...rooms], z0: Z.foot, z1: Z.bridge, b: 0.05 })); still.cut('bridge', cut(P.HORN, { z0: Z.foot, z1: Z.bridge, b: 0.05 }));
  still.add('under', within(shade(P.MAIN, Z.plate + 0.02, 0.3, 0.55), 9.3), within(shade(P.HORN, Z.plate + 0.02, 0.24, 0.5), 9.3));
  const click = cut(P.CLICK, { z0: Z.plate, z1: Z.bridge - 0.1, b: 0.04 }); still.cut('bridge', click);
  for (const { at, r, dots } of P.BEARINGS) {
    const z = Z.bridge, k = r / 0.56;
    still.add('edge', turned(at, [[r * 0.8, z - 0.09], [r * 0.86, z - 0.05], [r - 0.02, z - 0.035], [r, z - 0.05]], 44), turned(at, [[r * 0.42, z - 0.11], [r * 0.5, z - 0.03], [r * 0.62, z - 0.015], [r * 0.72, z - 0.04], [r * 0.76, z - 0.1]], 40), turned(at, [[0, z - 0.035], [r * 0.2, z - 0.045], [r * 0.27, z - 0.09], [r * 0.27, z - 0.2]], 24));
    still.add('dark', turned(at, [[r * 0.2, z - 0.13], [r * 0.5, z - 0.12]], 28), turned(at, [[r * 0.7, z - 0.095], [r * 0.84, z - 0.092]], 40));
    if (dots) for (let i = 0; i < dots; i++) { const a = TAU * i / dots; still.add('dark', face(ring(0.022 * k, 6, [at[0] + r * 0.89 * Math.cos(a), at[1] + r * 0.89 * Math.sin(a)]), [], z - 0.03)); }
  }
  for (const { at, r } of P.JEWELS) { const j = jewel(at, r * 0.9, Z.bridge - 0.02, { segs: 28 }); still.add('violet', j.stone); still.add('edge', j.pivot, turned(at, [[r * 0.88, Z.bridge - 0.06], [r, Z.bridge - 0.03]], 36)); }

  // ---- the gilt words, struck round the middle in three rows and two
  for (const [text, r, a, wide] of [['TWENTY-EIGHT', 7.45, -73.5, 6.42], ['(28)', 6.58, -65.8, 1.72], ['JEWELS', 5.69, -66.7, 3.28], ['SWISS', 7.63, 78.4, 2.46], ['MADE', 6.72, 80.9, 2.2]]) gild(still, round(word(text, 0.62, wide, { w: 0.17 }), r, a), Z.bridge);

  // ---- the ratchet wheel and its screw; the gold wheel with its steel middle
  {
    const { at, r, teeth, deep, line, screw: s, slot } = P.RATCHET, to = (l) => l.map(([x, y]) => [x + at[0], y + at[1]]);
    still.cut('ratchet', cut(to(gearOutline(r, teeth, deep, { phase: 0.03 })), { holes: [{ loop: ring(s + 0.05, 40, at), b: 0.03 }], z0: Z.wheel - 0.2, z1: Z.wheel, b: 0 }));
    still.add('wall', turned(at, [[line - 0.012, Z.wheel + 0.004], [line + 0.012, Z.wheel + 0.004]], 90)); still.add('dark', turned(at, [[s * 0.8, Z.wheel - 0.1], [s + 0.06, Z.wheel - 0.1]], 40)); set(still, at, s, Z.wheel - 0.2, Z.wheel + 0.05, slot);
    still.add('under', within(shade(ring(r - deep, 72, at), Z.plate + 0.03, 0.62, 0.6), 9.3));
  }
  {
    const { at, r, teeth, deep, body, disc, gap, inner, screw: s, slot } = P.GOLD, z = Z.wheel - 0.05, h = Z.wheel + 0.02;
    still.cut('gilt', cut(gearOutline(r, teeth, deep, { phase: 0.05 }).map(([x, y]) => [x + at[0], y + at[1]]), { holes: [{ loop: ring(disc - 0.04, 60, at), b: 0 }], z0: z - 0.2, z1: z, b: 0 }), 'ink');
    still.add('gilt', turned(at, [[disc, h], [body - 0.16, h], [body - 0.06, h - 0.02], [body, z + 0.003]], 90)); still.add('ink', turned(at, [[body, z + 0.004], [body + 0.03, z + 0.004]], 90));
    still.add('ratchet', turned(at, [[gap[0], h + 0.012], [disc - 0.02, h + 0.012], [disc, h - 0.01]], 72), turned(at, [[inner[0], h + 0.012], [gap[1], h + 0.012]], 64)); still.add('edge', turned(at, [[inner[1] - 0.03, h - 0.03], [inner[1], h + 0.02], [inner[0], h + 0.012]], 56));
    still.add('dark', turned(at, [[s * 0.8, h - 0.04], [disc - 0.02, h - 0.04]], 64), turned(at, [[0, h - 0.19], [s, h - 0.19]], 40)); set(still, at, s, h - 0.2, h + 0.03, slot);
    still.add('under', shade(ring(r - deep, 72, at), Z.plate + 0.035, 0.55, 0.6));
  }

  // ---- what turns: the train wheel by the hub, and the balance with its bridge, which the rotor hides
  const spun = (at, name) => { const g = new THREE.Group(); g.name = name; g.position.set(at[0], at[1], 0); mv.add(g); return g; };
  const train = spun(P.TRAIN.at, 'train wheel'), bal = spun(b.at, 'balance');
  { const g = gather(train, 'train wheel'), { r, teeth, deep } = P.TRAIN; g.cut('gilt', cut(gearOutline(r, teeth, deep), { z0: Z.train - 0.12, z1: Z.train, b: 0 }), 'ink'); g.done(); }
  { const g = gather(bal, 'balance'); g.cut('gilt', cut(ring(b.r, 72), { holes: crossings(0.4, b.r - 0.3, 3, 0.26).map((loop) => ({ loop, b: 0.02 })), z0: Z.train - 0.16, z1: Z.train, b: 0.03 }), 'ink', 'gilt'); g.done(); }
  still.cut('bridge', cut(b.cock, { z0: Z.bridge - 0.06, z1: Z.wheel, b: 0.04 })); { const j = jewel(b.at, 0.3, Z.wheel + 0.01, { segs: 24 }); still.add('violet', j.stone); still.add('edge', j.pivot); }

  // ---- the rotor: brushed round, its scales sunk and frosted, the maker's name in gilt; the bearing's toothed ring turns with it
  const rotor = new THREE.Group(); rotor.name = 'rotor'; mv.add(rotor);
  {
    const g = gather(rotor, 'rotor'), H = P.HUB, h = Z.hub, w = Z.weight;
    g.cut('rotor', cut(P.ROTOR, { holes: [{ loop: ring(H.teeth - 0.06, 90), b: 0 }, ...P.CELLS.map((loop) => ({ loop, b: 0.028 }))], z0: Z.under, z1: w, b: 0.07 }));
    for (const c of P.CELLS) { const f = face(c, [], Z.frost); g.add('frost', f); }
    gild(g, round(bvlgari(0.8, 8.25), 8.56, 180, true), w);
    g.add('rotor', turned(O, [[H.teeth, w + 0.07], [H.step - 0.03, w + 0.07]], 120)); g.add('edge', turned(O, [[H.step - 0.03, w + 0.07], [H.step, w + 0.055], [H.step + 0.012, w + 0.002]], 120));
    g.add('dark', turned(O, [[H.race - 0.3, w - 0.06], [H.teeth + 0.01, w - 0.05]], 90));
    g.cut('edge', cut(gearOutline(H.teeth - 0.01, H.n, 0.11), { holes: [{ loop: ring(H.ring - 0.05, 90), b: 0 }], z0: w - 0.05, z1: w + 0.1, b: 0 }));
    g.add('edge', turned(O, [[H.groove + 0.02, h - 0.1], [H.groove + 0.05, h - 0.07], [H.ring - 0.03, h - 0.07], [H.ring, h - 0.11], [H.ring, w]], 100), turned(O, [[H.race, h - 0.2], [H.race, h - 0.05], [H.race + 0.03, h - 0.03], [H.groove - 0.04, h - 0.03], [H.groove - 0.01, h - 0.07]], 100)); g.add('dark', turned(O, [[H.groove - 0.03, h - 0.1], [H.groove + 0.04, h - 0.1]], 90));
    const z = Z.bridge + 0.02, dim = (l) => { const f = face(l, [], z), n = f.getAttribute('position').count; f.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 4 }, (_, i) => (i % 4 === 3 ? 0.62 : 0)), 4)); for (const k of ['normal', 'uv']) f.deleteAttribute(k); return f; };
    g.add('under', within(shade(P.SHADOW, z, 0.5, 0.62, 0), 9.3), dim(P.SHADOW));
    g.done();
  }
  {
    // the bearing's middle stands still: a sunray disc on three screws, and the open spring ring round it
    const H = P.HUB, h = Z.hub, c = cut(ring(H.disc, 96), { holes: [{ loop: ring(H.bore, 28), b: 0.03 }, ...H.screws.map(([x, y]) => ({ loop: ring(H.screw + 0.045, 36, [x, y]), b: 0.02 }))], z0: h - 0.3, z1: h - 0.02, b: 0.05 });
    still.cut('sun', c); still.add('dark', turned(O, [[0, h - 0.24], [H.race + 0.02, h - 0.24]], 72));
    for (const [x, y, deg] of H.screws) set(still, [x, y], H.screw, h - 0.24, h - 0.015, deg, { slot: 0.15 });
    for (const [a0, a1] of [[80, 105], [-87, -78], [-124, -100]]) { const l = []; for (let i = 0; i <= 14; i++) { const a = (a0 + (a1 - a0) * i / 14) * DEG; l.push([Math.cos(a), Math.sin(a)]); } still.cut('edge', cut([...l.map(([x, y]) => [x * 2.17, y * 2.17]), ...l.reverse().map(([x, y]) => [x * 2.07, y * 2.07])], { z0: h - 0.24, z1: h - 0.1, b: 0.02 })); }
  }
  still.done();

  // ---- the checks: within 19 mm, clear of the glass and of the case behind
  let far = 0, hi = -9, lo = 9, triangles = 0, meshes = 0; const v = new THREE.Vector3(); group.updateMatrixWorld(true);
  mv.traverse((o) => { if (!o.isMesh) return; meshes++; const a = o.geometry.getAttribute('position'); triangles += a.count / 3; o.updateMatrixWorld(); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i); if (o.parent !== mv) v.add(o.parent.position); if (/dark/.test(o.name)) v.x = v.y = 0; far = Math.max(far, Math.hypot(v.x, v.y)); hi = Math.max(hi, v.z); lo = Math.min(lo, v.z); } });
  if (report) { report.movement = { triangles: Math.round(triangles), meshes }; for (const [bad, line] of [[!(far <= P.R), `reaches ${far.toFixed(2)} out`], [!(hi < 0.01), `stands ${hi.toFixed(2)} over the hub`], [!(lo > Z.floor - 0.01), `reaches ${lo.toFixed(2)} down`]]) if (bad) report.warnings.push(`movement: ${line}`); }

  // ---- the motion, all from the clock: the balance at 3 Hz, six steps a second; the rotor hangs, and swings only when the watch is turned over
  const hang = rotorSwing({ heavy: -Math.PI / 2, rest: 0, pull: 9, drag: 1.3, rotor, clear: 203 });
  const tick = (date, dt, camera) => {
    const { swing, beats, step } = beat(date, 3), n = 360;     // the train wheel goes round once a minute [E]
    bal.rotation.z = 4.4 * swing; train.rotation.z = -TAU * ((((beats % n) + n) % n) + step) / n;
    rotor.rotation.z = hang.step(dt, camera, mv, frozen);
  };
  return { group, tick, dispose() { mat.frost.normalMap.dispose(); for (const m of [...Object.values(mat), ...spare]) m.dispose(); } };
}
export default { buildMovement };
