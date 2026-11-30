const DEFAULT_LEVELS = {push:3,dip:0,pull:2,row:1,squat:1,core:1,hinge:0,knee:0,groin:0,hold:0,curl:0,hang:0,ankle:0,hips:0,carry:0,frog:0,bear:0,crab:0,toesit:0,shin:0,hipflex:0,hams:0,openbook:0,kneewall:0,ninety:0,swing:0};
const FOCUS = {less:0.5, normal:1, more:2};

let tab = "today";
let db = null, docRef = null;
let sync = "starting";         // starting | local | syncing | ok | error | readonly
const drafts = {};             // trackId -> [values]
const opened = new Set();      // cards the user expanded this visit
const completedSets = {};      // checkmarks for this visit; history is written only by Save exercise
let confirmDel = null;
const SCHEMA = 2;
// Local history and deletion markers are retained. Only the outbound cloud copy is bounded.

/* ---------- helpers ---------- */
const $ = s => document.querySelector(s);
const pad2 = n => String(n).padStart(2,"0");
const todayKey = (t=new Date()) => t.getFullYear()+"-"+pad2(t.getMonth()+1)+"-"+pad2(t.getDate());
const dayOf = ts => todayKey(new Date(ts));
const fmtDate = k => { const [y,m,d]=k.split("-").map(Number); return new Date(y,m-1,d).toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric"}); };
const isSec = u => String(u).startsWith("sec");
const unit = u => isSec(u) ? "s" : "";
const stepInc = st => isSec(st[4]) ? 5 : 1;
const targetText = st => `${st[1]} × ${st[2]}–${st[3]}${unit(st[4])}${st[4].includes("each")?" / side":""}`;
const ytLink = name => "https://www.youtube.com/results?search_query="+encodeURIComponent(name+" proper form tutorial");
const esc = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const tsOf = e => e.ts;
const slug = n => String(n).toLowerCase().replace(/°/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const entryId = e => e.ts+"|"+e.t;
function ago(ts){
  const m=Math.round((Date.now()-ts)/60000);
  if(m<1) return "just now"; if(m<60) return m+" min ago";
  const h=Math.round(m/60); if(h<24) return h+(h===1?" hour ago":" hours ago");
  const d=Math.round(h/24); return d===1?"yesterday":d+" days ago";
}
function setDate(){ $("#today").textContent = new Date().toLocaleDateString(undefined,{weekday:"long",month:"short",day:"numeric"}); }
setDate();

/* ---------- tracks & stable step keys ---------- */
const keyOf = (t,i) => t.custom ? t.id+":x" : t.id+":"+slug(t.steps[i][0]);
function allTracks(){
  return TRACKS.concat((state?.custom||[]).map(c=>({id:c.id, name:c.name, custom:true,
    steps:[[c.name, c.sets, c.min, c.max, c.unit, c.cue||"Your own exercise.", "None"]]})));
}
const findTrack = id => allTracks().find(t=>t.id===id);
function stepByKey(k){
  const t=findTrack(String(k).split(":")[0]); if(!t) return null;
  const i=t.steps.findIndex((_,j)=>keyOf(t,j)===k); return i<0?null:{t,i,st:t.steps[i]};
}
const defaultIdx = t => Math.min(DEFAULT_LEVELS[t.id]??0, t.steps.length-1);
function lvlOf(t){
  if(t.custom) return 0;
  const k=state.levels[t.id]; const i=k?t.steps.findIndex((_,j)=>keyOf(t,j)===k):-1;
  return i<0 ? defaultIdx(t) : i;
}
// Start → finish pictures for moves where one pose doesn't show the movement
const WIDE = {"push:diamond-push-up": "w/push-diamond-push-up-clear", "push:archer-push-up": "w/push-archer-push-up", "dip:bench-dip-knees-bent": "w/dip-bench-dip-knees-bent", "dip:bench-dip-legs-straight": "w/dip-bench-dip-legs-straight", "dip:negative-dip": "w/dip-negative-dip", "dip:parallel-bar-dip": "w/dip-parallel-bar-dip", "dip:straight-bar-dip": "w/dip-straight-bar-dip", "pull:scapular-pull": "w/pull-scapular-pull", "pull:jumping-pull-up": "w/pull-jumping-pull-up", "pull:negative-pull-up": "w/pull-negative-pull-up", "pull:pull-up": "w/pull-pull-up", "pull:archer-pull-up": "w/pull-archer-pull-up-clear", "pull:l-sit-pull-up": "w/pull-l-sit-pull-up", "row:doorway-row": "w/row-doorway-row", "row:bent-knee-table-row": "w/row-bent-knee-table-row", "core:lying-leg-raise": "w/core-lying-leg-raise", "core:hanging-knee-raise": "w/core-hanging-knee-raise", "core:hanging-leg-raise": "w/core-hanging-leg-raise", "hinge:glute-bridge": "w/hinge-glute-bridge", "hinge:nordic-curl-negative": "w/hinge-nordic-curl-negative", "hinge:nordic-curl": "w/hinge-nordic-curl", "frog:frog-stretch-rocks": "w/frog-frog-stretch-rocks", "hams:contract-relax-hamstring-stretch": "w/hams-contract-relax-hamstring-stretch", "openbook:open-book-stretch": "w/openbook-open-book-stretch", "kneewall:knee-to-wall-ankle-stretch": "w/kneewall-knee-to-wall-ankle-stretch", "ninety:90-90-hip-switches": "w/ninety-90-90-hip-switches", "swing:kettlebell-swing": "w/swing-kettlebell-swing", "ankle:slow-step-calf-raise": "w/ankle-slow-step-calf-raise", "ankle:split-stance-calf-raise": "w/ankle-split-stance-calf-raise", "ankle:single-leg-calf-raise-5s-top-hold": "w/ankle-single-leg-calf-raise-5s-top-hold", "ankle:single-leg-calf-eccentric": "w/ankle-single-leg-calf-eccentric", "ankle:rope-less-jump-rope": "w/ankle-rope-less-jump-rope", "ankle:single-leg-pogo-hops": "w/ankle-single-leg-pogo-hops", "shin:tibialis-raise": "w/shin-tibialis-raise", "push:push-up": "w/push-push-up"};
const isWide = (t,i) => !t.custom && !!WIDE[keyOf(t,i)];
// Each exercise step uses a matching photographic thumbnail and detail image.
const thumbOf = (t,i) => t.custom ? null : EXERCISE_PHOTOS[keyOf(t,i)];
const imgOf = (t,i) => t.custom ? null : EXERCISE_PHOTO_DETAILS[keyOf(t,i)];
function spec(t, lvl=lvlOf(t)){ const st=t.steps[lvl].slice(); const n=state.prefs.sets[t.id]; if(n) st[1]=n; return st; }
const groupOf = t => t.custom ? "Custom" : (t.group || "Strength");
let filter = "All"; try{ filter = localStorage.getItem("bwl-filter") || "All"; }catch(e){}
const focusOf = id => state.prefs.focus[id] || "normal";
const isHidden = id => !!state.prefs.hidden[id];

/* ---------- presets ---------- */
function presets(){ return [
  {id:"r-strength", name:"Full strength", items:["push","dip","pull","row","squat","core","hinge"]},
  {id:"r-over40", name:"Over-40 basics", items:["hips","push","core","swing"]},
  {id:"r-tendon", name:"Tendon builder", items:["knee","groin","hold","curl","hang","ankle"]},
  {id:"r-heart", name:"Second heart", items:["ankle","shin"]},
  {id:"r-move", name:"Move better", items:["frog","hips","bear","crab","toesit","hang"]},
  {id:"r-stretch", name:"Daily stretch", items:["hipflex","hams","openbook","kneewall","ninety"]}
]; }

/* ---------- repair records saved before steps had permanent names ---------- */
// Publish times of the versions that moved steps around (ms, UTC)
const T_TENDON_END=1792526196000, T_ANKLE_V1_END=1792526258000, T_CORE_V1_END=1792526436000, T_PULL_V1_END=1792527063000;
const LEGACY = {
  tendon: ["knee:wall-sit","ankle:slow-step-calf-raise","shin:tibialis-raise","ankle:single-leg-calf-eccentric","ankle:rope-less-jump-rope","ankle:single-leg-pogo-hops"],
  ankle1: ["ankle:slow-step-calf-raise","shin:tibialis-raise","ankle:single-leg-calf-eccentric","ankle:rope-less-jump-rope","ankle:single-leg-pogo-hops"],
  core1:  ["core:dead-bug","core:plank","core:hollow-hold","core:lying-leg-raise","core:hanging-knee-raise","core:hanging-leg-raise","core:l-sit"],
  pull1:  ["hang:dead-hang","pull:scapular-pull","row:bent-knee-table-row","pull:negative-pull-up","pull:pull-up","pull:archer-pull-up","pull:l-sit-pull-up"],
};
function legacyKey(t, s, ts){
  s = Number(s)||0;
  if(t==="tendon") return LEGACY.tendon[s] || null;
  if(t==="ankle" && ts<T_ANKLE_V1_END) return LEGACY.ankle1[s] || null;
  if(t==="core"  && ts<T_CORE_V1_END)  return LEGACY.core1[s]  || null;
  if(t==="pull"  && ts<T_PULL_V1_END)  return LEGACY.pull1[s]  || null;
  const tr=TRACKS.find(x=>x.id===t);
  if(tr) return tr.steps[s] ? keyOf(tr,s) : keyOf(tr,tr.steps.length-1);
  return t+":x"; // custom exercise (one step)
}
function legacyTs(e){ if(e.ts) return +e.ts; const [y,m,d]=String(e.d||"").split("-").map(Number); return y?new Date(y,m-1,d,12).getTime():0; }

function blank(){
  return {v:SCHEMA, updated:0, historyPartial:false, stamps:{}, levels:Object.fromEntries(TRACKS.map(t=>[t.id,keyOf(t,defaultIdx(t))])),
    log:[], sessions:[], deleted:[], prefs:{hidden:{}, focus:{}, sets:{}, coach:{goal:"balanced",days:3}, presetsSeen:presets().map(r=>r.id), setupDone:false}, custom:[], routines:presets()};
}
function normalize(d){
  d = d || {};
  const out = blank();
  out.updated = Number(d.updated)||0;
  out.historyPartial = d.historyPartial===true;
  out.sessions=LadderSessions.normalize(d.sessions);
  const old = (d.v||1) < 2;
  const ref = out.updated || Math.max(0,...(Array.isArray(d.log)?d.log:[]).map(legacyTs)) || Date.now();
  // custom exercises (validate ids so nothing odd reaches the page)
  out.custom = (Array.isArray(d.custom)?d.custom:[]).filter(c=>c&&/^c[a-z0-9]{4,}$/i.test(c.id)&&!TRACKS.some(t=>t.id===c.id)).map(c=>({
    id:c.id, name:String(c.name||"Exercise").slice(0,40), sets:Math.min(6,Math.max(1,+c.sets||3)),
    min:Math.max(1,+c.min||1), max:Math.max(1,+c.max||+c.min||1), unit:isSec(c.unit)?"sec":"reps"}));
  const customIds = new Set(out.custom.map(c=>c.id));
  // log
  const log=[];
  for(const e of (Array.isArray(d.log)?d.log:[])){
    if(!e||!e.t) continue;
    const ts=legacyTs(e); if(!ts) continue;
    let k = e.k;
    if(!k) k = customIds.has(e.t) ? e.t+":x" : legacyKey(e.t, e.s, ts);
    if(!k) continue;
    const sets=(Array.isArray(e.sets)?e.sets:[]).map(Number).filter(n=>Number.isFinite(n)&&n>=0).slice(0,8);
    if(!sets.length) continue;
    log.push({ts, t:k.split(":")[0], k, sets, ...(typeof e.sessionId==='string'&&e.sessionId.length<=300?{sessionId:e.sessionId}:{}),...(e.partial===true?{partial:true}:{}), ...(typeof e.insteadOf==='string'&&TRACKS.some(t=>t.steps.some((_,i)=>keyOf(t,i)===e.insteadOf))?{insteadOf:e.insteadOf}:{}), ...(e.mode==='light'?{mode:'light'}:{}), ...(Number.isSafeInteger(e.effortAt)&&e.effortAt>0?{effortAt:e.effortAt,...(["easy","steady","hard"].includes(e.effort)?{effort:e.effort}:{})}:{})});
  }
  out.deleted = [...new Set((Array.isArray(d.deleted)?d.deleted:[]).filter(x=>typeof x==="string"))];
  const tomb = new Set(out.deleted);
  out.log = dedupe(log).filter(e=>!tomb.has(entryId(e)));
  // levels
  for(const [tid,val] of Object.entries(d.levels||{})){
    const tr=TRACKS.find(x=>x.id===tid);
    if(typeof val==="string"){ if(tr && tr.steps.some((_,j)=>keyOf(tr,j)===val)) out.levels[tid]=val; continue; }
    if(!tr) continue; // e.g. the old "tendon" track
    const k = legacyKey(tid, val, ref);
    if(k && k.startsWith(tid+":")) out.levels[tid]=k;
  }
  // prefs
  const p=d.prefs||{};
  out.prefs.coach=LadderCoach.prefs(p.coach);
  out.prefs.equipment=LadderEquipment.normalize(p.equipment);
  const okId=id=>/^[a-z0-9]+$/i.test(id);
  out.prefs.hidden=Object.fromEntries(Object.entries(p.hidden||{}).filter(([k,v])=>okId(k)&&v));
  out.prefs.focus=Object.fromEntries(Object.entries(p.focus||{}).filter(([k,v])=>okId(k)&&FOCUS[v]));
  out.prefs.sets=Object.fromEntries(Object.entries(p.sets||{}).filter(([k,v])=>okId(k)&&+v>=1&&+v<=6).map(([k,v])=>[k,+v]));
  if(p.hidden?.tendon){ out.prefs.hidden.ankle=true; }
  out.prefs.setupDone = !!p.setupDone;
  // routines: remap old ids, drop unknown, add presets this person hasn't seen yet
  const known=new Set([...TRACKS.map(t=>t.id),...customIds]);
  const remap=id=>id==="tendon"?"ankle":id;
  let routines = Array.isArray(d.routines) ? d.routines.filter(r=>r&&r.id&&r.name).map(r=>({id:String(r.id).replace(/[^a-z0-9-]/gi,""), name:String(r.name).slice(0,30),
    items:[...new Set((r.items||[]).map(remap).filter(id=>known.has(id)))]})) : null;
  const seen = new Set(Array.isArray(p.presetsSeen) ? p.presetsSeen : (routines? routines.map(r=>r.id) : []));
  if(!routines) routines=[];
  for(const pr of presets()){ if(!seen.has(pr.id) && !routines.some(r=>r.id===pr.id)) routines.push(pr); seen.add(pr.id); }
  out.routines=routines; out.prefs.presetsSeen=[...seen];
  // When each setting last changed. Old copies without this get their save time.
  const fallback = Number(d.updated)||0;
  const flat = flatten(out);
  out.stamps = {};
  const st = (d.stamps && typeof d.stamps==="object") ? d.stamps : null;
  for(const k of new Set([...Object.keys(flat), ...Object.keys(st||{})])){
    const v = st ? Number(st[k])||0 : fallback;
    if(v) out.stamps[k]=v;
  }
  return out;
}
// Settings as flat "field → value" pairs, so two devices can be merged setting by setting
function flatten(x){
  const f={};
  for(const [k,v] of Object.entries(x.levels||{})) f["levels."+k]=v;
  for(const [k,v] of Object.entries(x.prefs?.hidden||{})) if(v) f["hidden."+k]="1";
  for(const [k,v] of Object.entries(x.prefs?.focus||{})) f["focus."+k]=v;
  for(const [k,v] of Object.entries(x.prefs?.sets||{})) f["sets."+k]=String(v);
  for(const [key,value] of Object.entries(LadderEquipment.normalize(x.prefs?.equipment)))f["equipment."+key]=JSON.stringify(value);
  const coach=LadderCoach.prefs(x.prefs?.coach);f["coach.goal"]=coach.goal;f["coach.days"]=String(coach.days);
  for(const c of x.custom||[]) f["custom."+c.id]=JSON.stringify(c);
  for(const r of x.routines||[]) f["routine."+r.id]=JSON.stringify(r);
  if(x.prefs?.setupDone) f["setup.done"]="1";
  return f;
}
function unflatten(f, order){
  const out={levels:blank().levels, prefs:{hidden:{},focus:{},sets:{},coach:{goal:"balanced",days:3},setupDone:false}, custom:[], routines:[]};
  for(const [key,v] of Object.entries(f)){
    const i=key.indexOf("."), kind=key.slice(0,i), id=key.slice(i+1);
    if(v===undefined) continue;
    if(kind==="levels") out.levels[id]=v;
    else if(kind==="hidden") out.prefs.hidden[id]=true;
    else if(kind==="focus") out.prefs.focus[id]=v;
    else if(kind==="sets") out.prefs.sets[id]=+v;
    else if(kind==="coach"&&id==="goal"&&["balanced","strength","movement"].includes(v))out.prefs.coach.goal=v;
    else if(kind==="coach"&&id==="days"&&+v>=1&&+v<=7)out.prefs.coach.days=+v;
    else if(kind==="equipment"){out.prefs.equipment=out.prefs.equipment||{};out.prefs.equipment[id]=JSON.parse(v);}
    else if(kind==="custom") out.custom.push(JSON.parse(v));
    else if(kind==="routine") out.routines.push(JSON.parse(v));
    else if(kind==="setup") out.prefs.setupDone=true;
  }
  const pos=id=>{ const n=order.indexOf(id); return n<0?1e9:n; };
  out.routines.sort((a,b)=>pos(a.id)-pos(b.id));
  out.custom.sort((a,b)=>pos(a.id)-pos(b.id));
  return out;
}
// Bring back a deleted entry. Deletion markers sync to every device and are never removed,
// so the entry returns under a new id (1 ms later) instead of un-deleting the old one.
function restoreEntry(gone){
  const oldId=entryId(gone), used=new Set([...state.log.map(entryId),...state.deleted]);
  let ts=gone.ts; do ts++; while(used.has(ts+"|"+gone.t));
  const copy={...gone,ts}, newId=entryId(copy);
  state.log=dedupe([...state.log,copy]);
  state.sessions=state.sessions.map(s=>s.logRefs.includes(oldId)?{...s,logRefs:[...new Set([...s.logRefs,newId])].sort()}:s);
  if(focusRun){ // the open workout points at entries by id
    if(Array.isArray(focusRun.logRefs)&&focusRun.logRefs.includes(oldId)) focusRun.logRefs=focusRun.logRefs.map(k=>k===oldId?newId:k);
    let moved=false; for(const x of focusRun.items||[]) if(x&&x.entry===oldId){ x.entry=newId; moved=true; }
    if(moved||focusRun.logRefs?.includes(newId)) persistFocus();
  }
  return newId;
}
function dedupe(log){
  const m=new Map(); for(const e of log){
    const id=entryId(e),old=m.get(id),a=old?.effortAt||0,b=e.effortAt||0;
    const winner=!old||b>a||(b===a&&(!a||String(e.effort||'')>=String(old.effort||'')))?e:old;
    m.set(id,{...winner,...(old?.mode==='light'||e.mode==='light'?{mode:'light'}:{}),...(old?.insteadOf||e.insteadOf?{insteadOf:old?.insteadOf||e.insteadOf}:{})});
  }
  return [...m.values()].sort((a,b)=>a.ts-b.ts);
}
// A copy that was never trimmed and reaches back at least as far as a partial copy fills in what that copy lacks.
// A new device is never trimmed either, so it must also hold records at least as old as the partial copy's.
function coversHistory(full,part){
  const oldest=x=>x.log.reduce((m,e)=>Math.min(m,e.ts),Infinity);
  return full.historyPartial!==true&&full.log.length>0&&oldest(full)<=oldest(part);
}
// Combine two copies: logs are joined (minus deletions); each setting comes from whichever copy changed it last
function merge(a,b){
  const fa=flatten(a), fb=flatten(b), stamps={}, f={};
  for(const k of new Set([...Object.keys(fa),...Object.keys(fb),...Object.keys(a.stamps||{}),...Object.keys(b.stamps||{})])){
    const sa=a.stamps?.[k]||0, sb=b.stamps?.[k]||0;
    f[k] = sb>=sa ? fb[k] : fa[k];   // a tie goes to the incoming copy
    const m=Math.max(sa,sb); if(m) stamps[k]=m;
  }
  const order=[...a.routines.map(r=>r.id),...a.custom.map(c=>c.id),...b.routines.map(r=>r.id),...b.custom.map(c=>c.id)];
  const u=unflatten(f, order);
  const deleted=[...new Set([...a.deleted,...b.deleted])].sort(); // sorted so every device builds the same list
  const tomb=new Set(deleted);
  return {v:SCHEMA, updated:Math.max(a.updated||0,b.updated||0), historyPartial:(a.historyPartial===true&&!coversHistory(b,a))||(b.historyPartial===true&&!coversHistory(a,b)), stamps,
    levels:u.levels, prefs:{...u.prefs, presetsSeen:[...new Set([...(a.prefs.presetsSeen||[]),...(b.prefs.presetsSeen||[])])].sort()},
    custom:u.custom, routines:u.routines, sessions:LadderSessions.merge(a.sessions,b.sessions), deleted,
    log: dedupe([...a.log,...b.log]).filter(e=>!tomb.has(entryId(e)))};
}
// Compare content, not key order: merge() and normalize() build the same data with keys in different orders.
const canon = x => Array.isArray(x) ? x.map(canon) : (x && typeof x==="object") ? Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])) : x;
const sameData = (a,b) => JSON.stringify(canon(a))===JSON.stringify(canon(b));
