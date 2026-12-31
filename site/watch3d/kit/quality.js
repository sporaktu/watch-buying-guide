// How finely the 3D watches are drawn. A desktop gets the full quality. A phone or a tablet, which gives a page far less
// memory and takes the graphics away (or closes the page) when it runs short, gets a lighter one: smaller textures,
// reflections and shadows, and a cap on the pixels. The shapes are the same at every level.
//
// The level comes from what the device reports (a finger is its main pointer; the size of its screen; its memory, where the
// browser says), never from the browser's name, and goes down a step when a try has failed here. ?quality=full, tablet, light
// or lightest asks for one, for checks.
//
//   room       the size of each reflection map. Three are held; at 512 each takes 24 MB, at 256 6 MB
//   shadow     the key lamp's shadow map, at every size of the stage; 0: what the page asked for
//   texture    the longest side of a watch's own textures. Most watches read it and paint that small in the first place;
//              what is larger is scaled as it goes to the graphics card. 4096 square takes 85 MB there, 2048 21 MB
//   ratio      device pixels a CSS pixel, at most
//   pixels     and in all
//   glare      the small stars on the hottest pixels, by the display case's lamps
//   look       what of the sharper look (?look=sharp, kit/sharp.js) the level can afford, or null: the reflection maps' size, the pixels
//              of the depth picture, the shade's directions and steps, the steps of a reflection, its rays on satin, the widest lamp shadow's edge
//              (texels of a 4096 map; 0: the plain shadow) and the macro lens
//   keep       whether the pictures the textures were painted from are kept once they are on the graphics card, and the watch
//              while the flat dials show
export const QUALITY = {
  full: { id: 'full', room: 512, shadow: 0, texture: Infinity, ratio: 2, pixels: 3840 * 2160, glare: true, keep: true,
    look: { room: 1024, pixels: 3840 * 2160, shade: [3, 6], mirror: 48, rays: 4, soft: 14, lens: true } },
  tablet: { id: 'tablet', room: 512, shadow: 2048, texture: 2048, ratio: 2, pixels: 3.6e6, glare: true, keep: false,
    look: { room: 512, pixels: 1.8e6, shade: [2, 5], mirror: 24, soft: 0, lens: false } },
  light: { id: 'light', room: 256, shadow: 2048, texture: 2048, ratio: 2, pixels: 2.6e6, glare: true, keep: false,
    look: { room: 256, pixels: 9e5, shade: [2, 4], mirror: 0, soft: 0, lens: false } },
  lightest: { id: 'lightest', room: 256, shadow: 1024, texture: 1024, ratio: 1.5, pixels: 1.2e6, glare: false, keep: false, look: null },
};
const ORDER = ['full', 'tablet', 'light', 'lightest'];
const KEY = 'wbm-3d-quality', ALIVE = 'wbm-3d-alive', DAYS = 7;
const known = (id) => Object.prototype.hasOwnProperty.call(QUALITY, id);
const lower = (a, b) => (ORDER.indexOf(a) > ORDER.indexOf(b) ? a : b);
const below = (id) => ORDER[Math.min(ORDER.length - 1, ORDER.indexOf(id) + 1)];
const read = (store, k) => { try { return window[store].getItem(k); } catch (e) { return null; } };
const write = (store, k, v) => { try { if (v === null) window[store].removeItem(k); else window[store].setItem(k, v); } catch (e) { /* no storage: asked again next time */ } };

/** The level for what the device says of itself. */
function reported() {
  if (!matchMedia('(pointer: coarse)').matches) return 'full';
  if (navigator.deviceMemory && navigator.deviceMemory <= 2) return 'lightest';
  return Math.min(screen.width, screen.height) >= 744 ? 'tablet' : 'light';
}
let crashed = null;   // whether the page before this one in the tab was closed by the device with a watch on it
/** The level failures here have led to, or null; forgotten after DAYS. */
function learned() {
  try {
    const was = JSON.parse(read('localStorage', KEY));
    return was && known(was.level) && Date.now() - was.at < DAYS * 864e5 ? was.level : null;
  } catch (e) { return null; }
}
// ?quality= of the address the page was opened with: the page has tidied its address by the time this file is here.
const asked = (k) => {
  try { return new URL((performance.getEntriesByType('navigation')[0] || location).name || location.href).searchParams.get(k); } catch (e) { return null; }
};
const opened = asked('quality'), sharp = asked('look') === 'sharp', shade = asked('baked') === '1';
/** What of the sharper look to draw at this level, or null for none of it. want: 'sharp', or 'plain' whatever the address says. */
export const pickLook = (quality, want) => ((want ? want === 'sharp' : sharp) ? quality.look : null);
/** Whether the watches wear the shading worked out ahead of time (kit/baked.js): ?baked=1, or what the page that mounts the viewer says. Any quality can. */
export const pickBaked = (want) => (want === undefined ? shade : !!want);
/** The level to build at now: one of QUALITY. */
export function pickQuality() {
  if (opened && known(opened)) return QUALITY[opened];
  const now = reported();
  // Only where a finger is the pointer: a desktop's tab is closed for other reasons.
  if (crashed === null) {
    crashed = now !== 'full' && read('sessionStorage', ALIVE) === '1';
    write('sessionStorage', ALIVE, null);
    if (crashed) stepDown(lower(now, learned() || now));
  }
  return QUALITY[lower(now, learned() || now)];
}
/** A try at level `from` failed for want of memory: remember the next one down. False when there is none, and on a desktop,
 *  which loses its graphics for other reasons (sleep, a driver) and is not to look worse for a week after. */
export function stepDown(from) {
  if (from === 'lightest' || reported() === 'full') return false;
  write('localStorage', KEY, JSON.stringify({ level: below(from), at: Date.now() }));
  return true;
}
/** Straight to the lightest, because the reader asked. */
export function goLightest() { write('localStorage', KEY, JSON.stringify({ level: 'lightest', at: Date.now() })); }

/** Marks this tab while a watch is in it and in sight, so that a page the device closes for memory is noticed by the one that
 *  replaces it. Returns the way to end it. */
export function watchOver() {
  pickQuality();   // reads what the last page left, first
  const mark = () => write('sessionStorage', ALIVE, document.visibilityState === 'visible' ? '1' : null), gone = () => write('sessionStorage', ALIVE, null);
  document.addEventListener('visibilitychange', mark); addEventListener('pagehide', gone); addEventListener('pageshow', mark);
  mark();
  return () => { document.removeEventListener('visibilitychange', mark); removeEventListener('pagehide', gone); removeEventListener('pageshow', mark); gone(); };
}

/** Holds the renderer to the level: what it says of its largest texture is what the watches and three.js go by. */
export function holdTo(renderer, quality) {
  const c = renderer.capabilities;
  if (quality.texture < c.maxTextureSize) c.maxTextureSize = quality.texture;
}

/** Halves a watch's data textures (a strap's leather, a brushed back) until they are within the level's size. three.js scales
 *  pictures but not data. Before the first frame, so that the full size never reaches the graphics card. */
export function shrinkData(group, quality, shared, texturesOf) {
  if (quality.texture === Infinity) return;
  const seen = new Set();
  group.traverse((o) => { for (const m of [].concat(o.material || [])) for (const t of texturesOf(m)) {
    if (!t.isDataTexture || shared.has(t) || seen.has(t.source)) continue;
    seen.add(t.source);
    let { data, width: w, height: h } = t.image || {};
    if (!(data instanceof Uint8Array || data instanceof Uint8ClampedArray) || t.mipmaps.length) continue;
    const n = data.length / (w * h);
    if (!Number.isInteger(n) || Math.max(w, h) <= quality.texture) continue;
    while (Math.max(w, h) > quality.texture && w > 1 && h > 1) {   // an odd last row or column is left out
      const W = w >> 1, H = h >> 1, to = new data.constructor(W * H * n), row = w * n;
      for (let y = 0, k = 0; y < H; y++) for (let x = 0, i = 2 * y * row; x < W; x++, i += 2 * n) for (let c = 0; c < n; c++, k++) {
        const j = i + c; to[k] = (data[j] + data[j + n] + data[j + row] + data[j + row + n] + 2) >> 2;
      }
      data = to; w = W; h = H;
    }
    t.image = { data, width: w, height: h };
    t.needsUpdate = true;
  } });
}

/** Lets go of the pictures a watch's textures were painted from, once they are on the graphics card. A watch that paints one
 *  again later (a date, a display) holds its canvas itself, and it is then found here as before; the others are collected.
 *  A watch's own copy of a kit texture (its brushing at another scale) shares the kit's picture, which the next watch still needs. */
export function forgetPictures(renderer, group, shared, texturesOf, stays = null) {
  const bySource = new Map(), kept = new Set([...shared].filter((x) => x.isTexture).map((t) => t.source));
  const each = (root, todo) => root.traverse((o) => { for (const m of [].concat(o.material || [])) for (const t of texturesOf(m)) todo(t); });
  // stays: the parts that may be put on again, whose pictures are kept.
  if (stays) for (const child of group.children) if (stays.test(child.name)) each(child, (t) => kept.add(t.source));
  each(group, (t) => { if (!shared.has(t) && !kept.has(t.source) && !t.isRenderTargetTexture && !t.isCubeTexture) {
    if (!bySource.has(t.source)) bySource.set(t.source, new Set());
    bySource.get(t.source).add(t);
  } });
  for (const [source, users] of bySource) {
    if (!source.data || typeof source.data !== 'object' || ![...users].every((t) => t.version > 0 && renderer.properties.get(t).__version === t.version)) continue;
    let ref = new WeakRef(source.data);
    Object.defineProperty(source, 'data', { configurable: true, enumerable: true, get: () => ref.deref() || null, set: (v) => { ref = v ? { deref: () => v } : { deref: () => null }; } });
  }
}
