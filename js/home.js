import { CONFIG, DEMO, $, $$, esc, fmt, money, ago, countTo, virusArt, sfx, burst, glitch, watchReveals, mountChrome, getState, feedText, ensureChain, toast, copy } from './common.js';

mountChrome('Home');
$$('.tk').forEach((e) => (e.textContent = CONFIG.ticker));
$('#burn-amt').textContent = fmt(CONFIG.cureBurnAmount);
$('#heal-h').textContent = CONFIG.healingHours;
$('#cure-img').src = virusArt('#9a9aa8', { mood: 'cured' });
$('#hero-add').onclick = (e) => { e.preventDefault(); ensureChain().then(() => toast('Robinhood Chain ready')).catch(() => toast('Request rejected', true)); };

/* ---------- vectors ---------- */
const VECTORS = [
  ['◉', 'Measure', 'Buy the coin and your wallet collapses into the infected state. You are patient zero of your own bag.'],
  ['⇌', 'Entangle', 'Send any amount to a friend. Sender and receiver are now entangled. The chain remembers the link forever.'],
  ['👁', 'Observe', 'Share your infection card. Every observer who checks the chart raises the global R0.'],
  ['⟿', 'Tunnel', 'New strains tunnel out of the host at mcap milestones, and carriers of the host are first in line.'],
];
$('#vectors').innerHTML = VECTORS.map(([i, h, p], k) => `<div class="card vec-card" data-reveal><div class="n">0${k + 1}</div><div class="vi">${i}</div><h3>${h}</h3><p>${p}</p></div>`).join('');

/* ---------- tokenomics ---------- */
const TOK = [['Liquidity pool', 85, '#7b3fe4'], ['Community / airdrop quests', 8, '#12b5c9'], ['CEX & marketing', 5, '#2fcf4f'], ['Dev (locked)', 2, '#e0384f']];
let off = 25, svg = '<circle cx="21" cy="21" r="15.9" fill="none" stroke="#12121a" stroke-width="7"/>';
for (const [, v, c] of TOK) { svg += `<circle cx="21" cy="21" r="15.9" fill="none" stroke="${c}" stroke-width="5" stroke-dasharray="${v} ${100 - v}" stroke-dashoffset="${off}"/>`; off -= v; }
svg += `<text x="21" y="22" text-anchor="middle" font-size="3.2" font-family="Press Start 2P">$${esc(CONFIG.ticker)}</text>`;
$('#donut').innerHTML = svg;
$('#tlist').innerHTML = TOK.map(([n, v, c]) => `<div><span><i class="swatch" style="--c:${c}"></i>&nbsp; ${n}</span><b>${v}%</b></div>`).join('');
$('#pills').innerHTML = [`Supply ${fmt(CONFIG.supply)}`, 'Tax 0 / 0', 'LP burned', 'Robinhood Chain · 4663', 'Gas: ETH'].map((t) => `<span class="tag">${t}</span>`).join('');
watchReveals();

/* ---------- hero: the host entangles a ring of wallets ---------- */
const logo = $('#hero-logo'); logo.src = virusArt();
const cv = $('#hero-cv'), ctx = cv.getContext('2d'), W = 220, C = W / 2;
const nodes = Array.from({ length: 16 }, (_, i) => {
  const a = (i / 16) * Math.PI * 2 + (i % 2) * 0.12, r = i % 2 ? 96 : 80;
  return { x: Math.round(C + Math.cos(a) * r), y: Math.round(C + Math.sin(a) * r), state: i % 7 === 3 ? 'cured' : 'clean', flash: 0 };
});
let packets = [], links = [], t = 0;
const launch = () => { const n = nodes[(Math.random() * nodes.length) | 0]; if (n.state === 'infected' && Math.random() < 0.7) return; packets.push({ n, k: 0 }); };
function frame() {
  t++; ctx.clearRect(0, 0, W, W);
  for (const n of nodes) { ctx.fillStyle = n.state === 'infected' ? '#b597f6' : '#dfe1ea'; for (let k = 0.36; k < 0.92; k += 0.05) ctx.fillRect(Math.round(C + (n.x - C) * k), Math.round(C + (n.y - C) * k), 1, 1); }
  // entanglement arcs between infected wallets
  links = links.filter((l) => (l.life -= 0.01) > 0);
  for (const l of links) { ctx.fillStyle = `rgba(18,181,201,${l.life})`; for (let k = 0; k <= 1; k += 0.04) { const x = l.a.x + (l.b.x - l.a.x) * k, y = l.a.y + (l.b.y - l.a.y) * k - Math.sin(k * Math.PI) * 18; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); } }
  if (t % 22 === 0) launch();
  if (t % 70 === 0) { const inf = nodes.filter((n) => n.state === 'infected'); if (inf.length > 1) links.push({ a: inf[(Math.random() * inf.length) | 0], b: inf[(Math.random() * inf.length) | 0], life: 1 }); }
  packets = packets.filter((p) => {
    p.k += 0.022;
    const k = 0.34 + p.k * 0.58, x = Math.round(C + (p.n.x - C) * k), y = Math.round(C + (p.n.y - C) * k);
    ctx.fillStyle = '#12121a'; ctx.fillRect(x - 2, y - 2, 4, 4); ctx.fillStyle = '#7b3fe4'; ctx.fillRect(x - 1, y - 1, 2, 2);
    if (p.k < 1) return true;
    if (p.n.state !== 'cured') p.n.state = 'infected'; p.n.flash = 10; return false;
  });
  for (const n of nodes) {
    const fill = n.state === 'infected' ? '#7b3fe4' : n.state === 'cured' ? '#12b5c9' : '#ffffff', s = n.flash-- > 0 ? 1 : 0;
    ctx.fillStyle = '#12121a'; ctx.fillRect(n.x - 6 - s, n.y - 5 - s, 12 + 2 * s, 10 + 2 * s);
    ctx.fillStyle = fill; ctx.fillRect(n.x - 4 - s, n.y - 3 - s, 8 + 2 * s, 6 + 2 * s);
  }
  if (nodes.every((n) => n.state !== 'clean')) nodes.forEach((n) => n.state !== 'cured' && Math.random() < 0.5 && (n.state = 'clean'));
  requestAnimationFrame(frame);
}
frame();
addEventListener('pointermove', (e) => {
  const r = cv.getBoundingClientRect(), dx = (e.clientX - (r.left + r.width / 2)) / innerWidth, dy = (e.clientY - (r.top + r.height / 2)) / innerHeight;
  logo.style.translate = `${Math.round(dx * 30)}px ${Math.round(dy * 30)}px`;
}, { passive: true });
logo.onclick = (e) => { burst(e.clientX, e.clientY, 40); glitch(logo); sfx('infect'); for (let i = 0; i < 6; i++) setTimeout(launch, i * 60); };

/* ---------- strains ---------- */
function strainCard(s, mcap) {
  const locked = s.unlockMcap > mcap, idx = CONFIG.strains.indexOf(s) + 1;
  const pct = Math.min(100, (mcap / Math.max(1, s.unlockMcap)) * 100);
  return `<div class="card strain-card ${locked ? 'locked' : ''}" style="--c:${s.color}" data-reveal>
    <div class="art"><span class="tag">${idx === 1 ? 'HOST' : 'VARIANT ' + (idx - 1)}</span><img src="${virusArt(locked ? '#9a9aa8' : s.color, { mood: locked ? 'lock' : 'eye' })}" alt=""></div>
    <div class="body">
      <div class="code">${locked ? `${idx}/${CONFIG.strains.length} · DORMANT` : `${esc(s.code)} · ${esc(s.role)}`}</div>
      <h3>${locked ? 'Unknown strain' : esc(s.name)}</h3>
      <p>${locked ? `Still incubating inside the host. Breaks out when $${esc(CONFIG.ticker)} hits ${money(s.unlockMcap)}.` : esc(s.desc)}</p>
      ${locked ? `<div class="unlock-bar"><div class="row spread"><span>🔒 Unlocks at <b>${money(s.unlockMcap)}</b></span><span>${pct.toFixed(0)}%</span></div><div class="bar" style="--c:${s.color}"><i style="width:${pct}%"></i></div></div>`
        : idx === 1 && !DEMO ? `<div class="row"><button class="btn sm ghost" data-copy="${esc(CONFIG.token)}">⧉ CA</button>${CONFIG.buyUrl ? `<a class="btn sm violet" href="${esc(CONFIG.buyUrl)}" target="_blank" rel="noopener">Buy $${esc(CONFIG.ticker)}</a>` : ''}</div>` : ''}
      <div class="foot-row"><span class="muted">${locked ? '$???' : '$' + esc(CONFIG.ticker)}</span><span>${locked ? 'sealed' : 'loose'}</span></div>
    </div></div>`;
}

let first = true;
async function load() {
  const st = await getState(true);
  countTo($('#s-mcap'), st.mcap, money);
  countTo($('#s-inf'), st.infected);
  countTo($('#s-r0'), st.r0, (n) => n.toFixed(2));
  countTo($('#s-cur'), st.cured);
  $('#s-block').textContent = '#' + fmt(st.lastBlock);
  countTo($('#s-tx'), st.transfers);
  const live = CONFIG.strains.filter((s) => s.unlockMcap <= st.mcap).length;
  $('#s-str').textContent = `${live}/${CONFIG.strains.length}`;
  $('#feed').innerHTML = st.feed.slice(0, 14).map((e) => `<div class="feed-row"><span class="t">${ago(e.ts).replace(' ago', '')}</span><span>${feedText(e)}</span></div>`).join('');
  if (first) {
    $('#strain-grid').innerHTML = CONFIG.strains.map((s) => strainCard(s, st.mcap)).join('');
    $$('[data-copy]').forEach((b) => (b.onclick = () => copy(b.dataset.copy, 'Contract copied')));
    watchReveals(); first = false;
  }
  const n = CONFIG.strains.find((s) => s.unlockMcap > st.mcap);
  $('#next').innerHTML = n ? `<span class="tag solid" style="--c:${n.color}">🔒 NEXT</span>
    <div><div class="row spread" style="margin-bottom:8px"><b>${esc(n.code)} breaks out at ${money(n.unlockMcap)}</b><span class="muted">${money(n.unlockMcap - st.mcap)} to go</span></div>
    <div class="bar" style="--c:${n.color}"><i style="width:${Math.min(100, (st.mcap / n.unlockMcap) * 100)}%"></i></div></div>
    <a class="btn ghost sm" href="map.html">Outbreak map</a>` : `<span class="tag solid">ALL OUT</span><b>Every strain is loose.</b><a class="btn ghost sm" href="map.html">Outbreak map</a>`;
}
load().catch(console.error);
setInterval(() => load().catch(() => {}), 10000);
