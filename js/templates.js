// Lays every flat part out on sheets that fit both A4 and US Letter
const W = 195, H = 258, GAP = 5, HEAD = 14;

const flatOf = (p) => p.flat ?? p;
const bounds = (pts) => {
  const x = pts.map((p) => p[0]), y = pts.map((p) => p[1]);
  return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)];
};

export function sheetsFor(craft) {
  const counts = {};
  for (const name of Object.values(craft.uses)) counts[name] = (counts[name] ?? 0) + 1;
  const pieces = [];
  for (const [name, n] of Object.entries(counts)) {
    const part = craft.parts[name];
    if (!part.outline && !part.flat || part.wood) continue;
    const flat = flatOf(part), [x0, y0, x1, y1] = bounds(flat.outline);
    const w = x1 - x0, h = y1 - y0;
    for (let i = 1; i <= n; i++) pieces.push({ part, flat, x0, y0, w, h, label: n > 1 && w >= 25 ? `${part.name} ${i} of ${n}` : part.name });
  }
  const sheets = [];
  for (const paper of [false, true]) {
    const list = pieces.filter((p) => !!p.part.paper === paper);
    const open = [];
    // Tallest first, in rows. Each row holds pieces no taller than its first one
    for (const p of list) {
      // Turn parts that are too wide, or so tall that they would waste a sheet
      p.turned = p.w > W || (p.h > p.w && p.h > H / 2 && p.h <= W);
      [p.tw, p.th] = p.turned ? [p.h, p.w] : [p.w, p.h];
    }
    list.sort((a, b) => b.th - a.th || b.tw - a.tw);
    for (const p of list) {
      let done = false;
      for (const s of open) {
        for (const r of s.rows) if (p.th <= r.h && r.x + p.tw <= W) { p.x = r.x; p.y = r.y; r.x += p.tw + GAP; done = true; break; }
        if (!done && s.y + p.th <= H) { s.rows.push({ y: s.y, h: p.th, x: p.tw + GAP }); p.x = 0; p.y = s.y; s.y += p.th + GAP; done = true; }
        if (done) { s.pieces.push(p); break; }
      }
      if (!done) {
        p.x = 0; p.y = HEAD;
        open.push({ paper, pieces: [p], y: HEAD + p.th + GAP, rows: [{ y: HEAD, h: p.th, x: p.tw + GAP }] });
      }
    }
    sheets.push(...open);
  }
  return sheets;
}

const path = (pts) => 'M' + pts.map(([x, y]) => `${x.toFixed(2)} ${(-y).toFixed(2)}`).join('L') + 'Z';

export function sheetSVG(craft, sheet, i, total) {
  const draw = (p) => {
    const f = p.flat, d = [f.outline, ...(f.holes ?? [])].map(path).join('');
    // SVG's y axis points down, so the outline is flipped, then turned if that packs better
    const put = p.turned
      ? `translate(${p.x} ${p.y}) rotate(90) translate(${-p.x0} ${p.y0})`
      : `translate(${p.x - p.x0} ${p.y + p.y0 + p.h})`;
    const ink = p.part.plain ? '#fff' : p.part.color;
    const dark = !p.part.plain && ['#a8322a', '#d3402b', '#234f6b', '#3f7f9d', '#c2452f'].includes(ink);
    const small = Math.min(p.w, p.h) < 45;
    const tiny = p.w < 25, spot = f.label, lx = spot ? spot[0] : p.x0 + p.w / 2;
    let ly = spot ? spot[1] : p.y0 + (p.h > 60 ? 9 : p.h / 2);
    // Keep the name clear of a hole in the middle, and under a part too small to hold it
    if (spot) ly = spot[1] - 1;
    else if (tiny) ly = p.y0 - 3.5;
    else if ((f.holes ?? []).some((h) => { const [a, b, c, d] = bounds(h); return Math.abs((a + c) / 2 - lx) < 20 && Math.abs((b + d) / 2 - ly) < 5; })) ly += p.h * 0.2;
    const size = small ? 2.6 : 3.6;
    return `<g transform="${put}"><path d="${d}" fill="${ink}" fill-rule="evenodd"/>
      ${(f.decals ?? []).map((q) => `<path d="${[q.outline, ...(q.holes ?? [])].map(path).join('')}" fill="${q.color}" fill-rule="evenodd"/>`).join('')}
      <path d="${d}" fill="none" stroke="#111" stroke-width=".3"/>
      ${(f.folds ?? []).map(([a, b]) => `<line x1="${a[0]}" y1="${-a[1]}" x2="${b[0]}" y2="${-b[1]}" stroke="#111" stroke-width=".3" stroke-dasharray="2.5 1.5"/>`).join('')}
      ${p.part.paper ? '' : `<text x="${lx}" y="${-ly}" font-size="${size}" text-anchor="middle" fill="${dark && !tiny ? '#fff' : '#111'}">${p.label}</text>`}</g>`;
  };
  return `<svg class="sheet" viewBox="0 0 ${W} ${H}" role="img" aria-label="Template sheet ${i + 1} of ${total}">
    <text x="0" y="4.5" font-size="4">${craft.title} ${craft.zh}, sheet ${i + 1} of ${total}. ${sheet.paper ? 'Print on or glue to thin card.' : 'Glue to 3 mm cardboard.'}</text>
    <path d="M${W - 50} 3v4M${W - 50} 5h50M${W} 3v4" stroke="#111" stroke-width=".3" fill="none"/>
    <text x="${W - 25}" y="10.5" font-size="3" text-anchor="middle">This line must measure 50 mm</text>
    ${sheet.pieces.map(draw).join('')}</svg>`;
}
