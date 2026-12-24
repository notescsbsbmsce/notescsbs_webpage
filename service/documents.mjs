import yauzl from "yauzl";
import { SaxesParser } from "saxes";
import CFB from "cfb";

function batch(parts,start,format,location) {
  const pages=parts.slice(start-1,start+4).map((value,i)=>{
    const text=value.trim();
    return {page:start+i,text:text.slice(0,6000),truncated:text.length>6000,needsOCR:!text};
  });
  if(!pages.length)return {error:"No text at this position.",pageCount:parts.length};
  return {format,location,pages,pageCount:parts.length,nextPage:start+pages.length<=parts.length?start+pages.length:null};
}
function chunks(text){
  return text.replace(/\r\n/g,"\n").match(/[\s\S]{1,6000}/gu)||[];
}

// Read only slide bodies or the main document. Do not follow relationships or load media.
function officeParts(bytes){
  return new Promise((resolve,reject)=>{
    yauzl.fromBuffer(bytes,{lazyEntries:true},(err,zip)=>{
      if(err)return reject(err);
      const parts=new Map();
      const order=[];
      const targets=new Map();
      let total=0;
      const stop=e=>{zip.close();reject(e)};
      if(zip.entryCount>5000)return stop(Error("Archive too large"));
      zip.on("error",stop);
      zip.on("end",()=>{
        const ids=order.map(id=>targets.get(id));
        // Follow internal slide IDs only. Never load external relationships.
        if(ids.length && ids.length<=500 && new Set(ids).size===ids.length && ids.every(id=>parts.has(id))){
          return resolve(new Map(ids.map((id,i)=>[i+1,parts.get(id)])));
        }
        resolve(parts);
      });
      zip.on("entry",entry=>{
        const slide=entry.fileName.match(/^ppt\/slides\/slide(\d+)\.xml$/);
        const manifest=entry.fileName==="ppt/presentation.xml";
        const rels=entry.fileName==="ppt/_rels/presentation.xml.rels";
        if(!manifest&&!rels&&!slide&&entry.fileName!=="word/document.xml")return zip.readEntry();
        total+=entry.uncompressedSize;
        if(total>16*1024*1024||parts.size>=500)return stop(Error("Document too large"));
        zip.openReadStream(entry,(error,stream)=>{
          if(error)return stop(error);
          const output=[];
          const parser=new SaxesParser({xmlns:true});
          let active=false;
          parser.on("doctype",()=>{throw Error("Unsupported XML")});
          parser.on("opentag",tag=>{
            if(manifest && tag.local==="sldId"){
              const ref=Object.values(tag.attributes).find(a=>a.local==="id"&&a.prefix);
              if(ref)order.push(ref.value);
            }
            if(rels && tag.local==="Relationship"){
              const target=tag.attributes.Target?.value.match(/^(?:\/ppt\/)?slides\/slide(\d+)\.xml$/);
              if(target && tag.attributes.TargetMode?.value!=="External")targets.set(tag.attributes.Id?.value,Number(target[1]));
            }
            active=tag.local==="t";
          });
          parser.on("text",text=>{if(active)output.push(text)});
          parser.on("closetag",tag=>{
            active=false;
            if(["p","br","tab","tc"].includes(tag.local))output.push("\n");
          });
          stream.setEncoding("utf8");
          stream.on("error",stop);
          stream.on("data",data=>{
            try{parser.write(data)}catch(e){stream.destroy();stop(e)}
          });
          stream.on("end",()=>{
            try{
              parser.close();
              if(!manifest&&!rels)parts.set(slide?Number(slide[1]):0,output.join(""));
              zip.readEntry();
            }catch(e){stop(e)}
          });
        });
      });
      zip.readEntry();
    });
  });
}

// Older PowerPoint stores text atoms in nested binary records. Reading order is approximate.
function oldSlides(bytes){
  const item=CFB.find(CFB.read(bytes,{type:"buffer"}),"PowerPoint Document");
  if(!item?.content)throw Error("Unsupported binary");
  const data=Buffer.from(item.content);
  const strings=new Set();
  function visit(i,end,depth){
    if(depth>32)return;
    while(i+8<=end){
      const nested=(data[i]&15)===15;
      const type=data.readUInt16LE(i+2);
      const next=i+8+data.readUInt32LE(i+4);
      if(next>end)break;
      if(nested)visit(i+8,next,depth+1);
      else if(type===4000||type===4008)strings.add(data.toString(type===4000?"utf16le":"latin1",i+8,next).replace(/\r/g,"\n"));
      i=next;
    }
  }
  visit(0,data.length,0);
  return chunks([...strings].join("\n"));
}

export async function otherDocument(bytes,start,contentType,url){
  if(bytes.readUInt16BE(0)===0x504b){
    const parts=await officeParts(bytes);
    if(parts.has(0))return batch(chunks(parts.get(0)),start,"DOCX","text block");
    return batch([...parts].sort(([a],[b])=>a-b).map(([,text])=>text),start,"PPTX","slide");
  }
  if(bytes.subarray(0,8).toString("hex")==="d0cf11e0a1b11ae1"){
    return batch(oldSlides(bytes),start,"PPT","text block");
  }
  if(/^text\/plain\b/i.test(contentType)||/\.(txt|csv|java|py|c|cpp|sql|sh)$/i.test(new URL(url).pathname)){
    const text=new TextDecoder("utf-8",{fatal:true}).decode(bytes);
    if(!text.includes("\0")&&!/^\s*<(?:!doctype|html)/i.test(text))return batch(chunks(text),start,"Text","text block");
  }
  return {error:"Unsupported file or access page. Use the original source."};
}
