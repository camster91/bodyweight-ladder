// A wrong future clock on one phone must not push new entries into the future,
// and the "partial history" warning must clear once a fuller copy is merged.
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
const day=86400000,now=Date.now();
const entry=(ts,t='push')=>({ts,t,k:t==='push'?'push:incline-push-up':'squat:assisted-squat',sets:[5,5]});
const page=local=>new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){
  w.scrollTo=()=>{}; w.HTMLElement.prototype.scrollIntoView=()=>{};
  w.localStorage.setItem('bwl-state',JSON.stringify(local));
}}).window;
try{
  // 1. One entry from a phone whose clock was a month ahead.
  let w=page({v:2,prefs:{setupDone:true},log:[entry(now-day),entry(now+30*day)]});
  let ts=w.eval("nextSessionLogTs('push')");
  ok(ts>=now&&ts<now+60000,'new entry is stamped now, not after a future-dated entry');
  ok(!w.eval('state.log').some(e=>e.ts===ts),'new entry does not reuse an existing id');
  ok(w.eval("nextSessionLogTs('squat')")<now+60000,'other exercises are unaffected');

  // Small clock differences between devices are still followed, keeping entries in order.
  w=page({v:2,prefs:{setupDone:true},log:[entry(now+20000)]});
  ok(w.eval("nextSessionLogTs('push')")===now+20001,'entries a few seconds ahead are still followed');

  // 2. The partial-history flag.
  w=page({v:2,prefs:{setupDone:true},log:[]});
  const merge=(a,b)=>w.eval(`merge(normalize(${JSON.stringify(a)}),normalize(${JSON.stringify(b)})).historyPartial`);
  const all=[0,1,2,3,4,5].map(i=>entry(now-(10-i)*day));
  const full={v:2,prefs:{setupDone:true},log:all};
  const trimmed={v:2,prefs:{setupDone:true},log:all.slice(3),historyPartial:true};
  const fresh={v:2,prefs:{setupDone:true},log:[entry(now-day,'squat')]};
  ok(merge(full,trimmed)===false,'device with full history stays complete after reading the trimmed account copy');
  ok(merge(trimmed,full)===false,'merging a backup with the missing history clears the warning');
  ok(merge(fresh,trimmed)===true,'new device that received only recent history is marked partial');
  ok(merge({...fresh,log:[]},trimmed)===true,'empty new device is marked partial');
  ok(merge(trimmed,{...trimmed,log:all.slice(4)})===true,'two partial copies stay partial');
  ok(merge(full,full)===false,'two complete copies stay complete');

  process.exit(0);
}catch(e){console.error(e);process.exit(1);}
