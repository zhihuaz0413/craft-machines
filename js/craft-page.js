import { Viewer, calm, ease, whileVisible } from './viewer.js';
import { LOOPS } from './motion.js';
import { sheetsFor } from './templates.js';

const id = document.body.dataset.craft;
const craft = (await import(`./crafts/${id}.js`)).default;
const $ = (s, el = document) => el.querySelector(s);
const make = (tag, props = {}, ...kids) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...kids);
  return el;
};

/* What you need */
$('#buy').append(...craft.buy.map(([name, note]) => make('li', {}, make('b', { textContent: name }), make('span', { textContent: note }))));
$('#tools').textContent = craft.tools;
$('#lengths').append(...craft.lengths.map(([name, mm]) => {
  const bar = make('i'); bar.style.width = `${(mm / Math.max(...craft.lengths.map((l) => l[1]))) * 100}%`;
  return make('li', {}, make('span', { textContent: name }), make('div', {}, bar), make('b', { textContent: `${mm} mm` }));
}));
const count = sheetsFor(craft).length;
$('#sheets').textContent = `${count} sheet${count > 1 ? 's' : ''}, for A4 or US Letter`;
$('#prepare').append(...craft.prepare.map(([title, text]) => make('li', {}, make('h3', { textContent: title }), make('p', { textContent: text }))));
$('#care').textContent = craft.care;

/* Steps */
const list = $('#steps');
if (craft.before) list.before(make('p', { className: 'first' }, make('b', { textContent: `${craft.before[0]}. ` }), craft.before[1]));
craft.steps.forEach((s, i) => {
  const button = make('button', { type: 'button', textContent: 'Show in 3D' });
  button.setAttribute('aria-label', `Show step ${i + 1} in 3D`);
  button.onclick = () => { held = performance.now(); setStep(i); };
  list.append(make('li', {}, make('h3', { textContent: s.title }), make('p', { textContent: s.text }), button));
});

const zoomers = (box, v) => box.querySelectorAll('[data-zoom]').forEach((b) => { b.onclick = () => v.zoom(+b.dataset.zoom); });
const stage = $('#stage'), bench = $('#bench');
let tryIt, build, held = 0, setStep = () => {};

try {
  tryIt = new Viewer(stage, craft);
  build = new Viewer(bench, craft);
} catch {
  // No WebGL: the pictures and all the written steps still work
  document.body.classList.add('flat');
}
if (tryIt) { document.body.classList.add('live'); playground(); builder(); }

function playground() {
  zoomers(stage.parentElement, tryIt);
  const loop = LOOPS[id], play = $('#play'), say = $('#say');
  const slider = (key) => $(`#${key}`);
  let t = 0, playing = !calm.matches, moving = 1, release = 0, following = false, at = 0;

  const sync = () => {
    const p = tryIt.pose;
    if (id === 'bird') { slider('turn').value = (((p.turn + 90) % 360) + 360) % 360; say.textContent = `The bird has risen ${Math.round(15 + 15 * Math.sin((p.turn * Math.PI) / 180))} mm.`; }
    if (id === 'lockbox') {
      slider('slide').value = p.slide; slider('open').value = p.open;
      const free = p.slide > 13.5;
      slider('open').disabled = !playing && !free;
      slider('slide').disabled = !playing && p.open > 0.5;
      say.textContent = p.open > 0.5 ? 'Open. Close the lid before you slide the coin back.' : free ? 'Unlocked. The pin has reached the way out of the slot.' : 'Locked. The hidden pin is holding the lid.';
    }
    if (id === 'ox') { slider('walk').value = p.x; say.textContent = `The ox has walked ${Math.round(p.x + 75)} mm.`; }
    if (id === 'well') {
      slider('tilt').value = 20 - p.tilt;
      say.textContent = p.full ? (p.tilt > 15 ? 'The stone has lifted the full bucket.' : 'The bucket is full. Let go of the beam.') : 'The bucket is empty. Press the beam down.';
    }
  };
  const follow = () => {
    if (!following) return;
    const now = craft.inside.follow(tryIt.pose);
    tryIt.shift(now - at); at = now;
  };
  const setPlaying = (on) => { playing = on; play.textContent = on ? 'Pause' : 'Play'; play.setAttribute('aria-pressed', on); sync(); };
  play.onclick = () => { t = 0; if (id === 'bird') t = (((tryIt.pose.turn + 90) % 360 + 360) % 360) / 80; release = 0; setPlaying(!playing); };

  const drag = (key, fn) => slider(key)?.addEventListener('input', (e) => { release = 0; const v = +e.target.value; playing && setPlaying(false); tryIt.setPose(fn(v)); follow(); sync(); });
  drag('walk', (v) => ({ x: v }));
  drag('turn', (v) => ({ turn: v - 90 }));
  drag('slide', (v) => ({ slide: v, open: 0 }));
  drag('open', (v) => (tryIt.pose.slide > 13.5 ? { open: v } : { open: 0 }));
  drag('tilt', (v) => ({ tilt: 20 - v, full: tryIt.pose.full || v > 30 }));
  // Let go of the beam and the stone brings it back up
  slider('tilt')?.addEventListener('change', () => { if (tryIt.pose.full) release = 1; });
  slider('tilt')?.addEventListener('pointerdown', () => { if (tryIt.pose.tilt > 19) tryIt.setPose({ full: false }); });

  const inside = $('#inside');
  inside.textContent = craft.inside.label;
  inside.onclick = () => {
    const on = inside.getAttribute('aria-pressed') !== 'true';
    inside.setAttribute('aria-pressed', on);
    const hidden = on ? craft.inside.hide ?? [] : [];
    tryIt.show(Object.keys(craft.uses).filter((u) => !hidden.includes(u)));
    tryIt.start = null;
    const view = on ? craft.inside.view : craft.view;
    at = craft.inside.follow?.(tryIt.pose) ?? 0;
    following = on && !!craft.inside.follow;
    tryIt.look(following ? { ...view, at: [view.at[0] + at, ...view.at.slice(1)] } : view);
    moving = calm.matches ? 1 : 0;
    if (calm.matches) tryIt.blend(1);
  };

  setPlaying(playing);
  whileVisible(stage, (dt) => {
    if (playing) { t = (t + dt) % loop.length; tryIt.setPose(loop.at(t)); follow(); sync(); }
    if (release) {
      const tilt = Math.min(20, tryIt.pose.tilt + dt * 20);
      tryIt.setPose({ tilt }); sync();
      if (tilt >= 20) release = 0;
    }
    if (moving < 1) { moving = Math.min(1, moving + dt / 0.9); tryIt.blend(ease(moving)); }
  });
}

function builder() {
  zoomers(bench.parentElement, build);
  const label = $('#now'), items = [...list.children];
  let step = -1, t = 0;
  build.wet = false;

  const pull = (k) => {
    // Each group of new parts slides in after the one before
    const s = craft.steps[step], n = s.add.length;
    build.offsets = {};
    s.add.forEach(([ids, dir], i) => {
      const own = Math.min(1, Math.max(0, k * n - i)), far = (1 - ease(own)) * Math.max(38, build.goal.radius * 0.7);
      for (const u of ids) build.offsets[u] = dir.map((d) => d * far);
    });
  };
  setStep = (i) => {
    step = i;
    const s = craft.steps[i];
    items.forEach((li, j) => li.classList.toggle('on', j === i));
    label.textContent = `Step ${i + 1} of ${craft.steps.length}`;
    $('#prev').disabled = i === 0; $('#next').disabled = i === craft.steps.length - 1;
    build.start = null; build.offsets = {};
    build.wet = !!s.play && id === 'well';
    build.setPose({ ...craft.rest, ...s.pose });
    build.show(s.show === 'all' ? 'all' : [...s.show, ...s.add.flatMap(([ids]) => ids)]);
    build.look(s.view ?? build.fit(s.from, s.add.length ? 1.15 : 1.02));
    t = 0;
    if (calm.matches) { build.blend(1); pull(1); build.place(); } else { pull(0); build.place(); }
  };
  const go = (d) => {
    held = performance.now();
    setStep(Math.min(items.length - 1, Math.max(0, step + d)));
    items[step].scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
  };
  $('#prev').onclick = () => go(-1);
  $('#next').onclick = () => go(1);

  setStep(0);
  // Follow the reader down the page, unless they have just picked a step
  const follow = () => {
    if (performance.now() - held < 1200) return;
    const line = innerWidth < 860 ? innerHeight * 0.62 : innerHeight * 0.45;
    const i = items.findIndex((li) => li.getBoundingClientRect().bottom > line);
    if (i >= 0 && i !== step) setStep(i);
  };
  addEventListener('scroll', follow, { passive: true });

  whileVisible(bench, (dt) => {
    if (calm.matches) return;
    const s = craft.steps[step], n = Math.max(1, s.add.length), before = t;
    t += dt;
    if (before < 0.8) build.blend(ease(Math.min(1, t / 0.8)));
    const start = 0.7, long = 1.1 * n;
    if (s.add.length && before < start + long) { pull(Math.min(1, Math.max(0, (t - start) / long))); build.place(); }
    if (s.play) build.setPose(LOOPS[id].at((t % LOOPS[id].length)));
    if (s.wiggle) build.setPose({ [s.wiggle]: 7 - 7 * Math.cos(t * 1.8) });
  });
}
