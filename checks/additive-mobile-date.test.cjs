const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const historic=require('./historical-product.cjs');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const fixed=/\n  \/\* Shared mobile date containment: the native date picker remains editable\. \*\/[\s\S]*?\/\* End shared mobile date containment\. \*\/\n/u;
const H=x=>crypto.createHash('sha256').update(x).digest('hex');
function contract(text){const block=text.match(fixed)?.[0]??'';return /\.dashboard-inline-grid[\s\S]*?min-inline-size:\s*0/u.test(block)&&/grid-template-columns:\s*minmax\(0, 1fr\)/u.test(block)&&/input\[type="date"\], input\[type="datetime-local"\][\s\S]*?appearance:\s*none[\s\S]*?max-inline-size:\s*100%/u.test(block);}
test('same clean original old CSS fails the shared date containment contract, new CSS passes',()=>{
 const machineFixedCSS='  #machine-form.inline-form {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n    align-items: end;\n  }\n  #machine-form.inline-form > button {\n    white-space: nowrap;\n  }';
 const machinePriorCSS='  #machine-form.inline-form {\n    grid-template-columns: minmax(210px, 1fr) minmax(260px, 1fr) auto auto;\n    align-items: end;\n  }';
 assert.equal(html.split(machineFixedCSS).length,2);const old=fabhubPriorHtml(historic,'index.html').replace(machineFixedCSS,machinePriorCSS).replace(fixed,'');assert.equal(H(old),'c38e71474a2cec5a7338b3b854a7c7d5ca8fc4f804531cd3db9026227bc50eea');
 assert.equal(contract(old),false);assert.equal(contract(html),true);
 assert.match(html,/id="embedded-initial-backup" type="application\/json">null<\/script>/u);
 assert.match(html,/function openMobileWaterEditSheet\(/u);assert.match(html,/function openMobileQuickDosingSheet\(/u);
 assert.match(html,/const STORAGE_KEY = 'additive-record-offline-single\.v2'/u);assert.match(html,/const STATE_DB = 'additive-record-state-db-v1'/u);
});

test('full actual paired context figures follow the workflow and preserve exact assets',()=>{
 const sop=fs.readFileSync(path.join(__dirname,'../sop/index.html'),'utf8'),receipt=JSON.parse(fs.readFileSync(path.join(__dirname,'current-guide-receipt.json'),'utf8')),exact=Object.fromEntries(receipt.captures.map(c=>[c.name,c.sha256]));
 const names=[...sop.matchAll(/<img src="([^"]+)"/gu)].map(x=>x[1]);assert.equal(new Set(names).size,names.length);assert.deepEqual(names.slice().sort(),Object.keys(exact).sort());
 assert.equal((sop.match(/電腦操作<\/figcaption>/gu)||[]).length,27);assert.equal((sop.match(/手機操作<\/figcaption>/gu)||[]).length,27);
 assert.doesNotMatch(sop,/虛構測試資料|TEST-LOT|DEMO/u);assert.match(sop,/HUECL2 Bath ml 表/u);assert.match(sop,/不是實體 iPhone Safari/u);assert.match(sop,/重複資料會按現有規則合併/u);assert.match(sop,/紅框：日期/u);assert.match(sop,/尚無紀錄，並非已儲存的結果/u);assert.doesNotMatch(sop,/href="(?:context|step)-/u);assert.match(sop,/@media print/u);
 assert.deepEqual(fs.readdirSync(path.join(__dirname,'../sop')).sort(),['index.html',...Object.keys(exact)].sort());
 for(const [name,hash] of Object.entries(exact)){const b=fs.readFileSync(path.join(__dirname,'../sop',name));assert.equal(H(b),hash);assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');const w=b.readUInt32BE(16),h=b.readUInt32BE(20);assert.ok((w===1280&&h===900)||(w===390&&(h===664||h===844)),'actual complete viewport');}
});

test('complete original workflow preserves setup, integrated entry, lookup, handoff and backup rationale',()=>{
 const guide=fs.readFileSync(path.join(__dirname,'../sop/index.html'),'utf8');
 const ids=[...guide.matchAll(/<section id="([^"]+)">/gu)].map(m=>m[1]);
 assert.deepEqual(ids,["workflow", "input", "step-01", "step-02", "step-03", "step-04", "step-05", "step-06", "step-07", "step-08", "dashboard", "handoff", "exports", "step-09", "step-10", "setup"]);
 for(const text of ['範本照片框選辨識','逐項核對辨識結果','貼上交接字串匯入','master_state.json','incoming JSON','Excel 報表','完整 JSON（含圖片）'])assert.ok(guide.includes(text),text);
});

test('guide distinguishes full Excel reports from on-screen filters',()=>{
 const guide=fs.readFileSync(path.join(__dirname,'../sop/index.html'),'utf8');assert.match(guide,/篩選只影響畫面查詢，不限制匯出/u);
 const xlsx=html.slice(html.indexOf('  function exportToXlsx(mode)'),html.indexOf('  function exportToCsv()'));const csv=html.slice(html.indexOf('  function exportToCsv()'),html.indexOf('  function toLocalDateRange(days)'));
 assert.match(xlsx,/buildDosingSiteReportRows\(appState\.dosingRecords\)/u);assert.match(csv,/mapDosingRows\(appState\.dosingRecords\)/u);assert.match(csv,/mapInspectionRows\(appState\.inspections\)/u);
});

test('current guide retains exact per-image source and actual dual-device capture provenance',()=>{
 const r=JSON.parse(fs.readFileSync(path.join(__dirname,'current-guide-receipt.json'),'utf8'));
 assert.equal(r.schema,'additive-current-one-page-guide-v2');assert.equal(r.sourceSHA,H(html));
 assert.equal(r.noActualRecords,true);assert.deepEqual(r.receipts.map(x=>x.device),['desktop','mobile']);
 assert.equal(r.captures.length,54);assert(r.sources.length>=2);
 const sourceIds=new Set(r.sources.map(x=>x.sourceSHA));assert(sourceIds.has(r.latestVisualSourceSHA));const previousVisual=require("node:child_process").execFileSync("git",["show","28d6697d4b1630405db05d1d7e665da67c4db2c5:index.html"],{cwd:path.join(__dirname,".."),encoding:"utf8",maxBuffer:5000000}).replace("const only=['water-level','dosing-log'].includes(options?.view)?options.view:dashboardMainView;","const only=options.view||dashboardMainView;").replace("dom.historyFilter.addEventListener('input', ()=>renderHistoryTables());","dom.historyFilter.addEventListener('input', renderHistoryTables);").replace("dom.historyFilter.addEventListener('change', ()=>renderHistoryTables());","dom.historyFilter.addEventListener('change', renderHistoryTables);");assert.equal(H(previousVisual),r.latestVisualSourceSHA);assert.equal(r.handoffVisualSourceSHA,H(require("node:child_process").execFileSync("git",["show","dc302070db7d218bfe50acca63ca50b7d23be4bc:index.html"],{cwd:path.join(__dirname,".."),encoding:"utf8",maxBuffer:5000000})));assert(sourceIds.has(r.handoffVisualSourceSHA));assert.equal(r.waterVisualSourceSHA,H(html));assert(sourceIds.has(r.waterVisualSourceSHA));
 for(const x of r.receipts){assert.equal(x.partNumberBlank,true);assert.equal(x.zeroRecords,true);assert.equal(x.outward,0);assert.equal(Object.keys(x.markerCount).length,27);assert.ok(Object.values(x.markerCount).every(n=>n>=1));}
 for(const c of r.captures){const b=fs.readFileSync(path.join(__dirname,'../sop',c.name));assert.equal(H(b),c.sha256);assert.equal(b.length,c.bytes);assert(sourceIds.has(c.sourceSHA));assert(Number.isInteger(c.captureRun));}
 for(const c of r.captures.filter(x=>/^context-(02|04|05|06|07|11|12|13|14|15|18|21|22|23)-/u.test(x.name)))assert.equal(c.sourceSHA,r.latestVisualSourceSHA);
 for(const c of r.captures.filter(x=>/^context-(16|17|19|20|25)-/u.test(x.name)))assert.equal(c.sourceSHA,r.handoffVisualSourceSHA);
 for(const c of r.captures.filter(x=>/^context-(01|03|08)-/u.test(x.name)))assert.equal(c.sourceSHA,r.waterVisualSourceSHA);
 const guide=fs.readFileSync(path.join(__dirname,'../sop/index.html'),'utf8');
 for(const x of ['同一筆紀錄有多批次時','核對到期日','目前共 0 筆，並非已儲存','② 解析交接字串','共用資料夾（僅原授權且支援時）','匯出 Excel 報表','框選辨識欄位','本機資料管理（慎用）','固定工作列','＋新增添加劑','備份全部資料','沒有覆蓋匯入選項','日班、小夜班、大夜班、其他','紅框與說明'])assert.ok(guide.includes(x),x);
 assert.doesNotMatch(guide,/開啟基本設定|點資料管理會開啟|點「匯出 JSON 備份（含圖片）」/u);
});


// FabHub: app identity and exact icon assets; preserve existing source-only guide provenance.
function fabhubPriorHtml(value,entry){const edits={"index.html":[["<!-- FabHub home icon v1 -->\n<link rel=\"manifest\" href=\"./manifest.webmanifest\">\n<link rel=\"apple-touch-icon\" sizes=\"180x180\" href=\"./fabhub-icon-180.png\">\n<link rel=\"icon\" type=\"image/png\" sizes=\"192x192\" href=\"./fabhub-icon-192.png\">\n<!-- /FabHub home icon v1 -->\n",""]]}[entry];let s=Buffer.isBuffer(value)?value.toString("utf8"):String(value);if(!edits)throw Error("unknown FabHub entry");for(const [after,before] of [...edits].reverse()){if(s.split(after).length!==2)throw Error("FabHub metadata not exact");s=s.replace(after,before);}return s;}
test("FabHub home screen icons match portal, and historical icon-only payload stays byte-identical",async()=>{const F=await import("node:fs/promises"),A=await import("node:assert/strict"),C=await import("node:crypto");const sha=x=>C.createHash("sha256").update(x).digest("hex"),root="";const entries={"index.html":"c272a16be256dc52a795f82f6473ccabb00cf5f47da19e94ea2c5435e8f09a9f"},spec={"180":{"path":"fabhub-icon-180.png","sha":"167c0dfa5e5ae494eac0f76c23f9af42dd53d7f96a90852535b21df799c92f40","purpose":"any"},"192":{"path":"fabhub-icon-192.png","sha":"4e731bcd5f0886a7532e720e217b316db1fa6d5c4d16fac20a1e5daf2f35ea79","purpose":"any"},"512":{"path":"fabhub-icon-512.png","sha":"84fcbd510e575119fb8184d42d03fe43106810bd8f55302f8ffb787a40c63211","purpose":"any maskable"}},expectedIdentity={"name":"添加劑紀錄管理","short_name":"添加劑","start_url":"./","scope":"./","display":"standalone"};const manifest=JSON.parse(await F.readFile(root+"manifest.webmanifest","utf8"));const {icons,...identity}=manifest;A.deepEqual(identity,expectedIdentity);A.deepEqual(icons,[...["192","512"].map(s=>({src:"./"+spec[s].path,sizes:s+"x"+s,type:"image/png",purpose:spec[s].purpose}))]);for(const [size,item] of Object.entries(spec)){const b=await F.readFile(root+item.path);A.equal(sha(b),item.sha);A.equal(b.readUInt32BE(16),Number(size));A.equal(b.readUInt32BE(20),Number(size));}for(const [entry,digest] of Object.entries(entries)){const html=await F.readFile(root+entry,"utf8");A.equal(sha(fabhubPriorHtml(historic,entry)),digest);A.equal((html.match(/rel="apple-touch-icon" sizes="180x180" href="\.\/fabhub-icon-180\.png"/g)||[]).length,1);A.equal((html.match(/rel="icon" type="image\/png" sizes="192x192" href="\.\/fabhub-icon-192\.png"/g)||[]).length,1);A.match(html,/rel=["']manifest["']/i);}});
