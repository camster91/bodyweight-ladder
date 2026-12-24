function openTechnique(){
 const x=focusItem(),t=x&&findTrack(x.id);if(!t)return;
 closeWorkoutTools();closeTechnique(false);
 const st=sessionSpec(t),d=document.createElement('dialog');
 d.id='techniqueSheet';d.className='workout-tools technique-sheet';d.setAttribute('aria-labelledby','techniqueTitle');
 d.innerHTML=`<div class="workout-tools-head"><div><p class="technique-kicker">Technique</p><h2 id="techniqueTitle" tabindex="-1">${esc(st[0])}</h2></div><button data-ui="techniqueclose" aria-label="Close technique guide" autofocus>×</button></div><div class="workout-tools-body">${techniqueContent(t,sessionLevel(t),st)}</div>`;
 if(hold?.focus){const notice=document.createElement('p');notice.className='cue hold-guide-notice';notice.setAttribute('role','status');notice.textContent='The hold timer keeps running while this guide is open. Close the guide to finish or cancel the hold.';d.querySelector('.workout-tools-body').prepend(notice);}
 d.addEventListener('cancel',e=>{e.preventDefault();closeTechnique();});
 d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeTechnique();});
 d.addEventListener('keydown',e=>{
   if(e.key!=='Tab')return;const controls=[...d.querySelectorAll('button,a,summary')].filter(el=>el.getClientRects().length),first=controls[0],last=controls.at(-1);
   if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
   else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
 });
 $('.focus-shell').append(d);applyComponentSystem(d);document.body.classList.add('technique-open');
 if(typeof d.showModal==='function')d.showModal();else d.setAttribute('open','');
 d.querySelector('#techniqueTitle').focus({preventScroll:true});
}
function workoutSettingsAreDeferred(){
 return !!focusRun&&(focusRun.phase==='finished'||!!hold?.focus||['rest','paused'].includes(focusRun.phase)||focusRun.items.some(x=>x&&(x.skipped||x.entry||x.values?.length||x.restartAfter||sessionHasDraft(x))));
}
function mountWorkoutTools(previous={}){
 const shell=$('.focus-shell');if(!shell)return;
 const button=document.createElement('button');button.id='workoutToolsButton';button.type='button';button.className='workout-tools-button';button.dataset.ui='workouttools';button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls','workoutTools');button.setAttribute('aria-expanded',String(workoutToolsOpen));
 button.setAttribute('aria-label','Workout options');button.innerHTML='<span>Options</span><span class="workout-menu-mark" aria-hidden="true">···</span>';
 const settings=$('.focus-edit'),quick=document.createElement('div');quick.className='workout-quick-controls';quick.setAttribute('role','group');quick.setAttribute('aria-label','Workout controls');quick.innerHTML=workoutPauseMarkup();quick.append(button);shell.querySelector('.focus-meta')?.append(quick);
 const dialog=document.createElement('dialog');dialog.id='workoutTools';dialog.className='workout-tools';dialog.setAttribute('aria-labelledby','workoutToolsTitle');
 dialog.innerHTML='<div class="workout-tools-head"><h2 id="workoutToolsTitle">Workout options</h2><button data-ui="workouttoolsclose" aria-label="Close workout options" autofocus>×</button></div><div class="workout-tools-body"></div>';
 const body=dialog.querySelector('.workout-tools-body');
 body.insertAdjacentHTML('afterbegin',workoutActionsMarkup()+cueMuteMarkup());
 if(workoutSettingsAreDeferred()){shell.querySelector(':scope>.plan-summary')?.remove();body.insertAdjacentHTML('beforeend','<button type="button" class="tool-action" data-ui="plansummary" aria-haspopup="dialog"><span>Your plan & goals</span><span aria-hidden="true">→</span></button>');}
 // Move existing controls so their data, event handlers, and IDs have a single owner.
 for(const el of [$('.readiness-check'),settings,$('.focus-stage .coach-inline'),$('.focus-stage .focus-technique'),$('.focus-stage .swap-picker'),$('.focus-stage .swap-applied'),$('.workout-secondary')])if(el)body.append(el);
 if(settings){settings.querySelector('summary').textContent='Time & workout settings';settings.querySelectorAll('[data-ui="min"]').forEach(b=>{b.textContent=+b.dataset.m?b.dataset.m+' min':'No time limit';if(!+b.dataset.m)b.setAttribute('aria-label','No time limit');});}
 // Common controls are sections and direct actions, not nested accordions.
 const reveal=(details,title)=>{if(!details)return;const section=document.createElement('section');section.className=details.className+' tool-section';const heading=document.createElement('h3');heading.className='tool-heading';heading.textContent=title;section.append(heading);for(const child of [...details.children])if(child.tagName!=='SUMMARY')section.append(child);details.replaceWith(section);return section;};
 reveal(body.querySelector('.readiness-check'),'How are you feeling?');
 const deferred=workoutSettingsAreDeferred(),lengthSection=reveal(settings,deferred?'Next workout':'Workout length');if(lengthSection){const group=lengthSection.querySelector('.mins');if(group)group.setAttribute('aria-label',deferred?'Time for your next workout':'Time for this workout');const note=document.createElement('p');note.className='cue';note.textContent=deferred?'Your current workout keeps its saved exercises and targets.':'Choose your time before the first set. Later changes apply to your next workout.';lengthSection.append(note);}
 reveal(body.querySelector('.focus-workout'),'Your workout');
 const technique=body.querySelector('.focus-technique');if(technique){const action=document.createElement('button');action.className='focus-technique tool-action';action.dataset.ui='technique';action.setAttribute('aria-haspopup','dialog');action.setAttribute('aria-controls','techniqueSheet');action.innerHTML='<span>How to do this exercise</span><span aria-hidden="true">→</span>';technique.replaceWith(action);}
 const alternatives=body.querySelector('.swap-picker');
 if(alternatives){
  const section=reveal(alternatives,'Choose an alternative');
  const action=document.createElement('button');action.className='tool-action';action.dataset.ui='toolalternatives';action.innerHTML='<span>Change this exercise</span><span aria-hidden="true">→</span>';section.before(action);
  const back=document.createElement('button');back.className='tool-back';back.dataset.ui='toolmain';back.dataset.toolReturn='toolalternatives';back.textContent='← Back to options';section.prepend(back);
  section.dataset.toolPanel='alternatives';section.id='workoutAlternatives';action.setAttribute('aria-controls',section.id);action.setAttribute('aria-expanded',String(workoutToolsPanel==='alternatives'));
 }
 // Keep the workout queue close to the common actions; editing and extra moves share one secondary page.
 const secondary=body.querySelector('.workout-secondary');
 if(secondary){
  const advanced=document.createElement('section');advanced.className='tool-section';advanced.dataset.toolPanel='advanced';advanced.id='workoutAdvanced';
  const back=document.createElement('button');back.className='tool-back';back.dataset.ui='toolmain';back.dataset.toolReturn='tooladvanced';back.textContent='← Back to options';advanced.append(back);
  const editor=secondary.querySelector('.focus-advanced');if(editor)advanced.append(editor);
  for(const child of [...secondary.children])if(!child.classList.contains('focus-workout'))advanced.append(child);
  if(advanced.children.length>1){
   const action=document.createElement('button');action.className='tool-action';action.dataset.ui='tooladvanced';action.setAttribute('aria-controls',advanced.id);action.setAttribute('aria-expanded',String(workoutToolsPanel==='advanced'));action.innerHTML='<span>More workout options</span><span aria-hidden="true">→</span>';
   secondary.after(action,advanced);
  }
 }
 const rest=shell.querySelector('.focus-stage[data-phase="rest"] .focus-rest');if(rest){const quick=document.createElement('div');quick.className='rest-quick-actions';quick.setAttribute('role','group');quick.setAttribute('aria-label','Rest controls');for(const b of [...rest.querySelectorAll('[data-focus="subtract"],[data-focus="add"],[data-focus="undo"]')])quick.append(b);rest.append(quick);}
 const restControls=[...shell.querySelectorAll('.focus-actions [data-focus="another"]')];
 if(restControls.length){const controls=document.createElement('div');controls.className='workout-tool-actions';restControls.forEach(el=>controls.append(el));body.prepend(controls);}
 const returning=shell.querySelector(':scope>.focus-next');if(returning)body.prepend(returning);
 const feedback=shell.querySelector('.effort-check');
 if(feedback&&focusRun?.phase==='finished'){
  const stage=shell.querySelector('.focus-stage'),content=document.createElement('div');content.className='completion-body';
  const finished=stage.querySelector('.focus-finish'),title=finished.querySelector('.finish-title');finished.before(content);if(title)content.before(title);content.append(finished,feedback);
 }else if(feedback){body.append(feedback);}
 const counts={};for(const d of body.querySelectorAll('details')){const name=d.id||d.classList[0]||'details';counts[name]=(counts[name]||0)+1;d.dataset.toolKey=name+':'+counts[name];if(previous.open?.includes(d.dataset.toolKey))d.open=true;}
 // Moving up a step is the point of a ladder, so the offer stays on the workout screen, not inside Options.
 const stepUp=body.querySelector('[data-coach="level"]'),setPath=shell.querySelector('.focus-stage .focus-set-path');
 if(stepUp&&setPath){const offer=document.createElement('div');offer.className='step-offer';offer.setAttribute('role','group');offer.setAttribute('aria-label','Ready for the next step');offer.innerHTML='<p>You’re ready for the next step.</p>';offer.append(stepUp);setPath.before(offer);}
 dialog.addEventListener('cancel',e=>{e.preventDefault();closeWorkoutTools();});
 dialog.addEventListener('keydown',e=>{
  if(e.key!=='Tab')return;
  const controls=[...dialog.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex="0"]')].filter(el=>el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden');
  const first=controls[0],last=controls.at(-1);if(!first)return;
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
 });
 dialog.addEventListener('close',()=>{workoutToolsOpen=false;document.body.classList.remove('workout-tools-open');button.setAttribute('aria-expanded','false');});
 dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeWorkoutTools();});
 const storage=document.createElement('p');storage.className='workout-storage';storage.textContent=$('#saveNote')?.textContent||'';body.append(storage);
 // Apply the subpage after every control has been moved into its final position.
 const activePanel=workoutToolsPanel!=='main'?body.querySelector(`[data-tool-panel="${workoutToolsPanel}"]`):null;
 if(!activePanel)workoutToolsPanel='main';
 for(const child of [...body.children])child.hidden=activePanel?child!==activePanel:!!child.dataset.toolPanel;
 if(activePanel){const alternatives=workoutToolsPanel==='alternatives';dialog.querySelector('#workoutToolsTitle').textContent=alternatives?'Change exercise':'More workout options';dialog.querySelector('[data-ui="workouttoolsclose"]').setAttribute('aria-label',alternatives?'Close exercise alternatives':'Close more workout options');}
 body.querySelectorAll('button').forEach(control=>control.type='button');
 body.querySelectorAll('[data-focus="choose"]').forEach(control=>{const name=control.closest('.focus-ex-row')?.querySelector('span')?.firstChild?.textContent?.trim();if(name)control.setAttribute('aria-label','Start '+name);});
 if(hold){
  const locked=body.querySelectorAll('[data-ui="min"],[data-ui="sheet"],[data-ui="endworkout"],[data-focus="choose"],[data-focus="another"],[data-coach="level"]');
  if(locked.length){const note=document.createElement('p');note.id='workoutControlsLocked';note.className='cue';note.textContent='Finish or cancel your current hold to change the workout.';body.prepend(note);locked.forEach(control=>{control.disabled=true;control.setAttribute('aria-describedby',note.id);});}
 }
 shell.append(dialog);document.body.classList.toggle('workout-tools-open',workoutToolsOpen);
 if(workoutToolsOpen){if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');body.scrollTop=previous.scroll||0;}
}

function focusView(plan,top,more,recent){
  const r=ensureFocus(plan),x=focusItem(),t=x&&findTrack(x.id),st=t&&sessionSpec(t),timed=st&&isSec(st[4]);
  const sessionMinutes=Math.ceil(r.items.filter(item=>!item.omitted&&!item.skipped).reduce((sum,item)=>sum+plannedMinutes(item),0));
  const runningHold=hold?.focus&&hold.tid===x?.id;
  document.body.classList.toggle('focus-timing',r.phase==='rest'||!!runningHold);
  const saved=r.items.filter(x=>x.entry).length;
  let html=`<div class="focus-shell"><div class="focus-meta"><span>${r.phase==='finished'?sessionTotals(r).exercises+' exercises · '+sessionTotals(r).sets+' sets saved':`${r.phase==='finished'||!r.items.length?r.items.length+' '+(r.items.length===1?'exercise':'exercises'):'Exercise '+(r.at+1)+' of '+r.items.length}${sessionMinutes&&r.readiness?.kind!=='short'?' · '+sessionMinutes+' min':''}${r.readiness?.kind==='low'?' · Lighter day':r.readiness?.kind==='short'?' · Short workout':''}${saved?' · '+saved+' saved':''}`}</span><details class="focus-edit"><summary>${r.readiness?.kind==='short'?'Short workout':sessionMinutes?sessionMinutes+' min':'All moves'} · Edit workout</summary>${top}</details></div>`;
  if(r.phase==='paused')return html+sessionPausedView()+'</div>'+sheet();
  html+=readinessView()+coachingView();
  const away=state.log.length?Math.floor((Date.now()-index().newest)/DAY):0;
  if(away>=7)html+=`<p class="focus-next">Welcome back. Targets repeat your last results within the exercise range, so ease back in.</p>`;
  if(!t){return html+`<section class="focus-stage"><div class="focus-rest"><h2>No automatic workout yet.</h2>${planningExplanationView(r.coaching)}<button data-equipment-open>Check equipment</button></div></section></div>`+sheet();}
  const confirmingZero=confirmZero===t.id&&x.value===0&&x.values.length===st[1]-1&&x.values.every(v=>v===0);
  const stageKey=[r.phase,r.at,x.values.length,runningHold?'hold-'+hold.side:'work'].join(':');
  html+=`<section class="focus-stage" data-stage="${stageKey}" data-phase="${r.phase}" data-running-hold="${!!runningHold}" aria-label="Current set"><p class="focus-saved" id="focusSaved" aria-hidden="true">${focusNotice&&focusNotice.until>Date.now()?esc(focusNotice.text)+' ✓':''}</p>`;
  if(r.phase==='finished'){const totals=sessionTotals(r);html+=`<div class="focus-rest focus-finish">${r.endStatus==='partial'?'<span class="finish-partial-mark" aria-hidden="true">—</span>':'<span class="finish-mark" aria-hidden="true"><span class="finish-check-short"></span><span class="finish-check-long"></span></span>'}<h2 class="finish-title">${r.endStatus==='partial'?'Finished for today.':'Workout complete.'}</h2><p class="brand-finish-note">You made time for you.</p><p class="focus-next finish-totals">${totals.exercises} ${totals.exercises===1?'exercise':'exercises'} · ${totals.sets} ${totals.sets===1?'set':'sets'} saved${totals.skipped?' · '+totals.skipped+' skipped':''}</p>${focusUndo?'<button class="focus-link" data-focus="undo">Undo last set</button>':''}</div>${focusFeedback()}<div class="focus-actions"><button class="primary" id="focusPrimary" data-focus="progress">Done for today</button><button data-session-extra="open">Add something else</button><button class="focus-link" data-focus="another">Plan another workout</button></div>`;}
  else if(r.phase==='rest')html+=`<div class="focus-rest"><p class="focus-eyebrow">Rest · Take a breather.</p><div class="focus-ring"><svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><circle cx="50" cy="50" r="46"/><circle class="focus-arc" id="focusArc" cx="50" cy="50" r="46" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${focusRestOffset()}"/></svg><div class="focus-clock" id="focusClock" aria-label="Rest time remaining">${focusTime(Math.max(0,Math.ceil((r.restEnd-Date.now())/1000)))}</div></div>${restPreviewMarkup(t,x,st)}<button class="focus-link" data-focus="subtract" aria-label="Subtract 30 seconds from rest">−30s</button><button class="focus-link" data-focus="add" aria-label="Add 30 seconds to rest">+30s</button>${focusUndo?'<button class="focus-link" data-focus="undo">Undo last set</button>':''}</div>${focusFeedback()}<div class="focus-actions"><button class="primary" id="focusPrimary" data-focus="skip">Skip rest</button></div>`;
  else if(runningHold)html+=`<div class="focus-rest hold-running"><div class="hold-context">${exerciseThumbnail(t,sessionLevel(t))}<div><p class="focus-eyebrow">Set ${x.values.length+1} of ${st[1]}${hold.sides>1?' · Side '+hold.side:''}</p><h2>${esc(st[0])}</h2><button class="focus-howto" id="focusHowTo" data-ui="technique" aria-haspopup="dialog" aria-controls="techniqueSheet" aria-label="How to do ${esc(st[0])}">How to</button></div></div><div class="focus-clock" id="focusClock" aria-label="Hold elapsed time">${Date.now()<hold.start?'Get ready':Math.floor((Date.now()-hold.start)/1000)+'s'}</div><p class="focus-next">Hold for ${hold.goal} seconds${hold.sides>1?' per side':''}</p><p class="hold-form-cue">${esc(st[5])}</p></div><div class="focus-actions"><button class="primary" id="focusPrimary" data-focus="finish" ${Date.now()<hold.start?'disabled':''}>${hold.sides>1&&hold.side===1?'Next side':'Finish hold'}</button><button class="focus-link" data-focus="cancel">Cancel hold</button></div>`;
  else if(validAdvancedDraft(x)&&sessionRecordedCount(x)===st[1])html+=`<div class="focus-rest"><p class="focus-eyebrow">${esc(st[0])}</p><h2>Sets ready to save.</h2><p>${st[1]} ${st[1]===1?'set':'sets'} marked done. Review your numbers or save this exercise to Progress.</p></div><div class="focus-actions"><button class="primary" id="focusPrimary" data-act="save" data-t="${t.id}">Save exercise</button><button class="focus-link" data-focus="reviewadvanced">Review sets</button></div>`;
  else html+=`<div class="focus-exercise"><div class="focus-exercise-art">${exerciseThumbnail(t,sessionLevel(t),false)}</div><div class="focus-exercise-copy"><p class="focus-eyebrow">Set ${x.values.length+1} of ${st[1]}</p><h2>${esc(st[0])}</h2><p class="focus-target">${x.mode==='light'?`Lighter goal: ${x.goals[x.values.length]} ${timed?'seconds':'reps'}`:`Aim for ${st[2]}–${st[3]} ${timed?'seconds':'reps'}`}${st[4].includes('each')?' each side':''}</p><button class="focus-howto" id="focusHowTo" data-ui="technique" aria-haspopup="dialog" aria-controls="techniqueSheet" aria-label="How to do ${esc(st[0])}">How to <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.5"/><path d="M10 9v5M10 6v.1"/></svg></button></div></div>${!x.values.length?exerciseSetupMarkup(st)+workCoach(t,x):''}<div class="focus-set-path" aria-hidden="true">${Array.from({length:st[1]},(_,i)=>`<span class="${i<x.values.length||(validAdvancedDraft(x)&&x.advancedDraft.done.includes(i))?'done':i===x.values.length?'current':''}"></span>`).join('')}</div><div class="focus-counter"><button class="focus-stepper" data-focus="minus" aria-label="Decrease ${timed?'seconds':'reps'}">−</button><div class="focus-dial"><div class="focus-number" id="focusValue" role="status" aria-live="polite">${focusValue()}</div><div class="focus-unit">${timed?'Hold duration · seconds':'Reps to record'}${st[4].includes('each')?' each side':''}</div></div><button class="focus-stepper" data-focus="plus" aria-label="Increase ${timed?'seconds':'reps'}">+</button></div><details class="focus-technique"><summary>View technique</summary>${techniqueContent(t,sessionLevel(t),st)}</details>${swapView()}${confirmingZero?'<p class="cue focus-zero-confirm">All sets are 0. Confirm to record this exercise with zero values, or adjust the number.</p>':''}<div class="focus-actions"><button class="primary" id="focusPrimary" data-focus="${timed&&!confirmingZero?'hold':'complete'}">${confirmingZero?(timed?'Confirm zero-second set':'Confirm zero-rep set'):timed?'Start '+esc(st[0]):'Complete set'}</button></div>`;
  html+='</section>';
  html+='<div class="workout-secondary">';
  html+=`<details class="focus-workout"><summary>Your workout · ${r.items.length} ${r.items.length===1?'exercise':'exercises'}</summary><div class="session-queue">${r.items.map((a,i)=>{const tr=findTrack(a.id);return `<div class="focus-ex-row"><span>${esc(sessionSpec(tr)[0])}<small>${a.omitted?'Finished early':a.skipped?'Skipped':a.entry?'Saved':sessionRecordedCount(a)+' of '+a.goals.length+' sets complete'+(sessionHasDraft(a)?' · Draft saved':'')}</small></span>${!a.entry&&!a.skipped&&!a.omitted?(i===r.at?'<span class="status-chip" aria-current="step">Current</span>':`<button class="focus-link" data-focus="choose" data-i="${i}">Start</button>`):''}</div>`;}).join('')}</div><details class="focus-advanced"><summary>Edit all sets</summary><p class="cue">Correct any set, or save an exercise early. Only entered or marked sets are saved; untouched targets are not recorded.</p><div class="session-workspace"><div class="session-main">${fullCard(t,true)}</div><aside class="session-queue">${r.items.filter(a=>a.id!==t.id&&sessionPending(a)).map(a=>miniRow(findTrack(a.id),'plan')).join('')}</aside></div></details></details>`;
  if(more.length)html+=`<button class="fold" data-ui="more" aria-expanded="${showMore}">More exercises <span>${more.length}</span></button>${showMore?'<p class="label">Try something new</p>'+more.map(t=>opened.has(t.id)?fullCard(t,false):miniRow(t,'plan')).join(''):''}`;
  if(recent.length)html+=`<button class="fold" data-ui="done" aria-expanded="${showDone}">Recently saved <span>${recent.length}</span></button>${showDone?recent.map(t=>opened.has(t.id)?fullCard(t,false):miniRow(t,'done')).join(''):''}`;
  return html+'</div></div>'+sheet();
}
function resumeFocus({background=false}={}){const next=focusItem(),changed=focusRun?.restFrom&&focusRun.restFrom!==next?.id;primeAudio();workoutCue(changed?'exercise':'rest');announceTimer('Rest finished. '+(next?sessionSpec(findTrack(next.id))[0]+' is ready.':'Next set is ready.'));stopTimer();focusRun.phase='work';focusRun.restEnd=0;persistFocus();if(background)softRender();else{render();$('#focusPrimary')?.focus({preventScroll:true});}}
function completeFocus(value=focusValue()){
  const x=focusItem();if(!x||focusRun.phase!=='work'||x.entry)return;
  if(hold){toast('Finish or cancel the running hold first.');return;}
  const t=findTrack(x.id),st=sessionSpec(t),before=JSON.parse(JSON.stringify(focusRun));
  // Preserve an explicitly measured hold without turning an untouched target
  // into an edit when Undo restores the first set.
  if(value!==focusValue())before.items[before.at].value=value;
  let vals;
  if(validAdvancedDraft(x)){
    const i=x.values.length;if(i>=st[1])return;
    drafts[t.id][i]=String(value);completedSets[t.id].add(i);captureAdvancedDraft(t,i,{persist:false});vals=x.values.slice();
  }else vals=[...x.values,value];
  let entry=null;
  if(vals.length===st[1]){
    drafts[t.id]=vals.map(String);entry=saveSets(t,{focus:true});if(!entry){focusRun=before;if(validAdvancedDraft(focusItem()))rehydrateAdvancedDraft(focusItem());persistFocus();render();$('#focusPrimary')?.focus({preventScroll:true});return;}x.entry=entryId(entry);
  }
  x.values=vals;delete x.value;focusUndo={before,entry};
  if(!entry){if(validAdvancedDraft(x))rehydrateAdvancedDraft(x);else{drafts[t.id]=x.goals.map((v,i)=>String(x.values[i]??v));completedSets[t.id]=new Set(x.values.map((_,i)=>i));}}
  if(entry){const next=focusRun.items.findIndex(sessionPending);if(next<0){focusRun.phase='finished';focusRun.endStatus=sessionTotals(focusRun).completed===focusRun.items.length?'completed':'partial';}else focusRun.at=next;}
  if(entry)showFocusSaved(st[0]);else clearFocusNotice();
  if(focusRun.phase!=='finished'){focusRun.restFrom=t.id;focusRun.phase='rest';focusRun.restDuration=restOf(t,st);focusRun.restEnd=Date.now()+focusRun.restDuration*1000;startRest(focusRun.restDuration,focusRun.restEnd);}
  persistFocus();pulseFocusCompletion();render();$('#focusPrimary')?.focus({preventScroll:true});
  // The rest/completion screen already confirms the action and keeps Undo available.
  hideToast();
}
function undoFocus(){
  if(!focusUndo)return;$('#focusEffects').replaceChildren();clearFocusNotice();stopTimer();const u=focusUndo;focusUndo=null;
  if(u.entry){state.log=state.log.filter(e=>entryId(e)!==entryId(u.entry));state.deleted=[...new Set([...state.deleted,entryId(u.entry)])];commit();}
  focusRun=u.before;focusRun.phase='work';focusRun.restEnd=0;delete drafts[focusItem().id];delete completedSets[focusItem().id];persistFocus();hideToast();render();$('#focusPrimary')?.focus({preventScroll:true});
}
function beginFocusHold(t){
 const x=focusItem();if(hold||!x||x.id!==t.id||focusRun.phase!=='work')return;
 holdNext[t.id]=x.values.length;startHold(t);hold.focus=true;hold.goal=focusValue();
 announceTimer('Get ready for '+sessionSpec(t)[0]+'. You have 10 seconds to get into position. Hold for '+hold.goal+' seconds.');
 render();$('[data-focus="cancel"]')?.focus({preventScroll:true});
}
function openHoldPreparation(t){
 if($('#holdPreparation'))return;
 const item=focusItem(),session=focusRun,key=item.key,st=sessionSpec(t),opener=$('#focusPrimary');
 const d=document.createElement('dialog');d.id='holdPreparation';d.className='workout-tools hold-preparation';d.setAttribute('aria-labelledby','holdPreparationTitle');
 d.innerHTML=`<div class="workout-tools-head"><h2 id="holdPreparationTitle">Get ready for ${esc(st[0])}</h2><button type="button" data-hold-prep-back aria-label="Close exercise preparation">×</button></div><div class="workout-tools-body">${exerciseThumbnail(t,sessionLevel(t))}<p class="hold-preparation-goal">${focusValue()} seconds${st[4].includes('each')?' each side':''} · ${st[1]} sets</p><p>${esc(st[5])}</p><p id="holdPreparationMessage" role="status">Take your time to review the movement. When you tap “I’m ready”, you’ll have 10 seconds to get into position.</p><div class="hold-preparation-actions"><button type="button" class="primary" data-hold-prep-ready>I’m ready — start ${esc(st[0])}</button><button type="button" data-hold-prep-back>Back to exercise</button></div></div>`;
 let starting=false;
 const close=()=>d.close();
 d.querySelectorAll('[data-hold-prep-back]').forEach(b=>b.addEventListener('click',close));
 d.querySelector('[data-hold-prep-ready]').addEventListener('click',()=>{
  if(hold||focusRun!==session||focusItem()!==item||!findTrack(t.id)||focusItem().key!==key||focusRun.phase!=='work'){$('#holdPreparationMessage').textContent='The workout changed. Go back and review the exercise again.';return;}
  starting=true;close();beginFocusHold(t);
 });
 d.addEventListener('cancel',e=>{e.preventDefault();close();});
 d.addEventListener('close',()=>{d.remove();document.body.classList.remove('hold-preparation-open');if(!starting&&opener?.isConnected)opener.focus({preventScroll:true});},{once:true});
 document.body.append(d);applyComponentSystem(d);document.body.classList.add('hold-preparation-open');d.showModal();d.querySelector('[data-hold-prep-back]').focus({preventScroll:true});
}
function handleFocus(b){
  const a=b.dataset.focus,x=focusItem(),t=x&&findTrack(x.id);
  if(a==='progress'){go('history');return;}
  if(focusRun?.phase==='paused'){toast('Resume your paused workout first.');return;}
  if(a==='another'){stopTimer();focusRun=null;focusUndo=null;persistFocus();render();return;}
  if(a==='reviewadvanced'){workoutToolsPanel='advanced';workoutToolsOpen=true;render();const editor=$('#workoutTools .focus-advanced');if(editor)editor.open=true;$('#workoutTools .session-main .step-name')?.focus({preventScroll:true});return;}
  if(a==='undo'){undoFocus();return;}
  if(a==='skip'){resumeFocus();return;}
  if(a==='subtract'){adjustRest(-30);return;}
  if(a==='add'){addFocusRest();return;}
  if(a==='choose'){if(focusRun?.phase==='paused'){toast('Resume your paused workout first.');return;}if(hold){toast('Finish or cancel the running hold first.');return;}const changed=focusRun.at!==+b.dataset.i;stopTimer();focusRun.at=+b.dataset.i;focusRun.phase='work';if(changed){primeAudio();workoutCue('exercise');}persistFocus();render();return;}
  if(!t)return;
  if(a==='plus'||a==='minus'){const previous=focusValue();x.value=Math.min(9999,Math.max(0,previous+(a==='plus'?1:-1)*stepInc(sessionSpec(t))));persistFocus();rollFocusNumber(previous,x.value);return;}
  if(a==='complete'){completeFocus();return;}
  if(a==='hold'){if(hold)return;if(!x.values.length)openHoldPreparation(t);else beginFocusHold(t);return;}
  if(a==='finish'){finishHold();return;}
  if(a==='cancel'){stopTimer();announceTimer('Hold cancelled. No set recorded.');render();$('#focusPrimary')?.focus({preventScroll:true});}
}
