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
 assert.match(html,/id="embedded-initial-backup" type="application\/json">\{"state":/u);
 assert.match(html,/function openMobileWaterEditSheet\(/u);assert.match(html,/function openMobileQuickDosingSheet\(/u);
 assert.match(html,/const STORAGE_KEY = 'additive-record-offline-single\.v2'/u);assert.match(html,/const STATE_DB = 'additive-record-state-db-v1'/u);
});

test('full actual paired context figures follow the workflow and preserve exact assets',()=>{
 const sop=fs.readFileSync(path.join(__dirname,'../sop/index.html'),'utf8'),receipt=JSON.parse(fs.readFileSync(path.join(__dirname,'current-guide-receipt.json'),'utf8')),newReceipt=JSON.parse(fs.readFileSync(path.join(__dirname,'custom-model-guide-receipt.json'),'utf8')),tableReceipt=JSON.parse(fs.readFileSync(path.join(__dirname,'inspection-table-guide-receipt.json'),'utf8')),shiftReceipt=JSON.parse(fs.readFileSync(path.join(__dirname,'dosing-shift-guide-receipt.json'),'utf8')),exact=Object.fromEntries([...receipt.captures,...newReceipt.captures,...tableReceipt.captures,...shiftReceipt.captures].map(c=>[c.name,c.sha256]));
 assert.equal(tableReceipt.sourceSHA,H(require("node:child_process").execFileSync("git",["show","66735b68c5ef22e281d49aabc5a13aa9769dcce2:index.html"],{maxBuffer:5000000})));assert.equal(shiftReceipt.sourceSHA,H(html));assert.equal(shiftReceipt.syntheticRecordsOnly,true);assert.ok(shiftReceipt.captures.some(c=>c.name==='context-05-mobile.png'));assert.equal(tableReceipt.syntheticRecordsOnly,true);assert.ok(tableReceipt.captures.some(c=>c.name==='context-37-mobile.png'));
 const names=[...sop.matchAll(/<img src="([^"]+)"/gu)].map(x=>x[1]);assert.equal(new Set(names).size,names.length);assert.deepEqual(names.filter(n=>!n.startsWith('native-backup-')).sort(),Object.keys(exact).sort());
 assert.equal((sop.match(/電腦操作<\/figcaption>/gu)||[]).length,42);assert.equal((sop.match(/手機操作<\/figcaption>/gu)||[]).length,42);
 assert.doesNotMatch(sop,/虛構測試資料|TEST-LOT|DEMO/u);assert.match(sop,/HUECL2 Bath ml 表/u);assert.match(sop,/不是實體 iPhone Safari/u);assert.match(sop,/重複資料會按現有規則合併/u);assert.match(sop,/紅框：日期/u);assert.match(sop,/尚無紀錄，並非已儲存的結果/u);assert.doesNotMatch(sop,/href="(?:context|step)-/u);assert.match(sop,/@media print/u);
 assert.deepEqual(fs.readdirSync(path.join(__dirname,'../sop')).sort(),['guide-mode.js','index.html',...Object.keys(exact),...['open','selected','confirm','restored'].map(x=>'native-backup-'+x+'.png')].sort());
 for(const [name,hash] of Object.entries(exact)){const b=fs.readFileSync(path.join(__dirname,'../sop',name));assert.equal(H(b),hash);assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');const w=b.readUInt32BE(16),h=b.readUInt32BE(20);assert.ok((w===1280&&h===900)||(w===390&&(h===664||h===844)),'actual complete viewport');}
});

test('complete original workflow preserves setup, integrated entry, lookup, handoff and backup rationale',()=>{
 const guide=fs.readFileSync(path.join(__dirname,'../sop/index.html'),'utf8');
 const ids=[...guide.matchAll(/<section id="([^"]+)">/gu)].map(m=>m[1]);
 const original=["workflow", "setup", "input", "step-01", "step-02", "step-03", "step-04", "step-05", "step-06", "step-07", "step-08", "dashboard", "handoff", "exports", "step-09", "step-10"];assert.deepEqual(ids,["desktop","phone"].flatMap(mode=>original.map(id=>mode+"-"+id)));
 for(const text of ['範本照片框選辨識','逐項核對辨識結果','貼上交接字串匯入','master_state.json','incoming JSON','Excel 報表','完整 JSON（含圖片）'])assert.ok(guide.includes(text),text);
});

test('guide distinguishes full Excel reports from on-screen filters',()=>{
 const guide=fs.readFileSync(path.join(__dirname,'../sop/index.html'),'utf8');assert.match(guide,/篩選只影響畫面查詢，不限制匯出/u);
 const xlsx=html.slice(html.indexOf('  function exportToXlsx(mode)'),html.indexOf('  function exportToCsv()'));const csv=html.slice(html.indexOf('  function exportToCsv()'),html.indexOf('  function toLocalDateRange(days)'));
 assert.match(xlsx,/buildDosingSiteReportRows\(appState\.dosingRecords\)/u);assert.match(csv,/mapDosingRows\(appState\.dosingRecords\)/u);assert.match(csv,/mapInspectionRows\(appState\.inspections\)/u);
});

test('earlier guide captures retain exact prior-release per-image provenance and real linked labels',()=>{
 const r=JSON.parse(fs.readFileSync(path.join(__dirname,'current-guide-receipt.json'),'utf8'));
 const original=require('node:child_process').execFileSync('git',['show','049e0047f81438563d963188ceb6ce6eddcea6f7:index.html'],{maxBuffer:5000000});
 assert.equal(r.schema,'additive-current-one-page-guide-v3');assert.equal(r.sourceSHA,H(original));assert.equal(r.noActualRecords,true);
 assert.deepEqual(r.receipts.map(x=>x.device),['desktop','mobile']);assert.equal(r.captures.length,60);
 assert.equal(r.sources.length,2);for(const q of r.sources){assert.equal(q.sourceSHA,H(original));assert(Number.isInteger(q.captureRun));assert.match(q.artifactDigest,/^sha256:[a-f0-9]{64}$/u);}
 const runs=new Set(r.sources.map(q=>q.captureRun));
 for(const x of r.receipts){assert.equal(x.partNumberVerified,true);assert.equal(x.linkedWaterLabels,true);assert.equal(x.zeroRecords,true);assert.equal(x.outward,0);assert.equal(Object.keys(x.markerCount).length,30);assert.ok(Object.values(x.markerCount).every(n=>n>=1));}
 const current=JSON.parse(fs.readFileSync(path.join(__dirname,'inspection-table-guide-receipt.json'),'utf8'));const revised=JSON.parse(fs.readFileSync(path.join(__dirname,'dosing-shift-guide-receipt.json'),'utf8'));const replaced=new Set([...current.captures,...revised.captures].map(c=>c.name));for(const c of r.captures){const b=replaced.has(c.name)?require('node:child_process').execFileSync('git',['show','1a2212e50c5ca4fc98c47ffb9b3e16cbe74802a1:sop/'+c.name],{maxBuffer:5000000}):fs.readFileSync(path.join(__dirname,'../sop',c.name));assert.equal(H(b),c.sha256);assert.equal(b.length,c.bytes);assert.equal(c.sourceSHA,H(original));assert(runs.has(c.captureRun));}
 const guide=fs.readFileSync(path.join(__dirname,'../sop/index.html'),'utf8');
 for(const x of ['同一筆紀錄有多批次時','核對到期日','目前共 0 筆，並非已儲存','② 解析交接字串','共用資料夾（僅原授權且支援時）','匯出 Excel 報表','框選辨識欄位','本機資料管理（慎用）','固定工作列','＋新增添加劑','備份全部資料','沒有覆蓋匯入選項','日班、小夜班、大夜班、其他','紅色標示','ACC｜HSL-A｜Bath1 btl1 (ml)','L1182086','欄位設定聯動','漏填時的紅色提醒','點該列，再點「編輯此列」'])assert.ok(guide.includes(x),x);
 assert.doesNotMatch(guide,/開啟基本設定|點資料管理會開啟|點「匯出 JSON 備份（含圖片）」/u);
});


// FabHub: app identity and exact icon assets; preserve existing source-only guide provenance.
function fabhubPriorHtml(value,entry){const edits={"index.html":[["<!-- FabHub home icon v1 -->\n<link rel=\"manifest\" href=\"./manifest.webmanifest\">\n<link rel=\"apple-touch-icon\" sizes=\"180x180\" href=\"./fabhub-icon-180.png\">\n<link rel=\"icon\" type=\"image/png\" sizes=\"192x192\" href=\"./fabhub-icon-192.png\">\n<!-- /FabHub home icon v1 -->\n",""]]}[entry];let s=Buffer.isBuffer(value)?value.toString("utf8"):String(value);if(!edits)throw Error("unknown FabHub entry");for(const [after,before] of [...edits].reverse()){if(s.split(after).length!==2)throw Error("FabHub metadata not exact");s=s.replace(after,before);}return s;}
test("FabHub home screen icons match portal, and historical icon-only payload stays byte-identical",async()=>{const F=await import("node:fs/promises"),A=await import("node:assert/strict"),C=await import("node:crypto");const sha=x=>C.createHash("sha256").update(x).digest("hex"),root="";const entries={"index.html":"c272a16be256dc52a795f82f6473ccabb00cf5f47da19e94ea2c5435e8f09a9f"},spec={"180":{"path":"fabhub-icon-180.png","sha":"167c0dfa5e5ae494eac0f76c23f9af42dd53d7f96a90852535b21df799c92f40","purpose":"any"},"192":{"path":"fabhub-icon-192.png","sha":"4e731bcd5f0886a7532e720e217b316db1fa6d5c4d16fac20a1e5daf2f35ea79","purpose":"any"},"512":{"path":"fabhub-icon-512.png","sha":"84fcbd510e575119fb8184d42d03fe43106810bd8f55302f8ffb787a40c63211","purpose":"any maskable"}},expectedIdentity={"name":"添加劑紀錄管理","short_name":"添加劑","start_url":"./","scope":"./","display":"standalone"};const manifest=JSON.parse(await F.readFile(root+"manifest.webmanifest","utf8"));const {icons,...identity}=manifest;A.deepEqual(identity,expectedIdentity);A.deepEqual(icons,[...["192","512"].map(s=>({src:"./"+spec[s].path,sizes:s+"x"+s,type:"image/png",purpose:spec[s].purpose}))]);for(const [size,item] of Object.entries(spec)){const b=await F.readFile(root+item.path);A.equal(sha(b),item.sha);A.equal(b.readUInt32BE(16),Number(size));A.equal(b.readUInt32BE(20),Number(size));}for(const [entry,digest] of Object.entries(entries)){const html=await F.readFile(root+entry,"utf8");A.equal(sha(fabhubPriorHtml(historic,entry)),digest);A.equal((html.match(/rel="apple-touch-icon" sizes="180x180" href="\.\/fabhub-icon-180\.png"/g)||[]).length,1);A.equal((html.match(/rel="icon" type="image\/png" sizes="192x192" href="\.\/fabhub-icon-192\.png"/g)||[]).length,1);A.match(html,/rel=["']manifest["']/i);}});

test('first-use guide teaches actual six-machine and six-additive configuration before any record entry',()=>{
 const g=fs.readFileSync(path.join(__dirname,'../sop/index.html'),'utf8'),master=require('./confirmed-guide-masters.json');
 const setup=g.slice(g.indexOf('<section id="desktop-setup">'),g.indexOf('<section id="desktop-input">'));
 assert.match(g,/<nav[^>]*><a href="#desktop-setup">/u);
 const stages=['新增機台','機台名稱','就地新增添加劑','直接編輯表格欄位','欄位設定聯動','快速複製同型機台','排列機台順序','框選辨識欄位'];
 assert.deepEqual([...setup.matchAll(/<h3>\d+｜([^<]+)<\/h3>/gu)].map(m=>m[1]),stages);
 for(const machine of master.machines){const role=machine.role==='eci'?'ECI':'主機台';assert.ok(setup.includes('<li class="master-machine"><strong>'+machine.name+'</strong>｜'+machine.model+'｜'+role+'</li>'),machine.name);}
 for(const additive of master.additives){assert.ok(setup.includes('<li class="master-additive"><strong>'+additive.name+'</strong>｜'+additive.partNumbers.join('、')+'<br>適用：'+additive.machines.join('、')+'</li>'),additive.name);}
 assert.ok(setup.includes('AgNO3 (%)')&&setup.includes('Bath1 btl1')&&setup.includes('Bath5 btl2'));
});

test('current custom-model and recycle screenshots prove their exact capture source',()=>{const r=JSON.parse(fs.readFileSync(path.join(__dirname,'custom-model-guide-receipt.json'),'utf8'));assert.equal(r.sourceSHA,H(require('node:child_process').execFileSync('git',['show','3eee701c4d7346462b8ab47f469e65cecf9bb82c:index.html'],{maxBuffer:5000000})));assert.equal(r.captures.length,8);assert.match(r.artifactDigest,/^sha256:[a-f0-9]{64}$/u);assert.ok(Number.isInteger(r.captureRun));assert.deepEqual(r.receipts.map(x=>x.device),['desktop','mobile']);for(const x of r.receipts){assert.equal(x.roleIsolation,true);assert.equal(x.staleImportNoResurrection,true);assert.equal(x.zeroRecords,true);assert.equal(x.outward,0);}for(const c of r.captures){const b=fs.readFileSync(path.join(__dirname,'../sop',c.name));assert.equal(H(b),c.sha256);assert.equal(b.length,c.bytes);}});

test('older handoff real fixture uses local work date not UTC creation timestamp after Taipei midnight',()=>{
 const source=fs.readFileSync(path.join(__dirname,'custom-models-browser.cjs'),'utf8');
 const instant=new Date('2026-12-30T16:58:07Z');
 const workDate=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).format(instant);
 assert.equal(instant.toISOString().slice(0,10),'2026-12-30');
 assert.equal(workDate,'2026-12-31');
 assert.match(source,/inspection_date:workDate,remaining_percent:30/);
 assert.match(source,/created_at:timestamp,updated_at:timestamp,inspection_date:workDate/);
});
