// What the cabin is made of, and the three trims Ford offers on the 2026 truck. Cloth, thread, net and screens are painted here, by the millimetre.
// [R] read off Ford's pictures of each trim and photographs of the trucks themselves.
import * as THREE from '../../watch3d/vendor/three.module.js';
import { grained, plain } from '../materials.js';
import { signSheet } from '../signs.js';
import { strokes } from '../letters.js';
import { MARKS } from '../marks.js';
import { TRIMS } from './trims.js';

const sheet = (w, h, draw, { srgb = true, over = [w, h], wrap = true } = {}) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (over) t.repeat.set(1 / over[0], 1 / over[1]); return t; };


/** The seats' middle: rows of dots or long hexagons set half a step over from row to row. 12 by 7 mm repeats. */
const cloth = ({ kind, back, dot, glow }) => { return sheet(glow ? 3200 : 384, glow ? 74 : 224, (c, w, h) => {
  c.fillStyle = back; c.fillRect(0, 0, w, h); const wide = glow ? 13 * 4 : 4, X = w / wide, Y = h / 4;
  // the pattern is 312 mm wide where it glows, its middle at 0: a seat's insert is about 300
  if (glow) { const g = c.createLinearGradient(0, 0, w, 0); for (const [t, a] of [[0, 0.75], [0.14, 0.62], [0.34, 0.10], [0.5, 0], [0.66, 0.10], [0.86, 0.62], [1, 0.75]]) g.addColorStop(t, glow + Math.round(a * 255).toString(16).padStart(2, '0')); c.fillStyle = g; c.fillRect(0, 0, w, h); }
  c.fillStyle = dot; for (let r = 0; r <= 4; r++) for (let k = -1; k <= wide; k++) { const x = (k + (r % 2 ? 0.5 : 0)) * X + X / 2, y = r * Y; if (kind === 'dot') { c.beginPath(); c.ellipse(x, y, X * 0.24, Y * 0.26, 0, 0, 7); c.fill(); } else { const a = X * 0.46, b = Y * 0.42; c.beginPath(); for (const [p, q] of [[-a, 0], [-a * 0.55, -b], [a * 0.55, -b], [a, 0], [a * 0.55, b], [-a * 0.55, b]]) c.lineTo(x + p, y + q); c.closePath(); c.fill(); } }
}, { over: [glow ? 312 : 24, 14] }); };
/** Two rows of thread along a seam, with the fold between them: 14 mm of it, across from 0 to 1. */
const thread = (col, rows = [0.24, 0.76]) => sheet(224, 128, (c, w, h) => {
  c.clearRect(0, 0, w, h); c.fillStyle = 'rgba(0,0,0,0.55)'; if (rows.length > 1) c.fillRect(0, h * 0.485, w, h * 0.03);
  for (const y of rows) for (let k = 0; k < 4; k++) { const x = k * w / 4 + 5, l = w / 4 - 12; c.fillStyle = 'rgba(0,0,0,0.5)'; c.beginPath(); c.ellipse(x + l / 2, y * h + 4, l / 2 + 3, 9, 0, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.ellipse(x + l / 2, y * h, l / 2, rows.length > 1 ? 6 : 13, 0.05, 0, 7); c.fill(); }
}, { over: [14, 1] });
/** The net of the pockets: long holes in rows, cord between them. 22 by 24 mm. */
const net = () => sheet(176, 192, (c, w, h) => { c.fillStyle = '#17181a'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'destination-out'; const X = w, Y = h / 2; for (let r = 0; r <= 2; r++) for (let k = -1; k <= 1; k++) { const x = (k + (r % 2 ? 0.5 : 0)) * X + X / 2, y = r * Y, a = X * 0.43, b = Y * 0.38; c.beginPath(); for (const [p, q] of [[-a, 0], [-a * 0.55, -b], [a * 0.55, -b], [a, 0], [a * 0.55, b], [-a * 0.55, b]]) c.lineTo(x + p, y + q); c.closePath(); c.fill(); } }, { over: [22, 24] });
/** Carbon-like weave of the door's speaker strip and the console's inlays; the woven grain of the dash pad. */
const weave = (a, b, n = 8) => sheet(128, 128, (c, w) => { const s = w / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { c.fillStyle = (x + y) % 4 < 2 ? a : b; c.fillRect(x * s, y * s, s, s); } }, { over: [12, 12] });
const webbing = (col, dark) => sheet(64, 64, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); c.strokeStyle = dark; c.lineWidth = 3; for (let i = -64; i < 128; i += 16) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 32, 32); c.lineTo(i, 64); c.stroke(); } }, { over: [8, 8] });
/** Mark outlines (marks.js) drawn on a canvas: s points a unit, foot of the letters at (x, y). */
const draw = (c, name, size, x, y, col) => { const M = MARKS[name], k = size; c.fillStyle = col; for (const { o, h = [] } of M.parts) { c.beginPath(); for (const L of [o, ...h]) { L.forEach(([a, b], i) => (i ? c.lineTo(x + a * k, y - b * k) : c.moveTo(x + a * k, y - b * k))); c.closePath(); } c.fill('evenodd'); } };
const say = (c, s, x, y, size, col, { bold = 0.12, wide = 0.9, gap = 0.28, mid = true } = {}) => { const { strokes: S, width } = strokes(s, { wide, gap }); c.strokeStyle = col; c.lineWidth = bold * size; c.lineCap = c.lineJoin = 'round'; for (const L of S) { c.beginPath(); L.forEach(([a, b], i) => { const p = [x + (a - (mid ? width / 2 : 0)) * size, y - (b - 0.5) * size]; i ? c.lineTo(...p) : c.moveTo(...p); }); c.stroke(); } };
/** The middle screen as it stands when the truck is woken: the horse on blue [R: Ford's own picture of the screen]. */
const screen = () => sheet(1280, 800, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#1d4a88'); g.addColorStop(0.45, '#2d62a6'); g.addColorStop(1, '#17386c'); c.fillStyle = g; c.fillRect(0, 0, w, h); const r = c.createRadialGradient(w * 0.62, h * 0.42, 40, w * 0.6, h * 0.45, 560); r.addColorStop(0, 'rgba(120,165,220,0.45)'); r.addColorStop(1, 'rgba(120,165,220,0)'); c.fillStyle = r; c.fillRect(0, 0, w, h);
  c.save(); c.shadowColor = 'rgba(8,20,48,0.7)'; c.shadowBlur = 26; c.shadowOffsetX = -10; c.shadowOffsetY = 12; const m = c.createLinearGradient(w * 0.4, h * 0.05, w * 0.7, h); m.addColorStop(0, '#e3e8f3'); m.addColorStop(0.5, '#a9b5cf'); m.addColorStop(1, '#6f80a6'); draw(c, 'HORSE', h * 0.86, w * 0.53, h * 0.93, m); c.restore();
}, { over: null, wrap: false });
/** The gauges [R]: engine speed on the left, the truck's lean between, speed on the right. */
const gauges = () => sheet(1600, 740, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0b1524'); g.addColorStop(0.55, '#13263f'); g.addColorStop(1, '#0a1424'); c.fillStyle = g; c.fillRect(0, 0, w, h); const P = '#dfe8f2', dial = (x, y, r, a0, a1, col, t) => { c.strokeStyle = col; c.lineWidth = t; c.lineCap = 'butt'; c.beginPath(); c.arc(x, y, r, a0 * Math.PI / 180, a1 * Math.PI / 180); c.stroke(); };
  const glow = (x, y, r) => { const q = c.createRadialGradient(x, y, r * 0.5, x, y, r * 1.35); q.addColorStop(0, 'rgba(60,140,230,0)'); q.addColorStop(0.7, 'rgba(60,140,230,0.42)'); q.addColorStop(1, 'rgba(60,140,230,0)'); c.fillStyle = q; c.fillRect(x - r * 1.4, y - r * 1.4, r * 2.8, r * 2.8); };
  const L = [330, 380, 190], R = [1290, 370, 170]; glow(...L); glow(...R); dial(...L, 130, 392, '#6fa9dc', 7); dial(...L, 132, 178, '#53b6ff', 30); dial(...L, 350, 392, '#e2352b', 16); dial(...R, 130, 400, '#6fa9dc', 7); dial(...R, 132, 165, '#53b6ff', 26);
  for (let i = 0; i <= 7; i++) { const a = (130 + i * 262 / 7) * Math.PI / 180; say(c, String(i), L[0] + 146 * Math.cos(a), L[1] + 146 * Math.sin(a), 34, i > 5 ? '#ff6a5e' : P); c.strokeStyle = P; c.lineWidth = 4; c.beginPath(); c.moveTo(L[0] + 176 * Math.cos(a), L[1] + 176 * Math.sin(a)); c.lineTo(L[0] + 192 * Math.cos(a), L[1] + 192 * Math.sin(a)); c.stroke(); }
  say(c, 'RPM', L[0], L[1] - 16, 50, P, { bold: 0.16 }); say(c, 'X1000', L[0], L[1] + 34, 28, P); say(c, '0', R[0], R[1] - 14, 96, '#ffffff', { bold: 0.15 }); say(c, 'MPH', R[0], R[1] + 66, 26, P); say(c, '120', R[0] + 118, R[1] + 152, 26, P); say(c, '0', R[0] - 110, R[1] + 152, 26, P);
  dial(810, 390, 176, 0, 360, 'rgba(160,190,220,0.45)', 3); dial(810, 390, 176, 160, 200, P, 6); dial(810, 390, 176, -20, 20, P, 6); for (const [x, y] of [[810, 190], [810, 590], [612, 390], [1008, 390]]) say(c, '0', x, y, 28, P);
  c.fillStyle = '#3b4d63'; c.strokeStyle = '#9fb4c8'; c.lineWidth = 4; c.beginPath(); c.rect(752, 330, 116, 62); c.rect(736, 392, 148, 58); c.fill(); c.stroke(); c.fillStyle = '#11181f'; for (const x of [738, 858]) c.fillRect(x, 450, 26, 34); c.fillStyle = '#e34a35'; for (const x of [744, 862]) c.fillRect(x, 404, 14, 24);
  for (const x of [640, 990]) { c.fillStyle = 'rgba(200,215,230,0.35)'; c.fillRect(x - 70, 106, 140, 9); c.fillStyle = P; c.fillRect(x - 70, 106, x < 800 ? 74 : 112, 9); } dial(640, 66, 15, 0, 360, P, 5); c.fillStyle = P; c.fillRect(976, 50, 26, 32); c.fillRect(1004, 58, 8, 22);
  say(c, 'P', 300, 660, 46, '#ffab2e', { bold: 0.18 }); say(c, 'RNDM', 412, 662, 34, '#8295a8'); say(c, '80', 1140, 664, 28, P); say(c, '1068.8 MI', 1370, 664, 28, P); say(c, '2H', 640, 664, 30, P);
}, { over: null, wrap: false });

/** Every material of the cabin by name. `trim` changes with M.trimmed(id). */
export function cabinLook(shared, M, belts = '#1b1c1d') {
  const T = TRIMS[0], hide = (o) => grained(shared, { color: T.hide, rough: 0.52, grain: 0.26, size: 1.0, spec: 0.75, least: 0.30, key: 'hide', ...o }), sewn = (col, rows) => { const m = plain(shared, { map: thread(col, rows), transparent: true, alphaTest: 0.05, roughness: 0.7, least: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); return m; };
  const L = {
    seathide: hide(), seatsuede: grained(shared, { color: T.suede, rough: 0.94, grain: 0.35, size: 0.7, spec: 0.25, least: 0.34, sheen: 0.55, sheenRoughness: 0.6, sheenColor: '#4a4d52', key: 'suede' }), seatmark: plain(shared, { color: T.mark, roughness: 0.42, specularIntensity: 0.8, least: 0.32 }),
    seatcloth: plain(shared, { map: cloth(T.cloth), roughness: 0.82, specularIntensity: 0.35, least: 0.36, key: 'cloth' }), stitch: sewn(T.thread), stitchorange: sewn('#b8431d', [0.5]), seam: plain(shared, { color: '#070708', roughness: 0.9, specularIntensity: 0.2, least: 0.22 }),
    cabin: grained(shared, { color: '#242527', rough: 0.60, grain: 0.42, size: 1.3, spec: 0.8, least: 0.30, key: 'hard' }), pad: grained(shared, { color: T.pad, rough: 0.62, grain: 0.36, size: 0.8, spec: 0.7, least: 0.30, key: 'hard' }), deck: grained(shared, { color: '#292b2d', rough: 0.40, grain: 0.10, size: 0.8, spec: 1, least: 0.30, key: 'hard' }), piano: plain(shared, { color: '#08090a', roughness: 0.16, clearcoat: 0.5, clearcoatRoughness: 0.05, least: 0.30 }),
    fascia: grained(shared, { color: '#8d8781', rough: 0.42, grain: 0.06, size: 0.6, metalness: 0.45, spec: 0.8, least: 0.42, key: 'fascia' }), graphite: grained(shared, { color: '#46484b', rough: 0.36, grain: 0.05, size: 0.6, metalness: 0.75, least: 0.42, key: 'fascia' }), bright: grained(shared, { color: '#8b8d90', rough: 0.36, grain: 0.05, size: 0.6, metalness: 0.85, least: 0.42, key: 'fascia' }), accent: plain(shared, { color: '#d9500f', roughness: 0.46, least: 0.45 }), whiteline: plain(shared, { color: '#c9c6c1', roughness: 0.5, least: 0.45 }),
    grip: hide({ color: '#2c2d2e', rough: 0.58, grain: 0.18 }), net: plain(shared, { map: net(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85, least: 0.4 }), weave: plain(shared, { map: weave('#3a3c3f', '#1b1c1e'), roughness: 0.4, metalness: 0.35, least: 0.35 }), web: plain(shared, { map: webbing(belts, '#0e0f10'), roughness: 0.8, least: 0.38 }), press: plain(shared, { color: '#b3161b', roughness: 0.3, least: 0.5 }),
    carpet: grained(shared, { color: '#212122', rough: 1, grain: 0.9, size: 1.9, spec: 0.1, least: 0.34, key: 'hard' }), floor: grained(shared, { color: '#212223', rough: 0.66, grain: 0.45, size: 1.6, spec: 0.6, least: 0.34, key: 'hard' }), headliner: grained(shared, { color: '#27292b', rough: 0.98, grain: 0.5, size: 1.4, spec: 0.15, least: 0.36, key: 'hard' }), ochre: plain(shared, { color: '#c99b1c', roughness: 0.6, least: 0.5 }), paper: plain(shared, { color: '#c8c6bd', roughness: 0.7, least: 0.5 }),
    // what shines by itself is as bright at night: its own light does not pass through the shade
    signs: new THREE.MeshBasicMaterial({ map: signSheet(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, toneMapped: false }), screen: new THREE.MeshBasicMaterial({ map: screen(), toneMapped: false }), gauges: new THREE.MeshBasicMaterial({ map: gauges(), toneMapped: false }), glasspane: plain(shared, { color: '#000000', roughness: 0.06, transparent: true, opacity: 0.12, specularIntensity: 1, depthWrite: false }), mirrorglass: plain(shared, { color: '#c9ccd0', roughness: 0.03, metalness: 1, least: 0.4 }),
  };
  for (const [n, m] of Object.entries(L)) m.name = n;
  Object.assign(M, L); M.trimmed = (id) => { const t = TRIMS.find(x => x.id === id) || TRIMS[0]; L.seathide.color.set(t.hide); L.seam.color.set(t.hide).multiplyScalar(0.42); L.seatsuede.color.set(t.suede); L.seatmark.color.set(t.mark); L.pad.color.set(t.pad); L.fascia.color.set(t.fascia || '#8d8781'); for (const [m, map] of [[L.seatcloth, cloth(t.cloth)], [L.stitch, thread(t.thread)]]) { m.map.dispose(); m.map = map; } L.floor.color.set(t.carpet ? '#1f1f20' : '#212223'); L.floor.roughness = t.carpet ? 0.95 : 0.66; return t; };
  M.trimmed(T.id); return M;
}
