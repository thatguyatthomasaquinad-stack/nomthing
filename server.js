'use strict';
/* NomNova! single-file server bundle (modules inlined) */
const __defs={};const __cache={};
function __req(n){if(__cache[n])return __cache[n].exports;const m={exports:{}};__cache[n]=m;__defs[n](m,m.exports);return m.exports;}
__defs["shared"]=function(module,exports){
/* NomNova! shared data + deterministic helpers (used by server AND client) */
(function (root) {
  'use strict';
  const W = 18, H = 12, T = 48;
  const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]]; // 0=right 1=down 2=left 3=up
  const THEME = {
    title: 'NomNova!',
    sub: 'The Intergalactic Greasy Spoon',
    dish: 'Glitch Burger',
  };

  /* ---------------- FOOD ---------------- */
  // chop: seconds to chop (base counter). cookFrom: state that can be cooked. dev: hob|fryer
  const FOOD = {
    patty:   { name: 'Glitch Patty',  color: '#b5523b', cookFrom: 'raw',     dev: 'hob',   cookT: 3.5, burnT: 4.5, start: 'raw' },
    bun:     { name: 'Cosmic Bun',    color: '#e0a458', start: 'ready' },
    lettuce: { name: 'Moon Lettuce',  color: '#7bd35a', chop: 1.5, start: 'raw' },
    onion:   { name: 'Plasma Onion',  color: '#c968e8', chop: 1.5, cookFrom: 'chopped', dev: 'hob',   cookT: 3.0, burnT: 4.5, start: 'raw' },
    potato:  { name: 'Rad Potato',    color: '#d9b25f', chop: 1.5, cookFrom: 'chopped', dev: 'fryer', cookT: 4.0, burnT: 4.0, start: 'raw' },
    tortilla:{ name: 'Nuke Tortilla', color: '#f0c14b', chop: 1.5, cookFrom: 'chopped', dev: 'fryer', cookT: 3.0, burnT: 4.0, start: 'raw' },
    gelato:  { name: 'Cryo Gelato',   color: '#7fd6ff', chop: 1.5, start: 'raw' },
  };
  // dish names for finished states
  const PART_NAME = {
    'bun:ready': 'Bun', 'patty:cooked': 'Patty', 'lettuce:chopped': 'Moon Lettuce', 'onion:cooked': 'Plasma Onion',
    'potato:cooked': 'Radioactive Fries', 'tortilla:cooked': 'Nuclear Nachos', 'gelato:chopped': 'Cryo-Gelato',
  };
  const PLATE_CAT = {
    'bun:ready': 'main', 'patty:cooked': 'main', 'lettuce:chopped': 'main', 'onion:cooked': 'main', 'potato:cooked': 'main',
    'tortilla:cooked': 'app', 'gelato:chopped': 'dessert',
  };
  const partKey = (f) => f.i + ':' + f.s;
  function newFood(i) { return { k: 'f', i, s: FOOD[i].start, p: 0 }; }
  function newPlate() { return { k: 'p', d: 0, n: 1, c: [] }; }
  function plateCanAdd(pl, key) {
    if (!pl || pl.k !== 'p' || pl.d) return false;
    const cat = PLATE_CAT[key];
    if (!cat) return false;
    if (pl.c.length) {
      const c0 = PLATE_CAT[pl.c[0]];
      if (c0 !== cat) return false;
      if (cat !== 'main') return false;
    }
    const dup = pl.c.filter((x) => x === key).length;
    if (key === 'patty:cooked') return dup < 2;
    return dup < 1;
  }
  const dishKey = (parts) => parts.slice().sort().join('|');

  /* ---------------- APPLIANCES ---------------- */
  // cat: color group. sh: shape hint for renderer
  const AP = {
    counter:        { name: 'Counter', cost: 15, desc: 'Holds items. Hold E to chop.', col: '#a98e6b' },
    workstation:    { name: 'Workstation', cost: 40, desc: 'Counter that chops 2x faster.', col: '#8aa0b8' },
    prep:           { name: 'Prep Station', cost: 35, desc: 'Stacks up to 4 identical prepared items.', col: '#79a77a' },
    frozen_prep:    { name: 'Frozen Prep Station', cost: 70, desc: 'Prep stack that survives overnight.', col: '#8ad0e8' },
    hob:            { name: 'Hob', cost: 45, desc: 'Cooks patties & onions. Burns if left!', col: '#555a66' },
    safety_hob:     { name: 'Safety Hob', cost: 90, desc: '0.75x speed, NEVER burns food.', col: '#4a7a62' },
    danger_hob:     { name: 'Danger Hob', cost: 70, desc: '2x speed, burns in 2s if left!', col: '#8a3b3b' },
    fryer:          { name: 'Deep Fryer', cost: 55, desc: 'Fries chopped potatoes & tortillas.', col: '#c08a2e' },
    mixer:          { name: 'Mixer', cost: 90, desc: 'Auto-chops raw ingredients.', col: '#6e6ea8' },
    rapid_mixer:    { name: 'Rapid Mixer', cost: 140, desc: 'Auto-chops fast.', col: '#7d6ec7' },
    heated_mixer:   { name: 'Heated Mixer', cost: 200, desc: 'Auto-chops AND cooks.', col: '#c76e6e' },
    starter_sink:   { name: 'Starter Sink', cost: 25, desc: 'Hold E to scrub dirty plates (2.5s).', col: '#6aa6c9' },
    sink:           { name: 'Sink', cost: 40, desc: 'Scrub plates (2.0s).', col: '#5b9ac4' },
    power_sink:     { name: 'Power Sink', cost: 70, desc: 'Scrub plates fast (1.2s).', col: '#3f8bd0' },
    soaking_sink:   { name: 'Soaking Sink', cost: 110, desc: 'Auto-cleans 1 plate / 5s.', col: '#55b8c9' },
    dishwasher:     { name: 'Dishwasher', cost: 150, desc: 'Holds 4. Press E: 6s cycle cleans all.', col: '#9aa8b8' },
    bin:            { name: 'Bin', cost: 15, desc: 'Destroys items. Holds 4, E to empty.', col: '#6b6b73' },
    compactor:      { name: 'Compactor Bin', cost: 45, desc: 'Crushes 4x more before emptying.', col: '#7b6b5a' },
    incinerator:    { name: 'Incinerator', cost: 90, desc: 'Burns anything instantly.', col: '#a24a2a' },
    grabber:        { name: 'Grabber', cost: 50, desc: 'Moves items from behind to front (1.2s).', col: '#d6a935' },
    smart_grabber:  { name: 'Smart Grabber', cost: 90, desc: 'E with item: filter to that item+state.', col: '#e0c240' },
    corner_grabber: { name: 'Corner Grabber', cost: 70, desc: 'Pulls behind, outputs 90 deg right.', col: '#d68a35' },
    combiner:       { name: 'Combiner', cost: 80, desc: 'Merges pushed item into the item it faces.', col: '#b86ed6' },
    portioner:      { name: 'Portioner', cost: 80, desc: 'Portions 1 item from adjacent prep stack onto plate.', col: '#6ed6a0' },
    teleporter:     { name: 'Teleporter', cost: 160, desc: 'Paired pads warp items instantly.', col: '#7a5af0' },
    ordering_terminal: { name: 'Ordering Terminal', cost: 100, desc: 'E: take next table order remotely.', col: '#4aa8e0' },
    floor_buffer:   { name: 'Floor Buffer Dock', cost: 130, desc: 'Robot mop that cleans floor mess.', col: '#58c0a0' },
    blueprint_cabinet: { name: 'Blueprint Cabinet', cost: 60, desc: 'Stores a blueprint overnight.', col: '#8a6a4a' },
    research_desk:  { name: 'Research Desk', cost: 120, desc: 'Hold E (3s): upgrade adjacent cabinet blueprint.', col: '#4a6ac0' },
    copying_desk:   { name: 'Copying Desk', cost: 120, desc: 'Hold E (4s): duplicate adjacent cabinet blueprint.', col: '#6ac04a' },
    discount_desk:  { name: 'Discount Desk', cost: 100, desc: 'Hold E (3s): halve adjacent blueprint price.', col: '#c0a04a' },
    booking_desk:   { name: 'Booking Desk', cost: 90, desc: 'E: call the next customer wave early for bonus coins.', col: '#c04a8a' },
    plate_stack:    { name: 'Plate Stack', cost: 20, desc: 'Infinite clean plates.', col: '#e8e8ee' },
    auto_plate_stack: { name: 'Auto-Plate Stack', cost: 60, desc: 'Holds 8 plates, refills daily, accepts clean plates.', col: '#d0d8f0' },
    patty_crate:    { name: 'Patty Crate', cost: 30, desc: 'Infinite Glitch Patties.', col: '#b5523b', crate: 'patty' },
    bun_crate:      { name: 'Bun Crate', cost: 30, desc: 'Infinite Cosmic Buns.', col: '#e0a458', crate: 'bun' },
    lettuce_crate:  { name: 'Lettuce Crate', cost: 30, desc: 'Infinite Moon Lettuce.', col: '#7bd35a', crate: 'lettuce' },
    onion_crate:    { name: 'Onion Crate', cost: 30, desc: 'Infinite Plasma Onions.', col: '#c968e8', crate: 'onion' },
    potato_crate:   { name: 'Potato Crate', cost: 30, desc: 'Infinite Rad Potatoes.', col: '#d9b25f', crate: 'potato' },
    tortilla_crate: { name: 'Tortilla Crate', cost: 30, desc: 'Infinite Nuke Tortillas.', col: '#f0c14b', crate: 'tortilla' },
    gelato_crate:   { name: 'Gelato Tub', cost: 30, desc: 'Infinite Cryo Gelato.', col: '#7fd6ff', crate: 'gelato' },
    table:          { name: 'Dining Table', cost: 20, desc: '2 seats. Adjacent tables merge into 3-4 seat booths.', col: '#b98a5e', table: true },
    metal_table:    { name: 'Metal Table', cost: 50, desc: 'Fireproof. Guests skip side-dish requests.', col: '#9aa3ad', table: true },
    bar_table:      { name: 'Bar Table', cost: 15, desc: '1 seat. Fast eating, no mess, low patience.', col: '#7a5a8a', table: true },
    fancy_table:    { name: 'Fancy Tablecloth Table', cost: 55, desc: '+50% payout, -25% patience.', col: '#d85a7a', table: true },
  };
  const TABLE = {
    table:       { seats: 2, pat: 1.0,  pay: 1.0, eat: 4.0, mess: true,  fireproof: false, noSide: false },
    metal_table: { seats: 2, pat: 1.0,  pay: 1.0, eat: 4.0, mess: true,  fireproof: true,  noSide: true  },
    bar_table:   { seats: 1, pat: 0.8,  pay: 1.0, eat: 2.5, mess: false, fireproof: false, noSide: false },
    fancy_table: { seats: 2, pat: 0.75, pay: 1.5, eat: 4.0, mess: true,  fireproof: false, noSide: false },
  };
  const COOK_DEV = { hob: 'hob', safety_hob: 'hob', danger_hob: 'hob', fryer: 'fryer', heated_mixer: 'mixer' };
  const HOB_STATS = { hob: { mul: 1, burn: 1 }, safety_hob: { mul: 0.75, noBurn: true }, danger_hob: { mul: 2.0, burnAbs: 2.0 }, fryer: { mul: 1, burn: 1 } };
  const CHOP_RATE = { counter: 1, workstation: 2 };
  const MIXER_T = { mixer: 2.0, rapid_mixer: 1.0, heated_mixer: 1.0 };
  const SINK_T = { starter_sink: 2.5, sink: 2.0, power_sink: 1.2 };
  const ITEM_HOLDERS = new Set(['counter', 'workstation', 'hob', 'safety_hob', 'danger_hob', 'fryer', 'mixer', 'rapid_mixer', 'heated_mixer',
    'prep', 'frozen_prep', 'grabber', 'smart_grabber', 'corner_grabber', 'combiner', 'portioner', 'teleporter']);
  const GRABBERS = new Set(['grabber', 'smart_grabber', 'corner_grabber']);
  const SINKS = new Set(['starter_sink', 'sink', 'power_sink', 'soaking_sink', 'dishwasher']);
  const BINS = { bin: 4, compactor: 16, incinerator: 0 };
  const UPGRADES = {
    counter: ['workstation', 'prep'], workstation: ['frozen_prep'], prep: ['frozen_prep'],
    hob: ['safety_hob', 'danger_hob'], grabber: ['smart_grabber', 'corner_grabber'], smart_grabber: ['teleporter'],
    starter_sink: ['sink'], sink: ['power_sink', 'soaking_sink', 'dishwasher'], power_sink: ['dishwasher'],
    mixer: ['rapid_mixer'], rapid_mixer: ['heated_mixer'], bin: ['compactor'], compactor: ['incinerator'],
    plate_stack: ['auto_plate_stack'], table: ['metal_table', 'fancy_table'],
  };

  /* ---------------- CARDS ---------------- */
  // eff: cust (customer mult add), coin (coin mult add), pat (patience mult), menu (unlock), flag
  const CARDS = [
    { id: 'lettuce', name: 'New Topping: Moon Lettuce', icon: '🥬', desc: 'Chopped Moon Lettuce garnish joins the menu. Chop it, then plate it!', tag: '-15% Customers', eff: { cust: -0.15, menu: 'lettuce' } },
    { id: 'onion', name: 'New Topping: Plasma Onions', icon: '🧅', desc: 'Chop then fry Plasma Onions on a hob. Spicy!', tag: '-15% Customers', eff: { cust: -0.15, menu: 'onion' } },
    { id: 'fries', name: 'New Side: Radioactive Fries', icon: '🍟', desc: 'Chop potatoes, fry in the Deep Fryer, portion onto the main plate. 50% of guests want them.', tag: '-15% Customers, +25% Coins', eff: { cust: -0.15, coin: 0.25, menu: 'fries' } },
    { id: 'dessert', name: 'New Course: Cryo-Gelato', icon: '🍨', desc: 'After their main, guests demand dessert before leaving. Chop (scoop) gelato onto a plate.', tag: '-20% Customers, +30% Coins', eff: { cust: -0.2, coin: 0.3, menu: 'dessert' } },
    { id: 'nachos', name: 'New Starter: Nuclear Nachos', icon: '🧀', desc: 'Appetizer served BEFORE the main. Buys extra patience and bonus coins.', tag: '-15% Customers, +25% Coins', eff: { cust: -0.15, coin: 0.25, menu: 'nachos' } },
    { id: 'picky', name: 'Picky Eaters', icon: '🙄', desc: 'Some aliens demand the plain burger: no toppings, no exceptions!', tag: '+20% Coins', eff: { coin: 0.2, flag: 'picky' } },
    { id: 'rush', name: 'Rush Hour Herd', icon: '🐃', desc: 'Customers stampede in larger bursts around midday.', tag: '+15% Coins', eff: { coin: 0.15, flag: 'rush' } },
    { id: 'inspector', name: "Health Inspector's Cousin", icon: '🕵️', desc: 'Everybody is grumpier and quicker to complain.', tag: '-25% Patience, +25% Coins', eff: { pat: 0.75, coin: 0.25 } },
    { id: 'expect', name: 'High Expectations', icon: '🧐', desc: 'Patience drains 2x faster when floor mess is near the table.', tag: '+20% Coins', eff: { coin: 0.2, flag: 'expect' } },
    { id: 'double', name: 'Double Trouble', icon: '🍔', desc: 'Guests may order the Double Stack: two patties on one bun.', tag: '+25% Coins', eff: { coin: 0.25, flag: 'double' } },
    { id: 'ayce', name: 'All-You-Can-Eat Nebula', icon: '🤤', desc: '35% of guests order a second main after finishing.', tag: '+30% Coins', eff: { coin: 0.3, flag: 'ayce' } },
    { id: 'vip', name: 'VIP Influencers', icon: '👑', desc: 'Gold-hatted VIPs appear: half patience, 3x coin payout!', tag: 'Gold hats!', eff: { flag: 'vip' } },
    { id: 'grease', name: 'Grease Fire Hazard', icon: '🔥', desc: 'Appliances cook 25% faster, but fire spreads 2x faster.', tag: 'Risky!', eff: { flag: 'grease' } },
    { id: 'closing', name: 'Closing Time Crunch', icon: '⏰', desc: 'The last 20 seconds of every day spawn a guaranteed double wave.', tag: '+20% Coins', eff: { coin: 0.2, flag: 'closing' } },
    { id: 'tipping', name: 'Tipping Culture', icon: '💸', desc: 'Serve while delivery patience is in the top 30% for +50% tip!', tag: 'Fast = Rich', eff: { flag: 'tipping' } },
  ];

  /* ---------------- LAYOUTS ---------------- */
  function rect(g, x0, y0, x1, y1, ch) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g[y][x] = ch; }
  function baseGrid() {
    const g = Array.from({ length: H }, () => Array(W).fill('#'));
    rect(g, 0, 10, 17, 11, 'o');
    rect(g, 1, 10, 10, 11, 's');
    return g;
  }
  const LAYOUTS = [
    {
      id: 'compact', name: 'Compact Diner', desc: 'Small & cozy. One kitchen, one dining room, two pass-through windows.',
      door: 12, mat: [1, 8], spawns: [[2, 7], [3, 7], [4, 7], [5, 7]],
      build() {
        const g = baseGrid();
        rect(g, 1, 1, 6, 8, 'k'); rect(g, 8, 1, 16, 8, 'd');
        g[3][7] = 'p'; g[5][7] = 'p'; g[7][7] = 'D'; g[9][12] = 'F'; g[8][1] = 'm';
        return g;
      },
      starter: [
        ['patty_crate', 1, 1], ['bun_crate', 2, 1], ['plate_stack', 3, 1], ['bin', 5, 1], ['starter_sink', 6, 1],
        ['hob', 1, 3], ['counter', 1, 4], ['counter', 1, 5, 'ext'], ['counter', 3, 3], ['counter', 4, 3], ['counter', 6, 5, 'mop'],
        ['table', 10, 2], ['table', 13, 2], ['table', 10, 5],
      ],
      passes: [[7, 3], [7, 5]],
    },
    {
      id: 'lshape', name: 'L-Shaped Kitchen', desc: 'A long bent kitchen wrapping around the dining hall. Great for conveyor lines.',
      door: 12, mat: [1, 8], spawns: [[2, 7], [3, 7], [4, 7], [5, 7]],
      build() {
        const g = baseGrid();
        rect(g, 1, 1, 5, 8, 'k'); rect(g, 1, 6, 10, 8, 'k');
        rect(g, 7, 1, 16, 4, 'd'); rect(g, 12, 5, 16, 8, 'd');
        g[2][6] = 'p'; g[3][6] = 'p'; g[5][9] = 'p'; g[7][11] = 'D'; g[9][12] = 'F'; g[8][1] = 'm';
        return g;
      },
      starter: [
        ['patty_crate', 1, 1], ['bun_crate', 2, 1], ['plate_stack', 3, 1], ['bin', 4, 1], ['starter_sink', 5, 1],
        ['hob', 1, 3], ['counter', 1, 4], ['counter', 1, 5, 'ext'], ['counter', 3, 3], ['counter', 4, 3], ['counter', 5, 6, 'mop'],
        ['table', 9, 2], ['table', 12, 2], ['table', 14, 6],
      ],
      passes: [[6, 2], [6, 3], [9, 5]],
    },
    {
      id: 'grand', name: 'Grand Hall', desc: 'A wide galley kitchen overlooking a huge dining hall. Lots of tables, long walks!',
      door: 9, mat: [1, 3], spawns: [[2, 2], [3, 2], [4, 2], [5, 2]],
      build() {
        const g = baseGrid();
        rect(g, 1, 1, 9, 3, 'k'); rect(g, 1, 5, 16, 8, 'd'); rect(g, 11, 1, 16, 4, 'd');
        g[4][4] = 'p'; g[4][6] = 'p'; g[2][10] = 'p'; g[4][2] = 'D'; g[9][9] = 'F'; g[3][1] = 'm';
        return g;
      },
      starter: [
        ['patty_crate', 1, 1], ['bun_crate', 2, 1], ['plate_stack', 3, 1], ['bin', 9, 1], ['starter_sink', 8, 1],
        ['hob', 2, 3], ['counter', 3, 3, 'ext'], ['counter', 7, 3, 'mop'], ['counter', 8, 3],
        ['table', 3, 6], ['table', 7, 6], ['table', 13, 3],
      ],
      passes: [[4, 4], [6, 4], [10, 2]],
    },
  ];
  const SHOP_SPOTS = [[2, 11], [4, 11], [6, 11], [8, 11], [10, 11]];
  const WALK_CHEF = new Set(['k', 'd', 'D', 'F', 'o', 's', 'm']);
  const WALK_CUST = new Set(['d', 'F', 'o', 's']);

  function queueSlots(doorX) {
    const out = [];
    for (let y = 10; y <= 11; y++) for (let x = 1; x < W; x++) out.push([x, y, Math.abs(x - doorX) + (y - 10) * 0.6]);
    out.sort((a, b) => a[2] - b[2]);
    return out.slice(0, 12).map((a) => [a[0], a[1]]);
  }

  /* ---------------- MOVEMENT ---------------- */
  const CHEF_R = 0.3, CHEF_SPEED = 4.4;
  function pushOut(p, solid) {
    const R = CHEF_R;
    for (let it = 0; it < 2; it++) {
      const x0 = Math.floor(p.x - R), x1 = Math.floor(p.x + R), y0 = Math.floor(p.y - R), y1 = Math.floor(p.y + R);
      for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
        if (!solid(tx, ty)) continue;
        const cx = Math.max(tx, Math.min(p.x, tx + 1)), cy = Math.max(ty, Math.min(p.y, ty + 1));
        let dx = p.x - cx, dy = p.y - cy;
        const d2 = dx * dx + dy * dy;
        if (d2 >= R * R) continue;
        if (d2 < 1e-9) { // center inside tile: push to nearest edge
          const l = p.x - tx, r = tx + 1 - p.x, u = p.y - ty, dn = ty + 1 - p.y;
          const m = Math.min(l, r, u, dn);
          if (m === l) p.x = tx - R; else if (m === r) p.x = tx + 1 + R; else if (m === u) p.y = ty - R; else p.y = ty + 1 + R;
        } else {
          const d = Math.sqrt(d2), push = R - d;
          p.x += (dx / d) * push; p.y += (dy / d) * push;
        }
      }
    }
  }
  function moveChef(p, vx, vy, dt, solid, mul) {
    const l = Math.hypot(vx, vy);
    if (l > 1) { vx /= l; vy /= l; }
    const sp = CHEF_SPEED * (mul || 1);
    p.x += vx * sp * dt; pushOut(p, solid);
    p.y += vy * sp * dt; pushOut(p, solid);
    p.x = Math.max(0.35, Math.min(W - 0.35, p.x));
    p.y = Math.max(0.35, Math.min(H - 0.35, p.y));
  }
  // target tile in front of chef: dominant axis of facing vector
  function frontTile(p, fx, fy) {
    let dx = 0, dy = 0;
    if (Math.abs(fx) > Math.abs(fy)) dx = fx > 0 ? 1 : -1; else dy = fy >= 0 ? 1 : -1;
    return [Math.floor(p.x + dx * 0.8), Math.floor(p.y + dy * 0.8)];
  }

  const api = {
    W, H, T, DIRS, THEME, FOOD, PART_NAME, PLATE_CAT, partKey, newFood, newPlate, plateCanAdd, dishKey,
    AP, TABLE, COOK_DEV, HOB_STATS, CHOP_RATE, MIXER_T, SINK_T, ITEM_HOLDERS, GRABBERS, SINKS, BINS, UPGRADES,
    CARDS, LAYOUTS, SHOP_SPOTS, WALK_CHEF, WALK_CUST, queueSlots, CHEF_R, CHEF_SPEED, moveChef, frontTile,
    COLORS: ['#ff6b6b', '#4dabf7', '#51cf66', '#ffd43b', '#e599f7', '#ff922b', '#63e6be', '#f783ac'],
    HATS: ['toque', 'cap', 'antenna', 'crown', 'propeller', 'halo'],
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.NN = api;
})(typeof window !== 'undefined' ? window : globalThis);

};
__defs["items"]=function(module,exports){
'use strict';
/* Item state & recipe graph: pick up / put down / merge. All mutations are atomic (no deleted items). */
const NN = __req('shared');
const { FOOD, AP, ITEM_HOLDERS, GRABBERS, SINKS, BINS, partKey, newFood, newPlate, plateCanAdd, TABLE } = NN;

const isInfinite = (t) => !!(AP[t] && AP[t].crate) || t === 'plate_stack';

module.exports = {
  isInfinite,
  filterKey(it) {
    if (!it) return null;
    if (it.k === 'f') return it.i + ':' + it.s;
    if (it.k === 'p') return it.d ? 'dirty' : (it.c.length ? 'dish:' + NN.dishKey(it.c) : 'plate');
    return null;
  },
  /* What could be taken from object o right now (without removing)? */
  srcItem(o) {
    if (o.fire > 0) return null;
    const t = o.t;
    if (AP[t] && AP[t].crate) return newFood(AP[t].crate);
    if (t === 'plate_stack') return newPlate();
    if (t === 'auto_plate_stack') return o.n > 0 ? newPlate() : null;
    if (t === 'prep' || t === 'frozen_prep') return o.n > 0 && o.item ? Object.assign({}, o.item, { p: 0 }) : null;
    if (SINKS.has(t)) return o.clean > 0 ? newPlate() : null;
    if (t === 'blueprint_cabinet') return o.bp ? { k: 'bp', t: o.bp.t, cost: o.bp.cost } : null;
    if (GRABBERS.has(t)) return null;
    if (ITEM_HOLDERS.has(t)) return o.item;
    return null;
  },
  take(o) {
    const it = this.srcItem(o);
    if (!it) return null;
    const t = o.t;
    if (AP[t] && AP[t].crate) return it;
    if (t === 'plate_stack') return it;
    if (t === 'auto_plate_stack') { o.n--; return it; }
    if (t === 'prep' || t === 'frozen_prep') { o.n--; if (o.n <= 0) { o.n = 0; o.item = null; } return it; }
    if (SINKS.has(t)) { o.clean--; return it; }
    if (t === 'blueprint_cabinet') { o.bp.qty--; if (o.bp.qty <= 0) o.bp = null; return it; }
    const x = o.item; o.item = null; o.rx = false; if (o.gp !== undefined) o.gp = 0; return x;
  },
  /* chef taking from a table: dirty plates only */
  takeTable(o, chef) {
    const idx = o.plates.findIndex((p) => p.d);
    if (idx < 0) return null;
    const held = chef.held;
    if (held && !(held.k === 'p' && held.d && held.n < 4)) return null;
    const p = o.plates.splice(idx, 1)[0];
    return p;
  },
  putOk(o, it) { return this.put(o, it, true); },
  /* Try to put `it` onto o. dry=true => only test. */
  put(o, it, dry) {
    if (!o || o.fire > 0) return false;
    const t = o.t;
    const k = it.k;
    if (k === 'ap') return false;
    if (AP[t] && AP[t].table) return this.serveTable(o, it, dry);
    if (t === 'counter' || t === 'workstation') {
      if (o.item) return false;
      if (!dry) o.item = it;
      return true;
    }
    if (t === 'hob' || t === 'safety_hob' || t === 'danger_hob' || t === 'fryer') {
      if (o.item || k !== 'f') return false;
      const f = FOOD[it.i], dev = NN.COOK_DEV[t];
      if (!f.dev || f.dev !== dev || it.s !== f.cookFrom) return false;
      if (!dry) o.item = it;
      return true;
    }
    if (t === 'mixer' || t === 'rapid_mixer' || t === 'heated_mixer') {
      if (o.item || k !== 'f') return false;
      const f = FOOD[it.i];
      const okChop = f.chop && it.s === 'raw';
      const okCook = t === 'heated_mixer' && f.cookFrom && it.s === f.cookFrom;
      if (!okChop && !okCook) return false;
      if (!dry) o.item = it;
      return true;
    }
    if (t === 'prep' || t === 'frozen_prep') {
      if (k !== 'f') return false;
      if (!o.item) { if (!dry) { o.item = Object.assign({}, it, { p: 0 }); o.n = 1; } return true; }
      if (o.item.i === it.i && o.item.s === it.s && o.n < 4) { if (!dry) o.n++; return true; }
      return false;
    }
    if (GRABBERS.has(t)) {
      if (o.item) return false;
      if (!dry) { o.item = it; o.gp = 0; }
      return true;
    }
    if (t === 'combiner' || t === 'teleporter') {
      if (o.item) return false;
      if (!dry) { o.item = it; o.rx = false; }
      return true;
    }
    if (t === 'portioner') {
      if (o.item || k !== 'p' || it.d || it.c.length) return false;
      if (!dry) o.item = it;
      return true;
    }
    if (SINKS.has(t)) {
      if (k !== 'p' || !it.d || o.cyc > 0) return false;
      if (o.dirty + it.n > 4) return false;
      if (!dry) o.dirty += it.n;
      return true;
    }
    if (BINS[t] !== undefined) {
      if (k === 'ap' || k === 'bp' || k === 't') return false;
      const cap = BINS[t];
      const n = k === 'p' ? it.n : 1;
      if (cap > 0 && o.cnt + n > cap) { if (!dry) this.sfx('buzz', o.x, o.y); return false; }
      if (!dry) { if (cap > 0) o.cnt += n; this.sfx(t === 'incinerator' ? 'whoosh' : 'bin', o.x, o.y); }
      return true;
    }
    if (t === 'auto_plate_stack') {
      if (k !== 'p' || it.d || it.c.length || o.n >= 8) return false;
      if (!dry) o.n++;
      return true;
    }
    if (t === 'blueprint_cabinet') {
      if (k !== 'bp') return false;
      if (o.bp && o.bp.t !== it.t) return false;
      if (o.bp && o.bp.qty >= 9) return false;
      if (!dry) { if (o.bp) o.bp.qty++; else o.bp = { t: it.t, cost: it.cost, qty: 1 }; }
      return true;
    }
    return false;
  },
  /* merge food into plate; returns true if something merged. Chef version handled in chef.js */
  mergeFoodIntoPlate(plate, food) {
    if (food.k !== 'f') return false;
    const key = partKey(food);
    if (!plateCanAdd(plate, key)) return false;
    plate.c.push(key);
    return true;
  },
  /* combiner / automation merge into target holder o2 (item slot) */
  tryMergeInto(target, item) {
    if (!target || target.fire > 0 || !target.item || !ITEM_HOLDERS.has(target.t) || GRABBERS.has(target.t)) return false;
    const ti = target.item;
    if (item.k === 'f' && ti.k === 'p') return this.mergeFoodIntoPlate(ti, item);
    if (item.k === 'p' && !item.d && ti.k === 'f') {
      if (!plateCanAdd(item, partKey(ti))) return false;
      item.c.push(partKey(ti));
      target.item = item;
      return true;
    }
    return false;
  },
  tableCap(o) { return TABLE[o.t] ? 3 : 0; },
};

};
__defs["chef"]=function(module,exports){
'use strict';
/* Chef input, movement and context-sensitive actions. */
const NN = __req('shared');
const { AP, FOOD, ITEM_HOLDERS, GRABBERS, SINKS, BINS, UPGRADES, SINK_T, CHOP_RATE, partKey, plateCanAdd } = NN;

const key = (x, y) => x + ',' + y;

module.exports = {
  onInput(id, m) {
    const c = this.chefs.get(id);
    if (!c) return;
    if (c.inq.length > 24) c.inq.splice(0, c.inq.length - 24);
    c.inq.push({ s: m.s | 0, x: +m.x || 0, y: +m.y || 0, dt: Math.max(0.005, Math.min(0.06, +m.dt || 0.033)) });
  },
  targetOf(c) { return NN.frontTile(c, c.fx, c.fy); },
  envAt(tx, ty, c) {
    let e = this.shop.find((q) => q.x === tx && q.y === ty);
    if (!e) e = this.shop.find((q) => q.x === Math.floor(c.x) && q.y === Math.floor(c.y));
    return e || null;
  },

  tickChefs(dt) {
    const solid = (x, y) => this.solid(x, y);
    const mat = this.layout.mat;
    for (const c of this.chefs.values()) {
      c.budget = Math.min(0.25, c.budget + dt * 1.3);
      while (c.inq.length && c.budget > 0) {
        const inp = c.inq.shift();
        c.budget -= inp.dt;
        const mul = this.mess.has(key(Math.floor(c.x), Math.floor(c.y))) ? 0.5 : 1;
        NN.moveChef(c, inp.x, inp.y, inp.dt, solid, mul);
        const l = Math.hypot(inp.x, inp.y);
        if (l > 0.01) { c.fx = inp.x / l; c.fy = inp.y / l; }
        c.ack = inp.s;
      }
      // safety: never rest inside a solid tile
      NN.moveChef(c, 0, 0, 0, solid, 1);
      c.ready = Math.floor(c.x) === mat[0] && Math.floor(c.y) === mat[1] && !(c.held && c.held.k === 'ap') && c.conn;
      if (c.eDown && !c.tapDone) this.holdAct(c, dt); else { c.act = null; c.prog = 0; }
    }
  },

  /* ------------- hold actions (E held) ------------- */
  setAct(c, kind, k, need, dt, onDone) {
    if (!c.act || c.act.kind !== kind || c.act.key !== k) c.act = { kind, key: k, p: 0 };
    c.act.p += dt / need;
    c.prog = Math.min(1, c.act.p);
    if (c.act.p >= 1) { c.act = null; c.prog = 0; onDone(); return true; }
    return false;
  },
  holdAct(c, dt) {
    const [tx, ty] = this.targetOf(c);
    let o = this.cell(tx, ty);
    const k = tx + ',' + ty + ':' + (o ? o.id : 0);
    const hasExt = c.held && c.held.k === 't' && c.held.t === 'ext';
    const hasMop = c.held && c.held.k === 't' && c.held.t === 'mop';
    if (o && o.fire > 0) {
      this.setAct(c, 'ext', k, hasExt ? 0.45 : 3.0, dt, () => { o.fire = 0; this.sfx('psst', o.x, o.y); });
      return;
    }
    if (o) {
      const t = o.t;
      if ((t === 'counter' || t === 'workstation') && o.item && o.item.k === 'f' && FOOD[o.item.i].chop && o.item.s === 'raw') {
        const it = o.item;
        it.p += (dt * CHOP_RATE[t]) / FOOD[it.i].chop;
        c.prog = Math.min(1, it.p);
        c.act = { kind: 'chop', key: k, p: it.p };
        o.chopSfx = (o.chopSfx || 0) - dt;
        if (o.chopSfx <= 0) { this.sfx('chop', o.x, o.y); o.chopSfx = 0.28; }
        if (it.p >= 1) { it.s = 'chopped'; it.p = 0; c.act = null; c.prog = 0; this.sfx('ding', o.x, o.y); }
        return;
      }
      if (SINK_T[t] && o.dirty > 0) {
        const need = SINK_T[t];
        o.chopSfx = (o.chopSfx || 0) - dt;
        if (o.chopSfx <= 0) { this.sfx('scrub', o.x, o.y); o.chopSfx = 0.35; }
        this.setAct(c, 'scrub', k, need, dt, () => { o.dirty--; o.clean++; this.sfx('splash', o.x, o.y); });
        return;
      }
      if (BINS[t] > 0 && o.cnt > 0) {
        this.setAct(c, 'empty', k, 1.5, dt, () => { o.cnt = 0; this.sfx('bin', o.x, o.y); });
        return;
      }
      if (t === 'research_desk' || t === 'copying_desk' || t === 'discount_desk') {
        if (!this.live()) { c.prog = 0; return; }
        const cab = this.neighbors(o).find((q) => q.t === 'blueprint_cabinet' && q.bp);
        if (!cab) { o.hold = 0; return; }
        const need = t === 'research_desk' ? 3.0 : t === 'copying_desk' ? 4.0 : 3.0;
        o.hold += dt / need; c.prog = Math.min(1, o.hold); c.act = { kind: 'desk', key: k, p: o.hold };
        o.holdKeep = 0.2;
        if (o.hold >= 1) { o.hold = 0; c.act = null; c.prog = 0; this.deskDone(t, cab, c); }
        return;
      }
      c.act = null; c.prog = 0;
      return;
    }
    // floor: mess
    let mk = key(tx, ty);
    if (!this.mess.has(mk)) mk = key(Math.floor(c.x), Math.floor(c.y));
    if (this.mess.has(mk)) {
      this.setAct(c, 'mess', mk, hasMop ? 0.9 : 2.0, dt, () => { this.mess.delete(mk); this.sfx('splash', tx, ty); });
      return;
    }
    c.act = null; c.prog = 0;
  },
  deskDone(t, cab, c) {
    const bp = cab.bp;
    if (t === 'research_desk') {
      const opts = UPGRADES[bp.t];
      if (!opts) { this.say(c.id, AP[bp.t].name + ' is already max tier!', 'warn'); return; }
      const nt = opts[Math.floor(Math.random() * opts.length)];
      bp.t = nt; bp.cost = AP[nt].cost; this.stats.researches++;
      this.say(0, 'Research complete: ' + AP[nt].name + '!', 'good'); this.sfx('ding', cab.x, cab.y);
    } else if (t === 'copying_desk') {
      if (bp.qty >= 9) return;
      bp.qty++; this.stats.copies++;
      this.say(0, 'Blueprint copied: x' + bp.qty, 'good'); this.sfx('ding', cab.x, cab.y);
    } else {
      bp.cost = Math.max(1, Math.ceil(bp.cost / 2));
      this.say(0, AP[bp.t].name + ' now costs ' + bp.cost + '!', 'good'); this.sfx('ding', cab.x, cab.y);
    }
  },

  /* ------------- key actions ------------- */
  action(id, a, shift) {
    const c = this.chefs.get(id);
    if (!c || this.over) return;
    if (this.phase === 'DRAFT' || this.phase === 'VICTORY') return;
    c.shift = !!shift;
    if (a === 'grab') return this.actGrab(c, !!shift);
    if (a === 'edown') {
      c.eDown = true; c.tapDone = false;
      if (shift) { const [tx, ty] = this.targetOf(c); this.ev({ e: 'ping', x: tx + 0.5, y: ty + 0.5, c: c.color }); this.sfx('ping', tx, ty); c.tapDone = true; return; }
      c.tapDone = this.tapE(c);
      return;
    }
    if (a === 'eup') { c.eDown = false; c.tapDone = false; c.act = null; c.prog = 0; return; }
    if (a === 'rot') return this.actRotate(c);
    if (a === 'env') return this.grabEnvelope(c);
    if (a === 'enter') return this.toggleEnter(c);
    if (a === 'start') return this.forceStart(c);
  },

  tapE(c) {
    const [tx, ty] = this.targetOf(c);
    const o = this.cell(tx, ty);
    if (o) {
      const t = o.t;
      if (o.fire > 0) return false;
      if (t === 'ordering_terminal') { this.terminalOrder(c); return true; }
      if (AP[t] && AP[t].table) {
        const cl = this.clusterOf(o);
        if (!cl) return true;
        if (cl.group && cl.group.state === 'ready') { this.takeOrder(cl.group, c); return true; }
        if (cl.coins > 0) { this.collectCoins(cl, c); return true; }
        return true;
      }
      if (t === 'dishwasher') {
        if (o.dirty > 0 && o.cyc <= 0) { o.cyc = 6; this.sfx('click', o.x, o.y); } else this.sfx('buzz', o.x, o.y);
        return true;
      }
      if (t === 'smart_grabber') {
        const fk = c.held ? this.filterKey(c.held) : null;
        o.filter = fk; this.sfx('click', o.x, o.y);
        this.say(c.id, fk ? 'Smart Grabber filter set: ' + this.filterName(fk) : 'Smart Grabber filter cleared', 'info');
        return true;
      }
      if (t === 'corner_grabber') { o.mir = o.mir ? 0 : 1; this.sfx('click', o.x, o.y); this.say(c.id, 'Corner Grabber now outputs ' + (o.mir ? 'LEFT' : 'RIGHT'), 'info'); return true; }
      if (t === 'booking_desk') { this.callWave(c); return true; }
      return false;
    }
    if (this.phase === 'PREP' && this.shop.length) {
      const near = this.shop.some((e) => Math.hypot(e.x + 0.5 - c.x, e.y + 0.5 - c.y) < 1.7);
      if (near) { this.reroll(c); return true; }
    }
    return false;
  },
  filterName(fk) {
    if (fk === 'plate') return 'Clean Plate';
    if (fk === 'dirty') return 'Dirty Plate';
    if (fk.startsWith('dish:')) return 'Finished Dish';
    const [i, s] = fk.split(':');
    return s + ' ' + FOOD[i].name;
  },

  actRotate(c) {
    if (!this.canEdit()) return;
    if (c.held && (c.held.k === 'ap')) { c.held.r = (c.held.r + 1) % 4; this.sfx('click', c.x, c.y); return; }
    if (c.held) return;
    const [tx, ty] = this.targetOf(c);
    const o = this.cell(tx, ty);
    if (o && !o.fixed) { o.r = (o.r + 1) % 4; this.sfx('click', o.x, o.y); }
  },

  grabEnvelope(c) {
    if (c.held || !this.canEdit()) return;
    const [tx, ty] = this.targetOf(c);
    const e = this.envAt(tx, ty, c);
    if (!e) return;
    c.held = { k: 'bp', t: e.t, cost: e.cost };
    this.shop = this.shop.filter((q) => q !== e);
    this.sfx('pickup', e.x, e.y);
  },

  validPlace(c, tx, ty, type) {
    if (!this.inb(tx, ty)) return false;
    const f = this.floor(tx, ty);
    if (f !== 'k' && f !== 'd') return false;
    if (AP[type].table && f !== 'd') return false;
    if (type === 'floor_buffer' && this.robots.length >= 3) return false;
    for (const q of this.chefs.values()) {
      const cx = Math.max(tx, Math.min(q.x, tx + 1)), cy = Math.max(ty, Math.min(q.y, ty + 1));
      if (Math.hypot(q.x - cx, q.y - cy) < NN.CHEF_R + 0.04) return false;
    }
    return true;
  },

  actGrab(c, shift) {
    const [tx, ty] = this.targetOf(c);
    const o = this.cell(tx, ty);
    const held = c.held;
    const edit = this.canEdit();
    if (!held) {
      const env = this.envAt(tx, ty, c);
      if (!o && env && this.phase === 'PREP') {
        if (this.coins < env.cost) { this.say(c.id, 'Not enough coins!', 'warn'); this.sfx('buzz', tx, ty); return; }
        this.coins -= env.cost; this.shop = this.shop.filter((q) => q !== env);
        c.held = { k: 'ap', t: env.t, r: 0 };
        this.sfx('cash', tx, ty); this.say(c.id, 'Bought ' + AP[env.t].name + '! Press Space to place, R to rotate.', 'good');
        return;
      }
      if (!o) return;
      if (o.fire > 0) { this.say(c.id, 'It is on FIRE! Grab the extinguisher!', 'warn'); this.sfx('buzz', o.x, o.y); return; }
      const prefMove = edit && (shift || (this.phase === 'PREP' && !this.practice && this.isInfinite(o.t)));
      if (!prefMove) {
        if (AP[o.t].table) {
          const p = this.takeTable(o, c);
          if (p) { c.held = p; this.sfx('pickup', o.x, o.y); }
          return;
        }
        const it = this.take(o);
        if (it) { c.held = it; this.sfx('pickup', o.x, o.y); return; }
      }
      if (edit && !o.fixed) {
        if (AP[o.t].table) { const cl = this.clusterOf(o); if (cl && cl.group) { this.say(c.id, 'Guests are sitting there!', 'warn'); return; } }
        if (!this.isEmptyObj(o)) { this.say(c.id, 'Empty it first!', 'warn'); this.sfx('buzz', o.x, o.y); return; }
        c.held = { k: 'ap', t: o.t, r: o.r };
        this.removeObj(o);
        this.sfx('pickup', o.x, o.y);
      }
      return;
    }
    /* ---- holding something ---- */
    if (held.k === 'ap') {
      if (!edit) { this.say(c.id, 'Appliances can only be placed in the Prep Phase.', 'warn'); return; }
      if (!this.validPlace(c, tx, ty, held.t)) { if (!(o && !o.fixed)) { this.sfx('buzz', tx, ty); return; } }
      if (!o) { this.mkObj(held.t, tx, ty, held.r); c.held = null; this.sfx('place', tx, ty); return; }
      if (!o.fixed && this.isEmptyObj(o) && (AP[held.t].table ? this.floor(tx, ty) === 'd' : true)) {
        if (AP[o.t].table) { const cl = this.clusterOf(o); if (cl && cl.group) return; }
        const old = { k: 'ap', t: o.t, r: o.r };
        this.removeObj(o);
        this.mkObj(held.t, tx, ty, held.r);
        c.held = old; this.sfx('place', tx, ty);
      } else this.sfx('buzz', tx, ty);
      return;
    }
    if (held.k === 'bp') {
      if (!o) {
        if (!edit) { this.say(c.id, 'Place blueprints in the Prep Phase.', 'warn'); return; }
        if (!this.validPlace(c, tx, ty, held.t)) { this.sfx('buzz', tx, ty); return; }
        if (this.coins < held.cost) { this.say(c.id, 'Not enough coins (' + held.cost + ')!', 'warn'); this.sfx('buzz', tx, ty); return; }
        this.coins -= held.cost; this.mkObj(held.t, tx, ty, 0); c.held = null;
        this.sfx('cash', tx, ty); return;
      }
      if (this.put(o, held)) { c.held = null; this.sfx('place', o.x, o.y); } else this.sfx('buzz', o.x, o.y);
      return;
    }
    if (!o) { this.sfx('buzz', tx, ty); return; }
    if (o.fire > 0) { this.say(c.id, 'It is on FIRE!', 'warn'); this.sfx('buzz', o.x, o.y); return; }
    // clean plate in hand: pull a finished ingredient onto it
    if (held.k === 'p' && !held.d) {
      const src = ITEM_HOLDERS.has(o.t) || (AP[o.t] && AP[o.t].crate) ? this.srcItem(o) : null;
      if (src && src.k === 'f' && plateCanAdd(held, partKey(src))) {
        this.take(o); held.c.push(partKey(src)); this.sfx('place', o.x, o.y); return;
      }
    }
    // food in hand: drop onto a plate resting on the target
    if (held.k === 'f' && o.item && o.item.k === 'p' && ITEM_HOLDERS.has(o.t) && !GRABBERS.has(o.t)) {
      if (this.mergeFoodIntoPlate(o.item, held)) { c.held = null; this.sfx('place', o.x, o.y); return; }
    }
    // dirty stack: collect more from tables / counters
    if (held.k === 'p' && held.d) {
      if (AP[o.t].table) {
        const p = this.takeTable(o, c);
        if (p) { held.n += p.n; this.sfx('pickup', o.x, o.y); }
        return;
      }
      if (ITEM_HOLDERS.has(o.t) && o.item && o.item.k === 'p' && o.item.d && held.n + o.item.n <= 4) {
        held.n += o.item.n; o.item = null; return;
      }
    }
    if (this.put(o, held)) { c.held = null; this.sfx('place', o.x, o.y); } else {
      this.sfx('buzz', o.x, o.y);
      if (AP[o.t].table && held.k === 'p' && !held.d) this.say(c.id, held.c.length ? "That's not what they ordered (or nobody is waiting)!" : 'Plate is empty!', 'warn');
    }
  },
};

};
__defs["objs"]=function(module,exports){
'use strict';
/* Appliance ticking: cooking, mixing, washing, grabbers/combiners/portioners/teleporters, fire, robots. */
const NN = __req('shared');
const { FOOD, AP, DIRS, GRABBERS, SINKS, COOK_DEV, HOB_STATS, MIXER_T, TABLE, partKey, plateCanAdd } = NN;

module.exports = {
  bfs(sx, sy, goalFn, walkFn, maxN) {
    const key = (x, y) => y * 64 + x;
    const prev = new Map([[key(sx, sy), null]]);
    const q = [[sx, sy]];
    const lim = maxN || 600;
    for (let i = 0; i < q.length && i < lim; i++) {
      const [x, y] = q[i];
      if (goalFn(x, y)) {
        const path = [];
        let k = key(x, y);
        while (prev.get(k) !== null) { path.push([k % 64, Math.floor(k / 64)]); k = prev.get(k); }
        return path.reverse();
      }
      for (const d of DIRS) {
        const nx = x + d[0], ny = y + d[1];
        if (!this.inb(nx, ny) || prev.has(key(nx, ny)) || !walkFn(nx, ny)) continue;
        prev.set(key(nx, ny), key(x, y));
        q.push([nx, ny]);
      }
    }
    return null;
  },

  ignite(o) {
    if (o.fire > 0) return;
    if (AP[o.t].table && TABLE[o.t].fireproof) return;
    o.fire = 0.01; o.fs = 0;
    if (o.item && o.item.k === 'f') { o.item.s = 'burnt'; o.item.p = 0; }
    this.stats.fires++;
    this.sfx('fire', o.x, o.y);
    this.say(0, 'FIRE at the ' + AP[o.t].name + '! Grab the extinguisher!', 'bad');
  },

  tickFire(dt) {
    const every = this.mods.flags.grease ? 2 : 4;
    for (const o of this.objs) {
      if (o.fire <= 0) continue;
      o.fire += dt; o.fs = (o.fs || 0) + dt;
      if (o.fs >= every) {
        o.fs = 0;
        for (const n of this.neighbors(o)) this.ignite(n);
      }
    }
  },

  cookTick(o, dt, grease) {
    const it = o.item;
    if (!it || it.k !== 'f') return;
    const f = FOOD[it.i], st = HOB_STATS[o.t], dev = COOK_DEV[o.t];
    if (f.dev !== dev) return;
    if (it.s === f.cookFrom) {
      it.p += (dt * st.mul * grease) / f.cookT;
      if (it.p >= 1) { it.s = 'cooked'; it.p = 0; this.sfx('ding', o.x, o.y); }
    } else if (it.s === 'cooked') {
      if (st.noBurn) return;
      const burnT = st.burnAbs ? st.burnAbs : f.burnT * (st.burn || 1);
      it.p += (dt * grease) / burnT;
      if (it.p >= 1) { it.s = 'burnt'; it.p = 0; this.ignite(o); }
    }
  },

  tickObjs(dt) {
    const grease = this.mods.flags.grease ? 1.25 : 1;
    const tele = this.objs.filter((o) => o.t === 'teleporter').sort((a, b) => a.id - b.id);
    let grabbers = 0;
    for (const o of this.objs.slice()) {
      if (o.holdKeep > 0) o.holdKeep -= dt; else if (o.hold > 0) o.hold = Math.max(0, o.hold - dt * 0.7);
      const t = o.t;
      if (GRABBERS.has(t)) grabbers++;
      if (o.fire > 0) continue;
      if (t === 'hob' || t === 'safety_hob' || t === 'danger_hob' || t === 'fryer') this.cookTick(o, dt, grease);
      else if (t === 'mixer' || t === 'rapid_mixer' || t === 'heated_mixer') {
        const it = o.item;
        if (it && it.k === 'f') {
          const f = FOOD[it.i];
          if (it.s === 'raw' && f.chop) {
            it.p += dt / MIXER_T[t];
            if (it.p >= 1) { it.s = 'chopped'; it.p = 0; this.sfx('chop', o.x, o.y); }
          } else if (t === 'heated_mixer' && f.cookFrom && it.s === f.cookFrom) {
            it.p += (dt * grease) / f.cookT;
            if (it.p >= 1) { it.s = 'cooked'; it.p = 0; this.sfx('ding', o.x, o.y); }
          }
        }
      } else if (t === 'dishwasher') {
        if (o.cyc > 0) { o.cyc -= dt; if (o.cyc <= 0) { o.cyc = 0; o.clean += o.dirty; o.dirty = 0; this.sfx('ding', o.x, o.y); } }
      } else if (t === 'soaking_sink') {
        if (o.dirty > 0 && o.clean < 8) { o.sp += dt / 5; if (o.sp >= 1) { o.sp = 0; o.dirty--; o.clean++; this.sfx('splash', o.x, o.y); } }
      } else if (GRABBERS.has(t)) this.grabberTick(o, dt);
      else if (t === 'combiner') this.combinerTick(o);
      else if (t === 'portioner') this.portionerTick(o, dt);
      else if (t === 'teleporter') {
        const i = tele.indexOf(o);
        const partner = tele[i % 2 === 0 ? i + 1 : i - 1];
        if (o.item && !o.rx && partner && !partner.item && partner.fire <= 0) { partner.item = o.item; partner.rx = true; o.item = null; this.sfx('warp', o.x, o.y); }
      } else if (t === 'booking_desk') { /* cooldown handled globally */ }
    }
    this.stats.maxGrabbers = Math.max(this.stats.maxGrabbers, grabbers);
  },

  grabberOut(o) {
    const d = o.t === 'corner_grabber' ? DIRS[(o.r + (o.mir ? 3 : 1)) % 4] : DIRS[o.r];
    return this.cell(o.x + d[0], o.y + d[1]);
  },
  grabberTick(o, dt) {
    if (!o.item) {
      const bd = DIRS[(o.r + 2) % 4];
      const back = this.cell(o.x + bd[0], o.y + bd[1]);
      if (!back || back.fire > 0) return;
      const it = this.srcItem(back);
      if (!it) return;
      if (o.t === 'smart_grabber' && o.filter && this.filterKey(it) !== o.filter) return;
      o.item = this.take(back);
      o.gp = 0;
      return;
    }
    o.gp += dt;
    if (o.gp >= 1.2) {
      const out = this.grabberOut(o);
      if (out && out.fire <= 0 && this.put(out, o.item)) {
        o.item = null; o.gp = 0; this.stats.grabs++; this.sfx('click', o.x, o.y);
      } else o.gp = 1.2; // wait: item is never destroyed, nothing deadlocks
    }
  },
  combinerTick(o) {
    if (!o.item) return;
    const d = DIRS[o.r];
    const front = this.cell(o.x + d[0], o.y + d[1]);
    if (front && this.tryMergeInto(front, o.item)) { o.item = null; this.sfx('place', o.x, o.y); }
  },
  portionerTick(o, dt) {
    if (o.cd > 0) o.cd -= dt;
    const pl = o.item;
    if (!pl || pl.k !== 'p' || pl.d || o.cd > 0) return;
    for (const n of this.neighbors(o)) {
      if ((n.t === 'prep' || n.t === 'frozen_prep') && n.item && n.n > 0 && n.fire <= 0) {
        const key = partKey(n.item);
        if (!pl.c.includes(key) && plateCanAdd(pl, key)) {
          pl.c.push(key); n.n--; if (n.n <= 0) { n.n = 0; n.item = null; }
          o.cd = 1.0; this.sfx('place', o.x, o.y);
          return;
        }
      }
    }
  },

  tickRobots(dt) {
    const walk = (x, y) => ('kdDmF'.includes(this.floor(x, y))) && !this.cell(x, y);
    for (const r of this.robots) {
      const dock = this.objs.find((q) => q.id === r.dock);
      if (!dock) continue;
      if (r.t > 0) {
        r.t -= dt;
        if (r.t <= 0) { if (r.tgt) this.mess.delete(r.tgt); r.tgt = null; this.sfx('splash', r.x, r.y); }
        continue;
      }
      if (r.path.length) {
        const [px, py] = r.path[0];
        const dx = px + 0.5 - r.x, dy = py + 0.5 - r.y, d = Math.hypot(dx, dy), step = 2.3 * dt;
        if (d <= step) { r.x = px + 0.5; r.y = py + 0.5; r.path.shift(); } else { r.x += (dx / d) * step; r.y += (dy / d) * step; }
        if (!r.path.length && r.tgt && this.mess.has(r.tgt)) r.t = 1.0;
        else if (!r.path.length) r.tgt = null;
        continue;
      }
      if (this.mess.size === 0) continue;
      const sx = Math.floor(r.x), sy = Math.floor(r.y);
      const p = this.bfs(sx, sy, (x, y) => this.mess.has(x + ',' + y), walk, 500);
      if (p) {
        if (p.length === 0) { r.tgt = sx + ',' + sy; r.t = 1.0; } else { r.path = p; const l = p[p.length - 1]; r.tgt = l[0] + ',' + l[1]; }
      } else {
        // sitting on the dock: step out
        for (const d of DIRS) { if (walk(dock.x + d[0], dock.y + d[1])) { r.path = [[dock.x + d[0], dock.y + d[1]]]; break; } }
      }
    }
  },
};

};
__defs["customers"]=function(module,exports){
'use strict';
/* Tables, customers, 3-stage patience, orders, mess, waves. */
const NN = __req('shared');
const { AP, TABLE, DIRS, WALK_CUST, dishKey } = NN;

const VAL = { 'bun:ready': 3, 'patty:cooked': 6, 'lettuce:chopped': 3, 'onion:cooked': 4, 'potato:cooked': 5, 'tortilla:cooked': 9, 'gelato:chopped': 10 };
const rnd = Math.random;
const PLAYER_MUL = [0.75, 1.0, 1.25, 1.45];

module.exports = {
  /* ---------------- clusters ---------------- */
  computeClusters() {
    const old = this.clusters;
    const tables = this.objs.filter((o) => AP[o.t].table);
    const seen = new Set();
    const out = [];
    for (const t of tables) {
      if (seen.has(t.id)) continue;
      const cl = { id: out.length, tiles: [t], seats: 1, type: t.t, group: null, coins: 0, state: 'EMPTY' };
      seen.add(t.id);
      if (t.t !== 'bar_table') {
        const stack = [t];
        while (stack.length) {
          const c = stack.pop();
          for (const n of this.neighbors(c)) {
            if (AP[n.t].table && n.t !== 'bar_table' && !seen.has(n.id)) { seen.add(n.id); cl.tiles.push(n); stack.push(n); }
          }
        }
        cl.tiles.sort((a, b) => a.y - b.y || a.x - b.x);
        cl.type = cl.tiles[0].t;
        const sum = cl.tiles.reduce((s, q) => s + TABLE[q.t].seats, 0);
        cl.seats = Math.min(4, sum - (cl.tiles.length - 1));
      }
      for (const oc of old) {
        if (oc.tiles.some((q) => cl.tiles.some((r) => r.id === q.id))) { if (oc.group) { cl.group = oc.group; oc.group.cl = cl.id; } cl.coins += oc.coins; }
      }
      out.push(cl);
    }
    this.clusters = out;
    // reachability from the front door for customers
    const door = this.layout.door;
    const walk = (x, y) => WALK_CUST.has(this.floor(x, y)) && !this.cell(x, y);
    this.dist = new Map();
    const q = [[door, 10]]; this.dist.set(door + ',10', 0);
    for (let i = 0; i < q.length; i++) {
      const [x, y] = q[i];
      for (const d of DIRS) {
        const nx = x + d[0], ny = y + d[1];
        if (!this.inb(nx, ny) || this.dist.has(nx + ',' + ny) || !walk(nx, ny)) continue;
        this.dist.set(nx + ',' + ny, this.dist.get(x + ',' + y) + 1); q.push([nx, ny]);
      }
    }
    for (const cl of this.clusters) {
      let best = null, bd = 1e9;
      for (const t of cl.tiles) for (const d of DIRS) {
        const k = (t.x + d[0]) + ',' + (t.y + d[1]);
        if (this.dist.has(k) && this.floor(t.x + d[0], t.y + d[1]) === 'd' && this.dist.get(k) < bd) { bd = this.dist.get(k); best = [t.x + d[0], t.y + d[1]]; }
      }
      cl.seat = best; cl.sd = bd;
    }
  },
  clusterOf(o) { return this.clusters.find((c) => c.tiles.includes(o)) || null; },
  clusterFree(cl) { return !cl.group && cl.coins <= 0 && cl.tiles.every((t) => !t.plates.length); },
  maxSeats() { let m = 1; for (const c of this.clusters) if (c.seat && c.seats > m) m = c.seats; return m; },

  /* ---------------- scheduling ---------------- */
  patMul(cl, vip) {
    const d = this.day;
    return Math.max(0.55, 1 - 0.018 * (d - 1)) * this.mods.pat * (cl ? TABLE[cl.type].pat : 1) * (vip ? 0.5 : 1);
  },
  genSchedule() {
    const d = this.day, np = Math.max(1, Math.min(4, this.nPlayers));
    const N = Math.max(3, Math.round((4.5 + d * 1.7) * PLAYER_MUL[np - 1] * this.mods.cust));
    const maxS = Math.min(4, this.maxSeats());
    const groups = [];
    let sum = 0;
    while (sum < N) {
      const w = [Math.max(10, 55 - d * 2), 35, 10 + d * 1.5, d > 4 ? 3 + d : 0];
      for (let i = maxS; i < 4; i++) w[i] = 0;
      let r = rnd() * w.reduce((a, b) => a + b, 0), n = 1;
      for (let i = 0; i < 4; i++) { r -= w[i]; if (r <= 0) { n = i + 1; break; } }
      groups.push({ n, vip: !!this.mods.flags.vip && rnd() < 0.12 });
      sum += n;
    }
    const len = this.dayLen, lo = 3, hi = len - 22;
    for (const g of groups) {
      if (this.mods.flags.rush && rnd() < 0.5) g.t = len * (0.4 + rnd() * 0.2);
      else g.t = lo + rnd() * (hi - lo);
    }
    if (this.mods.flags.closing) { for (let i = 0; i < 2; i++) groups.push({ n: 1 + Math.floor(rnd() * 2), vip: false, t: len - 20 + i * 0.5 }); }
    groups.sort((a, b) => a.t - b.t);
    this.sched = groups;
  },

  spawnGroup(spec, dummy) {
    const g = {
      id: this.gid++, n: spec.n, vip: !!spec.vip, dummy: !!dummy, state: 'queue', x: 17.5, y: 10.5, path: [], cl: null,
      pqMax: 60 * this.patMul(null, spec.vip), pq: 0, po: 0, poMax: 0, thinkT: 0, members: [],
    };
    g.pq = g.pqMax;
    for (let i = 0; i < g.n; i++) g.members.push({ id: i, courses: [], ci: 0, cs: 'wait', eatT: 0, pd: 0, pdMax: 0, pay: 0, ayce: false });
    this.groups.push(g);
    this.queue.push(g);
    return g;
  },
  callWave(c) {
    if (!(this.phase === 'SERVICE' || this.phase === 'SANDBOX')) { this.say(c.id, 'Booking Desk works during Service.', 'warn'); return; }
    if (this.bookCd > 0) { this.say(c.id, 'Booking Desk cooling down...', 'warn'); this.sfx('buzz', c.x, c.y); return; }
    if (this.phase === 'SANDBOX') {
      for (let i = 0; i < 3; i++) this.spawnGroup({ n: 1 + Math.floor(rnd() * Math.min(4, this.maxSeats())) });
      this.bookCd = 6; this.sfx('ding', c.x, c.y); return;
    }
    if (!this.sched.length) { this.say(c.id, 'No more customers are scheduled today!', 'info'); return; }
    let cnt = 0;
    for (let i = 0; i < 2 && this.sched.length; i++) { const s = this.sched.shift(); cnt += s.n; this.spawnGroup(s); }
    const bonus = cnt * 5;
    this.coins += bonus; this.stats.earned += bonus; this.bookCd = 20;
    this.say(0, 'Wave called early! +' + bonus + ' coins', 'good'); this.sfx('cash', c.x, c.y);
  },

  /* ---------------- orders ---------------- */
  makeOrder(g, cl) {
    const m = this.mods, menu = m.menu, noSide = TABLE[cl.type].noSide;
    for (const mem of g.members) {
      const courses = [];
      if (menu.nachos && rnd() < 0.55) courses.push({ k: 'app', parts: ['tortilla:cooked'] });
      const parts = ['bun:ready', 'patty:cooked'];
      const plain = m.flags.picky && rnd() < 0.3;
      mem.plain = plain;
      if (m.flags.double && rnd() < 0.35) parts.push('patty:cooked');
      if (!plain) {
        if (menu.lettuce && rnd() < 0.6) parts.push('lettuce:chopped');
        if (menu.onion && rnd() < 0.5) parts.push('onion:cooked');
        if (menu.fries && !noSide && rnd() < 0.5) parts.push('potato:cooked');
      }
      courses.push({ k: 'main', parts });
      if (menu.dessert) courses.push({ k: 'dessert', parts: ['gelato:chopped'] });
      mem.courses = courses; mem.ci = 0; mem.cs = 'wait';
      mem.pdMax = mem.pd = this.courseTime(courses[0], g, cl);
    }
  },
  courseTime(course, g, cl) {
    const base = course.k === 'main' ? 75 : course.k === 'app' ? 55 : 50;
    return base * this.patMul(cl, g.vip);
  },
  price(course, cl, g, tip) {
    let s = course.parts.reduce((a, p) => a + (VAL[p] || 3), 0) + (course.k === 'main' ? 5 : 0);
    s *= 1 + 0.05 * (this.day - 1);
    s *= this.mods.coin * TABLE[cl.type].pay * (g.vip ? 3 : 1) * tip;
    return Math.round(s);
  },
  takeOrder(g, chef) {
    const cl = this.clusters[g.cl];
    if (!cl || g.state !== 'ready') return;
    this.makeOrder(g, cl);
    g.state = 'wait';
    this.sfx('order', cl.tiles[0].x, cl.tiles[0].y);
  },
  terminalOrder(chef) {
    const g = this.groups.filter((q) => q.state === 'ready').sort((a, b) => a.id - b.id)[0];
    if (!g) { this.say(chef.id, 'No tables are ready to order.', 'info'); this.sfx('buzz', chef.x, chef.y); return; }
    this.takeOrder(g, chef);
    this.say(chef.id, 'Order taken remotely!', 'good');
  },
  collectCoins(cl, chef) {
    const v = Math.floor(cl.coins);
    cl.coins = 0; this.coins += v; this.stats.earned += v;
    this.sfx('cash', cl.tiles[0].x, cl.tiles[0].y);
    this.ev({ e: 'coin', x: cl.tiles[0].x + 0.5, y: cl.tiles[0].y + 0.2, v });
  },

  /* put plate on a table: serve a matching waiting customer */
  serveTable(o, it, dry) {
    if (it.k !== 'p' || it.d || !it.c.length) return false;
    const cl = this.clusterOf(o);
    if (!cl || !cl.group || cl.group.state !== 'wait' || o.plates.length >= 3) return false;
    const g = cl.group, dk = dishKey(it.c);
    const m = g.members.find((q) => q.cs === 'wait' && dishKey(q.courses[q.ci].parts) === dk);
    if (!m) return false;
    if (dry) return true;
    const tip = this.mods.flags.tipping && m.pd / m.pdMax >= 0.7 ? 1.5 : 1;
    m.pay = g.dummy ? 0 : this.price(m.courses[m.ci], cl, g, tip);
    if (tip > 1) this.ev({ e: 'tip', x: o.x + 0.5, y: o.y });
    m.cs = 'eat'; m.eatT = m.eatMax = TABLE[cl.type].eat;
    it.srv = g.id * 10 + m.id; it.eat = 1;
    o.plates.push(it);
    this.sfx('serve', o.x, o.y);
    return true;
  },
  finishEat(g, m, cl) {
    const sv = g.id * 10 + m.id;
    for (const t of cl.tiles) {
      const i = t.plates.findIndex((p) => p.srv === sv);
      if (i >= 0) t.plates[i] = { k: 'p', d: 1, n: 1, c: [] };
    }
    cl.coins += m.pay;
    this.stats.served++;
    if (!g.dummy && TABLE[cl.type].mess && rnd() < 0.65 && this.mess.size < 28) {
      const opts = [];
      for (const t of cl.tiles) for (const d of DIRS) {
        const x = t.x + d[0], y = t.y + d[1];
        if (this.floor(x, y) === 'd' && !this.cell(x, y) && !this.mess.has(x + ',' + y)) opts.push(x + ',' + y);
      }
      if (opts.length) this.mess.add(opts[Math.floor(rnd() * opts.length)]);
    }
    const cur = m.courses[m.ci];
    if (cur.k === 'main' && this.mods.flags.ayce && !m.ayce && rnd() < 0.35) { m.ayce = true; m.courses.splice(m.ci + 1, 0, { k: 'main', parts: cur.parts.slice() }); }
    m.ci++;
    if (m.ci < m.courses.length) {
      m.cs = 'wait';
      m.pdMax = m.pd = this.courseTime(m.courses[m.ci], g, cl) * (cur.k === 'app' ? 1.35 : 1);
    } else m.cs = 'done';
    if (g.members.every((q) => q.cs === 'done')) this.groupLeave(g, cl);
  },
  groupLeave(g, cl) {
    g.state = 'leave'; cl.group = null; g.cl = null;
    if (g.dummy) { g.dead = true; return; }
    const p = this.bfs(Math.floor(g.x), Math.floor(g.y), (x, y) => x === 17 && y === 10, (x, y) => WALK_CUST.has(this.floor(x, y)) && !this.cell(x, y), 800);
    g.path = p || [[17, 10]];
    this.sfx('leave', g.x, g.y);
  },

  /* ---------------- main tick ---------------- */
  clusterDrain(cl) {
    let f = 1;
    let mess = false, fire = false;
    for (const t of cl.tiles) {
      if (t.fire > 0) fire = true;
      for (const n of this.neighbors(t)) if (n.fire > 0) fire = true;
      for (const k of this.mess) { const [mx, my] = k.split(',').map(Number); if (Math.hypot(mx - t.x, my - t.y) < 1.8) mess = true; }
    }
    if (mess) f *= this.mods.flags.expect ? 2 : 1.3;
    if (fire) f *= 2.5;
    return f;
  },
  tickCustomers(dt) {
    if (this.layoutDirty) { this.computeClusters(); this.layoutDirty = false; }
    if (this.bookCd > 0) this.bookCd -= dt;
    // spawning
    if (this.phase === 'SERVICE') {
      this.clock += dt;
      while (this.sched.length && this.sched[0].t <= this.clock) this.spawnGroup(this.sched.shift());
    } else if (this.phase === 'SANDBOX' && this.spawnOn) {
      this.spawnT -= dt;
      if (this.spawnT <= 0 && this.queue.length < 4) { this.spawnT = 3.5; this.spawnGroup({ n: 1 + Math.floor(rnd() * Math.min(4, this.maxSeats())) }); }
    }
    if (this.practice && this.phase === 'PREP') {
      this.practiceT -= dt;
      if (this.practiceT <= 0) {
        this.practiceT = 1.5;
        const cl = this.clusters.find((c) => this.clusterFree(c) && c.seat);
        if (cl) { const g = this.spawnGroup({ n: 1 }, true); this.queue = this.queue.filter((q) => q !== g); this.seat(g, cl, true); }
      }
    }
    // seating
    this.seatT = (this.seatT || 0) - dt;
    if (this.seatT <= 0) {
      this.seatT = 0.2;
      for (const g of this.queue.slice()) {
        const cl = this.clusters.filter((c) => c.seat && c.seats >= g.n && this.clusterFree(c)).sort((a, b) => a.seats - b.seats || a.sd - b.sd)[0];
        if (cl && this.seat(g, cl, false)) this.queue = this.queue.filter((q) => q !== g);
      }
    }
    // crowding
    const ql = this.queue.length;
    if (ql > 4) this.crowd -= dt * (ql - 4) * 0.05; else this.crowd = Math.min(1, this.crowd + dt * 0.04);
    if (this.crowd <= 0) { this.crowd = this.noLose ? 0.05 : 0; if (!this.noLose) this.gameOver('The queue outside got so big the Space-Health Board shut you down!'); }
    // groups
    for (const g of this.groups) {
      if (g.dead) continue;
      const cl = g.cl !== null ? this.clusters[g.cl] : null;
      if (g.state === 'queue') {
        const qi = this.queue.indexOf(g);
        g.qi = qi;
        const s = this.queueSlots[Math.min(qi, this.queueSlots.length - 1)];
        this.stepTo(g, s[0] + 0.5, s[1] + 0.5, 3.2 * dt);
        if (!g.dummy) { g.pq -= dt; if (g.pq <= 0) this.patienceOut(g, 'was left waiting outside too long'); }
      } else if (g.state === 'walk') {
        if (g.path.length) {
          const [px, py] = g.path[0];
          if (this.stepTo(g, px + 0.5, py + 0.5, 2.9 * dt)) g.path.shift();
        } else if (cl) { g.state = 'think'; g.thinkT = 1.5; g.x = cl.tiles[0].x + 0.5; g.y = cl.tiles[0].y + 0.5; this.sfx('seat', g.x, g.y); }
      } else if (g.state === 'think') {
        g.thinkT -= dt;
        if (g.thinkT <= 0) { g.state = 'ready'; g.poMax = g.po = (g.dummy ? 9999 : 35 * this.patMul(cl, g.vip)); this.sfx('bell', g.x, g.y); }
      } else if (g.state === 'ready') {
        if (!g.dummy) { g.po -= dt * this.clusterDrain(cl); if (g.po <= 0) this.patienceOut(g, 'waited too long to order'); }
      } else if (g.state === 'wait') {
        const dr = g.dummy ? 0 : this.clusterDrain(cl);
        for (const m of g.members) {
          if (m.cs === 'wait') { m.pd -= dt * dr; if (m.pd <= 0 && !g.dummy) { this.patienceOut(g, 'never got their food'); break; } }
          else if (m.cs === 'eat') {
            m.eatT -= dt;
            for (const t of cl.tiles) for (const p of t.plates) if (p.srv === g.id * 10 + m.id) p.eat = Math.max(0, m.eatT / m.eatMax);
            if (m.eatT <= 0) { this.finishEat(g, m, cl); if (g.state !== 'wait') break; }
          }
        }
      } else if (g.state === 'leave') {
        if (g.path.length) { const [px, py] = g.path[0]; if (this.stepTo(g, px + 0.5, py + 0.5, 2.9 * dt)) g.path.shift(); }
        else { this.stepTo(g, 18.6, g.y, 2.9 * dt); if (g.x > 18.4) g.dead = true; }
      }
    }
    this.groups = this.groups.filter((g) => !g.dead);
    this.queue = this.queue.filter((g) => !g.dead);
    // cluster display state
    for (const cl of this.clusters) {
      const g = cl.group;
      if (!g) cl.state = (cl.coins > 0 || cl.tiles.some((t) => t.plates.length)) ? 'DIRTY' : 'EMPTY';
      else if (g.state === 'think') cl.state = 'SEATED_THINKING';
      else if (g.state === 'ready') cl.state = 'READY_TO_ORDER';
      else cl.state = g.members.some((m) => m.cs === 'wait') ? 'WAITING_FOR_FOOD' : 'EATING';
    }
  },
  stepTo(g, tx, ty, step) {
    const dx = tx - g.x, dy = ty - g.y, d = Math.hypot(dx, dy);
    if (d <= step) { g.x = tx; g.y = ty; return true; }
    g.x += (dx / d) * step; g.y += (dy / d) * step; return false;
  },
  seat(g, cl, instant) {
    const p = instant ? [] : this.bfs(Math.floor(g.x), Math.floor(g.y), (x, y) => x === cl.seat[0] && y === cl.seat[1], (x, y) => WALK_CUST.has(this.floor(x, y)) && !this.cell(x, y), 900);
    if (!p) return false;
    cl.group = g; g.cl = cl.id; g.path = p; g.state = 'walk';
    if (instant) { g.x = cl.tiles[0].x + 0.5; g.y = cl.tiles[0].y + 0.5; }
    return true;
  },
  patienceOut(g, why) {
    if (this.noLose || g.dummy) {
      if (g.cl !== null) { const cl = this.clusters[g.cl]; if (cl) { cl.group = null; } }
      g.state = 'leave'; g.cl = null; g.path = [[17, 10]]; this.queue = this.queue.filter((q) => q !== g); this.sfx('angry', g.x, g.y);
      return;
    }
    this.gameOver('A customer ' + why + '. The Space-Health Board has shut you down!');
  },
  serGroup(g) {
    const s = { i: g.id, s: g.state, x: +g.x.toFixed(2), y: +g.y.toFixed(2), n: g.n, v: g.vip ? 1 : 0, cl: g.cl, qi: g.qi || 0 };
    if (g.state === 'queue') { s.pr = +(g.pq / g.pqMax).toFixed(3); s.pk = 'q'; }
    else if (g.state === 'ready') { s.pr = +Math.max(0, g.po / g.poMax).toFixed(3); s.pk = 'o'; }
    else if (g.state === 'wait') {
      let r = 1;
      for (const m of g.members) if (m.cs === 'wait') r = Math.min(r, m.pd / m.pdMax);
      s.pr = +Math.max(0, r).toFixed(3); s.pk = 'd';
      s.m = g.members.map((m) => ({ s: m.cs[0], cu: m.courses[m.ci] ? m.courses[m.ci].parts : null, ck: m.courses[m.ci] ? m.courses[m.ci].k : '', rest: m.courses.length - m.ci - 1, pl: m.plain ? 1 : 0, e: m.cs === 'eat' ? +(m.eatT / m.eatMax).toFixed(2) : 0 }));
    }
    if (g.dummy) s.du = 1;
    return s;
  },
};

};
__defs["flow"]=function(module,exports){
'use strict';
/* Phases, shop, roguelike card drafts, day cycle, overtime, game over, master tick. */
const NN = __req('shared');
const { AP, CARDS, SHOP_SPOTS, TABLE } = NN;

const SHOP_W = {
  counter: 6, workstation: 2, prep: 3, frozen_prep: 0.6, hob: 5, safety_hob: 1, danger_hob: 1, fryer: 3, mixer: 1.5, rapid_mixer: 0.5,
  starter_sink: 4, sink: 2, power_sink: 0.7, soaking_sink: 0.5, dishwasher: 0.5, bin: 3, compactor: 1, incinerator: 0.4,
  grabber: 5, smart_grabber: 1.5, corner_grabber: 1.5, combiner: 2.5, portioner: 2, teleporter: 0.4, ordering_terminal: 2,
  floor_buffer: 2, blueprint_cabinet: 2.5, research_desk: 1.5, copying_desk: 1.5, discount_desk: 1.5, booking_desk: 1.5,
  plate_stack: 1.5, auto_plate_stack: 0.8, patty_crate: 1, bun_crate: 1, lettuce_crate: 3, onion_crate: 3, potato_crate: 3,
  tortilla_crate: 3, gelato_crate: 3, table: 6, metal_table: 1.5, bar_table: 3, fancy_table: 1.5,
};
const CRATE_MENU = { lettuce_crate: 'lettuce', onion_crate: 'onion', potato_crate: 'fries', tortilla_crate: 'nachos', gelato_crate: 'dessert' };

module.exports = {
  recalcMods() {
    const m = { cust: 1, coin: 1, pat: 1, menu: {}, flags: {} };
    for (const id of this.cards) {
      const c = CARDS.find((q) => q.id === id);
      if (!c) continue;
      const e = c.eff;
      if (e.cust) m.cust += e.cust;
      if (e.coin) m.coin += e.coin;
      if (e.pat) m.pat *= e.pat;
      if (e.menu) m.menu[e.menu] = true;
      if (e.flag) m.flags[e.flag] = true;
    }
    m.cust = Math.max(0.5, m.cust);
    this.mods = m;
  },

  /* ---------------- shop ---------------- */
  rollShop(reset) {
    if (reset) this.rerolls = 0;
    const menu = this.mods.menu;
    const pool = Object.keys(SHOP_W).map((t) => {
      let w = SHOP_W[t];
      if (CRATE_MENU[t] && !menu[CRATE_MENU[t]]) w = 0;
      if (t === 'fryer' && !menu.fries && !menu.nachos) w = 0.4;
      if (t === 'onion_crate' && menu.onion) w = 3;
      return { t, w };
    });
    const picks = [];
    if (this.day === 1 && reset) { picks.push('table', 'counter'); }
    while (picks.length < SHOP_SPOTS.length) {
      const tot = pool.reduce((s, p) => s + (picks.includes(p.t) ? 0 : p.w), 0);
      let r = Math.random() * tot;
      for (const p of pool) {
        if (picks.includes(p.t)) continue;
        r -= p.w;
        if (r <= 0) { picks.push(p.t); break; }
      }
    }
    this.shop = picks.slice(0, SHOP_SPOTS.length).map((t, i) => ({ x: SHOP_SPOTS[i][0], y: SHOP_SPOTS[i][1], t, cost: AP[t].cost }));
  },
  reroll(c) {
    const cost = 10 * Math.pow(2, this.rerolls);
    if (this.coins < cost) { this.say(c.id, 'Reroll costs ' + cost + ' coins!', 'warn'); this.sfx('buzz', c.x, c.y); return; }
    this.coins -= cost; this.rerolls++;
    this.rollShop(false);
    this.sfx('cash', c.x, c.y);
  },
  catalogBuy(id, type) {
    const c = this.chefs.get(id);
    if (!c || !this.sandbox || c.held || !AP[type]) return;
    if (this.coins < AP[type].cost) { this.say(id, 'Not enough coins!', 'warn'); return; }
    this.coins -= AP[type].cost;
    c.held = { k: 'ap', t: type, r: 0 };
    this.sfx('cash', c.x, c.y);
  },

  /* ---------------- phases ---------------- */
  toggleEnter(c) {
    if (this.phase === 'PREP') {
      this.practice = !this.practice;
      this.practiceT = 0.5;
      if (!this.practice) this.clearPractice();
      this.say(0, this.practice ? 'PRACTICE MODE: dummy customers test your kitchen. No risk, no coins!' : 'Practice mode off.', 'info');
    } else if (this.phase === 'SANDBOX') {
      this.spawnOn = !this.spawnOn;
      this.say(0, this.spawnOn ? 'Customer waves ON' : 'Customer waves OFF', 'info');
    }
  },
  clearPractice() {
    for (const g of this.groups) { if (g.dummy) g.dead = true; }
    this.groups = this.groups.filter((g) => !g.dead);
    this.queue = this.queue.filter((g) => !g.dummy);
    for (const cl of this.clusters) { if (cl.group && cl.group.dummy) cl.group = null; cl.coins = 0; for (const t of cl.tiles) t.plates = []; }
  },
  forceStart(c) {
    if (this.phase === 'PREP') this.startService();
  },
  startService() {
    if (!this.clusters.length) { this.blockT = 3; this.say(0, 'Place at least one table first!', 'warn'); return; }
    for (const ch of this.chefs.values()) if (!ch.conn && ch.held && (ch.held.k === 'ap' || ch.held.k === 'bp')) ch.held = null;
    for (const ch of this.chefs.values()) if (ch.held && ch.held.k === 'ap') { this.blockT = 3; this.say(0, ch.name + ' is still holding an appliance!', 'warn'); return; }
    if (this.practice) { this.practice = false; this.clearPractice(); }
    this.phase = 'SERVICE';
    this.dayLen = 90 + 3 * Math.min(this.day, 15);
    this.clock = 0; this.shop = []; this.crowd = 1; this.dayStartEarned = this.stats.earned; this.dayStartServed = this.stats.served;
    this.genSchedule();
    this.banner = { txt: 'Day ' + this.day + ' - SERVICE!', t: 2.5 };
    this.sfx('bell', 0, 0);
  },
  endDay() {
    this.phase = 'DAYEND';
    for (const cl of this.clusters) { if (cl.coins > 0) { this.coins += cl.coins; this.stats.earned += cl.coins; cl.coins = 0; } }
    const earned = Math.floor(this.stats.earned - this.dayStartEarned);
    this.dayReport = { day: this.day, earned, served: this.stats.served - this.dayStartServed };
    this.stats.days = this.day;
    this.overnight();
    this.banner = { txt: 'Day ' + this.day + ' complete!  +' + earned + ' coins', t: 4 };
    this.afterDayT = 4;
    this.sfx('cash', 0, 0);
  },
  overnight() {
    for (const o of this.objs) {
      o.fire = 0;
      if (o.t !== 'frozen_prep') {
        if (o.item && o.item.k !== 't') o.item = null;
        if (o.t === 'prep') { o.n = 0; o.item = null; }
      }
      if (o.plates) o.plates = [];
      if (o.dirty !== undefined) { o.dirty = 0; o.clean = 0; o.cyc = 0; o.sp = 0; }
      if (o.cnt !== undefined) o.cnt = 0;
      if (o.t === 'auto_plate_stack') o.n = 8;
      if (o.gp !== undefined) o.gp = 0;
    }
    this.mess.clear(); this.bookCd = 0;
    for (const r of this.robots) { r.path = []; r.t = 0; r.tgt = null; }
    for (const cl of this.clusters) { cl.group = null; cl.coins = 0; }
    this.groups = []; this.queue = []; this.sched = [];
  },
  afterDay() {
    this.dayReport = null;
    const d = this.day;
    if (d === 15 && !this.overtime) { this.phase = 'VICTORY'; this.victory = { votes: {}, left: 40 }; this.banner = { txt: 'FRANCHISE COMPLETE!', t: 4 }; return; }
    if (d % 3 === 0) { this.startDraft(); if (this.draft) return; }
    this.nextDay();
  },
  nextDay() {
    this.day++;
    this.phase = 'PREP';
    this.draft = null;
    this.rollShop(true);
    this.banner = { txt: (this.day > 15 ? 'OVERTIME Day ' : 'Day ') + this.day + ' - Prep Phase', t: 3 };
  },
  startDraft() {
    const pool = CARDS.filter((c) => !this.cards.includes(c.id));
    if (!pool.length) { this.draft = null; return; }
    const opts = [];
    while (opts.length < 2 && pool.length) opts.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0].id);
    this.phase = 'DRAFT';
    this.draft = { opts, votes: {}, left: 45 };
  },
  vote(id, card) {
    if (this.phase !== 'DRAFT' || !this.draft || !this.draft.opts.includes(card)) return;
    this.draft.votes[id] = card;
    const active = Array.from(this.chefs.values()).filter((c) => c.conn);
    if (active.every((c) => this.draft.votes[c.id])) this.resolveDraft();
  },
  resolveDraft() {
    const d = this.draft;
    const tally = {};
    d.opts.forEach((o) => (tally[o] = 0));
    Object.values(d.votes).forEach((v) => { tally[v]++; });
    const max = Math.max(...Object.values(tally));
    const top = d.opts.filter((o) => tally[o] === max);
    const pick = top[Math.floor(Math.random() * top.length)];
    this.cards.push(pick); this.recalcMods();
    const card = CARDS.find((c) => c.id === pick);
    this.say(0, 'Card chosen: ' + card.name, 'good');
    this.nextDay();
  },
  victoryVote(id, choice) {
    if (this.phase !== 'VICTORY') return;
    this.victory.votes[id] = choice;
    const active = Array.from(this.chefs.values()).filter((c) => c.conn);
    if (active.every((c) => this.victory.votes[c.id])) this.resolveVictory();
  },
  resolveVictory() {
    const v = Object.values(this.victory.votes);
    const ot = v.filter((x) => x === 'overtime').length, cl = v.filter((x) => x === 'claim').length;
    this.victory = null;
    if (cl > ot) { this.over = { win: true, cause: 'You franchised the galaxy!', day: this.day, stats: this.finalStats() }; this.phase = 'OVER'; return; }
    this.overtime = true;
    this.startDraft();
    if (!this.draft) this.nextDay();
  },
  finalStats() {
    const s = this.stats;
    return { day: this.day, served: s.served, earned: Math.floor(s.earned), grabs: s.grabs, grabbers: s.maxGrabbers, researches: s.researches, copies: s.copies, fires: s.fires, cards: this.cards.length };
  },
  gameOver(cause) {
    if (this.over || this.noLose) return;
    this.over = { win: false, cause, day: this.day, stats: this.finalStats() };
    this.phase = 'OVER';
    this.sfx('alarm', 0, 0);
  },

  /* ---------------- master tick ---------------- */
  tick(dt) {
    this.tickN++; this.time += dt;
    if (this.banner) { this.banner.t -= dt; if (this.banner.t <= 0) this.banner = null; }
    if (this.over) return;
    if (this.layoutDirty) { this.computeClusters(); this.layoutDirty = false; }
    this.tickChefs(dt);
    this.tickObjs(dt);
    this.tickFire(dt);
    this.tickRobots(dt);
    if (this.live()) this.tickCustomers(dt);
    if (this.phase === 'PREP') {
      const act = Array.from(this.chefs.values()).filter((c) => c.conn);
      this.blockT = Math.max(0, (this.blockT || 0) - dt);
      if (act.length && act.every((c) => c.ready) && this.blockT <= 0) this.startService();
    } else if (this.phase === 'SERVICE') {
      if (this.clock >= this.dayLen && !this.sched.length && !this.groups.length) this.endDay();
    } else if (this.phase === 'DAYEND') {
      this.afterDayT -= dt;
      if (this.afterDayT <= 0) this.afterDay();
    } else if (this.phase === 'DRAFT' && this.draft) {
      this.draft.left -= dt;
      if (this.draft.left <= 0) this.resolveDraft();
    } else if (this.phase === 'VICTORY' && this.victory) {
      this.victory.left -= dt;
      if (this.victory.left <= 0) this.resolveVictory();
    }
  },
};

};
__defs["game"]=function(module,exports){
'use strict';
/* Authoritative simulation core: world, objects, snapshots. Behaviour is mixed in from sibling modules. */
const NN = __req('shared');
const { W, H, AP, TABLE, LAYOUTS, DIRS } = NN;

class Game {
  constructor(players, cfg) {
    this.cfg = cfg;
    this.sandbox = cfg.mode === 'sandbox';
    this.layout = LAYOUTS.find((l) => l.id === cfg.layout) || LAYOUTS[0];
    this.grid = this.layout.build();
    this.objs = [];
    this.cells = Array.from({ length: H }, () => Array(W).fill(null));
    this.nextId = 1;
    this.chefs = new Map();
    this.events = [];
    this.mess = new Set();
    this.robots = [];
    this.fires = 0;
    this.time = 0;
    this.tickN = 0;
    this.phase = this.sandbox ? 'SANDBOX' : 'PREP';
    this.day = 1;
    this.clock = 0;
    this.dayLen = 100;
    this.cards = [];
    this.mods = { cust: 1, coin: 1, pat: 1, menu: {}, flags: {} };
    this.stats = { served: 0, coins: 0, earned: 0, days: 0, grabs: 0, fires: 0, researches: 0, copies: 0, maxGrabbers: 0 };
    this.shop = [];
    this.rerolls = 0;
    this.practice = false;
    this.spawnOn = false;
    this.groups = [];
    this.queue = [];
    this.sched = [];
    this.gid = 1;
    this.crowd = 1;
    this.clusters = [];
    this.layoutDirty = true;
    this.draft = null;
    this.over = null;
    this.banner = null;
    this.dayReport = null;
    this.noLose = this.sandbox;
    this.nPlayers = players.length;
    this.coins = this.sandbox ? 1000 : 60 + 20 * players.length;
    this.queueSlots = NN.queueSlots(this.layout.door);
    this.bookCd = 0;
    this.practiceT = 0;
    this.spawnT = 0;
    for (const [t, x, y, extra] of this.layout.starter) {
      const o = this.mkObj(t, x, y, 0);
      if (extra === 'ext') o.item = { k: 't', t: 'ext' };
      if (extra === 'mop') o.item = { k: 't', t: 'mop' };
    }
    for (const [x, y] of this.layout.passes) { const o = this.mkObj('counter', x, y, 0); o.fixed = true; }
    if (this.sandbox) for (const c of NN.CARDS) this.cards.push(c.id);
    this.recalcMods();
    players.forEach((p) => this.addChef(p));
    if (!this.sandbox) this.rollShop(true);
    this.banner = { txt: this.sandbox ? 'Automation Sandbox' : 'Day 1 - Prep Phase', t: 3 };
  }

  /* ---------- chefs ---------- */
  addChef(p) {
    const idx = this.chefs.size % 4;
    const sp = this.layout.spawns[idx];
    const c = {
      id: p.id, name: p.name, color: p.color, hat: p.hat,
      x: sp[0] + 0.5, y: sp[1] + 0.5, fx: 0, fy: 1, held: null, inq: [], budget: 0.2, ack: 0,
      eDown: false, shift: false, act: null, prog: 0, ready: false, conn: true, tap: false,
    };
    this.chefs.set(p.id, c);
    return c;
  }

  /* ---------- world helpers ---------- */
  inb(x, y) { return x >= 0 && y >= 0 && x < W && y < H; }
  cell(x, y) { return this.inb(x, y) ? this.cells[y][x] : null; }
  floor(x, y) { return this.inb(x, y) ? this.grid[y][x] : '#'; }
  solid(x, y) {
    if (!this.inb(x, y)) return true;
    if (this.grid[y][x] === '#') return true;
    return !!this.cells[y][x];
  }
  isEditTile(x, y) {
    const f = this.floor(x, y);
    return f === 'k' || f === 'd';
  }
  canEdit() { return this.phase === 'PREP' || this.phase === 'SANDBOX'; }
  live() { return this.phase === 'SERVICE' || this.phase === 'SANDBOX' || this.practice; }

  mkObj(type, x, y, r) {
    const o = { id: this.nextId++, x, y, t: type, r: r || 0, item: null, fire: 0 };
    if (type === 'prep' || type === 'frozen_prep') o.n = 0;
    if (NN.SINKS.has(type)) { o.dirty = 0; o.clean = 0; o.sp = 0; o.cyc = 0; }
    if (NN.BINS[type] !== undefined) o.cnt = 0;
    if (type === 'auto_plate_stack') o.n = 8;
    if (AP[type] && AP[type].table) o.plates = [];
    if (type === 'blueprint_cabinet') o.bp = null;
    if (type === 'research_desk' || type === 'copying_desk' || type === 'discount_desk') o.hold = 0;
    if (NN.GRABBERS.has(type)) { o.gp = 0; o.filter = null; }
    if (type === 'portioner') o.cd = 0;
    if (type === 'floor_buffer') this.robots.push({ id: this.nextId++, dock: o.id, x: x + 0.5, y: y + 0.5, path: [], t: 0, tgt: null });
    this.objs.push(o);
    this.cells[y][x] = o;
    this.layoutDirty = true;
    return o;
  }
  removeObj(o) {
    this.objs = this.objs.filter((q) => q !== o);
    this.cells[o.y][o.x] = null;
    this.robots = this.robots.filter((r) => r.dock !== o.id);
    this.layoutDirty = true;
  }
  isEmptyObj(o) {
    if (o.item || o.fire > 0) return false;
    if (o.n > 0 && (o.t === 'prep' || o.t === 'frozen_prep')) return false;
    if (o.dirty > 0 || o.clean > 0 || o.cyc > 0) return false;
    if (o.plates && o.plates.length) return false;
    if (o.bp) return false;
    if (o.cnt > 0) return false;
    if (o.t === 'auto_plate_stack' && o.n !== 8) return true;
    return true;
  }
  neighbors(o) { return DIRS.map((d) => this.cell(o.x + d[0], o.y + d[1])).filter(Boolean); }

  /* ---------- events ---------- */
  ev(e) { this.events.push(e); }
  sfx(n, x, y) { this.events.push({ e: 'sfx', n, x, y }); }
  say(to, txt, k) { this.events.push({ e: 'msg', to: to || 0, txt, k: k || 'info' }); }

  /* ---------- snapshot ---------- */
  serObj(o) {
    const s = { i: o.id, x: o.x, y: o.y, t: o.t, r: o.r };
    if (o.item) s.it = this.serItem(o.item);
    if (o.fire > 0) s.f = 1;
    if (o.fixed) s.fx = 1;
    if (o.mir) s.mr = 1;
    if (o.n !== undefined && (o.t === 'prep' || o.t === 'frozen_prep' || o.t === 'auto_plate_stack')) s.n = o.n;
    if (o.dirty !== undefined) { s.d = o.dirty; s.cl = o.clean; if (o.cyc > 0) s.cy = +(o.cyc / 6).toFixed(2); if (o.sp > 0) s.sp = +o.sp.toFixed(2); }
    if (o.cnt !== undefined) { s.cn = o.cnt; s.cap = NN.BINS[o.t]; }
    if (o.plates && o.plates.length) s.pl = o.plates.map((p) => this.serItem(p));
    if (o.bp) s.bp = o.bp;
    if (o.hold > 0) s.h = +o.hold.toFixed(2);
    if (o.filter) s.fl = o.filter;
    if (o.t === 'booking_desk' && this.bookCd > 0) s.cd = +this.bookCd.toFixed(1);
    if (o.cl !== undefined) s.cc = o.cl;
    return s;
  }
  serItem(it) {
    if (!it) return null;
    if (it.k === 'f') return it.p > 0 ? { k: 'f', i: it.i, s: it.s, p: +it.p.toFixed(2) } : { k: 'f', i: it.i, s: it.s };
    if (it.k === 'p') { const r = { k: 'p', d: it.d, n: it.n, c: it.c }; if (it.srv !== undefined) r.sv = it.srv; if (it.eat) r.ea = it.eat; return r; }
    return it;
  }
  snapshot(ackMap) {
    const ev = this.events; this.events = [];
    const s = {
      t: 's', tk: this.tickN, ph: this.phase, day: this.day, clk: +this.clock.toFixed(2), len: this.dayLen, coins: Math.floor(this.coins),
      pr: this.practice ? 1 : 0, sp: this.spawnOn ? 1 : 0, cr: +this.crowd.toFixed(3), qn: this.queue.length,
      cards: this.cards, rr: this.shop.length ? 10 * Math.pow(2, this.rerolls) : 0, bk: +this.bookCd.toFixed(1),
      ch: [], ob: this.objs.map((o) => this.serObj(o)), ms: Array.from(this.mess), ev,
      sh: this.shop.map((e) => ({ x: e.x, y: e.y, t: e.t, c: e.cost })),
      rb: this.robots.map((r) => ({ x: +r.x.toFixed(2), y: +r.y.toFixed(2), w: r.t > 0 ? 1 : 0 })),
      cu: this.groups.map((g) => this.serGroup(g)),
      cl: this.clusters.map((c) => ({ i: c.id, st: c.state, co: Math.floor(c.coins), tl: c.tiles.map((o) => o.id), se: c.seats })),
    };
    if (this.banner) { s.bn = this.banner.txt; }
    if (this.draft) s.dr = { opts: this.draft.opts, votes: this.draft.votes, left: +this.draft.left.toFixed(1) };
    if (this.over) s.ov = this.over;
    if (this.dayReport) s.rp = this.dayReport;
    if (this.victory) { s.vc = this.victory; s.fs = this.finalStats(); }
    s.ch = Array.from(this.chefs.values()).map((c) => ({
      id: c.id, n: c.name, c: c.color, h: c.hat, x: +c.x.toFixed(3), y: +c.y.toFixed(3), fx: +c.fx.toFixed(2), fy: +c.fy.toFixed(2),
      he: this.serItem(c.held), pg: +c.prog.toFixed(2), rd: c.ready ? 1 : 0, ak: c.ack, on: c.conn ? 1 : 0, ac: c.act ? c.act.kind : '',
    }));
    return s;
  }
}

Object.assign(Game.prototype, __req('items'), __req('chef'), __req('objs'), __req('customers'), __req('flow'));
module.exports = Game;

};
/* NomNova! authoritative multiplayer server: Express (static) + ws (rooms, reconnect, heartbeat, 30Hz sim). */
const path = require('path');
const http = require('http');
const express = require('express');
const { WebSocketServer } = require('ws');
const NN = __req('shared');
const Game = __req('game');

const PORT = process.env.PORT || 3000;
const TICK_HZ = 30, STEP = 1 / TICK_HZ, SNAP_EVERY = 2;

const app = express();
const __page=()=>path.join(__dirname,'index.html');
app.get(['/','/index.html'],(req,res)=>res.sendFile(__page()));
app.get('/healthz', (req, res) => res.json({ ok: true, rooms: rooms.size }));
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 16 * 1024 });

const rooms = new Map();      // code -> room
const byToken = new Map();    // token -> { room, player }

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
function newCode() {
  for (let n = 0; n < 200; n++) {
    let c = '';
    for (let i = 0; i < 4; i++) c += LETTERS[Math.floor(Math.random() * LETTERS.length)];
    if (!rooms.has(c)) return c;
  }
  return null;
}
const cleanName = (s) => String(s || '').replace(/[^\w \-.!?']/g, '').trim().slice(0, 14) || 'Chef';
const cleanColor = (s) => (/^#[0-9a-fA-F]{6}$/.test(s) ? s : NN.COLORS[0]);
const cleanHat = (s) => (NN.HATS.includes(s) ? s : NN.HATS[0]);
const send = (ws, o) => { if (ws && ws.readyState === 1) ws.send(typeof o === 'string' ? o : JSON.stringify(o)); };

function lobbyMsg(room, p) {
  return {
    t: 'lobby', code: room.code, you: p.id, host: room.hostId, phase: room.game ? 'game' : 'lobby', cfg: room.cfg,
    players: room.players.map((q) => ({ id: q.id, name: q.name, color: q.color, hat: q.hat, on: q.ws ? 1 : 0 })),
  };
}
function broadcastLobby(room) {
  for (const p of room.players) if (p.ws) send(p.ws, lobbyMsg(room, p));
}
function freeId(room) {
  for (let i = 1; i <= 4; i++) if (!room.players.some((p) => p.id === i)) return i;
  return 0;
}
function attach(room, p, ws) {
  if (p.ws && p.ws !== ws) { try { p.ws.close(4000, 'replaced'); } catch (e) { /* noop */ } }
  p.ws = ws; ws.nnPlayer = p; ws.nnRoom = room; ws.isAlive = true; ws.miss = 0;
  room.last = Date.now();
  if (room.game) { const c = room.game.chefs.get(p.id); if (c) c.conn = true; }
  send(ws, { t: 'welcome', token: p.token, id: p.id, code: room.code });
  broadcastLobby(room);
}
function detach(ws) {
  const p = ws.nnPlayer, room = ws.nnRoom;
  if (!p || !room || p.ws !== ws) return;
  p.ws = null; room.last = Date.now();
  if (room.game) { const c = room.game.chefs.get(p.id); if (c) { c.conn = false; c.eDown = false; c.inq = []; c.ready = false; } }
  if (!room.game) { // in lobby: a drop frees the slot after a grace period
    p.dropAt = Date.now();
  }
  if (room.hostId === p.id) {
    const other = room.players.find((q) => q.ws && q.id !== p.id);
    if (other) room.hostId = other.id;
  }
  broadcastLobby(room);
}
function removePlayer(room, p) {
  room.players = room.players.filter((q) => q !== p);
  byToken.delete(p.token);
  if (room.game) { const c = room.game.chefs.get(p.id); if (c) { c.conn = false; room.game.chefs.delete(p.id); } }
  if (room.hostId === p.id) { const n = room.players.find((q) => q.ws) || room.players[0]; room.hostId = n ? n.id : 0; }
  if (!room.players.length) rooms.delete(room.code);
  else broadcastLobby(room);
}

function onMessage(ws, raw) {
  let m;
  try { m = JSON.parse(raw); } catch (e) { return; }
  if (!m || typeof m.t !== 'string') return;
  const p = ws.nnPlayer, room = ws.nnRoom;
  switch (m.t) {
    case 'hello': {
      const rec = byToken.get(String(m.token || ''));
      if (rec && rooms.has(rec.room.code)) { attach(rec.room, rec.player, ws); return; }
      send(ws, { t: 'hi' });
      return;
    }
    case 'create': {
      if (p) return;
      const code = newCode();
      if (!code) return send(ws, { t: 'err', m: 'Server is full, try later.' });
      const token = String(m.token || '').slice(0, 64) || Math.random().toString(36).slice(2);
      const pl = { id: 1, token, name: cleanName(m.name), color: cleanColor(m.color), hat: cleanHat(m.hat), ws: null };
      const r = { code, players: [pl], hostId: 1, cfg: { mode: 'standard', layout: 'compact' }, game: null, last: Date.now() };
      rooms.set(code, r); byToken.set(token, { room: r, player: pl });
      attach(r, pl, ws);
      return;
    }
    case 'join': {
      if (p) return;
      const r = rooms.get(String(m.code || '').toUpperCase().trim());
      if (!r) return send(ws, { t: 'err', m: 'Room not found. Check the code!' });
      const token = String(m.token || '').slice(0, 64) || Math.random().toString(36).slice(2);
      const existing = byToken.get(token);
      if (existing && existing.room === r) { attach(r, existing.player, ws); return; }
      const id = freeId(r);
      if (!id) return send(ws, { t: 'err', m: 'That room is full (4 chefs max).' });
      const pl = { id, token, name: cleanName(m.name), color: cleanColor(m.color), hat: cleanHat(m.hat), ws: null };
      r.players.push(pl); byToken.set(token, { room: r, player: pl });
      if (r.game) r.game.addChef(pl);
      attach(r, pl, ws);
      return;
    }
    default: break;
  }
  if (!p || !room) return;
  room.last = Date.now();
  const g = room.game;
  switch (m.t) {
    case 'prof':
      if (!g) { p.name = cleanName(m.name); p.color = cleanColor(m.color); p.hat = cleanHat(m.hat); broadcastLobby(room); }
      break;
    case 'cfg':
      if (!g && room.hostId === p.id) {
        if (m.mode === 'standard' || m.mode === 'sandbox') room.cfg.mode = m.mode;
        if (NN.LAYOUTS.some((l) => l.id === m.layout)) room.cfg.layout = m.layout;
        broadcastLobby(room);
      }
      break;
    case 'start':
      if (!g && room.hostId === p.id) {
        const ps = room.players.filter((q) => q.ws).map((q) => ({ id: q.id, name: q.name, color: q.color, hat: q.hat }));
        if (!ps.length) return;
        room.game = new Game(ps, Object.assign({}, room.cfg));
        room.acc = 0; room.lastT = Date.now();
        broadcastLobby(room);
      }
      break;
    case 'in': if (g) g.onInput(p.id, m); break;
    case 'act': if (g) g.action(p.id, String(m.a), !!m.sh); break;
    case 'vote': if (g) g.vote(p.id, String(m.c)); break;
    case 'vv': if (g) g.victoryVote(p.id, m.c === 'claim' ? 'claim' : 'overtime'); break;
    case 'cat': if (g) g.catalogBuy(p.id, String(m.ap)); break;
    case 'again':
      if (g && g.over) { room.game = null; broadcastLobby(room); }
      break;
    case 'leave': removePlayer(room, p); ws.nnPlayer = null; ws.nnRoom = null; send(ws, { t: 'hi' }); break;
    case 'hb': send(ws, { t: 'hb' }); break;
    default: break;
  }
}

wss.on('connection', (ws) => {
  ws.isAlive = true; ws.miss = 0;
  ws.on('pong', () => { ws.isAlive = true; ws.miss = 0; });
  ws.on('message', (d) => { ws.isAlive = true; try { onMessage(ws, d.toString()); } catch (e) { console.error('msg error', e); } });
  ws.on('close', () => detach(ws));
  ws.on('error', () => {});
});

/* ---- keep-alive heartbeat: ping every 15 s so Render never drops an idle socket ---- */
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) { ws.miss = (ws.miss || 0) + 1; if (ws.miss >= 3) { ws.terminate(); continue; } }
    ws.isAlive = false;
    try { ws.ping(); } catch (e) { /* noop */ }
  }
}, 15000);

/* ---- housekeeping ---- */
setInterval(() => {
  const now = Date.now();
  for (const [code, r] of rooms) {
    // lobby players who dropped >60s ago lose their slot
    if (!r.game) for (const p of r.players.slice()) if (!p.ws && p.dropAt && now - p.dropAt > 60000) removePlayer(r, p);
    if (!rooms.has(code)) continue;
    const anyone = r.players.some((p) => p.ws);
    if (!anyone && now - r.last > 10 * 60 * 1000) { for (const p of r.players) byToken.delete(p.token); rooms.delete(code); }
  }
}, 30000);

/* ---- authoritative simulation loop ---- */
let prev = Date.now();
let acc = 0;
setInterval(() => {
  const now = Date.now();
  acc += Math.min(0.25, (now - prev) / 1000); prev = now;
  let steps = 0;
  while (acc >= STEP && steps < 4) {
    acc -= STEP; steps++;
    for (const r of rooms.values()) {
      const g = r.game;
      if (!g) continue;
      if (!r.players.some((p) => p.ws) && !g.sandbox) { g.events = []; continue; } // pause empty rooms
      try { g.tick(STEP); } catch (e) { console.error('tick error', e); }
      if (g.tickN % SNAP_EVERY === 0) {
        const s = JSON.stringify(g.snapshot());
        for (const p of r.players) if (p.ws && p.ws.bufferedAmount < 512 * 1024) send(p.ws, s);
      }
    }
  }
}, 1000 / TICK_HZ / 2);

server.listen(PORT, () => console.log('NomNova! listening on :' + PORT));
module.exports = { server, rooms };
