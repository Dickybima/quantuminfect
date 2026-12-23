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
export const eraOf = (id) => CONFIG.eras.find((s) => s.id === id) || CONFIG.eras[0];
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export const hashStr = (str) => { let h = 2166136261; for (const c of String(str)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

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
/**
 * Original pixel-art "quantum core": a shaded qubit sphere wrapped in three
 * electron orbits, with a state-vector arrow. mood: 'core' | 'lock' | 'zero' | 'agent'
 */
export function quantumArt(color = CONFIG.eras[0].color, { mood = 'core' } = {}) {
  const key = color + mood; if (artCache.has(key)) return artCache.get(key);
  const N = 40, C = 19.5, R = 8.6, INK = '#12121a';
  const g = Array.from({ length: N }, () => Array(N).fill(null));
  const put = (x, y, c, grid = g) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < N && y < N) grid[y][x] = c; };
  const light = shade(color, 0.45), dark = shade(color, -0.35), hi = shade(color, 0.75);
  const orbitCols = ['#12b5c9', shade(color, 0.3), '#2fcf4f'];
  const orbitPts = (rot, rx = 18, ry = 5.2) => { const pts = []; for (let t = 0; t < Math.PI * 2; t += 0.03) { const ex = Math.cos(t) * rx, ey = Math.sin(t) * ry; pts.push([C + ex * Math.cos(rot) - ey * Math.sin(rot), C + ex * Math.sin(rot) + ey * Math.cos(rot), Math.sin(t)]); } return pts; };
  const rots = [0.0, 1.05, -1.05];
  rots.forEach((r, i) => orbitPts(r).forEach(([x, y, s]) => s < 0 && put(x, y, shade(orbitCols[i], 0.5))));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const d = Math.hypot(x - C, y - C); if (d > R) continue;
    const hl = Math.hypot(x - (C - 3), y - (C - 3));
    g[y][x] = hl < 2.5 ? hi : hl < 5.5 ? light : d > R - 2 && x + y > 2 * C ? dark : color;
  }
  for (let t = 0; t < Math.PI; t += 0.05) put(C + Math.cos(t) * (R - 0.5), C + Math.sin(t) * 2.2, dark);
  const out = g.map((row) => row.slice());
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (Math.hypot(x - C, y - C) > R && Math.hypot(x - C, y - C) <= R + 1.2) out[y][x] = INK;
  rots.forEach((r, i) => orbitPts(r).forEach(([x, y, s]) => s >= 0 && put(x, y, orbitCols[i], out)));
  if (mood !== 'lock') [[rots[0], 0.6], [rots[1], 2.3], [rots[2], 4.2]].forEach(([r, t], i) => {
    const ex = Math.cos(t) * 18, ey = Math.sin(t) * 5.2, x = Math.round(C + ex * Math.cos(r) - ey * Math.sin(r)), y = Math.round(C + ex * Math.sin(r) + ey * Math.cos(r));
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) put(x + dx, y + dy, Math.abs(dx) + Math.abs(dy) === 2 ? INK : i === 1 ? '#d6f25a' : '#ffffff', out);
    put(x, y, INK, out);
  });
  const cx = Math.round(C), cy = Math.round(C);
  if (mood === 'core') {
    for (let k = 0; k <= 6; k++) put(cx + k * 0.7, cy - k, '#ffffff', out);
    put(cx + 3, cy - 6, '#ffffff', out); put(cx + 5, cy - 5, '#ffffff', out);
    put(cx, cy, INK, out); put(cx + 1, cy, INK, out); put(cx, cy + 1, INK, out); put(cx + 1, cy + 1, INK, out);
  }
  if (mood === 'agent') { // visor with two glowing eyes
    for (let x = -5; x <= 5; x++) for (let y = -1; y <= 2; y++) put(cx + x, cy + y, INK, out);
    [[-3, 0], [-2, 0], [-3, 1], [-2, 1], [2, 0], [3, 0], [2, 1], [3, 1]].forEach(([dx, dy]) => put(cx + dx, cy + dy, '#d6f25a', out));
  }
  if (mood === 'lock') { for (let y = -1; y <= 3; y++) for (let x = -3; x <= 3; x++) out[cy + y][cx + x] = INK; for (let y = -4; y <= -2; y++) { out[cy + y][cx - 2] = INK; out[cy + y][cx + 2] = INK; } out[cy - 4][cx - 1] = out[cy - 4][cx] = out[cy - 4][cx + 1] = INK; out[cy + 1][cx] = '#ffffff'; }
  if (mood === 'zero') { for (let y = -3; y <= 3; y++) for (let x = -2; x <= 2; x++) if ((Math.abs(x) === 2 || Math.abs(y) === 3) && !(Math.abs(x) === 2 && Math.abs(y) === 3)) out[cy + y][cx + x] = '#ffffff'; }
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const ctx = cv.getContext('2d');
  out.forEach((row, y) => row.forEach((c, x) => { if (c) { ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1); } }));
  const url = cv.toDataURL(); artCache.set(key, url); return url;
}

/* =================== fx =================== */
let muted = localStorage.qMute !== '0';
let actx;
export function sfx(kind = 'measure') {
  if (muted) return;
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
    o.type = 'square'; o.connect(g); g.connect(actx.destination);
    const seq = { measure: [330, 495, 660], one: [440, 660, 880], zero: [440, 330, 220], click: [520], fail: [200, 120], msg: [660, 990] }[kind] || [440];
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
// Read-only JSON-RPC with fallback across CONFIG.chain.readRpcs (wallet writes go through the wallet).
export async function rpc(method, params = []) {
  let last;
  for (const url of CONFIG.chain.readRpcs || [CONFIG.chain.rpc]) {
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }) });
      const j = await r.json(); if (j.error) throw new Error(j.error.message); return j.result;
    } catch (e) { last = e; }
  }
  throw last;
}
export const pad = (h) => h.replace(/^0x/, '').toLowerCase().padStart(64, '0');
export const TRANSFER = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
const ZERO = '0x0000000000000000000000000000000000000000';
const DEAD = '0x000000000000000000000000000000000000dead';
export const fromUnits = (hex) => Number(BigInt(hex || '0x0') / 10n ** BigInt(Math.max(0, CONFIG.decimals - 4))) / 1e4;

export async function balanceOf(addr) {
  if (DEMO) return null; // token not launched: there is no balance to read
  return fromUnits(await rpc('eth_call', [{ to: CONFIG.token, data: '0x70a08231' + pad(addr) }, 'latest']));
}
export async function ethBalance(addr) {
  try { return Number(BigInt(await rpc('eth_getBalance', [addr, 'latest'])) / 10n ** 12n) / 1e6; } catch { return null; }
}

/* =================== data layer =================== */
// { launched, mcap, qubits, entanglements, avgLinks, decohered, lastBlock, feed:[{type,wallet,from,ts,amount}], edges }
// Only real data: before launch every token metric is null.
let cache = null, cacheAt = 0, headCache = { n: 0, at: 0 };

export async function headBlock() {
  if (Date.now() - headCache.at < 4000) return headCache.n;
  try { headCache = { n: parseInt(await rpc('eth_blockNumber'), 16), at: Date.now(), live: true }; }
  catch { headCache = { n: null, at: Date.now(), live: false }; }
  return headCache.n;
}

async function preLaunchState() {
  return { launched: false, mcap: null, qubits: null, entanglements: null, avgLinks: null, decohered: null, lastBlock: await headBlock(), feed: [], edges: [] };
}

// Real Base vitals: head block, average block time, txs in the head block, gas price.
export async function chainStats() {
  const [head, gas] = await Promise.all([rpc('eth_getBlockByNumber', ['latest', false]), rpc('eth_gasPrice').catch(() => null)]);
  const n = parseInt(head.number, 16), back = 200;
  const old = await rpc('eth_getBlockByNumber', ['0x' + (n - back).toString(16), false]).catch(() => null);
  const blockTime = old ? (parseInt(head.timestamp, 16) - parseInt(old.timestamp, 16)) / back : null;
  return { block: n, blockTime, txs: head.transactions.length, gasGwei: gas ? Number(BigInt(gas)) / 1e9 : null };
}

async function liveState() {
  const head = await headBlock();
  const ms = CONFIG.chain.blockMs || 2000, span = CONFIG.chain.logsRange || 5000;
  // market data first: the pool's creation time bounds how far back we need to read transfers
  let pair = null;
  try {
    const d = await (await fetch(`https://api.dexscreener.com/latest/dex/tokens/${CONFIG.token}`)).json();
    pair = (d.pairs || []).filter((p) => p.chainId === CONFIG.chain.dexscreener).sort((a, b) => (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0))[0] || null;
  } catch {}
  const back = pair?.pairCreatedAt ? Math.ceil((Date.now() - pair.pairCreatedAt) / ms) + 30000 : span * 6; // +30k blocks for the mint before the pool
  let logs = [];
  for (let to = head, k = 0; k < 24 && head - to < back && logs.length < 1500; k++, to -= span) {
    try { logs = (await rpc('eth_getLogs', [{ address: CONFIG.token, topics: [TRANSFER], fromBlock: '0x' + Math.max(0, to - span + 1).toString(16), toBlock: '0x' + to.toString(16) }])).concat(logs); } catch { break; }
  }
  const tsOf = (bn) => Date.now() - (head - bn) * ms;
  const senders = new Set(), receivers = new Set(), burned = new Set(), feed = [], edges = [];
  for (const l of logs) {
    const from = '0x' + l.topics[1].slice(26), to = '0x' + l.topics[2].slice(26), amount = fromUnits(l.data), bn = parseInt(l.blockNumber, 16);
    if (to === DEAD || to === ZERO) { burned.add(from); feed.push({ type: 'decohere', wallet: from, ts: tsOf(bn), amount }); continue; }
    if (from !== ZERO) senders.add(from);
    receivers.add(to); edges.push([from, to]);
    feed.push({ type: from === ZERO ? 'measure' : 'entangle', wallet: to, from, ts: tsOf(bn), amount });
  }
  let mcap = pair?.marketCap || pair?.fdv || 0, qubits = receivers.size;
  try { const t = await (await fetch(`${CONFIG.chain.api}/api/v2/tokens/${CONFIG.token}`)).json(); if (+t.holders_count) qubits = +t.holders_count; } catch {}
  return { launched: true, mcap, qubits, entanglements: logs.length, avgLinks: senders.size ? edges.length / senders.size : 0, decohered: burned.size, lastBlock: head, feed: feed.reverse().slice(0, 40), edges };
}

export async function getState(force = false) {
  if (!force && cache && Date.now() - cacheAt < 8000) return cache;
  cache = DEMO ? await preLaunchState() : await liveState().catch((e) => (console.warn('live data failed', e), preLaunchState()));
  cacheAt = Date.now(); return cache;
}

/* =================== wallet =================== */
// The wallet the visitor picked in the Connect Wallet modal (js/wallet.js). Falls back to window.ethereum.
let activeProvider = null;
export const setProvider = (p) => (activeProvider = p);
export const getProvider = () => activeProvider || window.ethereum || null;

/** Connect (opens the multi-wallet picker if nothing is connected yet) and switch to Base. */
export async function connect() {
  const w = await import('./wallet.js');
  const a = await w.requireAccount();
  await ensureChain(); return a;
}
export async function ensureChain() {
  let p = getProvider();
  if (!p) { const w = await import('./wallet.js'); await w.requireAccount(); p = getProvider(); }
  try { await p.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: CONFIG.chain.hex }] }); }
  catch (e) {
    if (e.code === 4902 || e.code === -32603 || /unrecognized|not added|unknown chain/i.test(e.message || '')) {
      await p.request({ method: 'wallet_addEthereumChain', params: [{ chainId: CONFIG.chain.hex, chainName: CONFIG.chain.name, nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 }, rpcUrls: [CONFIG.chain.rpc], blockExplorerUrls: [CONFIG.chain.explorer] }] });
    } else throw e;
  }
}

/* =================== chrome (nav, footer, agent bubble) =================== */
const NAV = [['index.html', 'Home'], ['index.html#principles', 'Principles'], ['lab.html', 'Quantum Lab'], ['map.html', 'Lattice'], ['scan.html', 'Scanner'], ['agent.html', 'Q-Agent']];
export function mountChrome(active, { bubble = true } = {}) {
  const logo = quantumArt();
  const hasX = /^https:\/\/(x|twitter)\.com\/[A-Za-z0-9_]{1,15}\/?$/.test(CONFIG.x || ''); // only a real profile link
  const T = esc(CONFIG.ticker);
  document.body.insertAdjacentHTML('afterbegin', `
  <header class="nav-bar"><div class="nav-in">
    <a class="brand" href="index.html"><img class="pixel" src="${logo}" alt=""><span>${esc(CONFIG.name)}</span></a>
    <nav class="nav" id="nav">${NAV.map(([h, l]) => `<a href="${h}" class="${l === active ? 'on' : ''}">${l}</a>`).join('')}</nav>
    <div class="nav-actions">
      ${hasX ? `<a class="icon-btn x-btn" href="${esc(CONFIG.x)}" target="_blank" rel="noopener" title="Follow us on X" aria-label="Quantum Infect on X"><svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path fill="currentColor" d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg></a>` : ''}
      <button class="icon-btn" id="mute" title="Sound">${muted ? '🔇' : '🔊'}</button>
      <button class="btn violet sm" id="wallet-btn">◈ Connect Wallet</button>
      <button class="icon-btn burger" id="burger" aria-label="Menu">☰</button>
    </div></div></header>`);
  document.body.insertAdjacentHTML('beforeend', `
  <footer class="foot"><div class="foot-in">
    <div class="foot-brand"><img class="pixel" src="${logo}" alt=""><div><b style="font:12px var(--px)">${esc(CONFIG.name)}</b><p class="muted">The quantum lab on Base.<br>Every wallet is a qubit. Every transfer is entanglement.</p></div></div>
    <div class="foot-links">
      <div><h4>Quantum</h4><a href="index.html#principles">Principles</a><a href="lab.html">Quantum Lab</a><a href="map.html">Lattice map</a></div>
      <div><h4>Tools</h4><a href="agent.html">Q-Agent</a><a href="scan.html">Token Scanner</a></div>
      <div><h4>Network</h4><a href="#" id="add-chain">Add Base network</a><a href="${esc(CONFIG.chain.explorer)}" target="_blank" rel="noopener">Block explorer</a>${hasX ? `<a href="${esc(CONFIG.x)}" target="_blank" rel="noopener">X / Twitter</a>` : ''}${!DEMO && CONFIG.chartUrl ? `<a href="${esc(CONFIG.chartUrl)}" target="_blank" rel="noopener">Chart</a>` : ''}</div>
    </div></div>
    <div class="foot-base">${DEMO ? '' : `<span class="ca" id="foot-ca">⧉ <span class="mono">${esc(CONFIG.token)}</span></span>`}
      <span class="muted">${esc(CONFIG.name)} is an independent community project. Nothing here is financial advice. Not affiliated with Base or Coinbase.</span></div></footer>`);
  $('#burger').onclick = () => $('#nav').classList.toggle('open');
  $('#mute').onclick = (e) => { muted = !muted; localStorage.qMute = muted ? '1' : '0'; e.currentTarget.textContent = muted ? '🔇' : '🔊'; sfx('click'); };
  if (!DEMO) $('#foot-ca').onclick = () => copy(CONFIG.token, 'Contract copied');
  $('#add-chain').onclick = (e) => { e.preventDefault(); ensureChain().then(() => toast('Base network ready')).catch(() => toast('Request rejected', true)); };
  $$('[data-glitch]').forEach((el) => el.addEventListener('mouseenter', () => glitch(el)));
  setInterval(() => { const g = $$('[data-glitch]'); g.length && glitch(g[(Math.random() * g.length) | 0]); }, 4200);
  import('./wallet.js').then((m) => m.mountWalletButton());
  if (bubble) import('./agent-widget.js').then((m) => m.mountBubble());
}

export function feedText(e, { links = true } = {}) {
  const w = (a) => links ? `<a class="mono" href="${CONFIG.chain.explorer}/address/${a}" target="_blank" rel="noopener">${mask(a)}</a>` : `<span class="mono">${mask(a)}</span>`;
  return {
    measure: `${w(e.wallet)} measured <b class="q">|1⟩</b> <span class="muted">· ${fmt(e.amount)} tokens</span>`,
    entangle: `${w(e.from)} <b style="color:var(--cy)">⇌</b> ${w(e.wallet)} <span class="muted">· entangled</span>`,
    decohere: `${w(e.wallet)} <b class="bad">decohered</b> <span class="muted">· burned ${fmt(e.amount)}</span>`,
  }[e.type] || esc(e.type);
}
