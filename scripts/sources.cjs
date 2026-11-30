// Runs every scripts/sync-*.cjs. `--check` verifies that index.html matches all ui/ sources
// (used by CI); without it, each source is embedded into index.html.
const {spawnSync}=require('node:child_process'),fs=require('node:fs'),path=require('node:path');
const check=process.argv.includes('--check');
const scripts=fs.readdirSync(__dirname).filter(f=>/^sync-.*\.cjs$/.test(f)).sort();
if(check)scripts.push('build-controls-docs.cjs'); // generated docs must match the controls source too
let failed=0;
for(const f of scripts){
 const r=spawnSync(process.execPath,[path.join(__dirname,f),...(check?['--check']:[])],{encoding:'utf8'});
 const out=((r.stdout||'')+(r.stderr||'')).trim().split('\n'),ok=r.status===0;
 if(!ok)failed++;
 console.log(`${ok?'✓':'✗'} ${f}${ok?'':'\n   '+(out.find(l=>/^\w*Error:/.test(l))||out.at(-1))}`);
}
if(failed){console.log(`\n${failed} source check(s) failed. Run npm run sources:sync, review the diff, then commit.`);process.exit(1);}
