// The seats Ford offers on the 2026 truck: names, what comes with each, and its colours, read off Ford's pictures of each and photographs of the trucks.
/** The three trims [R]: hide, the ribbed or dotted middle, the upper panel, thread. */
export const TRIMS = [
  { id: 'vinyl', name: 'Black vinyl', about: 'Black Onyx marine-grade vinyl with rubber floors. Standard on the Raptor.', hide: '#222325', suede: '#212224', smooth: true, cloth: { kind: 'hex', back: '#0c0d0f', dot: '#4d545c' }, thread: '#8f8b72', carpet: false, pad: '#1b1c1e', mark: '#1a1b1d' },
  { id: 'leather', name: 'Black leather', about: 'Black Onyx leather and vinyl with carpet and power front seats. $2,495 on a dealer’s 2026 price list.', hide: '#202123', suede: '#282829', cloth: { kind: 'dot', back: '#2b2826', dot: '#a99f90' }, thread: '#a89f7c', carpet: true, pad: '#1b1c1e', mark: '#1c1c1d' },
  { id: 'blue', name: 'Blue leather', about: 'Blue and Black Onyx leather and vinyl with carpet and power front seats. $2,995 on a dealer’s 2026 price list.', hide: '#14263c', suede: '#1d2634', cloth: { kind: 'dot', back: '#131b2b', dot: '#8d2c2a', glow: '#4c1820' }, thread: '#c8402c', carpet: true, pad: '#14253a', mark: '#151d29', fascia: '#47464a' },
];
