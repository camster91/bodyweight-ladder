/* ---------- storage ---------- */
let state = blank();
const storageProblems=new Map();
const storageRecovery={active:false,dirty:false,rawState:undefined,rawFocus:undefined};
function captureRecoveryRaw(){
 for(const [key,field]of [['bwl-state','rawState'],['bwl-focus','rawFocus']])if(storageRecovery[field]===undefined)try{storageRecovery[field]=localStorage.getItem(key);}catch(e){}
}
function quarantineSavedProgress(raw){
 const firstFailure=!storageRecovery.active;
 storageRecovery.active=true;if(raw!==undefined)storageRecovery.rawState=raw;captureRecoveryRaw();
 // loadLocal is called only during boot, before the first render or user edits.
 // The saved focus copy was loaded before main-state boot. Keep it in protected storage,
 // rather than treating its old recorded sets as new work done after this failure.
 if(firstFailure){focusRun=null;focusUndo=null;}
 storageProblem('bwl-state','Saved progress could not be read. Original progress and unfinished-workout storage are protected from writes. Changes on this page are temporary.');
}
function recoveryHasTemporaryWork(){
 return storageRecovery.dirty||!!hold||(focusRun?.items||[]).some(x=>x.values?.length||x.entry||x.value!==undefined||sessionHasDraft(x));
}
function retrySavedProgress(){
 if(!storageRecovery.active)return false;
 if(recoveryHasTemporaryWork()){storageProblem('bwl-state','Temporary work is present. Saved progress cannot be reopened without risking those changes. Download a recovery copy containing both copies and keep this page open.');return false;}
 let raw,rawFocus,recovered,recoveredFocus=null;
 try{
  raw=localStorage.getItem('bwl-state');rawFocus=localStorage.getItem('bwl-focus');
  if(raw===null)throw new Error('The saved progress is currently unavailable.');
  recovered=parseSavedState(raw);
  if(rawFocus!==null){const r=JSON.parse(rawFocus);if(r!==null&&(!r||r.v!==1||!Array.isArray(r.items)||r.items.length>100))throw new Error('The saved unfinished workout is not readable.');recoveredFocus=r;}
 }catch(e){captureRecoveryRaw();storageProblem('bwl-state','Saved progress still cannot be reopened. Download a recovery copy and keep this page open. Original storage remains protected.');return false;}
 // Reading and validation succeeded before either in-memory copy is replaced. No storage writes are needed here.
 state=recovered;focusRun=recoveredFocus;focusUndo=null;idx=null;remember();
 storageRecovery.active=false;storageRecovery.dirty=false;storageProblems.delete('bwl-state');storageProblems.delete('bwl-focus');
 render();setNote();toast('Saved progress reopened. Keep a backup before leaving.');return true;
}
async function downloadRecoveryCopy(){
 captureRecoveryRaw();
 const payload={app:'bodyweight-ladder-recovery',recoveryVersion:1,createdAt:new Date().toISOString(),notice:'Recovery material only. This file is not accepted by Merge backup. Keep it private; it may contain progress and unfinished workout details.',original:{stateReadable:storageRecovery.rawState!==undefined,focusReadable:storageRecovery.rawFocus!==undefined,state:storageRecovery.rawState??null,focus:storageRecovery.rawFocus??null},temporary:{state,focus:focusRun,drafts}};
 if(window.LadderNative)return window.LadderNative.exportJson(JSON.stringify(payload),'bodyweight-ladder-recovery-'+Date.now()+'.json');
 const blob=new Blob([JSON.stringify(payload)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='bodyweight-ladder-recovery-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
function storageProblem(key,message){storageProblems.set(key,message);setNote();window.LadderSupport?.record('storage');}
function updateStorageWarning(){
  const warning=$('#storageWarning');if(!warning)return;
  warning.hidden=!storageProblems.size;
  $('#storageWarningText').textContent=[...storageProblems.values()].join(' ')+(storageRecovery.active?' Keep this page open. A recovery copy includes original raw storage when readable and your temporary work; it is not a normal restorable backup. Keep it private.':' Keep this page open and download a backup before leaving. Backups include completed workouts, not unfinished sets.');
  warning.querySelector('[data-backup="retry"]').textContent=storageRecovery.active?'Retry saved progress':'Try saving again';
  const recoveryButton=warning.querySelector('[data-recovery-download]');if(recoveryButton)recoveryButton.hidden=!storageRecovery.active;
  const dot=$('#syncDot');dot.classList.toggle('error',!!storageProblems.size||sync==='error');
  dot.setAttribute('aria-label',storageProblems.size?'Progress may not be saved. Back up progress.':dot.title||'Storage status');
}
function writeLocal(key,value){
  if(storageRecovery.active&&['bwl-state','bwl-focus'].includes(key)){updateStorageWarning();return false;}
  try{localStorage.setItem(key,value);if(localStorage.getItem(key)!==value)throw new Error('Storage verification failed');storageProblems.delete(key);setNote();return true;}
  catch(e){storageProblem(key,key==='bwl-focus'?'Your unfinished workout may be lost if you close or reload this page.':'Changes could not be saved. Browser storage may be full or unavailable.');return false;}
}
function parseSavedState(raw){
 const saved=JSON.parse(raw);
 if(!saved||typeof saved!=='object'||Array.isArray(saved)||!Array.isArray(saved.log))throw new Error('Saved progress has an invalid structure.');
 return normalize(saved);
}
function loadLocal(){
  let raw;
  try{raw=localStorage.getItem('bwl-state');if(raw!==null)return parseSavedState(raw);}
  catch(e){quarantineSavedProgress(raw);}
  return null;
}
function saveLocal(){return writeLocal('bwl-state',JSON.stringify(state));}
// Call after every change the person makes. Only settings that actually changed get a new time,
// so logging a workout never overrides settings changed on another device.
let lastFlat = {};
function stampNow(){ return Math.max(Date.now(), ...Object.values(state.stamps).map(n=>n+1)); }
function remember(){ lastFlat = flatten(state); }
function commit(weak){
  if(storageRecovery.active)storageRecovery.dirty=true;
  const f=flatten(state), now=weak ? 1 : stampNow();
  for(const k of new Set([...Object.keys(f),...Object.keys(lastFlat)])) if(f[k]!==lastFlat[k]) state.stamps[k]=now;
  lastFlat=f; state.updated=Date.now(); saveLocal(); pushCloud();
}
let writing=false, again=false, retryTimer=null, tries=0, cloudHistoryLimited=false;
const CLOUD_LIMIT=240000;
function cloudSnapshot(source){
 const body=JSON.parse(JSON.stringify(source)),big=()=>new Blob([JSON.stringify(body)]).size>CLOUD_LIMIT;
 // Bound the account copy, never this device's full history, sessions or deletion markers.
 // Session summaries and deletion markers also grow forever, so the account copy keeps only
 // those in the window of exercise records it still holds. Unfinished sessions always stay.
 const open=x=>x.status==='active'||x.status==='paused';
 let cut=0;
 while(big()&&body.log.length>200){
  body.log=body.log.slice(Math.ceil(body.log.length*.15));cut=body.log[0].ts;
  body.sessions=body.sessions.filter(x=>open(x)||x.updated>=cut);
 }
 // Deletion markers go last: a device that missed one could keep an old deleted entry.
 if(big()&&cut)body.deleted=body.deleted.filter(id=>!(+String(id).split('|')[0]<cut));
 if(big()&&body.sessions.length>200){const keep=new Set(body.sessions.filter(x=>!open(x)).sort((a,b)=>b.updated-a.updated).slice(0,200));body.sessions=body.sessions.filter(x=>open(x)||keep.has(x));}
 body.historyPartial=source.historyPartial===true||body.log.length<source.log.length||body.sessions.length<source.sessions.length;
 return body;
}
async function pushCloud(){
  if(storageRecovery.active||!docRef)return; // Quarantined originals and temporary state never upload.
  if(writing){ again=true; return; }
  writing=true; clearTimeout(retryTimer);
  try{
    const body=cloudSnapshot(state);
    if(new Blob([JSON.stringify(body)]).size>CLOUD_LIMIT){writing=false;again=false;setSync('capacity');return;}
    await docRef.set(body);
    cloudHistoryLimited=body.historyPartial===true;
    tries=0; setSync("ok");
  }catch(e){
    if(e && (e.code==="invalid_argument"||e.code==="revoked"||e.code==="not_granted"||e.code==="capability_disabled")){ docRef=null; setSync("readonly"); }
    else { setSync("error"); tries++; retryTimer=setTimeout(pushCloud, Math.min(60000, 2000*tries + Math.random()*1500)); }
  }
  writing=false;
  if(again){ again=false; pushCloud(); }
}
function setSync(s){ const was=sync; sync=s; setNote(); if((was==="starting"||was==="syncing") && s!=="syncing" && typeof render==="function" && !state.log.length && !state.prefs.setupDone) softRender(); }
function setNote(){
  const msg={
    ok:cloudHistoryLimited?"Recent history saved to your account. Older history stays on this device; download a backup for your full history.":"Saved to your account. Works on any device.",
    syncing:"Syncing with your account…",
    error:"Not synced yet. Saved on this phone and retrying.",
    local:"Progress saves in this browser only.",
    starting:"Loading your progress…",
    readonly:"Can't save to your account here. Progress saves on this phone.",
    capacity:"This history exceeds the account copy’s capacity. It has not been uploaded. Keep this page open and back up your available progress. Sync can retry after the saved data changes."
  }[sync];
  const partial=state.historyPartial===true;
  const localProblem=storageRecovery.active?'Saved storage is protected. Work on this page is temporary until recovery.':storageProblems.size?'Some changes are only in memory; device saving failed. Keep this page open and download a backup.':msg;
  const storageMessage=partial?localProblem+' This device may have only part of your history. Restore a backup from a device holding the older records.':localProblem;
  $("#saveNote").textContent = storageMessage;
  const cloudNotice=$("#cloudHistoryNotice");if(cloudNotice){
    cloudNotice.hidden=!cloudHistoryLimited&&!partial&&sync!=='capacity';
    cloudNotice.querySelector('strong').textContent=sync==='capacity'?'Account capacity reached.':partial?'This device may have only part of your history.':'Your account keeps recent history.';
    cloudNotice.querySelector('p').textContent=sync==='capacity'?'The account copy is too large to upload, even after keeping only recent exercise records. No local history or deletion markers were removed. Download a backup; changes to saved data can allow sync to resume.':partial?'An account or backup copy may omit older records. Merge a backup from a device with the missing history. Downloads here include only the records available on this device.':'Your complete history stays on this device. Download a backup to move older history to another device.';
    cloudNotice.querySelector('button').textContent=partial?'Back up or merge history':'Back up complete history';
  }
  $("#saveNote").classList.toggle("warn", sync==="error"||sync==="capacity"||!!storageProblems.size);
  const dot=$("#syncDot"); dot.className="dot "+sync; dot.title=storageMessage; dot.setAttribute("aria-label",storageMessage);
  $("#syncWarn").hidden = sync!=="error";
  updateStorageWarning();
  updateSettingsStatus();
}
