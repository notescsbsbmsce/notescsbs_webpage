import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import handler from '../api/mcp.mjs';
import { publicFile, search, read } from './library.mjs';

const server = createServer(handler);
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const address = new URL(process.env.MCP_TEST_URL || 'http://127.0.0.1:' + server.address().port + '/api/mcp');
const client = new Client({ name: 'smoke-test', version: '2.0.0' });

try {
  // Unit checks (offline)
  const demo = {
    subjects: async () => [],
    syllabi: async () => [
      { id: 'scheme-5-9', title: 'Syllabus', categories: ['syllabus'], type: 'syllabus', file_url: 'https://example.org/file.pdf' },
    ],
  };
  const scheme = await search({ semester: 5, types: ['syllabus'] }, demo);
  assert.equal(scheme.results[0].id, 'scheme-5-9');
  assert.ok(!('file_url' in scheme.results[0]));
  // Syllabus search without semester should also surface master syllabi
  const globalScheme = await search({ types: ['syllabus'] }, demo);
  assert.equal(globalScheme.results[0].id, 'scheme-5-9');
  assert.ok((await read({ id: 'scheme-5-9' }, demo)).error);
  assert.equal(publicFile('https://drive.google.com.example.com/file/d/1234567890/view'), null);

  // Syllabus resource URL points to ?section=syllabus (matching migration)
  const sylDemo = {
    subjects: async () => [{ id: 16, code: '21CS41', name: 'Database Management Systems', is_lab: false, subject_type: 'theory', semesters: { order: 4 } }],
    resources: async () => [{ id: 99, subject_id: 16, title: 'DBMS Syllabus', type: 'syllabus', unit: null, year: null, file_url: 'https://example.org/syl.pdf' }],
    syllabi: async () => [],
  };
  const sylRes = await search({ query: 'DBMS', types: ['syllabus'] }, sylDemo);
  assert.match(sylRes.results[0].url, /\?section=syllabus&resource=99$/);

  // HTTP / CORS / Origin checks
  assert.equal((await fetch(address)).status, 405);
  assert.equal((await fetch(address, { method: 'POST', headers: { Origin: 'https://untrusted.example' } })).status, 403);
  const preflight = await fetch(address, { method: 'OPTIONS', headers: { Origin: 'https://gemini.google.com' } });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('access-control-allow-origin'), 'https://gemini.google.com');

  // Live MCP handshake
  await client.connect(new StreamableHTTPClientTransport(address));
  assert.equal(client.getServerVersion()?.name, 'notescsbs');

  const list = await client.listTools();
  console.log('Tools:', list.tools.map((t) => t.name));
  assert.ok(list.tools.every((t) => t.annotations.readOnlyHint));
  assert.ok(list.tools.some((t) => t.name === 'study_pack'));
  assert.ok(list.tools.some((t) => t.name === 'search_content'));

  const prompts = await client.listPrompts();
  console.log('Prompts:', prompts.prompts.map((p) => p.name));
  assert.ok(prompts.prompts.some((p) => p.name === 'compare_pyqs'));

  const resources = await client.listResources();
  console.log('Resources:', resources.resources.map((r) => r.uri));
  assert.ok(resources.resources.some((r) => r.uri === 'notescsbs://subjects'));

  // Actionable validation error check
  const invalid = await client.callTool({ name: 'fetch', arguments: { id: 'https://example.org' } });
  assert.ok(invalid.isError);
  assert.match(invalid.content[0].text, /Invalid.*arguments/i);

  const call = async (name, args) => {
    const result = await client.callTool({ name, arguments: args });
    assert.ok(!result.isError, result.content[0].text.slice(0, 500));
    return JSON.parse(result.content[0].text);
  };

  // One-shot study_pack test
  const pack = await call('study_pack', { subject: 'ERP', kind: 'cie', year: 2026 });
  assert.equal(pack.subject?.code, '21AI55');
  assert.ok(pack.documents?.length >= 1);
  console.log('study_pack ERP CIE 2026 docs:', pack.documents.length);

  const { results } = await call('search', { query: 'ERP', types: ['cie1', 'cie2', 'cie3'], year: 2026 });
  console.log('Papers', results.map((r) => r.type));
  for (const type of ['cie1', 'cie2', 'cie3']) {
    const match = results.find((r) => r.type === type);
    assert.ok(match);
    const data = await call('fetch', { id: match.id });
    console.log(type, data.pages?.[0]?.text.length, data.error);
    assert.ok(data.pages[0].text.length > 300);
  }
  const see = await call('find_papers', { query: 'DBMS', semester: 4, exam: 'see', year: 2025 });
  const scan = see.results.find((r) => r.type === 'see' && r.code === '21CS41');
  if (!scan) throw Error('Missing DBMS SEE');
  const paper = await call('fetch', { id: scan.id });
  if (!paper.pages?.some((p) => p.text.length > 100)) throw Error('Unreadable SEE scan');
  console.log('DBMS SEE', paper.pages.length, 'pages', paper.pages.filter((p) => p.ocr).length, 'OCR');
  const pyqs = await call('find_papers', { query: '21CS42', year: 2026 });
  if (!pyqs.results.some((r) => r.type === 'see' && r.year === 2026)) throw Error('Missing 2026 SEE');
  const subjects = await call('list_subjects', { semester: 4 });
  if (!subjects.some((s) => s.code === '21CS41')) throw Error('Semester lookup failed');
  for (const [query, type, keyword, unit] of [
    ['DBMS', 'notes', 'part2', 1],
    ['21CSL34', 'lab', 'C Programs'],
    ['21CS42', 'syllabus'],
    ['21CS51', 'syllabus'],
    ['21MBA563', 'question_bank'],
    ['21CS31', 'slides', 'Presentation'],
    ['21CS33', 'slides', 'PPT'],
    ['21CS31', 'book', 'Book 1'],
  ]) {
    const { results } = await call('search', { query, types: [type], keyword, unit });
    const match = results.find((r) => r.categories.includes(type));
    if (!match) throw Error('Missing ' + query + ' ' + type);
    const doc = await call('fetch', { id: match.id });
    const size = doc.pages?.reduce((n, p) => n + p.text.length, 0);
    if (query === 'DBMS' || (query === '21CS31' && type === 'slides')) {
      assert.equal(doc.format, 'PPTX');
      assert.ok(size > 100);
      const more = await call('fetch', { id: match.id, page: 6 });
      assert.equal(more.pages[0].page, 6);
      assert.ok(more.pages.some((p) => p.text.trim()));
    }
    if (!size) throw Error('Empty ' + query + ' ' + type);
    console.log(query, type, doc.format, size, 'characters in first batch');
  }
  console.log('Recent notices', (await call('latest_notices', {})).length);
  console.log('ALL TESTS PASSED');
} finally {
  await client.close();
  server.closeAllConnections();
  server.close();
}
