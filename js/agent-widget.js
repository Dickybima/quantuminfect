import { CONFIG, $, esc, quantumArt, sfx, ensureChain, toast } from './common.js';
import { ask, SUGGESTIONS } from './agent.js';

const KEY = 'qAgentChat';
const load = () => { try { return JSON.parse(sessionStorage[KEY] || '[]'); } catch { return []; } };
const save = (h) => (sessionStorage[KEY] = JSON.stringify(h.slice(-30)));

// tiny, safe markdown: escape first, then bold/italic/code/links/line breaks/lists
function md(s) {
  let h = esc(s);
  h = h.replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/(^|[\s(])_([^_]+)_(?=[\s).,!?]|$)/g, '$1<i>$2</i>')
    .replace(/(https?:\/\/[^\s<)]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
  // group consecutive "- " / "1. " lines into lists, everything else into paragraphs
  return h.split(/\n{2,}/).map((p) => {
    let out = '', list = [], text = [];
    const flushT = () => { if (text.length) { out += `<p>${text.join('<br>')}</p>`; text = []; } };
    const flushL = () => { if (list.length) { out += `<ul>${list.map((l) => `<li>${l}</li>`).join('')}</ul>`; list = []; } };
    for (const l of p.split('\n')) {
      if (/^(\d+\.|-)\s+/.test(l)) { flushT(); list.push(l.replace(/^(\d+\.|-)\s+/, '')); } else { flushL(); text.push(l); }
    }
    flushT(); flushL(); return out;
  }).join('');
}

export function createChat(root, { compact = false } = {}) {
  const avatar = quantumArt('#7b3fe4', { mood: 'agent' });
  root.classList.add('chat'); if (compact) root.classList.add('compact');
  root.innerHTML = `
    <div class="chat-head"><img class="pixel" src="${avatar}" alt=""><div><b>${esc(CONFIG.agent.name)}</b><small><i class="live-dot"></i> <span class="via">online · quantum research agent</span></small></div>
      <button class="icon-btn chat-clear" title="New chat">⟲</button>${compact ? '<button class="icon-btn chat-close" title="Close">✕</button>' : ''}</div>
    <div class="chat-log"></div>
    <div class="chat-sugg"></div>
    <form class="chat-form"><input class="field" placeholder="Ask about quantum, or paste a token 0x…" maxlength="1500" autocomplete="off"><button class="btn violet" type="submit">➤</button></form>`;
  const log = $('.chat-log', root), form = $('.chat-form', root), input = $('input', form), sugg = $('.chat-sugg', root);
  let history = load(), busy = false;

  const bubble = (role, html, cls = '') => { const d = document.createElement('div'); d.className = `msg ${role} ${cls}`; d.innerHTML = role === 'assistant' ? `<img class="pixel" src="${avatar}" alt=""><div class="body">${html}</div>` : `<div class="body">${html}</div>`; log.append(d); log.scrollTop = log.scrollHeight; return d; };
  const greet = () => bubble('assistant', md(`Hey, I'm **${CONFIG.agent.name}**. Ask me anything about quantum physics, quantum computing or ${CONFIG.name}. Paste any token contract and I'll scan its risk live on ${CONFIG.chain.name}.\n\nBisa juga pakai Bahasa Indonesia.`));
  const render = () => { log.innerHTML = ''; greet(); history.forEach((m) => bubble(m.role, m.role === 'user' ? esc(m.content) : md(m.content) + (m.via ? `<span class="via-tag">via ${esc(m.via)}</span>` : ''))); renderSugg(); };
  const renderSugg = () => { sugg.innerHTML = history.length ? '' : SUGGESTIONS.map((s) => `<button type="button">${esc(s)}</button>`).join(''); };
  sugg.onclick = (e) => { const b = e.target.closest('button'); if (b) send(b.textContent); };
  $('.chat-clear', root).onclick = () => { history = []; save(history); render(); };

  async function send(text) {
    text = text.trim(); if (!text || busy) return;
    busy = true; input.value = ''; sugg.innerHTML = '';
    history.push({ role: 'user', content: text }); save(history); bubble('user', esc(text)); sfx('click');
    if (/add (robinhood )?(chain|network)|tambah(kan)? (jaringan|network|chain)/i.test(text)) ensureChain().then(() => toast('Robinhood Chain ready')).catch(() => {});
    const toolBox = document.createElement('div'); toolBox.className = 'tools'; log.append(toolBox);
    const thinking = bubble('assistant', '<span class="dots"><i></i><i></i><i></i></span>', 'thinking');
    const tools = new Map();
    try {
      const res = await ask(history.map(({ role, content }) => ({ role, content })), (evt) => {
        let el = tools.get(evt); if (!el) { el = document.createElement('div'); el.className = 'tool'; toolBox.append(el); tools.set(evt, el); }
        el.className = 'tool ' + evt.status;
        el.innerHTML = `<span>⚙</span><code>${esc(evt.label)}</code>${evt.summary ? `<span class="muted">→ ${esc(evt.summary)}</span>` : '<span class="dots"><i></i><i></i><i></i></span>'}`;
        log.scrollTop = log.scrollHeight;
      });
      thinking.remove();
      if (res.via !== 'unavailable') { history.push({ role: 'assistant', content: res.text, via: res.via }); save(history); } else { history.pop(); save(history); }
      bubble('assistant', md(res.text) + (res.via === 'unavailable' ? '' : `<span class="via-tag">via ${esc(res.via)}</span>`)); sfx('msg');
      $('.via', root).textContent = res.via === 'unavailable' ? 'offline · AI server unreachable' : `online · ${res.via}`;
    } catch (e) { thinking.remove(); bubble('assistant', 'Decoherence error. Try again.'); console.error(e); }
    if (!toolBox.children.length) toolBox.remove();
    busy = false; input.focus({ preventScroll: true });
  }
  form.onsubmit = (e) => { e.preventDefault(); send(input.value); };
  render();
  return { send, focus: () => input.focus({ preventScroll: true }) };
}

export function mountBubble() {
  if (location.pathname.endsWith('agent.html')) return;
  document.body.insertAdjacentHTML('beforeend', `<button class="agent-fab" id="agent-fab" title="Ask ${esc(CONFIG.agent.name)}"><img class="pixel" src="${quantumArt('#7b3fe4', { mood: 'agent' })}" alt=""><span>Ask ${esc(CONFIG.agent.name)}</span></button><div class="agent-pop hide" id="agent-pop"></div>`);
  let chat;
  const pop = $('#agent-pop');
  $('#agent-fab').onclick = () => {
    if (!chat) { chat = createChat(pop, { compact: true }); $('.chat-close', pop).onclick = () => pop.classList.add('hide'); }
    pop.classList.toggle('hide'); if (!pop.classList.contains('hide')) chat.focus();
  };
}
