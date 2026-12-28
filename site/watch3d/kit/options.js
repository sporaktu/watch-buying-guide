// The choices a watch can be ordered with, when they are more than its strap: case metal, bezel, bracelet, dial and so on.
// Pure logic, no page and no three.js, so it runs in node. The page draws the picker from it and the stage asks it what to build.
//
// A watch gives, in its about:
//   options: {
//     axes: [{ id: 'bezel', name: 'Bezel', choices: [{ id: 'smooth', name: 'Smooth', swatch?: '#rrggbb' }, ...] }, ...],
//                      the axes in the order the picker shows them; the first ones are the ones kept when a choice forces a change
//     models: [{ ref: '126300-0005', bezel: 'smooth', bracelet: 'oyster', ... }, ...],
//                      every version that is really sold, the default one first: a value for each axis, and its reference;
//                      was: 'fabric', what addresses called it before the watch had options (the id of a strap), still found
//                      gone: true on one the maker no longer sells, kept because the watch was built as it
//     refs: false,     optional: set when the maker publishes no reference numbers and models[].ref holds internal ids for
//                      addresses (?ref=) and prices; the page then shows only the description, never "Reference <id>"
//     reimagined: [{ ref: 'reimagined-plated-18k', of: '126300-0005', brand: 'Rolex', idea: 'Steel Datejust, plated in gold', ... }, ...],
//                      left out by nearly all: versions nobody makes, thought up here (docs/watch3d-reimagined.md). They are a list
//                      of their own so that all that reads models (counts, prices, picks, the version a watch opens with) never
//                      meets one. ref starts with reimagined- and is no maker's number; of is the real version it is a take on;
//                      idea says in a line what it is; the rest is what build() needs, as in a model
//   }
// Only what is in models can be chosen. A choice that is not sold with the rest moves to the sold version nearest to it.

/**
 * What can be changed on a watch, read from its about: the one place that says which watches are customizable. keys has every
 * version there is, the default one first, each as data/watch-prices.json names it (its reference, its strap's id, or both
 * joined by a +); words says it in a list: "114 versions", "2 straps", or '' for a watch sold one way. The night view, the
 * wrist and the light change nothing about the watch and are no part of it. tools/data.mjs asks this for every watch.
 */
export function choicesOf(about) {
  const models = about.options ? about.options.models.map((m) => m.ref) : [], straps = (about.straps || []).map((s) => s.id);
  const many = (list, name) => (list.length > 1 ? `${list.length} ${name}` : '');
  const keys = models.length && straps.length ? models.flatMap((m) => straps.map((s) => `${m}+${s}`)) : models.length ? models : straps;
  return { keys: keys.length > 1 ? keys : [], words: [many(models, 'versions'), many(straps, 'straps')].filter(Boolean).join(', ') };
}

/** What the reference of a made-up version looks like: no maker's does. */
export const MADE_UP = /^reimagined-[a-z0-9]+(?:-[a-z0-9]+)*$/i;

/** Reads a watch's options once and answers the page's and the stage's questions about them. Throws on a table that is not sound. */
export function readOptions({ axes, models, reimagined = [], refs = true }) {
  if (!axes.length || !models.length) throw new Error('options need at least one axis and one model');
  if (typeof refs !== 'boolean') throw new Error('options.refs must be true or false');
  const list = refs ? models : models.map((m) => ({ ...m, noRef: true }));
  const byRef = new Map(), seen = new Map(), plain = (ref) => String(ref).toUpperCase();     // an address may have it in small letters, as some makers do
  for (const m of list) {
    if (m.reimagined || MADE_UP.test(m.ref)) throw new Error(`${m.ref} is made up: it belongs in options.reimagined, not among the models`);
    if (byRef.has(plain(m.ref))) throw new Error(`the reference ${m.ref} is listed twice`);
    byRef.set(plain(m.ref), m);
    for (const a of axes) if (!a.choices.some((c) => c.id === m[a.id])) throw new Error(`${m.ref}: "${m[a.id]}" is not a choice of ${a.id}`);
    const key = axes.map((a) => m[a.id]).join('|');
    if (seen.has(key)) throw new Error(`${m.ref} and ${seen.get(key)} are the same choices`);
    seen.set(key, m.ref);
  }
  for (const m of list) {
    if (m.was == null) continue;
    if (byRef.has(plain(m.was))) throw new Error(`${m.ref}: "${m.was}" is another version's name already`);
    byRef.set(plain(m.was), m);
  }
  const made = reimagined.map((m) => ({ ...m, reimagined: true }));
  for (const m of made) {
    if (!MADE_UP.test(m.ref) || m.ref !== m.ref.toLowerCase()) throw new Error(`the made-up version "${m.ref}" should be called reimagined-..., in small letters, digits and hyphens`);
    if (byRef.has(plain(m.ref))) throw new Error(`the reference ${m.ref} is listed twice`);
    if (!list.some((x) => x.ref === m.of)) throw new Error(`${m.ref}: of is "${m.of}", which is not one of the models`);
    for (const k of ['idea', 'brand']) if (typeof m[k] !== 'string' || !m[k].trim()) throw new Error(`${m.ref} has no ${k}`);
    byRef.set(plain(m.ref), m);
  }
  for (const a of axes) for (const c of a.choices) if (!list.some((m) => m[a.id] === c.id)) throw new Error(`nothing is sold with ${a.id} "${c.id}"`);

  /** The model itself, or the real one a made-up version is a take on: a choice made from there leads back to what is sold. */
  const real = (m) => (m.reimagined ? byRef.get(plain(m.of)) : m);

  /** The model to show when `axis` is set to `value` on the model `from`: the one that keeps most of the rest, earlier axes first,
   *  and of those one still sold before one that is gone. */
  function choose(from, axis, value) {
    from = real(from);
    let best = null, most = -1;
    for (const m of list) {
      if (m[axis] !== value) continue;
      // each axis outweighs all the later ones together, so a change falls on the last axes first
      const kept = axes.reduce((s, a) => s * 2 + (m[a.id] === from[a.id] ? 1 : 0), 0);
      if (kept > most || (kept === most && best.gone && !m.gone)) { most = kept; best = m; }
    }
    return best;
  }

  return {
    axes, models: list, real,
    /** The made-up versions, each marked reimagined: true. */
    reimagined: made,
    first: list[0],
    /** The model the watch opens with; a family's table (kit/family.js) has one for each size. */
    firstOf: () => list[0],
    /** The model with that reference, or with that older name (was), or the made-up version called that, or null. */
    model: (ref) => byRef.get(plain(ref)) || null,
    choose,
    /** The axes, other than the one just set, on which the two models differ. */
    moved: (from, to, axis) => axes.filter((a) => a.id !== axis && real(from)[a.id] !== real(to)[a.id]),
    /** What the picker shows for one axis: every choice, which one is on (none on a made-up version), and what else each would change. */
    row(from, axis) {
      return axes.find((a) => a.id === axis).choices.map((c) => {
        const to = choose(from, axis, c.id);
        return { ...c, on: !from.reimagined && from[axis] === c.id, ref: to.ref, also: axes.filter((a) => a.id !== axis && real(from)[a.id] !== to[a.id]).map((a) => a.id) };
      });
    },
  };
}
