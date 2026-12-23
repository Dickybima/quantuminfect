// ============================================================
//  QUANTUM INFECT — site configuration.
//  Network: Base (chain ID 8453).
//  $INFECT on Base: set `token` (and `chartUrl`) below once the Base contract is
//  published. While `token` is empty, every $INFECT section stays hidden.
// ============================================================
export const CONFIG = {
  name: 'QUANTUM INFECT',
  ticker: 'INFECT',
  token: '',            // $INFECT contract on Base (coming soon)
  decimals: 18,
  supply: 1_000_000_000,

  buyUrl: '',           // DEX swap link
  chartUrl: '',         // DexScreener chart link for $INFECT on Base
  x: 'https://x.com/quantuminfect', // project X profile (nav icon + footer link)
  telegram: '',

  chain: {
    id: 8453,
    hex: '0x2105',
    name: 'Base',
    rpc: 'https://mainnet.base.org',
    explorer: 'https://basescan.org',             // links for addresses, tokens, txs
    api: 'https://base.blockscout.com',            // Blockscout API (holder counts)
    dexscreener: 'base',                           // DexScreener chain id
  },

  // Optional: WalletConnect project id (free at https://cloud.reown.com). Adds a
  // "WalletConnect" option (QR code / mobile wallets) to the Connect Wallet picker.
  walletConnectProjectId: '',

  // Q-AGENT: online AI agent. Every answer comes from `endpoint`, the serverless
  // function api/agent.js, which keeps the LLM API key on the server
  // (set GROQ_API_KEY or OPENROUTER_API_KEY in Vercel → Settings → Environment Variables).
  agent: {
    name: 'Q-AGENT',
    endpoint: '/api/agent',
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
