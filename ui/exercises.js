const TRACKS = [
  {id:"push", name:"Push", steps:[
    ["Wall push-up",3,10,20,"reps","Hands on wall, body straight.","None"],
    ["Incline push-up",3,8,15,"reps","Hands on a counter or bench.","Counter"],
    ["Knee push-up",3,8,15,"reps","Hips in line with shoulders.","None"],
    ["Push-up",3,5,12,"reps","Chest to fist height, elbows at 45°.","None"],
    ["Diamond push-up",3,5,10,"reps","Under your chest, bring thumbs and index fingers together to form a diamond. Lower, then press back up.","None"],
    ["Archer push-up",3,5,8,"reps each side","Shift weight to one arm.","None"],
    ["Pseudo-planche push-up",3,5,8,"reps","Hands by hips, lean forward.","None"]]},
  {id:"dip", name:"Dip", steps:[
    ["Bench dip, knees bent",3,8,15,"reps","Hands on chair edge, elbows point back.","Chair"],
    ["Bench dip, legs straight",3,8,15,"reps","Heels on floor, hips close to chair.","Chair"],
    ["Support hold",3,10,30,"sec","Arms locked, shoulders pushed down.","Dip bars or 2 chairs"],
    ["Negative dip",3,3,6,"reps","Lower slowly in 5 seconds.","Dip bars or 2 chairs"],
    ["Parallel bar dip",3,5,8,"reps","Shoulders down to elbow height.","Dip bars"],
    ["Straight bar dip",3,5,8,"reps","Lean over the bar, press to lockout.","Bar"]]},
  {id:"pull", name:"Pull", img:["pull-1","pull-fah","pull-jump","pull-3","pull-4","pull-5","pull-6"], steps:[
    ["Scapular pull",3,5,10,"reps","Straight arms, pull shoulders down.","Bar"],
    ["Flexed-arm hang",3,10,30,"sec","Chin over the bar, elbows tucked. Hold still.","Bar"],
    ["Jumping pull-up",3,5,8,"reps","Jump to chin over bar, lower slowly.","Low bar"],
    ["Negative pull-up",3,3,6,"reps","Jump up, lower in 5 seconds.","Bar"],
    ["Pull-up",3,5,8,"reps","Chin over bar, full hang at bottom.","Bar"],
    ["Archer pull-up",3,3,5,"reps each side","Keep both hands gripping the bar. Pull toward one hand while the other arm stays straight along the bar.","Bar"],
    ["L-sit pull-up",3,3,6,"reps","Legs held straight out front.","Bar"]]},
  {id:"row", name:"Row", steps:[
    ["Doorway row",3,10,20,"reps","Grip the frame, lean back, pull.","Doorway"],
    ["Bent-knee table row",3,8,15,"reps","Feet flat, hips up, chest to edge.","Table"],
    ["Feet-elevated row",3,6,12,"reps","Heels on a chair, body level.","Table + chair"],
    ["Archer row",3,5,10,"reps each side","Pull to one hand, other arm straight.","Low bar"],
    ["Tuck front lever",3,10,30,"sec","Arms straight, back flat, knees tucked.","Bar"],
    ["Advanced tuck front lever",3,10,30,"sec","Hips open, back flat.","Bar"]]},
  {id:"squat", name:"Squat", steps:[
    ["Assisted squat",3,10,20,"reps","Hold a door frame for balance.","None"],
    ["Bodyweight squat",3,10,20,"reps","Hips below knees, heels down.","None"],
    ["Split squat",3,5,12,"reps each side","Back knee taps the floor.","None"],
    ["Bulgarian split squat",3,5,10,"reps each side","Back foot on a chair.","Chair"],
    ["Assisted pistol squat",3,3,6,"reps each side","Hold a post, one leg out front.","None"],
    ["Pistol squat",3,3,5,"reps each side","Full depth on one leg.","None"]]},
  {id:"core", name:"Core", img:["core-0","core-1","sideplank-0","core-2","core-3","core-4","core-5","core-6"], steps:[
    ["Dead bug",3,6,10,"reps each side","Low back pressed into floor.","None"],
    ["Plank",3,20,45,"sec","Squeeze glutes, ribs down. Too hard? Drop to your knees.","None"],
    ["Side plank",3,15,45,"sec each side","Elbow under shoulder, hips high, body straight.","None"],
    ["Hollow hold",3,10,30,"sec","Arms overhead, low back down.","None"],
    ["Lying leg raise",3,8,12,"reps","Slow down, no swinging.","None"],
    ["Hanging knee raise",3,8,12,"reps","Knees to chest from a bar.","Bar"],
    ["Hanging leg raise",3,5,10,"reps","Straight legs to hip height.","Bar"],
    ["L-sit",3,5,15,"sec","On floor, chairs, or parallettes.","None"]]},
  {id:"hinge", name:"Hinge", steps:[
    ["Glute bridge",3,10,20,"reps","Squeeze at the top for 1 second.","None"],
    ["Single-leg glute bridge",3,6,12,"reps each side","Hips stay level.","None"],
    ["Elevated single-leg bridge",3,6,12,"reps each side","Foot on a chair or couch.","Chair"],
    ["Nordic curl negative",3,3,5,"reps","Feet anchored, lower slowly.","Anchor"],
    ["Nordic curl",3,3,5,"reps","Lower and pull back up.","Anchor"]]},
  {id:"knee", name:"Knee tendon", group:"Tendon", img:["tendon-0","knee-1"], steps:[
    ["Wall sit",5,30,45,"sec","Thighs level, steady push. Rest 2 min between holds.","Wall"],
    ["Spanish squat hold",5,30,45,"sec","Band behind knees, shins vertical, sit back.","Band + post"]]},
  {id:"groin", name:"Groin tendon", group:"Tendon", img:["groin-0","groin-1"], steps:[
    ["Copenhagen plank, knee on bench",3,15,30,"sec each side","Top knee on bench, hips up in a straight line.","Bench"],
    ["Copenhagen plank, foot on bench",3,15,30,"sec each side","Top foot on bench, bottom leg lifted.","Bench"]]},
  {id:"hold", name:"Push-up hold", group:"Tendon", img:["push-2","push-3"], steps:[
    ["Knee push-up bottom hold",3,15,45,"sec","Chest an inch off the floor. Stay tight.","None"],
    ["Push-up bottom hold",3,15,45,"sec","Chest an inch off the floor, body straight.","None"]]},
  {id:"curl", name:"Biceps tendon", group:"Tendon", img:["curl-0"], steps:[
    ["Towel curl hold at 90°",5,20,45,"sec","Stand on a towel, elbows at 90°, pull up hard.","Towel"]]},
  {id:"hang", name:"Grip & shoulder", group:"Tendon", img:["pull-0"], steps:[
    ["Dead hang",3,30,60,"sec","Relax into it, shoulders stay active.","Bar"]]},
  {id:"hips", name:"Hips & balance", group:"Mobility", steps:[
    ["Horse stance",3,30,60,"sec","Knees over toes, breathe steadily. If knees cave in, rise higher.","None"],
    ["Cossack squat",3,5,10,"reps each side","Sit into one hip, other leg straight, toes up.","None"],
    ["Single-leg RDL",3,6,12,"reps each side","Hinge at the hip, back flat, reach to the floor.","None"]]},
  {id:"carry", name:"Carries", group:"Weights", steps:[
    ["Suitcase carry",3,30,60,"sec each side","One weight, one hand. Stay tall, don't lean.","Jug or bag"],
    ["Gunwalk carry",3,30,60,"sec","Elbows at 90°, weights in front, shoulders down.","2 jugs"],
    ["Bear hug carry",3,30,60,"sec","Hug it tight to your chest, spine tall.","Heavy bag"],
    ["Pinch carry",3,20,45,"sec","Pinch with fingers and thumb, no handles.","Heavy books or plates"],
    ["Double overhead carry",3,20,45,"sec","Arms locked overhead, ribs down.","2 jugs"]]},
  {id:"frog", name:"Frog stretch rocks", group:"Mobility", img:["frog-0"], steps:[
    ["Frog stretch rocks",2,10,20,"reps","Knees wide, rock hips back and forth slowly.","Mat"]]},
  {id:"bear", name:"Bear crawl", group:"Mobility", img:["bear-0"], steps:[
    ["Bear crawl",3,20,45,"sec","Knees an inch up, back flat, opposite hand and foot.","None"]]},
  {id:"crab", name:"Crab hold", group:"Mobility", img:["crab-0"], steps:[
    ["Crab hold",3,20,45,"sec","Hips up, chest open, squeeze glutes.","None"]]},
  {id:"toesit", name:"Toe sit", group:"Mobility", img:["toesit-0"], steps:[
    ["Toe sit",3,20,60,"sec","Barefoot, toes tucked, sit back on heels. Ease in.","None"]]},
  {id:"hipflex", name:"Hip flexor stretch", group:"Stretch", img:["stretch-0"], steps:[
    ["Half-kneeling hip flexor stretch",2,45,60,"sec each side","Chest tall, squeeze the back glute, don't arch.","Mat"]]},
  {id:"hams", name:"Hamstring stretch", group:"Stretch", img:["stretch-1"], steps:[
    ["Contract-relax hamstring stretch",3,3,5,"rounds each side","Press heel into towel 5–6 sec, relax, pull a little deeper.","Towel"]]},
  {id:"openbook", name:"Open book", group:"Stretch", img:["stretch-2"], steps:[
    ["Open book stretch",2,8,12,"reps each side","Knees stay pinned together. Rotate through the upper back.","Mat"]]},
  {id:"kneewall", name:"Ankle stretch", group:"Stretch", img:["stretch-3"], steps:[
    ["Knee-to-wall ankle stretch",2,10,15,"reps each side","Heel flat, knee tracks over the middle toes.","Wall"]]},
  {id:"ninety", name:"90/90 hips", group:"Stretch", img:["stretch-4"], steps:[
    ["90/90 hip switches",2,6,10,"reps each side","Both knees at 90°. Sit tall, switch side to side slowly.","Mat"]]},
  {id:"swing", name:"Kettlebell swing", group:"Weights", img:["swing-0"], steps:[
    ["Kettlebell swing",3,12,15,"reps","Hinge, then snap hips forward. Arms just guide it.","Kettlebell or jug"]]},
  {id:"ankle", name:"Calves (second heart)", group:"Tendon", img:["calf-0","calf-1","calf-2","tendon-3","tendon-4","tendon-5"], steps:[
    ["Slow step calf raise",3,12,15,"reps","3 sec down, hold 1 sec at bottom, squeeze 1 sec at top.","Step"],
    ["Split stance calf raise",3,10,12,"reps each side","Lunge stance, front knee stays bent the whole time.","Wall"],
    ["Single-leg calf raise, 5s top hold",3,8,10,"reps each side","Press up on one leg, hold the top for 5 seconds.","Wall"],
    ["Single-leg calf eccentric",3,8,15,"reps each side","Up on two feet, lower on one in 4 seconds.","Step"],
    ["Rope-less jump rope",4,20,30,"sec","Small, quick bounces on the balls of your feet.","None"],
    ["Single-leg pogo hops",3,10,20,"reps each side","Quiet landings, knee nearly straight.","None"]]},
  {id:"shin", name:"Shins", group:"Tendon", img:["tendon-2"], steps:[
    ["Tibialis raise",3,15,20,"reps","Back on wall, feet 10–12 in out. Toes to shins, lower slowly.","Wall"]]}
];
