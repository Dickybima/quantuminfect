import { CONFIG, DEMO, $, $$, fmt, mask, virusArt, connect, burnForCure, vaxCode, immunity, mountChrome, sfx, burst, toast } from './common.js';

mountChrome('');
$$('.tk').forEach((e) => (e.textContent = CONFIG.ticker));
$$('.amt').forEach((e) => (e.textContent = fmt(CONFIG.cureBurnAmount)));
$$('.hh').forEach((e) => (e.textContent = CONFIG.healingHours));

/* ---------- intro: hold to inject ---------- */
const cv = $('#syr'), ctx = cv.getContext('2d'), virus = new Image(); virus.src = virusArt();
let load = 1, holding = false, done = false;
function drawSyringe() {
  ctx.clearRect(0, 0, 200, 50);
  const push = (1 - load) * 50, INK = '#12121a';
  ctx.fillStyle = INK; ctx.fillRect(2 + push, 12, 4, 26);            // plunger cap
  ctx.fillStyle = '#9a9aa8'; ctx.fillRect(6 + push, 23, 26, 4);       // rod
  ctx.fillStyle = INK; ctx.fillRect(32, 8, 4, 34);                     // flange
  ctx.fillRect(36, 14, 70, 22);                                        // barrel outline
  ctx.fillStyle = '#e8f6f8'; ctx.fillRect(38, 16, 66, 18);
  const liquid = 66 * Math.max(0, 1 - push / 50 * 0.92);
  ctx.fillStyle = '#12b5c9'; ctx.fillRect(38 + 66 - liquid, 18, liquid, 14);
  ctx.fillStyle = '#7fd8e3'; ctx.fillRect(38 + 66 - liquid, 18, liquid, 3);
  ctx.fillStyle = INK; for (let x = 46; x < 104; x += 11) ctx.fillRect(x, 16, 1, 4);
  ctx.fillRect(106, 20, 8, 10); ctx.fillStyle = '#9a9aa8'; ctx.fillRect(114, 24, 30, 2);   // needle
  const s = 46 - (1 - load) * 10, shake = holding ? Math.round(Math.random() * 2 - 1) : 0;
  ctx.globalAlpha = 0.3 + load * 0.7; ctx.imageSmoothingEnabled = false;
  if (virus.complete) ctx.drawImage(virus, 168 - s / 2 + shake, 25 - s / 2, s, s);
  ctx.globalAlpha = 1;
}
function loop() {
  if (!done) {
    load = Math.max(0, Math.min(1, load + (holding ? -0.005 : 0.002)));
    $('#load-pct').textContent = Math.round(load * 100) + '%'; $('#load-bar').style.width = load * 100 + '%';
    if (holding && Math.random() < 0.15) sfx('click');
    if (load <= 0) finishIntro();
  }
  drawSyringe(); if (!done) requestAnimationFrame(loop);
}
function finishIntro() {
  done = true; sfx('cure'); burst(innerWidth * 0.75, innerHeight / 2, 60, ['#12b5c9', '#7fd8e3', '#12121a']);
  sessionStorage.qIntro = '1'; setTimeout(() => $('#intro').remove(), 350);
}
const intro = $('#intro');
if (sessionStorage.qIntro) intro.remove();
else {
  intro.addEventListener('pointerdown', (e) => { if (e.target.id !== 'skip') holding = true; });
  addEventListener('pointerup', () => (holding = false)); addEventListener('pointercancel', () => (holding = false));
  addEventListener('keydown', (e) => { if (e.code === 'Space') { e.preventDefault(); holding = true; } });
  addEventListener('keyup', (e) => { if (e.code === 'Space') holding = false; });
  $('#skip').onclick = finishIntro;
  virus.onload = loop; if (virus.complete) loop();
}

/* ---------- views ---------- */
const show = (id) => { $$('main > section').forEach((s) => s.classList.toggle('hide', s.id !== id)); scrollTo(0, 0); };
$$('[data-go]').forEach((b) => (b.onclick = () => show(b.dataset.go === 'burn' ? 'v-burn' : 'v-vax')));
$$('[data-back]').forEach((a) => (a.onclick = (e) => { e.preventDefault(); show('v-choose'); }));

function certificate(addr, rec) {
  show('v-cert');
  $('#seal').src = virusArt('#12b5c9', { mood: 'cured' });
  $('#c-addr').textContent = addr;
  $('#c-meta').textContent = `${rec.method === 'burn' ? `Burned ${fmt(CONFIG.cureBurnAmount)} $${CONFIG.ticker}` : 'Vaccinated'} · ${new Date(rec.at).toUTCString()}${rec.tx ? ' · tx ' + mask(rec.tx) : ''}`;
  $('#c-share').href = `https://x.com/intent/tweet?text=${encodeURIComponent(`I'm officially immune to $${CONFIG.ticker} ☣ Quantum Infect is spreading across Robinhood Chain. Are you infected? ${location.origin}`)}`;
  $('#c-rec').href = rec.tx && !DEMO ? `${CONFIG.chain.explorer}/tx/${rec.tx}` : `check.html?address=${addr}`;
  burst(innerWidth / 2, innerHeight / 3, 70, ['#12b5c9', '#7b3fe4', '#d6f25a']); sfx('cure');
}

/* ---------- burn ---------- */
let bAddr;
$('#b-connect').onclick = async () => {
  try { bAddr = await connect(); $('#b-addr').textContent = bAddr; $('#b1').classList.add('done'); $('#b-burn').disabled = false; }
  catch { toast('Wallet connection rejected', true); }
};
$('#b-burn').onclick = async () => {
  $('#b-err').textContent = ''; $('#b-burn').disabled = true;
  try {
    const tx = await burnForCure(bAddr);
    const rec = { method: 'burn', at: Date.now(), tx }; immunity.set(bAddr, rec);
    $('#b2').classList.add('done'); $('#b3').classList.add('done'); certificate(bAddr, rec);
  } catch (e) { $('#b-err').textContent = e?.message?.slice(0, 140) || 'Burn failed'; $('#b-burn').disabled = false; sfx('fail'); }
};

/* ---------- vaccine ---------- */
let vAddr;
$('#v-connect').onclick = async () => {
  try {
    vAddr = await connect();
    if (!DEMO) await ethereum.request({ method: 'personal_sign', params: [`Quantum Infect vaccine request\nWallet: ${vAddr}\nCode: ${vaxCode(vAddr)}`, vAddr] });
    $('#v-addr').textContent = vAddr; $('#v1').classList.add('done');
    const code = vaxCode(vAddr);
    $('#vax-code').textContent = code; $('#vax-code').classList.remove('hide');
    const post = $('#vax-post'); post.classList.remove('hide');
    post.href = `https://x.com/intent/tweet?text=${encodeURIComponent(`Taking the vaccine against $${CONFIG.ticker} ☣ the quantum meme virus on Robinhood Chain.\n\n${code}\n\n${location.origin}`)}`;
    post.onclick = () => { $('#v2').classList.add('done'); $('#v-submit').disabled = false; };
    const existing = immunity.get(vAddr); if (existing) existing.until && existing.until > Date.now() ? healing(vAddr, existing) : certificate(vAddr, existing);
  } catch { toast('Wallet connection rejected', true); }
};
$('#v-submit').onclick = () => {
  const link = $('#v-link').value.trim();
  if (!/^https:\/\/(x|twitter)\.com\/[^/]+\/status\/\d+/.test(link)) { $('#v-err').textContent = 'Paste the link to your post on X.'; return sfx('fail'); }
  const rec = { method: 'vaccine', at: Date.now(), until: Date.now() + CONFIG.healingHours * 3600e3, post: link };
  immunity.set(vAddr, rec); healing(vAddr, rec);
};
function healing(addr, rec) {
  show('v-heal'); $('#h-addr').textContent = mask(addr);
  const tick = () => {
    const ms = rec.until - Date.now();
    if (ms <= 0) { clearInterval(iv); rec.until = 0; immunity.set(addr, rec); return certificate(addr, rec); }
    const h = Math.floor(ms / 3600e3), m = Math.floor(ms / 60e3) % 60, s = Math.floor(ms / 1e3) % 60;
    $('#timer').textContent = [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
  };
  const iv = setInterval(tick, 1000); tick();
}
