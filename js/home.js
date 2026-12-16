import { CONFIG, DEMO, $, $$, esc, fmt, money, ago, countTo, quantumArt, sfx, burst, glitch, watchReveals, mountChrome, getState, feedText, ensureChain, toast, copy } from './common.js';

mountChrome('Home');
$$('.tk').forEach((e) => (e.textContent = CONFIG.ticker));
$('#agent-img').src = quantumArt('#7b3fe4', { mood: 'agent' });
$('#hero-add').onclick = (e) => { e.preventDefault(); ensureChain().then(() => toast('Robinhood Chain ready')).catch(() => toast('Request rejected', true)); };

/* ---------- principles ---------- */
const PRINCIPLES = [
  ['α|0⟩+β|1⟩', 'Superposition', 'A qubit holds a blend of 0 and 1 at the same time. Until you look, your wallet is both in and out.'],
  ['|Φ⁺⟩', 'Entanglement', 'Two qubits share one state. Measure one and you instantly know the other. Every transfer links two wallets for good.'],
  ['⟿', 'Tunneling', 'Particles pass through walls they could never climb. New eras tunnel out at market cap milestones.'],
  ['👁', 'Measurement', 'Observing a qubit collapses it to a single answer. Check a wallet and it collapses to |0⟩ or |1⟩.'],
];
$('#principle-grid').innerHTML = PRINCIPLES.map(([i, h, p], k) => `<div class="card vec-card" data-reveal><div class="n">0${k + 1}</div><div class="vi" style="width:auto;min-width:48px;padding:0 10px;font:700 17px var(--mono)">${i}</div><h3>${h}</h3><p>${p}</p></div>`).join('');

/* ---------- tokenomics ---------- */
const TOK = [['Liquidity pool', 85, '#7b3fe4'], ['Community quests', 8, '#12b5c9'], ['CEX & marketing', 5, '#2fcf4f'], ['Dev (locked)', 2, '#e0384f']];
let off = 25, svg = '<circle cx="21" cy="21" r="15.9" fill="none" stroke="#12121a" stroke-width="7"/>';
for (const [, v, c] of TOK) { svg += `<circle cx="21" cy="21" r="15.9" fill="none" stroke="${c}" stroke-width="5" stroke-dasharray="${v} ${100 - v}" stroke-dashoffset="${off}"/>`; off -= v; }
svg += `<text x="21" y="22" text-anchor="middle" font-size="3.2" font-family="Press Start 2P">$${esc(CONFIG.ticker)}</text>`;
$('#donut').innerHTML = svg;
$('#tlist').innerHTML = TOK.map(([n, v, c]) => `<div><span><i class="swatch" style="--c:${c}"></i>&nbsp; ${n}</span><b>${v}%</b></div>`).join('');
$('#pills').innerHTML = [`Supply ${fmt(CONFIG.supply)}`, 'Tax 0 / 0', 'LP burned', 'Robinhood Chain · 4663', 'Gas: ETH'].map((t) => `<span class="tag">${t}</span>`).join('');
watchReveals();

/* ---------- hero: qubits flicker in superposition, photons measure them ---------- */
const logo = $('#hero-logo'); logo.src = quantumArt();
const cv = $('#hero-cv'), ctx = cv.getContext('2d'), W = 220, C = W / 2;
const nodes = Array.from({ length: 16 }, (_, i) => {
  const a = (i / 16) * Math.PI * 2 + (i % 2) * 0.12, r = i % 2 ? 96 : 80;
  return { x: Math.round(C + Math.cos(a) * r), y: Math.round(C + Math.sin(a) * r), state: 'super', flash: 0, life: 0 };
});
let photons = [], links = [], t = 0;
const fire = () => { const n = nodes[(Math.random() * nodes.length) | 0]; if (n.state !== 'super') return; photons.push({ n, k: 0 }); };
function frame() {
  t++; ctx.clearRect(0, 0, W, W);
  for (const n of nodes) { ctx.fillStyle = n.state === 'one' ? '#b597f6' : '#dfe1ea'; for (let k = 0.36; k < 0.92; k += 0.05) ctx.fillRect(Math.round(C + (n.x - C) * k), Math.round(C + (n.y - C) * k), 1, 1); }
  links = links.filter((l) => (l.life -= 0.01) > 0);
  for (const l of links) { ctx.fillStyle = `rgba(18,181,201,${l.life})`; for (let k = 0; k <= 1; k += 0.04) { const x = l.a.x + (l.b.x - l.a.x) * k, y = l.a.y + (l.b.y - l.a.y) * k - Math.sin(k * Math.PI) * 18; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); } }
  if (t % 20 === 0) fire();
  if (t % 60 === 0) { const ones = nodes.filter((n) => n.state === 'one'); if (ones.length > 1) links.push({ a: ones[(Math.random() * ones.length) | 0], b: ones[(Math.random() * ones.length) | 0], life: 1 }); }
  photons = photons.filter((p) => {
    p.k += 0.024;
    const k = 0.34 + p.k * 0.58, x = Math.round(C + (p.n.x - C) * k), y = Math.round(C + (p.n.y - C) * k);
    ctx.fillStyle = '#12121a'; ctx.fillRect(x - 2, y - 2, 4, 4); ctx.fillStyle = '#d6f25a'; ctx.fillRect(x - 1, y - 1, 2, 2);
    if (p.k < 1) return true;
    p.n.state = Math.random() < 0.65 ? 'one' : 'zero'; p.n.flash = 10; p.n.life = 260 + Math.random() * 200; return false;
  });
  for (const n of nodes) {
    if (n.state !== 'super' && --n.life <= 0) n.state = 'super';
    const sup = n.state === 'super', fill = sup ? ((t + n.x) % 30 < 15 ? '#ffffff' : '#e6dcfd') : n.state === 'one' ? '#7b3fe4' : '#ffffff', s = n.flash-- > 0 ? 1 : 0;
    ctx.fillStyle = '#12121a'; ctx.fillRect(n.x - 6 - s, n.y - 5 - s, 12 + 2 * s, 10 + 2 * s);
    ctx.fillStyle = fill; ctx.fillRect(n.x - 4 - s, n.y - 3 - s, 8 + 2 * s, 6 + 2 * s);
    ctx.fillStyle = '#12121a';
    if (n.state === 'one') ctx.fillRect(n.x, n.y - 2, 1, 4);
    if (n.state === 'zero') { ctx.fillRect(n.x - 1, n.y - 2, 3, 1); ctx.fillRect(n.x - 1, n.y + 1, 3, 1); ctx.fillRect(n.x - 1, n.y - 2, 1, 4); ctx.fillRect(n.x + 1, n.y - 2, 1, 4); }
  }
  requestAnimationFrame(frame);
}
frame();
addEventListener('pointermove', (e) => {
  const r = cv.getBoundingClientRect(), dx = (e.clientX - (r.left + r.width / 2)) / innerWidth, dy = (e.clientY - (r.top + r.height / 2)) / innerHeight;
  logo.style.translate = `${Math.round(dx * 30)}px ${Math.round(dy * 30)}px`;
}, { passive: true });
logo.onclick = (e) => { burst(e.clientX, e.clientY, 40); glitch(logo); sfx('measure'); for (let i = 0; i < 8; i++) setTimeout(fire, i * 50); };

/* ---------- eras ---------- */
function eraCard(s, mcap) {
  const locked = s.unlockMcap > mcap, idx = CONFIG.eras.indexOf(s) + 1;
  const pct = Math.min(100, (mcap / Math.max(1, s.unlockMcap)) * 100);
  return `<div class="card strain-card ${locked ? 'locked' : ''}" style="--c:${s.color}" data-reveal>
    <div class="art"><span class="tag">${esc(s.role.toUpperCase())}</span><img src="${quantumArt(locked ? '#9a9aa8' : s.color, { mood: locked ? 'lock' : 'core' })}" alt=""></div>
    <div class="body">
      <div class="code">${esc(s.code)} · ${locked ? 'SEALED' : 'ONLINE'}</div>
      <h3>${esc(s.name)}</h3>
      <p>${esc(s.desc)}</p>
      <div class="row" style="gap:6px">${s.unlocks.map((u) => `<span class="tag" style="font-size:11px">${esc(u)}</span>`).join('')}</div>
      ${locked ? `<div class="unlock-bar"><div class="row spread"><span>🔒 Unlocks at <b>${money(s.unlockMcap)}</b></span><span>${pct.toFixed(0)}%</span></div><div class="bar" style="--c:${s.color}"><i style="width:${pct}%"></i></div></div>`
        : idx === 1 && !DEMO ? `<div class="row"><button class="btn sm ghost" data-copy="${esc(CONFIG.token)}">⧉ CA</button>${CONFIG.buyUrl ? `<a class="btn sm violet" href="${esc(CONFIG.buyUrl)}" target="_blank" rel="noopener">Buy $${esc(CONFIG.ticker)}</a>` : ''}</div>` : ''}
      <div class="foot-row"><span class="muted">${idx}/${CONFIG.eras.length}</span><span>${locked ? 'sealed' : 'live'}</span></div>
    </div></div>`;
}

let first = true;
async function load() {
  const st = await getState(true);
  countTo($('#s-mcap'), st.mcap, money);
  countTo($('#s-qb'), st.qubits);
  countTo($('#s-ent'), st.entanglements);
  $('#s-block').textContent = '#' + fmt(st.lastBlock);
  countTo($('#s-links'), st.avgLinks, (n) => n.toFixed(2));
  countTo($('#s-dec'), st.decohered);
  $('#s-era').textContent = `${CONFIG.eras.filter((s) => s.unlockMcap <= st.mcap).length}/${CONFIG.eras.length}`;
  $('#feed').innerHTML = st.feed.slice(0, 14).map((e) => `<div class="feed-row"><span class="t">${ago(e.ts).replace(' ago', '')}</span><span>${feedText(e)}</span></div>`).join('');
  if (first) {
    $('#era-grid').innerHTML = CONFIG.eras.map((s) => eraCard(s, st.mcap)).join('');
    $$('[data-copy]').forEach((b) => (b.onclick = () => copy(b.dataset.copy, 'Contract copied')));
    watchReveals(); first = false;
  }
  const n = CONFIG.eras.find((s) => s.unlockMcap > st.mcap);
  $('#next').innerHTML = n ? `<span class="tag solid" style="--c:${n.color}">🔒 NEXT</span>
    <div><div class="row spread" style="margin-bottom:8px"><b>${esc(n.code)} ${esc(n.name)} unlocks at ${money(n.unlockMcap)}</b><span class="muted">${money(n.unlockMcap - st.mcap)} to go</span></div>
    <div class="bar" style="--c:${n.color}"><i style="width:${Math.min(100, (st.mcap / n.unlockMcap) * 100)}%"></i></div></div>
    <a class="btn ghost sm" href="agent.html">Ask Q-Agent</a>` : `<span class="tag solid">ALL ONLINE</span><b>Quantum advantage reached.</b><a class="btn ghost sm" href="agent.html">Ask Q-Agent</a>`;
}
load().catch(console.error);
setInterval(() => load().catch(() => {}), 10000);
