import { CONFIG, DEMO, $, esc, fmt, mask, ago, quantumArt, isAddr, balanceOf, ethBalance, rpc, rng, fakeAddr, hashStr, connect, mountChrome, sfx, burst, glitch, TRANSFER, pad } from './common.js';

mountChrome('Measure');

// Walk back through first incoming transfers: who entangled this wallet?
async function entanglementChain(addr, depth = 4) {
  const chain = [];
  if (DEMO) {
    const r = rng(hashStr(addr.toLowerCase()));
    let cur = addr; for (let i = 0; i < 1 + ((r() * depth) | 0); i++) { const from = i === depth - 1 || r() < 0.25 ? 'pool' : fakeAddr(r); chain.push({ to: cur, from, ts: Date.now() - (i + 1) * r() * 4e7 }); if (from === 'pool') break; cur = from; }
    return chain;
  }
  const head = parseInt(await rpc('eth_blockNumber'), 16);
  let cur = addr.toLowerCase();
  for (let i = 0; i < depth; i++) {
    let found = null;
    for (let to = head, k = 0; k < 8 && !found; k++, to -= 50000) {
      try {
        const logs = await rpc('eth_getLogs', [{ address: CONFIG.token, topics: [TRANSFER, null, '0x' + pad(cur)], fromBlock: '0x' + Math.max(0, to - 49999).toString(16), toBlock: '0x' + to.toString(16) }]);
        if (logs.length) found = logs[0];
      } catch { break; }
    }
    if (!found) break;
    const from = '0x' + found.topics[1].slice(26);
    chain.push({ to: cur, from, ts: Date.now() - (head - parseInt(found.blockNumber, 16)) * 250 });
    if (/^0x0+$/.test(from)) break; cur = from;
  }
  return chain;
}

async function measure(addr) {
  $('#err').textContent = '';
  if (!isAddr(addr)) { $('#err').textContent = 'That is not a valid 0x address.'; sfx('fail'); return; }
  history.replaceState(null, '', `?address=${addr}`);
  $('#out').innerHTML = `<div class="card pad"><span class="live-dot"></span> Collapsing the wavefunction…</div>`;
  try {
    const [bal, eth, chain] = await Promise.all([balanceOf(addr), ethBalance(addr), entanglementChain(addr).catch(() => [])]);
    const state = bal > 0 ? 'one' : chain.length ? 'mixed' : 'zero';
    const V = {
      one: ['#7b3fe4', 'core', '|1⟩ QUBIT', `Collapsed to <b>|1⟩</b>. This wallet holds <b>${fmt(bal)} $${esc(CONFIG.ticker)}</b> and is part of the lattice.`],
      mixed: ['#12b5c9', 'zero', 'MIXED STATE', `Held $${esc(CONFIG.ticker)} before, holds none now. Collapsed to <b>|0⟩</b>, but its entanglement history stays on chain.`],
      zero: ['#9a9aa8', 'zero', '|0⟩ GROUND STATE', `No $${esc(CONFIG.ticker)} found. This wallet sits in the ground state |0⟩.`],
    }[state];
    $('#out').innerHTML = `
      <div class="card verdict"><img src="${quantumArt(V[0], { mood: V[1] })}" alt="">
        <div><span class="tag solid" style="--c:${V[0]}">${V[2]}</span><h2 class="mt" style="word-break:break-all">${mask(addr)}</h2><p class="mt">${V[3]}</p>
          <p class="muted" style="font-size:14px">ETH on Robinhood Chain: <b>${eth == null ? '—' : eth}</b>${DEMO ? ' · token balance is demo data until launch' : ''}</p>
          <div class="row mt">
            <a class="btn violet sm" href="agent.html?q=${encodeURIComponent('Analyze this wallet: ' + addr)}">◉ Ask Q-Agent about it</a>
            <a class="btn ghost sm" target="_blank" rel="noopener" href="https://x.com/intent/tweet?text=${encodeURIComponent(`I measured my wallet on the $${CONFIG.ticker} quantum lattice: ${V[2]} ⚛ Robinhood Chain. Measure yours: ${location.origin}${location.pathname}`)}">Share on X</a>
            <a class="btn ghost sm" target="_blank" rel="noopener" href="${CONFIG.chain.explorer}/address/${addr}">Explorer</a></div></div></div>
      ${chain.length ? `<div class="card pad chain"><h3>Entanglement chain</h3><p class="muted" style="font-size:14px">Who passed the state to whom, walking back to the pool.</p>
        ${chain.map((c) => `<div class="chain-row"><span class="mono">${mask(c.to)}</span><span class="arrow">⇌</span>${c.from === 'pool' || /^0x0+$/.test(c.from) ? '<b class="q">the pool (first measurement)</b>' : `<a class="mono link" href="?address=${c.from}">${mask(c.from)}</a>`}<span class="muted" style="margin-left:auto">${ago(c.ts)}</span></div>`).join('')}</div>` : ''}`;
    const r = $('.verdict img').getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, 30); sfx(state === 'one' ? 'one' : 'zero'); glitch($('.verdict h2'));
  } catch (e) { console.error(e); $('#out').innerHTML = ''; $('#err').textContent = 'Could not reach Robinhood Chain right now. Try again.'; }
}

$('#form').onsubmit = (e) => { e.preventDefault(); measure($('#addr').value.trim()); };
$('#mine').onclick = async () => { try { const a = await connect(); $('#addr').value = a; measure(a); } catch {} };
const q = new URLSearchParams(location.search).get('address');
if (q) { $('#addr').value = q; measure(q); }
