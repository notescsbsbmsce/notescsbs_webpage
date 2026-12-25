const fs = require('fs');
const path = require('path');

const BASE_URL = 'https://notescsbs.vercel.app';
const lastmod = new Date().toISOString().split('T')[0];

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function cleanCoursePath(code) {
  return String(code || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

async function fetchLiveSubjects() {
  const res = await fetch(`${BASE_URL}/api/v1/subjects`, {
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data) || !data.length) throw new Error('Empty subject list');
  return data.sort((a, b) => (a.semester || 0) - (b.semester || 0) || a.id - b.id);
}

async function main() {
  let subjects = [];
  try {
    subjects = await fetchLiveSubjects();
    console.log(`Fetched ${subjects.length} live subjects from ${BASE_URL}/api/v1/subjects`);
  } catch (err) {
    console.error('Failed to fetch live subjects:', err.message);
    process.exit(1);
  }

  const semesters = [...new Set(subjects.map((s) => s.semester).filter((n) => Number.isInteger(n)))].sort((a, b) => a - b);

  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:video="http://www.google.com/schemas/sitemap-video/1.1"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">

  <!-- Core Indexable Pages -->
  <url>
    <loc>${BASE_URL}/</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
    <image:image>
      <image:loc>${BASE_URL}/newlogo.png</image:loc>
      <image:title>Notes CSBS Academic Repository</image:title>
    </image:image>
  </url>
  <url>
    <loc>${BASE_URL}/courses</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.95</priority>
  </url>
  <url>
    <loc>${BASE_URL}/syllabus</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${BASE_URL}/connect</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.95</priority>
    <video:video>
      <video:thumbnail_loc>${BASE_URL}/newlogo.png</video:thumbnail_loc>
      <video:title>Connect Notes CSBS MCP to ChatGPT, Claude, Gemini &amp; Perplexity</video:title>
      <video:description>Step-by-step walkthrough showing how to connect the free Notes CSBS MCP server and API to ChatGPT, Claude, Gemini, Perplexity, Grok, and Copilot to analyze PYQs, repeated topic frequency, and unit notes.</video:description>
      <video:content_loc>${BASE_URL}/notes-csbs-mcp.mp4</video:content_loc>
      <video:family_friendly>yes</video:family_friendly>
    </video:video>
  </url>
  <url>
    <loc>${BASE_URL}/notices</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.85</priority>
  </url>
  <url>
    <loc>${BASE_URL}/ask</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${BASE_URL}/blog</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>${BASE_URL}/search</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.75</priority>
  </url>
  <url>
    <loc>${BASE_URL}/contributors</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>
  <url>
    <loc>${BASE_URL}/privacy</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.4</priority>
  </url>

  <!-- Live Semester Pages -->
`;

  for (const sem of semesters) {
    xml += `  <url><loc>${BASE_URL}/semester/${sem}</loc><lastmod>${lastmod}</lastmod><changefreq>weekly</changefreq><priority>0.9</priority></url>\n`;
  }

  xml += `\n  <!-- Live Subject Pages (Exact Numeric IDs, 200 OK) -->\n`;
  for (const s of subjects) {
    xml += `  <!-- ${escapeXml(s.name)} (${escapeXml(s.code)}) -->\n`;
    xml += `  <url><loc>${BASE_URL}/subject/${s.id}</loc><lastmod>${lastmod}</lastmod><changefreq>weekly</changefreq><priority>0.85</priority></url>\n`;
  }

  xml += `\n  <!-- Plain-HTML AI & Search Readable Study Indexes (/ask) -->\n`;
  for (const s of subjects) {
    const slug = cleanCoursePath(s.code);
    if (!slug) continue;
    xml += `  <url><loc>${BASE_URL}/ask/${escapeXml(slug)}</loc><lastmod>${lastmod}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>\n`;
    xml += `  <url><loc>${BASE_URL}/ask/${escapeXml(slug)}/pyq</loc><lastmod>${lastmod}</lastmod><changefreq>weekly</changefreq><priority>0.75</priority></url>\n`;
  }

  xml += `</urlset>\n`;

  const outPath = path.join(__dirname, 'public/sitemap.xml');
  fs.writeFileSync(outPath, xml, 'utf8');
  const urlCount = (xml.match(/<loc>/g) || []).length;
  console.log(`Generated ${outPath} with ${urlCount} verified URLs (including ${subjects.length} live subjects).`);
}

main();
