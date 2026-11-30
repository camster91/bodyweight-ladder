function applyComponentSystem(root=document){LadderControls.applyAppControls(root);}
// A measured inset supports mobile text sizing, safe areas and landscape rails.
function syncAppInsets(){
 const nav=document.querySelector('nav'),rect=nav?.getBoundingClientRect();
 const height=rect&&rect.width>window.innerWidth/2&&getComputedStyle(nav).display!=='none'?rect.height:0;
 document.documentElement.style.setProperty('--app-nav-height',height+'px');
}
window.addEventListener('resize',syncAppInsets);
if(typeof ResizeObserver==='function')new ResizeObserver(syncAppInsets).observe(document.querySelector('nav'));

function render(){
  const panelFocus=$('#librarySheet')?.contains(document.activeElement)?document.activeElement:null;
  const panelAction=panelFocus?.dataset.act, panelTrack=panelFocus?.dataset.t, panelFrequency=panelFocus?.dataset.f;
  const hadLibraryPanel=!!libraryPanel;
  if(tab!=='ladders')libraryPanel=null;
  idx=null;
  document.body.dataset.view=tab;
  // First visit: ask the setup questions, but only once we know this account has nothing saved yet
  const fresh = !state.prefs.setupDone && !state.log.length;
  if(setupIntroRequested&&(!fresh||!['starting','syncing','error'].includes(sync))){
    setupIntroRequested=false;setupIntro=true;setupWanted=true;setupDraft=null;tab='setup';
    const url=new URL(location.href);url.searchParams.delete('onboarding');history.replaceState(history.state,'',url);
  }
  if(fresh && sync==="error" && tab!=="setup"){ document.body.classList.add("in-setup"); $("#viewTitle").textContent="Welcome"; $("#view").innerHTML=`<div class="card empty"><img src="assets/brand/ladder-mark-v3.svg" alt=""><h2>Can't reach your account</h2><p>If you've used Bodyweight Ladder before, your progress will load once you're back online. Retrying…</p><button class="ghost" data-ui="forcesetup" style="margin-top:8px">I'm new here. Set me up</button></div>`; applyComponentSystem();syncAppInsets(); return; }
  if(fresh && sync!=="starting" && sync!=="syncing" && tab!=="setup") tab="setup";
  if(!fresh && tab==="setup" && !setupWanted) tab="today";
  if(fresh && (sync==="starting"||sync==="syncing") && tab!=="setup"){ document.body.classList.add("in-setup"); $("#viewTitle").textContent="Welcome"; $("#view").innerHTML=`<div class="card empty"><img src="assets/brand/ladder-mark-v3.svg" alt=""><h2>Loading your progress…</h2></div>`; applyComponentSystem();syncAppInsets(); return; }
  document.body.classList.toggle("in-setup", tab==="setup");
  document.body.dataset.view=tab;
  $("#viewTitle").textContent={today:"Today",ladders:"Exercises",history:"Progress",setup:"Welcome"}[tab];
  const logDisclosure=$("#progressLog");if(logDisclosure)progressLogOpen=logDisclosure.open;
  for(const id of ['trainingDays','exerciseProgress']){const el=document.getElementById(id);if(el)el.open?progressSectionsOpen.add(id):progressSectionsOpen.delete(id);}
  const previousOnboard=$(".onboard")?.dataset.step;
  const previousStage=$(".focus-stage")?.dataset.stage;
  const oldTools=$('#workoutTools .workout-tools-body');const toolsState=workoutToolsOpen&&oldTools?{scroll:oldTools.scrollTop,open:[...oldTools.querySelectorAll('details[open]')].map(d=>d.dataset.toolKey)}:{};
  closeTechnique(false);
  $("#view").innerHTML = tab==="today"?viewToday():tab==="ladders"?viewLadders():tab==="history"?viewHistory():viewSetup();
  if(tab==='today'){mountWorkoutTools(toolsState);mountPlanSummary();}else planSummaryOpen=false;
  if(tab!=='today'){workoutToolsOpen=false;document.body.classList.remove('workout-tools-open');}
  const stage=$(".focus-stage");if(stage&&previousStage&&stage.dataset.stage!==previousStage)stage.classList.add(stage.dataset.phase==="finished"?"focus-celebrate":"focus-enter");
  const onboarding=$(".onboard");if(onboarding&&previousOnboard!==undefined&&onboarding.dataset.step!==previousOnboard){onboarding.classList.add("onboard-enter");if(+onboarding.dataset.step<+previousOnboard)onboarding.classList.add("onboard-reverse");}
  if(onboarding)onboarding.querySelector('.onboard-meta>span').insertAdjacentHTML('afterbegin',brandMark());
  if(previousOnboard!==undefined&&stage)stage.classList.add("focus-enter");
  const number=$("#focusValue");if(number)number.dataset.wide=String(focusValue()>=1000);
  const clock=$('#focusClock');if(clock){clock.setAttribute('role','timer');clock.setAttribute('aria-live','off');}
  document.body.classList.toggle("focus-timing",tab==="today"&&(focusRun?.phase==="rest"||!!hold?.focus));
  if(tab==="ladders") applySearch();
  document.querySelectorAll("nav button").forEach(b=>b.setAttribute("aria-current", b.dataset.tab===tab?"true":"false"));
  mountLibraryPanel();
  mountFilterSheet();
  if(panelAction&&libraryPanel){const buttons=[...document.querySelectorAll('#librarySheet [data-act]')];(buttons.find(b=>b.dataset.act===panelAction&&b.dataset.t===panelTrack&&b.dataset.f===panelFrequency)||$('#libraryPanelTitle'))?.focus({preventScroll:true});}
  if(hadLibraryPanel&&!libraryPanel&&tab==='ladders')(document.querySelector(`[data-ui="ex"][data-t="${panelTrack}"]`)||document.querySelector('[data-panel="hidden"]')||document.querySelector('[data-panel="custom"]'))?.focus({preventScroll:true});
  applyComponentSystem();
  syncAppInsets();
}

let tt, undoFn=null;
function toast(msg, undo){
  $("#toastMsg").textContent=msg; undoFn=undo||null; $("#toastUndo").hidden=!undo;
  const t=$("#toast"); t.hidden=false; clearTimeout(tt); tt=setTimeout(()=>{ t.hidden=true; undoFn=null; }, undo?5000:2200);
}
$("#toastUndo").addEventListener("click",()=>{ const f=undoFn; undoFn=null; $("#toast").hidden=true; if(f) f(); });
const hideToast=()=>{ $("#toast").hidden=true; undoFn=null; };

const PHOTO_CREDITS_HTML="<section class=\"generated-photo-credit\"><h3>Generated pose references</h3><p>73 generated exercise photographs cover 78 exercise steps. Created with ChatGPT image generation using the freely licensed photographs credited below as references. A separately generated studio recovery photograph appears in the rotating header. All generated subjects are fictional.</p></section><ul><li><h2>Push Up</h2><p>Photo by Vitaly Gariev \u00b7 <a href=\"https://unsplash.com/photos/woman-doing-a-push-up-on-a-yoga-mat-indoors-ChQzCFlNJDE\">Original photograph</a> \u00b7 <a href=\"https://unsplash.com/license\">Unsplash License</a></p><p>Resized and converted to WebP.</p></li><li><h2>Bodyweight Squat</h2><p>Photo by SUNDAY II SUNDAY \u00b7 <a href=\"https://unsplash.com/photos/a-woman-squatting-on-the-floor-in-a-gym-snM3yEpvklU\">Original photograph</a> \u00b7 <a href=\"https://unsplash.com/license\">Unsplash License</a></p><p>Resized and converted to WebP.</p></li><li><h2>Straight Leg Bench Dip</h2><p>Photo by Monika Kab \u00b7 <a href=\"https://unsplash.com/photos/a-woman-in-a-black-sports-bra-top-and-leggings-is-sitting-on-a-ir_l5NT00-U\">Original photograph</a> \u00b7 <a href=\"https://unsplash.com/license\">Unsplash License</a></p><p>Resized and converted to WebP.</p></li><li><h2>Hip Flexor Stretch</h2><p>Photo by Micha\u0142 Parzuchowski \u00b7 <a href=\"https://unsplash.com/photos/a-man-standing-on-a-surfboard-in-the-grass-BLOe0XvremI\">Original photograph</a> \u00b7 <a href=\"https://unsplash.com/license\">Unsplash License</a></p><p>Resized and converted to WebP.</p></li><li><h2>Incline Push Up</h2><p>Photo by Pam loves pie \u00b7 <a href=\"https://commons.wikimedia.org/wiki/File:Push_up_in_the_park.jpg\">Original photograph</a> \u00b7 <a href=\"https://creativecommons.org/licenses/by/3.0\">CC BY 3.0</a></p><p>Resized and converted to WebP.</p></li><li><h2>Forearm Plank</h2><p>Photo by Nenad Stojkovic \u00b7 <a href=\"https://commons.wikimedia.org/wiki/File:Woman_doing_push-up_on_yogi_mat_in_the_forest_with_sunset_background_-_51525476019.jpg\">Original photograph</a> \u00b7 <a href=\"https://creativecommons.org/licenses/by/2.0\">CC BY 2.0</a></p><p>Resized and converted to WebP.</p></li><li><h2>Side Plank</h2><p>Photo by <a href=\"https://www.ptpioneer.com/\">Tyler  Read</a> \u00b7 <a href=\"https://commons.wikimedia.org/wiki/File:Girl_exercising_side_plank.jpg\">Original photograph</a> \u00b7 <a href=\"https://creativecommons.org/licenses/by/2.0\">CC BY 2.0</a></p><p>Resized and converted to WebP.</p></li><li><h2>Pull Up</h2><p>Photo by <a href=\"https://www.ptpioneer.com/\">PTPioneer</a> \u00b7 <a href=\"https://commons.wikimedia.org/wiki/File:Girl_doing_pull_up_top_position.jpg\">Original photograph</a> \u00b7 <a href=\"https://creativecommons.org/licenses/by/2.0\">CC BY 2.0</a></p><p>Resized and converted to WebP.</p></li><li><h2>Kettlebell Swing</h2><p>Photo by Taco fleur \u00b7 <a href=\"https://commons.wikimedia.org/wiki/File:Kettlebell_swing_with_arms_fully_extended.jpg\">Original photograph</a> \u00b7 <a href=\"https://creativecommons.org/licenses/by-sa/4.0\">CC BY-SA 4.0</a></p><p>Resized and converted to WebP.</p></li><li><h2>Inverted Row</h2><p>Photo by Colossus Fitness \u00b7 <a href=\"https://commons.wikimedia.org/wiki/File:Inverted_row.jpg\">Original photograph</a> \u00b7 <a href=\"https://creativecommons.org/licenses/by/3.0\">CC BY 3.0</a></p><p>Resized and converted to WebP.</p></li><li><h2>Hamstring Stretch</h2><p>Photo by Helisusa \u00b7 <a href=\"https://commons.wikimedia.org/wiki/File:Pilates-hamstring-stretch.jpg\">Original photograph</a> \u00b7 <a href=\"https://creativecommons.org/licenses/by-sa/4.0\">CC BY-SA 4.0</a></p><p>Resized and converted to WebP.</p></li></ul>";
document.addEventListener('click',e=>{
 const trigger=e.target.closest('[data-photo-credits]');if(!trigger)return;
 const dialog=document.createElement('dialog');dialog.className='photo-credits';dialog.setAttribute('aria-labelledby','photoCreditsTitle');
 dialog.innerHTML='<header><h2 id="photoCreditsTitle">Photo credits</h2><button autofocus aria-label="Close photo credits">×</button></header><p>Exercise photography and AI-generated pose references, resized and converted to WebP. Generated images show fictional adults and are identified in each technique guide. Movement instructions and video tutorials explain the exercise. The people in licensed photographs do not endorse this app.</p>'+PHOTO_CREDITS_HTML;
 dialog.querySelector('header button').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();});
 dialog.addEventListener('close',()=>{document.body.classList.remove('photo-credits-open');dialog.remove();if(trigger.isConnected)trigger.focus();},{once:true});
 document.body.append(dialog);applyComponentSystem(dialog);document.body.classList.add('photo-credits-open');dialog.showModal();
});
