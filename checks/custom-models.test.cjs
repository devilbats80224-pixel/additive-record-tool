const test=require('node:test'),A=require('node:assert/strict'),F=require('node:fs'),P=require('node:path');
const html=F.readFileSync(P.join(__dirname,'../index.html'),'utf8'),data=require('./confirmed-guide-masters.json');
test('fresh embedded data is exactly the confirmed master list, with no records or images',()=>{
 const b=JSON.parse(html.match(/id="embedded-initial-backup" type="application\/json">(.*?)<\/script>/s)[1]);A.ok(b?.state);
 const {machines,additives,reportTemplates,inspections,dosingRecords}=b.state;
 A.deepEqual(machines.map(m=>({name:m.name,model:m.model_type,role:m.machine_role})),data.machines);
 const names=Object.fromEntries(machines.map(m=>[m.id,m.name]));
 A.deepEqual(additives.map(a=>({name:a.name,partNumbers:a.partNumbers,machines:a.machineIds.map(id=>names[id])})),data.additives);
 A.equal(Object.keys(reportTemplates).length,6);A.deepEqual(inspections,[]);A.deepEqual(dosingRecords,[]);A.deepEqual(b.images,[]);
});
test('new custom machine type is normalized and stays distinct from role',()=>{
 const get=n=>{const start=html.indexOf('  function '+n+'(');A.ok(start>=0,n);const end=html.indexOf('\n  function ',start+2);return html.slice(start,end)};
 const fn=new Function('const normalizeText=x=>String(x).toUpperCase();'+get('normalizeMachineModel')+get('classifyMachineIdentity')+';return classifyMachineIdentity')();
 A.deepEqual(fn({name:'HUECL2',model_type:'  new   Model ',machine_role:'eci'}),{model_type:'NEW MODEL',machine_role:'eci'});
 A.deepEqual(fn({name:'HUECL2',model_type:'other',machine_role:'main'}),{model_type:'other',machine_role:'main'});
 A.deepEqual(fn({name:'HUECL2'}),{model_type:'3D',machine_role:'main'});
 A.match(html,/id="machine-custom-model"/);A.match(html,/id="machine-role-source"/);
});
