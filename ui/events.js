/* ---------- events ---------- */
/* Shared display preferences and navigation retain state without touching workout data. */
const viewScrollPositions=new Map();
function applyAppearance(value){
 const theme=['light','dark'].includes(value)?value:'system';
 if(theme==='system')document.documentElement.removeAttribute('data-theme');else document.documentElement.dataset.theme=theme;
 store.set('bwl-appearance',theme);
 document.querySelectorAll('[data-appearance]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.appearance===theme)));
}
function updateSettingsStatus(){
 const trigger=document.querySelector('.appearance-toggle'),attention=storageProblems.size>0||['error','capacity','readonly'].includes(sync)||state.historyPartial===true;
 trigger.dataset.attention=String(attention);trigger.setAttribute('aria-label',attention?'Settings, progress needs attention':'Settings');
 const status=document.querySelector('#settingsSaveStatus');if(status){status.textContent=$('#saveNote').textContent;status.classList.toggle('needs-attention',attention);}
}
function openAppearance(event){
 if(document.querySelector('.app-preferences'))return;
 const opener=event?.currentTarget||document.activeElement;
 const dialog=document.createElement('dialog');dialog.id='appSettings';dialog.className='app-preferences app-settings';dialog.setAttribute('aria-labelledby','appearanceTitle');
 dialog.innerHTML='<div class="preferences-head"><h2 id="appearanceTitle">App settings</h2><button aria-label="Close app settings" autofocus>×</button></div><section class="settings-section"><h3>Appearance</h3><div class="appearance-options" role="group" aria-label="Appearance"><button data-appearance="system">System</button><button data-appearance="light">Light</button><button data-appearance="dark">Dark</button></div><p class="appearance-note">Saved on this device. System follows your device’s appearance.</p></section><section class="settings-section"><h3>Your progress</h3><p id="settingsSaveStatus" class="settings-save-status" role="status"></p><button class="settings-row" data-settings-backup aria-haspopup="dialog"><span class="settings-row-copy"><span class="settings-row-title">Backup & restore</span><span class="settings-row-detail">Download your progress or restore a saved copy.</span></span><span aria-hidden="true">›</span></button></section><section class="settings-section"><h3>Workout equipment</h3><button class="settings-row" data-settings-equipment aria-haspopup="dialog"><span class="settings-row-copy"><span class="settings-row-title">Equipment & supports</span><span class="settings-row-detail">Confirm what your exercise variations need.</span></span><span aria-hidden="true">›</span></button></section><section class="settings-section"><h3>Help</h3><button class="settings-row" data-display-support aria-haspopup="dialog"><span class="settings-row-copy"><span class="settings-row-title">Report a problem</span><span class="settings-row-detail">Open a private email draft. No account needed.</span></span><span aria-hidden="true">›</span></button></section><button class="primary" data-display-done>Done</button>';
 const progressSection=dialog.querySelector('#settingsSaveStatus').closest('.settings-section');
 progressSection.classList.add('settings-progress');
 dialog.querySelector('.preferences-head').after(progressSection);
 dialog.querySelector('.appearance-options').closest('.settings-section').insertAdjacentHTML('afterend',cueSettingsMarkup());
 const footer=document.createElement('div');footer.className='settings-footer';
 footer.innerHTML='<p class="appearance-note">Preferences save on this device as you change them.</p>';
 dialog.querySelector('[data-display-done]').before(footer);
 footer.append(dialog.querySelector('[data-display-done]'));
 const content=document.createElement('div');content.className='settings-content';
 dialog.querySelector('.preferences-head').after(content);
 for(const section of dialog.querySelectorAll(':scope > .settings-section'))content.append(section);
 const close=()=>{if(dialog.open&&dialog.close)dialog.close();else dialog.dispatchEvent(new Event('close'));};
 dialog.addEventListener('close',()=>{dialog.remove();if(!document.querySelector('.app-preferences[open]'))document.body.classList.remove('preferences-open');if(opener?.isConnected)opener.focus({preventScroll:true});},{once:true});
 dialog.querySelector('.preferences-head button').addEventListener('click',close);
 dialog.querySelector('[data-display-done]').addEventListener('click',close);
 dialog.querySelector('[data-settings-equipment]').addEventListener('click',e=>openEquipmentPreferences(e.currentTarget));
 dialog.querySelector('[data-settings-backup]').addEventListener('click',e=>openProgressBackup(e.currentTarget));
 dialog.querySelector('[data-display-support]').addEventListener('click',e=>window.LadderSupport.open(e.currentTarget));
 dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
 dialog.addEventListener('click',e=>{const choice=e.target.closest('[data-appearance]');if(choice){applyAppearance(choice.dataset.appearance);return;}if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();});
 document.body.append(dialog);applyComponentSystem(dialog);applyAppearance(store.get('bwl-appearance','system'));updateSettingsStatus();document.body.classList.add('preferences-open');
 if(dialog.showModal)dialog.showModal();else dialog.setAttribute('open','');dialog.querySelector('button').focus({preventScroll:true});
}

document.querySelector('.appearance-toggle').addEventListener('click',openAppearance);
function animateAppScreen(){
 const view=document.getElementById('view');view.getAnimations?.().forEach(a=>a.cancel());
 if(!focusMotionAllowed()||!view.animate)return;
 view.animate([{opacity:.35,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],{duration:240,easing:'cubic-bezier(.22,1,.36,1)'});
}

function go(t,{restoreScroll=false}={}){const previous=tab;viewScrollPositions.set(tab,window.scrollY||0);if(t==='ladders'&&tab!=='ladders')rotateLibraryHero();workoutToolsOpen=false;document.body.classList.remove('workout-tools-open');tab=t;confirmDel=null;sheetOpen=false;hideToast();render();window.scrollTo(0,restoreScroll?(viewScrollPositions.get(t)||0):0);if(previous!==t){animateAppScreen();$('#pageAnnouncement').textContent=$('#viewTitle').textContent;}}
document.querySelector("nav").addEventListener("click",e=>{ const b=e.target.closest("button"); if(!b) return;if(b.dataset.tab===tab){window.scrollTo({top:0,behavior:motionBehavior()});return;}go(b.dataset.tab,{restoreScroll:true}); });
$("#syncWarn").addEventListener("click",()=>{ toast(storageProblems.size?'Device save failed. Keep this page open and back up progress.':"Your workouts are saved on this phone. They'll sync when the connection is back."); pushCloud(); });
function applySearch(){
  document.querySelectorAll('[data-category]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.category===exCategory)));
  const q=exQuery.trim().toLowerCase(),matches=text=>q.split(/\s+/).every(w=>text.toLowerCase().includes(w));let count=0;const groupsShown=new Set();
  document.querySelectorAll("#view [data-sr]").forEach(el=>{ const hit=(exCategory==='All'||el.dataset.g===exCategory)&&(!q||matches(el.dataset.sr)); el.hidden=!hit; if(hit){ count++; groupsShown.add(el.dataset.g); } });
  document.querySelectorAll("#view [data-grp]").forEach(el=>{ el.hidden = !groupsShown.has(el.dataset.grp); });
  document.querySelectorAll('[data-search-track]').forEach(el=>{const t=findTrack(el.dataset.searchTrack),names=q?t.steps.map(s=>s[0]).filter(matches):[];el.hidden=!names.length;el.textContent=names.length?'Matches: '+names.slice(0,2).join(' · ')+(names.length>2?' · +'+(names.length-2)+' more':''):'';});
  document.querySelectorAll('[data-step-name]').forEach(el=>el.classList.toggle('search-match',!!q&&matches(el.dataset.stepName)));
  if(q)document.querySelectorAll('.exopen .library-progression').forEach(el=>{if([...el.querySelectorAll('[data-step-name]')].some(step=>matches(step.dataset.stepName)))el.open=true;});
  const none=$("#exNone"); if(none) none.hidden = !!count;
  const status=$('#exSearchStatus');if(status){status.hidden=!q&&exCategory==='All';status.textContent=(q||exCategory!=='All')?(count?count+' '+(count===1?'ladder':'ladders')+' found':'No matching exercise ladders in this category'):'';}
}
$("#view").addEventListener("input",e=>{
  captureCustomExerciseField(e.target);
  if(e.target.id==='rName'&&editing){editing.name=e.target.value;editing.error='';e.target.removeAttribute('aria-invalid');const message=$('#routineValidation');if(message)message.textContent='';return;}
  if(e.target.id==="exSearch"){ exQuery=e.target.value; applySearch(); return; }
  if(e.target.closest('#addForm')&&document.querySelector('#addForm [aria-invalid="true"]'))validateCustomExercise();
  if(e.target.matches('[data-set-count]')){if(e.target.hasAttribute('aria-invalid'))LadderControls.fieldError(e.target,'');return;}
  if(e.target.id==="cName"){ const c=$("#cCount"); if(c) c.textContent=e.target.value.length+"/40"; return; }
  const i=e.target.closest("input[data-t]"); if(!i) return;
  const t=findTrack(i.dataset.t), lvl=sessionLevel(t), st=spec(t,lvl);
  if(hold?.tid===t.id){i.value=drafts[t.id]?.[+i.dataset.i]??String(sessionGoals(t,lvl,st)[+i.dataset.i]);toast('Finish or cancel the hold before editing its sets.');return;}
  drafts[t.id]=drafts[t.id]||sessionGoals(t,lvl,st).map(String);
  drafts[t.id][+i.dataset.i]=i.value.replace(/\D/g,"").slice(0,4);
  captureAdvancedDraft(t,+i.dataset.i);
  i.classList.toggle("hit", parseInt(i.value,10)>=+i.dataset.g);
});
function validateCustomExercise(){
  const messages=new Map(),name=$('#cName'),min=$('#cMin'),max=$('#cMax'),sets=$('#cSets');
  if(!name.value.trim())messages.set(name,'Enter a name for your exercise.');
  else if(name.value.trim().length>40)messages.set(name,'Use 40 characters or fewer.');
  for(const input of [min,max,sets]){const n=Number(input.value);if(!input.value.trim()||!Number.isInteger(n)||n<1||n>Number(input.max))messages.set(input,input===sets?'Choose a whole number from 1 to 6.':'Choose a whole number from 1 to 9,999.');}
  if(!messages.has(min)&&!messages.has(max)&&Number(max.value)<Number(min.value))messages.set(max,'Choose a goal at least as high as your starting target.');
  for(const input of [name,min,max,sets])LadderControls.fieldError(input,messages.get(input)||'');
  return !messages.size;
}
function updateTrackSets(t,n,{refresh=true}={}){
  if(n===spec(t)[1])return;
  if(hold&&hold.tid===t.id)stopTimer();
  state.prefs.sets[t.id]=n;delete drafts[t.id];delete holdNext[t.id];delete completedSets[t.id];commit();if(refresh)render();
}
$("#view").addEventListener("submit",e=>{
  if(e.target.id!=="addForm") return; e.preventDefault();
  if(!validateCustomExercise()){document.querySelector('#addForm [aria-invalid="true"]')?.focus();return;}
  const name=$("#cName").value.trim(),type=$("#cType").value;
  const min=+$("#cMin").value,max=+$("#cMax").value,sets=+$("#cSets").value;
  const id="c"+Date.now().toString(36);
  state.custom.push({id,name,sets,min,max,unit:type==="sec"?"sec":"reps"});
  customExerciseDraft=customExerciseDefaults();
  libraryPanel=null;commit(); render(); toast(`${name} added. Find it on Today.`);document.querySelector('[data-panel="custom"]')?.focus({preventScroll:true});
});
$("#view").addEventListener('click',e=>{
  if(!e.target.closest('[data-custom-discard]'))return;
  customExerciseDraft=customExerciseDefaults();render();$('#cName')?.focus({preventScroll:true});
});
function saveSetCountInput(input){
  const n=Number(input.value);
  if(!input.value||!Number.isInteger(n)||n<1||n>6){LadderControls.fieldError(input,'Choose 1–6 sets.');return;}
  const t=findTrack(input.dataset.setCount);if(!t)return;
  // Keep the field in place so typing, blur and keyboard traversal stay native.
  updateTrackSets(t,n,{refresh:false});LadderControls.fieldError(input,'');
  const ctl=input.closest('.ctl');
  ctl.querySelector('[data-act="setsDec"]').disabled=n<=1;
  ctl.querySelector('[data-act="setsInc"]').disabled=n>=6;
  document.querySelectorAll(`[data-track-prescription="${t.id}"]`).forEach(el=>el.textContent=targetText(spec(t)));
  const summary=document.querySelector(`[data-panel="settings-${t.id}"] span`);
  if(summary)summary.textContent=`${n} sets · ${focusOf(t.id)==='normal'?'Balanced priority':focusOf(t.id)==='more'?'Higher priority':'Lower priority'}`;
}
$("#view").addEventListener("keydown",e=>{
  if(e.target.id==='rName'&&e.key==='Enter'){e.preventDefault();$('#routineEditor [data-ract="save"]')?.click();return;}
  if(!e.target.matches('[data-set-count]')||!['Tab','Enter'].includes(e.key))return;
  if(e.key==='Enter')e.preventDefault();
  // Commit before native Tab chooses its next target, so disabled bounds are skipped.
  e.target.dispatchEvent(new Event('change',{bubbles:true}));
});
$("#view").addEventListener("change",e=>{
  captureCustomExerciseField(e.target);
  if(e.target.matches('[data-setup-coach]')){const key=e.target.dataset.setupCoach;setupDraft.coach={...LadderCoach.prefs(setupDraft.coach),[key]:key==='days'?Number(e.target.value):e.target.value};saveSetupDraft();return;}
  if(e.target.matches('[data-coach-goal]')){setCoachingPreference('goal',e.target.value);return;}
  if(e.target.matches('[data-coach-days]')){setCoachingPreference('days',Number(e.target.value));return;}
  const input=e.target.closest('[data-set-count]');if(input){saveSetCountInput(input);return;}
  const cb=e.target.closest("input[data-rt]"); if(!cb||!editing) return;
  editing.name=$("#rName")?.value ?? editing.name;
  cb.checked ? editing.items.add(cb.dataset.rt) : editing.items.delete(cb.dataset.rt);
  const selected=allTracks().filter(t=>editing.items.has(t.id));
  const n=$("#rCount"); if(n) n.textContent=selected.length;
  const hint=$('#routineSelectionHint');if(hint)hint.textContent=selected.some(t=>isHidden(t.id))?'Hidden exercises stay in this routine, but do not appear on Today.':'Select at least one exercise. Each uses your current step and set count.';
  editing.error='';const message=$('#routineValidation');if(message)message.textContent='';
});
$("#view").addEventListener("click",e=>{
  const sessionAction=e.target.closest("[data-session-action]");if(sessionAction){handleSessionAction(sessionAction);return;}
  const journeyAction=e.target.closest("[data-journey]");if(journeyAction){const action=journeyAction.dataset.journey;if(action==='browse'){closePlanSummary();go('ladders');return;}if(action==='all'){if(!canAdjustReadiness()&&focusRun?.items?.length){toast('Finish or save your current workout before planning another.');return;}closePlanSummary();filter='All';store.set('bwl-filter',filter);focusRun=null;persistFocus();go('today');return;}if(action==='review'){go('today');if(journeyAction.dataset.review==='goal'){planSummaryOpen=true;render();}else{workoutToolsOpen=true;workoutToolsPanel='main';render();if(journeyAction.dataset.review==='energy'&&!canAdjustReadiness())toast('Your started workout is kept. Adjust energy before the first set of your next plan.');}return;}}
  const swapButton=e.target.closest("[data-swap]");if(swapButton){if(['apply','restore'].includes(swapButton.dataset.swap))closeWorkoutTools();handleSwap(swapButton);return;}
  const readinessButton=e.target.closest("[data-readiness]");if(readinessButton){if(['apply','reset'].includes(readinessButton.dataset.readiness)||(readinessButton.dataset.readiness==='choose'&&readinessButton.dataset.kind==='ready'))closeWorkoutTools();handleReadiness(readinessButton);return;}
  const coachButton=e.target.closest("[data-coach]");if(coachButton){if(coachButton.dataset.coach==='level')closeWorkoutTools();handleCoach(coachButton);return;}
  const focusButton=e.target.closest("[data-focus]"); if(focusButton){if(focusButton.closest('#workoutTools'))closeWorkoutTools();handleFocus(focusButton);return;}
  // whole-page controls
  const u=e.target.closest("[data-ui]");
  if(u){
    const a=u.dataset.ui;
    if(a==='toolalternatives'||a==='tooladvanced'){workoutToolsPanel=a==='tooladvanced'?'advanced':'alternatives';render();const body=$('#workoutTools .workout-tools-body');if(body)body.scrollTop=0;document.querySelector(`#workoutTools [data-tool-panel="${workoutToolsPanel}"] .tool-back`)?.focus({preventScroll:true});return;}
    if(a==='toolmain'){const returnAction=u.dataset.toolReturn||'tooladvanced';workoutToolsPanel='main';render();const body=$('#workoutTools .workout-tools-body');if(body)body.scrollTop=0;document.querySelector(`#workoutTools [data-ui="${returnAction}"]`)?.focus({preventScroll:true});return;}
    if(a==='workouttools'){workoutToolsReturn='workoutToolsButton';workoutToolsOpen=true;render();return;}
    if(a==='endworkout'){openEndWorkout();return;}
    if(a==='technique'){openTechnique();return;}
    if(a==='techniqueclose'){closeTechnique();return;}
    if(a==='workouttoolsclose'){closeWorkoutTools();return;}
    if(a==='min'||a==='sheet')closeWorkoutTools();
    if(a==="min"){ if(hold){toast("Finish or cancel the running hold first.");return;} stopTimer(); hideToast(); minutes=+u.dataset.m; store.set("bwl-min",String(minutes)); showMore=false; render(); return; }
    if(a==="sheet"){ sheetOpen=true; render(); return; }
    if(a==="close"){closeFilterSheet();return;}
    if(a==="pick"){ if(hold){toast("Finish or cancel the running hold first.");return;} stopTimer(); hideToast(); filter=u.dataset.f; store.set("bwl-filter",filter); sheetOpen=false; showMore=false; render(); window.scrollTo(0,0); focusWorkoutSelectionReturn();return; }
    if(a==="routines"){ routinesOpen=true; go("ladders"); return; }
    if(a==="more"){ showMore=!showMore; render(); return; }
    if(a==="rtoggle"){ routinesOpen=!routinesOpen; render(); return; }
    if(a==="done"){ showDone=!showDone; render(); return; }
    if(a==="clearsearch"){exCategory='All';exQuery='';const input=$('#exSearch');input.value='';applySearch();input.focus();return;}
    if(a==='plansummary'){planSummaryOpen=true;closeWorkoutTools();mountPlanSummary();return;}
    if(a==='planclose'){closePlanSummary();return;}
    if(a==='category'){exCategory=u.dataset.category;document.querySelectorAll('[data-category]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.category===exCategory)));applySearch();return;}
    if(a==='libraryclose'){closeLibraryPanel();return;}
    if(a==='librarypanel'){libraryPanel=u.dataset.panel;libraryReturn=u;mountLibraryPanel();return;}
    if(a==="ex"){ const id=u.dataset.t; expandedEx.has(id)?expandedEx.delete(id):expandedEx.add(id); confirmDel=null; render();document.querySelector(`[data-ui="ex"][data-t="${id}"]`)?.focus({preventScroll:true}); return; }
    if(a==="setup"){ setupDraft=null; setupWanted=true; go("setup"); return; }
    if(a==="onext"){setupMove(setupStage+1);return;}
    if(a==="oback"){setupMove(setupStage-1);return;}
    if(a==="oedit"){setupMove(+u.dataset.step);return;}
    if(a==="onone"){setupDraft.gear.clear();setupError="";saveSetupDraft();render();document.querySelector('[data-ui="onone"]')?.focus({preventScroll:true});return;}
    if(a==="stog"){ const k=u.dataset.kind,v=u.dataset.v;if(k==="level")setupDraft.level=v;else setupDraft[k].has(v)?setupDraft[k].delete(v):setupDraft[k].add(v);setupError="";saveSetupDraft();render();document.querySelector(`[data-ui="stog"][data-kind="${k}"][data-v="${v}"]`)?.focus({preventScroll:true});return; }
    if(a==="finish"){if(setupStage!==4)return;if(!setupDraft.groups.size||!setupHasExercises()){setupStage=!setupDraft.groups.size?1:2;setupError="Choose a focus and matching equipment before continuing.";render();return;}finishSetup(false);return;}
    if(a==="skip"){if(state.prefs.setupDone||state.log.length){setupDraft=null;setupStage=0;setupError="";setupWanted=false;go("today");}else finishSetup(true);return;}
    if(a==="gotoday"){ go("today"); return; }
    if(a==="forcesetup"){ setupWanted=true; go("setup"); return; }
    if(a==="olderhistory"){const previous=historyDaysShown;historyDaysShown+=14;render();const first=document.querySelectorAll('.hist-day')[previous]?.querySelector('button');first?.focus({preventScroll:true});first?.scrollIntoView({block:'center'});return;}
    if(a==="selentry"){ const id=u.dataset.id; confirmDel = confirmDel==="e:"+id ? null : "e:"+id; render();[...document.querySelectorAll('[data-ui="selentry"]')].find(b=>b.dataset.id===id)?.focus({preventScroll:true}); return; }
    if(a==="delentry"){
      const id=u.dataset.id;
      const gone=state.log.find(x=>entryId(x)===id);
      const rows=[...document.querySelectorAll('[data-ui="selentry"]')],position=rows.findIndex(b=>b.dataset.id===id);
      state.log=state.log.filter(x=>entryId(x)!==id); state.deleted=[...new Set([...state.deleted,id])]; confirmDel=null;
      commit(); render();
      const remaining=[...document.querySelectorAll('[data-ui="selentry"]')];(remaining[Math.min(position,remaining.length-1)]||$('#progressLog>summary')||$('.progress-empty .primary'))?.focus({preventScroll:true});
      toast("Entry deleted.", gone ? ()=>{ const back=restoreEntry(gone); commit(); render(); toast("Entry restored.");[...document.querySelectorAll('[data-ui="selentry"]')].find(b=>b.dataset.id===back)?.focus({preventScroll:true}); } : null); return;
    }
  }
  const ra=e.target.closest("button[data-ract]");
  if(ra){
    const act=ra.dataset.ract;
    if(editing && $("#rName")) editing.name=$("#rName").value;
    if(act==="new"){ editing={id:null,name:"",items:new Set(),offered:new Set(allTracks().filter(t=>!isHidden(t.id)).map(t=>t.id)),original:JSON.stringify(['',[]])}; confirmDel=null; render(); window.scrollTo(0,0); $('#rName')?.focus({preventScroll:true}); return; }
    if(act==="edit"){ const r=state.routines.find(x=>x.id===ra.dataset.r); if(!r) return; editing={id:r.id,name:r.name,items:new Set(r.items),offered:new Set(allTracks().filter(t=>!isHidden(t.id)||r.items.includes(t.id)).map(t=>t.id)),original:JSON.stringify([r.name,[...r.items].sort()])}; confirmDel=null; render(); window.scrollTo(0,0); $('#rName')?.focus({preventScroll:true}); return; }
    if(!editing)return;
    if(act==='keep'){editing.cancelPending=false;render();$('#rName')?.focus({preventScroll:true});return;}
    if(act==="cancel"||act==='discard'){
      if(act==='cancel'&&JSON.stringify([editing.name,[...editing.items].sort()])!==editing.original){editing.cancelPending=true;render();$('#routineEditor [data-ract="keep"]')?.focus();return;}
      const previousId=editing.id;editing=null;confirmDel=null;routinesOpen=true;render();
      ([...document.querySelectorAll('[data-ract="edit"]')].find(b=>b.dataset.r===previousId)||$('#routinesCard [data-ract="new"]'))?.focus();return;
    }
    if(act==="save"){
      const items=allTracks().map(t=>t.id).filter(id=>editing.items.has(id));
      const name=(editing.name||"").trim();
      const validation=message=>{editing.error=message;$('#routineValidation').textContent=message;};
      if(!name){validation('Give your routine a name.');$('#rName')?.setAttribute('aria-invalid','true');$('#rName')?.focus();return;}
      if(!items.length){validation('Select at least one exercise before saving.');$('#routineEditor input[data-rt]')?.focus();return;}
      let id=editing.id;
      if(id){ const r=state.routines.find(x=>x.id===id); if(!r){validation('This routine was removed on another device. Your choices are still here. Choose Save as new routine to keep them.');ra.textContent='Save as new routine';editing.id=null;return;} r.name=name; r.items=items; }
      else { id="u"+Date.now().toString(36); state.routines.unshift({id, name, items}); }
      editing=null; filter="r:"+id; store.set("bwl-filter",filter); commit(); go("today"); toast(`Showing ${name}.`); return;
    }
    if(act==="delete"){
      const key="r:"+editing.id;
      if(confirmDel!==key){ confirmDel=key; render();document.querySelector('[data-ract="delete"]')?.focus({preventScroll:true});return; }
      state.routines=state.routines.filter(x=>x.id!==editing.id); if(filter===key) filter="All";
      editing=null; confirmDel=null; commit(); routinesOpen=true;render();$('#routinesCard [data-ract="new"]')?.focus();toast("Routine deleted."); return;
    }
  }
  const b=e.target.closest("button[data-act]"); if(!b) return;
  const t=findTrack(b.dataset.t); if(!t) return;
  const lvl=sessionLevel(t), st=spec(t,lvl), act=b.dataset.act;
  if(focusRun?.phase==='paused'&&['save','rest','hold','open','complete','inc','dec'].includes(act)){toast('Resume your paused workout first.');return;}
  if(['up','down','set'].includes(act)){const level=act==='set'?+b.dataset.l:act==='up'?lvl+1:lvl-1;if(!equipmentReady(t,level))return;}
  if(['open','save','hold','rest','complete','inc','dec'].includes(act)&&focusRun?.items.some(x=>x.id===t.id&&(x.omitted||x.skipped))){toast('This exercise is closed for today. Use Add something else after finishing.');return;}
  if(act==='save'||act==='up'||act==='down'||(act==='open'&&focusRun?.items.some(x=>x.id===t.id&&!x.entry)))closeWorkoutTools();
  if(hold?.focus && ["save","rest","hold","open","complete"].includes(act)){toast("Finish or cancel the running hold first.");return;}
  if(focusRun?.phase==="rest" && ["hold","rest"].includes(act)){toast("Skip the current rest before starting another timer.");return;}
  if(act!=="del") confirmDel=null;
  if(act==="complete"){
    if(hold && hold.tid===t.id){ toast("Finish or cancel the running hold first."); return; }
    const i=+b.dataset.i; const checked=completedSets[t.id]||(completedSets[t.id]=new Set());
    if(checked.has(i)) checked.delete(i); else checked.add(i);
    captureAdvancedDraft(t,i);
    render(); document.querySelector(`[data-act="complete"][data-t="${t.id}"][data-i="${i}"]`)?.focus({preventScroll:true}); return;
  }
  if(act==="inc"||act==="dec"){
    if(hold?.tid===t.id){toast('Finish or cancel the hold before editing its sets.');return;}
    const g=sessionGoals(t,lvl,st); drafts[t.id]=drafts[t.id]||g.map(String);
    const i=+b.dataset.i;
    drafts[t.id][i]=String(Math.min(9999,Math.max(0,(parseInt(drafts[t.id][i],10)||0)+(act==="inc"?stepInc(st):-stepInc(st)))));
    captureAdvancedDraft(t,i);
    const inp=document.getElementById(`in-${t.id}-${i}`); inp.value=drafts[t.id][i]; inp.classList.toggle("hit",+inp.value>=g[i]); return; }
  if(act==="open"){if(focusRun?.phase==='paused'){toast('Resume your paused workout first.');return;} const n=focusRun?.items.findIndex(x=>x.id===t.id&&sessionPending(x)); if(n>=0&&!hold){stopTimer();focusRun.at=n;focusRun.phase="work";persistFocus();} opened.clear(); opened.add(t.id); render(); const c=document.getElementById("card-"+t.id); c?.scrollIntoView?.({block:"nearest",behavior:motionBehavior()}); c?.querySelector(".step-name")?.focus({preventScroll:true}); return; }
  if(act==="close"){ opened.delete(t.id); delete drafts[t.id]; delete holdNext[t.id]; delete completedSets[t.id]; if(hold&&hold.tid===t.id) stopTimer(); render(); document.querySelector(`.mini[data-t="${t.id}"]`)?.focus({preventScroll:true}); return; }
  if(act==="rest"){ if(hold){ toast("Stop or cancel the hold first."); return; } startRest(restOf(t,st)); }
  if(act==="hold"){ if(hold){ toast("Finish the current hold first."); return; } startHold(t); }
  if(act==="save") saveSets(t);
  if(act==="up"){ setLevel(t.id,lvl+1); toast(`New step: ${t.steps[lvl+1][0]}`); }
  if(act==="down"){ setLevel(t.id,lvl-1); toast(`Moved to ${t.steps[lvl-1][0]}. Build up from here.`); }
  if(act==="set"){
    const selected=+b.dataset.l;setLevel(t.id,selected);
    const row=document.querySelector(`[data-ui="ex"][data-t="${t.id}"]`),step=row?.closest('.exopen')?.querySelector('.ladder li.cur .t>b');
    if(step){step.tabIndex=-1;step.focus({preventScroll:true});}else row?.focus({preventScroll:true});
    const message=`Starting at ${t.steps[selected][0]}`;toast(message);$('#focusAnnouncement').textContent=message;
  }
  if(act==="focus"){ const selected=b.dataset.f;state.prefs.focus[t.id]=selected;commit();render();document.querySelector(`[data-act="focus"][data-t="${t.id}"][data-f="${selected}"]`)?.focus({preventScroll:true}); }
  if(act==="setsInc"||act==="setsDec"){const n=Math.min(6,Math.max(1,st[1]+(act==="setsInc"?1:-1)));updateTrackSets(t,n);(document.querySelector(`[data-act="${act}"][data-t="${t.id}"]:not(:disabled)`)||document.getElementById(`sets-${t.id}`))?.focus({preventScroll:true});}
  if(act==="hide"||act==="show"){
    const hidden=act==='hide',remaining=[...document.querySelectorAll('#librarySheet [data-act="show"]')],position=remaining.indexOf(b);
    if(hidden){state.prefs.hidden[t.id]=true;expandedEx.delete(t.id);libraryPanel=null;}else delete state.prefs.hidden[t.id];
    commit();render();
    const next=[...document.querySelectorAll('#librarySheet [data-act="show"]')];
    (hidden?document.querySelector('[data-panel="hidden"]'):next[Math.min(position,next.length-1)]||document.querySelector(`[data-ui="ex"][data-t="${t.id}"]`))?.focus({preventScroll:true});
    hideToast();LadderControls.toast(hidden?`${t.name} hidden from Today.`:`${t.name} is back on Today.`,{actionLabel:'Undo',action:()=>{
      if(!findTrack(t.id)||isHidden(t.id)!==hidden){toast('This exercise has changed since that action.');return;}
      if(hidden)delete state.prefs.hidden[t.id];else state.prefs.hidden[t.id]=true;
      libraryPanel=null;commit();render();
      (document.querySelector(`[data-ui="ex"][data-t="${t.id}"]`)||document.querySelector('[data-panel="hidden"]'))?.focus({preventScroll:true});
      toast(hidden?`${t.name} restored.`:`${t.name} hidden again.`);
    }});
  }
  if(act==="del"){
    if(confirmDel!==t.id){ confirmDel=t.id;render();document.querySelector(`[data-act="del"][data-t="${t.id}"]`)?.focus({preventScroll:true});return; }
    state.custom=state.custom.filter(c=>c.id!==t.id); state.routines.forEach(r=>r.items=r.items.filter(id=>id!==t.id)); delete state.prefs.focus[t.id]; delete state.prefs.sets[t.id]; confirmDel=null;
    libraryPanel=null;commit();render();document.querySelector('[data-panel="custom"]')?.focus({preventScroll:true});toast(`${t.name} deleted.`);
  }
});
// Native workout-selection dialog dispatches cancel for Escape.
