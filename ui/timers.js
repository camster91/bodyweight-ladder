/* ---------- rest + hold timer (one pill at the bottom) ---------- */
let restEnd=0, restTick=null, wake=null, hold=null, buzzed=false;
async function grabWake(){
  try{ if(navigator.wakeLock && !wake){ wake=await navigator.wakeLock.request("screen"); wake.addEventListener("release",()=>{ wake=null; }); } }catch(e){ wake=null; }
}
// A short beep as well as a buzz, because iPhones can't vibrate from a web page
let actx=null;
function primeAudio(){ if(cuePrefs.muted||!cuePrefs.sound)return;try{ actx = actx || new (window.AudioContext||window.webkitAudioContext)(); if(actx.state==="suspended") actx.resume()?.catch(()=>{}); }catch(e){} }
function showTimer(html){ const el=$("#timer"); el.innerHTML=html;const clock=el.querySelector('#timerText');if(clock){clock.setAttribute('role','timer');clock.setAttribute('aria-live','off');clock.setAttribute('aria-label',hold?'Hold elapsed time':'Rest time remaining');}el.hidden=false; document.body.classList.add("timing"); }
function announceTimer(message){$('#timerAnnouncement').textContent=message;}
function startRest(sec,deadline){
  primeAudio();
  hold=null; restEnd=Number.isFinite(deadline)?deadline:Date.now()+sec*1000; buzzed=false;
  showTimer(`<span class="tlabel">Rest</span><span id="timerText"></span><button data-tm="subtract" aria-label="Subtract 30 seconds from rest">−30s</button><button data-tm="add" aria-label="Add 30 seconds to rest">+30s</button><button data-tm="stop">Skip</button>`);
  announceTimer(`Rest started. ${Math.max(0,Math.ceil((restEnd-Date.now())/1000))} seconds.`);
  tick(); clearInterval(restTick); restTick=setInterval(tick,250); grabWake();
}
function startHold(t, side){
  primeAudio();
  const lvl=sessionLevel(t), st=sessionSpec(t), i=holdNext[t.id]??0, g=sessionGoals(t,lvl,st)[i];
  const sides = st[4].includes("each") ? 2 : 1;
  hold={tid:t.id, i, goal:g, start:Date.now()+10000, side:side||1, sides, first:hold?.first}; buzzed=false;
  announceTimer(`Get ready. ${st[0]}, hold for ${g} seconds${sides>1?', side '+hold.side:''}.`);
  const label = `Set ${i+1}${sides>1?` · side ${hold.side}`:""}`;
  showTimer(`<span class="tlabel">${label}</span><span id="timerText"></span><button data-tm="done">Stop</button><button data-tm="cancel" aria-label="Cancel hold">✕</button>`);
  tick(); clearInterval(restTick); restTick=setInterval(tick,200); grabWake();
}
function tick(){
  const tx=$("#timerText"); if(!tx) return;
  if(hold){
    const el=(Date.now()-hold.start)/1000;
    const doneBtn=$("#timer [data-tm=done]"); if(doneBtn) doneBtn.hidden = el<0;
    if(hold.focus){const clock=$("#focusClock");if(clock)clock.textContent=el<0?"Ready "+Math.ceil(-el):Math.floor(el)+"s";const finish=$("[data-focus=finish]");if(finish)finish.disabled=el<0;}
    if(el<0){ tx.textContent="Get ready "+Math.ceil(-el); return; }
    if(!hold.announcedStart){hold.announcedStart=true;if(el<2&&hold.goal>0){workoutCue('start');announceTimer(`Start holding. Goal ${hold.goal} seconds${hold.sides>1?', side '+hold.side:''}.`);}else announceTimer('Hold timer: '+Math.floor(el)+' seconds elapsed.');}
    const s=Math.floor(el); tx.textContent=`${s}s / ${hold.goal}s`;
    $("#timer").classList.toggle("reached", s>=hold.goal);
    if(s>=hold.goal && !buzzed){ buzzed=true; workoutCue('target'); announceTimer('Hold target reached. Finish when you’re ready.'); }
    return;
  }
  const left=Math.max(0,Math.ceil((restEnd-Date.now())/1000));
  tx.textContent=Math.floor(left/60)+":"+pad2(left%60);
  if(focusRun?.phase==="rest"){
    const clock=$("#focusClock");if(clock)clock.textContent=focusTime(left);
    const arc=$("#focusArc");if(arc)arc.setAttribute("stroke-dashoffset",String(focusRestOffset()));
  }
  if(left===0){ const focusRest=focusRun?.phase==="rest";stopTimer();if(focusRest)resumeFocus({background:true});else workoutCue('rest');toast("Rest done. Next set."); }
}
function finishHold(){
  const h=hold; if(!h) return; const t=findTrack(h.tid); if(!t){ stopTimer(); return; }
  const raw=(Date.now()-h.start)/1000;
  if(raw<0){ stopTimer(); toast("Hold cancelled."); return; }          // stopped during the countdown
  const lvl=sessionLevel(t), st=sessionSpec(t);
  if(h.i>=st[1]){ stopTimer(); return; }
  const secs=Math.floor(raw),cap=Math.min(9999,Math.max(h.goal*3,120));
  if(secs>cap){reviewHoldDuration(h,t,secs,cap);return;}
  recordHoldDuration(h,t,secs);
}
function reviewHoldDuration(h,t,elapsed,cap){
  if($('#holdReview'))return;
  const session=focusRun,key=keyOf(t,sessionLevel(t)),sets=sessionSpec(t)[1],opener=document.activeElement;
  stopTimer();
  const d=document.createElement('dialog');d.id='holdReview';d.className='workout-tools hold-review';d.setAttribute('aria-labelledby','holdReviewTitle');d.setAttribute('aria-describedby','holdReviewDescription');
  d.innerHTML=`<div class="workout-tools-head"><h2 id="holdReviewTitle">Check this hold duration</h2><button type="button" data-hold-discard aria-label="Discard this timed set">×</button></div><form class="workout-tools-body"><p id="holdReviewDescription">The timer measured ${elapsed} seconds${h.sides>1?' on side '+h.side:''}. That exceeds the ${cap}-second automatic limit. Check the number before using it. This timed set has not been recorded.</p><label for="holdReviewSeconds">Seconds you actually held</label><input class="hold-review-number" id="holdReviewSeconds" type="number" inputmode="numeric" min="0" max="9999" step="1" required value="${Math.min(9999,cap)}"><p class="cue">${esc(sessionSpec(t)[0])} · Set ${h.i+1}${h.sides>1?' · Side '+h.side:''}. ${h.sides>1?'Both sides must be finished; the shorter duration is recorded.':'Only the duration you confirm will be recorded.'}</p><p class="hold-review-error" role="alert"></p><div class="hold-review-actions"><button class="primary" type="submit">${h.sides>1&&h.side===1?'Use duration & next side':'Use this duration'}</button><button type="button" data-hold-discard>Discard timing</button></div></form>`;
  let accepted=false;
  const close=()=>{if(d.open)d.close();else d.remove();};
  d.querySelectorAll('[data-hold-discard]').forEach(b=>b.addEventListener('click',close));
  d.querySelector('form').addEventListener('submit',e=>{
    e.preventDefault();const input=d.querySelector('#holdReviewSeconds'),value=Number(input.value);
    if(!input.value.trim()||!Number.isInteger(value)||value<0||value>9999){d.querySelector('.hold-review-error').textContent='Enter a whole number from 0 to 9,999 seconds.';input.focus();return;}
    if(focusRun!==session||!findTrack(t.id)||keyOf(t,sessionLevel(t))!==key||sessionSpec(t)[1]!==sets||(h.focus&&focusItem()?.id!==t.id)){
      d.querySelector('.hold-review-error').textContent='This workout changed. Discard this timing and time the set again.';return;
    }
    accepted=true;close();recordHoldDuration(h,t,value);
  });
  d.addEventListener('cancel',e=>{e.preventDefault();close();});
  d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();});
  d.addEventListener('close',()=>{
    d.remove();document.body.classList.remove('hold-review-open');
    if(!accepted){render();announceTimer('Timing discarded. No set recorded.');if(opener?.isConnected&&opener.getClientRects().length)opener.focus({preventScroll:true});else($('#workoutTools[open] [data-act="hold"]')||$('#focusPrimary'))?.focus({preventScroll:true});}
  },{once:true});
  document.body.append(d);applyComponentSystem(d);document.body.classList.add('hold-review-open');d.showModal();d.querySelector('#holdReviewSeconds').focus({preventScroll:true});
  announceTimer('Long hold duration needs review. No set has been recorded.');
}
function recordHoldDuration(h,t,secs){
  const lvl=sessionLevel(t),st=sessionSpec(t);
  if(h.sides>1 && h.side===1){                                          // time the other side next
    hold={...h, first:secs}; stopTimer(); hold=null;
    const keep={first:secs}; startHold(t,2); hold.first=keep.first; if(h.focus){hold.focus=true;hold.goal=h.goal;announceTimer(`Get ready. ${st[0]}, hold for ${hold.goal} seconds, side 2.`);render();$('[data-focus="cancel"]')?.focus({preventScroll:true});} return;
  }
  if(h.sides>1) secs=Math.min(secs, h.first ?? secs);                    // count the weaker side
  if(h.focus){stopTimer();completeFocus(secs);return;}
  drafts[t.id]=drafts[t.id]||sessionGoals(t,lvl,st).map(String);
  drafts[t.id][h.i]=String(secs); holdNext[t.id]=h.i+1; opened.add(t.id);
  (completedSets[t.id]||(completedSets[t.id]=new Set())).add(h.i);
  captureAdvancedDraft(t,h.i);
  stopTimer(); render();document.querySelector('[data-act="hold"][data-t="'+t.id+'"]')?.focus({preventScroll:true});
  if(h.i+1<st[1]) startRest(restOf(t,st)); else toast("All sets timed. Tap Save.");
}
function stopTimer(){ clearInterval(restTick); restTick=null; hold=null; const el=$("#timer"); el.hidden=true; el.classList.remove("reached"); document.body.classList.remove("timing"); try{ wake&&wake.release(); }catch(e){} wake=null; }
$("#timer").addEventListener("click",e=>{
  const b=e.target.closest("[data-tm]"); if(!b) return;
  const a=b.dataset.tm;
  if(a==="add"||a==="subtract")adjustRest(a==="add"?30:-30);
  if(a==="stop"||a==="cancel"){if(focusRun?.phase==="rest")resumeFocus();else{const focused=hold?.focus;stopTimer();if(focused)render();}}
  if(a==="done") finishHold();
});
