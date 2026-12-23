// Q-AGENT: tool-using chat agent.
// Flow per message: run on-chain tools → build context → try LLM backends → offline fallback.
import { CONFIG, DEMO, fmt, money, mask, isAddr, balanceOf, ethBalance, getState, headBlock, rpc } from './common.js';
import { scanToken, fmtUsd, fmtPrice, pct } from './scanner-core.js';

const T = CONFIG.ticker;

/* ---------------- tools ---------------- */
export const TOOLS = {
  async lattice_stats() {
    const st = await getState();
    if (!st.launched) return {
      label: 'lattice_stats()',
      summary: `token not launched · block #${st.lastBlock == null ? '—' : fmt(st.lastBlock)}`,
      data: { token_launched: false, note: 'No token stats exist yet (no market cap, holders or transfers). Do not invent any.', base_block: st.lastBlock },
    };
    return {
      label: 'lattice_stats()',
      summary: `mcap ${money(st.mcap)} · ${fmt(st.qubits)} qubits · block #${fmt(st.lastBlock)}`,
      data: { token_launched: true, market_cap_usd: Math.round(st.mcap), qubits_holders: st.qubits, entanglements_transfers: st.entanglements, avg_links_per_sender: +st.avgLinks.toFixed(2), decohered_burners: st.decohered, base_block: st.lastBlock },
    };
  },
  async measure_wallet(addr) {
    const [bal, eth] = await Promise.all([balanceOf(addr), ethBalance(addr)]);
    return {
      label: `measure_wallet(${mask(addr)})`,
      summary: bal == null ? `${eth == null ? '—' : eth} ETH · token not launched` : bal > 0 ? `|1⟩ · ${fmt(bal)} tokens` : `|0⟩ · no tokens`,
      data: { address: addr, token_launched: bal != null, state: bal == null ? 'unknown (token not launched yet)' : bal > 0 ? '|1> (holder)' : '|0> (not holding)', token_balance: bal, eth_balance: eth, explorer: `${CONFIG.chain.explorer}/address/${addr}` },
    };
  },
  async scan_token(addr) {
    const t = await scanToken(addr);
    if (!t) return { label: `scan_token(${mask(addr)})`, summary: 'no token data', data: { address: addr, scanned: false, note: 'GoPlus has no token data for this contract on Base (not a token, or not indexed yet).' } };
    const m = t.market;
    return {
      label: `scan_token(${mask(addr)})`,
      summary: `${t.symbol} · ${t.value}/100 · ${t.verdict}`,
      data: {
        address: addr, scanned: true, name: t.name, symbol: t.symbol, risk_score: t.value, verdict: t.verdict,
        critical: t.checks.filter((c) => c.status === 'bad').map((c) => `${c.title}: ${c.detail}`),
        warnings: t.checks.filter((c) => c.status === 'warn').map((c) => `${c.title}: ${c.detail}`),
        passed: t.checks.filter((c) => c.status === 'ok').map((c) => c.title),
        buy_tax: pct(t.buyTax), sell_tax: pct(t.sellTax), holders: t.holderCount, top10_share: pct(t.top10), lp_locked_or_burned: pct(t.lpSafe),
        market: m ? { price: fmtPrice(m.price), market_cap: fmtUsd(m.mcap), liquidity: fmtUsd(m.totalLiquidity), volume_24h: fmtUsd(m.volume24), change_24h: m.change24 == null ? null : m.change24 + '%', pool_created: m.createdAt ? new Date(m.createdAt).toISOString().slice(0, 10) : null } : null,
        scanner_page: `scan.html?token=${addr}`,
      },
    };
  },
  async chain_head() {
    const n = await headBlock();
    return { label: 'chain_head()', summary: `block #${fmt(n)}`, data: { chain: CONFIG.chain.name, chain_id: CONFIG.chain.id, latest_block: n, rpc: CONFIG.chain.rpc } };
  },
};

// A pasted address is a token if it has contract code, otherwise a wallet.
async function isContract(a) { try { const c = await rpc('eth_getCode', [a, 'latest']); return c && c !== '0x'; } catch { return false; } }
async function pickTools(text) {
  const calls = [];
  const addrs = [...new Set(text.match(/0x[0-9a-fA-F]{40}/g) || [])].slice(0, 3);
  for (const a of addrs) calls.push([(await isContract(a)) ? 'scan_token' : 'measure_wallet', a]);
  // questions about our own token → scan $INFECT
  if (!addrs.length && isAddr(CONFIG.token) && /\b(infect|\$infect|price|harga|mcap|market ?cap|holders?|liquidity|likuiditas|chart|contract|kontrak|\bca\b|token)\b/i.test(text)) calls.push(['scan_token', CONFIG.token]);
  if (/\b(stat|stats|price|harga|mcap|market ?cap|holder|qubits?|lattice)\b/i.test(text)) calls.push(['lattice_stats']);
  else if (/\b(block|blok|chain|base|network|jaringan|rpc|gas)\b/i.test(text)) calls.push(['chain_head']);
  return calls;
}

/* ---------------- prompt ---------------- */
function systemPrompt() {
  return `You are ${CONFIG.agent.name}, the AI research agent of ${CONFIG.name}, a quantum-themed community project on ${CONFIG.chain.name} (Ethereum L2 built on the OP Stack, incubated by Coinbase, chain ID ${CONFIG.chain.id}, gas paid in ETH, explorer ${CONFIG.chain.explorer}).
${DEMO ? `The project token $INFECT is moving to ${CONFIG.chain.name}; its ${CONFIG.chain.name} contract has not been published yet, so there is no price, market cap or holder data. Never give or invent a contract address.` : `The project token is $INFECT (Quantum Infect), contract ${CONFIG.token} on ${CONFIG.chain.name}, supply ${fmt(CONFIG.supply)}.`} Lore: every wallet is a qubit. Holding $INFECT = state |1>, not holding = |0>. Every transfer entangles sender and receiver. Burning = decoherence.
Site pages: Quantum Lab (single-qubit circuit simulator with H, X, Y, Z, S, T gates and measurement), Token Scanner (risk score 0-100 for any Base token, from GoPlus security data + DexScreener market data), Lattice map, Q-Agent.
When a scan_token result is present: lead with the score and verdict, explain the critical issues and warnings in plain words, mention key market numbers, and say the score is an automated estimate, not a guarantee.
${DEMO ? 'The token is NOT launched yet: no contract address, market cap, holder or transfer data exists. Never invent a contract address or any token numbers.' : `Contract: ${CONFIG.token}.`}
Style: friendly, sharp, a little playful, use quantum metaphors but keep explanations scientifically correct. Short answers (under 140 words) unless asked for depth. Use **bold** for key terms. Always reply in the same language the user writes in (e.g. Indonesian if they write Indonesian).
Rules: never give financial advice or price predictions; remind that $INFECT is a community meme token with no intrinsic value when people ask about profit. Only use numbers from TOOL RESULTS; never invent prices, market caps or holder counts. Only ever give the official contract address above.`;
}

/* ---------------- backends ---------------- */
async function viaEndpoint(messages) {
  if (!CONFIG.agent.endpoint) throw new Error('no endpoint');
  const r = await fetch(CONFIG.agent.endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages }) });
  if (!r.ok) throw new Error('endpoint ' + r.status);
  const j = await r.json(); if (!j.reply) throw new Error('empty'); return { text: j.reply, via: j.via || 'server' };
}

/* ---------------- main ---------------- */
// history: [{role:'user'|'assistant', content}] ; onTool(evt) called for each tool run
export async function ask(history, onTool = () => {}) {
  const last = history[history.length - 1].content;
  const results = [];
  for (const [name, arg] of await pickTools(last)) {
    const evt = { name, label: name + '(…)', status: 'run' }; onTool(evt);
    try { const r = await TOOLS[name](arg); Object.assign(evt, r, { status: 'ok' }); results.push(r); }
    catch (e) { Object.assign(evt, { status: 'err', summary: 'failed: ' + e.message }); }
    onTool(evt);
  }
  const ctx = results.length ? `\n\nTOOL RESULTS (live, just fetched):\n${results.map((r) => `${r.label} => ${JSON.stringify(r.data)}`).join('\n')}` : '';
  const messages = [{ role: 'system', content: systemPrompt() + ctx }, ...history.slice(-10).map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }))];
  // Online only: the answer always comes from the AI backend (api/agent.js). One retry for transient errors.
  let lastErr;
  for (let attempt = 0; attempt < 2; attempt++) {
    try { return await viaEndpoint(messages); } catch (e) { lastErr = e; console.info('[agent] backend failed:', e.message); if (/503/.test(e.message)) break; await new Promise((r) => setTimeout(r, 1500)); }
  }
  const id = /\b(apa|gimana|bagaimana|kenapa|itu|yang|aku|saya|kamu|cara|jelaskan|tolong|berapa|apakah|dong|ini)\b/i.test(last);
  return {
    text: id ? `**${CONFIG.agent.name} sedang offline.** Server AI belum bisa dihubungi, jadi aku belum bisa menjawab. Coba lagi sebentar lagi.`
             : `**${CONFIG.agent.name} is offline right now.** The AI server can't be reached, so I can't answer yet. Please try again in a moment.`,
    via: 'unavailable', error: lastErr?.message,
  };
}

export const SUGGESTIONS = [
  'What is superposition?',
  'What is quantum tunneling?',
  'Show me lattice stats',
  'Can quantum computers break Ethereum?',
  'Apa itu entanglement?',
  'What can the Quantum Lab do?',
  'How does the Token Scanner score work?',
];
