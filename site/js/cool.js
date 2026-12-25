// Cool movements: the watches whose movement is worth turning the watch over for, or does something you can see from the front.
//
// data/movements.json has the list, edited by hand and checked by tools/data.mjs: for each watch's id, why (one line), and where
// needed view (the view the movement shows in, the case back if left out), only (the references of the versions that have it)
// and with (what those versions have, in words). The words for the mark itself are here and nowhere else. The home page gets the
// list with the prices (watch-prices.js), in window.WBMCool, and the Picks page asks for it with its cards (picks.js).

export const COOL = 'Cool movement', COOLS = 'Cool movements';

/** The questions the pages ask of the list. Pure, so node can run it too. */
export function makeCool(list) {
  const has = (id, ref) => !!list[id] && (!list[id].only || list[id].only.includes(ref));
  const said = (c) => (c.with ? `With ${c.with}: ${c.why}` : c.why);
  return {
    word: COOL, words: COOLS,
    /** For one entry in a list, which may stand for several watches (a family's sizes): { word, why }, or null. */
    row: (ids) => { const id = [].concat(ids).find((x) => list[x]); return id ? { word: COOL, why: said(list[id]) } : null; },
    /** The mark of a watch as it is worn: { word, why, view, here, ref }, or null. here is false when only another version has the
     *  movement; ref is then the version to put on. */
    of(id, ref) {
      const c = list[id];
      if (!c) return null;
      const here = has(id, ref);
      return { word: COOL, why: here ? c.why : said(c), view: c.view || 'back', here, ref: here ? ref : c.only[0] };
    },
  };
}
