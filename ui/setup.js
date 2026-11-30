/* ---------- first-time setup ---------- */
const GEAR=[["bar","Pull-up bar"],["weights","Weights (jug, kettlebell)"]];
function uiGlyph(name){
  const paths={
    work:'<rect x="5" y="5" width="22" height="22" rx="7"/><path d="m13 10 8 6-8 6z"/>',
    rest:'<circle cx="16" cy="17" r="10"/><path d="M16 11v6l4 2M12 3h8M16 3v4"/>',
    repeat:'<path d="M25 12a10 10 0 0 0-17-4L4 12m0-7v7h7M7 20a10 10 0 0 0 17 4l4-4m0 7v-7h-7"/>',
    exercises:'<rect x="4" y="4" width="9" height="9" rx="2"/><rect x="19" y="4" width="9" height="9" rx="2"/><rect x="4" y="19" width="9" height="9" rx="2"/><rect x="19" y="19" width="9" height="9" rx="2"/>',
    progress:'<path d="M5 27h23M8 22v-6M16 22V9M24 22V4"/>'
  };
  return `<svg class="ui-glyph" viewBox="0 0 32 32" aria-hidden="true" focusable="false">${paths[name]||paths.work}</svg>`;
}
function setupAvailableTracks(){return TRACKS.filter(t=>setupDraft.groups.has(groupOf(t))&&(setupDraft.gear.has('weights')||groupOf(t)!=='Weights')&&(setupDraft.gear.has('bar')||!['pull','hang'].includes(t.id)));}
function setupAvailableCount(){return setupAvailableTracks().length;}
function setupPreviewLevel(t){
  const start=(START[setupDraft.level]||{})[t.id];
  return start!==undefined&&!state.log.some(e=>e.t===t.id)?Math.min(start,t.steps.length-1):lvlOf(t);
}
function setupPlanPreview(){
  const tracks=setupAvailableTracks();
  return `<details class="onboard-plan"><summary><b>Explore your plan</b><span>Exercises, starting steps & technique</span></summary><div class="onboard-plan-content"><p class="cue">These are your available exercise ladders. Today picks a smaller workout based on your time and recent training.</p>${SETUP_GROUPS.map(([g,label])=>{const ts=tracks.filter(t=>groupOf(t)===g);if(!ts.length)return '';return `<h3 class="label">${label}</h3>${ts.map(t=>{const lvl=setupPreviewLevel(t),st=spec(t,lvl);return `<details class="plan-exercise" data-preview-track="${t.id}" data-preview-step="${lvl}"><summary>${exerciseThumbnail(t,lvl,false)}<span><b>${esc(t.name)}</b><small>${esc(st[0])} · Step ${lvl+1}/${t.steps.length}</small></span></summary><div class="plan-exercise-body"><p class="plan-prescription">${targetText(st)}</p>${techniqueContent(t,lvl,st)}${t.steps.length>1?`<details class="plan-progression"><summary>See all ${t.steps.length} steps</summary><ol>${t.steps.map((s,i)=>`<li${i===lvl?' aria-current="step"':''}><span>${esc(s[0])}</span>${i===lvl?'<small>Your starting step</small>':''}</li>`).join('')}</ol></details>`:''}</div></details>`;}).join('')}`;}).join('')}</div></details>`;
}

const SETUP_GROUPS=[['Strength','Strength','Push, pull and build control.'],['Tendon','Tendons & joints','Controlled strength for smaller movements.'],['Mobility','Mobility','Move through a wider range.'],['Stretch','Stretching','Make room to move.'],['Weights','Carries & swings','Add weight to your training.']];
let setupStage=0,setupError='',setupIntro=false;
let setupIntroRequested=new URLSearchParams(location.search).get('onboarding')==='1';
function saveSetupDraft(){if(state.prefs.setupDone||state.log.length)return;store.set('bwl-onboarding',JSON.stringify({v:1,stage:setupStage,groups:[...setupDraft.groups],gear:[...setupDraft.gear],level:setupDraft.level,coach:setupDraft.coach}));}
function clearSetupDraft(){store.set('bwl-onboarding','null');setupDraft=null;setupStage=0;setupError='';}
function setupHasExercises(){return setupAvailableCount()>0;}
function setupMove(stage){
  if(stage>setupStage&&setupStage===1&&!setupDraft.groups.size){setupError='Choose at least one focus to continue.';render();$('#setupError')?.focus();return;}
  if(stage>setupStage&&setupStage===2&&!setupHasExercises()){setupError='Carries and swings need weights. Choose weights, or go back and add another focus.';render();$('#setupError')?.focus();return;}
  setupStage=Math.max(0,Math.min(4,stage));setupError='';saveSetupDraft();render();window.scrollTo(0,0);$('#setupTitle')?.focus({preventScroll:true});
}
function setupCoachingFields(){const p=LadderCoach.prefs(setupDraft.coach);return `<section class="setup-coaching"><h3>Your training plan</h3><label for="setupGoal">Goal</label><select id="setupGoal" data-setup-coach="goal">${['balanced','strength','movement'].map(v=>`<option value="${v}"${v===p.goal?' selected':''}>${coachGoalName(v)}</option>`).join('')}</select><label for="setupDays">Weekly target</label><select id="setupDays" data-setup-coach="days">${[1,2,3,4,5,6,7].map(n=>`<option value="${n}"${n===p.days?' selected':''}>${n} ${n===1?'day':'days'} a week</option>`).join('')}</select><p class="cue">Flexible, not a fixed schedule. Missed days never add catch-up sets.</p></section>`;}
function viewSetup(){
  const redo=state.prefs.setupDone||state.log.length>0;
  if(!setupDraft){
    setupDraft=redo?{groups:new Set(['Strength','Tendon','Mobility','Stretch','Weights'].filter(g=>TRACKS.some(t=>groupOf(t)===g&&!isHidden(t.id)))),gear:new Set([...(!isHidden('pull')?['bar']:[]),...(TRACKS.some(t=>groupOf(t)==='Weights'&&!isHidden(t.id))?['weights']:[])]),level:'keep'}:{groups:new Set(['Strength','Tendon','Mobility','Stretch']),gear:new Set(),level:'some'};
    setupStage=redo&&!setupIntro?1:0;setupError='';
    if(!redo)try{const d=JSON.parse(store.get('bwl-onboarding','null'));if(d?.v===1&&Number.isInteger(d.stage)&&d.stage>=0&&d.stage<=4&&Array.isArray(d.groups)&&d.groups.every(g=>SETUP_GROUPS.some(x=>x[0]===g))&&Array.isArray(d.gear)&&d.gear.every(g=>['bar','weights'].includes(g))&&['new','some','strong'].includes(d.level)){setupDraft={groups:new Set(d.groups),gear:new Set(d.gear),level:d.level,coach:LadderCoach.prefs(d.coach)};setupStage=d.stage;}}catch(e){}
  }
  if(setupIntro){setupStage=0;setupIntro=false;}
  if(!setupDraft.coach)setupDraft.coach=LadderCoach.prefs(state.prefs.coach);
  const d=setupDraft,stage=setupStage;
  const choicePhotos={Strength:'push-push-up-studio-v3',Tendon:'knee-wall-sit-v2',Mobility:'ninety-90-90-hip-switches-v2',Stretch:'openbook-open-book-stretch-v2',Weights:'carry-suitcase-carry-v2',none:'squat-bodyweight-squat-studio-v3',bar:'pull-jumping-pull-up-v2',weights:'carry-suitcase-carry-v2',new:'push-wall-push-up-v2',some:'squat-bodyweight-squat-studio-v3',strong:'squat-pistol-squat-v2',keep:'core-plank-studio-v3'};
  const choice=(kind,value,label,description)=>{const selected=kind==='level'?d.level===value:kind==='none'?!d.gear.size:d[kind].has(value);return `<button class="onboard-choice" data-ui="${kind==='none'?'onone':'stog'}" data-kind="${kind}" data-v="${value}" aria-pressed="${selected}"><span class="choice-art" aria-hidden="true"><img src="assets/brand/exercises/generated/${choicePhotos[kind==='none'?'none':value]}-thumb.webp" alt="" width="360" height="240" decoding="async"></span><span class="choice-copy"><b>${label}</b><small>${description}</small></span><span class="onboard-select" aria-hidden="true"><svg viewBox="0 0 20 20"><path d="m5 10 3 3 7-7"/></svg></span></button>`;};
  const headings=['Small steps.\nReal strength.','What would you like to work on?','What do you have available?','Where are you starting?',redo?'Review your changes.':'Ready for your first set.'];
  const subtitles=['Make a little room for movement. We’ll find a workout for the time you have.','Choose the areas you want in your workouts.','Most moves use a wall, a chair or the floor. Extra equipment is optional.','Choose a starting point. You can change individual exercises later.','Your plan will use these choices. Change them anytime in Exercises.'];
  const symbol=`<figure class="onboard-art"><picture><source media="(max-width:700px)" srcset="assets/brand/studio-reset-v2-small.webp"><img src="assets/brand/studio-reset-v2.webp" alt="An athlete taking a breath in a bright studio with mint and coral training blocks" width="1440" height="810" fetchpriority="high"></picture><figcaption class="brand-photo-caption">Room to grow.</figcaption></figure>`;
  let html=`<section class="setup onboard" data-step="${stage}"><div class="onboard-meta"><span><span class="brand-name"><small>Bodyweight</small> <b>Ladder</b></span></span>${stage>0?`<span>${stage<4?'Step '+stage+' of 3':'Review'}</span>`:''}</div>${stage>0?`<div class="onboard-progress" aria-hidden="true">${[1,2,3].map(i=>`<span class="${stage>=i?'on':''}"></span>`).join('')}</div>`:symbol}<div class="onboard-heading">${stage===0?'<p class="brand-kicker">Your pace. Your ladder.</p>':''}<h2 id="setupTitle" tabindex="-1">${headings[stage].split('\n').map(esc).join('<br>')}</h2><p>${subtitles[stage]}</p></div>`;
  if(stage===0)html+=`<div class="onboard-preview" aria-label="How a workout works">${[['assets/brand/exercises/generated/push-push-up-studio-v3-thumb.webp','Work','One set'],['assets/brand/studio-recovery-v3-small.webp','Rest','A timed break'],['assets/brand/exercises/generated/squat-bodyweight-squat-studio-v3-thumb.webp','Repeat','The next set']].map(([src,label,detail])=>`<div><img class="onboard-preview-photo" src="${src}" alt="" width="360" height="240" decoding="async"><b>${label}</b><small>${detail}</small></div>`).join('')}</div>`;
  if(stage===1)html+=`<div class="onboard-options" role="group" aria-label="Training focus">${SETUP_GROUPS.map(([value,label,description])=>choice('groups',value,label,description)).join('')}</div>`;
  if(stage===2)html+=`<div class="onboard-options" role="group" aria-label="Available equipment">${choice('none','','No extra equipment','A wall, a chair and some floor space.')}${choice('gear','bar','Pull-up bar','Include hanging and pulling movements.')}${choice('gear','weights','Weights','A jug, kettlebell or other suitable weight.')}</div>`;
  if(stage===3)html+=`<div class="onboard-options" role="group" aria-label="Starting level">${redo?choice('level','keep','Keep my current steps','Use the exercise levels I have now.'):''}${choice('level','new','New to this','Start with easier variations.')}${choice('level','some','Some experience','Use the standard starting steps.')}${choice('level','strong','Already training','Begin further along the exercise ladders.')}</div>${redo?'<p class="onboard-footnote">Exercises you have already logged keep their current step.</p>':''}`;
  if(stage===4){const preview=setupAvailableTracks()[0];const labels=SETUP_GROUPS.filter(([g])=>d.groups.has(g)).map(([,label])=>label.replace('&amp;','&'));const gear=d.gear.size?GEAR.filter(([g])=>d.gear.has(g)).map(([,label])=>label).join(', '):'No extra equipment';const level={keep:'Keep my current steps',new:'Start with easier variations',some:'Standard starting steps',strong:'Start further along'}[d.level];html+=`<div class="onboard-pool">${preview?exerciseThumbnail(preview,setupPreviewLevel(preview)):''}<div><b>${setupAvailableCount()}</b><span>exercise ladders match your choices</span></div></div>${setupCoachingFields()}${setupPlanPreview()}<dl class="onboard-review">${[['Focus',labels.join(', '),1],['Equipment',gear,2],['Starting point',level,3]].map(([label,value,step])=>`<div><dt>${label}</dt><dd>${esc(value)}</dd><button data-ui="oedit" data-step="${step}" aria-label="Edit ${label.toLowerCase()}">Edit</button></div>`).join('')}</dl>`;}
  html+=`<p id="setupError" class="onboard-error" role="alert" tabindex="-1">${esc(setupError)}</p><div class="onboard-actions"><button class="primary" data-ui="${stage===4?'finish':'onext'}">${stage===0?'Set up my workout':stage===4?(redo?'Save changes':'Start my workout'):'Continue'}</button>${stage>0?'<button class="onboard-back" data-ui="oback">Back</button>':''}<button class="onboard-skip" data-ui="skip">${redo?'Cancel':'Set up later'}</button></div><p class="onboard-footnote">${redo?'Your saved workouts stay with you.':'No account required. Progress saves in this browser.'}</p></section>`;
  return html;
}

const START = {
  new:   {push:1,dip:0,pull:0,row:0,squat:0,core:1,hinge:0},
  some:  {},
  strong:{push:4,dip:2,pull:4,row:2,squat:3,core:3,hinge:1}
};
function finishSetup(skip){
  if(!skip){
    const d=setupDraft;
    state.prefs.coach=LadderCoach.prefs(d.coach);
    state.prefs.equipment={...LadderEquipment.normalize(state.prefs.equipment),bar:d.gear.has("bar"),weights:d.gear.has("weights")};
    for(const t of TRACKS){
      let hide = !d.groups.has(groupOf(t));
      if(!d.gear.has("bar") && (t.id==="pull"||t.id==="hang")) hide=true;
      if(!d.gear.has("weights") && groupOf(t)==="Weights") hide=true;
      if(hide) state.prefs.hidden[t.id]=true; else delete state.prefs.hidden[t.id];
    }
    // Starting steps only for exercises you haven't logged yet, so redoing setup never undoes progress
    const used=new Set(state.log.map(e=>e.t));
    for(const [id,i] of Object.entries(START[d.level]||{})){ const t=findTrack(id); if(t && !used.has(id)) state.levels[id]=keyOf(t,Math.min(i,t.steps.length-1)); }
  }
  state.prefs.setupDone=true; clearSetupDraft(); setupWanted=false; tab="today"; filter="All"; store.set("bwl-filter","All");
  // If your account hasn't loaded, these answers only fill gaps and never replace saved settings
  commit(sync!=="ok" && sync!=="local"); render(); window.scrollTo(0,0);
  if(!skip){$("#focusAnnouncement").textContent="Your workout is ready.";const h=$(".focus-stage h2");if(h){h.tabIndex=-1;h.focus({preventScroll:true});}}
}
