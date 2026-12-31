import { spline } from '../shapes.js';

// Every pattern starts as a 150 mm square centred on [0, 0], with y pointing up.
// A fold is a crease through `at` in direction `dir` degrees. The paper to the right of
// that direction flips over onto the left.
// A cut is the `line` the scissors follow on the folded paper. `close` finishes the shape
// of the piece that falls away, along a fold or outside the paper.
// The unfolded flower is worked out from these, never drawn separately.
const S = 75;
const square = [[-S, -S], [S, -S], [S, S], [-S, S]];
const R = S * Math.SQRT2;
const diamond = [[0, -R], [R, 0], [0, R], [-R, 0]];

// A point at radius r, a degrees anticlockwise from straight up
const from = (r, a) => { const t = ((90 + a) * Math.PI) / 180; return [r * Math.cos(t), r * Math.sin(t)]; };
// The same, measured clockwise
const P = (r, a) => from(r, -a);

/* 春 */
const chun = {
  id: 'chun', zh: '春', title: 'Spring character', layers: 2, level: 'Easiest', time: 'About 10 minutes',
  blurb: 'Chun 春 means spring, and it goes up at 春节, the Spring Festival. Both halves of the character match, so one fold is all it needs.',
  note: 'Some families hang it upside down, because 倒 (upside down) sounds like 到 (arrived): spring has arrived.',
  sheet: square,
  folds: [
    { at: [0, 0], dir: 270, title: 'Fold the left half over the right', text: 'Start with the colored side facing you. Bring the left edge over to the right edge, line up the corners, then press the crease flat with a fingernail. The white side is now outside and the fold is on the left.' },
  ],
  draw: 'Draw the half character on the white side, with its middle against the fold. The shaded parts are the ones you cut away. If you drew it against the open edges, you would end up with two separate halves.',
  cuts: [
    { title: 'Cut the small window under the arms', text: 'Start at the fold and cut the little triangle out. It is the gap between the sweeping strokes and 日.', line: [[0, 7], ...spline([[0, 7], [8, 2.5], [14, -6]]).slice(1), [0, -6]] },
    { title: 'Cut the two windows of 日', text: 'Cut both boxes in from the fold. Keep the bar between them, because it makes the middle stroke of 日.', line: [[0, -15], [12, -15], [12, -32], [0, -32]] },
    { with: true, line: [[0, -42], [12, -42], [12, -59], [0, -59]] },
    { title: 'Cut around the outside', text: 'Start at the top of the fold and follow the edge of the character down to the bottom. Turn the paper as you go, not the scissors. Never cut along the fold itself.',
      line: [[0, 70], [5, 70], [5, 60], [37, 60], [37, 50.5], [5, 50.5], [5, 42], [46, 42], [46, 32.5], [5, 32.5], [5, 24], [63, 24], [63, 14.5], [25, 14.5],
        ...spline([[25, 14.5], [32, 2], [46, -12], [70, -21]]).slice(1), ...spline([[70, -21], [63, -29], [42, -25], [22, -10]]).slice(1), [22, -69], [0, -69]],
      close: [[0, -80], [80, -80], [80, 80], [0, 80]] },
  ],
};

/* 囍: u is the distance from the middle of one 喜, which lies on the right-hand fold */
const W = S / 2;
const x = (u, y) => [W - u, (y - 70) * 1.03];
const xi = {
  id: 'xi', zh: '双喜', title: 'Double happiness', layers: 4, level: 'Easy', time: 'About 15 minutes',
  blurb: 'Two 喜 characters stand side by side, holding hands. Together they make 囍, which goes on windows and doors at weddings, and nearly every cut is straight.',
  note: 'The long bars run right across the folded strip. They join the two characters, so leave them whole.',
  sheet: square,
  folds: [
    { at: [0, 0], dir: 270, title: 'Fold the left half over the right', text: 'Start with the colored side facing you. Line up the edges and press the crease flat. The white side is now outside.' },
    { at: [W, 0], dir: 90, title: 'Fold in half again', text: 'Bring the right edge over to the fold on the left. You get a tall strip, four layers thick, with one clean fold down its right side.' },
  ],
  draw: 'Draw half of one 喜, with its middle against the clean fold on the right. The shaded parts are cut away. Check that two long bars reach both sides of the strip.',
  cuts: [
    { title: 'Cut the three windows', text: 'Work in from the clean fold on the right. The two boxes make the 口 shapes, and the small slanted one sits between them.', line: [x(0, 87), x(13, 87), x(13, 76), x(0, 76)] },
    { with: true, line: [x(0, 68), x(11, 68), x(6, 54), x(0, 54)] },
    { with: true, line: [x(0, 28), x(14, 28), x(14, 9), x(0, 9)] },
    { title: 'Trim the top corner', text: 'Cut away the block above the first long bar. This leaves the short upright at the top of 喜.', line: [x(5, 142), x(5, 128), x(W, 128)], close: [x(W + 5, 128), x(W + 5, 145), x(5, 145)] },
    { title: 'Cut the deep notch in the middle', text: 'Cut in from the left side, between the two long bars. Go around the short bar, the first 口 and the slanted stroke, then come back out.',
      line: [x(W, 118), x(5, 118), x(5, 108), x(27, 108), x(27, 99), x(5, 99), x(5, 94), x(21, 94), x(21, 68), x(19, 68), x(14, 54), x(W, 54)], close: [x(W + 5, 54), x(W + 5, 118)] },
    { title: 'Cut around the bottom', text: 'Cut away the block under the second long bar, leaving the lower 口 hanging from its short upright.', line: [x(W, 44), x(6, 44), x(6, 37), x(23, 37), x(23, -3)], close: [x(23, -8), x(W + 5, -8), x(W + 5, 44)] },
  ],
};

/* Four corners: the folded wedge runs from straight up to 45 degrees clockwise */
const four = {
  id: 'four', zh: '四角团花', title: 'Four-corner flower', layers: 8, level: 'A little practice', time: 'About 15 minutes',
  blurb: 'A round design like this is called a 团花. Three folds turn five small cuts into a flower with four big petals.',
  note: 'Vary the holes and you get a new flower every time. Only the paper between the cuts has to stay.',
  sheet: square,
  folds: [
    { at: [0, 0], dir: 0, title: 'Fold the bottom half up', text: 'Start with the colored side facing you. Bring the bottom edge up to the top edge and press the crease. The white side is now outside.' },
    { at: [0, 0], dir: 270, title: 'Fold the left half over the right', text: 'Now you have a small square. The bottom left corner is the middle of the paper, so keep track of it.' },
    { at: [0, 0], dir: 45, title: 'Fold corner to corner', text: 'Bring the bottom right corner up to the top left corner. The middle of the paper is now the sharp point at the bottom, and the open edges are all at the top.' },
  ],
  draw: 'Draw the pattern with the middle of the flower at the bottom point. The holes sit against the two folded sides. Leave at least 4 mm of paper between them.',
  cuts: [
    { title: 'Snip the point', text: 'Take a small curved bite off the bottom point. It opens into the round hole in the middle.', line: spline([P(9, 0), P(9, 15), P(9, 30), P(9, 45)], 6), close: [[0, 0]] },
    { title: 'Cut the leaf on the left fold', text: 'Start low on the left side, curve out and come back to the fold. Half a leaf opens into a whole one.', line: spline([P(20, 0), P(28, 11), P(40, 10.5), P(56, 0)]) },
    { title: 'Cut the crescent on the right fold', text: 'This curved sliver is a 月牙, a crescent moon. Cut the outer curve up to its tip, then come back along the inner one. The little leaf beside it stays attached at the top.', line: [...spline([P(22, 45), P(30, 25), P(44, 21), P(60, 34)]), ...spline([P(60, 34), P(46, 30), P(38, 34), P(34, 45)]).slice(1)] },
    { title: 'Cut a diamond near the tip', text: 'Make two short straight cuts that meet, higher up on the same side.', line: [P(74, 45), P(78, 40.5), P(85, 45)] },
    { title: 'Shape the outside edge', text: 'Cut the wavy edge last, from the left side to the right. The packet stays easier to hold while the paper outside it is still there.', line: [...spline([P(70, 0), P(71, 8), P(66, 15), P(60, 19)]), ...spline([P(60, 19), P(70, 23), P(78, 30), P(85, 37), P(99, 45)]).slice(1)], close: [P(125, 45), P(125, 20), P(125, 0)] },
  ],
};

/* Six petals: the folded wedge runs from straight up to 30 degrees anticlockwise */
const six = {
  id: 'six', zh: '六瓣团花', title: 'Six-petal flower', layers: 12, level: 'Hardest fold', time: 'About 20 minutes',
  blurb: 'Six petals, like a snowflake or a lily. Folding the paper into thirds takes some care, and then every snip appears twelve times.',
  note: 'Twelve layers are thick. Use thin paper and small sharp scissors, and cut slowly.',
  sheet: diamond,
  folds: [
    { at: [0, 0], dir: 0, title: 'Fold corner to corner', text: 'Hold the square like a diamond, with the colored side facing you. Bring the bottom corner up to the top corner. The middle of the long fold is the middle of the flower, so pinch it to leave a mark.' },
    { at: [0, 0], dir: 60, title: 'Fold the right third over', text: 'From that middle mark, swing the right side up and across. The two angles you see on the left should now match, 60° each. The printed guide has these lines on it.' },
    { at: [0, 0], dir: 300, title: 'Fold the left third over', text: 'Swing the left side across on top. Its fold should lie exactly along the right-hand side. If it falls short, open up and shift both folds a little.' },
    { at: [0, 0], dir: 90, title: 'Fold in half', text: 'Bring the right side over to the left. You now have a narrow wedge, twelve layers thick, with uneven points at the top. The cutting gets rid of those.' },
  ],
  draw: 'Draw the pattern with the middle of the flower at the bottom point. Keep all of it below the lowest open edge, so that every layer gets the same cut.',
  cuts: [
    { title: 'Snip the point', text: 'Cut a small V across the bottom point, dipping toward the middle. It opens into a star.', line: [from(12, 0), from(7.5, 30)], close: [[0, 0]] },
    { title: 'Cut the petal on the right fold', text: 'Curve out from the fold and back again. This makes the long hole inside each petal.', line: spline([from(23, 0), from(31, 11), from(41, 10.5), from(54, 0)]) },
    { title: 'Cut the leaf on the left fold', text: 'Cut a shorter leaf shape on the other side. Leave a strip of paper between it and the petal hole.', line: spline([from(20, 30), from(27, 19.5), from(34, 21), from(43, 30)]) },
    { title: 'Shape the outside edge', text: 'Cut from the right side to the left. Go around the petal tip, down into the valley, then up to the small point.', line: [...spline([from(73, 0), from(69, 7), from(61, 14), from(51, 19)]), ...spline([from(51, 19), from(55, 25), from(62, 30)]).slice(1)], close: [from(125, 30), from(125, 0)] },
  ],
};

export const PATTERNS = [chun, xi, four, six];
