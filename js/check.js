import { CONFIG, DEMO, $, esc, fmt, mask, ago, virusArt, isAddr, balanceOf, rpc, rng, fakeAddr, immunity, connect, mountChrome, sfx, burst, glitch } from './common.js';

mountChrome('Check wallet');
const TRANSFER = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
const pad = (a) => '0x' + a.slice(2).toLowerCase().padStart(64, '0');

// Who infected this wallet? Walk back through the first incoming transfers.
async function infectionChain(addr, depth = 4) {
  const chain = [];
  if (DEMO) {
    const r = rng(parseInt(addr.slice(2, 10), 16));
    let cur = addr; for (let i = 0; i < 1 + ((r() * depth) | 0); i++) { const from = i === depth - 1 || r() < 0.2 ? 'pool' : fakeAddr(r); chain.push({ to: cur, from, ts: Date.now() - (i + 1) * r() * 4e7 }); if (from === 'pool') break; cur = from; }
    return chain;
  }
  const head = parseInt(await rpc('eth_blockNumber'), 16);
  let cur = addr.toLowerCase();
  for (let i = 0; i < depth; i++) {
    let found = null;
    for (let to = head, k = 0; k < 8 && !found; k++, to -= 50000) {
      try {
        const logs = await rpc('eth_getLogs', [{ address: CONFIG.token, topics: [TRANSFER, null, pad(cur)], fromBlock: '0x' + Math.max(0, to - 49999).toString(16), toBlock: '0x' + to.toString(16) }]);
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
    const [bal, chain] = await Promise.all([balanceOf(addr), infectionChain(addr).catch(() => [])]);
    const imm = immunity.get(addr);
    const healing = imm?.method === 'vaccine' && imm.until > Date.now();
    const state = imm && !healing ? 'immune' : healing ? 'healing' : bal > 0 ? 'infected' : chain.length ? 'recovered' : 'clean';
    const V = {
      infected: ['#7b3fe4', 'eye', 'INFECTED', `This wallet carries <b>${fmt(bal)} $${esc(CONFIG.ticker)}</b>. Every wallet it sends to becomes entangled.`],
      healing: ['#c98a00', 'eye', 'HEALING', `Vaccine taken. Immunity lands ${ago(Date.now() * 2 - imm?.until).replace(' ago', '')} from now.`],
      immune: ['#12b5c9', 'cured', 'IMMUNE', `Cured by ${imm?.method === 'burn' ? 'burn' : 'vaccine'}. This wallet has a certificate of immunity.`],
      recovered: ['#9a9aa8', 'eye', 'ASYMPTOMATIC', 'Carried the virus once but holds none now. Traces remain on chain.'],
      clean: ['#9a9aa8', 'cured', 'NOT OBSERVED', `No trace of $${esc(CONFIG.ticker)} yet. Still in superposition… for now.`],
    }[state];
    $('#out').innerHTML = `
      <div class="card verdict"><img src="${virusArt(V[0], { mood: V[1] })}" alt="">
        <div><span class="tag solid" style="--c:${V[0]}">${V[2]}</span><h2 class="mt" style="word-break:break-all">${mask(addr)}</h2><p class="mt">${V[3]}</p>
          <div class="row mt">${state === 'infected' ? '<a class="btn cyan" href="cure.html">✚ Get cured</a>' : ''}
            <a class="btn ghost sm" target="_blank" rel="noopener" href="https://x.com/intent/tweet?text=${encodeURIComponent(`I measured my wallet: ${V[2]} with $${CONFIG.ticker} ☣ the quantum virus spreading on Robinhood Chain. Check yours: ${location.origin}${location.pathname}`)}">Share on X</a>
            <a class="btn ghost sm" target="_blank" rel="noopener" href="${CONFIG.chain.explorer}/address/${addr}">Explorer</a></div></div></div>
      ${chain.length ? `<div class="card pad chain"><h3>Infection chain</h3><p class="muted" style="font-size:14px">Who entangled whom, walking back toward patient zero.</p>
        ${chain.map((c) => `<div class="chain-row"><span class="mono">${mask(c.to)}</span><span class="arrow">◀</span>${c.from === 'pool' || /^0x0+$/.test(c.from) ? '<b class="q">the pool (measured)</b>' : `<a class="mono link" href="?address=${c.from}">${mask(c.from)}</a>`}<span class="muted" style="margin-left:auto">${ago(c.ts)}</span></div>`).join('')}</div>` : ''}`;
    const r = $('.verdict img').getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, 30); sfx(state === 'infected' ? 'infect' : 'cure'); glitch($('.verdict h2'));
  } catch (e) { console.error(e); $('#out').innerHTML = ''; $('#err').textContent = 'Could not reach Robinhood Chain right now. Try again.'; }
}

$('#form').onsubmit = (e) => { e.preventDefault(); measure($('#addr').value.trim()); };
$('#mine').onclick = async () => { try { const a = await connect(); $('#addr').value = a; measure(a); } catch {} };
const q = new URLSearchParams(location.search).get('address');
if (q) { $('#addr').value = q; measure(q); }
