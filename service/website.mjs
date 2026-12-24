const endpoint='https://notescsbs.vercel.app/api/catalog?';
async function get(params){
  const res=await fetch(endpoint+new URLSearchParams(params),{redirect:'error',signal:AbortSignal.timeout(12000)});
  if(!res.ok)throw Error('Catalogue unavailable');
  const {data}=await res.json();
  return data;
}
let cache;
export const website={
  async subjects(){
    if(cache?.until>Date.now()) return cache.data;
    const semesters=await get({type:'semesters'});
    const groups=await Promise.all(semesters.map(async sem=>{
      const subjects=await get({type:'subjects',semesterId:sem.id,order:sem.order});
      return subjects.map(({id,name,code,is_lab,subject_type})=>({id,name,code,is_lab,subject_type,semesters:{order:sem.order}}));
    }));
    const data=groups.flat();
    cache={data,until:Date.now()+300000};
    return data;
  },
  async resources(matches,year){
    if(matches.length>16)throw Error('Narrow the search');
    const results=await Promise.all(matches.map(s=>get({type:'subject',id:s.id})));
    return results.flatMap(s=>s?.resources||[]).filter(r=>(!year||r.year===year))
      .sort((a,b)=>(b.year||0)-(a.year||0)||b.id-a.id);
  },
  async item(index,subjectId,rid){
    if(index!==0)return [];
    const s=await get({type:'subject',id:subjectId});
    const r=s?.resources?.find(x=>x.id===rid&&x.subject_id===subjectId);
    return r?[{...r,subjects:s}]:[];
  },
  notices:()=>get({type:'notices'})
};
