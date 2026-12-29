// What can be swapped on the truck: for each place the parts that fit there, with who makes them and what they cost (read on the makers' and
// sellers' own pages on 2026-12-28). A part's shape comes from its own module, fetched when it is first asked for; `stock` names the groups of
// the truck that make way for it.
const wheel = (kind) => (M, o) => import('./wheels.js').then(m => m.wheelSet(M, kind, o));
export const SLOTS = [
  { id: 'wheels', name: 'Wheels', stock: ['wheels forged'], items: [
    { id: 'forged', name: 'Ford beadlock-capable', about: 'Ford option 64T, 17 x 8.5 in.' },
    { id: 'standard', name: 'Ford standard', about: 'Standard on the Raptor, gloss black, 17 x 8.5 in.', make: wheel('standard') },
    { id: 'km235', name: 'KMC, black', about: 'KMC KM235 Grenade Crawl Beadlock, 17 x 8.5 in., satin black. $632 each.', note: 'KMC does not say that it fits the Raptor. It is made in the Raptor’s 6 x 135 mm bolt pattern.', make: (M, o) => import('./parts/km235.js').then(m => m.build(M, o)) },
    { id: 'km235-machined', name: 'KMC, machined', about: 'KMC KM235 Grenade Crawl Beadlock, 17 x 8.5 in., machined. $709 each.', note: 'KMC does not say that it fits the Raptor. It is made in the Raptor’s 6 x 135 mm bolt pattern.', like: 'km235', finish: 'machined' },
  ] },
  { id: 'tire', name: 'Tires', stock: ['tire ko2', 'splash'], items: [
    { id: 'ko2', name: 'BFGoodrich, 37 in.', about: 'BFGoodrich All-Terrain T/A KO2, 37 x 12.5 in., as on Ford’s own trucks.' },
    { id: 'grappler', name: 'Nitto, 40 in.', about: 'Nitto Trail Grappler M/T, 40 x 13.5 in. $599 each.', note: 'Nitto does not say that it fits the Raptor. Owners report rubbing and trimming. The spare stays at 37 in., the most Ford’s carrier is rated for.', drop: 40, make: (M, o) => import('./parts/grappler.js').then(m => m.build(M, o)) },
  ] },
  { id: 'top', name: 'Top', stock: ['top', 'top-rear'], items: [
    { id: 'hard', name: 'Hard top', about: 'Ford’s molded hard top.' },
    { id: 'supertop', name: 'Bestop soft top', about: 'Bestop Supertop, black diamond. $1,599.99.', note: 'Bestop lists the Bronco Raptor.', make: (M, o) => import('./parts/supertop.js').then(m => m.build(M, o)) },
  ] },
  { id: 'front', name: 'Front bumper', stock: ['bumper-front', 'splash'], items: [
    { id: 'stock', name: 'Ford', about: 'Ford’s steel bumper with fog lamps and tow hooks.' },
    { id: 'phantom', name: 'ADD Phantom', about: 'Addictive Desert Designs Phantom, with a 20 in. Rigid light bar. $2,498.98 without the lights.', note: 'Made for the Raptor. Replaces Ford’s front skid plate.', make: (M, o) => import('./parts/phantom-front.js').then(m => m.build(M, o)) },
    { id: 'bomber', name: 'ADD Bomber', about: 'Addictive Desert Designs Bomber, with Baja Designs lights. $1,998.98 without the lights.', note: 'Made for the Raptor. Replaces Ford’s front skid plate.', make: (M, o) => import('./parts/bomber-front.js').then(m => m.build(M, o)) },
  ] },
  { id: 'rear', name: 'Rear bumper', stock: ['bumper-rear'], items: [
    { id: 'stock', name: 'Ford', about: 'Ford’s steel bumper.' },
    { id: 'phantom', name: 'ADD Phantom', about: 'Addictive Desert Designs Phantom. $1,698.98 without the lights.', note: 'Made for the Raptor. Takes a spare of up to 37 in. on Ford’s carrier.', make: (M, o) => import('./parts/phantom-rear.js').then(m => m.build(M, o)) },
  ] },
];
/** The shape behind a choice: some choices are another finish of the same shape. */
export const shapeOf = (item) => item.like || item.id;
/** Every part that is not the truck's own, by the name its baked light goes by. */
export const EXTRAS = SLOTS.flatMap(slot => slot.items.filter(i => i.make).map(item => ({ name: `${slot.id}-${item.id}`, slot, item })));
/** Whether a group of the truck stands there when `slot` has been given a part of its own. */
export const isStock = (slot, o) => o.isGroup && slot.stock.includes(o.name);
/** Builds a part. Its group is named for its place and itself, so that no two meshes of the truck go by one name. */
export async function makePart(M, { name, item }, o) { const g = await item.make(M, o); g.name = 'part ' + name; return g; }
