// Public HTML for web-enabled chats and text-only browsers. No user questions in URLs.
import {tools} from '../service/library.mjs';
import {coursePath, focusTypes, selectSources} from '../src/lib/study-intent.mjs';
import {allow} from '../service/limit.mjs';

const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const link=(path,title)=>'<a href="'+escape(path)+'">'+escape(title)+'</a>';
const run=(name,args)=>tools[name].run(tools[name].schema.parse(args));
const root='/ask';
function html(title,body){
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escape(title)} | Notes CSBS</title>
  <style>
    :root{color-scheme:light dark;--link:#185aca;--edge:#d6e0ee;--sub:#495972}
    @media(prefers-color-scheme:dark){:root{--link:#84b5ff;--edge:#303b49;--sub:#aab6cb}}
    body{margin:0 auto;padding:24px 6% 96px;max-width:840px;font:16px/1.65 system-ui,sans-serif;overflow-wrap:anywhere}
    nav{display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px;padding:0 0 18px;border-bottom:1px solid var(--edge)}
    a{color:var(--link);text-underline-offset:4px}h1,h2{letter-spacing:-.04em;line-height:1.2}h1{font-size:clamp(2rem,6vw,3rem)}
    h3,p{margin:.65em 0}li{margin:.6em 0}ul{padding-left:1.2em}section{padding-block:18px;border-top:1px solid var(--edge)}
    pre{white-space:pre-wrap;font:inherit}small{color:var(--sub)}.paths{display:flex;gap:8px;flex-wrap:wrap;margin:18px 0}
    .paths a{padding:8px 14px;border:1px solid var(--edge);border-radius:10px;text-decoration:none;font-weight:600}
  </style></head><body><nav><strong>${link('/','Notes CSBS')}</strong>${link('/ask','Subject index')}${link('/connect','Ask a question')}</nav>
  <main><h1>${escape(title)}</h1>${body}</main></body></html>`;
}
function index(subjects) {
  const groups=new Map();
  for(const s of subjects){
    if(!groups.has(s.semester))groups.set(s.semester,[]);
    const path=root+'/'+coursePath(s.code);
    groups.get(s.semester).push('<li>'+link(path,s.name+' ('+s.code+')')+' · '+link(path+'/cie','CIE')+' · '+link(path+'/see','SEE')+' · '+link(path+'/notes','Notes')+'</li>');
  }
  return '<p>Public study materials from the BMSCE CSBS student library. Open a subject for notes, labs, syllabi and previous papers. Availability varies by subject.</p>'+
    [...groups].sort(([a],[b])=>a-b).map(([sem,items])=>'<h2>Semester '+escape(sem)+'</h2><ul>'+items.join('')+'</ul>').join('');
}

async function excerpt(row) {
  const source='<h2>'+escape([row.title,row.type.toUpperCase(),row.year].filter(Boolean).join(' · '))+'</h2>'+link(row.url,'Open original');
  try{
    const d=await run('fetch',{id:row.id});
    if(!d.pages?.length)throw Error();
    let budget=8500;
    let partial=!!d.nextPage;
    const pages=d.pages.map(p=>{
      const text=p.text.slice(0,budget);
      budget-=text.length;
      if(p.truncated||text.length<p.text.length)partial=true;
      if(!text&&p.text)return '';
      return '<h3>'+escape(d.location||'Page')+' '+p.page+(p.ocr?' · OCR, verify with original':'')+'</h3><pre>'+escape(text||'No readable text on this page.')+'</pre>';
    });
    return source+pages.join('')+(partial?'<small>Partial excerpt. Open the original to read the rest.</small>':'');
  }catch{return source+'<p>Text unavailable. Open the original to check the file.</p>'}
}

export default async function handler(req,res){
  const reply=(status,title,body)=>{
    res.writeHead(status,{'Content-Type':'text/html; charset=utf-8','Cache-Control':status===200?'public, max-age=60, s-maxage=300':'no-store',
      'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'",
      'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});
    res.end(req.method==='HEAD'?undefined:html(title,body));
  };
  if(!['GET','HEAD'].includes(req.method)){res.setHeader('Allow','GET, HEAD');return reply(405,'Use a web link','')}
  if(!allow(req))return reply(429,'Please try again in a minute','');
  const url=new URL(req.url,'http://localhost');
  const params=url.searchParams;
  const segments=url.pathname.split('/').filter(Boolean);
  if(segments[0]==='ask'){
    params.set('course',segments[1]||'');
    params.set('focus',segments[2]||'');
  }
  const year=params.has('year')?Number(params.get('year')):undefined;
  const course=(params.get('course')||'').toLowerCase();
  const focus=(params.get('focus')||'').toLowerCase();
  const unit=focus.match(/^unit-([1-9]\d?)$/)?.[1];
  const missing=()=>reply(404,'Study link not found',link(root,'Choose a subject'));
  if(segments.length>3||year!==undefined&&(!Number.isInteger(year)||year<1990||year>2100))return missing();
  if(!/^[a-z0-9-]{0,32}$/.test(course)||focus&&(!course||(!unit&&!Object.hasOwn(focusTypes,focus))))return missing();
  try{
    const subjects=await run('list_subjects',{});
    if(!course)return reply(200,'CSBS study library',index(subjects));
    const matches=subjects.filter(s=>s.code.toLowerCase()===course||coursePath(s.code)===course);
    if(matches.length!==1)return missing();
    const subject=matches[0];
    const path=root+'/'+coursePath(subject.code);
    const types=unit?['notes']:focusTypes[focus];
    const list=await run('search',{query:subject.code,semester:subject.semester,year,types,unit:unit?Number(unit):undefined});
    const records=list.results.filter(r=>r.code===subject.code);
    const title=subject.name+(focus?' · '+focus.replace('-',' ').toUpperCase():'')+(year?' · '+year:'');
    let body='<p>'+escape(subject.code)+' · Semester '+subject.semester+' · '+link(subject.url,'All course files')+'</p>';
    const tabs={cie:'CIE',see:'SEE',notes:'Notes',lab:'Labs',syllabus:'Syllabus',slides:'Slides',pyq:'All papers'};
    body+='<div class="paths">'+Object.entries(tabs).map(([key,label])=>link(path+'/'+key+(year?'?year='+year:''),label)).join('')+'</div>';
    if(!records.length)return reply(200,title,body+'<p>No public materials match this selection.</p>');
    if(focus){
      const chosen=selectSources(records,types);
      body+='<p>Excerpts from '+chosen.length+' of '+(list.nextOffset?'at least ':'')+records.length+' matching files. Verify scanned text, marks and formulas against the originals.</p>';
      if(list.missingTypes.length)body+='<p>Unavailable: '+escape(list.missingTypes.join(', ').toUpperCase())+'</p>';
      const excerpts=[];
      for(let i=0;i<chosen.length;i+=2)excerpts.push(...await Promise.all(chosen.slice(i,i+2).map(excerpt)));
      body+=excerpts.map(s=>'<section>'+s+'</section>').join('');
    }
    body+='<h2>Source files</h2><ul>'+records.map(r=>{
      const unitNo=String(r.unit||'').match(/\d+/)?.[0];
      const part=unitNo&&r.type==='notes'?'unit-'+unitNo:r.type==='book'?'books':r.type==='question_bank'?'bank':r.type;
      return '<li>'+link(r.url,[r.title,r.type.toUpperCase(),r.year].filter(Boolean).join(' · '))+(focus?'':' · '+link(path+'/'+part+(year?'?year='+year:''),'Read excerpts'))+'</li>';
    }).join('')+'</ul>';
    return reply(200,title,body);
  }catch{return reply(503,'The library is taking a break','<p>Try again shortly or '+link('/connect','use the study page')+'.</p>')}
}
