const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
test('one work page has one edit entry and current machine master actions',()=>{
 assert.doesNotMatch(html,/<button[^>]+data-tab="settings"/u,'settings must not be a separate destination');
 assert.doesNotMatch(html,/id="dashboard-edit-mode-toggle"/u,'duplicate top edit entry');
 assert.equal((html.match(/id="dashboard-floating-edit-toggle"/gu)||[]).length,1);
 assert.doesNotMatch(html,/data-action="(?:save|cancel)-machine-template-inline"/u,'duplicate per-table controls');
 assert.match(html,/data-action="add-dashboard-machine"/u);assert.match(html,/button\('add-dashboard-additive'/u);
});
test('table template controls absent while existing configuration and photo OCR retained',()=>{
 assert.doesNotMatch(html,/id="(?:machine-template-source|dashboard-template-dialog)"|data-action="apply-machine-template-inline"/u);
 assert.match(html,/function sanitizeReportTemplateEntry\(/u);assert.match(html,/inspection_mapping_explicit:true/u);assert.match(html,/__new_dashboard_additive__/u);
 assert.match(html,/class="machine-reorder-handle"/u);assert.match(html,/add-inline-inspection-column/u);assert.match(html,/add-inline-dosing-column/u);
});
test('only contextual management and explicitly chosen photo template expand',()=>{assert.match(html,/button\('manage-dashboard-machine'/u);assert.doesNotMatch(html,/button\('edit-dashboard-additive'/u);assert.match(html,/id="dashboard-roi-controls" class="roi-grid is-hidden"/u);assert.match(html,/function openDashboardRoi\(/u);assert.match(html,/function setDashboardRoiControls\(/u);assert.match(html,/position: sticky;[\s\S]*?dashboard-work-actions/u);});
test('export/backup/import use three direct actions without dropdowns',()=>{
 assert.doesNotMatch(html,/id="(?:report-export-format|backup-export-scope|import-mode)"/u);assert.match(html,/id="export-xlsx-btn"[^>]*>匯出 Excel 報表/u);assert.match(html,/id="export-json-btn"[^>]*>備份全部資料/u);assert.match(html,/id="import-backup-btn"[^>]*>匯入備份/u);assert.match(html,/exportToXlsx\('report'\)/u);assert.match(html,/exportToJsonBackup\('all'\)/u);
 assert.doesNotMatch(html,/id="(?:export-xlsx-full-btn|export-csv-btn|export-json-today-btn|export-json-7days-btn|export-json-all-btn)"/u);
 assert.doesNotMatch(html,/id="(?:backup-data-management|data-management-action|open-data-management-btn)"/u);assert.match(html,/id="reset-local-workspace-btn"/u);assert.match(html,/id="local-reset-dialog"/u);
});
test('backup date ranges use the browser local calendar for UTC stored timestamps',()=>{
 const oldTZ=process.env.TZ;process.env.TZ='Asia/Taipei';try{
  const extract=name=>{const start=html.indexOf('  function '+name+'('),end=html.indexOf('\n  function ',start+2);assert(start>=0&&end>start);return html.slice(start,end);};
  const within=new Function(extract('localDateInputValue')+'\n'+extract('dateOnly')+'\n'+extract('isDateWithinRange')+'\nreturn isDateWithinRange;')();
  assert.equal(within('2026-12-28T20:00:00.000Z','2026-12-29','2026-12-29'),true,'UTC evening is today on Taipei calendar');
  assert.equal(within('2026-12-28T15:59:59.000Z','2026-12-29','2026-12-29'),false);
  assert.equal(within('2026-12-29','2026-12-29','2026-12-29'),true);
  process.env.TZ='America/Los_Angeles';
  assert.equal(within('2026-12-29T07:59:59.000Z','2026-12-29','2026-12-29'),false,'prior local day must not be included');
  assert.equal(within('2026-12-29T08:00:00.000Z','2026-12-29','2026-12-29'),true,'exact local midnight is included');
  assert.equal(within('2026-12-29','2026-12-29','2026-12-29'),true);
 }finally{if(oldTZ===undefined)delete process.env.TZ;else process.env.TZ=oldTZ;}
});

test('bundled SheetJS CFB creates a valid ZIP with exact UTF-8 CSV bytes and names',()=>{
 const vm=require('node:vm'),{execFileSync}=require('node:child_process');
 const vendor=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gu)].map(m=>m[1]).find(x=>x.includes('cfb_new')&&x.includes('xlsx.js'));
 assert(vendor);const c={console,Uint8Array,ArrayBuffer,TextEncoder,TextDecoder};c.window=c;vm.createContext(c);vm.runInContext(vendor,c);
 const start=html.indexOf('  function buildCsvZip('),end=html.indexOf('  function exportToCsv(',start);assert(start>=0&&end>start);
 const build=new Function(html.slice(start,end)+'\nreturn buildCsvZip;')();
 const entries=['acid','inspection','inspection_report','summary'].map((n,i)=>({filename:'additive_'+n+'_2026-12-29.csv',csv:'測試欄位,值\n原文,'+i+'\n'}));
 const zip=Buffer.from(build(c.XLSX,entries));
 const parsed=JSON.parse(execFileSync('python3',['-c','import zipfile,io,sys,json,hashlib;z=zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read()));assert z.testzip() is None;print(json.dumps({n:hashlib.sha256(z.read(n)).hexdigest() for n in z.namelist()}))'],{input:zip,encoding:'utf8'}));
 assert.deepEqual(parsed,Object.fromEntries(entries.map(e=>[e.filename,require("node:crypto").createHash("sha256").update(e.csv).digest("hex")])));
});

test('draft persistence uses the actual captured snapshot, never a boolean',()=>{
 const old='const pending=dashboardEditMode&&dashboardEditSnapshot&&!opts.commitDashboard;';
 const current=html.match(/const pending=dashboardEditMode&&dashboardEditSnapshot&&!opts\.commitDashboard\?dashboardEditSnapshot:null;/u)?.[0];assert(current);
 const snap={reportTemplates:{m:{inspection_columns:[1]}},machineDisplayOrder:['m']};
 const evaluate=code=>new Function('dashboardEditMode','dashboardEditSnapshot','opts',code+'return pending;')(true,snap,{});
 assert.equal(evaluate(old),true);assert.strictEqual(evaluate(current),snap);assert.deepEqual(evaluate(current).reportTemplates,snap.reportTemplates);
});

test('history event view cannot be mistaken for a dashboard view',()=>{
 const old='const only=options.view||dashboardMainView;',current=html.match(/const only=\['water-level','dosing-log'\]\.includes\(options\?\.view\)\?options\.view:dashboardMainView;/u)?.[0];assert(current);
 const evaluate=code=>new Function('options','dashboardMainView',code+'return only;')({view:{window:true}},'dosing-log');
 assert.deepEqual(evaluate(old),{window:true});assert.equal(evaluate(current),'dosing-log');
});
