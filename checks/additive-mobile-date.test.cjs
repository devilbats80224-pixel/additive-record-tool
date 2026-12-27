const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const fixed=/\n  \/\* Shared mobile date containment: the native date picker remains editable\. \*\/[\s\S]*?\/\* End shared mobile date containment\. \*\/\n/u;
const H=x=>crypto.createHash('sha256').update(x).digest('hex');
function contract(text){const block=text.match(fixed)?.[0]??'';return /\.dashboard-inline-grid[\s\S]*?min-inline-size:\s*0/u.test(block)&&/grid-template-columns:\s*minmax\(0, 1fr\)/u.test(block)&&/input\[type="date"\], input\[type="datetime-local"\][\s\S]*?appearance:\s*none[\s\S]*?max-inline-size:\s*100%/u.test(block);}
test('same clean original old CSS fails the shared date containment contract, new CSS passes',()=>{
 const old=html.replace(fixed,'');assert.equal(H(old),'c38e71474a2cec5a7338b3b854a7c7d5ca8fc4f804531cd3db9026227bc50eea');
 assert.equal(contract(old),false);assert.equal(contract(html),true);
 assert.match(html,/id="embedded-initial-backup" type="application\/json">null<\/script>/u);
 assert.match(html,/function openMobileWaterEditSheet\(/u);assert.match(html,/function openMobileQuickDosingSheet\(/u);
 assert.match(html,/const STORAGE_KEY = 'additive-record-offline-single\.v2'/u);assert.match(html,/const STATE_DB = 'additive-record-state-db-v1'/u);
});
