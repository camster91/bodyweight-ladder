// Embeds the app's main sections from ui/ into the ready-to-serve index.html.
// Edit the ui/ file, then run this (or `npm run sources:sync`). `--check` only verifies.
// Production still serves one dependency-free page; there is no build step at serve time.
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),file=path.join(root,'index.html');
const read=p=>fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n');
// [marker name, source file] in page order.
const BLOCKS=[
 ['APP_CSS','ui/app.css'],
 ['LIBRARY_CSS','ui/library.css'],
 ['EXERCISES','ui/exercises.js'],
 ['PROGRESS_DATA','ui/progress-data.js'],
 ['STORAGE','ui/storage-sync.js'],
 ['LOGIC','ui/logic.js'],
 ['VIEW_STATE','ui/view-state.js'],
 ['WORKOUT_TOOLS','ui/workout-tools.js'],
 ['VIEWS','ui/views.js'],
 ['SETUP','ui/setup.js'],
 ['APP_SHELL','ui/app-shell.js'],
 ['EVENTS','ui/events.js'],
 ['TIMERS','ui/timers.js'],
 ['BOOT','ui/boot.js'],
];
const html=read(file);let next=html;const stale=[];
for(const [name,src] of BLOCKS){
 const start=`/* LADDER_${name}_START */`,end=`/* LADDER_${name}_END */`;
 if(next.split(start).length!==2||next.split(end).length!==2)throw Error(`Expected exactly one ${start} and ${end} in index.html`);
 const before=next,source=read(path.join(root,src)).trimEnd();
 next=next.replace(new RegExp(`/\\* LADDER_${name}_START \\*/[\\s\\S]*?/\\* LADDER_${name}_END \\*/`),()=>start+'\n'+source+'\n'+end);
 if(next!==before)stale.push(src);
}
if(process.argv.includes('--check')){
 if(stale.length)throw Error('index.html differs from '+stale.join(', ')+'. Run node scripts/sync-app-sources.cjs');
 console.log('App sources match served HTML ('+BLOCKS.length+' sections)');
}else{if(next!==html)fs.writeFileSync(file,next);console.log(stale.length?'Embedded: '+stale.join(', '):'App sources already embedded');}
