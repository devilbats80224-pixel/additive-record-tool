const {exactIconRoute}=require('./fabhub-icon-route.cjs');
// Real bundled app in isolated WebKit contexts, with synthetic browser data only.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {webkit,chromium,devices}=require('playwright');
const {captureRedBox,captureFullContext}=require('./sop-redbox.cjs');
const historic=require('./historical-product.cjs');
const candidate=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const block=/\n  \/\* Shared mobile date containment: the native date picker remains editable\. \*\/[\s\S]*?\/\* End shared mobile date containment\. \*\/\n/u;
function fabhubPriorHtml(value,entry){const edits={"index.html":[["<!-- FabHub home icon v1 -->\n<link rel=\"manifest\" href=\"./manifest.webmanifest\">\n<link rel=\"apple-touch-icon\" sizes=\"180x180\" href=\"./fabhub-icon-180.png\">\n<link rel=\"icon\" type=\"image/png\" sizes=\"192x192\" href=\"./fabhub-icon-192.png\">\n<!-- /FabHub home icon v1 -->\n",""]]}[entry];let s=Buffer.isBuffer(value)?value.toString("utf8"):String(value);if(!edits)throw Error("unknown FabHub entry");for(const [after,before] of [...edits].reverse()){if(s.split(after).length!==2)throw Error("FabHub metadata not exact");s=s.replace(after,before);}return s;}
const baseline=fabhubPriorHtml(historic,"index.html").replace(block,'');assert.notEqual(baseline,candidate);
const oldRoute='/LYWU/additive-record-tool/index.single.html',newRoute='/additive-record-tool/',machineBaselineRoute='/machine-layout-baseline/',historicGuideRoute='/historical-guide-product/';
const machineFixedCSS='  #machine-form.inline-form {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n    align-items: end;\n  }\n  #machine-form.inline-form > button {\n    white-space: nowrap;\n  }';
const machinePriorCSS='  #machine-form.inline-form {\n    grid-template-columns: minmax(210px, 1fr) minmax(260px, 1fr) auto auto;\n    align-items: end;\n  }';
assert.equal(candidate.split(machineFixedCSS).length,2,'exact machine layout CSS');
const machineBaseline=fabhubPriorHtml(historic,"index.html").replace(machineFixedCSS,machinePriorCSS);
const server=http.createServer((q,r)=>{const value=q.url===oldRoute?baseline:q.url===newRoute?candidate:q.url===machineBaselineRoute?machineBaseline:q.url===historicGuideRoute?historic:null;if(q.method!=='GET'||value===null)return r.writeHead(404).end();r.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}).end(value);});
const data=()=>{const now=new Date().toISOString(),machine='test-machine',additive='test-additive',column='test-water';return {machines:[{id:machine,name:'TEST-TOOL',created_at:now,updated_at:now}],additives:[{id:additive,name:'測試用液體',machineIds:[machine],partNumbers:['12345678'],created_at:now,updated_at:now}],dosingRecords:[],inspections:[{inspection_id:'test-inspection',machine_id:machine,machine_name:'TEST-TOOL',additive_id:additive,additive_name:'測試用液體',inspection_date:now,created_at:now,updated_at:now,operator_name:'測試人員',shift:'早班',template_column_key:column,inspection_cell_key:column,remaining_unit:'%',remaining_percent:40}],reportTemplates:{[machine]:{inspection_columns:[{key:column,label:'測試水位',additive_id:additive,unit:'%',visible:true}]}},preferences:{lastOperatorName:'測試人員',lastShift:'早班',dashboardMainView:'water-level',dashboardDataMode:'read'}};};
async function state(page){return page.evaluate(async()=>{const db=await new Promise((ok,no)=>{const r=indexedDB.open('additive-record-state-db-v1',1);r.onupgradeneeded=()=>{r.transaction.abort();no(Error('unexpected state creation'));};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(Error('state open'));});try{return await new Promise((ok,no)=>{const tx=db.transaction('app_state','readonly'),q=tx.objectStore('app_state').get('state_v1');tx.oncomplete=()=>ok(q.result?.payload??null);tx.onerror=tx.onabort=()=>no(Error('state read'));});}finally{db.close();}});}
function stable(s){assert.ok(s);return {machines:s.machines.map(x=>x.id),additives:s.additives.map(x=>x.id),inspections:s.inspections.map(x=>[x.inspection_id,x.machine_id,x.additive_id,x.remaining_percent]),dosing:s.dosingRecords.map(x=>[x.record_id,x.machine_id,x.additive_id,x.lot_number,x.expiration_date])};}
async function geometry(input){return input.evaluate(e=>{const r=e.getBoundingClientRect(),label=e.closest('label'),card=e.closest('.modal-card'),l=label.getBoundingClientRect(),c=card.getBoundingClientRect(),style=getComputedStyle(e),ls=getComputedStyle(label);return {type:e.type,width:r.width,inside:r.left>=l.left-1&&r.right<=l.right+1&&r.left>=c.left+1&&r.right<=c.right-1&&r.right<=innerWidth+1,scrollOK:card.scrollWidth<=card.clientWidth+1,appearance:style.appearance,min:style.minInlineSize,labelMin:ls.minInlineSize,fontSize:style.fontSize};});}
const closeSheet=page=>page.locator('#close-mobile-sheet-btn').click();
const sopDir=process.env.ADDITIVE_SYNTHETIC_SOP_DIR;

async function openWater(page){const row=page.locator('tr[data-mobile-action="water-row"]').first();await row.waitFor({state:'visible',timeout:15000});await row.locator('td').first().click();await page.locator('#mobile-sheet-body button[data-action="edit"]').click();const field=page.locator('#mobile-sheet-body input[data-field="inline-date"]');await field.waitFor({state:'visible'});return field;}
async function openDosing(page){await page.locator('[data-dashboard-view="dosing-log"]').click();await page.locator('#history-dosing-report-sections button[data-action="toggle-inline-add-dosing"][data-machine-id="test-machine"]').click();const sheet=page.locator('#mobile-sheet-body');await sheet.locator('input[data-field="work-date"]').waitFor({state:'visible'});return sheet;}
async function transferIsolatedBackup(browser,base,persisted,mark){
 const payload={backup_version:'2.0.0-offline-single',mode:'offline-single-html',scope:'all',state:JSON.parse(JSON.stringify(persisted)),images:[]};
 // Invented one-pixel PNG only. No user picture or old browser record.
 const pixel='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aL3sAAAAASUVORK5CYII=';
 payload.state.dosingRecords[0].image_id='test-transfer-image';
 payload.images.push({id:'test-transfer-image',name:'TEST-PIXEL.png',type:'image/png',size:Buffer.from(pixel.split(',')[1],'base64').length,created_at:new Date().toISOString(),dataURL:pixel});
 async function open(route){const context=await browser.newContext({...devices['iPhone 13'],serviceWorkers:'block',acceptDownloads:true});let outward=0;await context.route(/^https?:/u,r=>r.request().url()===base+route&&r.request().isNavigationRequest()?r.continue():(exactIconRoute(r,base+newRoute)??(outward++,r.abort())));await context.addInitScript(()=>{if(!localStorage.getItem('additive-record-offline-single.v2'))localStorage.setItem('additive-record-offline-single.v2',JSON.stringify({machines:[],additives:[],reportTemplates:{},dosingRecords:[],inspections:[]}));});const page=await context.newPage();await page.goto(base+route);await page.waitForFunction(()=>localStorage.getItem('additive-record-offline-single.v2')!==null);assert.equal((await state(page)).dosingRecords.length,0);return {context,page,check:()=>assert.equal(outward,0)};}
 async function importBackup(page,contents){if(await page.locator('#import-mode').count())await page.locator('#import-mode').selectOption('merge');let confirmed=false;page.once('dialog',async d=>{assert.equal(d.type(),'confirm');confirmed=true;await d.accept();});await page.locator('#import-json-file').setInputFiles({name:'TEST-ONLY-backup.json',mimeType:'application/json',buffer:Buffer.from(contents)});await page.waitForFunction(()=>document.getElementById('backup-message').textContent.startsWith('JSON 合併完成'),null,{timeout:15000});assert.equal(confirmed,true);const s=await state(page);assert.deepEqual(stable(s),stable(payload.state));assert.equal(s.dosingRecords[0].image_id,'test-transfer-image');}
 async function exportBackup(page){const result=page.waitForEvent('download',{timeout:15000});await page.locator('#export-json-btn').click();const d=await result;const stream=await d.createReadStream();const chunks=[];for await(const chunk of stream)chunks.push(chunk);const out=Buffer.concat(chunks);await d.delete();const parsed=JSON.parse(out);assert.deepEqual(stable(parsed.state),stable(payload.state));assert.equal(parsed.state.dosingRecords[0].image_id,'test-transfer-image');assert.deepEqual(parsed.images.map(x=>[x.id,x.dataURL]),[['test-transfer-image',pixel]]);return out;}
 let old,newer;try{mark('isolated-legacy-synthetic-backup-import');old=await open(oldRoute);await importBackup(old.page,JSON.stringify(payload));mark('isolated-legacy-synthetic-backup-export');const exported=await exportBackup(old.page);old.check();await old.context.close();old=null;mark('isolated-new-synthetic-backup-import');newer=await open(newRoute);await importBackup(newer.page,exported);mark('isolated-new-synthetic-backup-reopen');await newer.page.reload();await newer.page.waitForFunction(()=>localStorage.getItem('additive-record-offline-single.v2')!==null);mark('isolated-new-synthetic-picture-export');await exportBackup(newer.page);newer.check();console.log(JSON.stringify({stage:'isolated-synthetic-full-backup-verified',record:true,picture:true,reopen:true,externalRequests:0}));}finally{await old?.context.close();await newer?.context.close();}
}
// Exact prior CSS in the actual bundled app; no imitation form or private state.
async function machineSettingsRegression(browser,base,mark){
 for(const width of [390,768,1024,1280,1500]){
  mark('machine-settings-layout-'+width);
  const c=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'});let outward=0;
  try{
   await c.route(/^https?:/u,r=>[base+newRoute,base+machineBaselineRoute].includes(r.request().url())&&r.request().isNavigationRequest()?r.continue():(exactIconRoute(r,base+newRoute)??(outward++,r.abort())));
   await c.addInitScript(seed=>{if(!localStorage.getItem('additive-record-offline-single.v2'))localStorage.setItem('additive-record-offline-single.v2',JSON.stringify(seed));},data());
   const p=await c.newPage();
   async function check(route){
    await p.goto(base+route);if(route===newRoute)await p.locator("#dashboard-master-settings > summary").click();else await p.locator('[data-tab="settings"]').click();
    return p.locator('#machine-form').evaluate(form=>{
     const fr=form.getBoundingClientRect(),table=form.parentElement.getBoundingClientRect();
     return [...form.querySelectorAll('button')].map(e=>{const r=e.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(e);const bounds=range.getBoundingClientRect(),parts=[...range.getClientRects()].filter(b=>b.width>0&&b.height>0);return {width:r.width,height:r.height,lines:parts.length,inside:r.left>=fr.left-1&&r.right<=fr.right+1&&r.right<=table.right+1&&bounds.left>=r.left&&bounds.right<=r.right,fullPage:document.documentElement.scrollWidth<=innerWidth+1};});
    });
   }
   const old=await check(machineBaselineRoute),fresh=await check(newRoute);
   if(width===1280)assert(old.some(b=>b.lines>1),'old desktop screenshot root must demonstrate wrapped buttons');
   assert.equal(fresh.length,2);assert(fresh.every(b=>b.lines===1&&b.inside&&b.fullPage),'machine settings buttons are wrapped, clipped, or create page overflow');
   if(width===390)assert(fresh.every(b=>b.inside&&b.fullPage),'current one-page master controls must fit on mobile');
   assert.equal(outward,0);console.log(JSON.stringify({stage:'machine-settings-layout-evidence',width,old,fresh,externalRequests:outward}));
  }finally{await c.close();}
 }
}
async function capturePairedSop(browser,base,mark){
 if(!sopDir)return;
 for(const device of (process.env.ADDITIVE_CONTEXT_DESKTOP_ONLY?['desktop']:['desktop','mobile'])){
  mark('paired-sop-'+device);const mobile=device==='mobile',context=await browser.newContext({...mobile?devices['iPhone 13']:{viewport:{width:1280,height:900},deviceScaleFactor:1},timezoneId:'Asia/Taipei',serviceWorkers:'block'});let outward=0;
  try{
   await context.route(/^https?:/u,r=>r.request().url()===base+historicGuideRoute&&r.request().isNavigationRequest()?r.continue():(exactIconRoute(r,base+historicGuideRoute)??(outward++,r.abort())));
   await context.addInitScript(seed=>{if(!localStorage.getItem('additive-record-offline-single.v2'))localStorage.setItem('additive-record-offline-single.v2',JSON.stringify(seed));},data());
   const page=await context.newPage();await page.goto(base+historicGuideRoute);const sceneSteps=new Set(['01','02','04','05','06','07','08','09','10','11','12','13','14','16','17','19','20']);const shot=async(step,locator,extras=[])=>{mark('paired-sop-'+device+'-step-'+step);if(!sceneSteps.has(step)||process.env.ADDITIVE_CONTEXT_CORRECTION_ONLY==='1'&&!['12','13'].includes(step))return;const strict=['10','12','13'].includes(step);if(strict&&mobile&&extras.length){const last=extras.at(-1);await last.evaluate(e=>e.scrollIntoView({block:'end'}));await last.evaluate(e=>{const r=e.getBoundingClientRect();window.scrollBy(0,Math.max(0,r.bottom-innerHeight+96));});}const proof=await captureFullContext({page,locator,extras,dir:sopDir,step,device,requireAll:strict});console.log(JSON.stringify({scene:step,device,visibleNumberedMarkers:proof.map(x=>x.number),roundedCornerHit:strict?proof.map(x=>x.roundedCornerHit):undefined}));};
   const today=await page.evaluate(()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');});
   let edit;
   if(mobile){const row=page.locator('tr[data-mobile-action="water-row"]').first();await row.waitFor({state:'visible'});await row.locator('td').first().click();edit=page.locator('#mobile-sheet-body button[data-action="edit"]');}
   else edit=page.locator('#history-inspection-report-sections button[data-action="edit-water-row"]').first();
   await shot('01',edit);await edit.click();
   const water=mobile?page.locator('#mobile-sheet-body input[data-field="inline-date"]'):page.locator('#history-inspection-report-sections input[data-field="inline-date"]').first();await water.waitFor({state:'visible'});await fillDate(water,today);
   const saveWater=mobile?page.locator('#mobile-sheet-body button[type="submit"]'):page.locator('#history-inspection-report-sections button[data-action="save-inline-edit-water"]').first();await shot('02',water,[saveWater]);await saveWater.click();if(mobile)await page.locator('#mobile-sheet-modal').waitFor({state:'hidden'});else await water.waitFor({state:'hidden'});
   await page.locator('[data-dashboard-view="dosing-log"]').click();const add=page.locator('#history-dosing-report-sections button[data-action="toggle-inline-add-dosing"][data-machine-id="test-machine"]');await shot('04',add);await add.click();
   const form=mobile?page.locator('#mobile-sheet-body'):page.locator('#history-dosing-report-sections .dashboard-inline-form').first();
   const work=form.locator('input[data-field="work-date"]'),expiration=form.locator('input[data-field="batch-expiration-date"]').first();
   await work.waitFor({state:'visible'});await fillDate(work,today+'T12:34');await shot('05',work,[form.locator('input[data-field="operator"]')]);
   await form.locator('input[data-field="operator"]').fill('測試人員');const chosen=form.locator('select[data-field="batch-additive"]').first();if(await chosen.inputValue()!=='test-additive')await chosen.selectOption('test-additive');await form.locator('input[data-field="batch-lot-number"]').first().fill('TEST-LOT');await fillDate(expiration,(Number(today.slice(0,4))+1)+'-12-31');await shot('06',expiration,[form.locator('input[data-field="batch-lot-number"]').first()]);
   const saveDose=form.locator('button[type="submit"]');await shot('07',saveDose);await saveDose.click();if(mobile)await page.locator('#mobile-sheet-modal').waitFor({state:'hidden'});
   const until=Date.now()+15000;let saved;while(Date.now()<until){saved=await state(page);if(saved?.dosingRecords?.length===1)break;await new Promise(r=>setTimeout(r,100));}assert.equal(saved?.dosingRecords?.length,1);assert.equal(saved.dosingRecords[0].lot_number,'TEST-LOT');await page.reload();await page.locator('[data-dashboard-view="dosing-log"]').click();
   const record=page.locator('#history-dosing-report-sections tr').filter({hasText:'TEST-LOT'}).first();await shot('08',record.locator('td').first());assert.equal((await state(page)).dosingRecords.length,1);
   await shot('09',page.locator('#export-json-btn'),[page.locator('#export-xlsx-btn'),page.locator('#export-csv-btn'),page.locator('#export-json-today-btn')]);await shot('10',page.locator('label[for="import-json-file"]'),[page.locator('#import-mode')]);
   await shot('11',page.locator('[data-tab="settings"]'));await page.locator('[data-tab="settings"]').click();
   await shot('12',page.locator('#machine-name'),[page.locator('#machine-form button[type="submit"]')]);await shot('13',page.locator('#additive-name'),[page.locator('#additive-part-numbers'),page.locator('#additive-form button[type="submit"]')]);await shot('14',page.locator('#roi-template-photo'),[page.locator('#roi-additive-select')]);
   await page.locator('[data-tab="dashboard"]').click();await shot('15',page.locator('#dashboard-filter-toggle-btn'));await page.locator('#dashboard-filter-toggle-btn').click();await shot('16',page.locator('#history-keyword'),[page.locator('#dashboard-range-chips button[data-range-key="today"]')]);await page.locator('#history-keyword').fill('TEST-LOT');assert(await page.locator('#history-dosing-report-sections tr').filter({hasText:'TEST-LOT'}).count()>0);await page.locator('#history-keyword').fill('');
   await shot('17',page.locator('#copy-today-handoff-btn'),[page.locator('#switch-to-write-mode-btn')]);await shot('18',page.locator('#switch-to-write-mode-btn'));let acceptedWrite=false;page.once('dialog',async d=>{assert.equal(d.type(),'confirm');assert.match(d.message(),/寫入模式/);acceptedWrite=true;await d.accept();});await page.locator('#switch-to-write-mode-btn').click();assert.equal(acceptedWrite,true);assert.match(await page.locator('#dashboard-data-mode-badge').innerText(),/寫入模式/);await shot('19',page.locator('#open-handoff-import-modal-btn'),[page.locator('#connect-shared-folder-btn')]);await page.locator('#open-handoff-import-modal-btn').click();await shot('20',page.locator('#handoff-import-text'),[page.locator('#parse-handoff-string-btn')]);await page.locator('#close-handoff-import-modal-btn').click();
   await shot('21',page.locator('#connect-shared-folder-btn'));await shot('22',page.locator('#export-xlsx-btn'));await shot('23',page.locator('#export-csv-btn'));await shot('24',page.locator('#export-json-today-btn'));assert.equal(outward,0);
  }finally{await context.close();}
 }
 console.log(JSON.stringify({stage:'paired-redbox-sop-captured',steps:17,devices:2,synthetic:true}));
}
async function responsiveMatrix(existing,base,mark){
 for(const [engine,launcher,device] of [['webkit',null,'iPhone 13'],['chromium',chromium,'Pixel 7']]){
  const br=launcher?await launcher.launch():existing;
  try{for(const width of [320,375,390,430]){
   mark('responsive-'+engine+'-'+width);const c=await br.newContext({...devices[device],viewport:{width,height:720},serviceWorkers:'block',timezoneId:'Asia/Taipei'});
   let outward=0;
   try{
    await c.route(/^https?:/u,r=>r.request().url()===base+newRoute&&r.request().isNavigationRequest()?r.continue():(exactIconRoute(r,base+newRoute)??(outward++,r.abort())));
    await c.addInitScript(seed=>{localStorage.setItem('additive-record-offline-single.v2',JSON.stringify(seed));},data());
    const p=await c.newPage();await p.goto(base+newRoute);
    assert.equal(await p.evaluate(()=>innerWidth),width);
    const water=await openWater(p);green(await geometry(water),'date');await fillDate(water,'2026-12-27');await closeSheet(p);
    const dose=await openDosing(p),work=dose.locator('input[data-field="work-date"]'),expiry=dose.locator('input[data-field="batch-expiration-date"]').first();
    green(await geometry(work),'datetime-local');green(await geometry(expiry),'date');await fillDate(work,'2026-12-27T12:34');await fillDate(expiry,'2027-12-31');await closeSheet(p);
    assert.equal((await state(p)).dosingRecords.length,0);assert.equal(outward,0);
    await verifyGuide(p,width,42);
    console.log(JSON.stringify({stage:'responsive-current-app',engine,width,water:true,dosing:true,expiry:true,guide:true,externalRequests:0}));
   }finally{await c.close();}
  }}finally{if(launcher)await br.close();}
 }
}
async function verifyGuide(page,width,count){
 const host='https://guide.test/';
 await page.route(host+'**',r=>{const name=r.request().url().slice(host.length);if(name==='')return r.fulfill({contentType:'text/html',body:fs.readFileSync(path.join(__dirname,'../sop/index.html'))});if(name==='guide-mode.js')return r.fulfill({contentType:'text/javascript',body:fs.readFileSync(path.join(__dirname,'../sop/guide-mode.js'))});if(/^context-\d\d-(desktop|mobile)\.png$/.test(name)||/^native-backup-(open|selected|confirm|restored)\.png$/.test(name))return r.fulfill({contentType:'image/png',body:fs.readFileSync(path.join(__dirname,'../sop',name))});return r.abort();});
 await page.goto(host);const expected=width<=900?'phone':'desktop';await page.locator('html[data-guide-mode="'+expected+'"]').waitFor({state:'attached'});
 const other=expected==='desktop'?'phone':'desktop';
 for(const mode of [other,expected]){
  await page.locator('[data-guide-mode="'+mode+'"]').click();const panel=page.locator('[data-guide-panel="'+mode+'"]');
  assert.equal(await panel.isVisible(),true);assert.equal(await page.locator('[data-guide-panel="'+(mode==='desktop'?'phone':'desktop')+'"]').isVisible(),false);
  assert.equal(await panel.locator('.pair').count(),count,'Expected separate '+mode+' guide chapters');
  await panel.locator('img').evaluateAll(es=>es.forEach(e=>e.loading='eager'));
  await panel.locator('img').evaluateAll(es=>Promise.all(es.map(e=>e.decode())));
  assert.equal(await panel.locator(mode==='desktop'?'figure.desktop':'figure.mobile').count(),count);
  assert(await panel.evaluate(e=>document.documentElement.scrollWidth<=innerWidth+1&&[...e.querySelectorAll('img')].every(i=>i.getBoundingClientRect().width>0&&i.getBoundingClientRect().width<=innerWidth)));
 }
}
function green(g,type){assert.equal(g.type,type);assert.ok(g.width>0&&g.inside&&g.scrollOK,'date control or modal horizontally overflows');assert.equal(g.appearance,'none');assert.equal(g.min,'0px');assert.equal(g.labelMin,'0px');assert.equal(g.fontSize,'16px');}
async function fillDate(input,value){await input.fill(value);assert.equal(await input.inputValue(),value);assert.equal(await input.evaluate(e=>e.validity.valid),true);}
(async()=>{let browser,stage='launch',deviceName=null;const mark=x=>{stage=x;console.log(JSON.stringify({stage,device:deviceName}));};try{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;browser=await webkit.launch();
 if(process.env.ADDITIVE_CONTEXT_ONLY==='1'){
  await machineSettingsRegression(browser,base,mark);
  await capturePairedSop(browser,base,mark);
  for(const [device,opt,width] of [['desktop',{viewport:{width:1280,height:900},deviceScaleFactor:1},1280],['mobile',devices['iPhone 13'],390]]){
   mark('actual-final-guide-'+device);const c=await browser.newContext({...opt,serviceWorkers:'block'});try{const page=await c.newPage();await verifyGuide(page,width,42);
    const scene=page.locator('figure.'+device).first();await scene.scrollIntoViewIfNeeded();
    const proof=await scene.evaluate(e=>{const img=e.querySelector('img'),r=img.getBoundingClientRect(),pair=e.closest('.pair');return {width:r.width,height:r.height,ratio:Math.abs(r.width/r.height-img.naturalWidth/img.naturalHeight),noLink:!img.closest('a'),order:Number(getComputedStyle(e).order),pairWidth:pair.getBoundingClientRect().width};});
    assert.ok(proof.noLink&&proof.ratio<0.01&&proof.width>=(device==="mobile"?width*0.8:900)&&proof.width<=proof.pairWidth+1,JSON.stringify(proof));if(device==='mobile')assert.equal(proof.order,-1);
    await page.screenshot({path:path.join(sopDir,'guide-preview-'+device+'.png'),scale:'css'});console.log(JSON.stringify({stage:'actual-final-guide-visible',device,proof}));
   }finally{await c.close();}
  }return;
 }
 // A clean independent device has no embedded operational records.
 mark('fresh-empty-context');const empty=await browser.newContext({...devices['iPhone 13'],serviceWorkers:'block'});try{await empty.route(/^https?:/u,r=>r.request().url()===base+newRoute?r.continue():(exactIconRoute(r,base+newRoute)??r.abort()));const page=await empty.newPage();mark('fresh-empty-open');await page.goto(base+newRoute);mark('fresh-empty-bootstrap');await page.waitForFunction(()=>localStorage.getItem('additive-record-offline-single.v2')!==null);mark('fresh-empty-durable-readback');const s=await state(page);assert.equal(s.machines.length,6);assert.equal(s.additives.length,6);assert.equal(s.inspections.length,0);assert.equal(s.dosingRecords.length,0);}finally{await empty.close();}
 for(const device of ['iPhone SE','iPhone 13']){deviceName=device;mark('legacy-synthetic-context');const context=await browser.newContext({...devices[device],timezoneId:'Asia/Taipei',serviceWorkers:'block'});let outward=0;try{
  await context.route(/^https?:/u,r=>[base+oldRoute,base+newRoute].includes(r.request().url())&&r.request().isNavigationRequest()?r.continue():(exactIconRoute(r,base+newRoute)??(outward++,r.abort())));
  await context.addInitScript(({route,seed})=>{if(location.pathname===route&&!localStorage.getItem('additive-record-offline-single.v2'))localStorage.setItem('additive-record-offline-single.v2',JSON.stringify(seed));},{route:oldRoute,seed:data()});
  const page=await context.newPage();page.on('pageerror',e=>console.log(JSON.stringify({stage:'browser-page-error',error:e.name})));mark('legacy-synthetic-open');await page.goto(base+oldRoute);mark('legacy-water-editor-open');const oldWater=await openWater(page),oldGeometry=await geometry(oldWater);
  mark('legacy-water-geometry');assert.ok(!oldGeometry.inside||!oldGeometry.scrollOK||oldGeometry.appearance!=='none'||oldGeometry.labelMin!=='0px','baseline no longer demonstrates old missing water date constraint');await closeSheet(page);
  mark('legacy-dosing-entry-open');const oldDose=await openDosing(page);const oldDosingGeometry=await geometry(oldDose.locator('input[data-field="work-date"]'));await closeSheet(page);
  mark('legacy-durable-readback');const before=stable(await state(page));assert.equal(before.inspections.length,1);assert.equal(before.dosing.length,0);
  // Same origin, new route; no storage seed re-entry and no copied records.
  mark('candidate-same-origin-open');await page.goto(base+newRoute);const today=await page.evaluate(()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}),year=Number(today.slice(0,4)),waterDate=year+'-04-25',workDate=today+'T12:34',badExpiry=(year+50)+'-12-31',goodExpiry=(year+1)+'-12-31';mark('candidate-water-editor-open');await page.locator('[data-dashboard-view="water-level"]').click();const water=await openWater(page),newWater=await geometry(water);mark('candidate-water-geometry');green(newWater,'date');await fillDate(water,waterDate);await closeSheet(page);
  mark('candidate-new-dosing-open');const dose=await openDosing(page),work=dose.locator('input[data-field="work-date"]'),expiration=dose.locator('input[data-field="batch-expiration-date"]').first();
  mark('candidate-expiration-visible');await expiration.waitFor({state:'visible'});const newDosing=await geometry(work),newExpiration=await geometry(expiration);mark('candidate-dosing-geometry');green(newDosing,'datetime-local');green(newExpiration,'date');await fillDate(work,workDate);await fillDate(expiration,badExpiry);console.log(JSON.stringify({stage:'candidate-mobile-geometry-passed',device,baselineWater:oldGeometry,baselineDosing:oldDosingGeometry,candidateWater:newWater,candidateDosing:newDosing,candidateExpiration:newExpiration}));
  // Save only a synthetic new batch inside the isolated test browser.
  mark('candidate-synthetic-batch-fill');await dose.locator('input[data-field="operator"]').fill('測試人員');const chosen=dose.locator('select[data-field="batch-additive"]').first();if(await chosen.inputValue()!=='test-additive')await chosen.selectOption('test-additive');await dose.locator('input[data-field="batch-lot-number"]').first().fill('TEST-LOT');await fillDate(expiration,badExpiry);
  mark('candidate-invalid-expiry-held');await dose.locator('button[type="submit"]').click();await dose.locator('input[data-field="batch-expiration-date"].is-field-error').waitFor({state:'visible',timeout:5000});assert.equal((await state(page)).dosingRecords.length,0);await fillDate(expiration,goodExpiry);mark('candidate-synthetic-batch-submit');await dose.locator('button[type="submit"]').click();await page.locator('#mobile-sheet-modal').waitFor({state:'hidden',timeout:15000});
  // IndexedDB is the canonical live write; localStorage legacy copy updates at bootstrap only.
  mark('candidate-durable-readback');let persisted=null;const until=Date.now()+15000;while(Date.now()<until){persisted=await state(page);if(persisted?.dosingRecords?.length===1)break;await new Promise(r=>setTimeout(r,100));}assert.equal(persisted?.dosingRecords?.length,1,'actual durable new batch');assert.equal(persisted.dosingRecords[0].work_date,workDate);const after=stable(persisted);assert.deepEqual({...after,dosing:[]},before);assert.equal(after.dosing.length,1);assert.equal(after.dosing[0][3],'TEST-LOT');assert.equal(after.dosing[0][4],goodExpiry);mark('candidate-reopen-durable-readback');await page.reload();await page.locator('[data-dashboard-view="dosing-log"]').click();await page.locator('#history-dosing-report-sections tr[data-mobile-action="dosing-row"]').filter({hasText:'TEST-LOT'}).waitFor({state:'visible',timeout:15000});assert.deepEqual(stable(await state(page)),after);assert.equal(outward,0);if(device==='iPhone 13')await transferIsolatedBackup(browser,base,persisted,mark);
  console.log(JSON.stringify({device,baselineWater:oldGeometry,baselineDosing:oldDosingGeometry,candidateWater:newWater,candidateDosing:newDosing,candidateExpiration:newExpiration,oldGeometryOverflow:!oldGeometry.inside||!oldGeometry.scrollOK,oldMissingConstraint:oldGeometry.appearance!=='none'||oldGeometry.labelMin!=='0px',sameOriginSyntheticStoragePreserved:true,syntheticNewBatchPersisted:true,syntheticReopenVerified:true,outOfRangeExpiryRejected:true,externalRequests:outward}));
 }finally{await context.close();}}
 await capturePairedSop(browser,base,mark);
 await responsiveMatrix(browser,base,mark);
}catch(e){const detail=String(e.message??'').split('\n')[0].replace(/[\x00-\x1f\x7f]/gu,' ').slice(0,180);console.error(JSON.stringify({stage:'additive-mobile-date-webkit-held',firstFailure:stage,device:deviceName,error:e.name,detail}));process.exitCode=1;}finally{await browser?.close();server.closeAllConnections();if(server.listening)await new Promise(r=>server.close(r));}})();
