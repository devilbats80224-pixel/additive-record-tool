// Recreate only the user-confirmed machine/additive definitions; no private record or photo.
const A=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium,webkit,devices}=require('playwright'),{exactIconRoute}=require('./fabhub-icon-route.cjs');
const data=require('./confirmed-guide-masters.json'),html=fs.readFileSync(path.join(__dirname,'../index.html'));
const server=http.createServer((q,r)=>q.url==='/'&&q.method==='GET'?r.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}).end(html):r.writeHead(404).end());
const read=p=>p.evaluate(async()=>{const db=await new Promise((ok,no)=>{const q=indexedDB.open('additive-record-state-db-v1',1);q.onsuccess=()=>ok(q.result);q.onerror=()=>no(Error('open'));});try{return await new Promise((ok,no)=>{const tx=db.transaction('app_state','readonly'),q=tx.objectStore('app_state').get('state_v1');tx.oncomplete=()=>ok(q.result?.payload??null);tx.onerror=()=>no(Error('read'));});}finally{db.close();}});
async function wait(p,pred){for(let i=0;i<100;i++){const state=await read(p).catch(()=>null);if(state&&pred(state))return state;await new Promise(r=>setTimeout(r,100));}throw Error('Durable master state did not reach the expected count');}
let stage='launch',device='';(async()=>{try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 for(const [name,engine] of [['desktop',chromium],['mobile',webkit]]){
  device=name;const browser=await engine.launch(),ctx=await browser.newContext({...name==='mobile'?devices['iPhone 13']:{viewport:{width:1280,height:900}},serviceWorkers:'block',timezoneId:'Asia/Taipei'});
  try{let outward=0;const errors=[];await ctx.route(/^https?:/u,r=>r.request().url()===origin+'/'&&r.request().isNavigationRequest()?r.continue():(exactIconRoute(r,origin+'/')??(outward++,r.abort())));
   await ctx.addInitScript(()=>{if(!localStorage.getItem('additive-record-offline-single.v2'))localStorage.setItem('additive-record-offline-single.v2',JSON.stringify({machines:[],additives:[],inspections:[],dosingRecords:[]}));});const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.name));await p.goto(origin+'/');await wait(p,s=>s.machines.length===0);
   const m=p.locator('#dashboard-master-dialog');
   for(const [i,x] of data.machines.entries()){
    stage='machine-'+x.name;
    await p.locator('#dashboard-water-level-view [data-action="add-dashboard-machine"]').click();
    await m.locator('#machine-name').fill(x.name);await m.locator('#machine-model-type').selectOption(x.model);await m.locator('#machine-role').selectOption(x.role);
    await m.locator('#machine-form button[type="submit"]').click();await m.waitFor({state:'hidden'});
    const s=await wait(p,s=>s.machines.length===i+1),v=s.machines.find(v=>v.name===x.name);
    A.equal(v.model_type,x.model);A.equal(v.machine_role,x.role);
   }
   const initial=await read(p),ids=Object.fromEntries(initial.machines.map(x=>[x.name,x.id]));
   for(const [i,x] of data.additives.entries()){
    stage='additive-'+x.name;
    await p.locator('[data-action="add-dashboard-additive"][data-machine-id="'+ids[x.machines[0]]+'"]').filter({visible:true}).first().click();
    await m.locator('#additive-name').fill(x.name);await m.locator('#additive-part-numbers').fill(x.partNumbers.join('\n'));
    for(const n of data.machines){const checkbox=m.locator('#additive-machine-mapping input[value="'+ids[n.name]+'"]');await checkbox.setChecked(x.machines.includes(n.name));}
    await m.locator('#additive-form button[type="submit"]').click();await m.waitFor({state:'hidden'});
    const s=await wait(p,s=>s.additives.length===i+1),v=s.additives.find(v=>v.name===x.name);
    A.deepEqual(v.partNumbers,x.partNumbers);A.deepEqual([...v.machineIds].sort(),x.machines.map(n=>ids[n]).sort());
   }
   stage='reopen-and-verify';await p.reload();const final=await wait(p,s=>s.machines.length===6&&s.additives.length===6);
   A.equal(final.dosingRecords.length,0);A.equal(final.inspections.length,0);A.equal(outward,0);A.deepEqual(errors,[]);
   for(const x of data.machines){const v=final.machines.find(v=>v.name===x.name);A.equal(v.model_type,x.model);A.equal(v.machine_role,x.role);}
   for(const x of data.additives){const v=final.additives.find(v=>v.name===x.name);A.deepEqual(v.partNumbers,x.partNumbers);A.deepEqual([...v.machineIds].sort(),x.machines.map(n=>ids[n]).sort());}
   console.log(JSON.stringify({device,stage:'confirmed-master-setup-green',machines:6,additives:6,zeroRecords:true,outward:0}));
  }finally{await ctx.close();await browser.close();}
 }
}catch(e){console.error(JSON.stringify({device,stage,expected:'six exact machine and additive definitions, correct persisted identities/associations',actual:String(e.message).split('\n')[0].slice(0,220)}));process.exitCode=1;}finally{server.closeAllConnections();if(server.listening)await new Promise(r=>server.close(r));}})();
