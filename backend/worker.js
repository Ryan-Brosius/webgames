/* Anonymous counters for ryanbrosius.com games (Cloudflare Worker + D1).
   API (same shape the games already use):
     POST /hit/:key  -> {"value": n}   (+1, creates the key)
     GET  /get/:key  -> {"value": n}   (404 if missing)
   Stores ONLY key -> number. No IPs, cookies or user data. */
const KEY_OK = /^[A-Za-z0-9_.-]{3,64}$/;
const ALLOWED = ['https://ryanbrosius.com', 'https://www.ryanbrosius.com', 'http://localhost:8080', 'http://127.0.0.1:8080'];

function cors(req) {
  const o = req.headers.get('Origin') || '';
  return {
    'Access-Control-Allow-Origin': ALLOWED.includes(o) ? o : ALLOWED[0],
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin'
  };
}
const json = (req, body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...cors(req) } });

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(req) });
    const [, op, rawKey] = new URL(req.url).pathname.split('/');
    const key = decodeURIComponent(rawKey || '');
    if (!KEY_OK.test(key)) return json(req, { error: 'bad key' }, 400);

    if (op === 'hit' && (req.method === 'POST' || req.method === 'GET')) {
      const row = await env.DB.prepare(
        'INSERT INTO counters (k, v) VALUES (?1, 1) ON CONFLICT(k) DO UPDATE SET v = v + 1 RETURNING v'
      ).bind(key).first();
      return json(req, { value: row.v });
    }
    if (op === 'get' && req.method === 'GET') {
      const row = await env.DB.prepare('SELECT v FROM counters WHERE k = ?1').bind(key).first();
      return row ? json(req, { value: row.v }) : json(req, { error: 'Key not found' }, 404);
    }
    return json(req, { error: 'not found' }, 404);
  }
};
