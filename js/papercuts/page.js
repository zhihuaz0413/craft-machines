import { calm, ease, whileVisible } from '../util.js';
import { PATTERNS } from './patterns.js';
import { FLOWER, Paper, between, foldUp, viewOf } from './fold.js';

const $ = (s) => document.querySelector(s);
const make = (tag, props = {}, ...kids) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...kids);
  return el;
};
const all = PATTERNS.map(foldUp);
const ALL_CUT = 99;
const clamp = (v) => Math.min(1, Math.max(0, v));

/* The four patterns to pick from */
const cards = all.map((folded) => {
  const { id, zh, title, level } = folded.pattern, canvas = make('canvas');
  const card = make('button', { type: 'button' }, make('div', { className: 'pane' }, canvas), make('b', { textContent: title }), make('span', { textContent: `${zh} · ${level}` }));
  card.onclick = () => { history.replaceState(null, '', `#${id}`); choose(folded); $('#chosen').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }); };
  $('#patterns').append(card);
  const paper = new Paper(canvas), draw = () => paper.draw(folded, { ...FLOWER, size: 172 }, { stage: 0, done: ALL_CUT });
  new ResizeObserver(draw).observe(canvas);
  return card;
});

/* Steps, each with an animation: seconds it lasts, and what to draw t seconds in */
function stepsFor(folded) {
  const { pattern } = folded, { folds, cuts } = pattern, n = folds.length, packet = viewOf(folded, n);
  const steps = folds.map((f, i) => ({
    title: f.title, text: f.text, length: 2.6,
    at: (t) => {
      const k = ease(clamp((t - 1) / 1.5));
      return [between(viewOf(folded, i), viewOf(folded, i + 1), k), k < 1 ? { stage: i, turn: k, crease: k ? 0 : clamp(t / 0.4) } : { stage: i + 1 }];
    },
  }));
  steps.push({ title: 'Draw the pattern', text: pattern.draw, length: 2.8, at: (t) => [packet, { stage: n, marks: clamp((t - 0.3) / 2.3) }] });

  const [cx, cy] = packet.at;
  const parts = cuts.map((c, i) => {
    const long = c.line.slice(1).reduce((a, p, j) => a + Math.hypot(p[0] - c.line[j][0], p[1] - c.line[j][1]), 0);
    const pts = folded.holes[n][i].pts, x = pts.map((p) => p[0]), y = pts.map((p) => p[1]);
    const dx = (Math.min(...x) + Math.max(...x)) / 2 - cx, dy = (Math.min(...y) + Math.max(...y)) / 2 - cy, d = Math.hypot(dx, dy) || 1;
    return { cut: i, time: Math.min(5, 0.9 + long / 70), dir: [dx / d, dy / d] };
  });
  cuts.forEach((c, i) => {
    if (c.with) return;
    const group = [parts[i]];
    while (cuts[i + group.length]?.with) group.push(parts[i + group.length]);
    const FALL = 0.8;
    steps.push({
      title: c.title, text: c.text, length: 0.4 + group.reduce((a, g) => a + g.time + FALL, 0),
      at: (t) => {
        t -= 0.4;
        for (const g of group) {
          if (t < g.time) return [packet, { stage: n, marks: 1, done: g.cut, line: { cut: g.cut, k: clamp(t / g.time) } }];
          if ((t -= g.time) < FALL) return [packet, { stage: n, marks: 1, done: g.cut + 1, waste: { cut: g.cut, k: t / FALL, dir: g.dir } }];
          t -= FALL;
        }
        return [packet, { stage: n, marks: 1, done: group.at(-1).cut + 1 }];
      },
    });
  });
  steps.push({
    title: n > 1 ? 'Unfold it gently' : 'Open it up', length: 0.6 + n * 1.4,
    text: n > 1 ? 'Undo the folds one at a time, in reverse order. Thin bridges tear if you pull, so peel the layers apart with your fingertips.' : 'Open the fold and turn it red side up. Rub out any pencil lines you can still see on the back.',
    at: (t) => unfolded(folded, clamp((t - 0.4) / (n * 1.4))),
  });
  steps.push({
    title: 'Flatten and hang it', length: 0, hung: true,
    text: `Press it inside a heavy book for an hour. Then put tiny dabs of glue stick or tape on the back and press it onto a clean, dry window. ${pattern.note}`,
    at: () => [FLOWER, { stage: 0, done: ALL_CUT }],
  });
  return steps;
}

// v runs from 0, the cut packet, to 1, the open flower
function unfolded(folded, v) {
  const n = folded.pattern.folds.length, pos = v * n, i = Math.min(n - 1, Math.floor(pos)), k = ease(pos - i), stage = n - 1 - i;
  const state = k <= 0 ? { stage: stage + 1 } : k >= 1 ? { stage } : { stage, turn: 1 - k };
  return [between(viewOf(folded, stage + 1), stage ? viewOf(folded, stage) : FLOWER, k), { ...state, done: ALL_CUT }];
}

/* The chosen pattern */
const demo = new Paper($('#demo')), bench = new Paper($('#bench canvas'));
const slider = $('#open'), play = $('#play'), list = $('#steps');
let now, steps = [], step = 0, clock = 0, held = 0, playing = false, beat = 0;

const showDemo = () => now && demo.draw(now, ...unfolded(now, slider.value / 100));
const showStep = () => steps[step] && bench.draw(now, ...steps[step].at(clock));
const setPlaying = (on) => { playing = on; play.textContent = on ? 'Pause' : 'Play'; play.setAttribute('aria-pressed', on); };
// Hold the packet, open it, hold the flower, close it again
const HOLD = 1.4, OPEN = 4;
play.onclick = () => {
  const v = slider.value / 100;
  beat = v >= 1 ? HOLD + OPEN + HOLD : HOLD + v * OPEN;
  setPlaying(!playing);
};
slider.oninput = () => { setPlaying(false); showDemo(); };

function choose(folded) {
  now = folded;
  const p = folded.pattern;
  cards.forEach((c, i) => c.setAttribute('aria-pressed', all[i] === folded));
  $('#zh').textContent = p.zh; $('#title').textContent = p.title; $('#blurb').textContent = p.blurb;
  $('#facts').replaceChildren(...[p.level, `${p.layers} layers`, p.time].map((textContent) => make('li', { textContent })));
  $('#how').textContent = `How to cut the ${p.title[0].toLowerCase()}${p.title.slice(1)} ${p.zh}`;
  $('#print').href = `paper-cuts-print.html?cut=${p.id}`;
  $('#demo').setAttribute('aria-label', `${p.title} ${p.zh} paper cut, folded or open as set by the slider`);
  steps = stepsFor(folded);
  list.replaceChildren(...steps.map((s, i) => {
    const button = make('button', { type: 'button', textContent: 'Show this step' });
    button.setAttribute('aria-label', `Show step ${i + 1}`);
    button.onclick = () => { held = performance.now(); setStep(i); };
    return make('li', {}, make('h3', { textContent: s.title }), make('p', { textContent: s.text }), button);
  }));
  slider.value = 0; beat = 0; setPlaying(!calm.matches);
  if (calm.matches) slider.value = 100;
  setStep(0); showDemo();
}

function setStep(i) {
  step = i;
  const s = steps[i];
  // With reduced motion, show how each step ends
  clock = calm.matches ? s.length : 0;
  [...list.children].forEach((li, j) => li.classList.toggle('on', j === i));
  $('#now').textContent = `Step ${i + 1} of ${steps.length}`;
  $('#prev').disabled = i === 0; $('#next').disabled = i === steps.length - 1;
  $('#bench').classList.toggle('hung', !!s.hung);
  bench.canvas.setAttribute('aria-label', `Animation of step ${i + 1}: ${s.title}`);
  showStep();
}
const go = (d) => {
  held = performance.now();
  setStep(Math.min(steps.length - 1, Math.max(0, step + d)));
  list.children[step].scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
};
$('#prev').onclick = () => go(-1);
$('#next').onclick = () => go(1);
// Follow the reader down the page, unless they have just picked a step
addEventListener('scroll', () => {
  if (performance.now() - held < 1200) return;
  const line = innerHeight * (innerWidth < 860 ? 0.62 : 0.45);
  const i = [...list.children].findIndex((li) => li.getBoundingClientRect().bottom > line);
  if (i >= 0 && i !== step) setStep(i);
}, { passive: true });

whileVisible($('#demo'), (dt) => {
  if (!playing) return;
  beat = (beat + dt) % (2 * (HOLD + OPEN));
  const v = beat < HOLD + OPEN ? clamp((beat - HOLD) / OPEN) : 1 - clamp((beat - 2 * HOLD - OPEN) / OPEN);
  slider.value = v * 100;
  demo.draw(now, ...unfolded(now, v));
});
whileVisible($('#bench'), (dt) => {
  if (calm.matches || !steps[step].length) return;
  // Play the step again after a pause
  clock += dt;
  if (clock > steps[step].length + 2) clock = 0;
  showStep();
});
new ResizeObserver(showDemo).observe($('#demo'));
new ResizeObserver(showStep).observe($('#bench'));

const asked = () => all.find((f) => `#${f.pattern.id}` === location.hash);
choose(asked() ?? all[0]);
if (asked()) $('#chosen').scrollIntoView();
addEventListener('hashchange', () => { const f = asked(); if (f) { choose(f); $('#chosen').scrollIntoView(); } });
