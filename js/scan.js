import { CONFIG, $, $$, esc, fmt, mask, ago, isAddr, quantumArt, mountChrome, sfx, burst, glitch, copy } from './common.js';
import { scanToken, searchTokens, fmtUsd, fmtPrice, pct } from './scanner-core.js';

mountChrome('Scanner');
const RKEY = 'qRecentScans';
const recent = () => { try { return JSON.parse(localStorage[RKEY] || '[]'); } catch { return []; } };
function remember(t) {
  const list = [{ a: t.address, s: t.symbol, v: t.value, c: t.color }, ...recent().filter((x) => x.a.toLowerCase() !== t.address.toLowerCase())].slice(0, 6);
  localStorage[RKEY] = JSON.stringify(list); renderRecent();
}
function renderRecent() {
  const list = recent();
  $('#recent').innerHTML = list.length ? `<span class="muted">Recent:</span>${list.map((x) => `<button data-a="${esc(x.a)}"><i class="swatch" style="--c:${esc(x.c)}"></i>${esc(x.s)} <b>${x.v}</b></button>`).join('')}` : '';
}
$('#recent').onclick = (e) => { const b = e.target.closest('[data-a]'); if (b) run(b.dataset.a); };
renderRecent();

const ICON = { ok: '✓', warn: '!', bad: '✕' };
const gauge = (v, color) => `<div class="gauge">${Array.from({ length: 20 }, (_, i) => `<i style="background:${i < Math.round(v / 5) ? color : 'var(--paper)'}"></i>`).join('')}</div>`;
const row = (k, v) => `<div class="kv"><span>${k}</span><b>${v}</b></div>`;
const addrLink = (a) => a ? `<a class="mono link" target="_blank" rel="noopener" href="${CONFIG.chain.explorer}/address/${a}">${mask(a)}</a>` : '—';

function render(t) {
  const m = t.market, bad = t.checks.filter((c) => c.status === 'bad').length, warn = t.checks.filter((c) => c.status === 'warn').length;
  const img = m?.image ? `<img src="${esc(m.image)}" alt="" class="tok-img" onerror="this.onerror=null;this.classList.add('pixel');this.src='${quantumArt(t.color, { mood: 'core' })}'">` : `<img src="${quantumArt(t.color, { mood: 'core' })}" alt="" class="tok-img pixel">`;
  const kindTag = { burn: ['BURN', '#9a9aa8'], locked: ['LOCKED', '#12b5c9'], pool: ['POOL', '#7b3fe4'], contract: ['CONTRACT', '#c98a00'], wallet: ['WALLET', '#12121a'] };
  $('#out').innerHTML = `
  <div class="card scan-head" style="--c:${t.color}">
    ${img}
    <div class="scan-id">
      <div class="row" style="gap:8px"><span class="tag solid">${esc(t.verdict)}</span><span class="muted mono" style="font-size:12px">ROBINHOOD CHAIN · ${CONFIG.chain.id}</span></div>
      <h2>${esc(t.name)} <span class="muted">${esc(t.symbol)}</span></h2>
      <button class="ca" id="copy-ca">⧉ <span class="mono">${esc(t.address)}</span></button>
    </div>
    <div class="scan-score">
      <div class="k">QUANTUM RISK SCORE</div>
      <div class="big" style="color:${t.color}">${t.value}<small>/100</small></div>
      ${gauge(t.value, t.color)}
      <div class="muted" style="font-size:13px;margin-top:6px">${bad} critical · ${warn} warnings · ${t.checks.length - bad - warn} passed</div>
    </div>
  </div>

  <div class="grid g2 mt">
    <div class="card pad"><h3>Market</h3>
      ${m ? `${row('Price', fmtPrice(m.price))}${row('Market cap', fmtUsd(m.mcap))}${row('Liquidity', fmtUsd(m.totalLiquidity) + (m.pairs > 1 ? ` <span class="muted">(${m.pairs} pools)</span>` : ''))}${row('Volume 24h', fmtUsd(m.volume24))}
        ${row('Change 24h', m.change24 == null ? '—' : `<span class="${m.change24 >= 0 ? 'ok' : 'bad'}">${m.change24 >= 0 ? '+' : ''}${m.change24}%</span>`)}${row('Trades 24h', m.buys24 == null ? '—' : `<span class="ok">${fmt(m.buys24)} buys</span> · <span class="bad">${fmt(m.sells24)} sells</span>`)}
        ${row('Pool age', m.createdAt ? ago(m.createdAt).replace(' ago', '') : '—')}${row('DEX', esc(m.dex || '—'))}`
        : '<p class="muted">No DEX market found on DexScreener for this token.</p>'}
    </div>
    <div class="card pad"><h3>Contract</h3>
      ${row('Total supply', t.supply == null ? '—' : fmt(t.supply))}${row('Holders', t.holderCount == null ? '—' : fmt(t.holderCount))}
      ${row('Buy / sell tax', `${pct(t.buyTax)} / ${pct(t.sellTax)}`)}${row('Top 10 holders', pct(t.top10))}
      ${row('LP locked / burned', pct(t.lpSafe))}${row('Creator', addrLink(t.creator))}${row('Owner', t.owner && !/^0x0{40}$/i.test(t.owner) ? addrLink(t.owner) : '<span class="ok">none (renounced)</span>')}
    </div>
  </div>

  <div class="card pad mt"><div class="row spread"><h3>Security checks</h3><span class="muted" style="font-size:13px">score starts at 100, each issue subtracts points</span></div>
    <div class="checks mt">${t.checks.map((c) => `<div class="chk ${c.status}"><span class="ic">${ICON[c.status]}</span><div><b>${esc(c.title)}</b><p>${esc(c.detail)}</p></div>${c.penalty ? `<span class="pen">−${c.penalty}</span>` : ''}</div>`).join('')}</div>
  </div>

  ${t.holders.length ? `<div class="card pad mt"><h3>Top holders</h3><p class="muted" style="font-size:14px">Burn, locked and DEX pool addresses are excluded from the concentration score.</p>
    <div class="holders mt">${t.holders.map((h, i) => { const [lab, col] = kindTag[h.kind]; return `<div class="hold"><span class="muted mono">${String(i + 1).padStart(2, '0')}</span>${addrLink(h.address)}<span class="tag" style="--c:${col};font-size:10px">${lab}</span><div class="bar"><i style="width:${Math.min(100, h.percent * 100)}%;--c:${col}"></i></div><b>${pct(h.percent)}</b></div>`; }).join('')}</div></div>` : ''}

  <div class="row mt">
    <a class="btn violet" href="agent.html?q=${encodeURIComponent('Scan this token and explain the risks: ' + t.address)}">◉ Ask Q-Agent to explain</a>
    ${m?.url ? `<a class="btn ghost" target="_blank" rel="noopener" href="${esc(m.url)}">Chart</a>` : ''}
    <a class="btn ghost" target="_blank" rel="noopener" href="${CONFIG.chain.explorer}/token/${t.address}">Explorer</a>
    <a class="btn ghost" target="_blank" rel="noopener" href="https://x.com/intent/tweet?text=${encodeURIComponent(`Scanned ${t.symbol} on Robinhood Chain with the Quantum Infect Token Scanner: ${t.value}/100 (${t.verdict}). ${location.origin}${location.pathname}?token=${t.address}`)}">Share on X</a>
  </div>`;
  $('#copy-ca').onclick = () => copy(t.address, 'Contract copied');
  const r = $('.scan-score .big').getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, 30, [t.color, '#12121a', '#7b3fe4']);
  sfx(t.value >= 80 ? 'one' : 'zero'); glitch($('.scan-head h2'));
}

async function run(q) {
  q = (q || '').trim(); $('#err').textContent = '';
  if (!q) return;
  if (!isAddr(q)) {
    $('#out').innerHTML = '<div class="card pad"><span class="live-dot"></span> Searching Robinhood Chain…</div>';
    try {
      const list = await searchTokens(q);
      $('#out').innerHTML = list.length ? `<div class="card pad"><h3>Tokens matching “${esc(q)}”</h3><div class="results mt">${list.map((t) => `<button data-a="${esc(t.address)}">${t.image ? `<img src="${esc(t.image)}" alt="" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'noimg'}))">` : '<span class="noimg"></span>'}<b>${esc(t.symbol)}</b><span class="muted">${esc(t.name)}</span><span class="mono muted">${mask(t.address)}</span><span>${fmtUsd(t.liquidity)} liq</span></button>`).join('')}</div></div>`
        : `<div class="card pad">No Robinhood Chain tokens found for “${esc(q)}”. Try the contract address.</div>`;
      $$('.results [data-a]').forEach((b) => (b.onclick = () => run(b.dataset.a)));
    } catch { $('#out').innerHTML = ''; $('#err').textContent = 'Search failed. Try again.'; }
    return;
  }
  $('#q').value = q;
  history.replaceState(null, '', `?token=${q}`);
  $('#out').innerHTML = '<div class="card pad"><span class="live-dot"></span> Measuring the contract: security scan + market data…</div>';
  try {
    const t = await scanToken(q);
    if (!t) { $('#out').innerHTML = ''; $('#err').textContent = 'No token data found. Is this a token contract on Robinhood Chain? (Wallet addresses and brand-new tokens may not be indexed yet.)'; sfx('fail'); return; }
    render(t); remember(t);
  } catch (e) { console.error(e); $('#out').innerHTML = ''; $('#err').textContent = 'Scanner unreachable right now (rate limit or network). Try again in a moment.'; sfx('fail'); }
}

$('#form').onsubmit = (e) => { e.preventDefault(); run($('#q').value); };
const p = new URLSearchParams(location.search);
const start = p.get('token') || p.get('address');
if (start) run(start);
