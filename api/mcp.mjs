import { createNotesServer } from '../service/server.mjs';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { limited } from '../service/library.mjs';
import { allow } from '../service/limit.mjs';

const TRUSTED_ORIGINS = new Set([
  'https://claude.ai',
  'https://claude.com',
  'https://chatgpt.com',
  'https://www.chatgpt.com',
  'https://gemini.google.com',
  'https://notescsbs.vercel.app',
]);

function isAllowedOrigin(origin, req) {
  if (!origin) return true;
  if (TRUSTED_ORIGINS.has(origin)) return true;
  const host = req.headers.host;
  if (host && (origin === 'https://' + host || origin === 'http://' + host)) return true;
  try {
    const parsed = new URL(origin);
    if (
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') &&
      (parsed.protocol === 'http:' || parsed.protocol === 'https:')
    ) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

function setCorsHeaders(req, res) {
  const origin = req.headers.origin;
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version, Last-Event-ID'
  );
  res.setHeader('Access-Control-Expose-Headers', 'Mcp-Session-Id, Mcp-Protocol-Version');
  res.setHeader('Access-Control-Max-Age', '86400');
  if (origin && isAllowedOrigin(origin, req)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
}

export default async function handler(req, res) {
  const reply = (code, data) => {
    res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(data));
  };
  const rpcError = (code, rpcCode, message, id = null) =>
    reply(code, { jsonrpc: '2.0', id, error: { code: rpcCode, message } });

  const origin = req.headers.origin;
  if (origin && !isAllowedOrigin(origin, req)) {
    return rpcError(403, -32000, 'Origin not allowed');
  }
  setCorsHeaders(req, res);

  if (req.method === 'OPTIONS') {
    res.writeHead(204, { 'Cache-Control': 'no-store' });
    return res.end();
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return reply(405, {
      error: 'Use POST for MCP Streamable HTTP requests.',
      server: 'notescsbs',
      docs: 'https://notescsbs.vercel.app/connect',
      openapi: 'https://notescsbs.vercel.app/openapi.json',
    });
  }
  if (!allow(req)) return rpcError(429, -32000, 'Rate limit exceeded. Try again in a minute.');
  if (!req.headers['content-type']?.toLowerCase().startsWith('application/json')) {
    return rpcError(415, -32700, 'Expected Content-Type: application/json');
  }

  let body;
  try {
    body = req.body ?? JSON.parse((await limited(req, 65536)).toString());
    if (typeof body === 'string') body = JSON.parse(body);
    if (!body || typeof body !== 'object' || JSON.stringify(body).length > 65536) {
      return rpcError(400, -32600, 'Invalid JSON-RPC request body');
    }
  } catch {
    return rpcError(400, -32700, 'Could not parse JSON-RPC request');
  }

  const server = createNotesServer();
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  res.once('close', () => void server.close());
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, body);
  } catch (err) {
    console.warn('MCP request failed', err?.name || 'Error', err?.message || '');
    if (!res.headersSent) rpcError(500, -32603, 'MCP request failed');
    else res.end();
  }
}
