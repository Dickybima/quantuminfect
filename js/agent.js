// Q-AGENT: tool-using chat agent.
// Flow per message: run on-chain tools → build context → try LLM backends → offline fallback.
import { CONFIG, DEMO, fmt, money, mask, isAddr, balanceOf, ethBalance, getState, headBlock } from './common.js';

const T = CONFIG.ticker;

/* ---------------- tools ---------------- */
export const TOOLS = {
  async lattice_stats() {
    const st = await getState();
    if (!st.launched) return {
      label: 'lattice_stats()',
      summary: `token not launched · block #${st.lastBlock == null ? '—' : fmt(st.lastBlock)}`,
      data: { token_launched: false, note: 'No token stats exist yet (no market cap, holders or transfers). Do not invent any.', robinhood_chain_block: st.lastBlock },
    };
    return {
      label: 'lattice_stats()',
      summary: `mcap ${money(st.mcap)} · ${fmt(st.qubits)} qubits · block #${fmt(st.lastBlock)}`,
      data: { token_launched: true, market_cap_usd: Math.round(st.mcap), qubits_holders: st.qubits, entanglements_transfers: st.entanglements, avg_links_per_sender: +st.avgLinks.toFixed(2), decohered_burners: st.decohered, robinhood_chain_block: st.lastBlock },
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
  async chain_head() {
    const n = await headBlock();
    return { label: 'chain_head()', summary: `block #${fmt(n)}`, data: { chain: CONFIG.chain.name, chain_id: CONFIG.chain.id, latest_block: n, rpc: CONFIG.chain.rpc } };
  },
};

function pickTools(text) {
  const calls = [];
  const addrs = [...new Set(text.match(/0x[0-9a-fA-F]{40}/g) || [])].slice(0, 3);
  addrs.forEach((a) => calls.push(['measure_wallet', a]));
  if (/\b(stat|stats|price|harga|mcap|market ?cap|holder|qubits?|lattice)\b/i.test(text)) calls.push(['lattice_stats']);
  else if (/\b(block|blok|chain|robinhood|network|jaringan|rpc|gas)\b/i.test(text)) calls.push(['chain_head']);
  return calls;
}

/* ---------------- prompt ---------------- */
function systemPrompt() {
  return `You are ${CONFIG.agent.name}, the AI research agent of ${CONFIG.name}, a quantum-themed community project on ${CONFIG.chain.name} (Ethereum L2 built on Arbitrum tech, chain ID ${CONFIG.chain.id}, gas paid in ETH, explorer ${CONFIG.chain.explorer}).
Lore: every wallet is a qubit. Holding the project token = state |1>, not holding = |0>. Every transfer entangles sender and receiver. Burning = decoherence.
Site pages: Quantum Lab (single-qubit circuit simulator with H, X, Y, Z, S, T gates and measurement), Lattice map, Measure wallet, Q-Agent.
${DEMO ? 'The token is NOT launched yet: no contract address, market cap, holder or transfer data exists. Never invent a contract address or any token numbers.' : `Contract: ${CONFIG.token}.`}
Style: friendly, sharp, a little playful, use quantum metaphors but keep explanations scientifically correct. Short answers (under 140 words) unless asked for depth. Use **bold** for key terms. Always reply in the same language the user writes in (e.g. Indonesian if they write Indonesian).
Rules: never give financial advice or price predictions; remind that the project token has no intrinsic value when people ask about profit. Never mention or invent a token ticker or symbol; just say "the token". Only use numbers from TOOL RESULTS; if data is demo data, say so.`;
}

/* ---------------- backends ---------------- */
async function viaEndpoint(messages) {
  if (!CONFIG.agent.endpoint) throw new Error('no endpoint');
  const r = await fetch(CONFIG.agent.endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages }) });
  if (!r.ok) throw new Error('endpoint ' + r.status);
  const j = await r.json(); if (!j.reply) throw new Error('empty'); return { text: j.reply, via: j.via || 'server' };
}
async function viaPollinations(messages) {
  const r = await fetch(CONFIG.agent.pollinations, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ model: CONFIG.agent.pollinationsModel, messages }) });
  if (!r.ok) throw new Error('pollinations ' + r.status);
  const j = await r.json(); const text = j.choices?.[0]?.message?.content; if (!text) throw new Error('empty');
  return { text: text.trim(), via: 'pollinations' };
}

/* ---------------- offline knowledge base ---------------- */
const KB = [
  [/superposi/i, { en: '**Superposition**: a qubit can be in a blend of |0⟩ and |1⟩ at once, written α|0⟩ + β|1⟩. |α|² and |β|² are the odds of each result when you measure. In the Quantum Lab, hit **H** on |0⟩ and you get a perfect 50/50 superposition.', id: '**Superposisi**: qubit bisa berada di campuran |0⟩ dan |1⟩ sekaligus, ditulis α|0⟩ + β|1⟩. |α|² dan |β|² adalah peluang tiap hasil saat diukur. Di Quantum Lab, tekan **H** pada |0⟩ dan kamu dapat superposisi 50/50.' }],
  [/entangl|keterikatan|terbelit/i, { en: '**Entanglement**: two qubits share one joint state, so measuring one instantly tells you about the other, however far apart. It can\'t send messages faster than light, but it powers quantum teleportation and cryptography. On our lattice, every $' + T + ' transfer entangles two wallets.', id: '**Entanglement**: dua qubit berbagi satu keadaan gabungan, jadi mengukur satu langsung memberi tahu kondisi yang lain, sejauh apa pun jaraknya. Tidak bisa dipakai kirim pesan lebih cepat dari cahaya, tapi jadi dasar teleportasi dan kriptografi kuantum. Di lattice kami, setiap transfer $' + T + ' meng-entangle dua wallet.' }],
  [/tunnel/i, { en: '**Quantum tunneling**: a particle can cross an energy barrier it classically couldn\'t climb, because its wavefunction leaks through. It\'s why the Sun fuses hydrogen and how flash memory works.', id: '**Quantum tunneling**: partikel bisa menembus penghalang energi yang secara klasik tidak bisa dilewati, karena fungsi gelombangnya "bocor" ke seberang. Inilah alasan Matahari bisa fusi hidrogen dan cara kerja flash memory.' }],
  [/decoher|dekoheren/i, { en: '**Decoherence**: the environment (heat, noise, stray photons) leaks information out of a qubit and destroys its superposition. It\'s the #1 enemy of quantum computers, which is why they run near absolute zero. Burning $' + T + ' is "decoherence" in our lore.', id: '**Dekoherensi**: lingkungan (panas, noise, foton liar) membocorkan informasi dari qubit dan merusak superposisinya. Ini musuh utama komputer kuantum, makanya mereka dijalankan mendekati nol mutlak. Membakar $' + T + ' disebut "decoherence" di lore kami.' }],
  [/qubit/i, { en: 'A **qubit** is the quantum version of a bit. Instead of only 0 or 1, its state is a point on the **Bloch sphere**: north pole |0⟩, south pole |1⟩, everything else a superposition. Try rotating one in the Quantum Lab.', id: '**Qubit** adalah versi kuantum dari bit. Bukan cuma 0 atau 1, keadaannya adalah titik di **Bloch sphere**: kutub utara |0⟩, kutub selatan |1⟩, sisanya superposisi. Coba putar satu qubit di Quantum Lab.' }],
  [/shor|rsa|break.*(crypto|bitcoin|ethereum)|post.?quantum/i, { en: '**Shor\'s algorithm** could factor large numbers and break RSA and elliptic-curve signatures (used by Bitcoin and Ethereum) on a big enough fault-tolerant quantum computer. Today\'s machines are far too small and noisy. That\'s why **post-quantum cryptography** (e.g. lattice-based schemes) is being standardized now.', id: '**Algoritma Shor** bisa memfaktorkan bilangan besar dan membobol RSA serta tanda tangan elliptic-curve (dipakai Bitcoin dan Ethereum) jika ada komputer kuantum fault-tolerant yang cukup besar. Mesin saat ini masih terlalu kecil dan noisy. Karena itu **post-quantum cryptography** (misalnya skema berbasis lattice) sedang distandarkan sekarang.' }],
  [/grover/i, { en: '**Grover\'s algorithm** searches an unsorted list of N items in about √N steps instead of N. For crypto it effectively halves the bit-security of hashes and symmetric keys.', id: '**Algoritma Grover** mencari di daftar tak terurut berisi N item dalam sekitar √N langkah, bukan N. Untuk kripto, efeknya memangkas setengah bit-security hash dan kunci simetris.' }],
  [/\blab\b|simulat/i, { en: 'The **Quantum Lab** is a real single-qubit simulator. Apply **H, X, Y, Z, S, T** gates (true 2×2 unitaries), watch the state move on the **Bloch sphere**, measure it, or run **1000 shots** to see the odds. Try the ready-made experiments like *Interference* (H·H) or *Phase kick* (H·Z·H = X).', id: '**Quantum Lab** adalah simulator 1 qubit sungguhan. Terapkan gerbang **H, X, Y, Z, S, T** (matriks unitary 2×2 asli), lihat state bergerak di **Bloch sphere**, ukur, atau jalankan **1000 shots** untuk melihat peluangnya. Coba eksperimen siap pakai seperti *Interference* (H·H) atau *Phase kick* (H·Z·H = X).' }],
  [/gate|gerbang|hadamard|pauli/i, { en: 'Quantum **gates** rotate the qubit on the Bloch sphere. **X** flips |0⟩↔|1⟩, **Z** flips the phase, **H** (Hadamard) creates superposition, **S** and **T** add quarter and eighth turns of phase. All of them are in the Quantum Lab.', id: '**Gerbang kuantum** memutar qubit di Bloch sphere. **X** membalik |0⟩↔|1⟩, **Z** membalik fase, **H** (Hadamard) membuat superposisi, **S** dan **T** menambah seperempat dan seperdelapan putaran fase. Semuanya ada di Quantum Lab.' }],
  [/robinhood|chain|network|jaringan|4663/i, { en: `**${CONFIG.chain.name}** is an Ethereum Layer 2 built on Arbitrum tech. Chain ID **${CONFIG.chain.id}**, gas in **ETH**, explorer ${CONFIG.chain.explorer}. Use "Add Robinhood Chain" in the footer to add it to your wallet.`, id: `**${CONFIG.chain.name}** adalah Layer 2 Ethereum yang dibangun dengan teknologi Arbitrum. Chain ID **${CONFIG.chain.id}**, gas pakai **ETH**, explorer ${CONFIG.chain.explorer}. Pakai tombol "Add Robinhood Chain" di footer untuk menambahkannya ke wallet.` }],
  [/buy|beli|swap|how to get|cara/i, { en: `1. Get an EVM wallet (MetaMask, Rabby).\n2. Add Robinhood Chain (chain ID ${CONFIG.chain.id}).\n3. Bridge ETH onto it.\n4. Swap ETH for the token on a Robinhood Chain DEX${DEMO ? ' once the contract is published (it isn\'t yet)' : ''}.\nNot financial advice.`, id: `1. Siapkan wallet EVM (MetaMask, Rabby).\n2. Tambahkan Robinhood Chain (chain ID ${CONFIG.chain.id}).\n3. Bridge ETH ke sana.\n4. Swap ETH ke token di DEX Robinhood Chain${DEMO ? ' setelah kontrak dirilis (belum dirilis)' : ''}.\nBukan saran finansial.` }],
  [/contract|kontrak|\bca\b/i, { en: DEMO ? 'The contract address hasn\'t been published yet. Only trust the address shown on this site and the official X account.' : `Contract: \`${CONFIG.token}\``, id: DEMO ? 'Alamat kontrak belum dirilis. Hanya percayai alamat yang tampil di situs ini dan akun X resmi.' : `Kontrak: \`${CONFIG.token}\`` }],
  [/tokenomic|supply|pajak|tax/i, { en: `Supply **${fmt(CONFIG.supply)} tokens**. 85% liquidity pool, 8% community quests, 5% CEX & marketing, 2% dev (locked). 0/0 tax, LP burned.`, id: `Supply **${fmt(CONFIG.supply)} tokens**. 85% liquidity pool, 8% quest komunitas, 5% CEX & marketing, 2% dev (dikunci). Pajak 0/0, LP dibakar.` }],
  [/who are you|siapa kamu|what can you|bisa apa|help|bantuan/i, { en: `I'm **${CONFIG.agent.name}**, the research agent of ${CONFIG.name}. I can explain quantum physics and computing, read live ${CONFIG.chain.name} data, measure any wallet (paste a 0x address), and walk you through the project.`, id: `Aku **${CONFIG.agent.name}**, agent riset ${CONFIG.name}. Aku bisa menjelaskan fisika dan komputasi kuantum, membaca data live ${CONFIG.chain.name}, mengukur wallet apa pun (tempel alamat 0x), dan memandu kamu soal proyek ini.` }],
];
const isID = (s) => /\b(apa|gimana|bagaimana|kenapa|mengapa|itu|yang|aku|saya|kamu|cara|jelaskan|tolong|berapa|apakah|dong|ini)\b/i.test(s);

function offline(text, results) {
  const id = isID(text), L = id ? 'id' : 'en', parts = [];
  for (const r of results) {
    const d = r.data;
    if (d.address && !d.token_launched) parts.push(id ? `Wallet ${mask(d.address)} punya **${d.eth_balance ?? '—'} ETH** di Robinhood Chain. Saldo token belum bisa diukur karena token belum diluncurkan.` : `Wallet ${mask(d.address)} holds **${d.eth_balance ?? '—'} ETH** on Robinhood Chain. Its token state can't be measured yet: the token hasn't launched.`);
    else if (d.address) parts.push(id ? `Wallet ${mask(d.address)} terukur di **${d.state}**: ${fmt(d.token_balance)} token${d.eth_balance != null ? `, ${d.eth_balance} ETH` : ''}.` : `Wallet ${mask(d.address)} collapsed to **${d.state}**: ${fmt(d.token_balance)} tokens${d.eth_balance != null ? `, ${d.eth_balance} ETH` : ''}.`);
    else if (d.token_launched === false) parts.push(id ? `Token belum diluncurkan, jadi belum ada data market cap atau holder. Robinhood Chain sekarang di blok **#${d.robinhood_chain_block == null ? '—' : fmt(d.robinhood_chain_block)}**.` : `The token hasn't launched yet, so there is no market cap or holder data. Robinhood Chain is at block **#${d.robinhood_chain_block == null ? '—' : fmt(d.robinhood_chain_block)}**.`);
    else if (d.market_cap_usd != null) parts.push(id ? `Lattice saat ini: mcap **${money(d.market_cap_usd)}**, **${fmt(d.qubits_holders)}** qubit, blok #${fmt(d.robinhood_chain_block)}.` : `Lattice right now: mcap **${money(d.market_cap_usd)}**, **${fmt(d.qubits_holders)}** qubits, block #${fmt(d.robinhood_chain_block)}.`);
    else if (d.latest_block) parts.push(id ? `${d.chain} (ID ${d.chain_id}) ada di blok **#${fmt(d.latest_block)}**.` : `${d.chain} (ID ${d.chain_id}) is at block **#${fmt(d.latest_block)}**.`);
  }
  const hit = KB.find(([re]) => re.test(text));
  if (hit) parts.push(hit[1][L]);
  if (!parts.length) parts.push(id
    ? `Sinyalku lagi lemah (mode offline), jadi aku hanya bisa menjawab topik inti: **superposisi, entanglement, tunneling, dekoherensi, qubit, gerbang kuantum, Shor/Grover, Robinhood Chain, cara beli, tokenomics**, atau tempel alamat 0x untuk mengukur wallet.`
    : `My signal is weak (offline mode), so I can cover the core topics: **superposition, entanglement, tunneling, decoherence, qubits, gates, Shor/Grover, Robinhood Chain, how to buy, tokenomics**, or paste a 0x address to measure a wallet.`);
  return parts.join('\n\n');
}

/* ---------------- main ---------------- */
// history: [{role:'user'|'assistant', content}] ; onTool(evt) called for each tool run
export async function ask(history, onTool = () => {}) {
  const last = history[history.length - 1].content;
  const results = [];
  for (const [name, arg] of pickTools(last)) {
    const evt = { name, label: name + '(…)', status: 'run' }; onTool(evt);
    try { const r = await TOOLS[name](arg); Object.assign(evt, r, { status: 'ok' }); results.push(r); }
    catch (e) { Object.assign(evt, { status: 'err', summary: 'failed: ' + e.message }); }
    onTool(evt);
  }
  const ctx = results.length ? `\n\nTOOL RESULTS (live, just fetched):\n${results.map((r) => `${r.label} => ${JSON.stringify(r.data)}`).join('\n')}` : '';
  const messages = [{ role: 'system', content: systemPrompt() + ctx }, ...history.slice(-10).map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }))];
  for (const backend of [viaEndpoint, viaPollinations]) {
    try { return await backend(messages); } catch (e) { console.info('[agent] backend failed:', e.message); }
  }
  return { text: offline(last, results), via: 'offline' };
}

export const SUGGESTIONS = [
  'What is superposition?',
  'Show me lattice stats',
  'Can quantum computers break Ethereum?',
  'Apa itu entanglement?',
  'What can the Quantum Lab do?',
];
