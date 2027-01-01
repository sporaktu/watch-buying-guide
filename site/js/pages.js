// The site's pages, in the order the navigation shows them: the one list of them. The floating bar (nav.js) draws from it,
// tools/embeds.mjs writes each page's own row of links and share tags from it, and tools/data.mjs checks that the service
// worker (sw.js) and the offline list have them all. A watch's page (watch/<id>/) is the home page opened on that watch, and
// a brand's page (brand/<slug>/) has the map and the list together, so neither is in the list.
//   id     the page's name in <html data-page>
//   path   its address under the site's root
//   label  its name in the navigation
//   title  its name in the tab, before the site's (tools/data.mjs checks each page's <title> against it)
export const PAGES = [
  {id: 'home', path: '', label: '3D watches'},
  {id: 'guide', path: 'how-to-buy/', label: 'How to buy', title: 'How to buy a watch'},
  {id: 'picks', path: 'picks/', label: 'Picks', title: 'Standout picks'},
  {id: 'lab', path: 'common-complications/', label: 'Common complications', title: 'Common complications'},
  {id: 'brands', path: 'brands/', label: 'Brands', title: 'Brands'},
  {id: 'map', path: 'map/', label: 'Brand map', title: 'Brand map: cost vs. desirability'},
  {id: 'hq', path: 'headquarters/', label: 'Headquarters', title: 'Brand headquarters on a world map'},
  {id: 'benchmarks', path: 'benchmarks/', label: 'Benchmarks', title: 'Benchmarks'},
  {id: 'side', path: 'side-projects/', label: 'Side projects', title: 'Side projects'},
  {id: 'legal', path: 'legal/', label: 'Legal', title: 'Legal'},
];
// Addresses a page used to have. tools/embeds.mjs writes a small page at each that sends the reader on, keeping the rest of the
// address (go.js does the sending; sw.js does it offline).
export const MOVED = {'try-them-out/': 'lab'};
export const pathOf = id => PAGES.find(p => p.id === id).path;
