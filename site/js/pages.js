// The site's pages, in the order the navigation shows them: the one list of them. The floating bar (nav.js) draws from it,
// tools/embeds.mjs writes each page's own row of links and share tags from it, and tools/data.mjs checks that the service
// worker (sw.js) and the offline list have them all. A watch's page (watch/<id>/) is the home page opened on that watch, and
// a brand's page (brand/<slug>/) has the map and the list together, so neither is in the list.
//   id     the page's name in <html data-page>
//   path   its address under the site's root
//   label  its name in the navigation
export const PAGES = [
  {id: 'home', path: '', label: '3D watches'},
  {id: 'guide', path: 'how-to-buy/', label: 'How to buy'},
  {id: 'picks', path: 'picks/', label: 'Picks'},
  {id: 'lab', path: 'try-them-out/', label: 'Try them out'},
  {id: 'brands', path: 'brands/', label: 'Every brand'},
  {id: 'map', path: 'map/', label: 'Brand map'},
  {id: 'benchmarks', path: 'benchmarks/', label: 'Benchmarks'},
];
export const pathOf = id => PAGES.find(p => p.id === id).path;
