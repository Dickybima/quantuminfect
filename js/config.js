// ============================================================
//  QUANTUM INFECT — edit this file when the token launches.
//  While `token` is empty the whole site runs in DEMO mode
//  (simulated data + a "DEMO DATA" badge in the corner).
// ============================================================
export const CONFIG = {
  name: 'QUANTUM INFECT',
  ticker: 'QNFT',
  token: '',            // ERC-20 contract on Robinhood Chain, e.g. '0xabc…'
  decimals: 18,
  supply: 1_000_000_000,

  buyUrl: '',           // DEX swap link
  chartUrl: '',         // DexScreener / chart link
  x: '',               // project X profile, e.g. 'https://x.com/yourproject' (link shows in the footer once set)
  telegram: '',

  chain: {
    id: 4663,
    hex: '0x1237',
    name: 'Robinhood Chain',
    rpc: 'https://rpc.mainnet.chain.robinhood.com',
    explorer: 'https://robinhoodchain.blockscout.com',
  },

  // Optional: WalletConnect project id (free at https://cloud.reown.com). Adds a
  // "WalletConnect" option (QR code / mobile wallets) to the Connect Wallet picker.
  walletConnectProjectId: '',

  // Q-AGENT: the AI agent. It tries each backend in order.
  //  1. `endpoint`: your own serverless function (api/agent.js, holds the API key server-side)
  //  2. Pollinations free API (no key, rate-limited per visitor)
  //  3. built-in offline knowledge base
  agent: {
    name: 'Q-AGENT',
    endpoint: '/api/agent',
    pollinations: 'https://text.pollinations.ai/openai',
    pollinationsModel: 'openai-fast',
  },

  // Quantum eras: each one unlocks at a market-cap milestone.
  eras: [
    { id: 'e1', code: 'ERA-1', name: 'Qubit', role: 'Genesis', color: '#7b3fe4', unlockMcap: 0,
      desc: 'The first qubit comes online. Q-AGENT goes live, the Quantum Lab opens and every holder becomes a qubit on the lattice.',
      unlocks: ['Q-AGENT v1', 'Quantum Lab', 'Measure wallet'] },
    { id: 'e2', code: 'ERA-2', name: 'Entanglement', role: 'Phase 2', color: '#12b5c9', unlockMcap: 150_000,
      desc: 'Qubits start talking. The entanglement map goes fully on-chain and Q-AGENT starts posting live lattice reports on X.',
      unlocks: ['Live entanglement map', 'Agent on X', 'Holder leaderboard'] },
    { id: 'e3', code: 'ERA-3', name: 'Error Correction', role: 'Phase 3', color: '#2fcf4f', unlockMcap: 500_000,
      desc: 'Noise gets tamed. Q-AGENT gains on-chain skills: alerts, wallet analysis and lattice health checks.',
      unlocks: ['Agent alerts', 'Wallet analysis', 'Telegram agent'] },
    { id: 'e4', code: 'ERA-4', name: 'Quantum Advantage', role: 'Phase 4', color: '#e0384f', unlockMcap: 1_500_000,
      desc: 'The lattice outperforms the classical world. Multi-qubit lab, agent-run quests and cross-chain tunneling.',
      unlocks: ['Multi-qubit lab', 'Agent quests', 'Cross-chain tunneling'] },
  ],
};
