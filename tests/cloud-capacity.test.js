// Years of sessions and deletion markers must not stop cloud sync for good.
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function waitFor(check){const end=Date.now()+8000;while(!check()&&Date.now()<end)await sleep(25);}
function device(local){
  const S={doc:null,writes:0};
  const ref={get:async()=>({exists:false}),set:async d=>{S.writes++;S.doc=JSON.parse(JSON.stringify(d));},onSnapshot(){return()=>{};}};
  const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){
    w.scrollTo=()=>{}; w.HTMLElement.prototype.scrollIntoView=()=>{};
    w.localStorage.setItem('bwl-state',JSON.stringify(local));
    w.claude={use:async n=> n==='db'?{doc:()=>ref}: n==='user'?{id:async()=>'u1'}:null};
  }});
  return {S,w:dom.window};
}
// About three years of daily training: one entry and one finished session per day, plus many deletions.
const day=86400000,start=Date.now()-1500*day,log=[],sessions=[],deleted=[];
for(let i=0;i<1500;i++){
  const ts=start+i*day,e={ts,t:'push',k:'push:incline-push-up',sets:[10,10,10,10,10]};log.push(e);
  sessions.push({id:'session-'+i+'-abcdefghijklmnopqrstuvwxyz',started:ts-600000,updated:ts+60000,ended:ts+60000,status:'completed',planned:4,completed:3,skipped:1,performedSets:5,logRefs:[ts+'|push']});
  deleted.push((ts+5000)+'|squat',(ts+9000)+'|row');
}
const big={v:2,log,sessions,deleted,prefs:{setupDone:true}};
(async()=>{
  const {S,w}=device(big);
  await waitFor(()=>S.doc||w.eval('sync')==='capacity');
  const sync=w.eval('sync');
  ok(!!S.doc&&sync!=='capacity','large history still uploads (sync: '+sync+')');
  const size=S.doc?Buffer.byteLength(JSON.stringify(S.doc)):Infinity;
  ok(size<=240000,'account copy fits the limit ('+size+' bytes)');
  ok(S.doc?.historyPartial===true,'account copy is marked as recent history only');
  const newest=log.at(-1).ts;
  ok(S.doc?.log.some(e=>e.ts===newest)&&S.doc?.sessions.some(s=>s.logRefs.includes(newest+'|push')),'newest entry and its session are kept');
  const cut=S.doc?.log[0].ts||0;
  ok(S.doc?.sessions.every(s=>s.updated>=cut),'kept sessions match the kept entries');
  const local=w.eval('state');
  ok(local.log.length===1500&&local.sessions.length>=1500&&local.deleted.length===3000,'this device keeps its full history, sessions and deletions ('+[local.log.length,local.sessions.length,local.deleted.length]+')');
  process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
