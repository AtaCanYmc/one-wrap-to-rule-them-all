interface KVNamespace {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
}

interface Env {
  ONEWRAP_KV: KVNamespace;
}

const MAX_BYTES = 131_072;
const TTL_SECONDS = 60 * 60 * 24 * 90;

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);

    if (request.method === 'POST' && url.pathname === '/shorten') {
      const text = await request.text();
      if (text.length > MAX_BYTES) {
        return Response.json({ error: 'Payload too large' }, { status: 413, headers: CORS_HEADERS });
      }
      const parsed = JSON.parse(text) as { project?: unknown };
      if (!parsed.project || typeof parsed.project !== 'object') {
        return Response.json({ error: 'Missing project' }, { status: 400, headers: CORS_HEADERS });
      }
      const id = crypto.randomUUID().slice(0, 8);
      await env.ONEWRAP_KV.put(id, JSON.stringify(parsed.project), { expirationTtl: TTL_SECONDS });
      return Response.json({ id }, { status: 201, headers: CORS_HEADERS });
    }

    if (request.method === 'GET' && url.pathname.length > 1) {
      const id = url.pathname.slice(1).replace(/[^a-zA-Z0-9_-]/g, '');
      const stored = id ? await env.ONEWRAP_KV.get(id) : null;
      if (!stored) {
        return Response.json({ error: 'Not found' }, { status: 404, headers: CORS_HEADERS });
      }
      return new Response(stored, {
        status: 200,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    return Response.json({ error: 'Not found' }, { status: 404, headers: CORS_HEADERS });
  },
};
