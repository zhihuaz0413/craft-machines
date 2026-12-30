import { circle, rect, slot, spline, arc, clipY, frame } from '../shapes.js';

const hill = (x, bottom, pts) => [[-x, bottom], [x, bottom], ...spline(pts)];
const ALONG_X = [[1, 0, 0], [0, 1, 0]];

// Bird silhouette with the slot for the push rod
const birdOutline = (() => {
  const belly = spline([[58, 28], [30, 12], [0, 2], [-30, 6], [-50, 20], [-68, 28]]);
  const yAt = (x) => {
    const i = belly.findIndex((p) => p[0] <= x), [a, b] = [belly[i - 1], belly[i]];
    return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
  };
  // The head is an arc from (-53, 35) to (-34, 34) through (-44, 43)
  const [cx, cy, r] = (() => {
    const [[ax, ay], [bx, by], [ex, ey]] = [[-53, 35], [-44, 43], [-34, 34]];
    const d = 2 * (ax * (by - ey) + bx * (ey - ay) + ex * (ay - by));
    const A = ax * ax + ay * ay, B = bx * bx + by * by, C = ex * ex + ey * ey;
    const x = (A * (by - ey) + B * (ey - ay) + C * (ay - by)) / d;
    const y = (A * (ex - bx) + B * (ax - ex) + C * (bx - ax)) / d;
    return [x, y, Math.hypot(ax - x, ay - y)];
  })();
  const deg = (x, y) => (Math.atan2(y - cy, x - cx) * 180) / Math.PI;
  return [
    ...arc(cx, cy, r, deg(-53, 35), deg(-34, 34), 20),
    [58, 34],
    ...belly.filter((p) => p[0] > 1.5),
    [1.5, yAt(1.5)], [1.5, 24], [-1.5, 24], [-1.5, yAt(-1.5)],
    ...belly.filter((p) => p[0] < -1.5),
  ];
})();

const LEAN = (18 * Math.PI) / 180;
const half = [
  [-32, 5], ...spline([[-32, 5], [-22, 22], [2, 54], [34, 80]]).slice(1),
  ...spline([[34, 80], [24, 50], [20, 26], [30, 9]]).slice(1),
  ...spline([[30, 9], [56, 13], [94, 30]]).slice(1), [64, 0],
];
const swallow = [[-32, 0], ...half, ...half.slice(0, -1).reverse().map(([x, y]) => [x, -y])];
const wing = (side) => clipY(swallow, side, 6);
const strip = clipY(clipY(swallow, 1, -6), -1, -6);

export default {
  id: 'bird',
  zh: '木鸢',
  title: 'Crank-powered bird',
  parts: {
    base: { name: 'Base', outline: rect(160, 110), thick: 3, color: '#c79d6b', plain: true,
      frames: {
        left: frame([-78.5, 0, 3]), right: frame([78.5, 0, 3]), back: frame([0, 55, 3]),
        lid: frame([0, 0, 147]), axle: frame([0, 0, 60], ...ALONG_X), lift: frame(),
      } },
    side: { name: 'Side wall', plane: 'yz', from: -1.5, thick: 3, color: '#c79d6b', plain: true,
      outline: rect(110, 144, [0, 72]), holes: [circle(2, [0, 57])], frames: { foot: frame() } },
    back: { name: 'Back wall', plane: 'xz', thick: 3, color: '#f3e6c8', outline: rect(154, 144, [0, 72]),
      decals: [
        { color: '#d3402b', outline: circle(17, [-42, 112]) },
        { color: '#a9c3bd', outline: hill(77, 0, [[77, 92], [58, 104], [40, 86], [18, 98], [-6, 74], [-30, 88], [-54, 72], [-77, 80]]) },
        { color: '#5f8f8f', outline: hill(77, 0, [[77, 58], [56, 66], [30, 50], [4, 62], [-22, 46], [-50, 64], [-77, 52]]) },
        { color: '#2f5d66', outline: hill(77, 0, [[77, 24], [50, 34], [20, 22], [-14, 32], [-48, 20], [-77, 28]]) },
      ], frames: { foot: frame() } },
    lid: { name: 'Lid', thick: 3, color: '#c79d6b', plain: true, outline: rect(160, 110), holes: [circle(3)],
      frames: { foot: frame() } },
    straw: { name: 'Straw', tube: { r: 3, inner: 2.75, length: 60 }, color: '#f4efe4', frames: { foot: frame() } },
    axle: { name: 'Axle', rod: { r: 1.5, from: [-87, 0, 0], to: [91, 0, 0] }, color: '#dcb878',
      frames: {
        middle: frame([0, 0, 0], ...ALONG_X), camA: frame([-3, 0, 0], ...ALONG_X), washer: frame([-84, 0, 0], ...ALONG_X),
        crankA: frame([81, 0, 0], [1, 0, 0], [0, -1, 0]), crankB: frame([84, 0, 0], [1, 0, 0], [0, -1, 0]),
      } },
    cam: { name: 'Cam 凸轮', thick: 3, color: '#d3402b', outline: circle(30, [15, 0]), holes: [circle(1.5)],
      frames: { seat: frame() } },
    washer: { name: 'Stop washer', thick: 3, color: '#d3402b', outline: circle(10), holes: [circle(1.5)],
      frames: { seat: frame() } },
    crank: { name: 'Crank arm', thick: 3, color: '#d3402b', outline: slot([0, 0], [35, 0], 18),
      holes: [circle(1.5), circle(1.5, [35, 0])], frames: { seat: frame(), handle: frame([35, 0, 0]) } },
    handle: { name: 'Handle', rod: { r: 1.5, from: [0, 0, 0], to: [0, 0, 40] }, color: '#dcb878', frames: { seat: frame() } },
    pushrod: { name: 'Push rod', rod: { r: 1.5, from: [0, 0, 0], to: [0, 0, 135] }, color: '#dcb878',
      frames: { foot: frame(), second: frame([0, 0, 3]), tip: frame([0, 0, 135]) } },
    follower: { name: 'Foot', thick: 3, color: '#e3a63a', outline: circle(25), holes: [circle(1.5)], frames: { seat: frame() } },
    body: { name: 'Bird', plane: 'xz', from: -1.5, thick: 3, color: '#234f6b', outline: birdOutline,
      holes: [circle(1.5, [-46, 33])], frames: { seat: frame([0, 0, 24]), back: frame([0, 0, 34]) } },
    wings: { name: 'Wings and tail', color: '#3f7f9d', paper: true, thick: 0.4,
      pieces: [strip, wing(1), wing(-1)],
      lift: (y) => Math.max(0, Math.abs(y) - 6) * Math.tan(LEAN),
      // The template is the flat sheet, before the wings are folded up
      flat: { outline: swallow.map(([x, y]) => [x, Math.abs(y) > 6 ? Math.sign(y) * (6 + (Math.abs(y) - 6) / Math.cos(LEAN)) : y]),
        folds: [[[-32, 6], [70, 6]], [[-32, -6], [70, -6]]] },
      frames: { seat: frame() } },
  },
  uses: {
    base: 'base', left_wall: 'side', right_wall: 'side', back: 'back', lid: 'lid', straw: 'straw', axle: 'axle',
    cam_a: 'cam', cam_b: 'cam', washer: 'washer', crank_a: 'crank', crank_b: 'crank', handle: 'handle',
    pushrod: 'pushrod', follower_a: 'follower', follower_b: 'follower', bird: 'body', wings: 'wings',
  },
  joints: [
    ['base', 'left', 'left_wall', 'foot'], ['base', 'right', 'right_wall', 'foot'], ['base', 'back', 'back', 'foot'],
    ['base', 'lid', 'lid', 'foot'], [null, frame([0, 0, 120]), 'straw', 'foot'],
    ['base', 'axle', 'axle', 'middle', { turn: (s) => s.turn }],
    ['axle', 'camA', 'cam_a', 'seat'], ['axle', 'middle', 'cam_b', 'seat'], ['axle', 'washer', 'washer', 'seat'],
    ['axle', 'crankA', 'crank_a', 'seat'], ['axle', 'crankB', 'crank_b', 'seat'], ['crank_a', 'handle', 'handle', 'seat'],
    // The flat foot always sits one cam radius above the cam's middle
    ['base', 'lift', 'pushrod', 'foot', { slide: (s) => 90 + 15 * Math.sin((s.turn * Math.PI) / 180) }],
    ['pushrod', 'foot', 'follower_a', 'seat'], ['pushrod', 'second', 'follower_b', 'seat'],
    ['pushrod', 'tip', 'bird', 'seat'], ['bird', 'back', 'wings', 'seat'],
  ],
  rest: { turn: -90 },
  view: { from: [24, 10], at: [8, 0, 122], radius: 158 },
  inside: { label: 'Watch the cam', view: { from: [30, 8], at: [0, 0, 82], radius: 92 } },
  buy: [
    ['Corrugated cardboard, about 3 mm thick', 'One medium delivery box is plenty. Pick flat pieces with no creases.'],
    ['Thin white card, 1 sheet of A4', 'For the wings, about 200 to 300 g/m².'],
    ['Printer paper', 'For the templates.'],
    ['3 bamboo skewers, 3 mm thick and 300 mm long', 'Two for the parts and one spare.'],
    ['A straight drinking straw, 6 mm wide', 'The skewer has to slide through it easily.'],
    ['White craft glue and a glue stick', 'The stick is for the templates. A low-temperature glue gun sets faster than white glue.'],
    ['A coin and tape', 'Only if the bird needs more weight to come down.'],
  ],
  tools: 'Strong scissors, a craft knife and cutting mat, a ruler, side cutters or strong nail clippers, a pushpin and an eraser, fine sandpaper, and glasses for snipping.',
  lengths: [['Axle', 178], ['Push rod', 135], ['Handle', 40], ['Straw', 60]],
  prepare: [
    ['Cut out the templates', 'Glue each sheet to cardboard with the glue stick, and the wings to thin card. Start every hole with the pushpin over an eraser, then widen it with a skewer. Cut the big panels and the bird’s slot with the knife, and the rest with scissors.'],
    ['Snip the skewers and the straw', 'Measure from the blunt end, so the sharp tip ends up in the waste. Cut pieces can fly off, so wear glasses and snip inside a bag or bin. Rub every cut end smooth.'],
  ],
  steps: [
    { title: 'Glue the cam 凸轮 layers together', text: 'Line up the holes with a skewer, then the edges. Two layers stop the cam from wobbling.',
      show: ['cam_a'], add: [[['cam_b'], [1, 0, 0]]], from: [50, 12] },
    { title: 'Glue the foot onto the push rod', text: 'Glue the two yellow discs together. Push the 135 mm skewer in until it is level with the bottom. Check that it stands straight, and let it dry.',
      show: ['follower_a'], add: [[['follower_b'], [0, 0, 1]], [['pushrod'], [0, 0, 1]]], from: [24, 14] },
    { title: 'Make the crank', text: 'Glue the two arms together, with their holes in line. Glue the short skewer into one end as the handle. Glue the axle into the other end, so about 4 mm sticks out.',
      show: ['crank_a'], add: [[['crank_b'], [1, 0, 0]], [['handle'], [1, 0, 0]], [['axle'], [-1, 0, 0]]], from: [32, 14] },
    { title: 'Glue the back and right wall to the base', text: 'Glue the back wall down first, then the right wall against its edge. The axle hole goes nearer the bottom, and the picture faces the open front. Leave the left wall and the lid off for now.',
      show: ['base'], add: [[['back'], [0, 0, 1]], [['right_wall'], [0, 0, 1]]], from: [-24, 16] },
    { title: 'Slide in the axle and add the cam', text: 'Push the axle through the right wall from outside. Leave a 1 mm gap between the crank and the wall. Slide the red cam onto the axle, but don’t glue it yet.',
      show: ['base', 'back', 'right_wall'], add: [[['axle', 'crank_a', 'crank_b', 'handle'], [1, 0, 0]], [['cam_a', 'cam_b'], [-1, 0, 0]]], from: [-24, 14] },
    { title: 'Add the left wall and glue the cam', text: 'Slide the left wall over the axle and glue it to the base and back. Glue the small red washer on outside it, with a 1 mm gap. Center the cam, 77 mm from each inside wall, and glue it to the axle. Keep glue out of the wall holes, so the crank spins freely.',
      show: ['base', 'back', 'right_wall', 'axle', 'crank_a', 'crank_b', 'handle', 'cam_a', 'cam_b'], add: [[['left_wall'], [-1, 0, 0]], [['washer'], [-1, 0, 0]]], from: [-32, 12] },
    { title: 'Glue the straw into the lid', text: 'Push it through until 30 mm stands above the lid. Check from two sides that it is upright, then glue around it.',
      show: ['lid'], add: [[['straw'], [0, 0, 1]]], from: [24, 16] },
    { title: 'Drop in the push rod and close the lid', text: 'Slide the push rod up through the straw from below. Lower the lid so the yellow foot rests on the cam. Turn the crank. If the rod moves smoothly, glue the lid on.',
      show: ['base', 'back', 'right_wall', 'left_wall', 'washer', 'axle', 'crank_a', 'crank_b', 'handle', 'cam_a', 'cam_b'], add: [[['lid', 'straw', 'pushrod', 'follower_a', 'follower_b'], [0, 0, 1]]], from: [24, 10] },
    { title: 'Glue the wings to the bird', text: 'Fold both wings up a little along the two lines. Glue the flat strip between them along the bird’s straight back.',
      show: ['bird'], add: [[['wings'], [0, 0, 1]]], from: [38, 18] },
    { title: 'Put the bird on the push rod', text: 'Glue the rod into the slot under the bird, and hold it level until it sets.',
      show: ['base', 'back', 'right_wall', 'left_wall', 'washer', 'axle', 'crank_a', 'crank_b', 'handle', 'cam_a', 'cam_b', 'lid', 'straw', 'pushrod', 'follower_a', 'follower_b'], add: [[['bird', 'wings'], [0, 0, 1]]], from: [24, 10] },
    { title: 'Turn the crank and tune it', text: 'If the bird sticks at the top, tape a coin on the yellow foot. If the axle is stiff, widen the wall holes a little. If the bird slowly turns, that is normal. Center the cam under the straw to reduce it.',
      show: 'all', add: [], from: [24, 10], play: true },
  ],
  care: 'It has small parts, so keep it away from children under 3.',
};
