import { $, $$, mountChrome, sfx, burst, glitch } from './common.js';

mountChrome('Quantum Lab');

/* ---------- complex numbers ---------- */
const c = (re, im = 0) => ({ re, im });
const add = (a, b) => c(a.re + b.re, a.im + b.im);
const mul = (a, b) => c(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
const abs2 = (a) => a.re * a.re + a.im * a.im;
const conj = (a) => c(a.re, -a.im);
const r2 = Math.SQRT1_2;
const fmtC = (z) => {
  const re = Math.abs(z.re) < 1e-9 ? 0 : z.re, im = Math.abs(z.im) < 1e-9 ? 0 : z.im, f = (v) => (Math.abs(v - r2) < 1e-6 ? '1/√2' : Math.abs(v + r2) < 1e-6 ? '-1/√2' : +v.toFixed(3));
  const fi = (v) => (Math.abs(Math.abs(v) - r2) < 1e-6 ? (v < 0 ? '-i/√2' : 'i/√2') : Math.abs(v) === 1 ? (v < 0 ? '-i' : 'i') : `${+v.toFixed(3)}i`);
  if (!im) return String(f(re)); if (!re) return fi(im); return `(${f(re)}${im < 0 ? '−' : '+'}${f(Math.abs(im))}i)`;
};

/* ---------- gates (real unitaries) ---------- */
const GATES = {
  H: { m: [[c(r2), c(r2)], [c(r2), c(-r2)]], why: '<b>Hadamard</b> rotates |0⟩ to the equator: a perfect 50/50 superposition. Apply it twice and you are back where you started (interference!).' },
  X: { m: [[c(0), c(1)], [c(1), c(0)]], why: '<b>Pauli-X</b> is the quantum NOT: it swaps |0⟩ and |1⟩, a half-turn around the x-axis.' },
  Y: { m: [[c(0), c(0, -1)], [c(0, 1), c(0)]], why: '<b>Pauli-Y</b> flips the bit <i>and</i> the phase: a half-turn around the y-axis.' },
  Z: { m: [[c(1), c(0)], [c(0), c(-1)]], why: '<b>Pauli-Z</b> flips the phase of |1⟩. The odds don\'t change, but the arrow turns half-way around the equator.' },
  S: { m: [[c(1), c(0)], [c(0), c(0, 1)]], why: '<b>S</b> adds a quarter-turn of phase (90°). Invisible to a measurement, visible to interference.' },
  T: { m: [[c(1), c(0)], [c(0), c(r2, r2)]], why: '<b>T</b> adds an eighth-turn of phase (45°). H and T together can approximate any single-qubit gate.' },
};
let a = c(1), b = c(0), circuit = [];
const apply = (g) => { const m = GATES[g].m; [a, b] = [add(mul(m[0][0], a), mul(m[0][1], b)), add(mul(m[1][0], a), mul(m[1][1], b))]; };
const bloch = () => { const ab = mul(conj(a), b); return { x: 2 * ab.re, y: 2 * ab.im, z: abs2(a) - abs2(b) }; };

/* ---------- Bloch sphere renderer (pixel) ---------- */
const cv = $('#bloch'), ctx = cv.getContext('2d'), S = 140, C = S / 2, R = 52;
let shown = { x: 0, y: 0, z: 1 }, flash = 0;
const proj = (x, y, z) => [C + R * (x * 0.55 + y * 0.85) * 0.98, C - R * (z * 0.92 - (x * 0.85 - y * 0.55) * 0.3)];
const dot = (x, y, col, s = 1) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), s, s); };
function draw() {
  const t = bloch();
  for (const k of ['x', 'y', 'z']) shown[k] += (t[k] - shown[k]) * 0.15;
  const n = Math.hypot(shown.x, shown.y, shown.z) || 1;
  ctx.clearRect(0, 0, S, S);
  for (let a2 = 0; a2 < Math.PI * 2; a2 += 0.02) { dot(C + Math.cos(a2) * R, C + Math.sin(a2) * R, '#12121a', 2); }
  for (let a2 = 0; a2 < Math.PI * 2; a2 += 0.04) { const [x, y] = proj(Math.cos(a2), Math.sin(a2), 0); dot(x, y, Math.sin(a2) * 0.55 + Math.cos(a2) * 0.85 < 0 && (Math.cos(a2) * 0.85 - Math.sin(a2) * 0.55) > 0 ? '#c9c9d6' : '#9a9aa8'); }
  for (let k = -1; k <= 1; k += 0.04) { const [x, y] = proj(0, 0, k); dot(x, y, '#c9c9d6'); const [x2, y2] = proj(k, 0, 0); dot(x2, y2, '#e3e5ee'); const [x3, y3] = proj(0, k, 0); dot(x3, y3, '#e3e5ee'); }
  // state vector
  const [ex, ey] = proj(shown.x / n, shown.y / n, shown.z / n);
  for (let k = 0; k <= 1; k += 0.01) dot(C + (ex - C) * k - 1, C + (ey - C) * k - 1, '#7b3fe4', 3);
  ctx.fillStyle = '#12121a'; ctx.fillRect(Math.round(ex) - 4, Math.round(ey) - 4, 9, 9);
  ctx.fillStyle = flash-- > 0 ? '#d6f25a' : '#7b3fe4'; ctx.fillRect(Math.round(ex) - 3, Math.round(ey) - 3, 7, 7);
  ctx.fillStyle = '#12121a'; ctx.fillRect(C - 1, C - 1, 3, 3);
  requestAnimationFrame(draw);
}
draw();

/* ---------- UI ---------- */
function render(why) {
  const p0 = abs2(a), p1 = abs2(b);
  $('#amps').innerHTML = `|ψ⟩ = ${fmtC(a)}|0⟩ + ${fmtC(b)}|1⟩`;
  $('#p0').style.width = p0 * 100 + '%'; $('#p1').style.width = p1 * 100 + '%';
  $('#p0t').textContent = (p0 * 100).toFixed(1) + '%'; $('#p1t').textContent = (p1 * 100).toFixed(1) + '%';
  if (why) $('#explain').innerHTML = why;
  const bv = bloch();
  $('#bloch-label').textContent = `x ${bv.x.toFixed(2)} · y ${bv.y.toFixed(2)} · z ${bv.z.toFixed(2)}`;
  $('#ask').href = `agent.html?q=${encodeURIComponent(`Explain this qubit state from the Quantum Lab: |ψ⟩ = ${fmtC(a)}|0⟩ + ${fmtC(b)}|1⟩ (circuit: ${circuit.join(' → ') || 'none'}). P(0)=${(p0 * 100).toFixed(1)}%, P(1)=${(p1 * 100).toFixed(1)}%.`)}`;
}
function addToCircuit(label, cls = '') { const el = document.createElement('span'); el.className = 'g ' + cls; el.textContent = label; $('#circuit').append(el); el.scrollIntoView({ block: 'nearest', inline: 'end' }); }
function gate(g) { apply(g); circuit.push(g); addToCircuit(g); sfx('click'); flash = 6; render(GATES[g].why); }
function reset() { a = c(1); b = c(0); circuit = []; $('#circuit').innerHTML = '<span class="q0">q₀ |0⟩</span>'; render('Fresh qubit in the ground state <b>|0⟩</b>: the arrow points to the north pole. Pick a gate.'); }

$('#gates').innerHTML = Object.keys(GATES).map((g) => `<button data-g="${g}" title="${g} gate">${g}</button>`).join('');
$('#gates').onclick = (e) => { const bt = e.target.closest('button'); if (bt) gate(bt.dataset.g); };
$('#reset').onclick = reset;
$('#measure').onclick = (e) => {
  const one = Math.random() < abs2(b);
  [a, b] = one ? [c(0), c(1)] : [c(1), c(0)];
  circuit.push('M'); addToCircuit('M', 'm'); sfx(one ? 'one' : 'zero'); flash = 12;
  burst(e.clientX, e.clientY, 24); glitch($('#amps'));
  render(`You measured <b>|${one ? 1 : 0}⟩</b>. The superposition is gone: the state <b>collapsed</b>. Measure again and you'll get the same answer every time, until a gate changes it.`);
};
$('#shots').onclick = () => {
  const p1 = abs2(b); let ones = 0; for (let i = 0; i < 1000; i++) if (Math.random() < p1) ones++;
  const h0 = $('#h0'), h1 = $('#h1');
  h0.style.height = ((1000 - ones) / 1000) * 100 + '%'; h1.style.height = (ones / 1000) * 100 + '%';
  $('span', h0).textContent = 1000 - ones; $('span', h1).textContent = ones; sfx('measure');
  $('#h0').scrollIntoView({ behavior: 'smooth', block: 'center' });
};
$('#recipes').innerHTML = [
  ['Coin flip', ['H'], 'One Hadamard: a fair quantum coin. Run 1000 shots and you get ~500/500.'],
  ['Interference', ['H', 'H'], 'Two Hadamards cancel out. The |1⟩ paths interfere destructively: 100% |0⟩.'],
  ['Phase kick', ['H', 'Z', 'H'], 'H·Z·H equals X. A phase flip in the middle turns into a bit flip at the end.'],
  ['Hidden phase', ['H', 'S'], 'Still 50/50 if you measure, but the arrow now points along +y. Phase is real, just invisible.'],
  ['T-spiral', ['H', 'T', 'T', 'T', 'T'], 'Four T gates = one Z. Watch the arrow walk around the equator in 45° steps.'],
  ['Bit flip', ['X'], 'The quantum NOT gate. |0⟩ goes straight to |1⟩.'],
].map(([n, gs, d], i) => `<div class="card vec-card"><div class="n">0${i + 1}</div><h3 class="mt">${n}</h3><p>${d}</p><div class="row mt">${gs.map((g) => `<span class="tag">${g}</span>`).join('')}<button class="btn sm violet" data-r="${gs.join(',')}" style="margin-left:auto">Run</button></div></div>`).join('');
$('#recipes').onclick = (e) => { const bt = e.target.closest('[data-r]'); if (!bt) return; reset(); scrollTo({ top: 0, behavior: 'smooth' }); bt.dataset.r.split(',').forEach((g, i) => setTimeout(() => gate(g), 300 + i * 450)); };
reset();
