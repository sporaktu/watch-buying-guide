// What can be swapped on the truck: for each place the parts that fit there, with who makes them and what they cost (read on the makers' and
// sellers' own pages on 2026-12-28). A part's shape comes from its own module, fetched when it is first asked for; `stock` names the groups of
// the truck that make way for it.
import { LIFTS } from './lifts.js';
import { TRIMS } from './trims.js';
import { overhead, only } from '../cuts.js';
import { nose } from './room.js';
const ground = (id) => (M, o) => import('./parts/terrain.js').then(m => m[id](M, o));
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
  { id: 'suspension', name: 'Suspension', stock: ['shocks-front', 'shocks-rear'], items: [
    { id: 'standard', name: 'Ford FOX 3.1', about: 'Ford’s FOX 3.1 Live Valve coil-overs, 13 in. of travel in front, 14 in. behind.' },
    { id: 'eibach', name: 'Eibach leveling springs', about: 'Eibach Pro-Lift-Kit E30-35-063-01-20, two front springs. Raises the front 1.1 in. $399.', note: 'Eibach lists the Bronco Raptor. Ford’s shocks stay.', lift: LIFTS.eibach, make: (M, o) => import('./parts/kits.js').then(m => m.eibach(M, o)) },
    { id: 'rpg', name: 'RPG collars, 2 in.', about: 'RPG Offroad spring perch collars BRCA0041, front and rear. Raises the front 2 in. $558.', note: 'Made for the Raptor. RPG gives no figure for the rear; it is shown 0.9 in. higher, which levels the truck. Ford’s springs and shocks stay.', lift: LIFTS.rpg, make: (M, o) => import('./parts/kits.js').then(m => m.rpg(M, o)) },
    { id: 'king', name: 'King 3.0 coil-overs', about: 'King 3.0 internal bypass coil-overs, 33700-122A in front and 33700-123A behind. $9,100 for all four.', note: 'Made for the Raptor. Their height is set by hand; they are shown 2 in. up in front and 0.9 in. behind. RPG, which sells them, says that an extra part is needed to keep Ford’s drive modes.', lift: LIFTS.king, make: (M, o) => import('./parts/kits.js').then(m => m.king(M, o)) },
  ] },
  { id: 'interior', name: 'Interior', stock: [], trims: true, items: TRIMS.map(({ id, name, about }) => ({ id, name, about })) },
  { id: 'doors', name: 'Doors', stock: ['doors', 'door-handles', 'door-cards'], items: [
    { id: 'ford', name: 'Ford’s doors', about: 'Ford’s own four doors, with frameless glass.' },
    { id: 'off', name: 'Doors off', about: 'All four doors lifted off. The mirrors stay: they stand on the body.', make: (M, o) => import('./openings.js').then(m => m.off(M, o)) },
    { id: 'tube', name: 'Rough Country tube doors', about: 'Rough Country tube doors, all four. $899.95.', note: 'Rough Country lists the Bronco Raptor but shows them only on a regular Bronco. For off-road use only.', make: (M, o) => Promise.all([import('./openings.js'), import('./parts/tubedoors.js')]).then(([m, t]) => { const g = m.off(M, { ...o, name: 'openings-tube' }); g.add(t.build(M, o)); return g; }) },
  ] },
  { id: 'top', name: 'Top', stock: ['top', 'top-front', 'top-rear', 'top-lining', 'top-lining-front'], items: [
    { id: 'hard', name: 'Hard top', about: 'Ford’s molded hard top.' },
    { id: 'front', name: 'Front panels off', about: 'The two roof panels over the front seats lifted out.', stock: ['top-front', 'top-lining-front'], make: (M, o) => import('./opentop.js').then(m => m.front(M, o)) },
    { id: 'off', name: 'Top off', about: 'The whole hard top lifted off. The roll structure stays.', make: (M, o) => import('./opentop.js').then(m => m.off(M, o)) },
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
  { id: 'terrain', name: 'Terrain', stock: [], items: [
    { id: 'flat', name: 'Flat floor', about: 'The studio floor.' },
    { id: 'boulder', name: 'Boulder', about: 'The driver’s front wheel stands on a boulder. Stabilizer bar disconnected, tires let down.', make: ground('boulder') },
    { id: 'ditch', name: 'Cross-axle ditch', about: 'One front wheel and the opposite rear wheel stand on the banks of a washout, and the other rear wheel hangs in the air. Stabilizer bar disconnected, tires let down.', make: ground('ditch') },
    { id: 'ledge', name: 'Rock ledge', about: 'Both front wheels have climbed a sandstone ledge. Stabilizer bar disconnected, tires let down.', make: ground('ledge') },
    { id: 'slope', name: 'Side slope', about: 'Along a 20° hillside. Stabilizer bar connected, as on the road.', make: ground('slope') },
    { id: 'ramp', name: 'Flex ramp', about: 'One front wheel up a 20° ramp, as far as the 723 points reported for this truck. The opposite rear wheel hangs just clear of the floor. Stabilizer bar disconnected.', make: ground('ramp') },
  ] },
];
/** What bolts on and comes off again, each by itself. `stock` makes way for it; `off` names the add-ons that need the same place; `needs` says which part
 *  has to be on the truck for it (slot: choice). */
export const ADDONS = [
  { id: 'lightbar', name: 'Rigid windshield light bar', price: '$895', about: 'Ford Performance by Rigid, M-15200K-BRL. $895.', note: 'Ford lists it as compatible with the Bronco Raptor.', off: ['roofbar', 'rack'], make: (M, o) => import('./parts/lightbar.js').then(m => m.build(M, o)) },
  { id: 'roofbar', name: 'Baja Designs roof lights', price: '$2,141.95', about: 'Baja Designs XL Linkable roof kit, eight XL Sport lamps. From $2,141.95.', note: 'Baja Designs lists the Bronco Raptor.', off: ['lightbar', 'rack'], make: (M, o) => import('./parts/roofbar.js').then(m => m.build(M, o)) },
  { id: 'pillar', name: 'Baja Designs pillar lights', price: '$951.95', about: 'Baja Designs XL80 A-pillar kit, two lamps. From $951.95.', note: 'Baja Designs lists the Bronco Raptor.', make: (M, o) => import('./parts/pillar.js').then(m => m.build(M, o)) },
  { id: 'winch', name: 'Warn winch', price: '$1,079.98', about: 'Warn VR EVO 10-S, $729.99, on Turn Offroad’s winch plate, $349.99.', note: 'Turn Offroad lists the plate for the Raptor’s own bumper. Warn does not say that the winch fits the Raptor. Ford’s parking sensors have to move.', needs: { front: 'stock' }, stock: ['tow-hooks'], make: (M, o) => import('./parts/winch.js').then(m => m.build(M, o)) },
  { id: 'rack', name: 'DV8 roof rack', price: '$999.99', about: 'DV8 Offroad roof rack, RRBR-02. $999.99.', note: 'DV8 shows it on a Raptor. It needs Ford’s hard top, and DV8 says that it does not fit a painted one.', needs: { top: 'hard' }, off: ['lightbar', 'roofbar'], make: (M, o) => import('./parts/rack.js').then(m => m.build(M, o)) },
  { id: 'sliders', name: 'RTR rock sliders', price: '$999.99', about: 'RTR rock sliders for four doors. $999.99.', note: 'RTR lists the Bronco Raptor. They take the place of Ford’s steps.', stock: ['step'], make: (M, o) => import('./parts/sliders.js').then(m => m.build(M, o)) },
  { id: 'grille', name: 'RTR grille', price: '$799.99', about: 'RTR grille with LED lights. $799.99, sold out when this was checked.', note: 'RTR shows it on a Raptor. Ford’s headlamps stay.', stock: ['grille'], make: (M, o) => import('./parts/rtr-grille.js').then(m => m.build(M, o)) },
  { id: 'xbrace', name: 'IAG tailgate brace', price: '$699.99', about: 'IAG X-Brace for the spare’s carrier. $699.99.', note: 'Made for the Raptor. It takes the place of both of Ford’s tailgate hinges.', stock: ['gate-hinge'], make: (M, o) => import('./parts/xbrace.js').then(m => m.build(M, o)) },
];
/** The groups of the truck that make way for a choice. */
export const stockOf = (slot, item) => item.stock || slot.stock;
/** The shape behind a choice: some choices are another finish of the same shape. */
export const shapeOf = (item) => item.like || item.id;
/** Every part that is not the truck's own, by the name its baked light goes by. */
export const EXTRAS = [...SLOTS.flatMap(slot => slot.items.filter(i => i.make).map(item => ({ name: `${slot.id}-${item.id}`, slot: { ...slot, stock: stockOf(slot, item) }, item }))), ...ADDONS.map(item => ({ name: `add-${item.id}`, slot: { id: 'add', stock: item.stock || [] }, item }))];
/** Whether a group of the truck stands there when `slot` has been given a part of its own. */
export const isStock = (slot, o) => o.isGroup && slot.stock.includes(o.name);
/** Builds a part. Its group is named for its place and itself, so that no two meshes of the truck go by one name. */
export async function makePart(M, { name, item }, o) { const g = await item.make(M, o); g.name = 'part ' + name; return /^(top-|add-(roofbar|rack|lightbar|pillar))/.test(name) ? overhead(g, !name.startsWith('top-')) : name === 'add-winch' ? only(g, (p) => !(p.x > 3700 && Math.abs(p.z) < 0.5 * (p.x + 900))) : name === 'add-grille' ? only(g, nose) : name === 'add-xbrace' ? only(g, (p) => p.x > 3400) : g; }      // the winch: never seen from behind the truck, tried from 2,900 places; the grille: not from low behind; the brace: the body hides it
