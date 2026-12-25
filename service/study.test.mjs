import assert from 'node:assert/strict';
import { test } from 'node:test';
import { coursePath, coursesFor, filtersFor, linkFocus, selectSources } from '../src/lib/study-intent.mjs';
import { tools } from './library.mjs';
import ask from '../api/ask.mjs';

const subjects=[
  {name:'Enterprise Resource Planning with AI',code:'21AI55',semester:5,url:'/subject/28'},
  {name:'Java Programming',code:'21CS53',semester:5,url:'/subject/26'},
  {name:'Database Management Systems',code:'21CS41',semester:4,url:'/subject/16'}
];
test('Typed questions select the right course and material',()=>{
  for(const [question,path] of [
    ['Which topics repeat in ERP CIE 1, 2 and 3?', 'erp/cie'],
    ['DBMS SEE 2025','dbms/see'],['Explain Java Unit 1 with examples.','java/unit-1'],
    ['21CS53 lab programs','java/lab'],['Java CIE and SEE papers','java/pyq'],
    ['21CS41 CIE2','dbms/cie2'],['Java slides','java/slides']
  ]){
    const matches=coursesFor(question,subjects);
    assert.equal(matches.length,1);
    assert.equal(coursePath(matches[0].code)+'/'+linkFocus(filtersFor(question)),path);
  }
  assert.equal(filtersFor('Semester 5 ERP 2026').year,2026);
  assert.equal(coursesFor('Semester 4 Java',subjects).length,0);
  assert.deepEqual(selectSources(['cie3','cie3','cie1','cie2','see'].map(t=>({categories:[t]})),filtersFor('Java PYQs').types).map(f=>f.categories[0]),['cie1','cie2','cie3','see']);
});

async function render(url,method='GET'){
  const res={setHeader(){},writeHead(code){this.status=code},end(body){this.body=body}};
  await ask({url,method,headers:{},socket:{remoteAddress:'::1'}},res);
  return res;
}
test('Public pages accept Vercel rewrites, escape sources and handle missing papers',async t=>{
  t.mock.method(tools.list_subjects,'run',async()=>subjects);
  t.mock.method(tools.search,'run',async args=>{
    assert.equal(args.query,'21AI55');
    if(args.types.includes('see'))return {results:[]};
    assert.equal(args.year,2026);
    return {results:[{id:'0-28-326',type:'cie1',code:args.query,title:'<img onerror=bad>',categories:['cie1'],url:'/subject/28'}],missingTypes:['cie2','cie3']};
  });
  t.mock.method(tools.fetch,'run',async()=>({pages:[{page:1,text:'<script>test</script>',ocr:{}}]}));
  for(const path of ['/api/ask?course=erp&focus=cie&year=2026','/ask/erp/cie?year=2026']){
    const {body,status}=await render(path);
    assert.equal(status,200);
    assert.doesNotMatch(body,/<script>|<img/);
    assert.match(body,/&lt;script&gt;/);
    assert.match(body,/OCR/);
    assert.match(body,/CIE2, CIE3/);
  }
  assert.match((await render('/ask/erp/see')).body,/No public materials/);
  assert.equal((await render('/ask/erp/__proto__')).status,404);
  assert.equal((await render('/ask/erp/constructor')).status,404);
  assert.equal((await render('/ask/erp?year=NaN')).status,404);
  assert.equal((await render('/ask','POST')).status,405);
  assert.equal((await render('/ask','HEAD')).body,undefined);
});
