import { CONFIG, $, esc, fmt, mask, rng, fakeAddr, mountChrome, getState, strainOf } from './common.js';

mountChrome('Outbreak map');
const N = 160, C = N / 2, RAD = 72, INK = '#12121a';
const cv = $('#plate'), ctx = cv.getContext('2d');
let cells = [], grid = new Map(), filter = 'all', shown = 0, hover = null;

const FILTERS = [['all', 'All', INK], ['infected', 'Infected', '#7b3fe4'], ['immune', 'Immune', '#12b5c9'], ...CONFIG.strains.map((s) => [s.id, s.code, s.color])];
$('#filters').innerHTML = FILTERS.map(([id, l, c]) => `<button data-f="${id}" class="${id === 'all' ? 'on' : ''}">${id === 'all' ? '' : `<i class="swatch" style="--c:${c}"></i>`}${esc(l)}</button>`).join('');
$('#filters').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; filter = b.dataset.f; $('#filters').querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); };

function place(px, py, r) {
  for (let tries = 0; tries < 30; tries++) {
    const a = r() * Math.PI * 2, d = 1 + r() * r() * 7, x = Math.round(px + Math.cos(a) * d), y = Math.round(py + Math.sin(a) * d);
    if (Math.hypot(x - C, y - C) < RAD - 2 && !grid.has(x + ',' + y)) return [x, y];
  }
  return null;
}
function build(st) {
  cells = []; grid = new Map();
  const r = rng(7), add = (c) => { grid.set(c.x + ',' + c.y, c); cells.push(c); return c; };
  const host = add({ x: C, y: C, addr: 'HOST', parent: null, kids: 0, strain: 'qv0', state: 'host' });
  const live = CONFIG.strains.filter((s) => s.unlockMcap <= st.mcap);
  if (st.edges?.length) {           // live: real transfer graph
    const byAddr = new Map([['0x0000000000000000000000000000000000000000', host]]);
    for (const [from, to] of st.edges) {
      if (byAddr.has(to)) continue;
      const p = byAddr.get(from) || host, pos = place(p.x, p.y, r); if (!pos) continue;
      p.kids++; byAddr.set(to, add({ x: pos[0], y: pos[1], addr: to, parent: p, kids: 0, strain: 'qv0', state: 'infected' }));
    }
  } else {                          // demo: preferential-attachment colonies
    const total = Math.min(2600, st.infected);
    const seeds = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * 7 + r(), d = 18 + r() * 40, x = Math.round(C + Math.cos(a) * d), y = Math.round(C + Math.sin(a) * d);
      host.kids++; return add({ x, y, addr: fakeAddr(r), parent: host, kids: 0, strain: live[i % live.length].id, state: 'infected' }); });
    for (let i = 0; cells.length < total && i < total * 3; i++) {
      const p = r() < 0.5 ? seeds[(r() * seeds.length) | 0] : cells[1 + ((r() * (cells.length - 1)) | 0)];
      const pos = place(p.x, p.y, r); if (!pos) continue;
      p.kids++; add({ x: pos[0], y: pos[1], addr: fakeAddr(r), parent: p, kids: 0, strain: p.strain, state: r() < 0.015 ? 'immune' : 'infected' });
    }
  }
  // order cells by graph depth so the plate "grows"
  cells.forEach((c) => { let d = 0, p = c.parent; while (p) { d++; p = p.parent; } c.depth = d + Math.random(); });
  cells.sort((a, b) => a.depth - b.depth);
  $('#plate-label').textContent = `PLATE 01 · ${fmt(cells.length - 1)} CELLS`;
  const top = cells.filter((c) => c.state !== 'host').sort((a, b) => b.kids - a.kids).slice(0, 10);
  $('#colonies').innerHTML = top.map((c, i) => `<a class="c" href="check.html?address=${c.addr}"><span class="muted mono">${String(i + 1).padStart(2, '0')}</span><i class="swatch" style="--c:${strainOf(c.strain).color}"></i><span class="mono">${mask(c.addr)}</span><span>${fmt(c.kids)} entangled</span></a>`).join('');
}

function colorOf(c) {
  if (c.state === 'host') return INK;
  if (c.state === 'immune') return '#12b5c9';
  return strainOf(c.strain).color;
}
function visible(c) { return filter === 'all' || c.state === 'host' || (filter === 'infected' ? c.state === 'infected' : filter === 'immune' ? c.state === 'immune' : c.strain === filter); }

let t = 0;
function draw() {
  t++; shown = Math.min(cells.length, shown + Math.max(4, cells.length / 140));
  ctx.clearRect(0, 0, N, N);
  // dish
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const d = Math.hypot(x - C + 0.5, y - C + 0.5); if (d < RAD) { ctx.fillStyle = (x + y) % 2 ? '#fbfcf8' : '#f5f7f0'; ctx.fillRect(x, y, 1, 1); } else if (d < RAD + 3) { ctx.fillStyle = INK; ctx.fillRect(x, y, 1, 1); } }
  // halos
  for (let i = 0; i < shown; i++) { const c = cells[i]; if (!visible(c) || c.kids < 6) continue; ctx.fillStyle = colorOf(c) + '22'; const s = Math.min(9, 2 + c.kids / 4); ctx.fillRect(c.x - s, c.y - s, s * 2 + 1, s * 2 + 1); }
  for (let i = 0; i < shown; i++) {
    const c = cells[i]; if (!visible(c)) continue;
    ctx.fillStyle = colorOf(c);
    if (c.state === 'host') { const p = 3 + (t % 40 < 20 ? 1 : 0); ctx.fillRect(c.x - p, c.y - p, p * 2 + 1, p * 2 + 1); ctx.fillStyle = '#7b3fe4'; ctx.fillRect(c.x - 1, c.y - 1, 3, 3); continue; }
    ctx.globalAlpha = i > shown - 20 ? 0.5 : 1; ctx.fillRect(c.x, c.y, 1, 1);
    if (c.kids > 8) ctx.fillRect(c.x - 1, c.y - 1, 3, 3);
    ctx.globalAlpha = 1;
  }
  if (hover) { ctx.fillStyle = INK; ctx.fillRect(hover.x - 3, hover.y - 3, 7, 1); ctx.fillRect(hover.x - 3, hover.y + 3, 7, 1); ctx.fillRect(hover.x - 3, hover.y - 3, 1, 7); ctx.fillRect(hover.x + 3, hover.y - 3, 1, 7);
    if (hover.parent) { ctx.fillStyle = '#12b5c9'; const p = hover.parent; for (let k = 0; k <= 1; k += 0.05) ctx.fillRect(Math.round(hover.x + (p.x - hover.x) * k), Math.round(hover.y + (p.y - hover.y) * k), 1, 1); } }
  requestAnimationFrame(draw);
}

function pick(e) {
  const r = cv.getBoundingClientRect(), x = Math.floor(((e.clientX - r.left) / r.width) * N), y = Math.floor(((e.clientY - r.top) / r.height) * N);
  let best = null, bd = 9; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const c = grid.get(x + dx + ',' + (y + dy)); if (c && visible(c) && dx * dx + dy * dy < bd) { best = c; bd = dx * dx + dy * dy; } }
  return best;
}
cv.addEventListener('pointermove', (e) => {
  hover = pick(e); const tip = $('#tip');
  if (!hover) return tip.classList.add('hide');
  const s = strainOf(hover.strain);
  tip.innerHTML = hover.state === 'host' ? `<b>The host</b><br>$${esc(CONFIG.ticker)} pool · patient zero` : `<span class="mono">${mask(hover.addr)}</span><br><b style="color:${hover.state === 'immune' ? '#12b5c9' : s.color}">${hover.state === 'immune' ? 'IMMUNE' : s.code}</b> · ${fmt(hover.kids)} entangled<br><span style="opacity:.7">from ${hover.parent?.state === 'host' ? 'the pool' : mask(hover.parent?.addr)}</span>`;
  tip.style.left = e.clientX + 14 + 'px'; tip.style.top = e.clientY + 14 + 'px'; tip.classList.remove('hide');
});
cv.addEventListener('pointerleave', () => { hover = null; $('#tip').classList.add('hide'); });
cv.addEventListener('click', (e) => { const c = pick(e); if (c && c.state !== 'host') location.href = `check.html?address=${c.addr}`; });

getState(true).then((st) => { build(st); draw(); });
