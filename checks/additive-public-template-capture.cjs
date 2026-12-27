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
    await context.route(/^https?:/u,r=>r.request().url()===origin+'/'&&r.request().isNavigationRequest()?r.continue():(outward++,r.abort()));
    const page=await context.newPage();page.on('pageerror',e=>errors.push(e.name));await page.goto(origin+'/');await page.locator('[data-tab="settings"]').click();
    const input=page.locator('#machine-name'),choose=page.locator('#machine-template-source'),submit=page.locator('#machine-form button[type="submit"]');
    await input.fill(machine);await choose.selectOption(preset);assert.equal(await choose.locator('option:checked').innerText(),'套用內建：HUECL2 Bath ml 表');
    if(mobile){await submit.evaluate(e=>e.scrollIntoView({block:'end'}));await submit.evaluate(e=>{const r=e.getBoundingClientRect();window.scrollBy(0,Math.max(0,r.bottom-innerHeight+96));});}
    const s12=await captureFullContext({page,locator:input,extras:[submit],dir:out,step:'12',device,requireAll:true});
    await submit.click();await page.locator('#machine-list').getByText(machine,{exact:true}).waitFor();
    const deadline=Date.now()+10000;let saved=null;while(Date.now()<deadline){saved=await state(page).catch(()=>null);if(saved?.machines?.length===1&&saved.reportTemplates?.[saved.machines[0].id]?.inspection_title==='HUECL2 Bath ml 表')break;await page.waitForTimeout(100);}
    assert.equal(saved?.machines?.length,1);assert.equal(saved.machines[0].name,machine);const template=saved.reportTemplates[saved.machines[0].id];
    assert.equal(template.inspection_title,'HUECL2 Bath ml 表');assert.deepEqual(template.inspection_columns.map(x=>x.label),labels);assert.ok(template.inspection_columns.every(x=>x.unit==='ml'&&!x.additive_id));
    assert.equal(saved.additives.length,0);assert.equal(saved.inspections.length,0);assert.equal(saved.dosingRecords.length,0);
    const name=page.locator('#additive-name'),parts=page.locator('#additive-part-numbers');
    await name.fill(material);await page.locator('#additive-machine-mapping').getByRole('checkbox',{name:machine,exact:true}).check();assert.equal(await parts.inputValue(),'');
    if(mobile){await parts.evaluate(e=>e.scrollIntoView({block:'end'}));await parts.evaluate(e=>{const r=e.getBoundingClientRect();window.scrollBy(0,Math.max(0,r.bottom-innerHeight+96));});}
    const s13=await captureFullContext({page,locator:name,extras:[parts],dir:out,step:'13',device,requireAll:true});
    // Do not click save: the real application requires a genuine material part number.
    await page.locator('#additive-cancel-edit').click();await page.locator('[data-tab="dashboard"]').click();
    // Genuine public template visible on a clean actual Dashboard (no fabricated history).
    const dash=page.locator('#history-inspection-report-sections');await dash.waitFor({state:'visible'});
    const title=dash.getByText(machine,{exact:false}).first();await title.waitFor({state:'visible'});await title.scrollIntoViewIfNeeded();
    const result=await page.screenshot({path:path.join(out,'public-template-result-'+device+'.png'),animations:'disabled',scale:'css'});assert.ok(result.length>9000);
    const terminal=await state(page);assert.equal(terminal.additives.length,0);assert.equal(terminal.inspections.length,0);assert.equal(terminal.dosingRecords.length,0);assert.equal(outward,0);assert.deepEqual(errors,[]);
    receipts.push({device,machine,preset,labels,materialNameDraft:material,partNumberBlank:true,zeroRecords:true,actualMachineCommitted:true,outward,controls:{step12:s12.length,step13:s13.length}});
   }finally{await context.close();await browser.close();}
  }
  const captures=fs.readdirSync(out).sort().map(name=>{const b=fs.readFileSync(path.join(out,name));return {name,sha256:sha(b),bytes:b.length,dimensions:[b.readUInt32BE(16),b.readUInt32BE(20)]};});assert.equal(captures.length,6);
  fs.writeFileSync(path.join(out,'capture.json'),JSON.stringify({schema:'additive-public-template-guide-v1',commit:process.env.GITHUB_SHA,sourceSHA:sha(candidate),actualPublicTemplate:true,noActualRecords:true,receipts,captures},null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify({actualPublicTemplate:true,devices:receipts.length,zeroRecords:true,outward:0,captures:captures.length}));
 }finally{await new Promise(ok=>server.close(ok));}
})().catch(e=>{console.error(e);process.exitCode=1;});
