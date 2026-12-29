const test=require('node:test'),A=require('node:assert/strict'),F=require('node:fs'),P=require('node:path'),vm=require('node:vm');
const html=F.readFileSync(P.join(__dirname,'../index.html'),'utf8');
test('fixed dosing prefix keeps other custom order and exports legacy blank shift',()=>{
 const start=html.indexOf('  function getDosingColumnOrderForMachine('),end=html.indexOf('  function getDosingColumnLabel(',start);
 const c=vm.createContext({DOSING_FIXED_COLUMNS:['dosing_date','shift','operator_name'],DEFAULT_DOSING_REPORT_COLUMNS:[],getMachineReportTemplate:()=>({dosing_columns:['custom:1','operator_name','part_number','dosing_date','chemical_name'],inspection_columns:[]}),sanitizeDosingReportColumns:x=>x,findMachine:()=>({}),isHuecl2EciMachineName:()=>false,isHuecl2BathMachineName:()=>false,classifyMachineIdentity:()=>({model_type:'NEXT'}),normalizeFixedDosingColumns:cols=>['dosing_date','shift','operator_name',...cols.filter(x=>!['dosing_date','shift','operator_name'].includes(x))]});
 vm.runInContext(html.slice(start,end),c);
 A.deepEqual(JSON.parse(JSON.stringify(c.getDosingColumnOrderForMachine('m'))),['dosing_date','shift','operator_name','custom:1','part_number','chemical_name']);
 const exp=html.indexOf('  function buildDosingSiteReportRows('),stop=html.indexOf('  function buildAdditiveRawRows(',exp);
 const x=vm.createContext({formatDateTime:x=>x,dosingShiftDisplayValue:r=>r.shift||''});
 vm.runInContext(html.slice(exp,stop),x);const rows=JSON.parse(JSON.stringify(x.buildDosingSiteReportRows([{work_date:'2026-12-29',operator_name:'甲',shift:'小夜班'},{work_date:'2026-12-28'}])));
 A.deepEqual(Object.keys(rows[0]).slice(0,3),['DATE','Shift','添加者']);A.equal(rows[0].Shift,'小夜班');A.equal(rows[1].Shift,'');
});
test('historical Bath text stays a location, genuine shift is not recast, and raw CSV still includes shift',()=>{
 const s=html.indexOf('  function dosingShiftDisplayValue('),e=html.indexOf('  function dosingShiftEditOptions(',s);const c=vm.createContext({});vm.runInContext(html.slice(s,e),c);
 A.equal(c.dosingShiftDisplayValue({shift:'Bath1 btl1'}),'');A.equal(c.dosingShiftDisplayValue({shift:'大夜班'}),'大夜班');A.equal(c.dosingShiftDisplayValue({}),'');
 const p=html.indexOf('  function mapDosingRows('),q=html.indexOf('  function mapInspectionRows(',p);const raw=vm.createContext({toOperationGroupDisplay:()=>''});vm.runInContext(html.slice(p,q),raw);A.equal(raw.mapDosingRows([{shift:'小夜班'}])[0].shift,'小夜班');
 A.match(html,/\['additive_acid_'\+date\+'\.csv',mapDosingRows\(appState\.dosingRecords\)\]/);
});
