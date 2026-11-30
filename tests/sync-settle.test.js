// Two synced devices must settle (no endless cloud writes), and restoring a deleted entry must survive sync.
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function server(){ return {doc:null, subs:[], writes:0,
  ref(dev){ const S=this; return {
    get:async()=>{ await sleep(20); return S.doc?{exists:true,data:()=>JSON.parse(JSON.stringify(S.doc))}:{exists:false}; },
    set:async d=>{ await sleep(5); S.writes++; S.doc=JSON.parse(JSON.stringify(d)); for(const s of S.subs) if(s.dev!==dev&&s.dev.online) s.fn({exists:true,metadata:{hasPendingWrites:false},data:()=>JSON.parse(JSON.stringify(S.doc))}); },
    onSnapshot(fn){ S.subs.push({dev,fn}); return ()=>{}; } }; } }; }
function device(S, local){
  const dev={online:true};
  const dom=new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){
    w.scrollTo=()=>{}; w.HTMLElement.prototype.scrollIntoView=()=>{};
    w.localStorage.setItem('bwl-state',JSON.stringify(local));
    w.claude={use:async n=> n==='db'?{doc:()=>S.ref(dev)}: n==='user'?{id:async()=>'u1'}:null};
  }});
  dev.w=dom.window; return dev;
}
const deliver=(S,dev)=>{ for(const s of S.subs) if(s.dev===dev) s.fn({exists:true,metadata:{hasPendingWrites:false},data:()=>JSON.parse(JSON.stringify(S.doc))}); };
(async()=>{
  // Two devices open with nothing changing: writes must stop.
  let S=server(); const base={v:2,log:[],prefs:{setupDone:true}};
  device(S,base); await sleep(300); device(S,base); await sleep(300);
  const settled=S.writes; await sleep(1500);
  ok(S.writes===settled && settled<=4,'two idle devices stop writing ('+settled+' then '+S.writes+')');

  // Devices that deleted different entries in different orders still settle.
  S=server(); const ts=Date.now()-86400000;
  const two={v:2,log:[{ts,t:'push',k:'push:incline-push-up',sets:[5]},{ts:ts+1000,t:'squat',k:'squat:assisted-squat',sets:[5]}],prefs:{setupDone:true}};
  device(S,{...two,deleted:[ts+1000+'|squat',ts+'|push']}); await sleep(300); device(S,{...two,deleted:[ts+'|push',ts+1000+'|squat']}); await sleep(300);
  const settled2=S.writes; await sleep(1000);
  ok(S.writes===settled2,'deletion lists in different orders settle ('+settled2+' then '+S.writes+')');

  // Delete on A, B syncs the delete, then Undo on A: the entry must come back everywhere.
  S=server(); const one={v:2,log:[{ts,t:'push',k:'push:incline-push-up',sets:[5,5,5]}],prefs:{setupDone:true}};
  const A=device(S,one); await sleep(200); const B=device(S,one); await sleep(200);
  const n=d=>d.w.eval('state.log.length');
  B.online=false;
  A.w.eval('window.__gone=state.log[0];{const id=entryId(__gone);state.log=[];state.deleted=[...new Set([...state.deleted,id])];commit();}');
  await sleep(100); B.online=true; deliver(S,B); await sleep(100);
  ok(n(A)===0&&n(B)===0,'delete reaches both devices');
  A.w.eval('restoreEntry(__gone);commit();'); await sleep(400);
  ok(n(A)===1&&n(B)===1&&S.doc.log.length===1,'restored entry survives sync (A '+n(A)+', B '+n(B)+', cloud '+S.doc.log.length+')');
  ok(A.w.eval('state.log[0].sets.join()')==='5,5,5'&&A.w.eval('state.log[0].k')==='push:incline-push-up','restored entry keeps its sets and step');
  process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
