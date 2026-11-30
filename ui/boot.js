/* ---------- keep things fresh ---------- */
const typing = () => document.activeElement?.matches?.("input,select,textarea");
let renderLater=false;
function softRender(){
  if(typing()||sheetOpen||document.querySelector('dialog[open]')){renderLater=true;return;}
  const active=document.activeElement,id=active?.id,action=active?.dataset.focus;
  if(!id&&!action&&$('#view').contains(active)&&active.matches('button,summary,a,[tabindex]')){renderLater=true;return;}
  renderLater=false;render();if(!active?.isConnected){const next=id?document.getElementById(id):[...document.querySelectorAll('[data-focus]')].find(e=>e.dataset.focus===action);next?.focus({preventScroll:true});}
}
document.addEventListener("focusout",()=>{ setTimeout(()=>{ if(renderLater) softRender(); },0); });
// WebKit can close a modal without emitting focusout on its removed contents.
document.addEventListener('close',()=>{setTimeout(()=>{if(renderLater)softRender();},0);},true);
document.addEventListener('focusin',event=>{
  if(renderLater&&!document.querySelector('dialog[open]'))setTimeout(()=>{if(renderLater)softRender();},0);
  const target=event.target;
  if(target.closest('.wrap')&&!target.closest('dialog')&&target.matches('button,input,select,summary,a')&&target.matches(':focus-visible'))setTimeout(()=>{
    if(!target.isConnected||document.activeElement!==target)return;
    const r=target.getBoundingClientRect();if(r.bottom<=r.top)return;const nav=document.querySelector('nav').getBoundingClientRect();
    const viewportEnd=window.visualViewport?Math.min(innerHeight,visualViewport.offsetTop+visualViewport.height):innerHeight;
    const end=nav.width>innerWidth/2?Math.min(nav.top,viewportEnd):viewportEnd;
    if(r.bottom>end-12)window.scrollBy(0,r.bottom-end+12);else if(r.top<12)window.scrollBy(0,r.top-12);
  },0);
});
addEventListener("pagehide",stashRunningHold);
document.addEventListener("visibilitychange",()=>{
  if(document.visibilityState!=="visible"){ stashRunningHold(); return; }
  if(hold&&focusRun&&!storageRecovery.active) writeLocal('bwl-focus',JSON.stringify(focusRun)); // back to the live copy
  setDate();
  if(restTick){ tick(); grabWake(); }
  if(sync==="error") pushCloud();
  if(tab==="today") softRender();
});
setInterval(()=>{ setDate(); if(tab==="today") softRender(); },60000);

/* ---------- boot ---------- */
const local = loadLocal(); if(local){ state = local; saveLocal(); } remember();  // saves repaired records right away
for(const [id,name]of [['tab-today','work'],['tab-ladders','exercises'],['tab-history','progress']])document.getElementById(id).insertAdjacentHTML('afterbegin',uiGlyph(name));
$('.nav-brand').insertAdjacentHTML('afterbegin',brandMark());
$('header.top').insertAdjacentHTML('afterbegin',`<span class="app-brand-mark" aria-hidden="true">${brandMark()}</span>`);
render(); setNote();
(async()=>{
  if(storageRecovery.active){setSync('local');return;}
  let dbApi=null, uid=null;
  try{
    dbApi = await window.claude?.use?.("db");
    const user = await window.claude?.use?.("user");
    uid = user ? await user.id() : null;
  }catch(e){}
  if(!dbApi || !uid){ setSync("local"); return; }
  connect(dbApi.doc("data/users/"+uid+"/state"));
})();
async function connect(ref){
  if(storageRecovery.active)return;
  setSync("syncing");
  let remote=null;
  for(let a=0;a<2 && remote===null;a++){
    try{ const snap=await ref.get(); remote = snap.exists ? normalize(snap.data()) : false; }
    catch(e){ if(a===0) await new Promise(r=>setTimeout(r,1500+Math.random()*1500)); }
  }
  if(storageRecovery.active)return;
  if(remote===null){ setSync("error"); setTimeout(()=>connect(ref),30000); return; }
  // Join this device's copy (including anything logged while we waited) with the cloud copy
  const merged = remote ? merge(state, remote) : state;
  const changedHere = !sameData(state, merged);
  state = merged; remember(); saveLocal();
  docRef = ref;
  if(!remote || !sameData(cloudSnapshot(merged), remote)) pushCloud(); else {cloudHistoryLimited=remote.historyPartial===true||remote.log.length<merged.log.length;setSync("ok");}
  if(changedHere || tab!=="today") softRender();
  // Live updates from your other devices
  listen(ref);
}
function listen(ref){
  try{
    ref.onSnapshot(snap=>{
      if(storageRecovery.active||!snap.exists || snap.metadata.hasPendingWrites)return;
      const other = normalize(snap.data());
      const m = merge(state, other);
      if(!sameData(m, state)){ state = m; remember(); saveLocal(); softRender(); }
      cloudHistoryLimited=other.historyPartial===true||other.log.length<m.log.length;setNote();
      if(!sameData(cloudSnapshot(m), other)) pushCloud();
    }, ()=>{ setTimeout(()=>{ if(docRef) listen(ref); }, 5000); });
  }catch(e){}
}
