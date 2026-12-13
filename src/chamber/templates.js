// Hand-authored chamber layouts + the hub island, as ASCII dioramas. One template
// list per verb kind (fetch/array/numberline/share) plus the single hub board;
// varyLayout (layout.js) flips/carves a picked template so no two boards look alike.
//
// Template chars:
//   #  void (water)          .  floor      ,  floor (alt shade)
//   1  raised h1 (decor path; walkable)    2  raised h2
//   P  player spawn   A  altar   s  stone pedestal   p  pot (hides a stone)
//   c  crab patrol    D  exit door/portal  d  themed decoration
//   o  soil cell (array verb)   B  basket (share)   m  stump (share)
//   V  vine-bridge tile (numberline)   M  helper spot (mimi in the hub,
//   a friendly pet NPC in chambers)
//   hub only: T gem tree, O shop stand, N egg nest, t/g/u/y world portals,
//   l/f/e/h/k/z/b/j/r island build plots (island.js BUILDS; k bakery, z pizzeria,
//   r west bridge), X walkable hex terrain, w/W bridge-gap water
//   ('w' east / 'W' west become 'V' planks once their bridge is built,
//   '#' before — island.js applyIslandRows)

import { southShore } from '../villages/atlas.js';

export const TEMPLATES = {
  fetch: [
    [
      '##############',
      '#,.d......d.,#',
      '#..s......s..#',
      '#..........M.#',
      '#.s....A...s.#',
      '#............#',
      '#...c........#',
      '#.p........p.#',
      '#..s......s..#',
      '#......P.....#',
      '#.d........d.#',
      '##############',
    ],
    [
      '#############',
      '##,.d...d.,##',
      '#.s.......s.#',
      '#...11111...#',
      '#.s.1...1.s.#',
      '#.....A..M..#',
      '#.....c.....#',
      '#,p.......p,#',
      '#.s..P....s.#',
      '##.d.....d.##',
      '#############',
    ],
    [
      '################',
      '#,.d.......s..,#',
      '#..p...A...p...#',
      '#.s..........s.#',
      '#....c.....c...#',
      '#..........M...#',
      '#.s..........s.#',
      '#......P....s..#',
      '#.,d........d,.#',
      '################',
    ],
  ],
  array: [
    [
      '##################',
      '#,.d..........d.,#',
      '#..oooooooooo..s.#',
      '#..oooooooooo....#',
      '#..oooooooooo..A.#',
      '#..oooooooooo....#',
      '#..oooooooooo..s.#',
      '#..oooooooooo....#',
      '#..oooooooooo..M.#',
      '#..oooooooooo..s.#',
      '#..s....P........#',
      '#.d............d.#',
      '##################',
    ],
    [
      '##################',
      '#,.d...........d,#',
      '#..s...........s.#',
      '#...oooooooooo...#',
      '#...oooooooooo.A.#',
      '#...oooooooooo...#',
      '#...oooooooooo.M.#',
      '#...oooooooooo...#',
      '#...oooooooooo.s.#',
      '#...oooooooooo...#',
      '#...oooooooooo...#',
      '#.s.....P......d.#',
      '##################',
    ],
  ],
  numberline: [
    [
      '##########################',
      '#,d....................d,#',
      '#..M..s............s..A,.#',
      '#.,VVVVVVVVVVVVVVVVVVVVV.#',
      '#......................,.#',
      '#..P..s............s...d.#',
      '##########################',
    ],
    [
      '########################',
      '#,d..................d,#',
      '#...s..........s....M..#',
      '#..VVVVVVVVVVVVVVVVVV..#',
      '#....,.............,...#',
      '#..P....s........s...A.#',
      '########################',
    ],
  ],
  share: [
    [
      '###############',
      '#,.d.......d.,#',
      '#..B...B...B..#',
      '#.s....M....s.#',
      '#......m......#',
      '#....c....A...#',
      '#..B...B...B..#',
      '#.s...P....s..#',
      '#.,d.......d,.#',
      '###############',
    ],
    [
      '###############',
      '#,.d..M....d.,#',
      '#..B..B..B....#',
      '#.s........s..#',
      '#....m....A...#',
      '#.s........s..#',
      '#..B..B..B....#',
      '#....P.....c..#',
      '#.,d.......d,.#',
      '###############',
    ],
  ],
  hub: [
    // A 40×20 core plus southern villages (Q friend, H house). The beachRim
    // pass sands the shore. A north-west mountain the player can actually climb
    // ('1' slopes up to the '2' summit), a fjord cutting in from the north, a
    // village pond by the bakery, and two outboard islets that open up with
    // progress: the west islet over the 'WW' driftwood gap (westbridge build)
    // and the festival islet in the east over the 'www' bridge gap (bridge
    // build — island.js applyIslandRows).
    southShore([
      '########################################',
      '####222211......#####........d....######',
      '###1222211..d...###.....f.........g..###',
      '###11111111.......##.......d.........###',
      '##.1111111..1111111###.....N..........##',
      '#.t.11111...1,,,,,1####....d..........##',
      '#....d......1,,T,,1###..........d......#',
      '#.h.........1,,,,,1......d...........###',
      '#...d.......1111111......l........######',
      '##........##.....M......d.....bwww..j..#',
      '##........##P......d.......######.....d#',
      '###.O.....k.z.....d....e....############',
      '######..............d.......11....######',
      '##...WWr......u..........y......d#######',
      '#..d.#.......d............d....#########',
      '##..######....d................#########',
      '########......d.........################',
      '##########......########################',
      '############..##########################',
      '########################################',
    ]),
  ],
};

export const HUB_PORTALS = { t: 'tide', g: 'garden', u: 'stump', y: 'vines' };
