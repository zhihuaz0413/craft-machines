import { circle, rect, slot, spline, flipX, frame } from '../shapes.js';

const CARD = '#a89f90', WOOD = '#e6cd9c';
const FRONT = [[0, -1, 0], [1, 0, 0]];
const right = [[21, 40], [18.5, 150], [9, 160]];
const post = [[-26, 0], [26, 0], [26, 14], ...right, ...flipX(right).reverse(), [-26, 14]];
const RODS = [[0, 147], [12, 133.6], [-12, 133.6]].map((c) => circle(1.5, c));
// Pictures, trimmed to the post's sloping edges
const edge = (y) => (y <= 14 ? 26 : y <= 40 ? 26 - (5 * (y - 14)) / 26 : 21 - (2.5 * (y - 40)) / 110);
const hill = (pts) => {
  const top = spline(pts).filter(([x, y]) => Math.abs(x) < edge(y));
  const [r, l] = [top[0], top.at(-1)];
  return [[-26, 5], [26, 5], [26, 14], ...(r[1] > 40 ? [[21, 40]] : []), [edge(r[1]), r[1]], ...top, [-edge(l[1]), l[1]], ...(l[1] > 40 ? [[-21, 40]] : []), [-26, 14]];
};
const pictures = [
  { color: '#f3e6c8', outline: circle(10, [0, 108]) },
  { color: '#8fb0ad', outline: hill([[30, 66], [14, 78], [0, 60], [-12, 70], [-30, 52]]) },
  { color: '#2f5d66', outline: hill([[30, 34], [12, 30], [-6, 46], [-30, 34]]) },
];
// Flat post: the foot, a narrow bend between two grooves, then the wall
const BEND = 2.9, FOOT = 21.5, up = ([x, y]) => [x, y + FOOT + BEND - 3.5];
const wall = post.filter(([, y]) => y > 3.5).map(up);

export default {
  id: 'well',
  zh: '桔槔',
  title: 'Well lever',
  parts: {
    base: { name: 'Base', outline: rect(224, 100, [50, 0], 8), thick: 3, color: '#a9b98a',
      decals: [
        { color: '#d8cfbb', outline: rect(94, 94, [111, 0], 6) }, { color: '#8fb7c4', outline: circle(27, [111, 0]) },
        { color: '#d98a72', outline: rect(52, 25, [0, 18.5]) }, { color: '#d98a72', outline: rect(52, 25, [0, -18.5]) },
      ],
      frames: { postA: frame([0, 6, 3]), postB: frame([0, -6, 3], [0, 0, 1], [-1, 0, 0]), well: frame([111, 0, 3]), pivot: frame([0, 0, 150], ...FRONT) } },
    post: { name: 'Post', plane: 'xz', from: -3, thick: 3, color: '#c2452f', outline: post, holes: RODS, decals: pictures, face: 'back',
      extra: [{ outline: rect(52, 25, [0, 12.5]), thick: 3 }],
      flat: { outline: [[-26, 0], [26, 0], ...wall.filter(([x]) => x > 0), ...wall.filter(([x]) => x < 0)],
        holes: RODS.map((h) => h.map(up)), decals: pictures.map((d) => ({ ...d, outline: flipX(d.outline).map(up) })),
        folds: [[[-26, FOOT], [26, FOOT]], [[-26, FOOT + BEND], [26, FOOT + BEND]]] },
      frames: { seat: frame(), axle: frame([0, -6, 147], ...FRONT), stopA: frame([12, -6, 133.6], ...FRONT), stopB: frame([-12, -6, 133.6], ...FRONT) } },
    rod: { name: 'Cross skewer', rod: { r: 1.5, from: [0, 0, -18], to: [0, 0, 18] }, color: '#dcb878', frames: { middle: frame() } },
    core: { name: 'Beam middle', plane: 'xz', from: -1.5, thick: 3, color: '#d3a066',
      outline: [[100, -7], [100, 7], ...slot([-63, 0], [0, 0], 14).slice(21)], holes: [circle(1.8)],
      frames: { axle: frame([0, 0, 0], ...FRONT), front: frame([0, -3, 0], ...FRONT), back: frame([0, 3, 0], ...FRONT), pin: frame([115, 0, 0], ...FRONT), stone: frame([-50, 0, 0]) } },
    beam: { name: 'Beam side', plane: 'xz', from: -1.5, thick: 3, color: '#b5793f', outline: slot([-63, 0], [115, 0], 14),
      holes: [circle(1.8), circle(1, [115, 0])], frames: { seat: frame([0, 0, 0], ...FRONT) } },
    stone: { name: 'Clay stone', lathe: { axis: 'x', points: spline([[-19, 0], [-16.72, 9], [-7.6, 16.92], [3.04, 18], [14.44, 11.88], [19, 0]]) }, color: '#8f969b', frames: { seat: frame() } },
    pinShort: { name: 'Toothpick pin', rod: { r: 1, from: [0, 0, -7.5], to: [0, 0, 7.5] }, color: WOOD, frames: { middle: frame() } },
    pinLong: { name: 'Toothpick pin', rod: { r: 1, from: [0, 0, -18], to: [0, 0, 18] }, color: WOOD, frames: { middle: frame() } },
    pole: { name: 'Craft stick', plane: 'xz', from: -1, thick: 2, wood: true, color: WOOD, outline: slot([0, -104], [0, 0], 10),
      holes: [circle(1.3), circle(1.3, [0, -104])], frames: { top: frame([0, 0, 0], ...FRONT), low: frame([0, 0, -104], ...FRONT) } },
    bucket: { name: 'Bottle-cap bucket', lathe: { axis: 'z', points: [[0, 0], [15, 0], [15, 16], [13.7, 16], [13.7, 1.3], [0, 1.3]], sharp: true }, color: '#2f7fb5', frames: { pin: frame([0, 0, 12], ...FRONT) } },
    cup: { name: 'Cup', lathe: { axis: 'z', points: [[0, 0], [27, 0], [33, 50], [32, 50], [26, 1], [0, 1]], sharp: true }, color: '#eaf6f8', glass: true, frames: { seat: frame() } },
    curb: { name: 'Well curb', plane: 'xz', from: -1.5, thick: 3, color: CARD,
      outline: [[-46, 0], [46, 0], [46, 40], [35.6, 40], [35.6, 20], [32.4, 20], [32.4, 40], [-32.4, 40], [-32.4, 20], [-35.6, 20], [-35.6, 40], [-46, 40]],
      frames: { foot: frame(), head: frame([0, 0, 40], [0, 0, -1]) } },
  },
  uses: {
    base: 'base', post_a: 'post', post_b: 'post', axle: 'rod', stop_a: 'rod', stop_b: 'rod', beam_core: 'core', beam_front: 'beam', beam_back: 'beam',
    stone: 'stone', beam_pin: 'pinShort', pole: 'pole', bucket: 'bucket', bucket_pin: 'pinLong', cup: 'cup',
    curb_front: 'curb', curb_back: 'curb', curb_left: 'curb', curb_right: 'curb',
  },
  joints: [
    ['base', 'postA', 'post_a', 'seat'], ['base', 'postB', 'post_b', 'seat'],
    ['post_a', 'axle', 'axle', 'middle'], ['post_a', 'stopA', 'stop_a', 'middle'], ['post_a', 'stopB', 'stop_b', 'middle'],
    ['base', 'well', 'cup', 'seat'],
    [null, frame([111, -34, 3]), 'curb_front', 'foot'], [null, frame([111, 34, 3]), 'curb_back', 'foot'],
    [null, frame([77, 0, 3], [0, 0, 1], [0, 1, 0]), 'curb_left', 'head'], [null, frame([145, 0, 3], [0, 0, 1], [0, 1, 0]), 'curb_right', 'head'],
    ['base', 'pivot', 'beam_core', 'axle', { turn: (s) => s.tilt }], ['beam_core', 'front', 'beam_front', 'seat'], ['beam_core', 'back', 'beam_back', 'seat'],
    ['beam_core', 'stone', 'stone', 'seat'], ['beam_core', 'pin', 'beam_pin', 'middle'],
    // The stick always hangs straight down
    ['beam_core', 'pin', 'pole', 'top', { turn: (s) => -s.tilt }], ['pole', 'low', 'bucket', 'pin'], ['bucket', 'pin', 'bucket_pin', 'middle'],
  ],
  // Water 30 mm deep in the cup, and whatever the bucket has scooped up
  water: { cup: { in: 'cup', from: 1, to: 30, r: (z) => 26 + (6 * (z - 1)) / 49 - 0.2 }, bucket: { in: 'bucket', from: 1.4, to: 12, r: () => 13.5, when: (s) => s.full } },
  rest: { tilt: 20, full: false },
  view: { from: [22, 13], at: [38, 0, 98], radius: 132 },
  inside: { label: 'Look into the well', hide: ['curb_front'], view: { from: [12, 18], at: [106, 0, 58], radius: 72 } },
  buy: [
    ['Corrugated cardboard, about 3 mm thick', 'One medium delivery box is plenty. Pick flat pieces with no creases.'],
    ['Printer paper', 'For the templates.'],
    ['1 bamboo skewer, 3 mm thick', 'For the axle and the two stop rods.'],
    ['Round wooden toothpicks, 2 mm thick', 'Take a few, in case one splits.'],
    ['A craft stick, 114 × 10 × 2 mm', 'It carries the bucket.'],
    ['A plastic bottle cap, about 30 mm wide', 'This is the bucket.'],
    ['A small clear plastic cup, about 65 mm wide and 50 mm tall', 'This is the well.'],
    ['Modeling clay that doesn’t dry out', 'About 36 g, plus a little extra for tuning.'],
    ['White craft glue and a glue stick', 'White glue has no hot parts. If you use a glue gun instead, its tip and the melted glue can burn you.'],
    ['Water and a tray', 'The tray keeps splashes off your table.'],
  ],
  tools: 'Strong scissors, a ruler and pencil, an empty ballpoint pen for pressing in the fold lines, a pushpin and an eraser, side cutters or strong nail clippers, fine sandpaper, and glasses for snipping.',
  lengths: [['Axle', 36], ['Stop rod', 36], ['Stop rod', 36], ['Long toothpick', 36], ['Short toothpick', 15]],
  prepare: [
    ['Cut out the templates', 'Glue the sheets to cardboard. Rest the cardboard on an eraser, start each hole with the pushpin, then widen it with a skewer. The beam’s middle hole must be loose on the skewer, and its end hole is only for a toothpick.'],
    ['Fold the posts', 'Press a groove along both dashed lines with the empty pen. Then fold the foot toward the picture until it makes a right angle.'],
    ['Snip the skewer and toothpicks', 'Cut pieces can fly off, so wear glasses and snip inside a bag or bin. Cut the sharp points off, and rub every end smooth.'],
    ['Make two holes in the craft stick', 'The stick can split, so soak it in warm water for 10 minutes first. Lay it on an eraser and twist the pushpin through slowly, 5 mm from each end. Wiggle it wider until a toothpick turns loosely.'],
    ['Make two holes in the bottle cap', 'Hold the cap’s side against an eraser, with your fingers out of the pin’s way. Push the pushpin through from inside, about 12 mm above the closed end. Make the second hole straight across. A toothpick should fit tightly.'],
  ],
  steps: [
    { title: 'Glue the beam’s three layers', text: 'Put the shorter strip in the middle. Push a skewer through the big holes to line them up, then take it out before the glue sets. At one end the outer strips stick out. That slot is for the bucket pole.',
      show: ['beam_core'], add: [[['beam_front'], [0, -1, 0]], [['beam_back'], [0, 1, 0]]], from: [34, 24], pose: { tilt: 0 } },
    { title: 'Pin the bucket to the craft stick', text: 'Stand the stick in the middle of the cap. Push the longer toothpick through the cap, the stick and the cap again. The cap should swing freely. No glue is needed.',
      show: ['pole'], add: [[['bucket'], [0, 0, -1]], [['bucket_pin'], [0, -1, 0]]], from: [30, 20] },
    { title: 'Hang the stick from the beam', text: 'Slide the top of the stick into the slot. Push the short toothpick through all three. Put a dot of glue on each end of the toothpick, and none on the stick.',
      show: ['beam_core', 'beam_front', 'beam_back'], add: [[['pole', 'bucket', 'bucket_pin'], [0, 0, -1]], [['beam_pin'], [0, -1, 0]]], from: [34, 14], pose: { tilt: 0 } },
    { title: 'Glue the two posts to the base', text: 'Glue the feet on the red marks, with the pictures facing out. Keep the posts 12 mm apart with four scraps of cardboard as a spacer. Check that they stand upright, and let the glue dry.',
      show: ['base'], add: [[['post_a', 'post_b'], [0, 0, 1]]], from: [26, 18] },
    { title: 'Push in the two stop rods', text: 'They go in the two lower holes, through both posts. Let about 9 mm stick out on each side. Put a dot of glue where each rod meets a post.',
      show: ['base', 'post_a', 'post_b'], add: [[['stop_a', 'stop_b'], [0, -1, 0]]], from: [36, 16] },
    { title: 'Slot the well curb together', text: 'Stand two strips with their slits facing up. Turn the other two upside down and push them into the slits. Seen from above, they make the character 井, which means well.',
      show: ['curb_front', 'curb_back'], add: [[['curb_left', 'curb_right'], [0, 0, 1]]], from: [26, 38] },
    { title: 'Set the cup and the curb in place', text: 'Stand the empty cup on the blue circle. Lower the curb around it. Don’t glue either one, so you can lift the cup out to empty it.',
      show: ['base', 'post_a', 'post_b', 'stop_a', 'stop_b'], add: [[['cup'], [0, 0, 1]], [['curb_front', 'curb_back', 'curb_left', 'curb_right'], [0, 0, 1]]], from: [26, 20] },
    { title: 'Hang the beam on its axle', text: 'Lower the beam between the posts, with the bucket over the cup. Push the last rod through the top holes and the beam. Glue it to the posts only. The beam must swing freely.',
      show: ['base', 'post_a', 'post_b', 'stop_a', 'stop_b', 'cup', 'curb_front', 'curb_back', 'curb_left', 'curb_right'], add: [[['beam_core', 'beam_front', 'beam_back', 'pole', 'bucket', 'bucket_pin', 'beam_pin'], [0, 0, 1]], [['axle'], [0, -1, 0]]], from: [26, 14] },
    { title: 'Press on the clay stone', text: 'Roll about 36 g of clay into a ball, roughly the size of a walnut. Press it firmly around the short end of the beam. The bucket should now rise by itself.',
      show: ['base', 'post_a', 'post_b', 'stop_a', 'stop_b', 'cup', 'curb_front', 'curb_back', 'curb_left', 'curb_right', 'beam_core', 'beam_front', 'beam_back', 'pole', 'bucket', 'bucket_pin', 'beam_pin', 'axle'], add: [[['stone'], [-1, 0, 0]]], from: [-20, 14] },
    { title: 'Fill the well and draw water', text: 'Put it on a tray, and pour water into the cup until it is about 30 mm deep. Press the beam down, wait a second for the bucket to fill, then let go. If you ease your finger up slowly, less water splashes.',
      show: 'all', add: [], from: [22, 13], play: true },
    { title: 'Tune the stone', text: 'If a full bucket stays down, add a pinch of clay or slide the stone outward. If the bucket jumps up and splashes, take a pinch off. If the beam rubs, widen its middle hole a little.',
      show: 'all', add: [], from: [-24, 14] },
  ],
  care: 'It has small parts, so keep it away from children under 3.',
};
