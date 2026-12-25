#!/usr/bin/env node
import { fileURLToPath } from 'node:url';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createNotesServer } from './server.mjs';
import { website } from './website.mjs';

async function check(){
  const {Client}=await import('@modelcontextprotocol/sdk/client/index.js');
  const {StdioClientTransport}=await import('@modelcontextprotocol/sdk/client/stdio.js');
  const client=new Client({name:'notes-check',version:'1.2.0'});
  try{
    const transport=new StdioClientTransport({command:process.execPath,args:[fileURLToPath(import.meta.url)]});
    await client.connect(transport);
    const {tools}=await client.listTools();
    console.log('Connected:',tools.map(t=>t.name).join(', '));
    if(tools.length!==5||!tools.every(t=>t.annotations?.readOnlyHint))throw Error('Unexpected tool list');
    const call=async(name,args)=>{
      const result=await client.callTool({name,arguments:args});
      if(result.isError)throw Error('Tool failed: '+name);
      return JSON.parse(result.content[0].text);
    };
    const types=['cie1','cie2','cie3'];
    const {results}=await call('search',{query:'ERP',types,year:2026});
    for(const type of types){
      const paper=results.find(r=>r.type===type);
      if(!paper)throw Error('Missing paper: '+type);
      const {pages}=await call('fetch',{id:paper.id});
      const size=pages?.[0]?.text.length;
      if(!size||size<300)throw Error('No usable text for '+type);
      console.log(paper.title, paper.year, size, 'characters');
    }
    const see=await call('find_papers',{query:'DBMS',semester:4,exam:'see',year:2025});
    const scan=see.results.find(r=>r.type==='see'&&r.code==='21CS41');
    if(!scan)throw Error('Missing DBMS SEE');
    const paper=await call('fetch',{id:scan.id});
    if(!paper.pages?.some(p=>p.text.length>100))throw Error('Unreadable SEE scan');
    console.log('DBMS SEE',paper.pages.length,'pages',paper.pages.filter(p=>p.ocr).length,'OCR');
    const pyqs=await call('find_papers',{query:'21CS42',year:2026});
    if(!pyqs.results.some(r=>r.type==='see'&&r.year===2026))throw Error('Missing 2026 SEE');
    const subjects=await call('list_subjects',{semester:4});
    if(!subjects.some(s=>s.code==='21CS41'))throw Error('Semester lookup failed');
    for(const [query,type,keyword,unit] of [
      ['DBMS','notes','part2',1],['21CSL34','lab','C Programs'],
      ['21CS42','syllabus'],['21CS51','syllabus'],['21MBA563','question_bank'],
      ['21CS31','slides','Presentation'],['21CS33','slides','PPT'],['21CS31','book','Book 1']
    ]){
      const {results}=await call('search',{query,types:[type],keyword,unit});
      const match=results.find(r=>r.categories.includes(type));
      if(!match)throw Error('Missing '+query+' '+type);
      const doc=await call('fetch',{id:match.id});
      const size=doc.pages?.reduce((n,p)=>n+p.text.length,0);
      if(!size)throw Error('Empty '+query+' '+type);
      console.log(query,type,doc.format,size,'characters in first batch');
    }
    const notices=await call('latest_notices',{});
    console.log('Recent notices:',notices.length);
    console.log('PASS');
  }finally{await client.close()}
}

if(process.argv[2]==='--test'){
  await check();
}else if(process.argv[2]==='--config'){
  console.log(JSON.stringify({mcpServers:{'mcpnotescsbs':{command:process.execPath,args:[fileURLToPath(import.meta.url)]}}},null,2));
}else{
  // Reserve stdout for the MCP protocol, even if a PDF parser logs a warning.
  console.log=console.error;
  await createNotesServer(website).connect(new StdioServerTransport());
}
