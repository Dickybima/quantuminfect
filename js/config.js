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
  x: 'https://x.com/',  // project X account
  telegram: '',

  cureBurnAmount: 10_000,   // tokens to burn for instant immunity
  healingHours: 12,         // vaccine healing window
  dead: '0x000000000000000000000000000000000000dEaD',

  chain: {
    id: 4663,
    hex: '0x1237',
    name: 'Robinhood Chain',
    rpc: 'https://rpc.mainnet.chain.robinhood.com',
    explorer: 'https://robinhoodchain.blockscout.com',
  },

  // Strains break out at market-cap milestones.
  strains: [
    { id: 'qv0', code: 'QV-0', name: 'Superposition', role: 'The host', color: '#7b3fe4', unlockMcap: 0,
      desc: 'The host strain. It is in your wallet and not in your wallet, until you check the chart. Then it is definitely in your wallet.' },
    { id: 'qv1', code: 'QV-1', name: 'Entanglement', role: 'Variant 1', color: '#12b5c9', unlockMcap: 150_000,
      desc: 'Two wallets, one fate. Every transfer ties sender and receiver together. Pump one and the other feels it instantly.' },
    { id: 'qv2', code: 'QV-2', name: 'Tunneling', role: 'Variant 2', color: '#2fcf4f', unlockMcap: 500_000,
      desc: 'Walks straight through barriers: bridges, walls of FUD, the 2am sell button. Nothing contains it.' },
    { id: 'qv3', code: 'QV-3', name: 'Many Worlds', role: 'Variant 3', color: '#e0384f', unlockMcap: 1_500_000,
      desc: 'Every timeline where you sold is the bad timeline. The endgame strain. Splits the outbreak into infinite copies.' },
  ],
};
