// Multi-wallet connect for Robinhood Chain.
//  - EIP-6963: every injected wallet the visitor has installed announces itself (MetaMask, Rabby, OKX, …)
//  - Popular wallets that aren't installed: install link on desktop, "open in wallet app" deep link on mobile
//  - Optional WalletConnect (QR / mobile) when CONFIG.walletConnectProjectId is set
import { CONFIG, $, $$, esc, mask, toast, copy, sfx, setProvider, getProvider, ensureChain, ethBalance } from './common.js';

const SAVE = 'qWallet';
const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
const here = () => location.host + location.pathname + location.search;
const hereUrl = () => location.href;

// Known wallets (no brand artwork is bundled: each gets a coloured letter tile unless the wallet supplies its own icon).
const KNOWN = [
  { rdns: 'io.metamask', name: 'MetaMask', color: '#f6851b', install: 'https://metamask.io/download/', mobile: () => `https://metamask.app.link/dapp/${here()}` },
  { rdns: 'io.rabby', name: 'Rabby', color: '#7084ff', install: 'https://rabby.io/' },
  { rdns: 'com.coinbase.wallet', name: 'Coinbase Wallet', color: '#0052ff', install: 'https://www.coinbase.com/wallet/downloads', mobile: () => `https://go.cb-w.com/dapp?cb_url=${encodeURIComponent(hereUrl())}` },
  { rdns: 'com.okex.wallet', name: 'OKX Wallet', color: '#12121a', install: 'https://www.okx.com/web3', mobile: () => `okx://wallet/dapp/url?dappUrl=${encodeURIComponent(hereUrl())}` },
  { rdns: 'com.trustwallet.app', name: 'Trust Wallet', color: '#3375bb', install: 'https://trustwallet.com/download', mobile: () => `https://link.trustwallet.com/open_url?coin_id=60&url=${encodeURIComponent(hereUrl())}` },
  { rdns: 'app.phantom', name: 'Phantom', color: '#ab9ff2', install: 'https://phantom.com/download', mobile: () => `https://phantom.app/ul/browse/${encodeURIComponent(hereUrl())}?ref=${encodeURIComponent(location.origin)}` },
  { rdns: 'com.bitget.web3', name: 'Bitget Wallet', color: '#00f0ff', install: 'https://web3.bitget.com/en/wallet-download' },
  { rdns: 'me.rainbow', name: 'Rainbow', color: '#ff5ca0', install: 'https://rainbow.me/download' },
  { rdns: 'io.zerion.wallet', name: 'Zerion', color: '#2962ef', install: 'https://zerion.io/download' },
  { rdns: 'com.brave.wallet', name: 'Brave Wallet', color: '#fb542b', install: 'https://brave.com/wallet/' },
];

/* ---------- EIP-6963 discovery ---------- */
const found = new Map(); // rdns -> { info, provider }
window.addEventListener('eip6963:announceProvider', (e) => {
  const { info, provider } = e.detail || {};
  if (!info?.rdns || !provider) return;
  found.set(info.rdns, { info, provider });
  const modal = document.getElementById('wallet-modal');
  if (modal && !modal.classList.contains('hide')) renderList();
});
window.dispatchEvent(new Event('eip6963:requestProvider'));

const tile = (name, color, icon) => icon
  ? `<img class="w-ico" src="${esc(icon)}" alt="">`
  : `<span class="w-ico" style="background:${color}">${esc(name[0])}</span>`;

/* ---------- state ---------- */
let account = null, current = null; // current = { rdns, name, provider }
const listeners = new Set();
export const onAccount = (fn) => (listeners.add(fn), fn(account));
export const getAccount = () => account;

function setAccount(a) {
  account = a || null;
  listeners.forEach((fn) => fn(account));
  renderButton();
}

function attach(w) {
  current = w; setProvider(w.provider);
  w.provider.on?.('accountsChanged', (accs) => { if (current?.provider !== w.provider) return; accs?.length ? setAccount(accs[0]) : disconnect(); });
  w.provider.on?.('chainChanged', () => current?.provider === w.provider && renderButton());
}

async function connectWith(w) {
  try {
    $('#wallet-status').textContent = `Waiting for ${w.name}…`;
    const [a] = await w.provider.request({ method: 'eth_requestAccounts' });
    attach(w); localStorage[SAVE] = w.rdns;
    setAccount(a); closeModal(); sfx('one');
    toast(`${w.name} connected`);
    try { await ensureChain(); } catch { toast('Switch to Robinhood Chain in your wallet', true); }
    renderButton();
  } catch (e) {
    $('#wallet-status').textContent = e?.code === 4001 ? 'Request rejected in the wallet.' : (e?.message || 'Connection failed.').slice(0, 120);
    sfx('fail');
  }
}

async function connectWalletConnect() {
  const pid = CONFIG.walletConnectProjectId;
  try {
    $('#wallet-status').textContent = 'Loading WalletConnect…';
    const { EthereumProvider } = await import('https://esm.sh/@walletconnect/ethereum-provider@2.26.2');
    const provider = await EthereumProvider.init({
      projectId: pid, optionalChains: [CONFIG.chain.id], showQrModal: true, rpcMap: { [CONFIG.chain.id]: CONFIG.chain.rpc },
      metadata: { name: CONFIG.name, description: 'Quantum lab on Robinhood Chain', url: location.origin, icons: [] },
    });
    closeModal();
    await provider.connect();
    const w = { rdns: 'walletconnect', name: 'WalletConnect', provider };
    attach(w); localStorage[SAVE] = 'walletconnect';
    setAccount(provider.accounts[0]); toast('WalletConnect connected'); sfx('one');
  } catch (e) { openModal(); $('#wallet-status').textContent = 'WalletConnect failed: ' + (e?.message || e).toString().slice(0, 100); }
}

export async function disconnect() {
  try { if (current?.rdns === 'walletconnect') await current.provider.disconnect(); } catch {}
  try { await current?.provider?.request?.({ method: 'wallet_revokePermissions', params: [{ eth_accounts: {} }] }); } catch {}
  current = null; setProvider(null); localStorage.removeItem(SAVE); setAccount(null); closeMenu();
}

/* ---------- modal ---------- */
function renderList() {
  const det = [...found.values()];
  const detRdns = new Set(det.map((d) => d.info.rdns));
  // legacy injected wallet that doesn't speak EIP-6963
  const legacy = !det.length && window.ethereum ? [{ info: { rdns: 'injected', name: 'Browser Wallet', icon: null }, provider: window.ethereum }] : [];
  const installed = [...det, ...legacy];
  const others = KNOWN.filter((k) => !detRdns.has(k.rdns));
  $('#w-installed').innerHTML = installed.length
    ? installed.map((d, i) => `<button class="w-opt" data-i="${i}">${tile(d.info.name, '#7b3fe4', d.info.icon)}<b>${esc(d.info.name)}</b><span class="tag" style="--c:var(--g-700)">DETECTED</span></button>`).join('')
    : `<p class="muted" style="font-size:14px;margin:0">No browser wallet found${isMobile ? '. Open this site inside a wallet app below.' : '. Install one below, or use WalletConnect.'}</p>`;
  $$('#w-installed [data-i]').forEach((b) => (b.onclick = () => { const d = installed[+b.dataset.i]; connectWith({ rdns: d.info.rdns, name: d.info.name, provider: d.provider }); }));
  $('#w-others').innerHTML = others.map((k) => {
    const href = isMobile && k.mobile ? k.mobile() : k.install;
    const label = isMobile && k.mobile ? 'OPEN APP' : 'INSTALL';
    return `<a class="w-opt" href="${esc(href)}" target="_blank" rel="noopener">${tile(k.name, k.color)}<b>${esc(k.name)}</b><span class="tag">${label}</span></a>`;
  }).join('');
  const wc = $('#w-wc');
  wc.classList.toggle('hide', !CONFIG.walletConnectProjectId);
  wc.onclick = connectWalletConnect;
}
function ensureModal() {
  if ($('#wallet-modal')) return;
  document.body.insertAdjacentHTML('beforeend', `
  <div class="w-backdrop hide" id="wallet-modal">
    <div class="card w-modal" role="dialog" aria-modal="true" aria-label="Connect a wallet">
      <div class="row spread"><h3>Connect a wallet</h3><button class="icon-btn" id="w-close" aria-label="Close">✕</button></div>
      <p class="muted" style="font-size:14px;margin:6px 0 0">Robinhood Chain · chain ID ${CONFIG.chain.id}. The site only reads your address and asks to switch network. It never moves funds by itself.</p>
      <div class="w-sec">Installed</div><div class="w-list" id="w-installed"></div>
      <button class="w-opt hide" id="w-wc"><span class="w-ico" style="background:#3b99fc">W</span><b>WalletConnect</b><span class="tag">QR · MOBILE</span></button>
      <div class="w-sec">${isMobile ? 'Open in a wallet app' : 'More wallets'}</div><div class="w-list" id="w-others"></div>
      <div class="err" id="wallet-status"></div>
    </div>
  </div>`);
  $('#wallet-modal').onclick = (e) => { if (e.target.id === 'wallet-modal') closeModal(); };
  $('#w-close').onclick = closeModal;
  addEventListener('keydown', (e) => e.key === 'Escape' && closeModal());
}
export function openModal() {
  ensureModal(); window.dispatchEvent(new Event('eip6963:requestProvider'));
  $('#wallet-status').textContent = ''; renderList(); $('#wallet-modal').classList.remove('hide');
}
function closeModal() { $('#wallet-modal')?.classList.add('hide'); }

/* ---------- nav button + menu ---------- */
async function renderButton() {
  const btn = $('#wallet-btn'); if (!btn) return;
  if (!account) { btn.className = 'btn violet sm'; btn.innerHTML = '◈ Connect Wallet'; return; }
  let wrong = false;
  try { wrong = (await getProvider()?.request({ method: 'eth_chainId' })) !== CONFIG.chain.hex; } catch {}
  btn.className = 'btn ghost sm wallet-on' + (wrong ? ' wrong' : '');
  btn.innerHTML = `<i class="w-dot"></i>${wrong ? 'Wrong network' : mask(account)}`;
}
function closeMenu() { $('#wallet-menu')?.remove(); }
async function openMenu() {
  closeMenu();
  const eth = await ethBalance(account);
  const wrong = $('#wallet-btn').classList.contains('wrong');
  document.body.insertAdjacentHTML('beforeend', `<div class="card w-menu" id="wallet-menu">
    <div class="muted" style="font-size:12px">${esc(current?.name || 'Wallet')}</div>
    <div class="mono" style="font-weight:700;margin:4px 0 2px">${mask(account)}</div>
    <div class="muted" style="font-size:13px">${eth == null ? '—' : eth} ETH on Robinhood Chain</div>
    ${wrong ? '<button class="btn violet sm block mt" data-act="switch">Switch to Robinhood Chain</button>' : ''}
    <button class="w-item" data-act="copy">⧉ Copy address</button>
    <a class="w-item" target="_blank" rel="noopener" href="${CONFIG.chain.explorer}/address/${account}">↗ View on explorer</a>
    <button class="w-item bad" data-act="out">⏻ Disconnect</button></div>`);
  const m = $('#wallet-menu'), r = $('#wallet-btn').getBoundingClientRect();
  m.style.top = r.bottom + 10 + 'px'; m.style.right = Math.max(12, innerWidth - r.right) + 'px';
  m.onclick = async (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'copy') { copy(account, 'Address copied'); closeMenu(); }
    if (act === 'switch') { try { await ensureChain(); renderButton(); closeMenu(); } catch { toast('Request rejected', true); } }
    if (act === 'out') { disconnect(); toast('Disconnected'); }
  };
  setTimeout(() => addEventListener('click', function off(e) { if (!e.target.closest('#wallet-menu, #wallet-btn')) { closeMenu(); removeEventListener('click', off); } }), 0);
}

export function mountWalletButton() {
  const btn = $('#wallet-btn');
  btn.onclick = () => (account ? ($('#wallet-menu') ? closeMenu() : openMenu()) : openModal());
  renderButton();
  // silent reconnect to the last wallet (no popup: eth_accounts only)
  const saved = localStorage[SAVE];
  if (saved && saved !== 'walletconnect') setTimeout(async () => {
    const d = found.get(saved) || (saved === 'injected' && window.ethereum ? { info: { rdns: 'injected', name: 'Browser Wallet' }, provider: window.ethereum } : null);
    if (!d) return;
    try { const [a] = await d.provider.request({ method: 'eth_accounts' }); if (a) { attach({ rdns: saved, name: d.info.name, provider: d.provider }); setAccount(a); } } catch {}
  }, 400);
}

/** Resolve a connected account, opening the wallet picker if needed. */
export function requireAccount() {
  if (account) return Promise.resolve(account);
  openModal();
  return new Promise((res, rej) => {
    const fn = (a) => { if (a) { listeners.delete(fn); res(a); } };
    listeners.add(fn);
    const iv = setInterval(() => { if ($('#wallet-modal')?.classList.contains('hide') && !account) { clearInterval(iv); listeners.delete(fn); rej(new Error('closed')); } else if (account) clearInterval(iv); }, 400);
  });
}
