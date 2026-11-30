/* ---------- views ---------- */
function rungs(t,lvl){ return `<div class="rung" aria-label="Step ${lvl+1} of ${t.steps.length}">${t.steps.map((_,i)=>`<i class="${i<=lvl?"on":""}"></i>`).join("")}</div>`; }

function fullCard(t, first){
  const lvl=sessionLevel(t), st=sessionSpec(t), timed=isSec(st[4]);
  const last=lastFor(t.id);
  const advice=progression(t,lvl,st);
  const canUp = !focusRun?.items.find(x=>x.id===t.id&&x.swap)&&!lightSessionItem(t,lvl)&&advice.kind==='up';
  const tooHard = !focusRun?.items.find(x=>x.id===t.id&&x.swap)&&advice.kind==='down';
  const lastStep = last ? stepByKey(last.k) : null;
  const g=sessionGoals(t,lvl,st), d=drafts[t.id] || g.map(String), rest=restOf(t,st);
  const hn = holdNext[t.id] ?? 0;
  const cols = st[1]===4 ? 2 : Math.min(st[1],3);
  const checked=completedSets[t.id]||new Set();
  const activeSet=Array.from({length:st[1]},(_,i)=>i).find(i=>!checked.has(i));
  return `<section class="card${first?" first":""}" id="card-${t.id}">
    <div class="track-head"><div><div class="label">${first?`<span class="next">Current</span> · `:""}${esc(t.name)}${t.steps.length<2?"":` · step ${lvl+1}/${t.steps.length}`}</div>${t.steps.length<2?"":rungs(t,lvl)}</div>
      <span class="target">${lightSessionItem(t,lvl)?'Lighter targets today':targetText(st)}</span>${first?"":`<button class="icon" data-act="close" data-t="${t.id}" aria-label="Close ${esc(t.name)}">✕</button>`}</div>
    <div class="move workout-title"><div class="move-text"><h2 class="step-name" tabindex="-1">${esc(st[0])}</h2><p class="cue">${esc(st[5])}${st[6]!=="None"?` <span class="gear">Needs: ${esc(st[6])}</span>`:""}</p></div></div>
    <p class="set-progress" role="status">${checked.size} of ${st[1]} sets marked done${activeSet===undefined?" · Ready to save":""}</p>
    ${timed && hn<st[1] ? `<button class="holdbtn" data-act="hold" data-t="${t.id}">▶ Start hold · set ${hn+1} of ${st[1]} · goal ${g[hn]}s</button>` : ""}
    <div class="sets" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${d.map((v,i)=>`<div class="set${timed&&i<hn?" timed":""}${checked.has(i)?" set-done":i===activeSet?" set-active":""}">
      <label for="in-${t.id}-${i}">Set ${i+1} <span>goal ${g[i]}${unit(st[4])}</span></label>
      <input id="in-${t.id}-${i}" inputmode="numeric" pattern="[0-9]*" value="${esc(v)}" data-t="${t.id}" data-i="${i}" data-g="${g[i]}" class="${parseInt(v,10)>=g[i]?"hit":""}">
      <div class="pm"><button data-act="dec" data-t="${t.id}" data-i="${i}" aria-label="Less, set ${i+1}">−</button><button data-act="inc" data-t="${t.id}" data-i="${i}" aria-label="More, set ${i+1}">+</button></div><button class="set-check" data-act="complete" data-t="${t.id}" data-i="${i}" aria-pressed="${checked.has(i)}" aria-label="${checked.has(i)?"Unmark":"Mark"} set ${i+1} done">${checked.has(i)?"✓ Done":"Mark done"}</button></div>`).join("")}</div>
    <div class="row workout-actions"><button class="ghost" data-act="rest" data-t="${t.id}">Rest ${restLabel(rest)}</button><button class="primary" data-act="save" data-t="${t.id}">Save exercise</button></div>
    <p class="save-hint">Save exercise records only entered or marked sets. Untouched targets are not recorded.</p>
    <details class="technique"><summary>View technique</summary>${techniqueContent(t,lvl,st)}</details>
    ${canUp?`<div class="levelup big">${exerciseThumbnail(t,lvl+1)}<div><span>You topped out. Next: ${esc(t.steps[lvl+1][0])}</span><button data-act="up" data-t="${t.id}">Level up</button></div></div>`:""}
    ${tooHard?`<div class="stepdown"><span>Under the range last time. That's fine, or try an easier step.</span><button data-act="down" data-t="${t.id}">Easier: ${esc(t.steps[lvl-1][0])}</button></div>`:""}
    ${!canUp ? (last ? `<div class="last">Last time, ${ago(last.ts)}: ${last.sets.join(" · ")}${lastStep?unit(lastStep.st[4]):""}${lastStep&&!t.custom&&lastStep.i!==lvl?` (${esc(lastStep.st[0])})`:""}</div>` : `<div class="last">New for you. Start at the low end and focus on form.</div>`) : ""}
  </section>`;
}
// Every built-in step has a photographic thumbnail and guide; generated pose references are disclosed.
const EXERCISE_PHOTOS={"push:incline-push-up":"assets/brand/exercises/generated/push-incline-push-up-studio-v5-thumb.webp","push:push-up":"assets/brand/exercises/generated/push-push-up-studio-v3-thumb.webp","dip:bench-dip-legs-straight":"assets/brand/exercises/generated/dip-bench-dip-legs-straight-studio-v3-thumb.webp","pull:flexed-arm-hang":"assets/brand/exercises/generated/pull-flexed-arm-hang-studio-v5-thumb.webp","pull:negative-pull-up":"assets/brand/exercises/generated/pull-negative-pull-up-studio-v5-thumb.webp","pull:pull-up":"assets/brand/exercises/generated/pull-pull-up-studio-v5-thumb.webp","squat:bodyweight-squat":"assets/brand/exercises/generated/squat-bodyweight-squat-studio-v3-thumb.webp","core:plank":"assets/brand/exercises/generated/core-plank-studio-v3-thumb.webp","core:side-plank":"assets/brand/exercises/generated/core-side-plank-studio-v3-thumb.webp","hold:push-up-bottom-hold":"assets/brand/exercises/generated/push-push-up-studio-v3-thumb.webp","hipflex:half-kneeling-hip-flexor-stretch":"assets/brand/exercises/generated/hipflex-half-kneeling-hip-flexor-stretch-studio-v4-thumb.webp","hams:contract-relax-hamstring-stretch":"assets/brand/exercises/generated/hams-contract-relax-hamstring-stretch-studio-v4-thumb.webp","swing:kettlebell-swing":"assets/brand/exercises/generated/swing-kettlebell-swing-studio-v4-thumb.webp","groin:copenhagen-plank-knee-on-bench":"assets/brand/exercises/generated/groin-copenhagen-plank-knee-on-bench-v2-thumb.webp","groin:copenhagen-plank-foot-on-bench":"assets/brand/exercises/generated/groin-copenhagen-plank-foot-on-bench-v2-thumb.webp","shin:tibialis-raise":"assets/brand/exercises/generated/shin-tibialis-raise-v2-thumb.webp","toesit:toe-sit":"assets/brand/exercises/generated/toesit-toe-sit-v2-thumb.webp","curl:towel-curl-hold-at-90":"assets/brand/exercises/generated/curl-towel-curl-hold-at-90-v2-thumb.webp","frog:frog-stretch-rocks":"assets/brand/exercises/generated/frog-frog-stretch-rocks-v2-thumb.webp","push:wall-push-up":"assets/brand/exercises/generated/push-wall-push-up-v2-thumb.webp","push:knee-push-up":"assets/brand/exercises/generated/push-knee-push-up-v2-thumb.webp","hold:knee-push-up-bottom-hold":"assets/brand/exercises/generated/push-knee-push-up-v2-thumb.webp","push:diamond-push-up":"assets/brand/exercises/generated/push-diamond-push-up-v2-thumb.webp","push:archer-push-up":"assets/brand/exercises/generated/push-archer-push-up-v2-thumb.webp","push:pseudo-planche-push-up":"assets/brand/exercises/generated/push-pseudo-planche-push-up-v2-thumb.webp","dip:bench-dip-knees-bent":"assets/brand/exercises/generated/dip-bench-dip-knees-bent-v2-thumb.webp","dip:support-hold":"assets/brand/exercises/generated/dip-support-hold-v2-thumb.webp","dip:parallel-bar-dip":"assets/brand/exercises/generated/dip-parallel-bar-dip-v2-thumb.webp","dip:negative-dip":"assets/brand/exercises/generated/dip-parallel-bar-dip-v2-thumb.webp","dip:straight-bar-dip":"assets/brand/exercises/generated/dip-straight-bar-dip-v2-thumb.webp","pull:scapular-pull":"assets/brand/exercises/generated/pull-scapular-pull-v2-thumb.webp","hang:dead-hang":"assets/brand/exercises/generated/pull-scapular-pull-v2-thumb.webp","pull:jumping-pull-up":"assets/brand/exercises/generated/pull-jumping-pull-up-v2-thumb.webp","pull:archer-pull-up":"assets/brand/exercises/generated/pull-archer-pull-up-v2-thumb.webp","pull:l-sit-pull-up":"assets/brand/exercises/generated/pull-l-sit-pull-up-v2-thumb.webp","row:doorway-row":"assets/brand/exercises/generated/row-doorway-row-v2-thumb.webp","row:bent-knee-table-row":"assets/brand/exercises/generated/row-bent-knee-table-row-v2-thumb.webp","row:feet-elevated-row":"assets/brand/exercises/generated/row-feet-elevated-row-v2-thumb.webp","row:archer-row":"assets/brand/exercises/generated/row-archer-row-v2-thumb.webp","row:tuck-front-lever":"assets/brand/exercises/generated/row-tuck-front-lever-v2-thumb.webp","row:advanced-tuck-front-lever":"assets/brand/exercises/generated/row-advanced-tuck-front-lever-v2-thumb.webp","squat:assisted-squat":"assets/brand/exercises/generated/squat-assisted-squat-v2-thumb.webp","squat:split-squat":"assets/brand/exercises/generated/squat-split-squat-v2-thumb.webp","squat:bulgarian-split-squat":"assets/brand/exercises/generated/squat-bulgarian-split-squat-v2-thumb.webp","squat:assisted-pistol-squat":"assets/brand/exercises/generated/squat-assisted-pistol-squat-v2-thumb.webp","squat:pistol-squat":"assets/brand/exercises/generated/squat-pistol-squat-v2-thumb.webp","core:dead-bug":"assets/brand/exercises/generated/core-dead-bug-v2-thumb.webp","core:hollow-hold":"assets/brand/exercises/generated/core-hollow-hold-v2-thumb.webp","core:lying-leg-raise":"assets/brand/exercises/generated/core-lying-leg-raise-v2-thumb.webp","core:hanging-knee-raise":"assets/brand/exercises/generated/core-hanging-knee-raise-v2-thumb.webp","core:hanging-leg-raise":"assets/brand/exercises/generated/core-hanging-leg-raise-v2-thumb.webp","core:l-sit":"assets/brand/exercises/generated/core-l-sit-v2-thumb.webp","hinge:glute-bridge":"assets/brand/exercises/generated/hinge-glute-bridge-v2-thumb.webp","hinge:single-leg-glute-bridge":"assets/brand/exercises/generated/hinge-single-leg-glute-bridge-v2-thumb.webp","hinge:elevated-single-leg-bridge":"assets/brand/exercises/generated/hinge-elevated-single-leg-bridge-v2-thumb.webp","hinge:nordic-curl":"assets/brand/exercises/generated/hinge-nordic-curl-v2-thumb.webp","hinge:nordic-curl-negative":"assets/brand/exercises/generated/hinge-nordic-curl-v2-thumb.webp","knee:wall-sit":"assets/brand/exercises/generated/knee-wall-sit-v2-thumb.webp","knee:spanish-squat-hold":"assets/brand/exercises/generated/knee-spanish-squat-hold-v2-thumb.webp","hips:horse-stance":"assets/brand/exercises/generated/hips-horse-stance-v2-thumb.webp","hips:cossack-squat":"assets/brand/exercises/generated/hips-cossack-squat-v2-thumb.webp","hips:single-leg-rdl":"assets/brand/exercises/generated/hips-single-leg-rdl-v2-thumb.webp","carry:suitcase-carry":"assets/brand/exercises/generated/carry-suitcase-carry-v2-thumb.webp","carry:gunwalk-carry":"assets/brand/exercises/generated/carry-gunwalk-carry-v2-thumb.webp","carry:bear-hug-carry":"assets/brand/exercises/generated/carry-bear-hug-carry-v2-thumb.webp","carry:pinch-carry":"assets/brand/exercises/generated/carry-pinch-carry-v2-thumb.webp","carry:double-overhead-carry":"assets/brand/exercises/generated/carry-double-overhead-carry-v2-thumb.webp","bear:bear-crawl":"assets/brand/exercises/generated/bear-bear-crawl-v2-thumb.webp","crab:crab-hold":"assets/brand/exercises/generated/crab-crab-hold-v2-thumb.webp","openbook:open-book-stretch":"assets/brand/exercises/generated/openbook-open-book-stretch-v2-thumb.webp","kneewall:knee-to-wall-ankle-stretch":"assets/brand/exercises/generated/kneewall-knee-to-wall-ankle-stretch-v2-thumb.webp","ninety:90-90-hip-switches":"assets/brand/exercises/generated/ninety-90-90-hip-switches-v2-thumb.webp","ankle:slow-step-calf-raise":"assets/brand/exercises/generated/ankle-slow-step-calf-raise-v2-thumb.webp","ankle:split-stance-calf-raise":"assets/brand/exercises/generated/ankle-split-stance-calf-raise-v2-thumb.webp","ankle:single-leg-calf-raise-5s-top-hold":"assets/brand/exercises/generated/ankle-single-leg-calf-raise-5s-top-hold-v2-thumb.webp","ankle:single-leg-calf-eccentric":"assets/brand/exercises/generated/ankle-single-leg-calf-eccentric-v2-thumb.webp","ankle:rope-less-jump-rope":"assets/brand/exercises/generated/ankle-rope-less-jump-rope-v2-thumb.webp","ankle:single-leg-pogo-hops":"assets/brand/exercises/generated/ankle-single-leg-pogo-hops-v2-thumb.webp"};
const EXERCISE_PHOTO_DETAILS={"push:incline-push-up":"assets/brand/exercises/generated/push-incline-push-up-studio-v5-detail.webp","push:push-up":"assets/brand/exercises/generated/push-push-up-studio-v3-detail.webp","dip:bench-dip-legs-straight":"assets/brand/exercises/generated/dip-bench-dip-legs-straight-studio-v3-detail.webp","pull:flexed-arm-hang":"assets/brand/exercises/generated/pull-flexed-arm-hang-studio-v5-detail.webp","pull:negative-pull-up":"assets/brand/exercises/generated/pull-negative-pull-up-studio-v5-detail.webp","pull:pull-up":"assets/brand/exercises/generated/pull-pull-up-studio-v5-detail.webp","squat:bodyweight-squat":"assets/brand/exercises/generated/squat-bodyweight-squat-studio-v3-detail.webp","core:plank":"assets/brand/exercises/generated/core-plank-studio-v3-detail.webp","core:side-plank":"assets/brand/exercises/generated/core-side-plank-studio-v3-detail.webp","hold:push-up-bottom-hold":"assets/brand/exercises/generated/push-push-up-studio-v3-detail.webp","hipflex:half-kneeling-hip-flexor-stretch":"assets/brand/exercises/generated/hipflex-half-kneeling-hip-flexor-stretch-studio-v4-detail.webp","hams:contract-relax-hamstring-stretch":"assets/brand/exercises/generated/hams-contract-relax-hamstring-stretch-studio-v4-detail.webp","swing:kettlebell-swing":"assets/brand/exercises/generated/swing-kettlebell-swing-studio-v4-detail.webp","groin:copenhagen-plank-knee-on-bench":"assets/brand/exercises/generated/groin-copenhagen-plank-knee-on-bench-v2-detail.webp","groin:copenhagen-plank-foot-on-bench":"assets/brand/exercises/generated/groin-copenhagen-plank-foot-on-bench-v2-detail.webp","shin:tibialis-raise":"assets/brand/exercises/generated/shin-tibialis-raise-v2-detail.webp","toesit:toe-sit":"assets/brand/exercises/generated/toesit-toe-sit-v2-detail.webp","curl:towel-curl-hold-at-90":"assets/brand/exercises/generated/curl-towel-curl-hold-at-90-v2-detail.webp","frog:frog-stretch-rocks":"assets/brand/exercises/generated/frog-frog-stretch-rocks-v2-detail.webp","push:wall-push-up":"assets/brand/exercises/generated/push-wall-push-up-v2-detail.webp","push:knee-push-up":"assets/brand/exercises/generated/push-knee-push-up-v2-detail.webp","hold:knee-push-up-bottom-hold":"assets/brand/exercises/generated/push-knee-push-up-v2-detail.webp","push:diamond-push-up":"assets/brand/exercises/generated/push-diamond-push-up-v2-detail.webp","push:archer-push-up":"assets/brand/exercises/generated/push-archer-push-up-v2-detail.webp","push:pseudo-planche-push-up":"assets/brand/exercises/generated/push-pseudo-planche-push-up-v2-detail.webp","dip:bench-dip-knees-bent":"assets/brand/exercises/generated/dip-bench-dip-knees-bent-v2-detail.webp","dip:support-hold":"assets/brand/exercises/generated/dip-support-hold-v2-detail.webp","dip:parallel-bar-dip":"assets/brand/exercises/generated/dip-parallel-bar-dip-v2-detail.webp","dip:negative-dip":"assets/brand/exercises/generated/dip-parallel-bar-dip-v2-detail.webp","dip:straight-bar-dip":"assets/brand/exercises/generated/dip-straight-bar-dip-v2-detail.webp","pull:scapular-pull":"assets/brand/exercises/generated/pull-scapular-pull-v2-detail.webp","hang:dead-hang":"assets/brand/exercises/generated/pull-scapular-pull-v2-detail.webp","pull:jumping-pull-up":"assets/brand/exercises/generated/pull-jumping-pull-up-v2-detail.webp","pull:archer-pull-up":"assets/brand/exercises/generated/pull-archer-pull-up-v2-detail.webp","pull:l-sit-pull-up":"assets/brand/exercises/generated/pull-l-sit-pull-up-v2-detail.webp","row:doorway-row":"assets/brand/exercises/generated/row-doorway-row-v2-detail.webp","row:bent-knee-table-row":"assets/brand/exercises/generated/row-bent-knee-table-row-v2-detail.webp","row:feet-elevated-row":"assets/brand/exercises/generated/row-feet-elevated-row-v2-detail.webp","row:archer-row":"assets/brand/exercises/generated/row-archer-row-v2-detail.webp","row:tuck-front-lever":"assets/brand/exercises/generated/row-tuck-front-lever-v2-detail.webp","row:advanced-tuck-front-lever":"assets/brand/exercises/generated/row-advanced-tuck-front-lever-v2-detail.webp","squat:assisted-squat":"assets/brand/exercises/generated/squat-assisted-squat-v2-detail.webp","squat:split-squat":"assets/brand/exercises/generated/squat-split-squat-v2-detail.webp","squat:bulgarian-split-squat":"assets/brand/exercises/generated/squat-bulgarian-split-squat-v2-detail.webp","squat:assisted-pistol-squat":"assets/brand/exercises/generated/squat-assisted-pistol-squat-v2-detail.webp","squat:pistol-squat":"assets/brand/exercises/generated/squat-pistol-squat-v2-detail.webp","core:dead-bug":"assets/brand/exercises/generated/core-dead-bug-v2-detail.webp","core:hollow-hold":"assets/brand/exercises/generated/core-hollow-hold-v2-detail.webp","core:lying-leg-raise":"assets/brand/exercises/generated/core-lying-leg-raise-v2-detail.webp","core:hanging-knee-raise":"assets/brand/exercises/generated/core-hanging-knee-raise-v2-detail.webp","core:hanging-leg-raise":"assets/brand/exercises/generated/core-hanging-leg-raise-v2-detail.webp","core:l-sit":"assets/brand/exercises/generated/core-l-sit-v2-detail.webp","hinge:glute-bridge":"assets/brand/exercises/generated/hinge-glute-bridge-v2-detail.webp","hinge:single-leg-glute-bridge":"assets/brand/exercises/generated/hinge-single-leg-glute-bridge-v2-detail.webp","hinge:elevated-single-leg-bridge":"assets/brand/exercises/generated/hinge-elevated-single-leg-bridge-v2-detail.webp","hinge:nordic-curl":"assets/brand/exercises/generated/hinge-nordic-curl-v2-detail.webp","hinge:nordic-curl-negative":"assets/brand/exercises/generated/hinge-nordic-curl-v2-detail.webp","knee:wall-sit":"assets/brand/exercises/generated/knee-wall-sit-v2-detail.webp","knee:spanish-squat-hold":"assets/brand/exercises/generated/knee-spanish-squat-hold-v2-detail.webp","hips:horse-stance":"assets/brand/exercises/generated/hips-horse-stance-v2-detail.webp","hips:cossack-squat":"assets/brand/exercises/generated/hips-cossack-squat-v2-detail.webp","hips:single-leg-rdl":"assets/brand/exercises/generated/hips-single-leg-rdl-v2-detail.webp","carry:suitcase-carry":"assets/brand/exercises/generated/carry-suitcase-carry-v2-detail.webp","carry:gunwalk-carry":"assets/brand/exercises/generated/carry-gunwalk-carry-v2-detail.webp","carry:bear-hug-carry":"assets/brand/exercises/generated/carry-bear-hug-carry-v2-detail.webp","carry:pinch-carry":"assets/brand/exercises/generated/carry-pinch-carry-v2-detail.webp","carry:double-overhead-carry":"assets/brand/exercises/generated/carry-double-overhead-carry-v2-detail.webp","bear:bear-crawl":"assets/brand/exercises/generated/bear-bear-crawl-v2-detail.webp","crab:crab-hold":"assets/brand/exercises/generated/crab-crab-hold-v2-detail.webp","openbook:open-book-stretch":"assets/brand/exercises/generated/openbook-open-book-stretch-v2-detail.webp","kneewall:knee-to-wall-ankle-stretch":"assets/brand/exercises/generated/kneewall-knee-to-wall-ankle-stretch-v2-detail.webp","ninety:90-90-hip-switches":"assets/brand/exercises/generated/ninety-90-90-hip-switches-v2-detail.webp","ankle:slow-step-calf-raise":"assets/brand/exercises/generated/ankle-slow-step-calf-raise-v2-detail.webp","ankle:split-stance-calf-raise":"assets/brand/exercises/generated/ankle-split-stance-calf-raise-v2-detail.webp","ankle:single-leg-calf-raise-5s-top-hold":"assets/brand/exercises/generated/ankle-single-leg-calf-raise-5s-top-hold-v2-detail.webp","ankle:single-leg-calf-eccentric":"assets/brand/exercises/generated/ankle-single-leg-calf-eccentric-v2-detail.webp","ankle:rope-less-jump-rope":"assets/brand/exercises/generated/ankle-rope-less-jump-rope-v2-detail.webp","ankle:single-leg-pogo-hops":"assets/brand/exercises/generated/ankle-single-leg-pogo-hops-v2-detail.webp"};
const GENERATED_PHOTO_KEYS=new Set(["groin:copenhagen-plank-knee-on-bench","groin:copenhagen-plank-foot-on-bench","shin:tibialis-raise","toesit:toe-sit","curl:towel-curl-hold-at-90","frog:frog-stretch-rocks","push:wall-push-up","push:knee-push-up","hold:knee-push-up-bottom-hold","push:diamond-push-up","push:archer-push-up","push:pseudo-planche-push-up","dip:bench-dip-knees-bent","dip:support-hold","dip:parallel-bar-dip","dip:negative-dip","dip:straight-bar-dip","pull:scapular-pull","hang:dead-hang","pull:jumping-pull-up","pull:archer-pull-up","pull:l-sit-pull-up","row:doorway-row","row:bent-knee-table-row","row:feet-elevated-row","row:archer-row","row:tuck-front-lever","row:advanced-tuck-front-lever","squat:assisted-squat","squat:split-squat","squat:bulgarian-split-squat","squat:assisted-pistol-squat","squat:pistol-squat","core:dead-bug","core:hollow-hold","core:lying-leg-raise","core:hanging-knee-raise","core:hanging-leg-raise","core:l-sit","hinge:glute-bridge","hinge:single-leg-glute-bridge","hinge:elevated-single-leg-bridge","hinge:nordic-curl","hinge:nordic-curl-negative","knee:wall-sit","knee:spanish-squat-hold","hips:horse-stance","hips:cossack-squat","hips:single-leg-rdl","carry:suitcase-carry","carry:gunwalk-carry","carry:bear-hug-carry","carry:pinch-carry","carry:double-overhead-carry","bear:bear-crawl","crab:crab-hold","openbook:open-book-stretch","kneewall:knee-to-wall-ankle-stretch","ninety:90-90-hip-switches","ankle:slow-step-calf-raise","ankle:split-stance-calf-raise","ankle:single-leg-calf-raise-5s-top-hold","ankle:single-leg-calf-eccentric","ankle:rope-less-jump-rope","ankle:single-leg-pogo-hops","push:push-up","squat:bodyweight-squat","core:plank","core:side-plank","dip:bench-dip-legs-straight","swing:kettlebell-swing","hipflex:half-kneeling-hip-flexor-stretch","hams:contract-relax-hamstring-stretch","push:incline-push-up","pull:flexed-arm-hang","pull:negative-pull-up","pull:pull-up","hold:push-up-bottom-hold"]);
function brandMark(){return '<img class="brand-symbol" src="assets/brand/ladder-mark-v3.svg" alt="" width="36" height="36">';}
function exerciseThumbnail(t,level=lvlOf(t)){
 if(t.custom)return '<span class="exercise-thumb custom-thumb" aria-hidden="true">Custom</span>';
 const src=thumbOf(t,level);
 return `<span class="exercise-thumb is-photo" aria-hidden="true"><img src="${src}" alt="" width="360" height="240" loading="lazy" decoding="async"></span>`;
}
function exerciseFigure(t,level=lvlOf(t)){
 if(t.custom)return '';
 const st=spec(t,level),generated=GENERATED_PHOTO_KEYS.has(keyOf(t,level)),label=generated?'AI-generated pose reference':'Exercise photograph';
 return `<figure class="exercise-reference"><img class="technique-art" src="${imgOf(t,level)}" alt="${esc(st[0])} · ${label}" width="960" height="640" loading="lazy" decoding="async"><figcaption>${label}</figcaption></figure>`;
}

function miniRow(t, kind){
  const lvl=sessionLevel(t), st=spec(t,lvl), last=lastFor(t.id);
  const sub = kind==="done" ? `Done ${ago(last.ts)} · ${last.sets.join(" · ")}${unit(st[4])}`
    : last ? `Last done ${ago(last.ts)} · about ${Math.round(minutesFor(t))} min` : `New · about ${Math.round(minutesFor(t))} min`;
  const same = slug(st[0])===slug(t.name);
  return `<button class="mini${kind==="done"?" done-row":""}" data-act="open" data-t="${t.id}">
    ${exerciseThumbnail(t,lvl,false)}
    <span class="mini-t"><b>${esc(st[0])}${focusOf(t.id)==="more"?` <span class="star" title="More often">★</span>`:""}</b><span>${same?"":esc(t.name)+" · "}${targetText(st)}</span><span class="${kind==="done"?"ok":""}">${sub}</span></span>
    <span class="chev">${kind==="done"?"Again":"Open"}</span></button>`;
}
function currentFilterName(){
  if(filter==="All") return "Everything";
  if(filter.startsWith("r:")) return state.routines.find(r=>"r:"+r.id===filter)?.name || "Everything";
  return filter;
}
function viewToday(){
  const shown=allTracks().filter(t=>!isHidden(t.id));
  const routine = filter.startsWith("r:") ? state.routines.find(r=>"r:"+r.id===filter) : null;
  if(filter.startsWith("r:") && !routine && sync!=="starting" && sync!=="syncing") filter="All";
  const vis = routine ? routine.items.map(findTrack).filter(t=>t&&!isHidden(t.id))
    : shown.filter(t=>filter==="All"||groupOf(t)===filter);
  const nextWorkoutSettings=workoutSettingsAreDeferred();
  const top = `<div class="planbar">
      <div class="minrow"><span class="label">Minutes</span><div class="seg mins" role="group" aria-label="Minutes you have">${MIN_OPTS.map(m=>`<button data-ui="min" data-m="${m}" aria-pressed="${minutes===m}" aria-label="${m?m+" minutes":"All moves"}">${m||"All"}</button>`).join("")}</div></div>
      <button class="showbtn" data-ui="sheet" aria-haspopup="dialog">${nextWorkoutSettings?'Next workout':'Showing'}: <b>${esc(currentFilterName())}</b> ▾</button>
    </div>`;
  if(!vis.length&&focusRun?.phase!=='paused'&&!focusRun?.items?.some(x=>findTrack(x.id)&&(!x.entry&&(x.values?.length||x.restartAfter||sessionHasDraft(x))||x.entry&&(focusRun.phase!=='finished'||!state.log.some(e=>entryId(e)===x.entry))))&&!hold?.focus&&focusRun?.phase!=='rest'){
    return top+`<div class="card empty"><img src="assets/brand/ladder-mark-v3.svg" alt=""><h2>Nothing to show</h2><p>${routine&&routine.items.length?"Every move in this routine is hidden. Add them back on the Exercises tab.":routine?"This routine has no moves yet. Edit it on the Exercises tab.":filter==="All"?"Everything is hidden. Add moves back on the Exercises tab.":`Every ${esc(filter)} move is hidden. Add them back on the Exercises tab.`}</p></div>`;
  }
  const compatible=compatibleTracks(vis),report=coachingPlan(compatible);report.equipmentExcluded=vis.length-compatible.length;const plan=report.selected.map(x=>findTrack(x.id));
  const recent=report.recent.map(findTrack),available=report.available.map(findTrack);
  ensureFocus(plan,report);
  const frozenIds=new Set(focusRun.items.flatMap(x=>[x.id,...(x.swap?[x.swap.original.id]:[])]));
  const more=available.filter(t=>!frozenIds.has(t.id));
  const view=focusView(plan,top,more,recent);
  return view;
}

function sheet(){
  if(!sheetOpen) return "";
  const shown=allTracks().filter(t=>!isHidden(t.id));
  const groups=["Strength","Tendon","Mobility","Stretch","Weights","Custom"].filter(g=>shown.some(t=>groupOf(t)===g));
  const opt=(f,label,sub)=>`<button class="opt" data-ui="pick" data-f="${esc(f)}" aria-pressed="${filter===f}"><b>${esc(label)}</b>${sub?`<span>${esc(sub)}</span>`:""}</button>`;
  return `<dialog id="workoutFilterSheet" class="sheet" aria-labelledby="workoutFilterTitle">
    <div class="sheet-head"><h2 id="workoutFilterTitle">What to show</h2><button class="icon" data-ui="close" aria-label="Close workout selection">✕</button></div>
    <div class="label">Type</div><div class="opts">${opt("All","Everything")}${groups.map(g=>opt(g,g,shown.filter(t=>groupOf(t)===g).length+" moves")).join("")}</div>
    <div class="label sect">Routines</div><div class="opts">${state.routines.map(r=>opt("r:"+r.id,r.name,r.items.map(id=>findTrack(id)).filter(t=>t&&!isHidden(t.id)).length+" moves")).join("")||`<p class="muted">No routines yet.</p>`}</div>
    <button class="ghost" data-ui="routines" style="margin-top:8px">Make or edit routines</button>
  </dialog>`;
}
function focusWorkoutSelectionReturn(){
  const target=$('#workoutToolsButton')||$('#focusPrimary')||$('#viewTitle');
  if(target){if(!target.matches('button,a,input,select,textarea,[tabindex]'))target.tabIndex=-1;target.focus({preventScroll:true});}
}
function closeFilterSheet(){
  const dialog=$('#workoutFilterSheet');if(dialog?.open)dialog.close();
  sheetOpen=false;render();focusWorkoutSelectionReturn();
}
function mountFilterSheet(){
  const dialog=$('#workoutFilterSheet');if(!sheetOpen||!dialog)return;
  dialog.addEventListener('cancel',e=>{e.preventDefault();closeFilterSheet();});
  dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeFilterSheet();});
  dialog.showModal();
  (dialog.querySelector('.opt[aria-pressed="true"]')||dialog.querySelector('button'))?.focus();
}

function libraryFilters(tracks){return '<div class="library-filters" role="group" aria-label="Exercise category">'+['All','Strength','Tendon','Mobility','Stretch','Weights','Custom'].filter(g=>g==='All'||g===exCategory||tracks.some(t=>groupOf(t)===g)).map(g=>`<button type="button" data-ui="category" data-category="${g}" aria-label="${{Tendon:'Tendons & joints',Weights:'Carries & weights'}[g]||g}" aria-pressed="${exCategory===g}">${{Tendon:'Joints',Stretch:'Stretch',Weights:'Weights'}[g]||g}</button>`).join('')+'</div>';}
function controls(t){
  const f=focusOf(t.id), n=spec(t)[1],pendingCustom=t.custom?focusRun?.items.find(x=>x.id===t.id&&!x.entry):null,pendingCustomSets=sessionRecordedCount(pendingCustom),pendingCustomDraft=sessionHasDraft(pendingCustom);
  const seg=["less","normal","more"].map(k=>`<button type="button" data-act="focus" data-t="${t.id}" data-f="${k}" aria-pressed="${f===k}">${k==="less"?"Lower priority":k==="more"?"Higher priority":"Balanced"}</button>`).join("");
  return `<div class="ctl lui">
    <div class="ctl-row"><span class="label">Workout priority</span><div class="seg" role="group" aria-label="Workout priority for ${esc(t.name)}" aria-describedby="priority-help-${t.id}">${seg}</div><p class="priority-help" id="priority-help-${t.id}">Choose how often this movement is picked relative to others. Your sets and weekly target stay the same.</p></div>
    <div class="ctl-row"><span class="label">Sets per workout</span><div class="mini-step lui-stepper"><button type="button" class="lui-button" data-control="stepper" data-act="setsDec" data-t="${t.id}" aria-label="Fewer sets for ${esc(t.name)}" ${n<=1?'disabled':''}>−</button><div class="lui-field set-count-field"><input id="sets-${t.id}" data-set-count="${t.id}" type="number" inputmode="numeric" min="1" max="6" step="1" value="${n}" aria-label="Sets per workout for ${esc(t.name)}"></div><button type="button" class="lui-button" data-control="stepper" data-act="setsInc" data-t="${t.id}" aria-label="More sets for ${esc(t.name)}" ${n>=6?'disabled':''}>+</button></div>
      </div><div class="ctl-visibility">${t.custom?`<button class="danger lui-button" data-control="destructive" data-variant="danger" data-act="del" data-t="${t.id}" aria-describedby="delete-help-${t.id}" aria-label="${confirmDel===t.id?'Confirm delete':'Delete exercise'}: ${esc(t.name)}">${confirmDel===t.id?"Confirm delete":"Delete exercise"}</button>`:`<button class="lui-button" data-control="secondary" data-act="hide" data-t="${t.id}" aria-label="Hide ${esc(t.name)} from Today">Hide from Today</button>`}<small${t.custom?` id="delete-help-${t.id}"`:''}${t.custom&&confirmDel===t.id?' role="alert"':''}>${t.custom?(confirmDel===t.id&&(pendingCustomSets||pendingCustomDraft)?`Deleting also removes this exercise’s ${pendingCustomSets?pendingCustomSets+' unfinished '+(pendingCustomSets===1?'set':'sets'):''}${pendingCustomSets&&pendingCustomDraft?' and ':''}${pendingCustomDraft?'edited set draft':''}. Your other unfinished exercises and saved history stay.`:'Deleting removes this custom exercise.'):'Hidden exercises keep their progress.'}</small></div>
  </div>`;
}
let editing=null; // {id,name,items:Set,offered:Set}
function routinesCard(tracks){
  if(editing){
    const groups=["Strength","Tendon","Mobility","Stretch","Weights","Custom"];
    const selected=tracks.filter(t=>editing.items.has(t.id));
    return `<section class="card routine-editor" id="routineEditor" aria-labelledby="routineEditorTitle"><div class="routine-editor-header"><h2 id="routineEditorTitle">${editing.id?"Edit routine":"New routine"}</h2><p>Choose the exercises you want together. Saving opens this routine on Today.</p></div>
      <div class="addform"><label for="rName">Routine name</label><input id="rName" maxlength="30" value="${esc(editing.name)}" placeholder="e.g. Morning movement" autocomplete="off" aria-describedby="routineValidation"></div>
      <p class="routine-selection-summary" id="routineSelection" role="status" aria-live="polite"><b><span id="rCount">${selected.length}</span> selected</b><span id="routineSelectionHint">${selected.some(t=>isHidden(t.id))?'Hidden exercises stay in this routine, but do not appear on Today.':'Select at least one exercise. Each uses your current step and set count.'}</span></p>
      ${groups.map(g=>{ const ts=tracks.filter(t=>groupOf(t)===g&&(!isHidden(t.id)||editing.offered.has(t.id))); if(!ts.length) return "";
        return `<fieldset class="routine-pick-group"><legend class="label">${esc(g)}</legend><div class="picks">${ts.map(t=>`<label class="pick"><input type="checkbox" data-rt="${t.id}" ${editing.items.has(t.id)?"checked":""}>${exerciseThumbnail(t)}<span class="routine-pick-copy"><b>${esc(t.name)}</b><small>${isHidden(t.id)?'Hidden from Today':esc(spec(t)[0])}</small></span></label>`).join("")}</div></fieldset>`; }).join("")}
      <p class="routine-validation" id="routineValidation" role="alert">${esc(editing.error||'')}</p>
      ${editing.cancelPending?`<div class="routine-discard" role="group" aria-label="Unsaved routine changes"><p>Discard your unsaved changes?</p><button data-ract="keep">Keep editing</button><button class="danger" data-ract="discard">Discard changes</button></div>`:''}
      <div class="sticky-actions"><button class="ghost" data-ract="cancel">Cancel</button><button class="primary" data-ract="save">Save &amp; use routine</button></div>
      ${editing.id?`<button class="danger" style="margin-left:0;align-self:flex-start" data-ract="delete" aria-label="${confirmDel==='r:'+editing.id?'Tap again to delete':'Delete routine'}: ${esc(editing.name)}">${confirmDel==="r:"+editing.id?"Tap again to delete":"Delete routine"}</button>`:""}
    </section>`;
  }
  if(!routinesOpen) return `<section class="card" id="routinesCard"><button class="exrow plain" data-ui="rtoggle" aria-expanded="false"><span class="mini-t"><b>Your routines <span class="routine-count">${state.routines.length}</span></b></span><span class="chev">▾</span></button></section>`;
  return `<section class="card" id="routinesCard"><div class="track-head"><h2>Routines</h2><button class="ghost small" data-ract="new">+ New</button><button class="icon" data-ui="rtoggle" aria-expanded="true" aria-label="Collapse routines">▴</button></div>
    <div class="stack" style="gap:6px">${state.routines.map(r=>`<div class="rrow"><span><b>${esc(r.name)}</b><span>${r.items.length} ${r.items.length===1?'exercise':'exercises'} · ${esc(r.items.map(id=>findTrack(id)?.name).filter(Boolean).join(", ")||"No moves yet")}</span></span><button data-ract="edit" data-r="${esc(r.id)}" aria-label="Edit ${esc(r.name)}">Edit</button></div>`).join("") || `<p class="muted">No routines yet.</p>`}</div></section>`;
}
const LIBRARY_HERO_IMAGES = [
 "assets/brand/studio-recovery-v3-small.webp",
 'assets/brand/studio-reset-v2-small.webp',
 'assets/brand/editorial-hero-v1-small.webp',
 'assets/brand/exercises/generated/carry-suitcase-carry-v2-detail.webp',
 'assets/brand/exercises/generated/squat-bulgarian-split-squat-v2-detail.webp'
];
let libraryHeroIndex=-1;
function rotateLibraryHero(){
 const previous=Number(store.get('bwl-library-hero','-1'));
 libraryHeroIndex=(Number.isInteger(previous)&&previous>=-1&&previous<LIBRARY_HERO_IMAGES.length?previous+1:0)%LIBRARY_HERO_IMAGES.length;
 store.set('bwl-library-hero',String(libraryHeroIndex));
}
let libraryPanel=null, libraryReturn=null;
const customExerciseDefaults=()=>({cName:'',cType:'reps',cMin:'8',cMax:'15',cSets:'3'});
let customExerciseDraft=customExerciseDefaults();
function captureCustomExerciseField(input){if(input.closest('#addForm')&&Object.hasOwn(customExerciseDraft,input.id))customExerciseDraft[input.id]=input.value;}
function closeLibraryPanel(){
  const d=$('#librarySheet');if(!d)return;
  if(d.open&&d.close)d.close();
  const content=d.querySelector('[data-library-content]');if(content){if(content.dataset.dynamicGuide)content.remove();else $('#libraryPanelStore').append(content);}
  d.remove();libraryPanel=null;document.body.classList.remove('library-sheet-open');
  const trigger=libraryReturn?.dataset.panel;
  (document.querySelector(`[data-panel="${trigger}"]`)||document.querySelector('[data-panel="custom"]'))?.focus({preventScroll:true});
}
function mountLibraryPanel(){
  document.body.classList.remove('library-sheet-open');
  if(!libraryPanel||tab!=='ladders')return;
  let content=document.querySelector(`[data-library-content="${libraryPanel}"]`);
  if(libraryPanel.startsWith('guide-')){const match=libraryPanel.slice(6).match(/^(.*?)(?:-(\d+))?$/),t=match&&findTrack(match[1]);if(t){const i=match[2]===undefined?lvlOf(t):Number(match[2]);if(t.steps[i]){content=document.createElement('section');content.dataset.libraryContent=libraryPanel;content.dataset.dynamicGuide='true';content.innerHTML=`<h3>${esc(spec(t,i)[0])}</h3>${techniqueContent(t,i)}`;}}}
  if(!content){libraryPanel=null;return;}
  const d=document.createElement('dialog');d.id='librarySheet';d.className='workout-tools library-sheet';d.setAttribute('aria-labelledby','libraryPanelTitle');
  const title=libraryPanel==='custom'?'Add an exercise':libraryPanel==='hidden'?'Hidden exercises':libraryPanel.startsWith('guide-')?'Technique':'Training settings';
  d.innerHTML=`<div class="workout-tools-head"><h2 id="libraryPanelTitle" tabindex="-1">${title}</h2><button data-ui="libraryclose" aria-label="Close ${title.toLowerCase()}">×</button></div><div class="workout-tools-body"></div>`;
  d.querySelector('.workout-tools-body').append(content);
  if(libraryPanel.startsWith('settings-')||libraryPanel==='hidden'){const done=document.createElement('button');done.type='button';done.className='primary';done.dataset.ui='libraryclose';done.textContent='Done';d.querySelector('.workout-tools-body').append(done);}
  $('#view').append(d);
  d.addEventListener('cancel',e=>{e.preventDefault();closeLibraryPanel();});
  d.addEventListener('click',e=>{if(e.target===d)closeLibraryPanel();});
  if(d.showModal)d.showModal();else d.setAttribute('open','');
  document.body.classList.add('library-sheet-open');
  applyComponentSystem(d);(libraryPanel==='custom'?$('#cName'):$('#libraryPanelTitle'))?.focus({preventScroll:true});
}
function viewLadders(){
  if(libraryHeroIndex<0)rotateLibraryHero();
  const tracks=allTracks(), shown=tracks.filter(t=>!isHidden(t.id)), hidden=tracks.filter(t=>isHidden(t.id));
  if(editing) return `<div class="stack">${routinesCard(tracks)}</div>`;
  let html=`<div class="stack"><section class="library-intro"><div class="library-brand"><img src="${LIBRARY_HERO_IMAGES[libraryHeroIndex]}" alt="" width="800" height="450"><div><p class="label">Room to grow</p><h2>Your next good move.</h2><button class="library-setup" data-ui="setup">Edit your setup <span aria-hidden="true">→</span></button></div></div></section>${routinesCard(tracks)}
    <div class="search"><label for="exSearch" class="sr">Find an exercise</label><input id="exSearch" type="search" placeholder="Find an exercise" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" value="${esc(exQuery)}"></div>
    ${libraryFilters(shown)}<p class="search-status" id="exSearchStatus" role="status" aria-atomic="true" hidden></p>
    <section class="search-empty" id="exNone" hidden><h2>No exercises found.</h2><p>Try another category or search for a movement like push-up or calf.</p><button data-ui="clearsearch">Reset filters</button></section>`;
  for(const g of ["Strength","Tendon","Mobility","Stretch","Weights","Custom"]){
    const ts=shown.filter(t=>groupOf(t)===g); if(!ts.length) continue;
    html+=`<div class="label sect" data-grp="${g}">${g}</div>`;
    html+=ts.map(t=>{
      const lvl=lvlOf(t), st=spec(t,lvl), open=expandedEx.has(t.id);
      const words=esc([t.name,g,...t.steps.map(x=>x[0])].join(" ").toLowerCase());
      const row=`<button class="exrow" data-ui="ex" data-t="${t.id}" aria-expanded="${open}"${open?"":` data-sr="${words}" data-g="${g}"`}>${exerciseThumbnail(t)}
        <span class="mini-t"><b>${esc(t.name)}${focusOf(t.id)!=="normal"?` <span class="muted">· ${focusOf(t.id)==="more"?"higher priority":"lower priority"}</span>`:""}</b><span>${t.custom?"Your own":`Step ${lvl+1}/${t.steps.length}`} · ${esc(st[0])}</span><span class="search-match-hint" data-search-track="${t.id}" hidden></span></span><span class="chev">${open?"▴":"▾"}</span></button>`;
      if(!open) return row;
      const list=t.custom ? "" : `<ol class="ladder">${t.steps.map((s2,i)=>`
        <li class="${i===lvl?"cur":i<lvl?"past":""}" data-step-name="${esc(s2[0])}"><span class="n">${i+1}</span>
        <div class="t"><b>${esc(s2[0])}</b><span>${targetText(s2)}${s2[6]!=="None"?" · "+esc(s2[6]):""}</span><button class="step-guide-button" data-ui="librarypanel" data-panel="guide-${t.id}-${i}" aria-haspopup="dialog" aria-label="Technique for ${esc(s2[0])}">Technique guide <span aria-hidden="true">→</span></button></div>
        ${i===lvl?`<span class="label" style="color:var(--accent)">Now</span>`:`<button data-act="set" data-t="${t.id}" data-l="${i}" aria-label="Start here: ${esc(t.name)} at ${esc(s2[0])}">Start here</button>`}</li>`).join("")}</ol>`;
      return `<section class="card exopen" data-sr="${words}" data-g="${g}">${row}<div class="library-current"><p data-track-prescription="${t.id}">${targetText(st)}</p><p class="cue">${esc(st[5])}</p><div class="library-detail-actions"><button class="library-howto" data-ui="librarypanel" data-panel="guide-${t.id}" aria-haspopup="dialog" aria-label="How to do ${esc(st[0])}">How to <span aria-hidden="true">→</span></button><button data-ui="librarypanel" data-panel="settings-${t.id}" aria-haspopup="dialog" aria-label="Training settings for ${esc(t.name)}">Training settings</button></div></div>${list?`<details class="library-progression"${exQuery.trim()?' open':''}><summary>Explore ${t.steps.length} steps</summary>${list}</details>`:''}</section>`;
    }).join("");
  }
  html+=`<div class="library-actions"><button data-ui="librarypanel" data-panel="custom" aria-haspopup="dialog"><b>Add an exercise</b><span>Track your own movement <span aria-hidden="true">＋</span></span></button>${hidden.length?`<button data-ui="librarypanel" data-panel="hidden" aria-haspopup="dialog"><b>Hidden exercises <span>${hidden.length}</span></b><span>Manage what appears on Today <span aria-hidden="true">→</span></span></button>`:''}</div><div id="libraryPanelStore" hidden>${shown.map(t=>`<div data-library-content="settings-${t.id}"><h3>${esc(t.name)}</h3><p class="cue">Preferences save now. Started workouts keep their saved exercises and targets.</p>${controls(t)}</div>`).join('')}`;
  if(hidden.length) html+=`<section data-library-content="hidden"><h3>Keep your library yours.</h3><p class="cue">These don't show on Today. Your progress is kept.</p><div class="stack" style="gap:8px">${hidden.map(t=>`
    <div class="hid">${exerciseThumbnail(t)}<span><b>${esc(t.name)}</b><span>${esc(spec(t)[0])}</span></span><button data-act="show" data-t="${t.id}" aria-label="Add ${esc(t.name)} back to Today">Add back</button></div>`).join("")}</div></section>`;
  html+=`<section class="custom-exercise" data-library-content="custom"><p class="cue">Anything you want to track: burpees, a stretch, a sport drill.</p>
    <form id="addForm" class="addform lui" novalidate>
      <div class="lui-field"><label for="cName">Name <span class="muted" id="cCount">${customExerciseDraft.cName.length}/40</span></label><input id="cName" required maxlength="40" placeholder="e.g. Burpees" autocomplete="off" value="${esc(customExerciseDraft.cName)}"></div>
      <div class="grid3">
        <div class="lui-field"><label for="cType">Measure in</label><select id="cType"><option value="reps"${customExerciseDraft.cType==='reps'?' selected':''}>Repetitions</option><option value="sec"${customExerciseDraft.cType==='sec'?' selected':''}>Seconds</option></select></div>
        <div class="lui-field"><label for="cMin">Start at</label><input id="cMin" type="number" min="1" max="9999" step="1" inputmode="numeric" value="${esc(customExerciseDraft.cMin)}" required></div>
        <div class="lui-field"><label for="cMax">Level up at</label><input id="cMax" type="number" min="1" max="9999" step="1" inputmode="numeric" value="${esc(customExerciseDraft.cMax)}" required></div>
      </div>
      <div class="lui-field"><label for="cSets">Sets</label><input id="cSets" type="number" min="1" max="6" step="1" inputmode="numeric" value="${esc(customExerciseDraft.cSets)}" required><small>Choose 1–6 sets. You can adjust this later.</small></div>
      <p class="custom-draft-note">Your draft stays here while you explore the app. Add it before refreshing or closing this page.</p><div class="custom-draft-actions"><button class="primary lui-button" data-control="primary" data-variant="primary" type="submit">Add exercise</button><button class="ghost lui-button" type="button" data-custom-discard>Discard draft</button></div>
    </form></section></div>`;
  return html+`<p class="photo-credit-note">Exercise images follow your selected step. Includes AI-generated pose references. <button class="photo-credit-link" data-photo-credits>Photo credits</button></p></div>`;
}

function weekStart(d){ const x=new Date(d); x.setHours(0,0,0,0); const day=(x.getDay()+6)%7; x.setDate(x.getDate()-day); return x; }
function spark(entries){
  // total reps or seconds per session, oldest → newest; a new colour where the step changed
  const vals=entries.map(e=>e.sets.reduce((a,b)=>a+b,0)); const W=120,H=32,max=Math.max(...vals,1),min=Math.min(...vals,0);
  const x=i=>vals.length<2?W/2:4+i*(W-8)/(vals.length-1), y=v=>H-4-(H-8)*((v-min)/((max-min)||1));
  const pts=vals.map((v,i)=>`${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const marks=entries.map((e,i)=>i>0&&e.k!==entries[i-1].k?`<line x1="${x(i)}" x2="${x(i)}" y1="2" y2="${H-2}" stroke="var(--good)" stroke-dasharray="2 2"/>`:"").join("");
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">${marks}<polyline points="${pts}" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round"/><circle cx="${x(vals.length-1)}" cy="${y(vals[vals.length-1])}" r="3" fill="var(--accent)"/></svg>`;
}
// Compare totals only within the same step and recorded set count.
function personalBests(log=state.log){
  const groups=new Map();
  for(const e of [...log].sort((a,b)=>a.ts-b.ts)){
    if(!stepByKey(e.k))continue;
    const key=e.k+'|'+e.sets.length;
    if(!groups.has(key))groups.set(key,[]);groups.get(key).push(e);
  }
  const records=[];
  for(const entries of groups.values()){
    const total=e=>e.sets.reduce((a,b)=>a+b,0);
    let best=entries[0];
    for(const e of entries.slice(1))if(total(e)>total(best))best=e;
    if(best!==entries[0])records.push({entry:best,total:total(best),gain:total(best)-total(entries[0]),count:best.sets.length});
  }
  return records.sort((a,b)=>b.entry.ts-a.entry.ts);
}
function trainingDays(log=state.log){
  const days=new Map();
  for(const e of log){const key=dayOf(e.ts);if(!days.has(key))days.set(key,[]);days.get(key).push(e);}
  return [...days].sort((a,b)=>b[0].localeCompare(a[0])).map(([date,entries])=>({date,entries,exercises:new Set(entries.map(e=>e.t)).size,sets:entries.reduce((n,e)=>n+e.sets.length,0)}));
}
function viewHistory(){
  const pending=pendingWorkoutView();
  if(!state.log.length&&pending)return pending+'<section class="progress-pending-note"><h2>No completed exercises yet.</h2><p>Finish an exercise to start your completed history and personal bests.</p></section>';
  if(!state.log.length)return `<section class="progress-empty"><div class="progress-empty-art" aria-hidden="true"><img src="assets/brand/studio-recovery-v3-small.webp" alt="" width="800" height="450" decoding="async"></div><h2>${pending?"No completed exercises yet.":"No workouts yet."}</h2><p>Completed exercises, saved sets and personal bests appear here.</p>${pending?"":'<button class="primary" data-ui="gotoday">Go to Today</button>'}</section>`;
  const days=trainingDays(),start=weekStart(new Date()).getTime(),now=Date.now();
  const thisWeek=state.log.filter(e=>e.ts>=start&&e.ts<=now),weekDays=trainedDayCount(thisWeek,start,now),weekSets=thisWeek.reduce((n,e)=>n+e.sets.length,0);
  const weekBuckets=Array.from({length:7},(_,i)=>{const d=new Date(start);d.setDate(d.getDate()+i);const date=dayOf(+d),sets=thisWeek.filter(e=>dayOf(e.ts)===date).reduce((n,e)=>n+e.sets.length,0);return {date,label:d.toLocaleDateString(undefined,{weekday:'short'}),sets};});
  const weekMax=Math.max(1,...weekBuckets.map(d=>d.sets));
  const weekActivity=weekBuckets.map(({date,label,sets})=>`<div class="week-day${sets?' active':''}${date===dayOf(now)?' today':''}" role="listitem"${date===dayOf(now)?' aria-current="date"':''} aria-label="${fmtDate(date)}: ${sets} sets recorded"><span>${label}</span><span class="week-bar" style="--day-fill:${Math.round(sets/weekMax*100)}%" aria-hidden="true"><i></i></span><i class="week-count" aria-hidden="true">${sets||'–'}</i></div>`).join('');
  const records=personalBests();
  const timeline=days.slice(3,8).map(d=>`<li class="training-day"><span class="training-rung" aria-hidden="true"></span><div><time datetime="${d.date}">${fmtDate(d.date)}</time><span>${d.exercises} ${d.exercises===1?'exercise':'exercises'} · ${d.sets} ${d.sets===1?'set':'sets'}</span></div></li>`).join('');
  const latestEntry=[...state.log].sort((a,b)=>b.ts-a.ts)[0],latestStep=stepByKey(latestEntry.k);
  const latestValues=latestStep?latestEntry.sets.join(' · ')+' '+(isSec(latestStep.st[4])?'sec':'reps')+(latestStep.st[4].includes('each')?' per side':''):'';
  const recentPreview=days.slice(0,3).map((d,i)=>`<li class="training-day"><span class="training-rung" aria-hidden="true"></span><div><time datetime="${d.date}">${fmtDate(d.date)}</time><span>${d.exercises} ${d.exercises===1?'exercise':'exercises'} · ${d.sets} ${d.sets===1?'set':'sets'}</span>${i===0&&latestStep?`<div class="recent-exercise" data-latest-entry="${esc(entryId(latestEntry))}">${exerciseThumbnail(latestStep.t,latestStep.i)}<div><strong>${esc(latestStep.st[0])}</strong><p data-latest-values>${esc(latestValues)}</p></div></div>`:''}</div></li>`).join('');

  const latestSummary=latestStep?'Latest: '+latestStep.st[0]+' · '+latestEntry.sets.join(' · ')+' '+(isSec(latestStep.st[4])?'sec':'reps')+(latestStep.st[4].includes('each')?' per side':''):'Exercise trends and comparisons';
  const bestHtml=records.slice(0,4).map(({entry,total,count})=>{
    const f=stepByKey(entry.k),measure=isSec(f.st[4])?'seconds':'reps',side=f.st[4].includes('each')?' per side':'';
    return `<div class="personal-best" data-record="${esc(entry.k)}" data-count="${count}"><div class="record-heading">${exerciseThumbnail(f.t,f.i)}<h3>${esc(f.st[0])}</h3></div><p class="record-value">${total} <span>${measure}${side}</span></p><p class="record-context">${count}-set total · <time datetime="${dayOf(entry.ts)}">${fmtDate(dayOf(entry.ts))}</time></p></div>`;
  }).join('');
  const prog=allTracks().map(t=>{const es=state.log.filter(e=>e.t===t.id).sort((a,b)=>a.ts-b.ts);return es.length?{t,es}:null;}).filter(Boolean).sort((a,b)=>b.es.at(-1).ts-a.es.at(-1).ts);
  const progHtml=prog.map(({t,es})=>{
    const lvl=lvlOf(t),st=t.steps[lvl],atCur=es.filter(e=>e.k===keyOf(t,lvl)),last=atCur.at(-1);
    const comparable=last?atCur.filter(e=>e.sets.length===last.sets.length):[],first=comparable[0];
    let change='No saved sets on this step yet.',note='',positive=false;
    if(last){
      change=last.sets.join(' · ')+(isSec(st[4])?'s':' reps')+(st[4].includes('each')?' per side':'');
      if(comparable.length>=2){
        const gain=last.sets.reduce((a,b)=>a+b,0)-first.sets.reduce((a,b)=>a+b,0),measure=isSec(st[4])?'seconds':'reps',side=st[4].includes('each')?' per side':'';
        change=first.sets.join(' · ')+' → '+last.sets.join(' · ')+(isSec(st[4])?'s':' reps')+side;
        const baseline=first===atCur[0]?'since you started this step':'since your first '+last.sets.length+'-set result';
        note=gain>0?'+'+gain+' '+measure+side+' '+baseline:gain===0?'Holding steady. Same total as your first matching result.':Math.abs(gain)+' fewer '+measure+side+' than your first matching result.';positive=gain>0;
      }else note='First recorded '+last.sets.length+'-set result on this step.';
    }
    return `<div class="prow"><span class="mini-t"><b>${esc(st[0])}</b><span>${esc(change)}</span>${note?`<span class="progress-note${positive?' positive':''}">${esc(note)}</span>`:''}<span>${last?`${comparable.length} ${comparable.length===1?'matching result':'matching results'} · ${last.sets.length} ${last.sets.length===1?'set':'sets'}`:`Last logged: ${esc(stepByKey(es.at(-1).k)?.st[0]||'previous step')}`}</span></span>${comparable.length?spark(comparable.slice(-12)):''}</div>`;
  }).join('');
  const visibleDays=Math.min(historyDaysShown,days.length);
  const recent=days.slice(0,visibleDays).map(({date,entries})=>`<div class="hist-day" data-history-day="${date}"><span class="d">${fmtDate(date)}</span>${[...entries].sort((a,b)=>b.ts-a.ts).map(e=>{
    const f=stepByKey(e.k),id=entryId(e),tm=new Date(e.ts).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'}),sel=confirmDel==='e:'+id;
    return `<div class="e${sel?' sel':''}"><button class="erow" data-ui="selentry" data-id="${esc(id)}" aria-expanded="${sel}"><span class="history-entry-title">${f?esc(f.st[0]):'Removed exercise'}</span><span class="history-entry-meta">${tm}${e.mode==='light'?' · Lighter day':''}${hasRecordedWork(e)?'':' · Zero result'}</span><span class="history-entry-values">${e.sets.join(' · ')}${f?' '+(isSec(f.st[4])?'sec':'reps')+(f.st[4].includes('each')?' per side':''):''}${e.insteadOf?' · Instead of '+esc(stepByKey(e.insteadOf)?.st[0]||'original exercise'):''}</span><span class="history-entry-action">${sel?'Hide entry actions':'Entry actions'}</span></button>${sel?`<button class="xdel" data-ui="delentry" data-id="${esc(id)}">Delete</button>`:''}</div>`;
  }).join('')}</div>`).join('');
  return pending+`<div class="progress-page"><section class="progress-week" aria-label="This week"><p class="label">This week</p><div class="progress-stats"><div><b>${weekDays}</b><span>${weekDays===1?'day':'days'} trained</span></div><div><b>${weekSets}</b><span>sets recorded</span></div></div><div class="week-activity" role="list" tabindex="0" aria-label="Recorded sets by day">${weekActivity}</div><details class="week-legend progress-method"><summary>How days are counted</summary><p>A trained day includes at least one positive saved rep or hold. Zero results remain in your log and set totals.</p></details></section>
    <div class="progress-columns"><section class="progress-section"><h2>Personal bests</h2><p class="progress-caption">${records.length>4?'Most recent four. ':''}From saved history. Same step and set count.</p>${bestHtml||'<p class="records-empty">Your first improvement will appear here.</p>'}</section>
    <section class="progress-section recent-training"><h2>Recent training</h2><ol class="training-ladder">${recentPreview}</ol>${days.length>3?`<details class="compact-progress" id="trainingDays" ${progressSectionsOpen.has('trainingDays')?'open':''}><summary>Earlier training days <span>${Math.min(days.length-3,5)} earlier ${days.length===4?'day':'days'}</span></summary><ol class="training-ladder">${timeline}</ol>${days.length>8?`<p class="progress-caption">Showing the latest 8 of ${days.length} training days. Open Workout log below to see your complete history.</p>`:''}</details>`:''}</section></div>
    <details class="progress-section progress-exercises compact-progress" id="exerciseProgress" ${progressSectionsOpen.has('exerciseProgress')?'open':''}><summary>Your progress <span>${esc(latestSummary)}</span></summary><p class="progress-caption">Current exercise steps. Each trend compares the same number of sets.</p>${progHtml}</details>
    ${monthJourneyView()}<details class="progress-log" id="progressLog" ${progressLogOpen?'open':''}><summary>Workout log <span>View or remove saved entries</span></summary><p class="progress-caption" id="historyRange" role="status">Showing ${visibleDays} of ${days.length} training ${days.length===1?'day':'days'}. Tap an entry to remove it.</p>${recent}${visibleDays<days.length?'<button class="history-more" data-ui="olderhistory">Show older training days</button>':''}</details></div>`;
}
