#!/usr/bin/env node
/**
 * Zero-heavy-dependency stdio-to-HTTP MCP bridge for Notes CSBS.
 * Lets any stdio-only client (Claude Desktop, Cursor, VS Code, etc.) connect via:
 *   npx -y notes-csbs-mcp
 * without installing tesseract.js, @napi-rs/canvas, or unpdf locally.
 */
import readline from 'node:readline';

const ENDPOINT = process.env.NOTESCSBS_MCP_URL || 'https://notescsbs.vercel.app/api/mcp';

const rl = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
});

function write(msg) {
  process.stdout.write(JSON.stringify(msg) + '\n');
}

rl.on('line', async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let parsed;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    write({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
    return;
  }

  const isNotification = parsed && typeof parsed === 'object' && !Array.isArray(parsed) && parsed.id === undefined;

  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
      },
      body: JSON.stringify(parsed),
      signal: AbortSignal.timeout(55000),
    });
    if (isNotification || res.status === 202 || res.status === 204) return;
    const text = await res.text();
    if (!text.trim()) return;
    const data = JSON.parse(text);
    write(data);
  } catch (err) {
    if (isNotification) return;
    write({
      jsonrpc: '2.0',
      id: parsed?.id ?? null,
      error: { code: -32603, message: err?.message || 'Could not reach Notes CSBS MCP endpoint.' },
    });
  }
});
