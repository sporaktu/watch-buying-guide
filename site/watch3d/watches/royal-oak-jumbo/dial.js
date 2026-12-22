// The dial: the tapisserie, the print, the applied markers and monogram, the date, and the polished ring that rises from
// the dial's edge to the crystal. Sizes from dims.js; colours from the variant (V.dial), so the gold watch uses this file.
import * as THREE from '../../vendor/three.module.js';
import { lathe, merge } from '../../kit/geo.js';
import { DEG, D } from './dims.js';
import { bakeRoom } from './finish.js';
import { baton, bar, barFace } from './baton.js';
import { tapisserieGeometry, tapisserieMaps } from './tapisserie.js';
import { flatShapes, line } from './glyphs.js';
import { MONOGRAM, SLOT, WORDMARK, WORDMARK_W, SERIF, SANS } from './ap-letters.js';

const PRINT_Z = D.dialZ + 0.02;       // print lies this far over the squares
const SWISS_W = 2.2;                  // [R] width of SWISS and of MADE
const RIM = 0.16;                     // [R] half the width of a marker's lume, of 0.36
const LOGO_TOP = D.dialZ + 0.27;      // [E]

const lin = (hex) => { const c = new THREE.Color(hex); return `vec3( ${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)} )`; };

// What the dial mirrors: light towards half past ten and half past four, dark across that. Turned grain spreads a
// reflection outwards from the centre, so from the front two opposite wedges of squares are light and the two between them
// dark, as in the maker's front picture [R], and no angle turns the whole dial white. Below the dial's own plane the room
// is the dial's colour: that is what the inner ring mirrors [R].
const dialRoom = (V) => `
vec3 room( vec3 d ) {
  float along = abs( dot( d.xy, vec2( - 0.64, 0.77 ) ) ), across = abs( dot( d.xy, vec2( 0.77, 0.64 ) ) );
  float v = 0.1 + 1.25 * smoothstep( 0.05, 0.42, along ) * ( 1.0 - 0.85 * smoothstep( 0.12, 0.6, across ) );
  v += 0.35 * ( 1.0 - smoothstep( 0.0, 0.3, length( d.xy ) ) );
  vec3 under = ${lin(V.dial.base)} * ( 0.8 + 0.5 * smoothstep( 0.1, 0.6, along ) );
  return mix( under, vec3( v ), smoothstep( - 0.1, 0.12, d.z ) );
}`;

/** Where the applied AP stands: its letters' height, and the frosted bar in its slot, which lies on the 12 to 6 line [R]. */
const AP_H = D.logoTop - D.logoBase, AP_X = -0.02 - AP_H * (SLOT.x0 + SLOT.x1) / 2;
const INLAY = { x: -0.02, y0: D.logoBase + 0.135 * AP_H, y1: D.logoBase + 0.9 * AP_H, h: 0.145 };

/** The date's figures: thin round-ended strokes [R]. Each draws itself in a box `w` wide and 1 tall, +Y up. */
const FIGURES = {
  0: [0.56, (x) => { x.ellipse(0.28, 0.5, 0.28, 0.5, 0, 0, 7); }],
  1: [0.24, (x) => { x.moveTo(0, 0.8); x.lineTo(0.24, 1); x.lineTo(0.24, 0); }],
  2: [0.58, (x) => { x.arc(0.28, 0.72, 0.28, 190 * DEG, -38 * DEG, true); x.lineTo(0, 0); x.lineTo(0.58, 0); }],
  3: [0.56, (x) => { x.arc(0.27, 0.76, 0.24, 165 * DEG, -90 * DEG, true); x.arc(0.27, 0.26, 0.26, 90 * DEG, -165 * DEG, true); }],
  4: [0.64, (x) => { x.moveTo(0.46, 0); x.lineTo(0.46, 1); x.lineTo(0, 0.28); x.lineTo(0.64, 0.28); }],
  5: [0.56, (x) => { x.moveTo(0.52, 1); x.lineTo(0.12, 1); x.lineTo(0.05, 0.53); x.arc(0.26, 0.31, 0.3, 133 * DEG, -150 * DEG, true); }],
  6: [0.56, (x) => { x.moveTo(0.46, 1); x.quadraticCurveTo(0.05, 0.68, 0, 0.29); x.arc(0.28, 0.28, 0.28, Math.PI, -Math.PI, true); }],
  7: [0.54, (x) => { x.moveTo(0, 1); x.lineTo(0.54, 1); x.quadraticCurveTo(0.24, 0.55, 0.18, 0); }],
  8: [0.58, (x) => { x.ellipse(0.29, 0.765, 0.235, 0.235, 0, 0, 7); x.moveTo(0.58, 0.265); x.ellipse(0.29, 0.265, 0.29, 0.265, 0, 0, 7); }],
  9: [0.56, (x) => { x.moveTo(0.1, 0); x.quadraticCurveTo(0.51, 0.32, 0.56, 0.71); x.arc(0.28, 0.72, 0.28, 0, 2 * Math.PI); }],
};
/**
 * TRICK: the soft shadow the applied markers and the AP throw on the dial, drawn once. The stage's lamps are too many to
 * leave one, and without it gold letters on a gold dial cannot be read. It falls towards half past four, as in the
 * maker's pictures [R]. Returns a texture, black with the shade in its alpha, over the square of half a side `half`.
 */
function appliedShade(half, outline) {
  const c = document.createElement('canvas'), size = c.width = c.height = 1024, x = c.getContext('2d'), k = size / (2 * half), away = 3 * size;
  const path = () => {
    x.beginPath();
    for (let h = 1; h <= 12; h++) if (h !== 3) for (const s of h === 12 ? [-1, 1] : [0]) {
      const w = (h === 12 ? D.marker12W : D.markerW) / 2, off = s * (D.marker12W + D.marker12Gap) / 2, a = h * 30 * DEG;
      const at = (u, r) => [(off + u) * Math.cos(a) + r * Math.sin(a), r * Math.cos(a) - (off + u) * Math.sin(a)];
      [[-w, D.markerR0], [w, D.markerR0], [w, D.markerR1], [-w, D.markerR1]].forEach(([u, r], i) => x[i ? 'lineTo' : 'moveTo'](...at(u, r)));
      x.closePath();
    }
    for (const l of outline) { l.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p.x, p.y)); x.closePath(); }
  };
  x.setTransform(k, 0, 0, -k, size / 2 - away, size / 2);      // the shapes stand off the canvas; only their shadow falls on it
  for (const [shift, soft, dark] of [[0.09, 0.1, 0.75], [0.02, 0.05, 0.6]]) {   // [E] the cast shadow, and the dark line at the foot
    x.shadowColor = `rgba(0,0,0,${dark})`; x.shadowBlur = 2 * soft * k; x.shadowOffsetX = away + shift * k; x.shadowOffsetY = shift * k;
    path(); x.fill('evenodd');
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

const FIG = 1.54, FIG_LINE = 0.12, FIG_GAP = 0.26;   // [R] height between the strokes' middles, their width, and the space between figures

function drawDate(ctx, V, day, half) {
  const k = ctx.canvas.width / (2 * half);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = V.dial.date; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  const fig = [...String(day)].map(c => FIGURES[c]), wide = fig.reduce((s, f) => s + f[0] * FIG, 0) + FIG_GAP * (fig.length - 1);
  ctx.strokeStyle = V.dial.dateInk; ctx.lineCap = ctx.lineJoin = 'round';
  let at = -wide / 2;
  for (const [w, draw] of fig) {
    ctx.setTransform(k * FIG, 0, 0, -k * FIG, ctx.canvas.width / 2 + at * k, ctx.canvas.height / 2 + k * FIG / 2);
    ctx.lineWidth = FIG_LINE / FIG;
    ctx.beginPath(); draw(ctx); ctx.stroke();
    at += w * FIG + FIG_GAP;
  }
}

export async function buildDial({ M, F, V, renderer }) {
  const group = new THREE.Group(), free = [];
  group.name = 'dial';
  const add = (g, m, name, cast = false) => {
    const o = new THREE.Mesh(g, m);
    o.name = name; o.castShadow = cast; o.receiveShadow = true;
    group.add(o);
    return o;
  };
  const room = renderer ? bakeRoom(renderer, dialRoom(V)) : null, maps = tapisserieMaps();
  free.push(maps, ...(room ? [room] : []));
  const own = (m) => { if (room) m.envMap = room.texture; free.push(m); return m; };
  // The stage's lamps are small and strong: at the one angle where the dial throws a lamp at the camera the whole of it went
  // white, print and date too. The dial is lit by its own room, so it keeps only a share of the lamps' glare.
  const calm = (m) => {
    m.onBeforeCompile = (shader) => { shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular *= 0.3;'); };
    m.customProgramCacheKey = () => 'royal-oak-calm';
    return m;
  };

  // --- the tapisserie ---
  const squares = M.brushed.clone();
  const gain = V.dial.gain || [1, 1];
  squares.color.set(V.dial.light).multiplyScalar(gain[0]);
  squares.map = maps.lines.color; squares.normalMap = maps.lines.normal; squares.normalScale.set(0.8, 0.8);
  squares.roughness = 0.3; squares.anisotropy = 0.72; squares.vertexColors = true;
  squares.emissive.set(V.dial.dark); squares.emissiveIntensity = 0.5;
  squares.userData = { sparkle: { room: 'soft', strength: 0.5 } };
  const grooves = new THREE.MeshPhysicalMaterial({
    color: V.dial.groove, metalness: 1, roughness: 0.42, vertexColors: true,
    map: maps.dots.color, normalMap: maps.dots.normal, normalScale: new THREE.Vector2(0.9, 0.9),
    emissive: V.dial.dark, emissiveIntensity: 0.6,
  });
  grooves.userData = { sparkle: { room: 'soft', strength: 0.5 } };
  // how much of its colour the dial keeps at radius r: V.dial.smoke is a list of [radius, share], straight in between
  const curve = V.dial.smoke || [[0, 1]];
  const smoke = (r) => {
    const k = curve.findIndex(p => p[0] > r);
    if (k <= 0) return k ? curve[curve.length - 1][1] : curve[0][1];
    const [a, b] = [curve[k - 1], curve[k]];
    return a[1] + (b[1] - a[1]) * (r - a[0]) / (b[0] - a[0]);
  };
  grooves.color.multiplyScalar(gain[1]);
  const relief = tapisserieGeometry(smoke);
  add(relief.squares, calm(own(squares)), 'tapisserie');
  add(relief.floor, calm(own(grooves)), 'tapisserie grooves');

  // --- print: outlines, not a drawn texture, so it stays sharp close up ---
  const ink = (color) => { const m = new THREE.MeshStandardMaterial({ color, metalness: 0, roughness: 0.55 }); free.push(m); return calm(m); };
  const print = [], marks = [], k = D.nameW / WORDMARK_W;
  print.push(flatShapes(WORDMARK, (x, y) => [x * k, D.nameBase + y * k]));
  print.push(line(SERIF, 'AUTOMATIC', D.autoCap, D.autoW, (x, y) => [x, D.autoBase + y]));
  for (const [word, side] of [['SWISS', -1], ['MADE', 1]]) {
    const R = D.swissR + D.swissCap / 2;
    marks.push(line(SANS, word, D.swissCap, SWISS_W, (x, y) => {
      const a = side * D.swissDeg * DEG + x / R;
      return [(R - y) * Math.sin(a), -(R - y) * Math.cos(a)];
    }));
  }
  for (let m = 0; m < 60; m++) {
    if (m % 5 === 0 || (m > 13 && m < 17)) continue;      // no mark under a baton, none beside the date [R]
    const a = m * 6 * DEG, s = Math.sin(a), c = Math.cos(a), w = D.tickW / 2;
    marks.push(flatShapes([[[-w, D.tickR0, w, D.tickR0, w, D.tickR1, -w, D.tickR1]]], (x, y) => [x * c + y * s, y * c - x * s]));
  }
  if (V.dial.marks === V.dial.print) print.push(...marks.splice(0));    // one draw call where all of it is one colour
  add(merge(print).translate(0, 0, PRINT_Z), ink(V.dial.print), 'print');
  if (marks.length) add(merge(marks).translate(0, 0, PRINT_Z), ink(V.dial.marks), 'print marks');

  // --- applied markers: one at every hour but 3, a pair at 12 ---
  const metal = [], lume = [];
  const put = (h, x, turn) => {
    const b = baton(D.markerR0 + h, D.markerR1 - h, h, D.grooveZ - 0.02, D.markerTop, RIM * h / (D.markerW / 2));
    for (const [list, g] of [[metal, b.metal], [lume, b.lume]]) list.push(g.translate(x, 0, 0).rotateZ(-turn));
  };
  for (let h = 1; h < 12; h++) if (h !== 3) put(D.markerW / 2, 0, h * 30 * DEG);
  for (const s of [-1, 1]) put(D.marker12W / 2, s * (D.marker12W + D.marker12Gap) / 2, 0);
  add(merge(metal), F.marker, 'markers', true);
  add(merge(lume), F.lume, 'marker lume');

  // --- the applied AP: polished, its shared upright inlaid with a frosted bar ---
  const at = (l) => Array.from({ length: l.length / 2 }, (_, i) => new THREE.Vector2(AP_X + AP_H * l[2 * i], D.logoBase + AP_H * l[2 * i + 1]));
  const [edge, bowl, , legs] = MONOGRAM[0], shape = new THREE.Shape(at(edge));      // the slot is left out: the bar fills it
  shape.holes = [bowl, legs].map(h => new THREE.Path(at(h)));
  const logo = new THREE.ExtrudeGeometry(shape, { depth: LOGO_TOP - D.grooveZ - 0.02, bevelThickness: 0.02, bevelSize: 0.02, bevelOffset: -0.02, bevelSegments: 1, curveSegments: 5 });
  logo.translate(0, 0, D.grooveZ);
  // The letters' face is slightly crowned: a true flat shows one patch of the room and lay on the dial as an even grey, where
  // the maker's runs from light at the top to dark at the foot [R]. A slope that grows evenly needs no more corners.
  const place = logo.attributes.position, slope = logo.attributes.normal, middle = (D.logoTop + D.logoBase) / 2;
  for (let n = 0; n < place.count; n++) {
    if (slope.getZ(n) < 0.99) continue;
    const u = 0.1 * place.getX(n), v = 0.12 * (place.getY(n) - middle), l = Math.hypot(u, v, 1);
    slope.setXYZ(n, u / l, v / l, 1 / l);
  }
  const tone = (rough, white, k) => { const m = F.marker.clone(); m.roughness = rough; m.color.lerp(new THREE.Color(0xffffff), white).multiplyScalar(k); free.push(m); return m; };
  const I = INLAY, top = LOGO_TOP;
  add(logo, tone(0.17, 0.12, 1.45), 'applied monogram', true);                       // [R] paler than the markers' rims
  add(barFace(I.y0 - 0.04, I.y1 + 0.04, I.h + 0.04, top + 0.02).translate(I.x, 0, 0), tone(0.4, 0, 0.3), 'monogram slot');
  add(merge([barFace(I.y0, I.y1, I.h, top + 0.04), bar(I.y0, I.y1, I.h, [[[0, top - 0.02], [0, top + 0.04]]])]).translate(I.x, 0, 0), tone(0.5, 0.12, 1.5), 'monogram inlay');
  const reach = D.markerR1 + 0.6, shade = appliedShade(reach, [edge, bowl, legs].map(at));
  const dusk = new THREE.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false });
  free.push(shade, dusk);
  add(new THREE.PlaneGeometry(2 * reach, 2 * reach).translate(0, 0, D.dialZ + 0.012), dusk, 'applied shade').renderOrder = -1;   // before the glass

  // --- the date: a sloped frame in the dial's colour, the disc under it ---
  const lacquer = own(new THREE.MeshPhysicalMaterial({ color: V.dial.frame, metalness: 1, roughness: 0.2, side: THREE.DoubleSide, emissive: V.dial.dark, emissiveIntensity: 0.4 }));
  const o = [[D.dateX0, -D.dateH], [D.dateX1, -D.dateH], [D.dateX1, D.dateH], [D.dateX0, D.dateH]], i = [[D.dateInX0, -D.dateInH], [D.dateInX1, -D.dateInH], [D.dateInX1, D.dateInH], [D.dateInX0, D.dateInH]];
  const P = [], lip = D.dateZ + 0.12;
  for (let a = 0; a < 4; a++) {
    const b = (a + 1) % 4, quad = (p, zp, q, zq) => {
      const [A, B, C, E] = [[...p[a], zp], [...p[b], zp], [...q[b], zq], [...q[a], zq]];
      P.push(...A, ...B, ...C, ...A, ...C, ...E);
    };
    quad(o, D.dialZ + 0.01, i, lip); quad(i, lip, i, D.dateZ - 0.02); quad(o, D.grooveZ - 0.05, o, D.dialZ + 0.01);
  }
  const frame = new THREE.BufferGeometry();
  frame.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  frame.computeVertexNormals();
  add(frame, lacquer, 'date frame');
  const cx = (D.dateInX0 + D.dateInX1) / 2, half = 1.4, canvas = document.createElement('canvas');
  canvas.width = canvas.height = 768;
  const ctx = canvas.getContext('2d'), face = new THREE.CanvasTexture(canvas);
  face.colorSpace = THREE.SRGBColorSpace; face.anisotropy = M.maxAniso || 1;
  const disc = calm(new THREE.MeshStandardMaterial({ map: face, metalness: 0, roughness: 0.5 }));
  free.push(face, disc);
  add(new THREE.PlaneGeometry(2 * half, 2 * half).translate(cx, 0, D.dateZ), disc, 'date');
  let shown = 0;
  const tick = (date) => {
    const day = date.getDate();
    if (day !== shown) { shown = day; drawDate(ctx, V, day, half); face.needsUpdate = true; }
  };

  // --- the inner ring: a mirror, so it shows the dial from the front and light from the side. Its foot mirrors the dial's
  // edge: where that is nearly black (V.dial.ringFoot, the light left there) the ring runs from dark up to its own colour [R].
  const foot = V.dial.ringFoot ?? 1, high = D.rehautZ - D.grooveZ, smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
  const mirror = own(new THREE.MeshPhysicalMaterial({ color: V.dial.ring, metalness: 1, roughness: 0.1, vertexColors: true }));
  mirror.userData = { sparkle: { room: 'soft', strength: 0.5 } };
  add(lathe([
    [[D.glassR + 0.06, D.glassUnder - 0.04], [D.rehautR + 0.12, D.glassUnder - 0.04]],
    [[D.rehautR + 0.12, D.glassUnder - 0.04], [D.rehautR, D.rehautZ]],
    (foot < 1 ? [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1] : [0, 1]).map(t => [D.rehautR + (D.dialR - D.rehautR) * t, D.rehautZ + (D.grooveZ - 0.03 - D.rehautZ) * t]),
  ], { segs: 200, shade: (r, z) => foot + (1 - foot) * smooth(((z - D.grooveZ) / high - 0.2) / 0.75) }), mirror, 'inner ring');
  // the minute marks' faint reflections in it [R]
  const ghost = ink(V.dial.marks).clone(), tris = [], z0 = D.grooveZ + 0.35, z1 = D.grooveZ + 0.9, rAt = (z) => D.dialR + (D.rehautR - D.dialR) * (z - D.grooveZ) / (D.rehautZ - D.grooveZ) - 0.02;
  ghost.transparent = true; ghost.opacity = 0.16; ghost.depthWrite = false; free.push(ghost);
  for (let m = 0; m < 60; m++) if (m % 5 && !(m > 13 && m < 17)) {
    const a = m * 6 * DEG, at = (r, w, z) => [r * Math.sin(a) + w * Math.cos(a), r * Math.cos(a) - w * Math.sin(a), z], w = D.tickW / 2;
    const p = [at(rAt(z0), -w, z0), at(rAt(z0), w, z0), at(rAt(z1), w, z1), at(rAt(z1), -w, z1)];
    tris.push(...p[0], ...p[1], ...p[2], ...p[0], ...p[2], ...p[3]);
  }
  const glints = new THREE.BufferGeometry();
  glints.setAttribute('position', new THREE.Float32BufferAttribute(tris, 3));
  glints.computeVertexNormals();
  ghost.side = THREE.DoubleSide;
  add(glints, ghost, 'ring reflections');
  // the dial's plate, so nothing shows through from behind
  add(new THREE.CircleGeometry(D.glassR, 64).rotateX(Math.PI).translate(0, 0, D.dialUnder - 0.04), M.dark, 'dial plate');

  return { group, tick, dispose() { for (const f of free) f.dispose(); } };
}
