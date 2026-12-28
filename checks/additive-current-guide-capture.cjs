// Real current application, public built-in template, no actual records or material/PN invented.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto');
const {chromium,webkit,devices}=require('playwright'),{captureFullContext}=require('./sop-redbox.cjs'),{exactIconRoute}=require('./fabhub-icon-route.cjs');
const candidate=fs.readFileSync(path.join(__dirname,'../index.html')),out=process.env.ADDITIVE_PUBLIC_TEMPLATE_DIR;
const requested=process.env.ADDITIVE_GUIDE_STEPS?new Set(process.env.ADDITIVE_GUIDE_STEPS.split(",")):null;
const H=b=>crypto.createHash('sha256').update(b).digest('hex');
assert(out);fs.mkdirSync(out,{recursive:true});assert.deepEqual(fs.readdirSync(out),[]);
const machine='HUECL2',material='HSL-A',preset='inspection-preset:huecl2-bath',labels=['Bath1 btl1','Bath1 btl2','Bath5 btl1','Bath5 btl2'];
const server=http.createServer((q,r)=>{if(q.url!=='/'||q.method!=='GET')return r.writeHead(404).end();r.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}).end(candidate);});
const state=page=>page.evaluate(async()=>{const db=await new Promise((ok,no)=>{const q=indexedDB.open('additive-record-state-db-v1',1);q.onsuccess=()=>ok(q.result);q.onerror=()=>no(Error('open'));});try{return await new Promise((ok,no)=>{const tx=db.transaction('app_state','readonly'),q=tx.objectStore('app_state').get('state_v1');tx.oncomplete=()=>ok(q.result?.payload??null);tx.onerror=()=>no(Error('read'));});}finally{db.close();}});
async function waitState(p,f){for(let i=0;i<100;i++){const s=await state(p).catch(()=>null);if(s&&f(s))return s;await new Promise(r=>setTimeout(r,100));}throw Error('durable state expectation not met');}
let stage='setup',device='';const receipts=[];
(async()=>{try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 for(const [name,engine] of [['desktop',chromium],['mobile',webkit]]){
  device=name;const mobile=device==='mobile',browser=await engine.launch(),context=await browser.newContext({...mobile?devices['iPhone 13']:{viewport:{width:1280,height:900},deviceScaleFactor:1},serviceWorkers:'block',timezoneId:'Asia/Taipei'});
  let outward=0;const errors=[],markerCount={};
  try{
   await context.route(/^https?:/u,r=>r.request().url()===origin+'/'&&r.request().isNavigationRequest()?r.continue():(exactIconRoute(r,origin+'/')??(outward++,r.abort())));
   const p=await context.newPage();p.on('pageerror',e=>errors.push(e.name));await p.goto(origin+'/');await waitState(p,s=>s.machines.length===0);
   const sw=v=>p.locator('#dashboard-edit-floating-bar [data-dashboard-view="'+v+'"]'),flash=()=>p.locator('#global-flash.is-show').waitFor({state:'hidden'}),master=p.locator('#dashboard-master-dialog'),template=p.locator('#dashboard-template-dialog');
   const shot=async(step,l,extras=[])=>{if(requested&&!requested.has(step))return;stage=step;await l.waitFor({state:'visible'});await l.evaluate(e=>e.scrollIntoView({block:'center',inline:'nearest'}));await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));const proof=await captureFullContext({page:p,locator:l,extras,dir:out,step,device,requireAll:true,omitSingleBadge:true,verifyMarkerPixels:true});markerCount[step]=proof.length;console.log(JSON.stringify({step,device,markers:proof.length}));};
   assert.equal(await p.locator('[data-tab="settings"]').count(),0);
   const newMachine=p.locator('#dashboard-water-level-view [data-action="add-dashboard-machine"]');await shot('11',newMachine);await newMachine.click();
   const machineName=master.locator('#machine-name'),choose=master.locator('#machine-template-source');await machineName.fill(machine);await choose.selectOption(preset);await shot('12',machineName,[choose]);await master.locator('#machine-form button[type="submit"]').click();
   await template.waitFor({state:'visible'});assert.equal(await template.locator('[data-template-additive-key]').count(),4);assert.deepEqual(await template.locator('[data-template-additive-key]').evaluateAll(es=>es.map(e=>e.value)),['','','','']);await shot('14',template.locator('#dashboard-template-fields select').first());await template.locator('button[type="submit"]').click();await p.locator('#dashboard-floating-save').click();
   const saved=await waitState(p,s=>s.machines.length===1&&s.reportTemplates[s.machines[0].id]?.inspection_title==='HUECL2 Bath ml 表');const m=saved.machines[0].id;
   assert.deepEqual(saved.reportTemplates[m].inspection_columns.map(x=>x.label),labels);assert.ok(saved.reportTemplates[m].inspection_columns.every(x=>x.unit==='ml'&&!x.additive_id));await flash();
   const water=p.locator('#history-inspection-report-sections .excel-block'),waterAdd=water.locator('button[data-action="toggle-inline-add-water"]');
   await shot('08',water.locator('.excel-block-title'));await shot('01',waterAdd);await waterAdd.click();
   const wf=mobile?p.locator('#mobile-sheet-body'):water.locator('tr.inline-add-row');const date=wf.locator('input[type="date"]');await date.waitFor({state:'visible'});assert.equal(await wf.locator('input[data-column-key]').count(),4);assert.ok(await wf.locator('input[data-column-key]').evaluateAll(es=>es.every(e=>e.value==='')));await shot('02',date);
   const saveWater=mobile?wf.getByRole('button',{name:'儲存本機台水位',exact:true}):wf.locator('button[data-action="save-inline-add-water"]');await shot('03',saveWater);
   if(mobile)await p.locator('#close-mobile-sheet-btn').click();else await wf.locator('button[data-action="cancel-inline-add-water"]').click();
   await sw('dosing-log').click();const dosing=p.locator('#history-dosing-report-sections .excel-block'),dosingAdd=dosing.locator('[data-action="toggle-inline-add-dosing"]');await shot('04',dosingAdd);await dosingAdd.click();
   const dose=mobile?p.locator('#mobile-sheet-body form[data-form-type="dosing-quick"]'):dosing.locator('form[data-form-type="dosing-quick"]');
   const add=dose.locator('select[data-field="batch-additive"]').first();await add.selectOption('__new_dashboard_additive__');await master.waitFor({state:'visible'});await master.locator('#additive-name').fill(material);assert.equal(await master.locator('#additive-part-numbers').inputValue(),'');assert.deepEqual(await master.locator('#additive-machine-mapping input:checked').evaluateAll(es=>es.map(e=>e.value)),[m]);await shot('13',master.locator('#additive-name'),[master.locator('#additive-part-numbers')]);await master.locator('#dashboard-master-close').click();
   await shot('22',dose.locator('[data-action="add-quick-dosing-batch"]').first());await shot('05',dose.locator('[data-field="work-date"]'));assert.equal(await dose.locator('[data-field="operator"]').inputValue(),'');
   const lot=dose.locator('[data-field="batch-lot-number"]').first(),expiry=dose.locator('[data-field="batch-expiration-date"]').first();assert.equal(await lot.inputValue(),'');assert.equal(await expiry.inputValue(),'');await shot('06',lot);await shot('23',expiry);await shot('07',dose.locator('button[type="submit"]'));
   await dose.locator('[data-action="cancel-inline-add-dosing"],[data-action="cancel-quick-dosing"]').first().click();if(mobile)await p.locator('#mobile-sheet-modal').waitFor({state:'hidden'});await shot('21',dosing.locator('.excel-block-title'));
   await shot('26',p.locator('#report-export-format'),[p.locator('#export-xlsx-btn')]);await shot('09',p.locator('#backup-export-scope'),[p.locator('#export-json-btn')]);await shot('10',p.locator('#import-mode'),[p.locator('label[for="import-json-file"]')]);
   await p.locator('#reset-local-workspace-btn').click();await shot('27',p.locator('#local-reset-phrase'));await p.locator('#local-reset-cancel').click();
   await p.locator('#dashboard-roi-settings > summary').click();assert.equal(await p.locator('#roi-additive-select').inputValue(),'');assert.equal(await p.locator('#dashboard-roi-controls').isVisible(),false);await shot('24',p.locator('#roi-additive-select'));await p.locator('#dashboard-roi-settings > summary').click();
   await p.locator('#dashboard-filter-toggle-btn').click();await shot('16',p.locator('#history-keyword'));await shot('17',p.locator('#copy-today-handoff-btn'));
   p.once('dialog',d=>d.accept());await p.locator('#switch-to-write-mode-btn').click();await flash();await shot('25',p.locator('#connect-shared-folder-btn'));await shot('19',p.locator('#open-handoff-import-modal-btn'));await p.locator('#open-handoff-import-modal-btn').click();await shot('20',p.locator('#handoff-import-text'),[p.locator('#parse-handoff-string-btn')]);await p.locator('#close-handoff-import-modal-btn').click();
   const final=await state(p);assert.equal(final.machines.length,1);assert.equal(final.additives.length,0);assert.equal(final.inspections.length,0);assert.equal(final.dosingRecords.length,0);assert.equal(outward,0);assert.deepEqual(errors,[]);assert.equal(Object.keys(markerCount).length,requested?requested.size:25);
   receipts.push({device,preset,actualPublicTemplate:true,partNumberBlank:true,zeroRecords:true,outward,markerCount});
  }finally{await context.close();await browser.close();}
 }
 const captures=fs.readdirSync(out).sort().map(name=>{const b=fs.readFileSync(path.join(out,name));return{name,sha256:H(b),bytes:b.length,dimensions:[b.readUInt32BE(16),b.readUInt32BE(20)]};});assert.equal(captures.length,requested?requested.size*2:50);
 fs.writeFileSync(path.join(out,'capture.json'),JSON.stringify({schema:'additive-current-one-page-guide-v1',sourceSHA:H(candidate),actualPublicTemplate:true,noActualRecords:true,receipts,captures},null,2)+'\n');
 console.log(JSON.stringify({stage:'guide-capture-green',devices:receipts.length,captures:captures.length,outward:0,zeroRecords:true}));
}catch(e){console.log(JSON.stringify({stage,device,error:e.name,detail:String(e.message).split('\n')[0].slice(0,180)}));process.exitCode=1;}finally{server.closeAllConnections();if(server.listening)await new Promise(r=>server.close(r));}})();
