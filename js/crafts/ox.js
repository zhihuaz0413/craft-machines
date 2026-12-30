import { arc, circle, rect, spline, flipX, round, inside, strokes, turn, frame } from '../shapes.js';

const BODY = '#cf9350', LIGHT = '#e2bd86', RED = '#b5352b', DARK = '#8d5c2e', HAIR = '#5b3a22', WOOD = '#dcb878';
const FRONT = [[0, -1, 0], [1, 0, 0]];
const FAR = [[0, 0, -1], [-1, 0, 0]];
const AXLE = 45, AXLE_Z = 30, ROD_Z = 68, CRANK = 8, WHEEL = 30;

// The far side of the ox is a mirror image, drawn with its picture on the back
const mirror = (part) => {
  const flip = (d) => ({ ...d, outline: flipX(d.outline), ...(d.holes && { holes: d.holes.map(flipX) }) });
  return { ...part, from: -part.from - part.thick, face: 'back', flat: { ...flip(part), decals: part.decals.map(flip), label: part.label && [-part.label[0], part.label[1]] } };
};

/* Body */
const body = round([[-57, 20], [-33, 20], [-24, 40], [24, 40], [33, 20], [57, 20], [68, 46], [73, 72], [66, 98], [50, 105], [28, 94], [-12, 89], [-46, 94], [-68, 89], [-75, 70], [-69, 46]], 6);
// 木牛, written so that it reads properly from its own side
const name = (way) => [
  [[-19, 71], [-3, 71]], [[-11, 77], [-11, 57]], [[-11, 70.5], [-14, 64.5], [-19, 60]], [[-11, 70.5], [-8, 64.5], [-3, 60]],
  [[7.5, 76], [6, 71.5], [3.8, 68.5]], [[6, 71.6], [18, 71.6]], [[3, 64.5], [20, 64.5]], [[12, 77], [12, 57]],
].flatMap((line) => strokes(line.map(([x, y]) => [way * x, y]), 1.8)).map((outline) => ({ color: '#f6e8c9', outline }));
const side = (way) => ({
  name: 'Right side', plane: 'xz', from: 22, thick: 3, color: BODY, outline: body, label: [0, 44.5],
  holes: [[-AXLE, AXLE_Z, 1.9], [AXLE, AXLE_Z, 1.9], [-AXLE, ROD_Z, 1.5], [AXLE, ROD_Z, 1.5]].map(([x, z, r]) => circle(r, [x, z])),
  decals: [
    { color: DARK, outline: inside(body, rect(100, 0.8, [0, 50])) }, { color: DARK, outline: inside(body, rect(150, 0.8, [0, 84])) },
    { color: RED, outline: rect(44, 25, [0, 67], 3) }, ...name(way),
  ],
  frames: {
    base: frame(), walk: frame([0, 0, 0], [1, 0, 0], [0, 1, 0]), turned: frame([0, 0, 0], [0, 0, 1], [-1, 0, 0]),
    axleF: frame([AXLE, 0, AXLE_Z], ...FRONT), axleB: frame([-AXLE, 0, AXLE_Z], ...FRONT),
    rodF: frame([AXLE, 0, ROD_Z], ...FRONT), rodB: frame([-AXLE, 0, ROD_Z], ...FRONT),
  },
});

/* Head and tail */
const notched = (pts, x, half, down) => {
  // Cut a notch into the top edge, which runs level between two rounded corners
  const top = Math.max(...pts.map((p) => p[1])), i = pts.findIndex((p, k) => p[1] > top - 0.01 && p[0] < x && pts[(k + 1) % pts.length][0] > x);
  return [...pts.slice(0, i + 1), [x - half, top], [x - half, down], [x + half, down], [x + half, top], ...pts.slice(i + 1)];
};
const head = notched(round([[37.5, 60], [37.5, 78], [60, 90], [76, 106], [96, 106], [106, 97], [126, 77], [129, 66], [120, 58], [106, 61], [92, 68], [78, 58]], [2, 4, 12, 6, 6, 12, 5, 5, 5, 8, 10, 8]), 84, 1.6, 94);
const cheekLine = notched(round([[74, 103], [95, 103], [105, 95], [124, 76], [126.5, 67], [119, 60.5], [106, 64], [92, 72], [76, 76]], [5, 6, 12, 5, 5, 5, 8, 8, 6]), 84, 1.6, 94);
const cheek = {
  name: 'Right cheek', plane: 'xz', from: 1.5, thick: 3, color: '#d9a062', outline: cheekLine, label: [92, 79],
  decals: [
    { color: '#f0dcb8', outline: inside(cheekLine, [[105, 50], [140, 50], [140, 100], [112, 100]]) },
    { color: '#4a2f1d', outline: circle(2.75, [98, 88], 24) },
    { color: '#4a2f1d', outline: circle(1, [0, 0], 20).map(([x, y]) => [120.5 + x * 1.7, 71.5 + y * 1.2]) },
  ], frames: { base: frame() },
};
const tail = round([[-37.5, 60], [-37.5, 78], [-60, 84], [-82, 84], [-92, 72], [-93, 52], [-98, 38], [-90, 28], [-81, 38], [-85, 52], [-83, 68], [-77, 73], [-68, 58]], [2, 4, 8, 10, 8, 5, 4, 3, 4, 5, 5, 4, 6]);
const horn = [[4.6, 88], [10, 88], ...spline([[10, 88], [22, 91], [32, 101], [34, 114], [30, 123]]).slice(1), ...spline([[31.2, 121.2], [30, 123], [26, 125.5], [22.5, 121.5]]).slice(13), ...spline([[22.5, 121.5], [23.5, 113], [19, 107], [10, 104], [0, 104]]).slice(1)];

/* Wheels and legs */
const gap = (i) => {
  const edge = (r) => Math.asin(2.25 / r), sweep = (r, back) => Array.from({ length: 9 }, (_, k) => {
    const a = edge(r) + ((Math.PI / 4 - 2 * edge(r)) * (back ? 8 - k : k)) / 8;
    return [r * Math.cos(a), r * Math.sin(a)];
  });
  return { color: DARK, outline: turn([...sweep(24.5), ...sweep(13.5, true)], i * 45) };
};
const legPlan = round([[-8.5, -20], [8.5, -20], [7.5, -11], [7.5, 6], [11, 27], [11, 54], [-11, 54], [-11, 27], [-7.5, 6], [-7.5, -11]], [1.5, 1.5, 2, 8, 10, 6, 6, 10, 8, 2]);
// The slot is open at the top, so two straight snips cut it
const topRight = legPlan.findLastIndex((p) => p[1] > 53.99 && p[0] > 0);
const leg = [...legPlan.slice(0, topRight + 1), [1.9, 54], ...arc(0, 29, 1.9, 0, -180, 16), [-1.9, 54], ...legPlan.slice(topRight + 1)];

// How far the leg turns on its pin, so that its slot always lines up with the rod
const stepAngle = (wheel) => {
  const a = (wheel * Math.PI) / 180;
  return (Math.atan2(ROD_Z - AXLE_Z - CRANK * Math.sin(a), -CRANK * Math.cos(a)) * 180) / Math.PI - 90 - wheel;
};
// The wheels roll without slipping, and the back pair is a quarter turn ahead
const roll = { F: (s) => -90 - ((s.x / WHEEL) * 180) / Math.PI, B: (s) => -((s.x / WHEEL) * 180) / Math.PI };

/* Tray: a floor with both ends folded up */
const BEND = 2.9, FLAT = 65, UP = 32.5;
const long = FLAT + 2 * BEND + 2 * UP;

const CORNERS = [['F', 'near'], ['F', 'far'], ['B', 'near'], ['B', 'far']];
const each = (...names) => CORNERS.flatMap(([e, s]) => names.map((n) => `${n}_${e}_${s}`));
const only = (s, ...names) => ['F', 'B'].flatMap((e) => names.map((n) => `${n}_${e}_${s}`));
const NEAR = [0, -1, 0], AWAY = [0, 1, 0], TOP = [0, 0, 1];
const bodyParts = ['side_near', 'side_far', 'tray', 'chest', 'rump'];
const headParts = ['head', 'cheek_near', 'cheek_far', 'horns'];
const wheelParts = ['disc_in', 'disc_out', 'pin', 'axle_washer', 'pin_washer'];

export default {
  id: 'ox',
  zh: '木牛流马',
  title: 'Walking ox cart',
  parts: {
    side: side(1),
    sideFar: { ...mirror(side(-1)), name: 'Left side' },
    tray: { name: 'Cargo tray', from: 47, thick: 3, color: LIGHT, outline: rect(72, 44),
      extra: [{ plane: 'yz', from: 33, thick: 3, outline: rect(44, 33, [0, 66.5]) }, { plane: 'yz', from: -36, thick: 3, outline: rect(44, 33, [0, 66.5]) }],
      flat: { outline: rect(long, 44), label: [0, 0],
        folds: [FLAT / 2, FLAT / 2 + BEND, -FLAT / 2, -FLAT / 2 - BEND].map((x) => [[x, -22], [x, 22]]) },
      frames: { base: frame(), sackF: frame([15.6, 0, 50]), sackB: frame([-15.6, 0, 50]) } },
    end: { name: 'End wall', plane: 'yz', from: 62, thick: 3, color: BODY, label: [0, 52],
      outline: [[-22, 48], [22, 48], [22, 88], [1.6, 88], [1.6, 58], [-1.6, 58], [-1.6, 88], [-22, 88]], frames: { base: frame() } },
    head: { name: 'Neck and head', plane: 'xz', from: -1.5, thick: 3, color: BODY, outline: head, holes: [circle(1.5, [AXLE, ROD_Z])], label: [72, 80], frames: { base: frame() } },
    cheek,
    cheekFar: { ...mirror(cheek), name: 'Left cheek' },
    horns: { name: 'Horns', plane: 'yz', from: 82.5, thick: 3, color: '#f3e6c8', label: [0, 98],
      outline: [...horn, ...flipX(horn).slice(0, -1).reverse(), [-4.6, 94], [4.6, 94]], frames: { base: frame() } },
    tail: { name: 'Tail', plane: 'xz', from: -1.5, thick: 3, color: BODY, outline: tail, holes: [circle(1.5, [-AXLE, ROD_Z])], label: [-64, 74],
      decals: [{ color: HAIR, outline: inside(tail, rect(30, 20, [-90, 34])) }], frames: { base: frame() } },
    sack: { name: 'Grain sack', color: '#d9c79c', lathe: { axis: 'z', points: [[0, 0], ...spline([[10.8, 0], [14.7, 5.04], [15, 14.7], [10.8, 26.04], [4.5, 31.92], [5.1, 36.96], [8.1, 42]]), [0, 42]] }, frames: { base: frame() } },
    rod: { name: 'Long rod', rod: { r: 1.5, from: [0, 0, -45.5], to: [0, 0, 45.5] }, color: WOOD,
      frames: { middle: frame(), strawN: frame([0, 0, 25]), strawR: frame([0, 0, -25], ...FAR), capN: frame([0, 0, 41.5]), capR: frame([0, 0, -41.5], ...FAR) } },
    axle: { name: 'Axle', rod: { r: 1.5, from: [0, 0, -34.5], to: [0, 0, 34.5] }, color: WOOD,
      // The far wheel is turned half around, so the two legs of a pair take turns
      frames: { middle: frame(), wheelN: frame([0, 0, 28.5]), wheelR: frame([0, 0, -28.5], ...FAR) } },
    disc: { name: 'Wheel', thick: 3, color: LIGHT, outline: circle(WHEEL, [0, 0], 80), holes: [circle(1.5), circle(1.5, [CRANK, 0])], label: [0, 6],
      decals: Array.from({ length: 8 }, (_, i) => gap(i)),
      frames: { back: frame(), face: frame([0, 0, 3]), pinBack: frame([CRANK, 0, 0]), pinFace: frame([CRANK, 0, 3]), leg: frame([CRANK, 0, 6.5]), cap: frame([CRANK, 0, 10]), washer: frame([0, 0, 0], ...FAR) } },
    pin: { name: 'Crank pin', rod: { r: 1.5, from: [0, 0, 0], to: [0, 0, 17] }, color: WOOD, frames: { root: frame() } },
    leg: { name: 'Leg', thick: 3, color: '#a8682f', outline: leg, holes: [circle(1.9)],
      decals: [{ color: HAIR, outline: inside(leg, rect(30, 8, [0, -17])) }], frames: { knee: frame() } },
    straw: { name: 'Straw', tube: { r: 3, inner: 2.5, length: 12.5 }, color: '#f3ead6', frames: { back: frame() } },
    washer: { name: 'Red disc', thick: 3, color: RED, outline: circle(6.5), holes: [circle(1.5)], frames: { back: frame() } },
  },
  uses: {
    side_near: 'side', side_far: 'sideFar', tray: 'tray', chest: 'end', rump: 'end', head: 'head', cheek_near: 'cheek', cheek_far: 'cheekFar',
    horns: 'horns', tail: 'tail', sack_F: 'sack', sack_B: 'sack', rod_F: 'rod', rod_B: 'rod', axle_F: 'axle', axle_B: 'axle',
    ...Object.fromEntries(CORNERS.flatMap(([e, s]) => Object.entries({ disc_in: 'disc', disc_out: 'disc', pin: 'pin', leg: 'leg', straw: 'straw', axle_washer: 'washer', pin_washer: 'washer', pin_cap: 'washer', rod_cap: 'washer' })
      .map(([n, part]) => [`${n}_${e}_${s}`, part]))),
  },
  joints: [
    [null, frame([0, 0, 0], [1, 0, 0], [0, 1, 0]), 'side_near', 'walk', { slide: (s) => s.x }],
    ...['side_far', 'tray', 'chest', 'head', 'cheek_near', 'cheek_far', 'horns', 'tail'].map((id) => ['side_near', 'base', id, 'base']),
    ['side_near', 'turned', 'rump', 'base'], ['tray', 'sackF', 'sack_F', 'base'], ['tray', 'sackB', 'sack_B', 'base'],
    ...['F', 'B'].flatMap((e) => [['side_near', `rod${e}`, `rod_${e}`, 'middle'], ['side_near', `axle${e}`, `axle_${e}`, 'middle', { turn: roll[e] }]]),
    ...CORNERS.flatMap(([e, s]) => {
      const k = `_${e}_${s}`, end = s === 'near' ? 'N' : 'R', way = s === 'near' ? 1 : -1;
      return [
        [`axle_${e}`, `wheel${end}`, `disc_in${k}`, 'back'], [`disc_in${k}`, 'face', `disc_out${k}`, 'back'], [`disc_in${k}`, 'pinBack', `pin${k}`, 'root'],
        [`disc_in${k}`, 'washer', `axle_washer${k}`, 'back'], [`disc_out${k}`, 'pinFace', `pin_washer${k}`, 'back'], [`disc_out${k}`, 'cap', `pin_cap${k}`, 'back'],
        [`rod_${e}`, `straw${end}`, `straw${k}`, 'back'], [`rod_${e}`, `cap${end}`, `rod_cap${k}`, 'back'],
        [`disc_out${k}`, 'leg', `leg${k}`, 'knee', { turn: (p) => stepAngle(way * roll[e](p)) }],
      ];
    }),
  ],
  rest: { x: 0 },
  view: { from: [24, 11], at: [12, 0, 58], radius: 180 },
  inside: { label: 'Follow the legs', follow: (s) => s.x, view: { from: [10, 7], at: [16, 0, 56], radius: 112 } },
  buy: [
    ['Corrugated cardboard, about 3 mm thick', 'One medium delivery box is plenty. Pick flat pieces with no creases.'],
    ['Printer paper', 'For the templates.'],
    ['3 bamboo skewers, 3 mm thick and 300 mm long', 'Two for the parts and one spare.'],
    ['A drinking straw, 6 mm wide', 'It must slide loosely on a skewer.'],
    ['Modeling clay that doesn’t dry out', 'About 60 g for both grain sacks. A small cloth bundle of rice works too.'],
    ['White craft glue and a glue stick', 'White glue has no hot parts. If you use a glue gun instead, its tip and the melted glue can burn you.'],
    ['4 wide rubber bands', 'Only if the wheels slide on your table.'],
  ],
  tools: 'Strong scissors, a ruler and pencil, an empty ballpoint pen for pressing in the fold lines, a pushpin and an eraser, side cutters or strong nail clippers, fine sandpaper, and glasses for snipping.',
  lengths: [['2 long rods', 91], ['2 axles', 69], ['4 crank pins', 17], ['4 straw pieces', 12.5]],
  prepare: [
    ['Make the holes, then cut the sides', 'Rest the sheet on an eraser, with your fingers clear of the point. Start each hole with the pushpin, then push a skewer through. Wiggle it in the two lower holes until it turns loosely, and keep the upper two tight. Cut out the outline with scissors.'],
    ['Cut eight wheel discs', 'Push a skewer straight through both holes, which must stay tight. Then cut slowly around the circle. Rounder wheels roll better.'],
    ['Cut four legs with their slots', 'Poke the lower hole and one hole at the closed end of the slot, on an eraser with your fingers clear of the point. Cut out the outline. Snip down both sides of the slot from its open top to that hole, and bend the strip out. A skewer must slide freely in the slot and turn loosely in the lower hole.'],
    ['Cut the small red discs', 'Poke the holes first, while the sheet is still big. Then cut out the discs. They don’t have to be perfectly round.'],
    ['Cut and fold the tray', 'Press a groove along the dashed lines with the empty pen. Fold both ends up until they make a right angle.'],
    ['Cut the end walls, head, horns and tail', 'Poke the round holes first. For each slit, snip down both sides, then bend the strip between them until it breaks off. A scrap of the same cardboard should fit snugly in each notch.'],
    ['Snip the rods, axles, pins and straw', 'Measure from the blunt end, so the sharp tips end up in the waste. Cut pieces can fly off, so wear glasses. Work inside a clear bag or a bin. Hold the long part of the skewer and let the short piece drop. Rub every cut end smooth. All four straw pieces must be the same length.'],
  ],
  before: ['Clear a space, away from small children', 'The pins, red discs and straw pieces are small enough to choke on. Keep them, and the finished ox, away from children under 3. An adult should do the poking and the snipping.'],
  steps: [
    { title: 'Glue the discs into four wheels', text: 'Glue two discs together for each wheel, with the spokes facing out. Put a cut rod through both holes to line them up, then take it out before the glue sets. Don’t use a skewer that still has its point.',
      show: only('near', 'disc_in'), add: [[only('near', 'disc_out'), NEAR]], from: [38, 14] },
    { title: 'Glue a pin into each wheel', text: 'Lay the wheel on the table and twist the pin in, with no hand behind the hole. Push a short pin into the hole beside the middle. Its inner end is level with the back of the wheel. Thread a red disc onto the pin and glue it to the wheel. Glue another over the middle hole at the back, with the holes lined up. Let the glue dry.',
      show: only('near', 'disc_in', 'disc_out'), add: [[only('near', 'pin'), NEAR], [only('near', 'pin_washer'), NEAR], [only('near', 'axle_washer'), AWAY]], from: [38, 14] },
    { title: 'Glue up the head', text: 'Glue a cheek to each side of the head, with the eyes facing out and the top notches lined up. Push the horns down into the notch, with a little glue.',
      show: ['head'], add: [[['cheek_near'], NEAR], [['cheek_far'], AWAY], [['horns'], TOP]], from: [36, 16] },
    { title: 'Glue the tray and walls to one side', text: 'Lay one side flat with its picture down. The tray’s floor sits 7 mm above the straight belly edge, midway between the holes. The end walls go 62 mm from the middle, one at the chest and one at the rump. Their slits face up, and their lower edges are level with the tray. Put the cut rods through the holes to check that nothing covers them.',
      show: ['side_near'], add: [[['tray'], AWAY], [['chest', 'rump'], AWAY]], from: [152, 26] },
    { title: 'Glue on the other side', text: 'Put glue on the free edges, then add the second side with its picture facing out. Put the two long cut rods through the upper holes, so that both sides line up. Hold it until the glue grips, then take the rods out.',
      show: ['side_near', 'tray', 'chest', 'rump'], add: [[['side_far'], AWAY]], from: [30, 30] },
    { title: 'Drop in the head and the tail', text: 'The neck goes into the slit at the end with the high shoulder hump, and the tail into the other. Their holes should line up with the upper holes in the sides.',
      show: bodyParts, add: [[headParts, TOP], [['tail'], TOP]], from: [26, 18] },
    { title: 'Push in the two long rods', text: 'Each rod goes through one side, the neck or the tail, and the other side. Twist it as you push, and keep your other hand out of its way. Let the same length stick out on both sides. Put a dot of glue where each rod meets a side.',
      show: [...bodyParts, ...headParts, 'tail'], add: [[['rod_F', 'rod_B'], NEAR]], from: [34, 16] },
    { title: 'Fit the axles and the wheels', text: 'Slide the two axles through the loose lower holes. No glue goes on the body. Glue a wheel to one end of each axle. Turn the axle so that this pin points down, then glue on the other wheel with its pin pointing up. This makes the legs take turns. Leave a small gap, so the wheels spin freely. Let it dry.',
      show: [...bodyParts, ...headParts, 'tail', 'rod_F', 'rod_B'], add: [[['axle_F', 'axle_B'], NEAR], [only('near', ...wheelParts), NEAR], [only('far', ...wheelParts), AWAY]], from: [30, 14] },
    { title: 'Hang the four legs', text: 'Slide a piece of straw onto each end of the long rods. Put a leg on, with the rod in the slot and the wheel’s pin in the lower hole. Don’t glue the straw or the leg.',
      show: [...bodyParts, ...headParts, 'tail', 'rod_F', 'rod_B', 'axle_F', 'axle_B', ...each(...wheelParts)], add: [[each('straw').filter((u) => u.endsWith('near')), NEAR], [only('near', 'leg'), NEAR], [only('far', 'straw', 'leg'), AWAY]], from: [28, 12] },
    { title: 'Cap the pins and the rods', text: 'Push a red disc onto each rod end and each pin, and leave a paper-thin gap so the leg stays loose. Put a tiny dot of glue on the very end only. Glue that runs inside will lock the leg.',
      show: [...bodyParts, ...headParts, 'tail', 'rod_F', 'rod_B', 'axle_F', 'axle_B', ...each(...wheelParts, 'straw', 'leg')], add: [[only('near', 'rod_cap', 'pin_cap'), NEAR], [only('far', 'rod_cap', 'pin_cap'), AWAY]], from: [28, 12] },
    { title: 'Load the grain', text: 'Shape two sacks from clay and set them in the tray. Their weight helps the wheels grip.',
      show: [...bodyParts, ...headParts, 'tail', 'rod_F', 'rod_B', 'axle_F', 'axle_B', ...each(...wheelParts, 'straw', 'leg', 'rod_cap', 'pin_cap')], add: [[['sack_F', 'sack_B'], TOP]], from: [26, 22] },
    { title: 'Walk the ox and tune it', text: 'Push it slowly on the floor, or well away from the edge of a table. It rolls easily and can fall off. Pick it up afterwards, so nobody steps on it. The hooves should pass just above it. If a leg sticks, widen its slot or lower hole a little. If the wheels slide, stretch a rubber band around each one.',
      show: 'all', add: [], from: [24, 11], view: { from: [24, 11], at: [12, 0, 58], radius: 180 }, play: true },
  ],
  care: 'It has small parts, so keep it away from children under 3. It rolls easily, so don’t leave it near the edge of a table.',
};
