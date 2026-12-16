// Vercel serverless function: POST /api/agent  { messages:[{role,content}] } -> { reply, via }
// Keeps the LLM API key on the server. Set ONE of these env vars in Vercel:
//   GROQ_API_KEY        (optional GROQ_MODEL, default llama-3.3-70b-versatile)
//   OPENROUTER_API_KEY  (optional OPENROUTER_MODEL, default openrouter/auto)
// Without a key it answers 503 and the site falls back to the free/offline agent.

const PROVIDERS = [
  { env: 'GROQ_API_KEY', url: 'https://api.groq.com/openai/v1/chat/completions', model: () => process.env.GROQ_MODEL || 'llama-3.3-70b-versatile', via: 'groq' },
  { env: 'OPENROUTER_API_KEY', url: 'https://openrouter.ai/api/v1/chat/completions', model: () => process.env.OPENROUTER_MODEL || 'openrouter/auto', via: 'openrouter' },
];

const hits = new Map(); // naive per-instance rate limit: 20 requests / 10 min per IP
function limited(ip) {
  const now = Date.now(), list = (hits.get(ip) || []).filter((t) => now - t < 600_000);
  list.push(now); hits.set(ip, list); return list.length > 20;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0] || 'anon';
  if (limited(ip)) return res.status(429).json({ error: 'Too many requests' });

  let { messages } = req.body || {};
  if (!Array.isArray(messages) || !messages.length) return res.status(400).json({ error: 'messages required' });
  messages = messages.slice(-12)
    .filter((m) => m && ['system', 'user', 'assistant'].includes(m.role) && typeof m.content === 'string')
    .map((m) => ({ role: m.role, content: m.content.slice(0, m.role === 'system' ? 6000 : 2000) }));
  // only the first message may be a system prompt
  messages = messages.filter((m, i) => m.role !== 'system' || i === 0);

  const p = PROVIDERS.find((x) => process.env[x.env]);
  if (!p) return res.status(503).json({ error: 'No LLM key configured' });
  try {
    const r = await fetch(p.url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env[p.env]}` },
      body: JSON.stringify({ model: p.model(), messages, temperature: 0.6, max_tokens: 600 }),
    });
    const j = await r.json();
    const reply = j.choices?.[0]?.message?.content;
    if (!r.ok || !reply) return res.status(502).json({ error: j.error?.message || 'upstream error' });
    res.status(200).json({ reply: reply.trim(), via: p.via });
  } catch (e) {
    res.status(502).json({ error: 'upstream failed' });
  }
}
