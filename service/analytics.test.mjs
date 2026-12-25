import {test} from 'node:test';
import assert from 'node:assert/strict';
import {tools} from './library.mjs';

test('Counts readable papers once, follows pages, excludes incomplete OCR and continues batches',async t=>{
  const files=['a','b','c'].map(id=>({id,code:'DBMS',semester:4}));
  t.mock.method(tools.find_papers,'run',async ({offset})=>offset
    ? {results:[files[1],files[2]]}
    : {results:files.slice(0,2),nextOffset:2});
  t.mock.method(tools.fetch,'run',async ({id,page})=>({
    pages:[{page,text:id==='c'?'NoSQL':'Structured query language and SQL',needsOCR:id==='b'}],
    nextPage:page===1?2:null,pageCount:2
  }));
  const tool=tools.analyze_pyqs;
  const args=tool.schema.parse({query:'DBMS',topics:[{label:'SQL',aliases:['structured query language']}]});
  const first=await tool.run(args);
  assert.equal(first.found,3);
  assert.equal(first.denominator,1);
  assert.equal(first.excluded[0].id,'b');
  assert.equal(first.topics[0].count,1);
  assert.deepEqual(first.topics[0].hits[0].pages,[1,2]);
  assert.equal(first.nextStart,2);
  const last=await tool.run({...args,start:first.nextStart});
  assert.equal(last.topics[0].count,0);
  assert.equal(last.nextStart,null);
});

test('Refuses ambiguous courses without reading documents',async t=>{
  t.mock.method(tools.find_papers,'run',async()=>({results:[{id:'a',code:'A'},{id:'b',code:'B'}]}));
  assert.match((await tools.analyze_pyqs.run({topics:[],query:'DB'})).error,/one course/);
});
