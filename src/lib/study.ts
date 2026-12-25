export type Paper = {id:string;title:string;subject:string;code:string;type:string;unit:string|null;categories:string[];year:number|null;url:string};
export type Result = {message?:string;results:Paper[]; missingTypes:string[]; nextOffset:number|null};
type Document = Paper & {location?:string;error?:string; nextPage?:number; pages?:{page:number;text:string;truncated:boolean;needsOCR:boolean;ocr?:{confidence:number}}[]};
const endpoint = window.location.origin + "/api/mcp";

async function request(method:string,params:object){
  const res=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json, text/event-stream"},
    body:JSON.stringify({jsonrpc:"2.0",id:1,method,params})});
  if(!res.ok)throw Error(res.status===429?"Too many requests. Please wait a minute.":"Study service unavailable. Please try again.");
  const json=await res.json();
  if(json.error||!json.result)throw Error("Could not reach the catalogue. Please retry.");
  return json.result;
}
export async function call<T,>(name:string,args:object):Promise<T>{
  const result=await request("tools/call",{name,arguments:args});
  if(result.isError && name!=="fetch")throw Error("Could not read the catalogue. Please retry.");
  return JSON.parse(result.content[0].text);
}

export async function collect(chosen:Paper[],start:number,report?:(text:string)=>void){
  const parts:string[]=[];
  const failures:string[]=[];
  let readable=0;
  for(const item of chosen){
    report?.("Reading "+(parts.length+1)+" of "+chosen.length+" · "+item.title);
    const doc:Document=await call<Document>("fetch",{id:item.id,page:start})
      .catch(()=>({...item,error:"Request failed. Retry this file."}));
    if(doc.error)failures.push(item.title+": "+doc.error);
    const pages=doc.pages?.map(p=>{
      if(p.text.trim())readable++;
      return (doc.location||"Page")+" "+p.page+(p.ocr?" (OCR, verify with the original)":"")+(p.truncated?" (partial)":"")+"\n"+(p.text.trim()||"No embedded text. OCR may be needed.");
    });
    parts.push([item.subject+" ("+item.code+") | "+item.title+" | "+item.type.toUpperCase()+" "+(item.year||""),item.url,
      ...(pages||[doc.error||"Unavailable"]),doc.nextPage?"Partial selection. Continue at "+doc.nextPage+".":""].join("\n"));
  }
  return {parts,readable,failures};
}
