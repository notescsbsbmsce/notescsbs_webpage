import { createNotesServer } from '../service/server.mjs';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { limited } from '../service/library.mjs';

const clients=new Map();
function allow(req){
  const ip=req.headers['x-vercel-forwarded-for']||req.socket.remoteAddress;
  const now=Date.now();
  if(clients.size>2000)clients.clear();
  let item=clients.get(ip);
  if(!item||item.until<now)clients.set(ip,item={until:now+60000,count:0});
  return ++item.count<=60;
}
export default async function handler(req,res){
  const reply=(code,data)=>{
    res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});
    res.end(JSON.stringify(data));
  };
  if(req.method!=='POST'){res.setHeader('Allow','POST');return reply(405,{error:'Use POST'})}
  const origin=req.headers.origin;
  if(origin&& !['https://'+req.headers.host,'http://localhost:'+req.socket.localPort,'http://127.0.0.1:'+req.socket.localPort,'https://claude.ai','https://chatgpt.com'].includes(origin))return reply(403,{error:'Unknown origin'});
  if(!allow(req))return reply(429,{error:'Try again in a minute.'});
  if(!req.headers['content-type']?.startsWith('application/json'))return reply(415,{error:'Expected JSON'});
  let body;
  try{
    body=req.body??JSON.parse((await limited(req,16384)).toString());
    if(typeof body==='string')body=JSON.parse(body);
    if(!body||Array.isArray(body)||JSON.stringify(body).length>16384)throw Error();
  }catch{return reply(400,{error:'Invalid request'})}
  const server=createNotesServer();
  const transport=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true});
  res.once('close',()=>void server.close());
  try{
    await server.connect(transport);
    await transport.handleRequest(req,res,body);
  }catch{
    if(!res.headersSent)reply(500,{error:'MCP request failed'});
    else res.end();
  }
}
