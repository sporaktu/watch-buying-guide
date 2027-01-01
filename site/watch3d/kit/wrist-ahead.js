// The arm's skin and the open hand's, worked out before they are asked for, on a thread of their own (kit/work.js): each takes a
// second and a half on a fast computer and several on a phone, and the page would stand still for as long. A page that opens on the
// wrist asks for the arm while the watch is still being built (soonOn() in wrist.js); wrist.js asks for the hand once the watch
// is on the wrist, and waits for it if it is wanted sooner. Without a worker each is worked out when it is wanted. What is left to do
// for the hand needs the watch itself, and is done between the frames (layAhead() in wrist.js).

import { rng, work, moduleAt } from './work.js';
import { MAN, makeArm } from './wrist-arm.js';
import { open, palmMap } from './wrist-open.js';

/** In the worker: { mesh: the open hand's armMesh(), palm: its palmMap(), hairs: the arm's hairs(), table: its palm's heights }. is: 'm' or 'f' (kit/wrist-look.js). */
export async function makeOpen(is) {
  const form = is === 'f' ? (await import(moduleAt('./wrist-woman.js', import.meta.url))).WOMAN : MAN, arm = makeArm(open(form)), mesh = arm.armMesh(), palm = palmMap(rng(PALM_SEED)), hairs = arm.hairs(rng(HAIR_SEED));
  return { value: { mesh, palm, hairs, table: arm.table }, transfer: [...['position', 'normal', 'finger', 'open', 'index'].map((n) => mesh[n].buffer), palm.data.buffer, arm.table.buffer] };
}
export const SKIN_SEED = 5, HAIR_SEED = 9;
/** In the worker: { mesh: the armMesh() of the arm that wears the watch, maps: its skinMaps() }; without the mesh, for a hand that is round something, { maps }. */
export async function makePlain(is, round) {
  const form = is === 'f' ? (await import(moduleAt('./wrist-woman.js', import.meta.url))).WOMAN : MAN, arm = makeArm(form), mesh = round ? null : arm.armMesh(), maps = arm.skinMaps(rng(SKIN_SEED));
  return { value: { mesh, maps }, transfer: [...(mesh ? ['position', 'normal', 'finger', 'open', 'index'].map((n) => mesh[n].buffer) : []), ...[maps.under, maps.tone, maps.grain].map((a) => a.buffer)] };
}
export const plainAhead = (is, round) => work(moduleAt('./wrist-ahead.js', import.meta.url), 'makePlain', [is, round], { fallback: () => null }).catch(() => null);
/** In the worker: the hand that holds the cup of the scene `latte`, and the cup: gripped() of wrist-latte.js. */
export async function makeGrip(is) {
  const [form, L] = await Promise.all([is === 'f' ? import(moduleAt('./wrist-woman.js', import.meta.url)).then((m) => m.WOMAN) : MAN, import(moduleAt('./wrist-latte.js', import.meta.url))]), value = L.gripped(makeArm(L.grip(form, is)), is);
  return { value, transfer: [...Object.values(value.mesh), ...Object.values(value.clay), value.art.data].filter((a) => ArrayBuffer.isView(a)).map((a) => a.buffer) };
}
export const gripAhead = (is) => work(moduleAt('./wrist-ahead.js', import.meta.url), 'makeGrip', [is], { fallback: () => null }).catch(() => null);
export const PALM_SEED = 7;
/** The same as a promise, or of null where no worker answers. */
export const openAhead = (is) => work(moduleAt('./wrist-ahead.js', import.meta.url), 'makeOpen', [is], { fallback: () => null }).catch(() => null);
