// The sizes of one model as one set of options. Each size is a watch of its own (its folder, its about.options); a family
// (window.WBMFamilies in site/watches.js) says which watches belong together. Here their options become one table with the
// size as its first axis, which the picker (kit/picker.js), the stage and the compare view use as they would one watch's.
// Pure logic, no page and no three.js, so it runs in node.
//
// It answers as readOptions (kit/options.js) does, and besides:
//   a model has a watch: the id of the size it belongs to. Its reference is its own in the whole family.
//   firstOf(watch)     the model that size opens with
//   row()              a choice the size showing is not sold with is marked hidden: only Size changes the size
// Changing the size keeps every other choice if the new size is sold with them all. If not, it goes to the version that
// keeps most of them, the first axes first, and of those to the one whose dots are nearest in colour to the ones it lost.
import { readOptions } from './options.js';

export const SIZE = 'size';

/** The family of a watch among `families` (window.WBMFamilies), or null. */
export const familyOf = (families, watch) => (families || []).find((f) => f.sizes.some((s) => s.watch === watch)) || null;

const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const apart = (a, b) => { const p = rgb(a), q = rgb(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };

/** One list of choices out of the sizes' own, each choice once, in the order the sizes have them and each group in one piece. */
function merge(lists, where) {
  const all = [];
  for (const list of lists) {
    let after = -1;   // where the choice before this one in its own list stands
    for (const c of list) {
      const at = all.findIndex((x) => x.id === c.id);
      if (at < 0) {
        // One the others lack goes behind the one it follows; as the first of its group, to that group's head, or past the
        // group before it.
        if (after >= 0 && all[after].group !== c.group) {
          const head = all.findIndex((x) => x.group === c.group);
          if (head >= 0) after = head - 1; else while (after + 1 < all.length && all[after + 1].group === all[after].group) after++;
        }
        all.splice(++after, 0, c);
      } else {
        for (const k of ['name', 'phrase', 'group']) if (all[at][k] !== c[k]) throw new Error(`${where} "${c.id}": its ${k} is "${all[at][k]}" in one size and "${c[k]}" in another`);
        after = at;
      }
    }
  }
  return all;
}

/** Joins the sizes of `family`. optionsOf: the about.options of each size's watch, by id. Throws on tables that do not fit together. */
export function joinSizes(family, optionsOf) {
  const parts = family.sizes.map((s) => {
    const given = optionsOf[s.watch];
    if (!given) throw new Error(`${family.id}: ${s.watch} has no options; a size with one version has a table of one`);
    return { ...s, sold: readOptions(given) };
  });
  const [head, ...rest] = parts;
  for (const p of rest) {
    const same = p.sold.axes.length === head.sold.axes.length && p.sold.axes.every((a, i) => a.id === head.sold.axes[i].id && a.name === head.sold.axes[i].name);
    if (!same) throw new Error(`${family.id}: ${p.watch} has other axes than ${head.watch}`);
  }
  if (head.sold.axes.some((a) => a.id === SIZE)) throw new Error(`${family.id}: "${SIZE}" is the family's own axis`);
  const axes = [
    { id: SIZE, name: 'Size', choices: parts.map((p) => ({ id: p.watch, name: p.name, phrase: p.name })) },
    ...head.sold.axes.map((a, i) => ({ ...a, choices: merge(parts.map((p) => p.sold.axes[i].choices), `${family.id}: ${a.id}`) })),
  ];
  const every = (list) => parts.flatMap((p) => p.sold[list].map((m) => ({ ...m, [SIZE]: p.watch, watch: p.watch })));
  const all = readOptions({ axes, models: every('models'), reimagined: every('reimagined') });
  const own = axes.slice(1), part = new Map(parts.map((p) => [p.watch, p]));
  const swatch = (axis, id) => (axis.choices.find((c) => c.id === id) || {}).swatch;

  function toSize(from, watch) {
    let best = null, most = -1, near = 0;
    for (const m of all.models) {
      if (m.watch !== watch) continue;
      let kept = 0, off = 0;
      for (const a of own) {
        const same = m[a.id] === from[a.id];
        kept = kept * 2 + (same ? 1 : 0);
        const x = same ? null : swatch(a, m[a.id]), y = same ? null : swatch(a, from[a.id]);
        if (x && y) off += apart(x, y);
      }
      if (kept > most || (kept === most && off < near)) { most = kept; near = off; best = m; }
    }
    return best;
  }
  /** As readOptions' choose; null for a choice the size of `from` is not sold with. */
  function choose(from, axis, value) {
    if (axis === SIZE) return value === from.watch ? from : toSize(all.real(from), value);
    const to = part.get(from.watch).sold;
    if (!to.models.some((m) => m[axis] === value)) return null;
    return all.model(to.choose(from, axis, value).ref);
  }

  return {
    ...all, choose,
    family: family.id,
    firstOf: (watch) => (part.has(watch) ? all.model(part.get(watch).sold.first.ref) : null),
    row: (from, axis) => axes.find((a) => a.id === axis).choices.map((c) => {
      const to = choose(from, axis, c.id);
      return to ? { ...c, on: from[axis] === c.id && (axis === SIZE || !from.reimagined), ref: to.ref, also: all.moved(from, to, axis).map((a) => a.id) } : { ...c, on: false, ref: null, also: [], hidden: true };
    }),
  };
}
