// LOOK / Rossignol Group Binding Adjustment Chart 2026/27 (manual p.71),
// transcribed from the photo and checked with zoomed crops.
// Each `ind` array holds the indicator value for sole-length columns 1..8 (null = empty box).
// `shop` is the boot group printed over the same column on the Cascade Mountain rental form (photo 86).

export const COLS = [
  { n: 1, label: '≤ 230', min: -Infinity, max: 230, shop: 'CJ 10-12' },
  { n: 2, label: '231–250', min: 231, max: 250, shop: 'CJ 13-2' },
  { n: 3, label: '251–270', min: 251, max: 270, shop: 'CJ 3-4' },
  { n: 4, label: '271–290', min: 271, max: 290, shop: 'PINK CJ 5-6' },
  { n: 5, label: '291–310', min: 291, max: 310, shop: 'CJ 7-8' },
  { n: 6, label: '311–330', min: 311, max: 330, shop: 'RED' },
  { n: 7, label: '331–350', min: 331, max: 350, shop: 'BLK' },
  { n: 8, label: '≥ 351', min: 351, max: Infinity, shop: 'WHT' },
];

const _ = null;
export const ROWS = [
  { code: 'A', lb: [22, 29], height: null, ind: [0.75, 0.75, 0.75, _, _, _, _, _], twist: 8, fwd: 29 },
  { code: 'B', lb: [30, 38], height: null, ind: [1, 0.75, 0.75, 0.75, _, _, _, _], twist: 11, fwd: 40 },
  { code: 'C', lb: [39, 47], height: null, ind: [1.5, 1.25, 1.25, 1, _, _, _, _], twist: 14, fwd: 52 },
  { code: 'D', lb: [48, 56], height: null, ind: [2, 1.75, 1.5, 1.5, 1.25, _, _, _], twist: 17, fwd: 64 },
  { code: 'E', lb: [57, 66], height: null, ind: [2.5, 2.25, 2, 1.75, 1.5, 1.5, _, _], twist: 20, fwd: 75 },
  { code: 'F', lb: [67, 78], height: null, ind: [3, 2.75, 2.5, 2.25, 2, 1.75, 1.75, _], twist: 23, fwd: 87 },
  { code: 'G', lb: [79, 91], height: null, ind: [_, 3.5, 3, 2.75, 2.5, 2.25, 2, _], twist: 27, fwd: 102 },
  { code: 'H', lb: [92, 107], height: [-Infinity, 58], heightLabel: '≤ 4\'10"', ind: [_, _, 3.5, 3, 3, 2.75, 2.5, _], twist: 31, fwd: 120 },
  { code: 'I', lb: [108, 125], height: [59, 61], heightLabel: '4\'11"–5\'1"', ind: [_, _, 4.5, 4, 3.5, 3.5, 3, _], twist: 37, fwd: 141 },
  { code: 'J', lb: [126, 147], height: [62, 65], heightLabel: '5\'2"–5\'5"', ind: [_, _, 5.5, 5, 4.5, 4, 3.5, 3], twist: 43, fwd: 165 },
  { code: 'K', lb: [148, 174], height: [66, 70], heightLabel: '5\'6"–5\'10"', ind: [_, _, 6.5, 6, 5.5, 5, 4.5, 4], twist: 50, fwd: 194 },
  { code: 'L', lb: [175, 209], height: [71, 76], heightLabel: '5\'11"–6\'4"', ind: [_, _, 7.5, 7, 6.5, 6, 5.5, 5], twist: 58, fwd: 229 },
  { code: 'M', lb: [210, Infinity], height: [77, Infinity], heightLabel: '≥ 6\'5"', ind: [_, _, _, 8.5, 8, 7, 6.5, 6], twist: 67, fwd: 271 },
  { code: 'N', lb: null, height: null, ind: [_, _, _, 10, 9.5, 8.5, 8, 7.5], twist: 78, fwd: 320 },
  { code: 'O', lb: null, height: null, ind: [_, _, _, 11.5, 11, 10, 9.5, 9], twist: 91, fwd: 380 },
  { code: 'P', lb: null, height: null, ind: [_, _, _, _, _, 12, 11, 10.5], twist: 105, fwd: 452 },
];

// Torque column: one extra row above A and two below P (used only for ranges).
export const TORQUE = [
  { twist: 5, fwd: 18 },
  ...ROWS.map(r => ({ twist: r.twist, fwd: r.fwd })),
  { twist: 121, fwd: 520 },
  { twist: 137, fwd: 588 },
];
