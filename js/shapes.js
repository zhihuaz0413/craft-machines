// 2D outlines as lists of [x, y] points in millimetres.
// The 3D models and the printable templates are both drawn from these.

export const circle = (r, [cx, cy] = [0, 0], n = 56) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });

const arc = (cx, cy, r, from, to, n = 12) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });

export const rect = (w, h, [cx, cy] = [0, 0], corner = 0) => {
  const x = w / 2, y = h / 2;
  if (!corner) return [[cx - x, cy - y], [cx + x, cy - y], [cx + x, cy + y], [cx - x, cy + y]];
  const r = corner;
  return [
    ...arc(cx + x - r, cy - y + r, r, -90, 0),
    ...arc(cx + x - r, cy + y - r, r, 0, 90),
    ...arc(cx - x + r, cy + y - r, r, 90, 180),
    ...arc(cx - x + r, cy - y + r, r, 180, 270),
  ];
};

// A straight bar with round ends
export const slot = ([ax, ay], [bx, by], width) => {
  const d = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
  return [...arc(bx, by, width / 2, d - 90, d + 90, 20), ...arc(ax, ay, width / 2, d + 90, d + 270, 20)];
};

// A smooth curve through every point
export const spline = (p, n = 12) => {
  const out = [p[0]];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] ?? p[i], b = p[i], c = p[i + 1], d = p[i + 2] ?? c;
    for (let k = 1; k <= n; k++) {
      const t = k / n;
      out.push([0, 1].map((j) =>
        0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
          (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)));
    }
  }
  return out;
};

export const turn = (pts, deg) => {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return pts.map(([x, y]) => [x * c - y * s, x * s + y * c]);
};
export const move = (pts, dx, dy) => pts.map(([x, y]) => [x + dx, y + dy]);
export const flipX = (pts) => pts.map(([x, y]) => [-x, y]);
export { arc };

// Keep the part of an outline where side * y >= limit
export const clipY = (pts, side, limit) => {
  const out = [], inside = ([, y]) => side * y >= limit;
  pts.forEach((b, i) => {
    const a = pts[(i + pts.length - 1) % pts.length];
    if (inside(a) !== inside(b)) {
      const t = (side * limit - a[1]) / (b[1] - a[1]);
      out.push([a[0] + (b[0] - a[0]) * t, side * limit]);
    }
    if (inside(b)) out.push(b);
  });
  return out;
};

// A mounting point: where it is, which way it faces (z) and which way is across (x)
export const frame = (origin = [0, 0, 0], z = [0, 0, 1], x = [1, 0, 0]) => ({ origin, z, x });

// Round a polygon's corners. r is one radius, or one for each corner
export const round = (pts, r) =>
  pts.flatMap((p, i) => {
    const size = Array.isArray(r) ? r[i] : r, n = pts.length;
    const away = (q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / d, (q[1] - p[1]) / d, d]; };
    const a = away(pts[(i + n - 1) % n]), b = away(pts[(i + 1) % n]);
    const half = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]))) / 2;
    const back = Math.min(size / Math.tan(half), a[2] * 0.49, b[2] * 0.49);
    const from = [p[0] + a[0] * back, p[1] + a[1] * back], to = [p[0] + b[0] * back, p[1] + b[1] * back];
    const rad = back * Math.tan(half), m = Math.hypot(a[0] + b[0], a[1] + b[1]);
    const c = [p[0] + ((a[0] + b[0]) / m) * (rad / Math.sin(half)), p[1] + ((a[1] + b[1]) / m) * (rad / Math.sin(half))];
    const s = Math.atan2(from[1] - c[1], from[0] - c[0]);
    let turnBy = Math.atan2(to[1] - c[1], to[0] - c[0]) - s;
    turnBy -= Math.round(turnBy / (2 * Math.PI)) * 2 * Math.PI;
    return Array.from({ length: 9 }, (_, k) => [c[0] + rad * Math.cos(s + (turnBy * k) / 8), c[1] + rad * Math.sin(s + (turnBy * k) / 8)]);
  });

// The part of an outline that lies inside a convex shape, drawn counterclockwise
export const inside = (pts, convex) =>
  convex.reduce((poly, a, i) => {
    const b = convex[(i + 1) % convex.length];
    const side = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    return poly.flatMap((q, k) => {
      const p = poly[(k + poly.length - 1) % poly.length], sp = side(p), sq = side(q);
      const cross = sp >= 0 !== sq >= 0 ? [[p[0] + ((q[0] - p[0]) * sp) / (sp - sq), p[1] + ((q[1] - p[1]) * sp) / (sp - sq)]] : [];
      return sq >= 0 ? [...cross, q] : cross;
    });
  }, pts);

// A line drawn with a brush of the given width, as one bar for each straight piece
export const strokes = (pts, width) =>
  pts.slice(1).map((b, i) => {
    const a = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy), nx = (-dy / d) * (width / 2), ny = (dx / d) * (width / 2);
    return [[a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]];
  });
