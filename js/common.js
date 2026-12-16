import { CONFIG } from './config.js';
export { CONFIG };

/* =================== utils =================== */
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmt = (n) => Math.round(n).toLocaleString('en-US');
export const money = (n) => n >= 1e9 ? `$${(n / 1e9).toFixed(2)}B` : n >= 1e6 ? `$${(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `$${(n / 1e3).toFixed(1)}K` : `$${Math.round(n)}`;
export const mask = (a) => a ? `${a.slice(0, 6)}…${a.slice(-4)}` : '—';
export const ago = (ts) => { const s = Math.max(1, Math.round((Date.now() - ts) / 1000)); return s < 60 ? `${s}s ago` : s < 3600 ? `${Math.round(s / 60)}m ago` : s < 86400 ? `${Math.round(s / 3600)}h ago` : `${Math.round(s / 86400)}d ago`; };
export const isAddr = (a) => /^0x[0-9a-fA-F]{40}$/.test(a || '');
export const DEMO = !isAddr(CONFIG.token);
export const strainOf = (id) => CONFIG.strains.find((s) => s.id === id) || CONFIG.strains[0];
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// deterministic RNG (so demo data looks consistent between reloads)
export function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const hashStr = (str) => { let h = 2166136261; for (const c of String(str)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
export const fakeAddr = (r) => '0x' + Array.from({ length: 40 }, () => '0123456789abcdef'[(r() * 16) | 0]).join('');

export function countTo(el, to, f = fmt) {
  const from = +el.dataset.v || 0; el.dataset.v = to;
  const t0 = performance.now(), D = 700;
  const step = (t) => { const k = Math.min(1, (t - t0) / D); el.textContent = f(from + (to - from) * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

export function toast(msg, bad = false) {
  $$('.toast').forEach((t) => t.remove());
  const t = document.createElement('div'); t.className = 'toast' + (bad ? ' bad' : ''); t.textContent = msg;
  document.body.append(t); setTimeout(() => t.remove(), 2600);
}
export function copy(text, label = 'Copied') { navigator.clipboard?.writeText(text).then(() => toast(label)); }

/* =================== pixel art =================== */
const hex2rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgb2hex = (r) => '#' + r.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const shade = (h, k) => rgb2hex(hex2rgb(h).map((v) => (k > 0 ? v + (255 - v) * k : v * (1 + k))));

const artCache = new Map();
/** Original pixel-art "quantum virus": spiked capsid, an observer eye, and an electron orbit. */
export function virusArt(color = CONFIG.strains[0].color, { eye = true, orbit = true, mood = 'eye' } = {}) {
  const key = color + eye + orbit + mood; if (artCache.has(key)) return artCache.get(key);
  const N = 40, C = 19.5, R = 9.2, INK = '#12121a';
  const g = Array.from({ length: N }, () => Array(N).fill(null));
  const set = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < N && y < N) g[y][x] = c; };
  const light = shade(color, 0.45), dark = shade(color, -0.35), tip = shade(color, 0.7);
  // spikes
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.2;
    for (let r = R; r < R + 5; r += 0.5) set(C + Math.cos(a) * r, C + Math.sin(a) * r, dark);
    const tx = C + Math.cos(a) * (R + 6), ty = C + Math.sin(a) * (R + 6);
    for (let dy = -1.5; dy <= 1.5; dy++) for (let dx = -1.5; dx <= 1.5; dx++) if (dx * dx + dy * dy <= 2.6) set(tx + dx, ty + dy, tip);
  }
  // capsid with shading
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const d = Math.hypot(x - C, y - C); if (d > R) continue;
    const hl = Math.hypot(x - (C - 3.5), y - (C - 3.5));
    g[y][x] = hl < 3 ? tip : hl < 6 ? light : d > R - 2 && x + y > 2 * C ? dark : color;
    if (((x * 7 + y * 13) % 17 === 0) && d < R - 2 && hl > 4) g[y][x] = dark; // spots
  }
  // orbit (behind part skipped where body is)
  const orb = [];
  if (orbit) for (let t = 0; t < Math.PI * 2; t += 0.035) {
    const ex = Math.cos(t) * 18, ey = Math.sin(t) * 5.5, r = -0.45;
    const x = C + ex * Math.cos(r) - ey * Math.sin(r), y = C + ex * Math.sin(r) + ey * Math.cos(r);
    const behind = Math.sin(t) < 0 && Math.hypot(x - C, y - C) < R + 0.5;
    if (!behind) orb.push([x, y]);
  }
  // outline pass
  const out = g.map((row) => row.slice());
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!g[y][x]) {
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g[y + dy]?.[x + dx] && g[y + dy][x + dx] !== INK)) out[y][x] = INK;
  }
  orb.forEach(([x, y]) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < N && y < N) out[y][x] = '#12b5c9'; });
  if (orbit) { const ex = Math.round(C + 17.5 * Math.cos(-0.45)), ey = Math.round(C + 17.5 * Math.sin(-0.45)); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) out[ey + dy] && (out[ey + dy][ex + dx] = Math.abs(dx) + Math.abs(dy) === 2 ? INK : '#d6f25a'); }
  // observer eye / lock
  const cx = Math.round(C), cy = Math.round(C) + 1;
  if (mood === 'eye' && eye) {
    const EYE = ['..#####..', '.#WWWWW#.', '#WWW##WW#', '#WWW##WW#', '.#WWWWW#.', '..#####..'];
    EYE.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') out[cy - 3 + y][cx - 4 + x] = ch === '#' ? INK : '#ffffff'; }));
  }
  if (mood === 'lock') { for (let y = -1; y <= 3; y++) for (let x = -3; x <= 3; x++) out[cy + y][cx + x] = INK; for (let y = -4; y <= -2; y++) { out[cy + y][cx - 2] = INK; out[cy + y][cx + 2] = INK; } out[cy - 4][cx - 1] = out[cy - 4][cx] = out[cy - 4][cx + 1] = INK; out[cy + 1][cx] = '#ffffff'; }
  if (mood === 'cured') { for (let i = -3; i <= 3; i++) { out[cy][cx + i] = '#ffffff'; out[cy + i][cx] = '#ffffff'; } }
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const ctx = cv.getContext('2d');
  out.forEach((row, y) => row.forEach((c, x) => { if (c) { ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1); } }));
  const url = cv.toDataURL(); artCache.set(key, url); return url;
}

/* =================== fx =================== */
let muted = localStorage.qMute !== '0';
let actx;
export function sfx(kind = 'infect') {
  if (muted) return;
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
    o.type = 'square'; o.connect(g); g.connect(actx.destination);
    const seq = { infect: [220, 330, 495], cure: [660, 880, 1320], click: [440], fail: [200, 120] }[kind] || [440];
    seq.forEach((f, i) => o.frequency.setValueAtTime(f, t + i * 0.07));
    g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + seq.length * 0.07 + 0.1);
    o.start(t); o.stop(t + seq.length * 0.07 + 0.12);
  } catch {}
}
export function burst(x, y, n = 30, colors = ['#7b3fe4', '#12b5c9', '#2fcf4f', '#12121a']) {
  const cv = document.createElement('canvas'); cv.className = 'fx'; cv.width = innerWidth; cv.height = innerHeight; document.body.append(cv);
  const ctx = cv.getContext('2d');
  const P = Array.from({ length: n }, () => { const a = Math.random() * 7, v = 2 + Math.random() * 6; return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, s: 3 + ((Math.random() * 4) | 0), c: colors[(Math.random() * colors.length) | 0], l: 1 }; });
  (function f() { ctx.clearRect(0, 0, cv.width, cv.height); let alive = 0;
    for (const p of P) { if ((p.l -= 0.022) <= 0) continue; alive++; p.x += p.vx; p.y += p.vy; p.vy += 0.25; ctx.globalAlpha = p.l; ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s); }
    alive ? requestAnimationFrame(f) : cv.remove(); })();
}
export function glitch(el) { el.classList.remove('glitching'); void el.offsetWidth; el.classList.add('glitching'); setTimeout(() => el.classList.remove('glitching'), 450); }
export function watchReveals() {
  const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add('in'), io.unobserve(e.target))), { threshold: 0.1 });
  $$('[data-reveal]:not(.in)').forEach((el) => io.observe(el));
}

/* =================== chain =================== */
export async function rpc(method, params = []) {
  const r = await fetch(CONFIG.chain.rpc, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
  const j = await r.json(); if (j.error) throw new Error(j.error.message); return j.result;
}
const pad = (h) => h.replace(/^0x/, '').padStart(64, '0');
const TRANSFER = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
const ZERO = '0x0000000000000000000000000000000000000000';
export const toUnits = (n) => '0x' + (BigInt(Math.floor(n)) * 10n ** BigInt(CONFIG.decimals)).toString(16);
export const fromUnits = (hex) => Number(BigInt(hex || '0x0') / 10n ** BigInt(Math.max(0, CONFIG.decimals - 4))) / 1e4;

export async function balanceOf(addr) {
  if (DEMO) { const r = rng(hashStr(addr.toLowerCase())); return r() < 0.62 ? Math.round(r() * 2_000_000) : 0; }
  return fromUnits(await rpc('eth_call', [{ to: CONFIG.token, data: '0x70a08231' + pad(addr) }, 'latest']));
}

/* =================== data layer =================== */
// Returns { mcap, infected, r0, cured, transfers, lastBlock, feed:[{type,wallet,from,strain,ts,amount}], edges:[[from,to]] }
const T0 = Date.UTC(2026, 11, 1);
let cache = null, cacheAt = 0;

function demoState() {
  const now = Date.now(), minutes = (now - T0) / 60000;
  const infected = Math.round(1800 + minutes * 0.9 + Math.sin(minutes / 30) * 40);
  const mcap = 42_000 + minutes * 4.1 + Math.sin(minutes / 7) * 2500;
  const cured = Math.round(infected * 0.012);
  const r = rng(Math.floor(now / 4000));
  const live = CONFIG.strains.filter((s) => s.unlockMcap <= mcap);
  const feed = Array.from({ length: 16 }, (_, i) => {
    const roll = r(), wallet = fakeAddr(r), from = fakeAddr(r), s = live[(r() * live.length) | 0];
    const type = roll < 0.08 ? 'cured' : roll < 0.14 ? 'healing' : 'infect';
    return { type, wallet, from, strain: s.id, ts: now - i * (2500 + r() * 9000), amount: Math.round(r() * 400_000), vector: ['buy', 'entangle', 'buy', 'observe'][(r() * 4) | 0] };
  });
  return { demo: true, mcap, infected, r0: 2.4 + (minutes % 300) / 160, cured, transfers: Math.round(infected * 3.4), lastBlock: Math.floor(now / 250) % 1e9, feed };
}

async function liveState() {
  const head = parseInt(await rpc('eth_blockNumber'), 16);
  let logs = [];
  for (let to = head, k = 0; k < 6 && logs.length < 400; k++, to -= 5000) {
    try { logs = (await rpc('eth_getLogs', [{ address: CONFIG.token, topics: [TRANSFER], fromBlock: '0x' + Math.max(0, to - 4999).toString(16), toBlock: '0x' + to.toString(16) }])).concat(logs); } catch { break; }
  }
  const tsOf = (bn) => Date.now() - (head - bn) * 250; // ~0.25s blocks (approx)
  const senders = new Set(), receivers = new Set(), cured = new Set(), feed = [], edges = [];
  const dead = CONFIG.dead.toLowerCase();
  for (const l of logs) {
    const from = '0x' + l.topics[1].slice(26), to = '0x' + l.topics[2].slice(26), amount = fromUnits(l.data), bn = parseInt(l.blockNumber, 16);
    if (to === dead || to === ZERO) { if (amount >= CONFIG.cureBurnAmount) cured.add(from); feed.push({ type: 'cured', wallet: from, ts: tsOf(bn), amount, strain: 'qv0' }); continue; }
    if (from !== ZERO) senders.add(from);
    receivers.add(to); edges.push([from, to]);
    feed.push({ type: 'infect', wallet: to, from, strain: 'qv0', ts: tsOf(bn), amount, vector: from === ZERO ? 'buy' : 'entangle' });
  }
  let mcap = 0, infected = receivers.size;
  try {
    const d = await (await fetch(`https://api.dexscreener.com/latest/dex/tokens/${CONFIG.token}`)).json();
    const p = (d.pairs || []).sort((a, b) => (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0))[0];
    mcap = p?.marketCap || p?.fdv || 0;
  } catch {}
  try { const t = await (await fetch(`${CONFIG.chain.explorer}/api/v2/tokens/${CONFIG.token}`)).json(); if (+t.holders_count) infected = +t.holders_count; } catch {}
  return { demo: false, mcap, infected, r0: senders.size ? edges.length / senders.size : 0, cured: cured.size, transfers: logs.length, lastBlock: head, feed: feed.reverse().slice(0, 40), edges };
}

export async function getState(force = false) {
  if (!force && cache && Date.now() - cacheAt < 8000) return cache;
  cache = DEMO ? demoState() : await liveState().catch((e) => (console.warn('live data failed, using demo', e), demoState()));
  cacheAt = Date.now(); return cache;
}

/* =================== wallet =================== */
export async function connect() {
  if (!window.ethereum) { toast('No EVM wallet found. Install MetaMask or Rabby.', true); throw new Error('no wallet'); }
  const [a] = await ethereum.request({ method: 'eth_requestAccounts' });
  await ensureChain(); return a;
}
export async function ensureChain() {
  if (!window.ethereum) return toast('No EVM wallet found.', true);
  try { await ethereum.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: CONFIG.chain.hex }] }); }
  catch (e) {
    if (e.code === 4902 || e.code === -32603 || /unrecognized|not added/i.test(e.message || '')) {
      await ethereum.request({ method: 'wallet_addEthereumChain', params: [{ chainId: CONFIG.chain.hex, chainName: CONFIG.chain.name, nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 }, rpcUrls: [CONFIG.chain.rpc], blockExplorerUrls: [CONFIG.chain.explorer] }] });
    } else throw e;
  }
}
export async function burnForCure(from) {
  if (DEMO) { await sleep(1200); return '0xdemo' + Math.random().toString(16).slice(2).padEnd(60, '0'); }
  const data = '0xa9059cbb' + pad(CONFIG.dead) + pad(toUnits(CONFIG.cureBurnAmount));
  return ethereum.request({ method: 'eth_sendTransaction', params: [{ from, to: CONFIG.token, data }] });
}
export const vaxCode = (addr) => 'VAX-' + (hashStr('qnft:' + addr.toLowerCase()) % 1e6).toString().padStart(6, '0');

/* immunity records (client-side; a backend could verify these) */
export const immunity = {
  get: (a) => { try { return JSON.parse(localStorage['qImm:' + a.toLowerCase()] || 'null'); } catch { return null; } },
  set: (a, v) => (localStorage['qImm:' + a.toLowerCase()] = JSON.stringify(v)),
};

/* =================== chrome (nav, ticker, footer) =================== */
const NAV = [['index.html', 'Home'], ['index.html#how', 'How it spreads'], ['map.html', 'Outbreak map'], ['index.html#strains', 'Strains'], ['check.html', 'Check wallet']];
export function mountChrome(active) {
  const logo = virusArt();
  const T = esc(CONFIG.ticker);
  document.body.insertAdjacentHTML('afterbegin', `
  <header class="nav-bar"><div class="nav-in">
    <a class="brand" href="index.html"><img class="pixel" src="${logo}" alt=""><span>${esc(CONFIG.name)}</span></a>
    <nav class="nav" id="nav">${NAV.map(([h, l]) => `<a href="${h}" class="${l === active ? 'on' : ''}">${l}</a>`).join('')}</nav>
    <div class="nav-actions">
      <button class="icon-btn" id="mute" title="Sound">${muted ? '🔇' : '🔊'}</button>
      <a class="btn cyan sm nav-cure" href="cure.html">✚ The Cure</a>
      <a class="btn sm nav-buy" id="nav-buy" href="${esc(CONFIG.buyUrl || '#how')}" ${CONFIG.buyUrl ? 'target="_blank" rel="noopener"' : ''}>Buy $${T}</a>
      <button class="icon-btn burger" id="burger" aria-label="Menu">☰</button>
    </div></div></header>
  <div class="ticker" aria-label="Live infections"><span class="ticker-label"><i class="live-dot"></i>LIVE</span><div class="ticker-win"><div class="ticker-track" id="ticker"><span class="muted">Measuring the chain…</span></div></div></div>`);
  document.body.insertAdjacentHTML('beforeend', `
  <footer class="foot"><div class="foot-in">
    <div class="foot-brand"><img class="pixel" src="${logo}" alt=""><div><b style="font:12px var(--px)">${esc(CONFIG.name)}</b><p class="muted">It spreads through Robinhood Chain.<br>Once you observe it, you're carrying it.</p></div></div>
    <div class="foot-links">
      <div><h4>Outbreak</h4><a href="map.html">Outbreak map</a><a href="index.html#strains">Strains</a><a href="index.html#tokenomics">Tokenomics</a></div>
      <div><h4>Wallet</h4><a href="index.html#how">How it spreads</a><a href="check.html">Check wallet</a><a href="cure.html">The Cure</a></div>
      <div><h4>Coin</h4><a href="${esc(CONFIG.buyUrl || '#')}" target="_blank" rel="noopener">Buy $${T}</a><a href="${esc(CONFIG.chartUrl || '#')}" target="_blank" rel="noopener">Chart</a><a href="${esc(CONFIG.x || '#')}" target="_blank" rel="noopener">X / Twitter</a><a href="#" id="add-chain">Add Robinhood Chain</a></div>
    </div></div>
    <div class="foot-base"><span class="ca" id="foot-ca">⧉ <span class="mono">${DEMO ? 'contract address: coming soon' : esc(CONFIG.token)}</span></span>
      <span class="muted">$${T} is a meme coin with no intrinsic value. Not financial or medical advice. Not affiliated with Robinhood Markets, Inc.</span></div></footer>
  ${DEMO ? '<div class="demo-pill" title="Set CONFIG.token in js/config.js to go live">DEMO DATA</div>' : ''}`);
  $('#burger').onclick = () => $('#nav').classList.toggle('open');
  $('#mute').onclick = (e) => { muted = !muted; localStorage.qMute = muted ? '1' : '0'; e.currentTarget.textContent = muted ? '🔇' : '🔊'; sfx('click'); };
  $('#foot-ca').onclick = () => !DEMO && copy(CONFIG.token, 'Contract copied');
  $('#add-chain').onclick = (e) => { e.preventDefault(); ensureChain().then(() => toast('Robinhood Chain ready')).catch(() => toast('Request rejected', true)); };
  $$('[data-glitch]').forEach((el) => { el.addEventListener('mouseenter', () => glitch(el)); });
  setInterval(() => { const g = $$('[data-glitch]'); g.length && glitch(g[(Math.random() * g.length) | 0]); }, 4200);
  refreshTicker(); setInterval(refreshTicker, 10000);
}

export function feedText(e, { links = true } = {}) {
  const s = strainOf(e.strain), w = links ? `<a class="mono" href="check.html?address=${e.wallet}">${mask(e.wallet)}</a>` : `<span class="mono">${mask(e.wallet)}</span>`;
  const vec = { buy: 'measured', entangle: 'entangled', observe: 'observed' }[e.vector];
  return {
    infect: `${w} infected with <b style="color:${s.color}">${esc(s.code)}</b>${vec ? ` <span class="muted">· ${vec}</span>` : ''}`,
    cured: `${w} is <b class="ok">immune</b> <span class="muted">· burned</span>`,
    healing: `${w} took the vaccine`,
  }[e.type] || esc(e.type);
}
async function refreshTicker() {
  const st = await getState().catch(() => null); if (!st) return;
  const html = st.feed.slice(0, 12).map((e) => `<span>${feedText(e)} <span class="muted">${ago(e.ts)}</span></span><i class="tk-sep"></i>`).join('');
  $('#ticker').innerHTML = html + html;
}
