// A running hold survives a reload, and backups made before a new preset routine still restore.
const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
const ok=(c,m)=>console.log((c?'PASS ':'FAIL ')+m);
const page=(state,focus)=>new JSDOM(html,{runScripts:'dangerously',url:'https://x.test/',beforeParse(w){
  w.scrollTo=()=>{}; w.HTMLElement.prototype.scrollIntoView=()=>{};
  w.localStorage.setItem('bwl-state',state);
  if(focus)w.localStorage.setItem('bwl-focus',focus);
}}).window;
try{
  // 1. Hold running for 12 s, then the tab is hidden and later reloaded.
  let w=page(JSON.stringify({v:2,prefs:{setupDone:true},log:[]}));
  ok(!!w.eval('focusRun&&focusItem()'),'a workout is open');
  w.eval("hold={tid:focusItem().id,i:0,goal:30,start:Date.now()-12000,side:1,sides:1,focus:true}");
  w.dispatchEvent(new w.Event('pagehide'));
  const saved=JSON.parse(w.localStorage.getItem('bwl-focus'));
  ok(saved.phase==='paused'&&saved.pauseSnapshot?.kind==='hold','closing the page saves the running hold as paused');
  ok(Math.abs(saved.pauseSnapshot.elapsedMs-12000)<1000,'saved hold keeps its elapsed time ('+saved.pauseSnapshot.elapsedMs+' ms)');
  ok(w.eval('focusRun.phase')!=='paused'&&!!w.eval('hold'),'the open page keeps timing the hold');
  const state=w.localStorage.getItem('bwl-state');
  const back=page(state,JSON.stringify(saved));
  ok(back.eval('focusRun.phase')==='paused','after reload the workout waits, paused');
  back.eval('resumeWorkout()');
  const elapsed=back.eval('Date.now()-hold.start');
  ok(!!back.eval('hold')&&Math.abs(elapsed-12000)<1000,'resume continues the hold from 12 s ('+elapsed+' ms)');
  // Coming back to the visible page restores the live copy.
  w.dispatchEvent(new w.Event('pagehide'));
  w.eval("Object.defineProperty(document,'visibilityState',{value:'visible',configurable:true})");
  w.document.dispatchEvent(new w.Event('visibilitychange'));
  ok(JSON.parse(w.localStorage.getItem('bwl-focus')).phase!=='paused','returning to the page saves the live workout again');
  // Nothing is saved as paused when no hold is running.
  const quiet=page(state);quiet.eval("hold=null");const before=quiet.localStorage.getItem('bwl-focus');
  quiet.dispatchEvent(new quiet.Event('pagehide'));
  ok(quiet.localStorage.getItem('bwl-focus')===before,'no hold, nothing changes');

  // 2. A backup from before a preset routine existed.
  const b=JSON.parse(back.eval('JSON.stringify(makeProgressBackup())'));
  const dropped=b.state.routines[0].id;
  b.state.routines=b.state.routines.slice(1);b.state.prefs.presetsSeen=b.state.prefs.presetsSeen.filter(id=>id!==dropped);
  let parsed=null,error='';try{parsed=back.parseProgressBackup(JSON.stringify(b));}catch(e){error=e.message;}
  ok(!!parsed,'older backup without a newer preset restores'+(error?' ('+error+')':''));
  ok(parsed?.state.routines.some(r=>r.id===dropped),'the newer preset is added on restore');
  const dup=JSON.parse(JSON.stringify(b));dup.state.routines.push({...dup.state.routines[0]});
  let rejected=false;try{back.parseProgressBackup(JSON.stringify(dup));}catch(e){rejected=true;}
  ok(rejected,'backups with duplicate routines are still rejected');
  process.exit(0);
}catch(e){console.error(e);process.exit(1);}
