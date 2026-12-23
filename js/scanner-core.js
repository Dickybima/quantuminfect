// Token Scanner: real security + market data for any token on Base.
//   security: GoPlus Security API (chain id from CONFIG.chain.id)
//   market:   DexScreener
// The score is a transparent heuristic: every deduction is listed in `checks`.
import { CONFIG, fmt } from './common.js';

const GOPLUS = `https://api.gopluslabs.io/api/v1/token_security/${CONFIG.chain.id}?contract_addresses=`;
const DS_TOKEN = 'https://api.dexscreener.com/latest/dex/tokens/';
const DS_SEARCH = 'https://api.dexscreener.com/latest/dex/search?q=';
const BURN = /^0x0{40}$|^0x0{36}dead$/i;

const cache = new Map();
const flag = (v) => v === '1' || v === 1;
const num = (v) => (v === '' || v == null ? null : Number(v));

export const fmtUsd = (n) => n == null ? '—' : n >= 1e9 ? `$${(n / 1e9).toFixed(2)}B` : n >= 1e6 ? `$${(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `$${(n / 1e3).toFixed(1)}K` : `$${n.toFixed(2)}`;
export const fmtPrice = (p) => { if (p == null || isNaN(p)) return '—'; if (p >= 1) return '$' + p.toFixed(4); const s = p.toFixed(20); const z = s.match(/^0\.(0*)/)[1].length; return '$' + p.toFixed(Math.min(z + 4, 18)); };
export const pct = (f) => (f == null ? '—' : `${(f * 100).toFixed(f * 100 < 1 ? 2 : 1)}%`);

export async function searchTokens(q) {
  const d = await (await fetch(DS_SEARCH + encodeURIComponent(q))).json();
  const seen = new Set();
  return (d.pairs || []).filter((p) => p.chainId === CONFIG.chain.dexscreener).sort((a, b) => (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0))
    .filter((p) => !seen.has(p.baseToken.address.toLowerCase()) && seen.add(p.baseToken.address.toLowerCase()))
    .slice(0, 8).map((p) => ({ address: p.baseToken.address, name: p.baseToken.name, symbol: p.baseToken.symbol, liquidity: p.liquidity?.usd, mcap: p.marketCap || p.fdv, image: p.info?.imageUrl }));
}

async function market(addr) {
  const d = await (await fetch(DS_TOKEN + addr)).json();
  const pairs = (d.pairs || []).filter((p) => p.chainId === CONFIG.chain.dexscreener && p.baseToken.address.toLowerCase() === addr.toLowerCase());
  if (!pairs.length) return null;
  const p = pairs.sort((a, b) => (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0))[0];
  return {
    price: num(p.priceUsd), mcap: p.marketCap || p.fdv || null, fdv: p.fdv || null, liquidity: p.liquidity?.usd ?? null,
    totalLiquidity: pairs.reduce((s, x) => s + (x.liquidity?.usd || 0), 0), pairs: pairs.length,
    volume24: p.volume?.h24 ?? null, change24: p.priceChange?.h24 ?? null, buys24: p.txns?.h24?.buys ?? null, sells24: p.txns?.h24?.sells ?? null,
    createdAt: p.pairCreatedAt || null, dex: p.dexId, url: p.url, image: p.info?.imageUrl || null,
    socials: [...(p.info?.websites || []).map((w) => ({ label: w.label || 'Website', url: w.url })), ...(p.info?.socials || []).map((s) => ({ label: s.type, url: s.url }))],
  };
}

async function security(addr) {
  const d = await (await fetch(GOPLUS + addr)).json();
  if (d.code !== 1) throw new Error(d.message || 'GoPlus error');
  return d.result?.[addr.toLowerCase()] || null;
}

/** Score 0-100 (higher = safer) with every check explained. */
export function score(s, m) {
  const checks = [];
  let pts = 100;
  const add = (status, title, detail, penalty = 0) => { checks.push({ status, title, detail, penalty }); pts -= penalty; };
  const buyTax = num(s.buy_tax), sellTax = num(s.sell_tax);

  // --- trading traps
  if (flag(s.is_honeypot)) add('bad', 'Honeypot', 'Simulated sells fail: you can buy but you cannot sell.', 100);
  else add('ok', 'Not a honeypot', 'Buy and sell both simulate successfully.');
  if (flag(s.cannot_buy)) add('bad', 'Buying blocked', 'The contract can stop people from buying.', 40);
  if (flag(s.cannot_sell_all)) add('bad', 'Cannot sell everything', 'Holders are blocked from selling their full balance.', 30);
  if (s.honeypot_with_same_creator && num(s.honeypot_with_same_creator) > 0) add('bad', 'Creator made honeypots before', `${s.honeypot_with_same_creator} earlier honeypot(s) from the same deployer.`, 25);

  // --- taxes
  const maxTax = Math.max(buyTax || 0, sellTax || 0);
  if (buyTax == null && sellTax == null) add('warn', 'Tax unknown', 'Buy/sell tax could not be simulated.', 5);
  else if (maxTax > 0.1) add('bad', `High tax ${pct(buyTax)} / ${pct(sellTax)}`, 'Buy / sell tax above 10% eats most trades.', 25);
  else if (maxTax > 0.03) add('warn', `Tax ${pct(buyTax)} / ${pct(sellTax)}`, 'Buy / sell tax above 3%.', 10);
  else if (maxTax > 0) add('warn', `Low tax ${pct(buyTax)} / ${pct(sellTax)}`, 'Small buy / sell tax.', 3);
  else add('ok', 'No tax', 'Buy and sell tax are 0%.');
  if (flag(s.slippage_modifiable)) add('bad', 'Tax can be changed', 'The owner can raise the tax at any time, even to 100%.', 15);
  if (flag(s.personal_slippage_modifiable)) add('bad', 'Per-wallet tax', 'The owner can set a special tax for individual wallets.', 10);

  // --- owner powers
  if (flag(s.is_open_source)) add('ok', 'Verified source code', 'The contract code is public and verified.');
  else add('bad', 'Unverified contract', 'Source code is not verified on the explorer (or not indexed yet), so nobody can check what it does.', 25);
  if (flag(s.is_mintable)) add('warn', 'Mintable', 'New tokens can be created, diluting holders.', 15);
  if (flag(s.hidden_owner)) add('bad', 'Hidden owner', 'An owner keeps control even if ownership looks renounced.', 20);
  if (flag(s.can_take_back_ownership)) add('bad', 'Ownership can be reclaimed', 'Renounced ownership can be taken back.', 20);
  if (flag(s.owner_change_balance)) add('bad', 'Owner can edit balances', 'The owner can change anyone\'s balance.', 30);
  if (flag(s.selfdestruct)) add('bad', 'Self-destruct', 'The contract can delete itself.', 20);
  if (flag(s.transfer_pausable)) add('warn', 'Transfers can be paused', 'The owner can freeze all trading.', 15);
  if (flag(s.is_blacklisted)) add('warn', 'Blacklist', 'The owner can block specific wallets from trading.', 10);
  if (flag(s.is_whitelisted)) add('warn', 'Whitelist', 'Some wallets get special trading rights.', 5);
  if (flag(s.is_proxy)) add('warn', 'Upgradeable proxy', 'The contract logic can be replaced later.', 10);
  if (flag(s.external_call)) add('warn', 'External calls', 'The contract calls other contracts during transfers.', 5);
  if (flag(s.trading_cooldown)) add('warn', 'Trading cooldown', 'Wallets must wait between trades.', 5);
  if (flag(s.is_anti_whale) && flag(s.anti_whale_modifiable)) add('warn', 'Adjustable max wallet', 'The owner can change the max buy / wallet size.', 5);
  const ownerless = !s.owner_address || BURN.test(s.owner_address);
  if (ownerless && !flag(s.hidden_owner)) add('ok', 'No active owner', 'Ownership is renounced or was never set.');

  // --- holder concentration (excluding burn, locked and DEX pool contracts)
  const poolAddrs = new Set((s.dex || []).flatMap((x) => [x.pair, x.pool_manager]).filter(Boolean).map((a) => a.toLowerCase()));
  const holders = (s.holders || []).map((h) => ({ ...h, percent: num(h.percent) || 0, kind: BURN.test(h.address) ? 'burn' : flag(h.is_locked) ? 'locked' : poolAddrs.has(h.address.toLowerCase()) ? 'pool' : h.is_contract ? 'contract' : 'wallet' }));
  const top10 = holders.filter((h) => h.kind === 'wallet' || h.kind === 'contract').slice(0, 10).reduce((a, h) => a + h.percent, 0);
  const biggest = holders.filter((h) => h.kind === 'wallet').reduce((a, h) => Math.max(a, h.percent), 0);
  if (top10 > 0.5) add('bad', `Top 10 hold ${pct(top10)}`, 'A few wallets control most of the supply.', 20);
  else if (top10 > 0.3) add('warn', `Top 10 hold ${pct(top10)}`, 'Supply is fairly concentrated.', 10);
  else if (holders.length) add('ok', `Top 10 hold ${pct(top10)}`, 'Supply is well distributed.');
  if (biggest > 0.15) add('warn', `Largest wallet ${pct(biggest)}`, 'One wallet could crash the price by selling.', 5);
  const creatorPct = Math.max(num(s.creator_percent) || 0, num(s.owner_percent) || 0);
  if (creatorPct > 0.05) add('warn', `Creator / owner hold ${pct(creatorPct)}`, 'The team still holds a large share.', 10);
  const holderCount = num(s.holder_count) || null; // GoPlus says 0 until it has indexed the token
  if (holderCount != null && holderCount < 50) add('warn', `Only ${fmt(holderCount)} holders`, 'Very few holders: early or inactive.', 10);

  // --- liquidity
  const lp = s.lp_holders || [];
  const lpSafe = lp.reduce((a, h) => a + ((flag(h.is_locked) || BURN.test(h.address)) ? num(h.percent) || 0 : 0), 0);
  if (!flag(s.is_in_dex) && !m) add('bad', 'Not tradable', 'No DEX pool found for this token.', 15);
  else if (lp.length) {
    if (lpSafe >= 0.9) add('ok', `Liquidity ${pct(lpSafe)} locked / burned`, 'The pool cannot be pulled.');
    else if (lpSafe >= 0.5) add('warn', `Liquidity ${pct(lpSafe)} locked / burned`, 'Part of the pool can still be withdrawn.', 8);
    else add('bad', `Liquidity ${pct(lpSafe)} locked / burned`, 'Most liquidity can be withdrawn at any time (rug-pull risk).', 15);
  }
  if (m) {
    const L = m.totalLiquidity;
    if (L < 5_000) add('bad', `Liquidity ${fmtUsd(L)}`, 'Extremely thin pool: big price impact, easy to manipulate.', 15);
    else if (L < 25_000) add('warn', `Liquidity ${fmtUsd(L)}`, 'Thin pool: expect price impact on larger trades.', 7);
    else add('ok', `Liquidity ${fmtUsd(L)}`, 'Pool depth is reasonable.');
    if (m.createdAt) {
      const h = (Date.now() - m.createdAt) / 3.6e6;
      if (h < 24) add('warn', 'Less than 24h old', 'Brand-new tokens carry the most risk.', 10);
      else if (h < 24 * 7) add('warn', 'Less than a week old', 'Still a very young token.', 4);
    }
  }

  const value = Math.max(0, Math.min(100, Math.round(pts)));
  const verdict = flag(s.is_honeypot) ? 'HONEYPOT' : value >= 80 ? 'LOW RISK' : value >= 50 ? 'CAUTION' : 'HIGH RISK';
  const color = verdict === 'LOW RISK' ? '#17912f' : verdict === 'CAUTION' ? '#c98a00' : '#e0384f';
  const order = { bad: 0, warn: 1, ok: 2 };
  checks.sort((a, b) => order[a.status] - order[b.status] || b.penalty - a.penalty);
  return { value, verdict, color, checks, holders: holders.slice(0, 10), top10, lpSafe };
}

export async function scanToken(addr) {
  const key = addr.toLowerCase();
  const hit = cache.get(key); if (hit && Date.now() - hit.at < 60_000) return hit.res;
  const [sec, mkt] = await Promise.all([security(addr), market(addr).catch(() => null)]);
  if (!sec || !Object.keys(sec).length) return null;
  const res = {
    address: addr, name: sec.token_name || '?', symbol: sec.token_symbol || '?', supply: num(sec.total_supply), holderCount: num(sec.holder_count) || null,
    creator: sec.creator_address || null, owner: sec.owner_address || null, buyTax: num(sec.buy_tax), sellTax: num(sec.sell_tax),
    market: mkt, ...score(sec, mkt),
  };
  cache.set(key, { at: Date.now(), res });
  return res;
}
