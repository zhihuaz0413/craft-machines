// Folds a sheet, cuts the packet and works out what each stage looks like when it is opened.
// Points are [x, y] in millimetres with y up.

// Which side of a crease a point is on. Below 0 is the side that moves
const sideOf = ({ at, dir }) => {
  const a = (dir * Math.PI) / 180, nx = -Math.sin(a), ny = Math.cos(a);
  return ([x, y]) => (x - at[0]) * nx + (y - at[1]) * ny;
};
// The flap seen from above, k = cos of how far it has turned: 1 is flat open, -1 is folded over
export const swing = ({ at, dir }, k) => {
  const a = (dir * Math.PI) / 180, nx = -Math.sin(a), ny = Math.cos(a), m = k - 1, d = at[0] * nx + at[1] * ny;
  return [1 + m * nx * nx, m * nx * ny, m * nx * ny, 1 + m * ny * ny, -m * nx * d, -m * ny * d];
};
export const apply = ([a, b, c, d, e, f], [x, y]) => [a * x + c * y + e, b * x + d * y + f];
const times = (m, n) => {
  const o = apply(m, [n[4], n[5]]);
  return [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], ...o];
};
// Reversed, so that every outline still runs the same way round and overlapping layers add up
const reflect = (fold, pts) => pts.map((p) => apply(swing(fold, -1), p)).reverse();

const clip = (pts, side) => pts.flatMap((q, i) => {
  const p = pts[(i + pts.length - 1) % pts.length], a = side(p), b = side(q), t = a / (a - b);
  const cross = (a < -1e-9 && b > 1e-9) || (a > 1e-9 && b < -1e-9) ? [[p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]] : [];
  return b >= -1e-9 ? [...cross, q] : cross;
});

const area = (pts) => Math.abs(pts.reduce((sum, [x, y], i) => { const [u, v] = pts[(i + 1) % pts.length]; return sum + x * v - u * y; }, 0)) / 2;

export function foldUp(pattern) {
  const { sheet, folds, cuts } = pattern, n = folds.length;
  // Layers run from bottom to top. `color` tells whether the colored side is up,
  // and `map` takes a point on the open sheet to where it is now
  const layers = [[{ pts: sheet, color: true, map: [1, 0, 0, 1, 0, 0] }]], halves = [];
  folds.forEach((fold, i) => {
    const side = sideOf(fold), split = (s) => layers[i].map((l) => ({ ...l, pts: clip(l.pts, s) })).filter((l) => area(l.pts) > 0.01);
    const still = split(side), moving = split((p) => -side(p));
    halves.push({ still, moving });
    const over = moving.map((l) => ({ pts: reflect(fold, l.pts), color: !l.color, map: times(swing(fold, -1), l.map) })).reverse();
    layers.push([...still, ...over]);
  });
  // The cuts, as they lie at each stage: holes[k] are for the paper after k folds
  const holes = Array(n + 1);
  holes[n] = cuts.map((c, i) => ({ cut: i, pts: [...c.line, ...(c.close ?? [])] }));
  for (let k = n; k--;) holes[k] = [...holes[k + 1], ...holes[k + 1].map((h) => ({ ...h, pts: reflect(folds[k], h.pts) }))];
  // Where every crease ends up on the open sheet
  const creases = folds.flatMap((fold, i) => layers[i].flatMap((l) => {
    const line = clip(clip(l.pts, sideOf(fold)), (p) => 1e-6 - sideOf(fold)(p));
    // Skip layers that only touch the crease with an edge
    if (line.length < 2 || !halves[i].still.some((h) => h.map === l.map) || !halves[i].moving.some((h) => h.map === l.map)) return [];
    const back = invert(l.map), along = [...line].sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    return [[along[0], along.at(-1)].map((p) => apply(back, p))];
  }));
  return { pattern, layers, halves, holes, creases, toSheet: invert(layers[n].at(-1).map) };
}

const invert = ([a, b, c, d, e, f]) => {
  const det = a * d - b * c;
  return [d / det, -b / det, -c / det, a / det, (c * f - d * e) / det, (b * e - a * f) / det];
};

// The part of the plane that shows the paper after k folds
export function viewOf({ layers }, k, room = 1.3) {
  const all = layers[k].flatMap((l) => l.pts), [x, y] = [0, 1].map((i) => all.map((p) => p[i]));
  const [x0, x1, y0, y1] = [Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)];
  return { at: [(x0 + x1) / 2, (y0 + y1) / 2], size: Math.max(x1 - x0, y1 - y0) * room };
}
// The open flower fits a circle or square 150 mm across, whichever way the sheet was turned
export const FLOWER = { at: [0, 0], size: 190 };
export const between = (a, b, k) => ({ at: a.at.map((v, i) => v + (b.at[i] - v) * k), size: a.size + (b.size - a.size) * k });

const RED = '#c4291c', WHITE = '#fbeee6';
const mix = (hex, k) => `rgb(${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k)).join()})`;

// Draws the paper on a canvas. The view is the part of the plane to show: { at: [x, y], size }
export class Paper {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.spare = document.createElement('canvas');
    this.pen = this.spare.getContext('2d');
  }

  fit() {
    const { clientWidth: w, clientHeight: h } = this.canvas, dpr = Math.min(2, devicePixelRatio || 1);
    const W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (this.canvas.width !== W || this.canvas.height !== H) for (const c of [this.canvas, this.spare]) { c.width = W; c.height = H; }
  }

  // state: { stage, turn, done, marks, crease, line, waste }
  // stage is how many folds are made, turn (0 to 1) how far the next one has gone, done how many cuts are out
  draw(folded, view, state) {
    this.fit();
    const { ctx, canvas } = this, { stage, turn = 0, done = 0, marks = 0, crease = 0, line, waste } = state;
    const scale = Math.min(canvas.width, canvas.height) / view.size;
    this.base = [scale, 0, 0, -scale, canvas.width / 2 - view.at[0] * scale, canvas.height / 2 + view.at[1] * scale];
    this.px = scale;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const fold = folded.pattern.folds[stage], holes = (k) => folded.holes[k].filter((h) => h.cut < done);
    if (turn > 0 && fold) {
      const k = Math.cos(turn * Math.PI), { still, moving } = folded.halves[stage];
      this.put(still, holes(stage), null, 1, 0.25);
      const lift = Math.sin(turn * Math.PI);
      const flap = k >= 0 ? moving : [...moving].reverse().map((l) => ({ ...l, color: !l.color }));
      this.put(flap, holes(stage), swing(fold, k), 1 - 0.16 * lift, 0.25 + lift);
    } else this.put(folded.layers[stage], holes(stage), null, 1, 0.3);

    ctx.setTransform(...this.base);
    ctx.lineJoin = ctx.lineCap = 'round';
    if (crease && fold) {
      const a = (fold.dir * Math.PI) / 180, [dx, dy] = [Math.cos(a) * 200, Math.sin(a) * 200], [cx, cy] = fold.at;
      ctx.save();
      ctx.beginPath(); folded.layers[stage].forEach((l) => trace(ctx, l.pts)); ctx.clip('nonzero');
      ctx.globalAlpha = crease; ctx.setLineDash([4, 3]); ctx.lineCap = 'butt'; ctx.lineWidth = 0.9;
      ctx.strokeStyle = folded.layers[stage].at(-1).color ? '#ffe3d6' : '#b92f1b';
      ctx.beginPath(); ctx.moveTo(cx - dx, cy - dy); ctx.lineTo(cx + dx, cy + dy); ctx.stroke();
      ctx.restore();
    }
    if (marks) {
      // Pencil lines, with the waste shaded. Only on the paper itself
      ctx.save();
      ctx.beginPath(); folded.layers[stage].forEach((l) => trace(ctx, l.pts)); ctx.clip('nonzero');
      folded.pattern.cuts.forEach((c, i) => {
        if (i < done) return;
        const own = Math.min(1, Math.max(0, marks * folded.pattern.cuts.length - i));
        if (!own) return;
        ctx.beginPath(); trace(ctx, folded.holes.at(-1)[i].pts);
        ctx.globalAlpha = own * 0.2; ctx.fillStyle = '#14323a'; ctx.fill(); ctx.globalAlpha = 1;
        ctx.beginPath(); follow(ctx, along(c.line, own).pts); ctx.lineWidth = 0.55; ctx.strokeStyle = '#14323a'; ctx.stroke();
      });
      ctx.restore();
    }
    if (waste) {
      // The piece that falls away is the same shape as the hole it leaves
      const pen = this.pen, piece = folded.holes.at(-1)[waste.cut];
      this.clear();
      pen.save(); pen.setTransform(...this.base);
      pen.beginPath(); trace(pen, piece.pts); pen.clip();
      this.sheets(folded.layers.at(-1), 0.93);
      pen.restore();
      this.erase(folded.holes.at(-1).filter((h) => h.cut < waste.cut), null);
      const away = waste.k * view.size * 0.1;
      this.lay(0.5, [waste.dir[0] * away * scale, (-waste.dir[1] * away + waste.k * away * 0.8) * scale], 1 - waste.k);
    }
    if (line) {
      const { pts, tip, angle } = along(folded.pattern.cuts[line.cut].line, line.k);
      ctx.setTransform(...this.base);
      ctx.beginPath(); follow(ctx, pts); ctx.lineWidth = 0.9; ctx.strokeStyle = '#14323a'; ctx.stroke();
      ctx.translate(...tip); ctx.rotate(angle); scissors(ctx, view.size / 170, line.k);
    }
  }

  clear() { this.pen.setTransform(1, 0, 0, 1, 0, 0); this.pen.clearRect(0, 0, this.spare.width, this.spare.height); }

  sheets(layers, shade) {
    const { pen } = this;
    pen.lineJoin = 'round';
    for (const l of layers) {
      pen.beginPath(); trace(pen, l.pts);
      pen.fillStyle = mix(l.color ? RED : WHITE, shade); pen.fill();
      if (layers.length > 1) { pen.save(); pen.clip(); pen.lineWidth = 0.7; pen.strokeStyle = l.color ? '#8d1c12' : '#c9a493'; pen.stroke(); pen.restore(); }
    }
  }

  erase(holes, move) {
    const { pen } = this;
    pen.save(); pen.setTransform(...this.base); if (move) pen.transform(...move);
    pen.globalCompositeOperation = 'destination-out'; pen.lineWidth = Math.max(0.2, 1.3 / this.px);
    for (const h of holes) { pen.beginPath(); trace(pen, h.pts); pen.fill(); pen.stroke(); }
    pen.restore();
  }

  put(layers, holes, move, shade, height) {
    const { pen } = this;
    this.clear();
    pen.setTransform(...this.base); if (move) pen.transform(...move);
    this.sheets(layers, shade);
    this.erase(holes, move);
    this.lay(height, [0, 0], 1);
  }

  lay(height, [dx, dy], alpha) {
    const { ctx } = this;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = alpha;
    ctx.shadowColor = '#14323a59'; ctx.shadowBlur = this.px * (0.8 + 5 * height); ctx.shadowOffsetX = this.px * (0.4 + 2 * height); ctx.shadowOffsetY = this.px * (0.8 + 4 * height);
    ctx.drawImage(this.spare, dx, dy); ctx.restore();
  }
}

const follow = (c, pts) => pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
const trace = (c, pts) => { follow(c, pts); c.closePath(); };

// The first part of a line, where it ends and which way it points there
const along = (pts, k) => {
  const long = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let left = k * long.reduce((a, b) => a + b, 0);
  const out = [pts[0]];
  for (let i = 0; i < long.length; i++) {
    const [a, b] = [pts[i], pts[i + 1]], angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    if (left <= long[i] || i === long.length - 1) {
      const t = Math.min(1, left / long[i]), tip = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      return { pts: [...out, tip], tip, angle };
    }
    left -= long[i]; out.push(b);
  }
};

// Scissors with the blades at [0, 0], pointing along x
const scissors = (c, size, k) => {
  const open = 0.16 + 0.12 * Math.abs(Math.sin(k * 14));
  c.scale(size, size); c.lineCap = 'round'; c.lineJoin = 'round';
  for (const way of [1, -1]) {
    c.save(); c.translate(-9, 0); c.rotate(way * open);
    c.beginPath(); c.moveTo(13, 0); c.lineTo(0, way * -1.5); c.lineTo(-3, 0); c.lineTo(0, way * 1.1); c.closePath();
    c.fillStyle = '#e9f0f1'; c.strokeStyle = '#14323a'; c.lineWidth = 0.7; c.stroke(); c.fill();
    c.beginPath(); c.moveTo(-2, 0); c.lineTo(-7, way * -0.6); c.lineWidth = 2.4; c.strokeStyle = '#14323a'; c.stroke();
    c.beginPath(); c.ellipse(-12, way * -1.6, 5, 3.4, 0, 0, 7); c.lineWidth = 2; c.stroke();
    c.restore();
  }
  c.beginPath(); c.arc(-9, 0, 0.9, 0, 7); c.fillStyle = '#14323a'; c.fill();
};
