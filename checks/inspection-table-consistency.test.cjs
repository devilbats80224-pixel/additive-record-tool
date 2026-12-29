const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
test('inspection report export preserves stored inspector and blank legacy values after Shift',()=>{
 const start=html.indexOf('  function mapInspectionReportRowsForMachine('),stop=html.indexOf('  function mapInspectionReportRows(',start);
 const c=vm.createContext({getMachineReportTemplate:()=>({inspection_columns:[{key:'a',label:'ACC (%)'}],inspection_show_remark:true}),buildInspectionReportMatrix:(_r)=>({columns:[{key:'a',label:'ACC (%)'}],showRemark:true,rows:[{date:'2026-12-29',shift:'日班',operator_name:'巡檢員甲',values:{a:{value:0,count:1}},notes:[]},{date:'2026-12-28',shift:'大夜班',values:{},notes:[]}]}),getInspectionColumnDisplayLabel:c=>c.label});
 vm.runInContext(html.slice(start,stop),c);const rows=JSON.parse(JSON.stringify(c.mapInspectionReportRowsForMachine([], 'm')));
 assert.deepEqual(Object.keys(rows[0]),['DATE','Shift','巡檢者','ACC (%)','Remark']);assert.equal(rows[0]['巡檢者'],'巡檢員甲');assert.equal(rows[1]['巡檢者'],'');assert.equal(rows[0]['ACC (%)'],0);
});
test('both report table footers are outside their horizontally scrolled table, and idle empty table has no action header',()=>{
 const a=html.indexOf('  function renderDosingReportSections('),b=html.indexOf('  function renderInspectionReportSections('),c=html.indexOf('  function collectDashboardQuickDosingBatchRows(',b);
 for(const source of [html.slice(a,b),html.slice(b,c)]){
   assert.match(source,/hasActionColumn/);assert.match(source,/block\.appendChild\(wrap\);\s*block\.appendChild\(footer\);/);assert.match(source,/目前尚無紀錄/);
 }
 assert.match(html.slice(b,c),/inspectorTh\.textContent = '巡檢者'/);
});

test('today and full record handoff use one backward-compatible payload and explicit photo limitation',()=>{
 assert.match(html,/id="copy-full-handoff-btn"/);
 assert.match(html,/function createHandoffPayloadForToday\(\)\s*\{\s*return createHandoffPayload\('today'\)/);
 assert.match(html,/function createHandoffPayload\(scope\)/);
 assert.match(html,/scope === 'all'/);
 assert.match(html,/copyHandoffString\('all'\)/);
 assert.match(html,/交接字串不含照片/);
 assert.match(html,/HANDOFF_PREFIX = 'ADDLOG-V1'/);
});
