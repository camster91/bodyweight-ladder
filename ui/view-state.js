/* ---------- view state (this device only) ---------- */
/* Backups are deliberately separate from cloud sync and unfinished sessions. */
const BACKUP_LIMIT=5*1024*1024;
function makeProgressBackup(){return {app:'bodyweight-ladder',backupVersion:1,createdAt:new Date().toISOString(),state:JSON.parse(JSON.stringify(state))};}
function parseProgressBackup(text){
  if(typeof text!=='string'||new Blob([text]).size>BACKUP_LIMIT)throw new Error('Choose a backup smaller than 5 MB.');
  let file;try{file=JSON.parse(text);}catch(e){throw new Error('This file isn’t valid JSON. Choose a Bodyweight Ladder backup.');}
  const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  if(!object(file)||file.app!=='bodyweight-ladder'||file.backupVersion!==1||!object(file.state)||file.state.v!==SCHEMA)throw new Error('This backup format isn’t supported. Choose a backup exported by this version of Bodyweight Ladder.');
  const d=file.state;
  if(d.sessions!==undefined&&(!Array.isArray(d.sessions)||LadderSessions.normalize(d.sessions).length!==d.sessions.length))throw new Error('The backup contains invalid session records.');
  if(d.historyPartial!==undefined&&typeof d.historyPartial!=='boolean')throw new Error('The backup contains invalid history coverage details.');
  // Bound complexity and reject dangerous property names before normalization.
  const inspect=(x,depth=0)=>{if(depth>12)throw new Error('The backup contains invalid data.');if(typeof x==='number'&&(!Number.isSafeInteger(x)||x<0))throw new Error('The backup contains invalid numbers.');if(x&&typeof x==='object'){for(const [k,v]of Object.entries(x)){if(['__proto__','prototype','constructor'].includes(k))throw new Error('The backup contains invalid fields.');inspect(v,depth+1);}}};inspect(d);
  if(!Array.isArray(d.log)||!Array.isArray(d.custom)||d.custom.length>500||!Array.isArray(d.routines)||d.routines.length>500||!Array.isArray(d.deleted)||!object(d.prefs)||!object(d.levels)||!object(d.stamps))throw new Error('The backup is incomplete or exceeds supported limits.');
  const p=d.prefs;
  if(p.equipment!==undefined&&(!object(p.equipment)||Object.entries(p.equipment).some(([k,v])=>!Object.hasOwn(LadderEquipment.CAPABILITIES,k)||![true,false,null].includes(v))))throw new Error("The backup contains invalid equipment preferences.");
  if(p.coach!==undefined&&(!object(p.coach)||!['balanced','strength','movement'].includes(p.coach.goal)||!Number.isInteger(p.coach.days)||p.coach.days<1||p.coach.days>7))throw new Error('The backup contains invalid coaching preferences.');
  if(Object.keys(d.stamps).length>5000||Object.keys(d.levels).length>500||['hidden','focus','sets'].some(k=>!object(p[k])||Object.keys(p[k]).length>1000)||p.presetsSeen?.length>1000)throw new Error('The backup exceeds supported settings limits.');
  if(!Number.isSafeInteger(d.updated)||d.updated<0||Object.values(d.stamps).some(n=>!Number.isSafeInteger(n)||n<0)||!object(p.hidden)||!object(p.focus)||!object(p.sets)||typeof p.setupDone!=='boolean'||!Array.isArray(p.presetsSeen)||p.presetsSeen.some(id=>typeof id!=='string')||Object.values(p.hidden).some(v=>v!==true)||Object.values(p.focus).some(v=>!['less','normal','more'].includes(v))||Object.values(p.sets).some(n=>!Number.isInteger(n)||n<1||n>6)||d.deleted.some(id=>typeof id!=='string'))throw new Error('The backup contains invalid training settings.');
  if(d.custom.some(c=>!object(c)||typeof c.name!=='string'||!c.name.length||c.name.length>40||typeof c.id!=='string'||!/^c[a-z0-9]{4,79}$/i.test(c.id)||!Number.isInteger(c.sets)||c.sets<1||c.sets>6||!Number.isInteger(c.min)||c.min<1||!Number.isInteger(c.max)||c.max<c.min||!['sec','reps'].includes(c.unit))||new Set(d.custom.map(c=>c.id)).size!==d.custom.length)throw new Error('The backup contains invalid custom exercises.');
  const known=new Map(TRACKS.map(t=>[t.id,new Set(t.steps.map((_,i)=>keyOf(t,i)))]));for(const c of d.custom)known.set(c.id,new Set([c.id+':x']));
  const validKey=e=>known.get(e.t)?.has(e.k)||(/^c[a-z0-9]{4,}$/i.test(e.t)&&e.k===e.t+':x'); // Retain history for deleted custom exercises.
  if(d.log.some(e=>!object(e)||!Number.isSafeInteger(e.ts)||e.ts<=0||e.ts>8640000000000000||!validKey(e)||!Array.isArray(e.sets)||!e.sets.length||e.sets.length>8||e.sets.some(n=>!Number.isSafeInteger(n)||n<0)))throw new Error('The backup contains invalid workout records.');
  if(d.routines.some(r=>!object(r)||typeof r.id!=='string'||!/^[a-z0-9-]+$/i.test(r.id)||typeof r.name!=='string'||!Array.isArray(r.items)||r.items.some(id=>!known.has(id)))||new Set(d.routines.map(r=>r.id)).size!==d.routines.length)throw new Error('The backup contains invalid routines.');
  let clean;try{clean=normalize(d);}catch(e){throw new Error('The backup contains invalid settings.');}
  // normalize() adds preset routines released after the backup was made; only the backup's own routines must survive.
  if(clean.log.length!==d.log.length||clean.custom.length!==d.custom.length||clean.routines.filter(r=>d.routines.some(x=>x.id===r.id)).length!==d.routines.length)throw new Error('The backup contains duplicate or inconsistent records. No data was changed.');
  return {state:clean,createdAt:typeof file.createdAt==='string'&&!Number.isNaN(Date.parse(file.createdAt))?new Date(file.createdAt).toLocaleString():'Unknown date'};
}
function planProgressRestore(backup){
  const fresh=!state.prefs.setupDone&&!state.log.length&&!state.custom.length&&!state.updated;
  const next=fresh?merge(state,backup.state):merge(backup.state,state); // Existing device wins ties; a new device gets the backup settings.
  const combined={app:'bodyweight-ladder',backupVersion:1,createdAt:new Date().toISOString(),state:next};
  const combinedText=JSON.stringify(combined);
  if(new Blob([combinedText]).size>BACKUP_LIMIT)throw new Error('The combined history exceeds the 5 MB backup limit. Keep both backup files; no data was changed.');
  try{parseProgressBackup(combinedText);}catch(e){throw new Error('These copies cannot be combined into a restorable backup: '+e.message+' Keep both backup files; no data was changed.');}
  return {next,added:next.log.filter(e=>!state.log.some(old=>entryId(old)===entryId(e))).length,removed:state.log.filter(e=>!next.log.some(n=>entryId(n)===entryId(e))).length};
}
async function downloadProgressBackup(){
  if(storageRecovery.active)throw new Error('Original saved progress is unreadable. Download the recovery copy instead; a normal backup here would contain only temporary progress.');
  const text=JSON.stringify(makeProgressBackup()),blob=new Blob([text],{type:'application/json'});
  if(blob.size>BACKUP_LIMIT)throw new Error('Your complete history exceeds the 5 MB backup limit. No partial backup was downloaded. Keep this page open; your existing history has not been removed.');
  // Never offer a file this version would reject when the person needs it later.
  try{parseProgressBackup(text);}catch(e){throw new Error('A complete restorable backup could not be created: '+e.message+' Your current history has not been removed.');}
  if(window.LadderNative)return window.LadderNative.exportJson(text,'bodyweight-ladder-backup-'+Date.now()+'.json');
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='bodyweight-ladder-backup-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
function applyProgressRestore(backup){
  if(storageRecovery.active)throw new Error('Saved storage is protected after a read failure. Download a recovery copy before attempting to recover the original progress. Merge is disabled until that read succeeds.');
  if(hold||focusRun?.phase==='rest'||focusRun?.items.some(x=>!x.entry&&(x.values?.length||sessionHasDraft(x))))throw new Error('Finish the current exercise before restoring. Your unfinished sets and edits stay on this device.');
  const plan=planProgressRestore(backup);
  // Do not change in-memory history or sync until the combined copy is saved and read back.
  let previous;try{previous=localStorage.getItem('bwl-state');}catch(e){storageProblem('bwl-state','Browser storage is unavailable.');throw new Error('Restore could not start because browser storage is unavailable. Current progress is unchanged.');}
  if(!writeLocal('bwl-state',JSON.stringify(plan.next))){
    try{if(previous===null)localStorage.removeItem('bwl-state');else localStorage.setItem('bwl-state',previous);}catch(e){}
    throw new Error('Restore could not be verified. Your current session is unchanged. Keep this page open and download a backup before leaving.');
  }
  state=plan.next;remember();idx=null;focusRun=null;focusUndo=null;persistFocus();pushCloud();render();setNote();return plan;
}
function openProgressBackup(opener){
  if($('#progressBackup'))return;
  const d=document.createElement('dialog');d.id='progressBackup';d.className='app-preferences progress-backup';d.setAttribute('aria-labelledby','backupTitle');
  d.innerHTML='<div class="preferences-head"><h2 id="backupTitle">Protect your progress</h2><button aria-label="Close backup and restore" autofocus>×</button></div><p>Your progress is stored in this browser. Keep a backup before clearing site data or changing devices.</p><section><h3>Keep a copy</h3><button class="primary" data-backup-download>Download backup</button><p id="backupDownloadMessage" role="status" aria-live="polite"></p><p class="cue">Keep the file private. Unfinished sets, workout time and display preferences stay on this device.</p><details class="backup-scope"><summary>What’s included?</summary><p>Your saved exercise history, session outcomes, equipment choices, exercise levels, custom exercises and routines. Downloading does not remove your history.</p><p>Backups support up to 5 MB. Restore reads the file on your device and saves the merged progress in this browser.</p></details></section><section><h3>Restore a copy</h3><label for="backupFile">Choose a Bodyweight Ladder JSON backup</label><input id="backupFile" type="file" accept=".json,application/json"><div id="backupPreview" hidden></div><p id="backupMessage" role="status" aria-live="polite"></p><button class="primary" data-backup-apply disabled>Merge backup</button></section>';
  if(storageRecovery.active){const recovery=document.createElement('section');recovery.innerHTML='<h3>Recover unreadable saved progress</h3><p>Original browser storage is protected. Changes on this page are temporary. Download raw storage and temporary work together for recovery. This private file cannot be restored with Merge backup.</p><button data-recovery-download>Download recovery copy</button>';d.querySelector('section').before(recovery);}
  if(state.historyPartial){const coverage=document.createElement('p');coverage.className='cue';coverage.textContent='This device may have only part of your history. A download preserves all records available here and keeps that warning. Merge another backup to add missing records; merging cannot prove that all history is present.';d.querySelector('section').before(coverage);}
  let pending=null,selection=0;
  const downloadMessage=d.querySelector('#backupDownloadMessage'),message=d.querySelector('#backupMessage'),preview=d.querySelector('#backupPreview'),apply=d.querySelector('[data-backup-apply]');
  d.querySelector('[data-backup-download]').onclick=async()=>{try{await downloadProgressBackup();downloadMessage.textContent=window.LadderNative?'Save sheet closed. Confirm the backup is in your chosen location.':'Backup download requested. Check your downloads before closing this page.';}catch(e){downloadMessage.textContent=e.message||'The download could not start. Keep this page open and try again.';}};
  d.querySelector('#backupFile').onchange=async e=>{const selected=++selection;pending=null;apply.disabled=true;preview.hidden=true;message.textContent='';const f=e.target.files[0];if(!f)return;try{if(f.size>BACKUP_LIMIT)throw new Error('Choose a backup smaller than 5 MB.');const parsed=parseProgressBackup(await f.text());if(selected!==selection)return;const plan=planProgressRestore(parsed);pending=parsed;preview.textContent='Backup from '+parsed.createdAt+'. '+parsed.state.log.length+' saved exercise records. Adds '+plan.added+' records; removes '+plan.removed+' previously deleted records. Duplicate workouts won’t be added. The newest version of each training setting is used; this device wins ties. Your next workout will refresh.'+(plan.next.historyPartial?' This history may be incomplete. Missing records can be added from another backup; the coverage warning is retained.':'');preview.hidden=false;apply.disabled=false;}catch(err){if(selected===selection)message.textContent=err.message;}};
  apply.onclick=()=>{if(!pending)return;apply.disabled=true;try{const plan=applyProgressRestore(pending);pending=null;message.textContent='Backup merged and saved on this device. '+plan.added+' exercise records added.'+(plan.next.historyPartial?' History may still be incomplete; the coverage warning has been kept.':'');preview.hidden=true;}catch(e){message.textContent=e.message;apply.disabled=false;}};
  d.querySelector('.preferences-head button').onclick=()=>d.close();d.addEventListener('close',()=>{selection++;d.remove();if(!document.querySelector('.app-preferences[open]'))document.body.classList.remove('preferences-open');if(opener?.isConnected)opener.focus({preventScroll:true});},{once:true});
  document.body.append(d);applyComponentSystem(d);document.body.classList.add('preferences-open');if(d.showModal)d.showModal();else d.setAttribute('open','');d.querySelector('button').focus();
}
document.addEventListener('click',async e=>{const recovery=e.target.closest('[data-recovery-download]');if(recovery){try{await downloadRecoveryCopy();toast(window.LadderNative?'Check your chosen save location. This recovery file is not a normal backup.':'Recovery download requested. Check Downloads. This is not a normal backup.');}catch(err){toast('Recovery download could not start. Keep this page open.');}return;}const b=e.target.closest('[data-backup]');if(!b)return;if(b.dataset.backup==='retry'){if(storageRecovery.active){retrySavedProgress();return;}const saved=saveLocal(),session=persistFocus();setNote();toast(saved&&session?'Progress saved on this device.':'Save still failed. Download a backup before leaving.');}else openProgressBackup(b);});
const store = { get(k,d){ try{ const v=localStorage.getItem(k); return v==null?d:v; }catch(e){ return d; } }, set(k,v){ try{ localStorage.setItem(k,v); }catch(e){} } };
let minutes = +store.get("bwl-min","20");
const MIN_OPTS=[5,10,20,30,60,0];
if(!MIN_OPTS.includes(minutes)) minutes=20;
let showMore=false, showDone=false, sheetOpen=false, progressLogOpen=false;
let historyDaysShown=14;
const progressSectionsOpen=new Set();
const expandedEx=new Set();
const holdNext={};            // trackId -> next set to time
let setupDraft=null, routinesOpen=false, setupWanted=false, exQuery="", exCategory="All";

// Unfinished sessions belong to this browser. Completed exercises use the existing log/sync.
let focusRun=null, focusUndo=null, focusNotice=null, focusNoticeTimer=null;
try{const r=JSON.parse(store.get('bwl-focus','null'));if(r?.v===1&&Array.isArray(r.items)&&r.items.length<=100)focusRun=r;}catch(e){}
function persistFocus(){return persistWorkoutSession();}
function clearFocusNotice(){clearTimeout(focusNoticeTimer);focusNotice=null;const el=$('#focusSaved');if(el)el.textContent='';$('#focusAnnouncement').textContent='';}
function showFocusSaved(name){
  clearFocusNotice();focusNotice={text:name+' saved',until:Date.now()+3500};
  $('#focusAnnouncement').textContent=focusNotice.text;
  if(storageProblems.size){focusNotice.text=name+' recorded here · device save failed';$('#focusAnnouncement').textContent=focusNotice.text;}
  focusNoticeTimer=setTimeout(clearFocusNotice,3500);
}
function focusSignature(){return JSON.stringify([new Date().toDateString(),filter,minutes,state.levels,state.prefs.sets,state.prefs.hidden,state.routines]);}
function validAdvancedDraft(x,d=x?.advancedDraft){
 if(!d||typeof d!=='object'||Array.isArray(d)||!d.values||typeof d.values!=='object'||Array.isArray(d.values)||!Array.isArray(d.done)||!Array.isArray(x?.goals))return false;
 const keys=Object.keys(d.values),size=x.goals.length;
 return keys.length<=size&&keys.every(k=>/^[0-5]$/.test(k)&&+k<size&&typeof d.values[k]==='string'&&/^\d{0,4}$/.test(d.values[k]))&&new Set(d.done).size===d.done.length&&d.done.every(i=>Number.isInteger(i)&&i>=0&&i<size&&Object.hasOwn(d.values,i)&&d.values[i]!=='');
}
function sessionHasDraft(x){return validAdvancedDraft(x)&&Object.keys(x.advancedDraft.values).length>0;}
function sessionRecordedCount(x){return validAdvancedDraft(x)?x.advancedDraft.done.length:(x?.values?.length||0);}
function rehydrateAdvancedDraft(x){
 if(x.entry||!validAdvancedDraft(x))return;
 const d=x.advancedDraft;
 x.values=[];for(let i=0;i<x.goals.length&&d.done.includes(i);i++)x.values.push(Number(d.values[i]));
 drafts[x.id]=x.goals.map((v,i)=>Object.hasOwn(d.values,i)?d.values[i]:String(x.values[i]??v));
 completedSets[x.id]=new Set(d.done);
 holdNext[x.id]=x.goals.findIndex((_,i)=>!completedSets[x.id].has(i));if(holdNext[x.id]<0)holdNext[x.id]=x.goals.length;
}
function captureAdvancedDraft(t,index,{persist=true}={}){
 if(!focusRun||!Number.isInteger(index))return false;
 if(focusRun.items.some(x=>x.swap?.original.id===t.id&&x.id!==t.id)){toast('Restore the original exercise before editing its sets.');return false;}
 let x=focusRun.items.find(x=>x.id===t.id);
 if(x&&(x.omitted||x.skipped)){toast("This exercise is closed for today. Add it explicitly after finishing the workout.");return false;}
 if(!x){const lvl=lvlOf(t),st=spec(t,lvl);x={id:t.id,key:keyOf(t,lvl),goals:goals(t,lvl,st),values:[]};focusRun.items.push(x);}
 if(index<0||index>=x.goals.length)return false;
 if(x.entry){delete x.entry;x.values=[];x.restartAfter=Date.now();delete x.advancedDraft;focusRun.phase='work';focusRun.at=focusRun.items.indexOf(x);}
 if(focusRun.phase==='finished'){focusRun.phase='work';focusRun.at=focusRun.items.indexOf(x);}
 const old=validAdvancedDraft(x)?x.advancedDraft.values:{},values={...old},checked=completedSets[t.id]||new Set(x.values.map((_,i)=>i));
 for(let i=0;i<x.values.length;i++)if(!Object.hasOwn(values,i))values[i]=String(x.values[i]);
 values[index]=String(drafts[t.id]?.[index]??x.values[index]??x.goals[index]).replace(/\D/g,'').slice(0,4);
 for(const i of checked)if(i>=0&&i<x.goals.length)values[i]=String(drafts[t.id]?.[i]??values[i]??x.values[i]??x.goals[i]).replace(/\D/g,'').slice(0,4);
 const done=[...checked].filter(i=>Number.isInteger(i)&&i>=0&&i<x.goals.length&&values[i]!=='').sort((a,b)=>a-b);
 x.advancedDraft={values,done};delete x.value;focusUndo=null;
 // Only an explicitly completed contiguous prefix is used by the focused set flow.
 x.values=[];for(let i=0;i<x.goals.length&&done.includes(i);i++)x.values.push(Number(values[i]));
 rehydrateAdvancedDraft(x);if(persist)persistFocus();return true;
}
function ensureFocus(plan,report){
  const signature=focusSignature();
  const numbers=a=>Array.isArray(a)&&a.every(v=>Number.isFinite(v)&&v>=0&&v<=9999);
  const savedItem=x=>{const t=x&&findTrack(x.id);return !!t&&t.steps.some((_,i)=>x.key===keyOf(t,i))&&numbers(x.goals)&&x.goals.length>=1&&x.goals.length<=6&&numbers(x.values)&&x.values.length<=8&&(x.entry||x.values.length<=x.goals.length)&&(x.value===undefined||numbers([x.value]));};
  // A started session owns its prescriptions. Preference edits apply to the next one.
  const savedSwap=x=>!x.swap||[x.swap.original,...(x.swap.existing?[x.swap.existing.item]:[])].every(a=>savedItem(a)&&!a.swap&&!a.entry&&!a.values.length);
  if(focusRun&&Array.isArray(focusRun.items)){
    for(const x of focusRun.items)if(x?.advancedDraft&&!validAdvancedDraft(x)){delete x.advancedDraft;delete drafts[x.id];delete completedSets[x.id];delete holdNext[x.id];}
    const previous=focusRun.items,current=previous[focusRun.at],kept=previous.filter(x=>savedItem(x)&&savedSwap(x));
    if(kept.length!==previous.length){
      const removed=previous.filter(x=>!kept.includes(x));
      for(const x of removed){if(!x?.id)continue;delete drafts[x.id];delete completedSets[x.id];delete holdNext[x.id];}
      if(removed.includes(current)||removed.some(x=>x?.id===hold?.tid)){stopTimer();focusRun.phase='work';focusRun.restEnd=0;}
      focusRun.items=kept;focusRun.at=Math.max(0,kept.indexOf(current));focusUndo=null;
      if(!kept.length)focusRun.signature=null;
      toast(kept.length?'An unavailable exercise was removed. Your other workout sets are kept.':'The unavailable exercise was removed from this workout.');
    }
  }
  const validItems=focusRun&&Array.isArray(focusRun.items)&&focusRun.items.every(x=>savedItem(x)&&savedSwap(x));
  let reopened=false;
  if(validItems)focusRun.items.forEach((x,i)=>{
    if(!x.entry||state.log.some(e=>entryId(e)===x.entry))return;
    // Deleting history must also remove its completion claim, without replaying its sets.
    delete x.entry;x.values=[];delete x.value;delete x.advancedDraft;x.restartAfter=Date.now();
    delete drafts[x.id];delete completedSets[x.id];delete holdNext[x.id];
    if(!reopened)focusRun.at=i;reopened=true;
  });
  if(reopened){if(hold||focusRun.phase==='rest')stopTimer();focusRun.phase='work';focusRun.restEnd=0;focusUndo=null;}
  const active=validItems&&focusRun.phase!=='finished'&&(!!hold?.focus||focusRun.phase==='rest'||focusRun.phase==='paused'||focusRun.items.some(x=>x.skipped)||focusRun.items.some(x=>!x.entry&&(x.values.length||x.restartAfter||sessionHasDraft(x)))||(focusRun.phase!=='finished'&&focusRun.items.some(x=>x.entry)));
  const valid=validItems&&(focusRun.signature===signature||active);
  if(valid&&focusRun.signature!==signature){
    if(focusRun.originalMinutes===undefined)try{const oldMinutes=JSON.parse(focusRun.signature)[2];if(MIN_OPTS.includes(oldMinutes))focusRun.originalMinutes=oldMinutes;}catch(e){}
    focusRun.signature=signature;focusRun.preferencesChanged=true;
  }
  if(!valid){
    clearFocusNotice();
    if(hold?.focus||focusRun?.phase==='rest')stopTimer();
    focusRun={v:1,signature,originalMinutes:minutes,started:Date.now(),at:0,phase:'work',restEnd:0,coaching:report,items:plan.map(t=>{
      const level=lvlOf(t),key=keyOf(t,level),chosen=report?.selected.find(x=>x.id===t.id),g=chosen?.decision.goals||goals(t,level,spec(t,level));
      return {id:t.id,key,coaching:chosen,goals:g.slice(),values:[]};
    })};focusUndo=null;readinessChoice=null;swapChoice=null;persistFocus();
  }
  // A synced or manually saved result completes this exercise without logging it twice.
  focusRun.items.forEach(x=>{
    if(!x.entry&&!x.skipped&&!x.omitted){const e=state.log.find(e=>e.t===x.id&&e.k===x.key&&e.ts>=Math.max(focusRun.started||Infinity,x.restartAfter||0));if(e){x.entry=entryId(e);x.values=e.sets.slice();delete x.restartAfter;delete x.advancedDraft;}}
    if(validAdvancedDraft(x))rehydrateAdvancedDraft(x);
    else if(!drafts[x.id]&&x.values.length&&!x.entry){drafts[x.id]=x.goals.map((v,i)=>String(x.values[i]??v));completedSets[x.id]=new Set(x.values.map((_,i)=>i));}
  });
  if(!Number.isInteger(focusRun.at)||focusRun.at<0||focusRun.at>=focusRun.items.length)focusRun.at=0;
  if(focusRun.items[focusRun.at]?.entry||focusRun.items[focusRun.at]?.skipped||focusRun.items[focusRun.at]?.omitted){const next=focusRun.items.findIndex(sessionPending);if(next>=0)focusRun.at=next;else focusRun.phase='finished';}
  if(!['work','rest','paused','finished'].includes(focusRun.phase))focusRun.phase='work';
  autoPauseOlderWorkout();
  if(focusRun.phase==='finished')focusRun.endStatus=focusRun.endStatus||(sessionTotals(focusRun).completed===focusRun.items.length?'completed':'partial');
  if(focusRun.phase==='rest'){
    if(!Number.isFinite(focusRun.restEnd)||focusRun.restEnd<=Date.now()||focusRun.restEnd>Date.now()+3600000){focusRun.phase='work';focusRun.restEnd=0;}
    else{
      const remaining=(focusRun.restEnd-Date.now())/1000;
      if(!Number.isFinite(focusRun.restDuration)||focusRun.restDuration<=0)focusRun.restDuration=remaining;
      if(!restTick)startRest(remaining,focusRun.restEnd);
    }
  }
  persistFocus();return focusRun;
}
function focusItem(){return focusRun?.items[focusRun.at];}
function focusValue(){const x=focusItem(),draft=validAdvancedDraft(x)?x.advancedDraft.values[x.values.length]:undefined;return x?.value??(draft!==undefined&&draft!==''?Number(draft):x?.goals[x.values.length])??0;}
function focusTime(s){return Math.floor(s/60)+':'+pad2(s%60);}
const focusMotionQuery=window.matchMedia?.('(prefers-reduced-motion: no-preference)');
function focusMotionAllowed(){return focusMotionQuery?.matches===true;}
focusMotionQuery?.addEventListener?.('change',e=>{
  if(e.matches)return;
  document.getElementById('view')?.getAnimations?.().forEach(a=>a.cancel());
  $('#focusEffects').replaceChildren();
  if($('#focusValue'))rollFocusNumber(focusValue(),focusValue());
  document.querySelectorAll('.focus-enter,.focus-celebrate').forEach(el=>el.classList.remove('focus-enter','focus-celebrate'));
});
function rollFocusNumber(previous,value){
  const el=$('#focusValue');if(!el)return;
  el.onanimationend=null;
  el.dataset.wide=String(value>=1000);
  el.classList.remove('number-up','number-down');el.textContent=String(value);
  if(previous===value||!focusMotionAllowed())return;
  const current=document.createElement('span');current.className='focus-number-current';current.textContent=String(value);
  const old=document.createElement('span');old.className='focus-number-previous';old.dataset.value=String(previous);old.setAttribute('aria-hidden','true');
  el.replaceChildren(old,current);
  // Fresh decorative layers can animate without delaying the actual value or forcing layout.
  el.classList.add(value>previous?'number-up':'number-down');
  el.onanimationend=e=>{if(e.target!==current)return;el.classList.remove('number-up','number-down');el.textContent=String(value);el.onanimationend=null;};
}
function pulseFocusCompletion(){
  if(!focusMotionAllowed())return;
  const button=$('#focusPrimary');if(!button)return;
  const rect=button.getBoundingClientRect(),pulse=document.createElement('span');pulse.className='focus-pulse';
  pulse.style.left=(rect.left+rect.width/2)+'px';pulse.style.top=(rect.top+rect.height/2)+'px';
  $('#focusEffects').replaceChildren(pulse);pulse.addEventListener('animationend',()=>pulse.remove(),{once:true});
}
function focusRestOffset(){
  const left=Math.max(0,(focusRun.restEnd-Date.now())/1000);
  return 100-Math.min(100,Math.max(0,left/(focusRun.restDuration||left||1)*100));
}
function adjustRest(seconds){
  if(hold||!restTick)return;
  const focused=focusRun?.phase==='rest',now=Date.now(),left=Math.max(0,(restEnd-now)/1000);
  restEnd=Math.max(now,restEnd+seconds*1000);
  if(focusRun?.phase==='rest'){
    if(seconds>0)focusRun.restDuration=Math.max(left,focusRun.restDuration||left)+seconds;
    focusRun.restEnd=restEnd;persistFocus();
  }
  const remaining=Math.max(0,Math.ceil((restEnd-now)/1000));
  tick();
  if(focused&&remaining===0)$('#focusPrimary')?.focus({preventScroll:true});
  if(remaining>0)announceTimer((seconds<0?'Rest shortened. ':'Rest extended. ')+remaining+' seconds remaining.');
}
function addFocusRest(){adjustRest(30);}
// Optional, reversible changes to this device's current workout, never saved preferences.
let readinessChoice=null;
function canAdjustReadiness(){
 return !!focusRun&&focusRun.phase==='work'&&!hold&&focusRun.items.length>0&&focusRun.items.every(x=>!x.entry&&!x.skipped&&!x.omitted&&!x.swap&&x.value===undefined&&!x.values.length&&!sessionHasDraft(x)&&!completedSets[x.id]?.size&&!holdNext[x.id]);
}
function readinessBase(){
 const base=focusRun?.readiness?.base;
 if(Array.isArray(base)&&base.length>0&&base.length<=100&&base.every(x=>{
  const t=findTrack(x?.id);return t&&x.key===keyOf(t,lvlOf(t))&&Array.isArray(x.goals)&&x.goals.length===spec(t)[1]&&x.goals.every(v=>Number.isFinite(v)&&v>=0&&v<=9999)&&Array.isArray(x.values)&&!x.values.length&&!x.entry;
 }))return JSON.parse(JSON.stringify(base));
 return JSON.parse(JSON.stringify(focusRun?.items||[]));
}
function plannedMinutes(x){const t=findTrack(x.id),level=t.steps.findIndex((_,i)=>keyOf(t,i)===x.key),st=spec(t,level<0?lvlOf(t):level);st[1]=x.goals.length;return LadderCoach.estimate(coachingModel(t,level<0?lvlOf(t):level,st),x.goals);}
function readinessPreview(kind){return LadderCoach.adjustSession(readinessBase(),kind,{budget:minutes&&minutes<=10?5:10,cost:plannedMinutes});}
function readinessView(){
 if(!canAdjustReadiness())return '';
 const kind=focusRun.readiness?.kind,label=kind==='low'?'Lighter workout today':kind==='short'?'Short workout today':kind==='ready'?'Ready for this workout':'How are you feeling today?';
 let html=`<details class="readiness-check"${readinessChoice?' open':''}><summary><span>${label}</span><small>${kind?'Change before your first set':'Optional check-in'}</small></summary><div class="readiness-body"><div class="readiness-options" role="group" aria-label="Before your workout">${[['ready','Ready'],['low','Low energy'],['short','Short on time']].map(([value,text])=>`<button data-readiness="choose" data-kind="${value}" aria-pressed="${(readinessChoice||kind)===value}">${text}</button>`).join('')}</div>`;
 if(readinessChoice){
  const p=readinessPreview(readinessChoice),low=readinessChoice==='low',same=p.items.length===readinessBase().length;
  html+=`<div class="readiness-preview" role="status"><b>${low?'Lower targets for today':same?'Your plan is already short':'Keep the priority exercises'}</b><p>${low?'Use your original exercises and sets with about 20% lower targets, keeping at least one rep or second. Your usual progression stays separate.':`Use your original targets and keep ${p.items.length} ${p.items.length===1?'exercise':'exercises'} in the current plan order. Estimated ${p.estimate} minutes including rests; actual time varies.`}</p><ul>${p.items.slice(0,3).map(x=>`<li><span>${esc(spec(findTrack(x.id))[0])}</span>${low?`<small>${esc(x.goals.join(' · '))}${isSec(spec(findTrack(x.id))[4])?' sec':' reps'}</small>`:''}</li>`).join('')}</ul>${p.items.length>3?`<p class="readiness-more">And ${p.items.length-3} more exercises.</p>`:''}<div class="readiness-actions"><button class="primary" data-readiness="apply">${low?'Use lighter targets':same?'Keep this short workout':'Use shorter workout'}</button><button data-readiness="cancel">Keep current plan</button></div></div>`;
 }else if(kind){html+=`<p class="readiness-note">${kind==='low'?'Targets are lower for this workout. Your usual progression is unchanged.':kind==='short'?'Priority exercises kept in plan order. Your usual time setting is unchanged.':'Your planned targets are unchanged.'}</p>${kind!=='ready'?'<button class="readiness-reset" data-readiness="reset">Restore original workout</button>':''}`;}
 return html+'</div></details>';
}
function applyReadiness(kind){
 if(!canAdjustReadiness()||!['ready','low','short'].includes(kind))return;
 const base=readinessBase(),p=readinessPreview(kind);
 for(const x of base){delete drafts[x.id];delete completedSets[x.id];delete holdNext[x.id];}
 focusRun.items=p.items;focusRun.at=0;focusRun.readiness={kind,base,...(p.budget?{budget:p.budget}:{} )};
 if(kind==='low')focusRun.items.forEach(x=>delete x.value);
 readinessChoice=null;focusUndo=null;persistFocus();render();$('#focusAnnouncement').textContent=kind==='low'?'Lighter targets applied for this workout.':kind==='short'?'Short workout applied.':'Original workout ready.';
 $('#focusPrimary')?.focus({preventScroll:true});
}
function handleReadiness(b){
 if(!canAdjustReadiness())return;
 const action=b.dataset.readiness;
 if(action==='choose'){
  const kind=b.dataset.kind;if(kind==='ready'){applyReadiness('ready');return;}
  if(!['low','short'].includes(kind))return;readinessChoice=kind;render();document.querySelector(`[data-readiness="choose"][data-kind="${kind}"]`)?.focus({preventScroll:true});return;
 }
 if(action==='apply'){applyReadiness(readinessChoice);return;}
 if(action==='reset'){applyReadiness('ready');return;}
 if(action==='cancel'){readinessChoice=null;render();document.querySelector('.readiness-options button')?.focus({preventScroll:true});}
}
function lightSessionItem(t,lvl=sessionLevel(t)){
 return focusRun?.items.find(x=>x.mode==='light'&&x.id===t.id&&x.key===keyOf(t,lvl))||null;
}
function sessionGoals(t,lvl,st){return focusRun?.items.find(x=>x.id===t.id&&x.key===keyOf(t,lvl))?.goals||goals(t,lvl,st);}

// Temporary variations live in the workout. Persistent exercise levels never change.
const SWAP_MOVEMENTS={pull:[['row',0]],row:[['pull',0]],dip:[['push',0]],hold:[['push',0]],hang:[['row',0]],swing:[['hinge',0]],carry:[['core',2]]};
let swapChoice=null;
function sessionLevel(t){
 const x=focusRun?.items.find(x=>x&&x.id===t.id),i=x?t.steps.findIndex((_,j)=>keyOf(t,j)===x.key):-1;
 return i<0?lvlOf(t):i;
}
function sessionSpec(t){const st=spec(t,sessionLevel(t)),x=focusRun?.items.find(x=>x.id===t.id);if(x?.goals?.length)st[1]=x.goals.length;return st;}
function validSwap(x){
 const s=x?.swap;if(!s)return false;
 const valid=r=>{
  const t=r?.item&&findTrack(r.item.id),a=r?.item;
  return Number.isInteger(r?.index)&&r.index>=0&&r.index<100&&t&&!a.swap&&!a.entry&&Array.isArray(a.values)&&!a.values.length&&Array.isArray(a.goals)&&a.goals.length===spec(t)[1]&&a.goals.every(v=>Number.isFinite(v)&&v>=0&&v<=9999)&&t.steps.some((_,i)=>keyOf(t,i)===a.key);
 };
 return valid({index:s.index,item:s.original})&&(!s.existing||(valid(s.existing)&&s.existing.item.id===x.id&&s.existing.item.id!==s.original.id));
}
function canSwapItem(x=focusItem()){
 return !!x&&focusRun?.phase==='work'&&!hold&&!x.entry&&!x.values.length&&!sessionHasDraft(x)&&!completedSets[x.id]?.size&&!holdNext[x.id];
}
function swapOptions(x=focusItem()){
 if(!x||x.swap)return [];
 const t=findTrack(x.id);if(!t||t.custom)return [];
 const i=sessionLevel(t),options=t.steps.map((_,lvl)=>({id:t.id,lvl})).filter(o=>o.lvl<i);
 for(const[id,lvl]of SWAP_MOVEMENTS[t.id]||[]){
  const existing=focusRun.items.find(a=>a.id===id);
  if(!existing||(!existing.entry&&!existing.values.length&&!existing.swap&&!sessionHasDraft(existing)&&!completedSets[id]?.size&&!holdNext[id]))options.push({id,lvl});
 }
 return options.filter(o=>equipmentCheck(findTrack(o.id),o.lvl).compatible);
}
function swapPreview(id,lvl){
 const x=focusItem(),t=findTrack(id);if(!t||!swapOptions(x).some(o=>o.id===id&&o.lvl===lvl))return null;
 const st=spec(t,lvl),g=goals(t,lvl,st),light=x.mode==='light';
 return {t,lvl,st,goals:(light?g.map(v=>v===0?0:Math.max(1,Math.floor(v*.8))):g).slice(0,x.remainingSets||g.length),light,existing:id!==x.id&&focusRun.items.some(a=>a.id===id)};
}
function swapView(){
 const x=focusItem();if(!canSwapItem(x))return '';
 if(x.swap){const original=stepByKey(x.swap.original.key);return `<div class="swap-applied"><span>For this workout: ${esc(sessionSpec(findTrack(x.id))[0])}</span><small>Your usual step${original?': '+esc(original.st[0]):' is unchanged'}.</small><button data-swap="restore">Restore original exercise</button></div>`;}
 const options=swapOptions(x);if(!options.length)return '';
 let html=`<details class="swap-picker"${swapChoice?' open':''}><summary>Need an alternative?</summary><div class="swap-body"><p>Choose an earlier step or another movement. Equipment is listed below. Your usual ladder step stays unchanged.</p><div class="swap-options">${options.map(o=>{const t=findTrack(o.id),st=spec(t,o.lvl);return `<button data-swap="choose" data-t="${o.id}" data-level="${o.lvl}" aria-pressed="${swapChoice?.id===o.id&&swapChoice?.lvl===o.lvl}"><b>${esc(st[0])}</b><span>${o.id===x.id?'Earlier step':'Different movement'} · Needs: ${esc(equipmentCheck(t,o.lvl).requirements.description)}</span></button>`;}).join('')}</div>`;
 const p=swapChoice&&swapPreview(swapChoice.id,swapChoice.lvl);
 if(p)html+=`<div class="swap-preview" role="status"><h3>${esc(p.st[0])}</h3><p>${esc(p.st[5])}</p><b>${p.goals.length} sets · ${esc(coachTargets(p,p.st))}${p.light?' · lighter targets':''}</b>${p.existing?'<p>This exercise is already in your plan. Use it once in place of this move, rather than logging it twice.</p>':''}${exerciseFigure(p.t,p.lvl)}<div class="swap-actions"><button class="primary" data-swap="apply">Use this for today</button><button data-swap="cancel">Keep current exercise</button></div></div>`;
 return html+'</div></details>';
}
function applySwap(id,lvl){
 if(!canSwapItem())return;
 const p=swapPreview(id,lvl);if(!p)return;
 const original=JSON.parse(JSON.stringify(focusItem())),index=focusRun.at,otherIndex=focusRun.items.findIndex(a=>a.id===id&&a.id!==original.id);
 const existing=otherIndex>=0?{index:otherIndex,item:JSON.parse(JSON.stringify(focusRun.items[otherIndex]))}:null;
 const at=focusRun.items.slice(0,index).filter(a=>a.id!==id).length;
 const replacement={id,key:keyOf(p.t,lvl),goals:p.goals.slice(0,original.remainingSets||p.goals.length),values:[],...(original.remainingSets?{remainingSets:original.remainingSets}:{}),restartAfter:nextSessionLogTs(id),...(p.light?{mode:'light'}:{}),swap:{original,index,...(existing?{existing}:{})}};
 focusRun.items=focusRun.items.filter(a=>a.id!==original.id&&a.id!==id);focusRun.items.splice(at,0,replacement);focusRun.at=at;
 for(const tid of new Set([id,original.id])){delete drafts[tid];delete completedSets[tid];delete holdNext[tid];}
 focusUndo=null;swapChoice=null;readinessChoice=null;primeAudio();workoutCue('exercise');persistFocus();render();$('#focusAnnouncement').textContent=p.st[0]+' selected for this workout.';$('#focusPrimary')?.focus({preventScroll:true});
}
function restoreSwap(){
 const x=focusItem();if(!canSwapItem(x)||!x.swap)return;
 const s=x.swap,restore=[{index:s.index,item:s.original},...(s.existing?[s.existing]:[])];
 if(!restore.every(r=>Number.isInteger(r.index)&&r.index>=0&&r.item&&findTrack(r.item.id)&&Array.isArray(r.item.values)&&!r.item.values.length&&!r.item.entry))return;
 const items=focusRun.items.filter(a=>a!==x);
 if(restore.some(r=>items.some(a=>a.id===r.item.id)))return;
 for(const r of restore.sort((a,b)=>a.index-b.index))items.splice(Math.min(r.index,items.length),0,JSON.parse(JSON.stringify(r.item)));
 focusRun.items=items;focusRun.at=items.findIndex(a=>a.id===s.original.id);
 for(const r of [x,...restore.map(r=>r.item)]){delete drafts[r.id];delete completedSets[r.id];delete holdNext[r.id];}
 focusUndo=null;swapChoice=null;persistFocus();render();$('#focusAnnouncement').textContent='Original exercise restored.';$('#focusPrimary')?.focus({preventScroll:true});
}
function handleSwap(b){
 if(!canSwapItem())return;
 if(b.dataset.swap==='restore'){restoreSwap();return;}
 if(b.dataset.swap==='choose'){
  const id=b.dataset.t,lvl=+b.dataset.level;if(!swapPreview(id,lvl))return;
  swapChoice={id,lvl};render();document.querySelector(`[data-swap="choose"][data-t="${id}"][data-level="${lvl}"]`)?.focus({preventScroll:true});return;
 }
 if(b.dataset.swap==='apply'&&swapChoice){applySwap(swapChoice.id,swapChoice.lvl);return;}
 if(b.dataset.swap==='cancel'){swapChoice=null;render();document.querySelector('[data-swap="choose"]')?.focus({preventScroll:true});}
}

// One secondary surface; the active set and its primary action stay on Today.
let workoutToolsOpen=false;
let workoutToolsPanel='main';
let workoutToolsReturn='workoutToolsButton';
function closeWorkoutTools(){
 workoutToolsOpen=false;workoutToolsPanel='main';document.body.classList.remove('workout-tools-open');const d=$('#workoutTools');if(d?.open&&typeof d.close==='function')d.close();else d?.removeAttribute('open');
 $('#workoutToolsButton')?.setAttribute('aria-expanded','false');
 (document.getElementById(workoutToolsReturn)||$('#workoutToolsButton'))?.focus({preventScroll:true});
}
function openEndWorkout(){finishWorkoutToday();}
function openLegacyEndWorkout(){
 if(hold){toast('Finish or cancel your current hold before ending the workout.');return;}
 if(!focusRun||focusRun.phase==='finished'||$('#endWorkout'))return;
 const session=focusRun,unfinished=session.items.filter(x=>!x.entry),sets=unfinished.reduce((n,x)=>n+sessionRecordedCount(x),0),edited=unfinished.some(sessionHasDraft);
 closeWorkoutTools();
 const d=document.createElement('dialog');d.id='endWorkout';d.className='workout-tools end-workout-sheet';d.setAttribute('aria-labelledby','endWorkoutTitle');d.setAttribute('aria-describedby','endWorkoutDescription');
 d.innerHTML=`<div class="workout-tools-head"><h2 id="endWorkoutTitle">End this workout?</h2><button type="button" data-end-keep aria-label="Close and keep unfinished workout" autofocus>×</button></div><div class="workout-tools-body"><p id="endWorkoutDescription">Completed exercises stay in Progress. ${sets?`${sets} unfinished ${sets===1?'set is':'sets are'} recorded on this device. Starting the next workout will discard ${sets===1?'that set':'those sets'}${edited?' and your edited set draft':''}.`:edited?'Your edited set draft is stored on this device. Starting the next workout will discard those edits.':'Your remaining exercises have not been saved.'} Nothing is logged automatically.</p><p class="cue">Your next workout uses your latest time, routine and training preferences.</p><div class="end-workout-actions"><button type="button" class="primary" data-end-keep>Keep unfinished workout</button><button type="button" class="${sets||edited?'danger':'ghost'}" data-end-discard>${sets||edited?'Discard unfinished & start next':'End & start next workout'}</button></div></div>`;
 const close=()=>{if(d.open)d.close();else d.remove();};
 d.querySelectorAll('[data-end-keep]').forEach(b=>b.addEventListener('click',close));
 d.querySelector('[data-end-discard]').addEventListener('click',()=>{
  if(focusRun!==session){close();toast('Your workout changed. Review it before ending.');return;}
  stopTimer();
  for(const x of session.items){delete drafts[x.id];delete completedSets[x.id];delete holdNext[x.id];opened.delete(x.id);}
  focusRun=null;focusUndo=null;readinessChoice=null;swapChoice=null;clearFocusNotice();persistFocus();
  close();render();$('#focusPrimary')?.focus({preventScroll:true});$('#focusAnnouncement').textContent='Previous workout ended. Completed exercises are kept. Your next workout is ready.';
 });
 d.addEventListener('cancel',e=>{e.preventDefault();close();});
 d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();});
 d.addEventListener('close',()=>{d.remove();document.body.classList.remove('end-workout-open');$('#workoutToolsButton')?.focus({preventScroll:true});},{once:true});
 $('#view').append(d);applyComponentSystem(d);document.body.classList.add('end-workout-open');d.showModal();
}
function closeTechnique(restore=true){
 const d=$('#techniqueSheet');if(!d)return;
 if(d.open&&typeof d.close==='function')d.close();d.remove();
 document.body.classList.remove('technique-open');
 if(restore)$('#focusHowTo')?.focus({preventScroll:true});
}
