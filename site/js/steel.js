// 904L steel: the 3D watches confirmed from their maker's own page to use 904L stainless steel (whole watch, or the steel parts
// of a two-tone or precious-metal-bezel model).
//
// data/steel.json has the list, edited by hand and checked by tools/data.mjs: per watch id (and per version group where a watch
// comes in several materials), words (the maker's own words for the steel), url (the maker's page that says so), date (the day it
// was read), and for two-tone or precious-metal-bezel versions parts (which parts are 904L) and tag (e.g. "904L steel and gold").
// The words for the mark itself are here and nowhere else. The home page gets the list with the prices (watch-prices.js), in
// window.WBMSteel, and the Picks page asks for it with its cards (picks.js).

export const STEEL = '904L steel';

/** The questions the pages ask of the list. Pure, so node can run it too. */
export function makeSteel(list) {
  const entries = list || {};
  const match = (id, ref) => {
    if (/^reimagined-/i.test(ref || '')) return null;   // a made-up version has no maker's steel claim
    const e = entries[id];
    if (e) {
      if (!e.versions) return e;
      const hit = ref ? e.versions.find((v) => v.refs.includes(ref)) : e.versions.find((v) => v.default);
      if (hit) return hit;
    }
    // A pick can name a reference from another size of its family (watch3d + watch3dRef).
    if (ref) {
      for (const other of Object.values(entries)) {
        if (!other.versions) continue;
        const hit = other.versions.find((v) => v.refs.includes(ref));
        if (hit) return hit;
      }
    }
    return null;
  };
  return {
    word: STEEL,
    /** For one entry in a watch list, which may stand for several watches (a family's sizes): { word, why }, or null. */
    row(ids) {
      const all = [].concat(ids), present = all.filter((id) => entries[id]);
      if (!present.length) return null;
      const groups = present.flatMap((id) => entries[id].versions || [entries[id]]);
      const full = groups.filter((g) => !g.parts), partial = groups.filter((g) => g.parts);
      const excluded = present.length < all.length || present.some((id) => entries[id].some);
      const base = full.length ? full[0].words : [...new Set(partial.map((g) => g.words))].join(' / ');
      const white = partial.some((g) => /white gold/i.test(g.tag || ''));
      const two = white ? 'two-tone and gold-bezel' : 'two-tone';
      let why;
      if (full.length && !partial.length && !excluded) why = base;
      else if (full.length && partial.length && !excluded) why = `${base}; steel parts only on ${two} versions`;
      else if (full.length && partial.length && excluded) why = `${base} on steel versions; steel parts only on ${two}`;
      else if (full.length && !partial.length && excluded) why = `${base}, on steel versions only`;
      else if (!excluded) why = `${base} — ${partial[0].parts}`;
      else why = `${base} — steel parts only, on select versions`;
      return { word: STEEL, why };
    },
    /** The mark of a watch as it is worn: { word, words, parts, detail, url, date }, or null. */
    of(id, ref) {
      const g = match(id, ref);
      if (!g) return null;
      return {
        word: g.tag || STEEL,
        words: g.words,
        parts: g.parts || '',
        detail: g.parts ? `${g.words} — ${g.parts}` : g.words,
        url: g.url,
        date: g.date,
      };
    },
  };
}
