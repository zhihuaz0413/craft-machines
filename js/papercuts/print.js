import { PATTERNS } from './patterns.js';
import { apply, foldUp } from './fold.js';

const asked = new URLSearchParams(location.search).get('cut');
const pattern = PATTERNS.find((p) => p.id === asked) ?? PATTERNS[0];
const folded = foldUp(pattern), S = 150, W = 195, H = 258, X = (W - S) / 2, INK = '#111';
const flat = (pts, close = 'Z') => 'M' + pts.map((p) => p.map((v) => v.toFixed(2)).join(' ')).join('L') + close;

// The sheet is drawn from its white side, so left and right swap. A diamond is turned to sit square
const lean = pattern.sheet.some(([x]) => x === 0) ? Math.PI / 4 : 0, c = Math.cos(lean), s = Math.sin(lean);
const onSheet = ([x, y]) => [X + S / 2 + (-x * c - y * s), 16 + S / 2 - (-x * s + y * c)];
const back = (p) => onSheet(apply(folded.toSheet, p));
const top = folded.layers.at(-1).at(-1).pts;

const marks = (at) => pattern.cuts.map((cut, i) =>
  `<path d="${flat(folded.holes.at(-1)[i].pts.map(at))}" fill="#14323a" fill-opacity=".16"/><path d="${flat(cut.line.map(at), '')}" fill="none" stroke="${INK}" stroke-width=".45"/>`).join('');

// The folded packet on a 1 cm grid, with tall ones laid on their side
const GX = X, GY = 178, GW = 150, GH = 75, middle = pattern.folds.length > 2, tall = !middle;
const reach = folded.layers.at(-1).flatMap((l) => l.pts), x0 = Math.min(...reach.map((p) => p[0]));
const onGrid = tall ? ([x, y]) => [GX + 75 + y, GY + x] : ([x, y]) => [GX + (x - x0) + 5, GY + GH - y];
const lines = [...Array.from({ length: 16 }, (_, i) => `M${GX + i * 10} ${GY}v${GH}`), ...Array.from({ length: 8 }, (_, i) => `M${GX} ${GY + GH - i * 10}h${GW}`)].join('');

document.title = `${pattern.title} paper-cut guide`;
document.querySelector('#title').textContent = `${pattern.title} ${pattern.zh} guide`;
document.querySelector('#back').href = `paper-cuts.html#${pattern.id}`;
document.querySelector('#print').onclick = () => print();
document.querySelector('#list').innerHTML = `<svg class="sheet" viewBox="0 0 ${W} ${H}" role="img" aria-label="Printable guide for the ${pattern.title} paper cut">
  <defs><clipPath id="top"><path d="${flat(top.map(back))}"/></clipPath><clipPath id="packet">${folded.layers.at(-1).map((l) => `<path d="${flat(l.pts.map(onGrid))}"/>`).join('')}</clipPath><clipPath id="grid"><path d="M${GX} ${GY}h${GW}v${GH}h${-GW}z"/></clipPath></defs>
  <text x="0" y="4.5" font-size="3.7">${pattern.title} ${pattern.zh}. Cut out the square, then fold with this side outside.</text>
  <text x="0" y="10" font-size="3.2">Dashed lines are folds. Cut the solid lines after folding. The shaded pieces fall away.</text>
  <path d="M${W - 50} 3v4M${W - 50} 5h50M${W} 3v4" stroke="${INK}" stroke-width=".3" fill="none"/>
  <text x="${W - 25}" y="10.5" font-size="3" text-anchor="middle">This line must measure 50 mm</text>
  <g clip-path="url(#top)">${marks(back)}</g>
  <path d="${folded.creases.map((l) => flat(l.map(onSheet), '')).join('')}" fill="none" stroke="#b92f1b" stroke-width=".3" stroke-dasharray="2.5 1.5"/>
  <path d="${flat(pattern.sheet.map(onSheet))}" fill="none" stroke="${INK}" stroke-width=".4"/>
  <text x="${GX}" y="${GY - 3.5}" font-size="3.2">Drawing by hand? Copy this onto your folded paper. The squares are 1 cm.${tall ? ' The packet lies on its side here.' : ' The middle of the flower is at the bottom.'}</text>
  <path d="${lines}" stroke="#9fb4b8" stroke-width=".15" fill="none"/>
  <g clip-path="url(#grid)"><g clip-path="url(#packet)">${marks(onGrid)}</g>
  <path d="${flat(top.map(onGrid))}" fill="none" stroke="${INK}" stroke-width=".3"/></g></svg>`;
