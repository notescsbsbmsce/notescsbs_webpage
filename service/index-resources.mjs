#!/usr/bin/env node
/**
 * Background / CI indexer that extracts PDF/PPTX/DOCX/TXT text + local OCR
 * and upserts rows into public.resource_chunks for instant MCP full-text search.
 *
 * Usage:
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node service/index-resources.mjs [--limit=20] [--no-ocr] [--subject=21CS41]
 */
import crypto from 'node:crypto';
import { publicFile, limited, extractAllPages } from './library.mjs';

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, '').split('=');
    return [k, v ?? 'true'];
  })
);

const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
if (!url || !serviceKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.');
  process.exit(1);
}

const maxFiles = Math.max(1, Number(args.limit || 50));
const enableOcr = args['no-ocr'] !== 'true';
const subjectFilter = args.subject ? String(args.subject).trim().toUpperCase() : null;

async function rest(path, init = {}) {
  const res = await fetch(new URL('/rest/v1/' + path, url), {
    ...init,
    headers: {
      apikey: serviceKey,
      Authorization: 'Bearer ' + serviceKey,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw Error(`REST ${res.status}: ${await res.text()}`);
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

const resources = await rest(
  'resources?select=id,subject_id,title,type,file_url,subjects!inner(id,code)&order=id.desc&limit=' + maxFiles
);

let indexed = 0;
let skipped = 0;
let failed = 0;

for (const r of resources || []) {
  if (subjectFilter && String(r.subjects?.code || '').toUpperCase() !== subjectFilter) continue;
  const downloadUrl = publicFile(r.file_url);
  if (!downloadUrl) {
    skipped++;
    continue;
  }
  const sourceHash = crypto.createHash('sha256').update(downloadUrl).digest('hex').slice(0, 16);
  const existing = await rest(
    `resource_chunks?select=source_hash&resource_id=eq.${r.id}&limit=1`
  );
  if (existing?.[0]?.source_hash === sourceHash && args.force !== 'true') {
    skipped++;
    continue;
  }
  try {
    console.log(`Indexing [${r.subjects?.code}] ${r.title}...`);
    const res = await fetch(downloadUrl, { signal: AbortSignal.timeout(25000) });
    if (!res.ok || !res.body) throw Error(`HTTP ${res.status}`);
    const bytes = await limited(res.body, 16 * 1024 * 1024);
    const { location, pages } = await extractAllPages(
      bytes,
      res.headers.get('content-type') || '',
      downloadUrl,
      { enableOcr }
    );
    const chunks = pages
      .filter((p) => p.text && p.text.trim().length > 10)
      .map((p) => ({
        resource_id: r.id,
        subject_id: r.subject_id,
        page_number: p.page,
        location,
        content: p.text.trim(),
        is_ocr: Boolean(p.ocr),
        ocr_confidence: p.ocr?.confidence ?? null,
        source_hash: sourceHash,
        updated_at: new Date().toISOString(),
      }));
    if (chunks.length) {
      await rest('resource_chunks?on_conflict=resource_id,page_number', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify(chunks),
      });
    }
    indexed++;
    console.log(`  -> ${chunks.length} chunk(s) saved.`);
  } catch (err) {
    failed++;
    console.warn(`  -> Failed: ${err.message}`);
  }
}

console.log(`Done. indexed=${indexed} skipped=${skipped} failed=${failed}`);
