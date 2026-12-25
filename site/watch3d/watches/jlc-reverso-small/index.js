// The Jaeger-LeCoultre Reverso Classic Small, assembled from its parts: the five references without stones (hand-wound and quartz, steel and
// pink gold, on straps and on the steel bracelet) and the quartz watch on the other straps its page offers. The case really turns over in its
// carriage: a tap on it, or the V key, sends it round (flip.js).
//
// THE PART CONTRACT
//   export function build<Part>({ M, F, D, S, B, look, model, renderer, frozen, report }) -> { group, tick?(date, dt, camera), dispose?() }   (may be async)
//     M       the kit's materials (kit/materials.js)      F  this metal's own (finish.js; F.L its colours). Not for the strap
//     D       every shared size (dims.js, with sectionZ, lugFrontZ and the like). A part that finds one wrong or missing keeps a local one marked
//             `// NOT IN DIMS:` with its measurement, and tells the lead
//     S       solveStrap(D, length): where the strap, its holes, loops and buckle lie; null on the bracelet
//     B       solveBracelet(): the bracelet's loop, rows and widths; null on a strap
//     look    { calibre: 'manual' | 'quartz', metal, band, length: 'manual' | 'quartz', buckle: 'folding' | 'pin', leather: LEATHERS[band] or null }
//     frozen  the time is pinned for a screenshot: nothing may move by dt
//     report  plain data, the part's own; push every failed check to report.warnings as text
//   What a part makes itself (geometry, materials, textures on its meshes) index.js frees; anything else is the part's dispose().
//   Materials and textures of M and F are shared: clone before changing one.
//
//   IN THE HEAD'S OWN AXES (origin in the middle of the case, on its middle plane; dial to +Z). index.js moves these groups together:
//   case.js      the case: body, shoulders, gadroons at both ends all round, the long sides' seams, the plain polished back, the end faces with
//                their balls, holes and studs, the window's sandblasted slope with the wall down to the dial, an inside that lets no light through
//   crown.js     the crown with its flutes, its stem, the raised emblem on its cap
//   crystal.js   the crystal (meshes named 'crystal...'), nothing else
//   dial.js      the dial's plate, print, beaded edge, sunk minute track, centre (sunray guilloche, or grained opaline on the quartz watch), emblem
//   hands.js     group 'hands' with exactly the children 'hour' and 'minute'; the pin in their middle belongs to dial.js (it does not turn)
//   IN THE WATCH'S AXES:
//   carriage.js  the plate with its perlaged floor, brushed bevels, polished sides and flat outside with its engraving; both lug blocks with their end
//                walls, studs' grooves and strap slots; the strap's bars with their quick-release levers. No name in it may hold the word 'back'
//   strap.js     both leathers, loops, stitches (meshes 'strap-short, ...' and 'strap-long, ...')      buckle.js  the pin buckle, or the folding one
//   bracelet.js  the five rows and the end links        clasp.js  the folding clasp across the seam
//   Every mark is drawn from logo.js; no part draws an emblem or wordmark of its own.
// A part that fails to load or build is left out and named in report.warnings, so the others can still be looked at.
import * as THREE from '../../vendor/three.module.js';
import { MODELS, D, checkDims } from './dims.js';
import { makeFinish, LEATHERS } from './finish.js';
import { solveStrap } from './band.js';
import { solveBracelet } from './links.js';
import { makeFlip, checkFlip, pose } from './flip.js';

const SWATCH = (id) => `#${LEATHERS[id].base.toString(16).padStart(6, '0')}`;
export const about = {
  id: 'jlc-reverso-small',
  label: '3D model of a small rectangular dress watch whose case slides sideways out of its carriage, turns over and seats itself with a plain polished back to the front. Silvery dial with black Arabic numerals, a sunk rectangular minute track and slim hands, three ridges above and below it. The caption below names the version. Drag to rotate; tap the case or press V to turn it over.',
  hint: 'Tap the case to slide it out and turn it over. Drag to rotate, scroll or pinch to zoom in.',
  caption: 'After the Jaeger-LeCoultre Reverso Classic Small.',
  views: {
    hero: { dir: [0.42, 0.36, 0.83], dist: 172, target: [0, 1, -14] },
    back: { dir: [0.45, 0.1, -0.886], dist: 172, target: [0, 0, -18] },
    clasp: { dir: [0.12, -0.16, -1], dist: 165, target: [0, 0, -24] },
  },
  options: {
    axes: [
      { id: 'metal', name: 'Case', choices: [
        { id: 'steel', name: 'Steel', swatch: '#c9cdd1', phrase: 'steel' },
        { id: 'pink', name: 'Pink gold', swatch: '#e0ab8c', phrase: 'pink gold' },
      ] },
      { id: 'calibre', name: 'Movement and dial', choices: [
        { id: 'manual', name: 'Hand-wound, sunray center', phrase: 'hand-wound' },
        { id: 'quartz', name: 'Quartz, plain center', phrase: 'quartz' },
      ] },
      { id: 'band', name: 'Band', choices: [
        { id: 'blue', name: 'Blue alligator', swatch: SWATCH('blue'), group: 'Strap', phrase: 'on a blue alligator strap' },
        { id: 'taupe', name: 'Taupe alligator', swatch: SWATCH('taupe'), group: 'Strap', phrase: 'on a taupe alligator strap' },
        { id: 'red', name: 'Vermilion red alligator', swatch: SWATCH('red'), group: 'Strap', phrase: 'on a vermilion red alligator strap' },
        { id: 'carmine', name: 'Carmine red alligator', swatch: SWATCH('carmine'), group: 'Strap', phrase: 'on a carmine red alligator strap' },
        { id: 'green', name: 'Green alligator', swatch: SWATCH('green'), group: 'Strap', phrase: 'on a green alligator strap' },
        { id: 'black', name: 'Black alligator', swatch: SWATCH('black'), group: 'Strap', phrase: 'on a black alligator strap' },
        { id: 'grey', name: 'Gray alligator', swatch: SWATCH('grey'), group: 'Strap', phrase: 'on a gray alligator strap' },
        { id: 'ostrich', name: 'Light brown ostrich', swatch: SWATCH('ostrich'), group: 'Strap', phrase: 'on a light brown ostrich strap' },
        { id: 'bracelet', name: 'Steel bracelet', swatch: '#c9cdd1', group: 'Bracelet', phrase: 'on a steel bracelet' },
      ] },
    ],
    models: MODELS,
  },
};

const lookOf = (m) => {
  const strap = m.band !== 'bracelet', length = m.calibre;
  return { calibre: m.calibre, metal: m.metal, band: m.band, length, buckle: m.calibre === 'manual' && m.metal === 'steel' ? 'folding' : 'pin', leather: strap ? LEATHERS[m.band] : null };
};
// name, loader, the function the file exports, whether it turns with the case, and what it depends on: a part is built again only when that
// changes; null: not on this version. Loaders are spelled out so the browser resolves each address itself.
const PARTS = [
  ['case', () => import('./case.js'), 'buildCase', true, (k) => k.metal],
  ['crown', () => import('./crown.js'), 'buildCrown', true, (k) => k.metal],
  ['crystal', () => import('./crystal.js'), 'buildCrystal', true, () => 'one'],
  ['dial', () => import('./dial.js'), 'buildDial', true, (k) => `${k.calibre} ${k.metal}`],
  ['hands', () => import('./hands.js'), 'buildHands', true, (k) => k.metal],
  ['carriage', () => import('./carriage.js'), 'buildCarriage', false, (k) => `${k.metal} ${k.leather ? 'strap' : 'bracelet'}`],
  ['strap', () => import('./strap.js'), 'buildStrap', false, (k) => (k.leather ? `${k.band} ${k.length}` : null)],
  ['buckle', () => import('./buckle.js'), 'buildBuckle', false, (k) => (k.leather ? `${k.metal} ${k.buckle} ${k.length}` : null)],
  ['bracelet', () => import('./bracelet.js'), 'buildBracelet', false, (k) => (k.leather ? null : `${k.metal} ${k.calibre}`)],
  ['clasp', () => import('./clasp.js'), 'buildClasp', false, (k) => (k.leather ? null : `${k.metal} ${k.calibre}`)],
];

/** A value from the page's address: ?parts=case-carriage builds only those, ?flip=0.5 shows the case that far on its way round. For looking at the watch. */
function asked(name) {
  const nav = globalThis.performance && performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
  return nav && nav.name.includes('?') ? new URL(nav.name).searchParams.get(name) : null;
}

export async function build({ M, renderer, frozen = false, model }) {
  const group = new THREE.Group();
  group.name = 'watch';
  const report = { warnings: [] }, only = asked('parts') ? asked('parts').split(/[,-]/) : null;
  const way = checkFlip(), straps = { manual: solveStrap(D, 'manual'), quartz: solveStrap(D, 'quartz') }, B = solveBracelet();
  const base = [...checkDims().map((f) => `dims: ${f}`), ...way.failures.map((f) => `flip: ${f}`), ...Object.entries(straps).flatMap(([k, S]) => S.failures.map((f) => `strap, ${k} length: ${f}`)), ...B.failures.map((f) => `bracelet: ${f}`)];

  // --- the parts of the version worn
  const kit = new Set();
  for (const v of Object.values(M)) {
    if (v && v.isTexture) kit.add(v);
    if (v && v.isMaterial) { kit.add(v); for (const t of Object.values(v)) if (t && t.isTexture) kit.add(t); }
  }
  /** Takes parts off and frees all they made; the kit's own and the metal's (F) stay. */
  const release = (list) => {
    const freed = new Set(kit), drop = (x) => { if (x && !freed.has(x)) { freed.add(x); x.dispose(); } };
    for (const { part, F } of list) {
      const shared = new Set(Object.values(F).filter((m) => m && m.isMaterial));
      if (part.dispose) part.dispose();
      part.group.removeFromParent();
      part.group.traverse((o) => {
        if (o.geometry) drop(o.geometry);
        for (const m of [].concat(o.material || [])) {
          if (kit.has(m) || shared.has(m)) continue;
          for (const t of Object.values(m)) if (t && t.isTexture && !t.isRenderTargetTexture) drop(t);
          drop(m);
        }
      });
    }
  };
  let worn = null, ticket = 0, disposed = false;
  const account = () => {
    for (const key of Object.keys(report)) delete report[key];
    const parts = Object.entries(worn.parts);
    for (const [, p] of parts) { const { warnings, ...rest } = p.own; Object.assign(report, rest); }
    report.warnings = [...base, ...worn.failed, ...parts.flatMap(([, p]) => p.own.warnings)];
    report.model = worn.model.ref;
    report.parts = parts.map(([name]) => name);
    report.flip = { clear: way.least };
    report.band = worn.look.leather ? { ...straps[worn.look.length].summary, ...report.strap } : { ...B.summary, ...report.bracelet };
  };
  const find = (m) => MODELS.find((x) => x.ref === (m && m.ref ? m.ref : m));
  /** Puts another version on, building only the parts that differ. False when it is not one that is sold, or when a later wish has overtaken this one. */
  const setModel = async (wish) => {
    const m = find(wish);
    if (!m) return false;
    const mine = ++ticket;
    if (worn && worn.model === m) return true;
    const look = lookOf(m), F = worn && worn.look.metal === look.metal ? worn.F : makeFinish(M, look.metal), parts = {}, fresh = [], failed = [];
    await Promise.all(PARTS.map(async ([name, load, fn, head, keyOf]) => {
      const key = keyOf(look);
      if (key === null || (only && !only.includes(name))) return;
      const had = worn && worn.parts[name];
      if (had && had.key === key) { parts[name] = had; return; }
      const own = { warnings: [] };
      try {
        const part = await (await load())[fn]({ M, F, D, S: look.leather ? straps[look.length] : null, B: look.leather ? null : B, look, model: m, renderer, frozen, report: own });
        if (!part || !part.group) throw new Error('built nothing');
        part.group.name = part.group.name || name;
        fresh.push(parts[name] = { key, part, own, head, F });
      } catch (err) {
        failed.push(`${name}: left out (${err && err.message ? err.message : err})`);
      }
    }));
    if (mine !== ticket || disposed) { release(fresh); if (!worn || F !== worn.F) F.dispose(); return false; }
    const old = worn;
    if (old) release(Object.entries(old.parts).filter(([name, p]) => parts[name] !== p).map(([, p]) => p));
    worn = { model: m, look, F, parts, failed };
    if (old && old.F !== F) old.F.dispose();
    for (const [name] of PARTS) if (parts[name]) group.add(parts[name].part.group);
    place();
    account();
    return true;
  };

  // The flat dial (site/watch3d/flat.js) cuts the head out as a circle as wide as the case is at 9 o'clock, which would take the 12 and the 6 off a
  // case this much longer than it is wide. So where the clock is pinned, as it is there, the watch carries one triangle without area, which draws
  // nothing, as far out at 9 o'clock as the tips of the lugs are from the middle.
  if (frozen) {
    const far = new THREE.BufferGeometry(), at = [-Math.max(...D.lugPlan.map(([y, x]) => Math.hypot(x, y))) - 0.1, 0, 2];
    far.setAttribute('position', new THREE.Float32BufferAttribute([...at, ...at, ...at], 3));
    far.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
    const mark = new THREE.Mesh(far, M.dark);
    mark.name = 'how far the flat dial reaches';
    group.add(mark);
  }

  // --- the case's way round
  const reduced = !!(globalThis.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const flip = makeFlip({ at: Number(asked('flip')) || 0, still: frozen || reduced });
  const place = () => {
    const p = pose(flip.at);
    for (const { part, head } of Object.values(worn.parts)) if (head) { part.group.position.set(p.x, 0, p.z); part.group.rotation.set(0, -p.turn, 0); }
  };
  const turnOver = () => { flip.press(); place(); };

  // A tap on the case turns it over; a drag that begins on it still turns the watch, which is why this is not one of the stage's presses.
  const canvas = renderer.domElement, ray = new THREE.Ray(), eye = new THREE.Vector3(), aim = new THREE.Vector3(), back = new THREE.Matrix4(), hitAt = new THREE.Vector3();
  const caseBox = new THREE.Box3(new THREE.Vector3(-D.halfW, -D.halfL, -D.halfT), new THREE.Vector3(D.halfW, D.halfL, D.halfT));
  const plateBox = new THREE.Box3(new THREE.Vector3(-D.plateX, -D.lugTip, D.under), new THREE.Vector3(D.plateX, D.lugTip, D.floorTop));
  let camera = null, down = null, fingers = 0;
  const meets = (ev) => {
    const box = canvas.getBoundingClientRect(), it = worn && worn.parts.case;
    if (!camera || !it || !box.width) return false;
    aim.set(((ev.clientX - box.left) / box.width) * 2 - 1, 1 - ((ev.clientY - box.top) / box.height) * 2, 0.5).unproject(camera);
    camera.getWorldPosition(eye);
    const far = (object, bounds) => {
      object.updateWorldMatrix(true, false);
      ray.origin.copy(eye); ray.direction.copy(aim).sub(eye).normalize();
      ray.applyMatrix4(back.copy(object.matrixWorld).invert());
      const p = ray.intersectBox(bounds, hitAt);
      return p ? p.applyMatrix4(object.matrixWorld).distanceTo(eye) : Infinity;
    };
    const head = far(it.part.group, caseBox), plate = far(group, plateBox);
    if (head < plate) return head < Infinity;
    return flip.at > 0 && flip.at < 1 && plate < Infinity;      // the case is out: its empty carriage answers too
  };
  const onDown = (ev) => {
    fingers++;
    down = fingers === 1 && ev.isPrimary && (ev.button || 0) === 0 && meets(ev) ? { id: ev.pointerId, x: ev.clientX, y: ev.clientY, t: ev.timeStamp } : null;
  };
  const onUp = (ev) => {
    fingers = Math.max(0, fingers - 1);
    const d = down;
    if (!d || ev.pointerId !== d.id) return;
    down = null;
    if (ev.type === 'pointerup' && ev.timeStamp - d.t < 450 && Math.hypot(ev.clientX - d.x, ev.clientY - d.y) < (ev.pointerType === 'touch' ? 12 : 6)) turnOver();
  };
  const onMove = (ev) => { if (!ev.buttons && meets(ev)) canvas.style.cursor = 'pointer'; };
  const onKey = (ev) => {
    if ((ev.key === 'v' || ev.key === 'V') && !ev.ctrlKey && !ev.metaKey && !ev.altKey && !ev.repeat && !ev.defaultPrevented) { ev.preventDefault(); turnOver(); }
  };
  const listening = [[canvas, 'pointerdown', onDown], [window, 'pointerup', onUp], [window, 'pointercancel', onUp], [canvas, 'pointermove', onMove], [canvas, 'keydown', onKey]];
  for (const [who, what, fn] of listening) who.addEventListener(what, fn);

  await setModel(find(model) || MODELS[0]);

  const tick = (date, dt, cam) => {
    camera = cam || camera;
    if (flip.step(dt)) place();
    for (const { part } of Object.values(worn.parts)) if (part.tick) part.tick(date, dt, cam);
  };
  const dispose = () => {
    disposed = true; ticket++;
    for (const [who, what, fn] of listening) who.removeEventListener(what, fn);
    release(Object.values(worn.parts)); worn.F.dispose();
  };
  return { group, tick, press: [], report, dispose, setModel, get model() { return worn.model.ref; }, turnOver };
}
