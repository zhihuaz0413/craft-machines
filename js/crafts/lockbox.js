import { circle, rect, slot, arc, turn, move, frame } from '../shapes.js';

const RED = '#a8322a', GOLD = '#e0b04a', CARD = '#c79d6b';
// Rectangles that follow a 回纹 line
const KEY = [[-8, 11], [-8, 24], [6, 24], [6, 14], [-2, 14], [-2, 19], [2, 19]];
const keys = Array.from({ length: 8 }, (_, i) => -68 + (136 * i) / 7).flatMap((dx) =>
  KEY.slice(1).map(([bx, by], i) => {
    const [ax, ay] = KEY[i];
    return { color: GOLD, outline: rect(Math.abs(bx - ax) + 1.8, Math.abs(by - ay) + 1.8, [dx + (ax + bx) / 2, (ay + by) / 2]) };
  }));
const gear = Array.from({ length: 18 }, (_, i) => [[27.9, -6.4], [36, -2.8], [36, 2.8], [27.9, 6.4]].map(([r, a]) => turn([[r, 0]], i * 20 + a)[0])).flat();
const wheel = [
  { color: GOLD, outline: move(gear, 0, -60), holes: [circle(23, [0, -60])] },
  ...Array.from({ length: 8 }, (_, i) => ({ color: GOLD, outline: move(turn(slot([0, 7], [0, 24], 3), i * 45), 0, -60) })),
  { color: GOLD, outline: circle(8, [0, -60]), holes: [rect(6, 6, [0, -60])] },
];

export default {
  id: 'lockbox',
  zh: '机关盒',
  title: 'Secret-lock box',
  parts: {
    base: { name: 'Base', outline: rect(170, 110), thick: 3, color: CARD, plain: true,
      frames: {
        left: frame([-83.5, 0, 3]), right: frame([83.5, 0, 3]), back: frame([0, 55, 3]), front: frame([0, -52, 3]),
        hinge: frame([0, 55, 83], [-1, 0, 0], [0, 0, 1]), slide: frame([48, -55, 61], [1, 0, 0], [0, 1, 0]),
        coinL: frame([-48, -55, 61], [0, -1, 0]), coinM: frame([0, -55, 61], [0, -1, 0]),
      } },
    side: { name: 'Side wall', plane: 'yz', from: -1.5, thick: 3, color: CARD, plain: true, outline: rect(110, 80, [0, 40]), frames: { foot: frame() } },
    back: { name: 'Back wall', plane: 'xz', thick: 3, color: CARD, plain: true, outline: rect(164, 80, [0, 40]), frames: { foot: frame() } },
    front: { name: 'Front wall', plane: 'xz', thick: 3, color: RED, outline: rect(164, 80, [0, 40]),
      holes: [slot([47.5, 58], [62.5, 58], 4)],
      decals: [{ color: GOLD, outline: rect(152, 1.2, [0, 7]) }, { color: GOLD, outline: rect(152, 1.2, [0, 28]) }, ...keys],
      frames: { foot: frame() } },
    lid: { name: 'Lid', thick: 3, color: RED, outline: rect(170, 120, [0, -60]),
      decals: [{ color: GOLD, outline: rect(158, 108, [0, -60]), holes: [rect(155, 105, [0, -60])] }, ...wheel],
      frames: { hinge: frame([0, 0, 0], [-1, 0, 0], [0, 0, 1]), plateA: frame([48, -95, 0], [0, 0, -1]), plateB: frame([48, -92, 0], [0, 0, -1]) } },
    plate: { name: 'Lock plate', plane: 'xz', from: -3, thick: 3, color: '#3f7f86', plain: true,
      // One outline with the L-shaped slot already taken out
      outline: [[-20, 0], [-20, -35], [10.5, -35], [10.5, -24.5], ...arc(0, -22, 2.5, 270, 90), ...arc(14, -22, 2.5, 90, 0), [17.5, -22], [17.5, -35], [30, -35], [30, 0]],
      frames: { seat: frame([0, 0, 0], [0, 0, -1]) } },
    coin: { name: 'Coin backing', thick: 3, color: CARD, plain: true, outline: circle(20), holes: [circle(1.5)],
      frames: { seat: frame(), face: frame([0, 0, 3]) } },
    face: { name: 'Coin face', thick: 0.3, paper: true, color: GOLD, outline: circle(20),
      decals: [
        { color: '#8a5a1e', outline: circle(18.5), holes: [circle(17)] },
        { color: '#8a5a1e', outline: rect(14, 14), holes: [rect(12, 12)] },
        ...[0, 90, 180, 270].map((a) => ({ color: '#8a5a1e', outline: turn(rect(3, 6, [0, 12]), a) })),
        { color: RED, outline: rect(10, 10) },
      ], frames: { seat: frame() } },
    pin: { name: 'Secret pin', rod: { r: 1.5, from: [0, 0, 0], to: [0, 0, 26], dome: true }, color: '#dcb878',
      frames: { wall: frame([0, 0, 3.5], [0, 1, 0], [0, 0, 1]), coin: frame([0, 0, 3], [0, 0, -1], [0, 1, 0]), washer: frame([0, 0, 7], [0, 0, 1], [0, 1, 0]) } },
    washer: { name: 'Washer', thick: 3, color: GOLD, plain: true, outline: circle(7), holes: [circle(1.5)], frames: { seat: frame() } },
  },
  uses: {
    base: 'base', left_wall: 'side', right_wall: 'side', back: 'back', front: 'front', lid: 'lid', plate_a: 'plate', plate_b: 'plate',
    coin_a: 'coin', coin_b: 'coin', secret_coin: 'coin', face_a: 'face', face_b: 'face', secret_face: 'face', pin: 'pin', washer: 'washer',
  },
  joints: [
    ['base', 'left', 'left_wall', 'foot'], ['base', 'right', 'right_wall', 'foot'], ['base', 'back', 'back', 'foot'], ['base', 'front', 'front', 'foot'],
    ['base', 'hinge', 'lid', 'hinge', { turn: (s) => s.open }], ['lid', 'plateA', 'plate_a', 'seat'], ['lid', 'plateB', 'plate_b', 'seat'],
    ['base', 'coinL', 'coin_a', 'seat'], ['base', 'coinM', 'coin_b', 'seat'], ['coin_a', 'face', 'face_a', 'seat'], ['coin_b', 'face', 'face_b', 'seat'],
    ['base', 'slide', 'pin', 'wall', { slide: (s) => s.slide }], ['pin', 'coin', 'secret_coin', 'seat'],
    ['secret_coin', 'face', 'secret_face', 'seat'], ['pin', 'washer', 'washer', 'seat'],
  ],
  rest: { slide: 0, open: 0 },
  view: { from: [22, 14], at: [0, 0, 82], radius: 138 },
  inside: { label: 'See the lock', hide: ['back', 'right_wall'], view: { from: [158, 6], at: [40, -40, 66], radius: 82 } },
  buy: [
    ['Corrugated cardboard, about 3 mm thick', 'One medium delivery box is plenty. Pick flat pieces with no creases.'],
    ['Thin white card, 1 sheet of A4', 'For the three coin faces, about 200 to 300 g/m².'],
    ['Printer paper', 'For the templates.'],
    ['1 bamboo skewer, 3 mm thick', 'For the secret pin.'],
    ['White craft glue and a glue stick', 'The stick is for the templates. White glue has no hot parts. If you use a glue gun instead, its tip and the melted glue can burn you.'],
    ['Strong tape, about 50 mm wide', 'Packing tape or cloth tape, for the lid’s hinge.'],
  ],
  tools: 'A craft knife with a new blade and a cutting mat, strong scissors, a metal ruler and pencil, side cutters or strong nail clippers, a pushpin and an eraser, fine sandpaper, and glasses for snipping.',
  lengths: [['Secret pin', 26]],
  prepare: [
    ['Cut the slots first, then the outlines', 'Glue the templates to cardboard, and the coin faces to thin card. Small pieces are hard to hold, so cut the slots in the front wall and lock plates while they are still part of a big sheet. Use a cutting mat, a new blade and a metal ruler. Make several light passes, and cut away from your fingers.'],
    ['Make the holes in the coins and washer', 'Rest the sheet on an eraser, with your fingers clear of the point. Start each hole with the pushpin, widen it with the skewer, then cut out the circle with scissors. The washer is only 14 mm wide, so make its hole before you cut it out.'],
    ['Snip the secret pin to 26 mm', 'Cut pieces can fly off, so wear glasses and snip inside a bag or bin. Sand one end into a smooth dome, because it points into the box where your hand goes. Leave no splinters.'],
  ],
  steps: [
    { title: 'Glue the two lock plates together', text: 'Line up the L-shaped slots exactly. The pin must slide through both layers without catching.',
      show: ['plate_a'], add: [[['plate_b'], [0, 1, 0]]], from: [24, 8] },
    { title: 'Glue the pin into one coin backing', text: 'Put the rounded end toward the inside of the box. Push the 26 mm pin in until its flat end is level with the front. Check that it stands straight, and let it dry.',
      show: ['secret_coin'], add: [[['pin'], [0, 1, 0]]], from: [130, 16] },
    { title: 'Cover the pin with a coin face', text: 'Glue a printed face over the front. Now nobody can see that this coin has a pin.',
      show: ['secret_coin', 'pin'], add: [[['secret_face'], [0, -1, 0]]], from: [42, 12] },
    { title: 'Fit the secret coin to the front wall', text: 'Push the pin through the slot from the red side. Slip folded paper, about 1 mm thick, between the wall and the washer. Glue the washer to the pin only, and pull the paper out when it is dry.',
      show: ['front'], add: [[['secret_coin', 'pin', 'secret_face'], [0, -1, 0]], [['washer'], [0, 1, 0]]], from: [48, 14] },
    { title: 'Slide the coin to test it', text: 'It should move 14 mm to the right and back. If it sticks, widen the slot a little with the knife. The slot must stay hidden at both ends.',
      show: ['front', 'secret_coin', 'pin', 'secret_face', 'washer'], add: [], from: [12, 8], wiggle: 'slide' },
    { title: 'Glue on the two fake coins', text: 'First glue a face on each backing. Glue the coins to the wall, level with the secret one. Their middles are 48 mm apart and 22 mm below the wall’s top edge.',
      show: ['front', 'secret_coin', 'pin', 'secret_face', 'washer'], add: [[['coin_a', 'face_a', 'coin_b', 'face_b'], [0, -1, 0]]], from: [24, 10] },
    { title: 'Glue the back and sides to the base', text: 'Start with the back wall, then the two sides against its ends. Leave the front open for now. Hold the corners square until the glue sets.',
      show: ['base'], add: [[['back'], [0, 0, 1]], [['left_wall', 'right_wall'], [0, 0, 1]]], from: [24, 22] },
    { title: 'Glue the lock plate under the lid', text: 'Draw a line 25 mm from the lid’s front edge. Stand the plate behind it, 7 mm from the right edge as seen from the front. The open end of the slot points away from the lid. Let it dry fully.',
      show: ['lid'], add: [[['plate_a', 'plate_b'], [0, 0, -1]]], from: [24, -24] },
    { title: 'Tape the lid to the back wall', text: 'Line up the back edges, with the lock plate at the open front. Tape along the whole outside, then open the lid and add a second strip inside. Check that the lid swings freely and closes flat.',
      show: ['base', 'back', 'left_wall', 'right_wall'], add: [[['lid', 'plate_a', 'plate_b'], [0, 0, 1]]], from: [28, 12], pose: { slide: 0, open: 35 } },
    { title: 'Slide in the front wall', text: 'Close the lid. Slide the secret coin left. Try it without glue first: push the wall in from the front, so the pin goes into the L slot. Then glue its bottom and side edges and push it in again.',
      show: ['base', 'back', 'left_wall', 'right_wall', 'lid', 'plate_a', 'plate_b'], add: [[['front', 'secret_coin', 'pin', 'secret_face', 'washer', 'coin_a', 'face_a', 'coin_b', 'face_b'], [0, -1, 0]]], from: [36, 14] },
    { title: 'Open it, hide something and lock it', text: 'When the glue is dry, slide the secret coin right and lift the lid. The pin sticks out inside, so reach in from the middle. If it ever jams, slit the tape along the back.',
      show: 'all', add: [], from: [22, 14], play: true },
  ],
  care: 'This is a puzzle, not a real lock. Never use it to keep medicine or anything dangerous from children. It has small parts, so keep it away from children under 3.',
};
