// The open hand's skin, worked out before it is asked for, on a thread of its own (kit/work.js): it takes a second and a half
// on a fast computer and several on a phone, and the page would stand still for as long. wrist.js asks for it once the watch
// is on the wrist, and waits for it if the hand is wanted sooner. Without a worker it is worked out when it is wanted.

import { rng, work, moduleAt } from './work.js';
import { MAN, makeArm } from './wrist-arm.js';
import { open, palmMap } from './wrist-open.js';

/** In the worker: { mesh: the open hand's armMesh(), palm: its palmMap() }. is: 'm' or 'f' (kit/wrist-look.js). */
export async function makeOpen(is) {
  const form = is === 'f' ? (await import(moduleAt('./wrist-woman.js', import.meta.url))).WOMAN : MAN, mesh = makeArm(open(form)).armMesh(), palm = palmMap(rng(PALM_SEED));
  return { value: { mesh, palm }, transfer: [...['position', 'normal', 'finger', 'open', 'index'].map((n) => mesh[n].buffer), palm.data.buffer] };
}
/** In the worker: the hand that holds the cup of the scene `latte`, and the cup: gripped() of wrist-latte.js. */
export async function makeGrip(is) {
  const [form, L] = await Promise.all([is === 'f' ? import(moduleAt('./wrist-woman.js', import.meta.url)).then((m) => m.WOMAN) : MAN, import(moduleAt('./wrist-latte.js', import.meta.url))]), value = L.gripped(makeArm(L.grip(form, is)), is);
  return { value, transfer: [...Object.values(value.mesh), ...Object.values(value.clay), value.art.data].filter((a) => ArrayBuffer.isView(a)).map((a) => a.buffer) };
}
export const gripAhead = (is) => work(moduleAt('./wrist-ahead.js', import.meta.url), 'makeGrip', [is], { fallback: () => null }).catch(() => null);
export const PALM_SEED = 7;
/** The same as a promise, or of null where no worker answers. */
export const openAhead = (is) => work(moduleAt('./wrist-ahead.js', import.meta.url), 'makeOpen', [is], { fallback: () => null }).catch(() => null);
