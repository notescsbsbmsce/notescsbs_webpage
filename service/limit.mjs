const clients=new Map();
export function allow(req){
  const ip=req.headers['x-vercel-forwarded-for']||req.socket.remoteAddress;
  const now=Date.now();
  if(clients.size>2000)clients.clear();
  let item=clients.get(ip);
  if(!item||item.until<now)clients.set(ip,item={until:now+60000,count:0});
  return ++item.count<=60;
}
