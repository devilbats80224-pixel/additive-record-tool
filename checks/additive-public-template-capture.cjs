const {exactIconRoute}=require('./fabhub-icon-route.cjs');
// Actual public built-in template UI; no imported records, no fabricated material/lot/quantity.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto');
const {chromium,webkit,devices}=require('playwright');
const {captureFullContext}=require('./sop-redbox.cjs');
const candidate=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),out=process.env.ADDITIVE_PUBLIC_TEMPLATE_DIR;
assert.ok(out);fs.mkdirSync(out,{recursive:true});assert.deepEqual(fs.readdirSync(out),[]);
const machine='HUECL2',material='HSL-A',preset='inspection-preset:huecl2-bath',labels=['Bath1 btl1','Bath1 btl2','Bath5 btl1','Bath5 btl2'];
assert.ok(candidate.includes("'HUECL2'")&&candidate.includes("'HSL-A'")&&candidate.includes(preset)&&labels.every(x=>candidate.includes(x)));
const server=http.createServer((q,r)=>{if(q.url!=='/'||q.method!=='GET')return r.writeHead(404).end();r.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}).end(candidate);});
async function state(page){return page.evaluate(async()=>{const db=await new Promise((ok,no)=>{const r=indexedDB.open('additive-record-state-db-v1',1);r.onupgradeneeded=()=>{r.transaction.abort();no(Error('unexpected state creation'));};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(Error('state open'));});try{return await new Promise((ok,no)=>{const tx=db.transaction('app_state','readonly'),q=tx.objectStore('app_state').get('state_v1');tx.oncomplete=()=>ok(q.result?.payload??null);tx.onerror=tx.onabort=()=>no(Error('state read'));});}finally{db.close();}});}
const receipts=[];
(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const origin='http://127.0.0.1:'+server.address().port;
 try{
  for(const [device,engine] of [['desktop',chromium],['mobile',webkit]]){
   const browser=await engine.launch(),mobile=device==='mobile',context=await browser.newContext({...mobile?devices['iPhone 13']:{viewport:{width:1280,height:900},deviceScaleFactor:1},serviceWorkers:'block',timezoneId:'Asia/Taipei'});
   let outward=0;const errors=[];
   try{
    await context.route(/^https?:/u,r=>r.request().url()===origin+'/'&&r.request().isNavigationRequest()?r.continue():(exactIconRoute(r,origin+"/")??(outward++,r.abort())));
    const page=await context.newPage();page.on('pageerror',e=>errors.push(e.name));await page.goto(origin+'/');await page.locator('[data-tab="settings"]').click();
    const input=page.locator('#machine-name'),choose=page.locator('#machine-template-source'),submit=page.locator('#machine-form button[type="submit"]');
    await input.fill(machine);await choose.selectOption(preset);assert.equal(await choose.locator('option:checked').innerText(),'套用內建：HUECL2 Bath ml 表');
    if(mobile){await submit.evaluate(e=>e.scrollIntoView({block:'end'}));await submit.evaluate(e=>{const r=e.getBoundingClientRect();window.scrollBy(0,Math.max(0,r.bottom-innerHeight+96));});}
    // First accepted setup captures are retained from the preceding exact run.
    await submit.click();await page.locator('#machine-list').getByText(machine,{exact:true}).waitFor();
    const deadline=Date.now()+10000;let saved=null;while(Date.now()<deadline){saved=await state(page).catch(()=>null);if(saved?.machines?.length===1&&saved.reportTemplates?.[saved.machines[0].id]?.inspection_title==='HUECL2 Bath ml 表')break;await page.waitForTimeout(100);}
    assert.equal(saved?.machines?.length,1);assert.equal(saved.machines[0].name,machine);const template=saved.reportTemplates[saved.machines[0].id];
    assert.equal(template.inspection_title,'HUECL2 Bath ml 表');assert.deepEqual(template.inspection_columns.map(x=>x.label),labels);assert.ok(template.inspection_columns.every(x=>x.unit==='ml'&&!x.additive_id));
    assert.equal(saved.additives.length,0);assert.equal(saved.inspections.length,0);assert.equal(saved.dosingRecords.length,0);
    const name=page.locator('#additive-name'),parts=page.locator('#additive-part-numbers');
    await name.fill(material);await page.locator('#additive-machine-mapping').getByRole('checkbox',{name:machine,exact:true}).check();assert.equal(await parts.inputValue(),'');
    await page.locator('#global-flash.is-show').waitFor({state:'hidden'});
    const wanted=new Set(['08','21','22','23','24','25','26','27','20']);
    const shot=async(step,locator,extras=[])=>{if(!wanted.has(step))return [];await locator.waitFor({state:'visible'});await locator.evaluate(e=>e.scrollIntoView({block:'center',inline:'nearest'}));const proof=await captureFullContext({page,locator,extras,dir:out,step,device,requireAll:true,omitSingleBadge:true});console.log(JSON.stringify({step,device,markers:proof.length}));return proof;};
    let s13=[];
    if(mobile){const saveMaterial=page.locator('#additive-form button[type="submit"]');await saveMaterial.evaluate(e=>e.scrollIntoView({block:'end'}));await saveMaterial.evaluate(e=>{const r=e.getBoundingClientRect();window.scrollBy(0,Math.max(0,r.bottom-innerHeight+24));});s13=await shot('13',name,[parts]);const b=await saveMaterial.boundingBox();assert.ok(b.y>=0&&b.y+b.height<=await page.evaluate(()=>innerHeight),'future material save control fully readable');}

    // No real part number: never save a material record or populate quantity fields.
    await page.locator('#additive-cancel-edit').click();
    await shot('14',page.locator('#roi-template-photo'));await shot('24',page.locator('.roi-field-buttons'));
    await page.locator('[data-tab="dashboard"]').click();
    const dash=page.locator('#history-inspection-report-sections');await dash.waitFor({state:'visible'});
    assert.match(await dash.innerText(),/目前尚無紀錄/);await page.locator('#global-flash.is-show').waitFor({state:'hidden'});await shot('08',dash);
    const waterAdd=dash.locator('button[data-action="toggle-inline-add-water"]');await shot('01',waterAdd);await waterAdd.click();
    const waterForm=mobile?page.locator('#mobile-sheet-body'):dash.locator('tr.inline-add-row');
    const date=waterForm.locator('input[type="date"]');await date.waitFor({state:'visible'});
    assert.equal(await waterForm.locator('input[data-column-key]').count(),4);
    assert.ok(await waterForm.locator('input[data-column-key]').evaluateAll(es=>es.every(e=>e.value==='')));
    await shot('02',date);
    const saveWater=mobile?waterForm.getByRole('button',{name:'儲存本機台水位',exact:true}):waterForm.locator('button[data-action="save-inline-add-water"]');
    await saveWater.evaluate(e=>e.scrollIntoView({block:'center',inline:'nearest'}));
    await shot('03',saveWater);
    if(mobile)await page.locator('#close-mobile-sheet-btn').click();else await waterForm.locator('button[data-action="cancel-inline-add-water"]').click();
    await page.locator('[data-dashboard-view="dosing-log"]').click();
    const dosingAdd=page.locator('#history-dosing-report-sections button[data-action="toggle-inline-add-dosing"]');await shot('04',dosingAdd);await dosingAdd.click();
    const dose=mobile?page.locator('#mobile-sheet-body'):page.locator('#history-dosing-report-sections .dashboard-inline-form').first();
    await shot('22',dose.locator('button[data-action="add-quick-dosing-batch"]').first());
    const work=dose.locator('input[data-field="work-date"]');await work.waitFor({state:'visible'});
    assert.equal(await dose.locator('input[data-field="operator"]').inputValue(),'');
    await shot('05',work);
    const expiry=dose.locator('input[data-field="batch-expiration-date"]').first(),lot=dose.locator('input[data-field="batch-lot-number"]').first();
    assert.equal(await lot.inputValue(),'');assert.equal(await expiry.inputValue(),'');
    if(mobile)await expiry.evaluate(e=>e.scrollIntoView({block:'center',inline:'nearest'}));
    await shot('06',lot);await shot('23',expiry);
    if(mobile){const b=await expiry.boundingBox();assert.ok(b&&b.y>=0&&b.y+b.height<=await page.evaluate(()=>innerHeight),'actual expiration field also in view');}
    await shot('07',dose.locator('button[type="submit"]'));
    if(mobile)await page.locator('#close-mobile-sheet-btn').click();else await dosingAdd.click();
    const doseResult=page.locator('#history-dosing-report-sections');assert.match(await doseResult.innerText(),/目前尚無紀錄/);await shot('21',doseResult);
    await shot('26',page.locator('#export-xlsx-btn').locator('..'));
    if(mobile){await page.locator('#open-data-management-btn').click();await shot('27',page.locator('#mobile-sheet-body .mobile-sheet-menu'));await page.locator('#close-mobile-sheet-btn').click();}else await shot('27',page.locator('#open-data-management-btn').locator('..'));
    await shot('09',page.locator('#export-json-btn'));
    await shot('10',page.locator('label[for="import-json-file"]'));
    await shot('11',page.locator('[data-tab="settings"]'));
    await page.locator('#dashboard-filter-toggle-btn').click();await shot('16',page.locator('#history-keyword'));
    await shot('17',page.locator('#copy-today-handoff-btn'));
    // Real handoff import requires the actual application's explicit write-mode selection.
    // This is a disposable local browser context, with zero real records.
    let confirmed=false;page.once('dialog',async d=>{assert.equal(d.type(),'confirm');assert.match(d.message(),/寫入模式/);confirmed=true;await d.accept();});
    await page.locator('#switch-to-write-mode-btn').click();assert.equal(confirmed,true);
    assert.match(await page.locator('#dashboard-data-mode-badge').innerText(),/寫入模式/);
    await page.locator('#global-flash.is-show').waitFor({state:'hidden'});
    await shot('25',page.locator('#dashboard-write-tools .button-group'));await shot('19',page.locator('#open-handoff-import-modal-btn'));await page.locator('#open-handoff-import-modal-btn').click();
    await shot('20',page.locator('#handoff-import-text'),[page.locator('#parse-handoff-string-btn')]);await page.locator('#close-handoff-import-modal-btn').click();
    const terminal=await state(page);assert.equal(terminal.additives.length,0);assert.equal(terminal.inspections.length,0);assert.equal(terminal.dosingRecords.length,0);assert.equal(outward,0);assert.deepEqual(errors,[]);
    receipts.push({device,machine,preset,labels,materialNameDraft:material,partNumberBlank:true,zeroRecords:true,actualMachineCommitted:true,outward,controls:{reframedMobile13:s13.length}, actualBlankWaterAndDosing:true});
   }finally{await context.close();await browser.close();}
  }
  const captures=fs.readdirSync(out).sort().map(name=>{const b=fs.readFileSync(path.join(out,name));return {name,sha256:sha(b),bytes:b.length,dimensions:[b.readUInt32BE(16),b.readUInt32BE(20)]};});assert.equal(captures.length,18);
  fs.writeFileSync(path.join(out,'capture.json'),JSON.stringify({schema:'additive-public-template-guide-v1',commit:process.env.GITHUB_SHA,sourceSHA:sha(candidate),actualPublicTemplate:true,noActualRecords:true,receipts,captures},null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify({actualPublicTemplate:true,devices:receipts.length,zeroRecords:true,outward:0,captures:captures.length}));
 }finally{await new Promise(ok=>server.close(ok));}
})().catch(e=>{console.error(e);process.exitCode=1;});
