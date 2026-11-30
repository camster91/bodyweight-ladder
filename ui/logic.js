/* ---------- logic ---------- */
// One pass per render: newest entry per exercise and per step
let idx=null;
function index(){
  if(idx) return idx;
  const byT=new Map(), byK=new Map(); let newest=0;
  for(const e of state.log){ if(!byT.has(e.t)||e.ts>=byT.get(e.t).ts) byT.set(e.t,e); if(!byK.has(e.k)||e.ts>=byK.get(e.k).ts) byK.set(e.k,e); newest=Math.max(newest,e.ts); }
  return idx={byT,byK,newest};
}
const lastFor = id => index().byT.get(id) || null;
const lastAtLevel = (t,lvl) => index().byK.get(keyOf(t,lvl)) || null;
const DAY = 864e5;
// Transparent heuristics, not a readiness diagnosis. Compare the same step and set count.
function coachingModel(t,lvl=lvlOf(t),st=spec(t,lvl)){
 return {id:t.id,group:groupOf(t),custom:!!t.custom,level:lvl,stepCount:t.steps.length,key:keyOf(t,lvl),frequency:focusOf(t.id),rest:restOf(t,st),step:{sets:st[1],min:st[2],max:st[3],timed:isSec(st[4]),eachSide:st[4].includes('each')}};
}
function coachingContext(now=Date.now()){
 return {now,weekStart:weekStart(new Date(now)).getTime(),history:state.log.map(e=>({...e,day:dayOf(e.ts)})),catalog:allTracks().map(t=>({id:t.id,group:groupOf(t)})),preferences:state.prefs.coach};
}
function progression(t,lvl=lvlOf(t),st=spec(t,lvl)){return LadderCoach.evaluate(coachingModel(t,lvl,st),coachingContext());}
function coachingPlan(tracks){return LadderCoach.plan(tracks.map(t=>coachingModel(t)),{...coachingContext(),budget:minutes,explicit:filter!=='All'});}
function coachTargets(p,st){return p.goals.join(' · ')+(isSec(st[4])?' sec':' reps')+(st[4].includes('each')?' each side':'');}
function workCoach(t,x){
 if(x.swap||lightSessionItem(t)||focusRun?.readiness?.kind==='short')return '';
 const current=progression(t),saved=x.coaching?.decision;let p=saved?.version===LadderCoach.VERSION&&Array.isArray(saved.goals)?saved:current;if(p.kind==='start')return '';
 if(JSON.stringify(x.goals)!==JSON.stringify(current.goals)||p.level!==current.level)p={title:'Targets kept for this workout',reason:'Your latest results will shape the next workout. This one keeps the targets it started with.',goals:x.goals};
 return `<div class="coach-inline"><details><summary>${esc(p.title)}</summary><p>${esc(p.reason)}</p>${x.coaching?.reason?`<p>${esc(x.coaching.reason)}</p>`:''}<span>${esc(coachTargets(p,spec(t)))}</span></details>${Number.isInteger(p.level)&&t.steps[p.level]?`<button data-coach="level" data-t="${t.id}" data-level="${p.level}">Try ${esc(t.steps[p.level][0])}</button>`:''}</div>`;
}
let planSummaryOpen=false;
function coachGoalName(value){return {balanced:'Balanced',strength:'Strength',movement:'Move better'}[value]||'Balanced';}
function hasRecordedWork(entry){return entry.sets.some(v=>v>0);}
function trainedDayCount(log,start,now){return new Set(log.filter(e=>e.ts>=start&&e.ts<=now&&hasRecordedWork(e)).map(e=>dayOf(e.ts))).size;}
function coachingWeekDays(){
 const now=Date.now(),start=weekStart(new Date(now)).getTime();
 return trainedDayCount(state.log,start,now);
}
function coachingView(){
 const p=LadderCoach.prefs(state.prefs.coach),days=coachingWeekDays();
 return `<section class="plan-summary" aria-label="Your training plan"><button data-ui="plansummary" aria-haspopup="dialog"><span><b>${coachGoalName(p.goal)} · ${p.days} ${p.days===1?'day':'days'}/week</b><small>${days} ${days===1?'day':'days'} this week · Why & adjust</small></span><span aria-hidden="true">→</span></button></section>`;
}
function closePlanSummary(){planSummaryOpen=false;const d=$('#planSummary');d?.close();d?.remove();$('[data-ui="plansummary"]')?.focus({preventScroll:true});}
function mountPlanSummary(){
 if(!planSummaryOpen||tab!=='today')return;
 const p=LadderCoach.prefs(state.prefs.coach),days=coachingWeekDays(),report=focusRun?.coaching,current=report?.version===LadderCoach.VERSION&&Array.isArray(report.selected);
 const estimate=Math.ceil((focusRun?.items||[]).reduce((n,x)=>n+plannedMinutes(x),0));
 const why=current?report.summary:'This saved workout keeps its original targets. Your current preferences shape your next workout.';
 const list=(focusRun?.items||[]).filter(x=>findTrack(x.id)).map(item=>{const chosen=current?report.selected.find(x=>x.id===item.id):null,decision=item.coaching?.decision||chosen?.decision;return `<li><b>${esc(sessionSpec(findTrack(item.id))[0])}</b>${decision?`<p>${esc(decision.title)} · ${esc(decision.reason)}</p>`:''}<span>${esc(item.swap?'You chose this alternative. Its targets stay separate.':chosen?.reason||'Kept from your saved workout.')}</span></li>`;}).join('');
 const d=document.createElement('dialog');d.id='planSummary';d.className='workout-tools plan-sheet';d.setAttribute('aria-labelledby','planSummaryTitle');
 const updatesNow=canAdjustReadiness()&&!focusRun?.readiness?.kind;
 d.innerHTML=`<div class="workout-tools-head"><h2 id="planSummaryTitle">Your plan</h2><button data-ui="planclose" aria-label="Close plan summary" autofocus>×</button></div>
 <div class="workout-tools-body plan-coaching"><div class="plan-preferences">
 <label for="coachGoal">Training goal</label><select id="coachGoal" data-coach-goal>${['balanced','strength','movement'].map(v=>`<option value="${v}"${v===p.goal?' selected':''}>${coachGoalName(v)}</option>`).join('')}</select>
 <label for="coachDays">Weekly target</label><select id="coachDays" data-coach-days>${[1,2,3,4,5,6,7].map(n=>`<option value="${n}"${p.days===n?' selected':''}>${n} ${n===1?'day':'days'} a week</option>`).join('')}</select>
 <p class="cue">Saved as you choose. ${updatesNow?'Updates this workout before your first set.':'Applies to your next workout; current targets stay unchanged.'}</p></div>
 <div class="plan-week-summary"><b>${days} ${days===1?'day':'days'} trained this week</b><span>${days>=p.days?'Weekly goal met. Another workout is optional.':'Aim for '+p.days+' days, whenever they fit. No catch-up sets.'}</span></div>
 <h3>This workout</h3><p>${focusRun?.items?.length?focusRun.items.length+' '+(focusRun.items.length===1?'exercise':'exercises')+' · about '+estimate+' minutes including rests.':'No automatic workout from these choices yet.'}</p>
 ${minutes&&estimate>minutes+1?`<p class="cue">This plan exceeds your ${minutes}-minute setting. You can choose a shorter workout.</p>`:''}
 <button class="plan-equipment" data-equipment-open>Your equipment & supports <span aria-hidden="true">→</span></button>
 <details class="plan-rationale"><summary>Why these exercises?</summary>${current?'<p class="cue">Saved when this workout was planned. Current targets stay in place.</p>':''}<p>${esc(why)}</p>${current?planningExplanationView(report):''}${focusRun?.readiness?.kind?'<p>You adjusted this workout for your time or energy.</p>':''}<ul>${list}</ul><p class="cue">Recommendations use your log and choices; they do not measure physical recovery.</p></details>
 <button class="primary plan-done" data-ui="planclose">Done</button></div>`;
 const preferenceNote=d.querySelector('.plan-preferences .cue');preferenceNote.id='planPreferenceNote';
 d.querySelectorAll('.plan-preferences select').forEach(select=>select.setAttribute('aria-describedby',preferenceNote.id));
 d.addEventListener('cancel',e=>{e.preventDefault();closePlanSummary();});
 d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePlanSummary();});
 $('#view').append(d);applyComponentSystem(d);d.showModal();
}
function pendingWorkoutView(){
 if(!focusRun||focusRun.phase==='finished')return '';
 const items=(focusRun?.items||[]).filter(x=>x&&!x.entry&&findTrack(x.id)&&Array.isArray(x.values)&&x.values.every(Number.isFinite)&&(x.values.length||sessionHasDraft(x)));
 if(!items.length){if(focusRun.phase!=='paused'&&(!sessionTotals().sets||!focusRun.items.some(sessionPending)))return '';return `<section class="pending-workout"><h2>Your workout is paused.</h2><button class="primary" data-ui="gotoday">Resume workout</button></section>`;}
 const count=items.reduce((n,x)=>n+sessionRecordedCount(x),0),next=items[0];
 return `<section class="pending-workout" aria-labelledby="pendingTitle"><div><h2 id="pendingTitle">Unfinished workout</h2><p>${count?`${count} ${count===1?'set':'sets'} recorded`:'Edited set draft saved'} · ${esc(sessionSpec(findTrack(next.id))[0])}</p><p class="cue">Your work is kept on this device. Untouched targets are not counted.</p></div><button class="primary" data-ui="gotoday">Resume workout</button></section>`;
}
function setCoachingPreference(key,value){
 if(key==='goal'&&!['balanced','strength','movement'].includes(value)||key==='days'&&(!Number.isInteger(value)||value<1||value>7)||!['goal','days'].includes(key))return;
 const rebuild=canAdjustReadiness()&&!focusRun.readiness?.kind;
 state.prefs.coach={...LadderCoach.prefs(state.prefs.coach),[key]:value};commit();if(rebuild)focusRun=null;
 render();const target=key==='goal'?$('#coachGoal'):$('#coachDays');target?.focus({preventScroll:true});
 $('#focusAnnouncement').textContent=rebuild?'Workout updated for your coaching preferences.':'Coaching preferences saved for your next workout. Current targets are unchanged.';
}
function focusFeedback(){
 const entries=(focusRun?.items||[]).filter(x=>x.entry).map(x=>state.log.find(e=>entryId(e)===x.entry)).filter(Boolean).sort((a,b)=>b.ts-a.ts);
 const e=entries[0];if(!e)return '';
 const t=findTrack(e.t),step=stepByKey(e.k);if(!t||!step)return '';const p=progression(t);
 return `<section class="effort-check" aria-label="Exercise effort"><div><span class="label">${esc(step.st[0])} saved</span><h3>How did it feel?</h3><p>${e.mode==='light'?'Optional. Saved with this lighter workout.':'Optional. Helps set your next target.'}</p></div><div class="effort-options" role="group" aria-label="How ${esc(step.st[0])} felt">${[['easy','Easy'],['steady','Steady'],['hard','Hard']].map(([value,label])=>`<button data-coach="effort" data-entry="${esc(entryId(e))}" data-effort="${value}" aria-pressed="${e.effort===value}">${label}</button>`).join('')}</div>${e.effort?`<details class="feedback-reason"><summary>Current advice: ${esc(p.title)}</summary><p>${esc(p.reason)}</p>${p.recovery.recent?'<p>This exercise was just recorded. Your next workout reassesses targets using elapsed time and your saved effort rating.</p>':''}<span>${esc(coachTargets(p,spec(t)))}</span></details>`:""}</section>`;
}
function handleCoach(b){
 if(b.dataset.coach==='goal'){setCoachingPreference('goal',b.dataset.goal);return;}
 if(b.dataset.coach==='effort'){
  const e=state.log.find(e=>entryId(e)===b.dataset.entry),value=b.dataset.effort;if(!e||!['easy','steady','hard'].includes(value))return;
  e.effortAt=Math.max(Date.now(),(e.effortAt||0)+1);if(e.effort===value)delete e.effort;else e.effort=value;
  commit();render();document.querySelector(`[data-coach="effort"][data-effort="${value}"]`)?.focus({preventScroll:true});return;
 }
 if(b.dataset.coach==='level'){
  const t=findTrack(b.dataset.t),x=focusItem();if(!t||hold||x?.swap||lightSessionItem(t)||focusRun?.readiness?.kind==='short'||focusRun?.phase!=='work'||x?.id!==t.id||x.values.length||sessionHasDraft(x)||x.entry)return;
  const p=progression(t);if(p.level===undefined||p.level!==+b.dataset.level)return;
  if(!equipmentReady(t,p.level))return;setLevel(t.id,p.level);toast(`New step: ${spec(t)[0]}`);
 }
}

function goals(t,lvl,st){return progression(t,lvl,st).goals;}
// Rest between sets: the move's own instruction if it has one, otherwise by type
function restOf(t, st){
  const m=/Rest (\d+) min/i.exec(st[5]); if(m) return +m[1]*60;
  if(isSec(st[4]) && groupOf(t)==="Strength") return 45;     // core holds need less rest
  return {Strength:90, Weights:90, Tendon:60, Mobility:45, Stretch:20, Custom:60}[groupOf(t)];
}
const restLabel = s => s>=60 ? `${Math.floor(s/60)}:${pad2(s%60)}` : `${s}s`;
// Rough minutes for one exercise: work + rest between sets + a minute to set up
function minutesFor(t){return progression(t).estimatedMinutes;}
let lastSaveAt=0, confirmZero=null;
function saveSets(t,options={}){
  if(!options.focus && Date.now()-lastSaveAt<900) return;          // ignore an accidental double tap
  const lvl=sessionLevel(t), st=sessionSpec(t);
  const item=focusRun?.items.find(x=>x.id===t.id&&sessionPending(x));
  const entered=options.focus?drafts[t.id]||[]:validAdvancedDraft(item)?Object.keys(item.advancedDraft.values).sort((a,b)=>a-b).map(i=>item.advancedDraft.values[i]):item?.values||[];
  const vals=entered.map(v=>parseInt(v,10)).filter(v=>!isNaN(v)&&v>=0);
  if(!vals.length){ toast("Enter or mark at least one set before saving."); return; }
  if(vals.every(v=>v===0) && confirmZero!==t.id){ confirmZero=t.id; toast(options.focus?"All sets are 0. Tap Complete set again to confirm.":"All sets are 0. Tap Save again to log it anyway."); return; }
  confirmZero=null; lastSaveAt=Date.now();
  const entry={ts:nextSessionLogTs(t.id), t:t.id, k:keyOf(t,lvl), sets:vals,...(focusRun?.sessionId?{sessionId:focusRun.sessionId}:{}),...(vals.length<st[1]?{partial:true}:{}),...(lightSessionItem(t,lvl)?{mode:'light'}:{}),...(focusRun?.items.find(x=>x.id===t.id)?.swap?{insteadOf:focusRun.items.find(x=>x.id===t.id).swap.original.key}:{})};
  state.log.push(entry);
  if(item)delete item.advancedDraft;
  delete drafts[t.id]; delete holdNext[t.id]; delete completedSets[t.id]; opened.delete(t.id);
  if(hold && hold.tid===t.id) stopTimer();
  showMore=false; commit();
  if(options.focus) return entry;
  focusUndo=null;
  if(item){stopTimer();item.values=vals.slice();item.entry=entryId(entry);focusRun.phase="work";persistFocus();}
  render();
  const nextCard=$(".card.first"); if(nextCard){ nextCard.scrollIntoView?.({block:"start",behavior:motionBehavior()}); }
  const top = progression(t,lvl,st).kind==='up';
  toast(top ? `${st[0]}: top of the range. Ready to level up.` : `${st[0]} saved.`, ()=>undoEntry(entry,t));
}
function undoEntry(entry,t){
  state.log=state.log.filter(e=>entryId(e)!==entryId(entry));
  state.deleted=[...new Set([...state.deleted, entryId(entry)])];
  drafts[t.id]=entry.sets.map(String); opened.add(t.id);
  const item=focusRun?.items.find(x=>x.entry===entryId(entry));
  if(item){delete item.entry;item.values=entry.sets.slice(0,-1);item.value=entry.sets.at(-1);focusRun.at=focusRun.items.indexOf(item);focusRun.phase="work";persistFocus();}
  commit(); render(); toast("Undone. Your numbers are back in the card.");
}
function setLevel(id,lvl){ if(hold&&hold.tid===id) stopTimer(); const t=findTrack(id); state.levels[id]=keyOf(t,lvl); delete drafts[id]; delete holdNext[id]; delete completedSets[id]; commit(); render(); }
function motionBehavior(){ return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"; }
