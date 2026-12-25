// Keep free-form questions in the browser. Only catalogue filters go to the server.
const aliases = {
  "21AI55":["erp","enterprise resource planning"],
  "21CS53":["java"], "21CS41":["dbms","database management"],
  "21CS31":["dsa","data structures"], "21CS32":["os"],
  "21CS33":["coa"], "21CS51":["se","software engineering"],
  "21CS52":["cn"],"21CS54":["fsd","full stack"], "21CSL34":["unix","usp"],
  "21CS42":["daa","ada"], "21CS43":["flat"], "21CS561":["ai"],
  "21AI64":["ml","machine learning"], "21AI651":["genai","generative ai"]
};
const normalize = value => value.toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const exams=["cie1","cie2","cie3","see"];

export function coursePath(code) {
  return (aliases[code]?.[0] || code).toLowerCase();
}

export function coursesFor(question, subjects) {
  const text=" "+normalize(question)+" ";
  const sem=text.match(/\bsem(?:ester)? ([1-8])\b/)?.[1];
  const ranked=[];
  for(const s of subjects){
    if(sem && s.semester!==Number(sem))continue;
    const names=[s.code,s.name,...(aliases[s.code]||[])];
    const initials=normalize(s.name).split(" ").filter(w=>!["of","with","and","the","for"].includes(w)).map(w=>w[0]).join("");
    if(initials.length>2)names.push(initials);
    const found=names.map(normalize).filter(n=>n && text.includes(" "+n+" "));
    if(found.length)ranked.push({s,score:found.includes(normalize(s.code))?100:Math.max(...found.map(n=>n.length))});
  }
  const exact=ranked.filter(r=>r.score===100);
  return (exact.length?exact:ranked.sort((a,b)=>b.score-a.score)).map(item=>item.s);
}

export function filtersFor(question) {
  const text=normalize(question);
  const year=Number(text.match(/\b(?:19|20)\d{2}\b/)?.[0])||undefined;
  const semester=Number(text.match(/\bsem(?:ester)? ([1-8])\b/)?.[1])||undefined;
  const unit=Number(text.match(/\b(?:unit|module) ?([1-9]\d?)\b/)?.[1])||undefined;
  const types=new Set();
  const cie=/\b(?:cie|internal)s? ?[123]?\b/.test(text);
  const see=/\b(?:see|semester end|end sem|endsem|final exam)s?\b/.test(text.replace(/\b(?:let me|can i|want to|please) see\b/g," "));
  if(cie){
    const phases=text.match(/\b(?:cie|internal)s? ?([123](?:(?: and | | to )(?:cie ?)?[123])*)\b/)?.[1];
    const nums=phases&&!phases.includes(" to ")?phases.match(/[123]/g):["1","2","3"];
    for(const num of nums)types.add("cie"+num);
  }
  if(see)types.add("see");
  if(!cie&&!see&&/\b(pyqs?|past papers?|exam papers?|question papers?|previous year|papers?)\b/.test(text))exams.forEach(t=>types.add(t));
  if(/\b(syllabus|syllabi|curriculum)\b/.test(text))types.add("syllabus");
  if(/\b(labs?|laboratory|practicals?|viva)\b/.test(text))types.add("lab");
  if(/\b(slides?|pptx?|presentations?)\b/.test(text))types.add("slides");
  if(/\b(textbooks?|books?)\b/.test(text))types.add("book");
  if(/\b(question banks?|qb)\b/.test(text))types.add("question_bank");
  if(/\bnotes?\b/.test(text)||!types.size)types.add("notes");
  return {year,unit,semester,types:[...types]};
}

// Cover each requested kind before adding more files of the same kind.
export function selectSources(rows,types,limit=4) {
  const picked=new Set();
  for(const type of types){
    if(picked.size===limit)break;
    const row=rows.find(r=>r.categories.includes(type));
    if(row)picked.add(row);
  }
  for(const row of rows){
    if(picked.size===limit)break;
    picked.add(row);
  }
  return [...picked];
}

export const focusTypes={
  cie:exams.slice(0,3),see:["see"],pyq:exams,cie1:["cie1"],cie2:["cie2"],cie3:["cie3"],
  notes:["notes"],lab:["lab"],syllabus:["syllabus"],slides:["slides"],books:["book"],bank:["question_bank"]
};
export function linkFocus({types,unit}) {
  if(unit && types.length===1 && types[0]==="notes")return "unit-"+unit;
  return Object.keys(focusTypes).find(k=>focusTypes[k].length===types.length&&types.every(t=>focusTypes[k].includes(t)));
}
