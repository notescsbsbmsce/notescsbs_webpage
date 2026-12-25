// Clean JSON REST API for ChatGPT Custom GPTs, Gemini Gems, and external integrations.
import { tools } from '../service/library.mjs';
import { allow } from '../service/limit.mjs';

const parseNum = (val) => {
  if (val == null || val === '') return undefined;
  const n = Number(val);
  return Number.isFinite(n) ? n : NaN;
};

const parseList = (val) => {
  if (!val) return undefined;
  const list = String(val)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return list.length ? list : undefined;
};

export default async function handler(req, res) {
  const send = (status, data, cacheControl = 'public, max-age=60, s-maxage=300') => {
    res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': status === 200 ? cacheControl : 'no-store',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Accept',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(req.method === 'HEAD' ? undefined : JSON.stringify(data));
  };

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Accept',
      'Access-Control-Max-Age': '86400',
    });
    return res.end();
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, OPTIONS');
    return send(405, { error: 'Use GET.' });
  }
  if (!allow(req)) return send(429, { error: 'Rate limit exceeded. Try again in a minute.' });

  const url = new URL(req.url, 'http://localhost');
  const segments = url.pathname.split('/').filter(Boolean);
  // Support both /api/v1/<route> and Vercel rewrite /api/v1?route=<route>.
  const route = (url.searchParams.get('route') || (segments[0] === 'api' && segments[1] === 'v1' ? segments[2] : '') || '').toLowerCase();
  const q = url.searchParams;

  const callTool = async (name, rawArgs) => {
    const tool = tools[name];
    const cleanArgs = Object.fromEntries(Object.entries(rawArgs).filter(([, v]) => v !== undefined && v !== ''));
    const parsed = tool.schema.safeParse(cleanArgs);
    if (!parsed.success) {
      return {
        status: 400,
        body: {
          error: 'Invalid parameters',
          issues: parsed.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
        },
      };
    }
    const data = await tool.run(parsed.data);
    return { status: data?.error ? 404 : 200, body: data };
  };

  try {
    if (!route || route === 'health') {
      return send(200, {
        name: 'notescsbs',
        version: '2.0.0',
        mcp: 'https://notescsbs.vercel.app/api/mcp',
        openapi: 'https://notescsbs.vercel.app/openapi.json',
        endpoints: ['subjects', 'search', 'study-pack', 'search-content', 'fetch', 'notices'],
      });
    }

    if (route === 'subjects') {
      const out = await callTool('list_subjects', {
        semester: parseNum(q.get('semester')),
        query: q.get('query') || undefined,
      });
      return send(out.status, out.body);
    }

    if (route === 'search') {
      const out = await callTool('search', {
        query: q.get('query') || undefined,
        keyword: q.get('keyword') || undefined,
        semester: parseNum(q.get('semester')),
        unit: parseNum(q.get('unit')),
        year: parseNum(q.get('year')),
        types: parseList(q.get('types')),
        offset: parseNum(q.get('offset')),
      });
      return send(out.status, out.body);
    }

    if (route === 'study-pack') {
      const out = await callTool('study_pack', {
        subject: q.get('subject') || '',
        kind: q.get('kind') || undefined,
        semester: parseNum(q.get('semester')),
        unit: parseNum(q.get('unit')),
        year: parseNum(q.get('year')),
        keyword: q.get('keyword') || undefined,
        limit: parseNum(q.get('limit')),
        startPage: parseNum(q.get('startPage')),
      });
      return send(out.status, out.body, 'public, max-age=120, s-maxage=300');
    }

    if (route === 'search-content') {
      const out = await callTool('search_content', {
        query: q.get('query') || '',
        subject: q.get('subject') || undefined,
        semester: parseNum(q.get('semester')),
        types: parseList(q.get('types')),
        limit: parseNum(q.get('limit')),
      });
      return send(out.status, out.body);
    }

    if (route === 'fetch') {
      const out = await callTool('fetch', {
        id: q.get('id') || '',
        page: parseNum(q.get('page')),
      });
      return send(out.status, out.body, 'public, max-age=120, s-maxage=300');
    }

    if (route === 'notices') {
      const out = await callTool('latest_notices', {});
      return send(out.status, out.body, 'public, max-age=30, s-maxage=60');
    }

    return send(404, { error: 'Unknown API route' });
  } catch (err) {
    console.warn('REST API error', route, err?.name || 'Error');
    return send(500, { error: 'Public catalogue unavailable. Retry later.' });
  }
}
