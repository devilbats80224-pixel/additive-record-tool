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

test('public illustrated SOP uses only the three controlled synthetic WebKit screenshots',()=>{
 const sop=fs.readFileSync(path.join(__dirname,'../sop/index.html'),'utf8'),assets=['water-edit.png','dosing-entry.png','dosing-readback.png'];
 assert.deepEqual([...sop.matchAll(/<img src="([^"]+)"/gu)].map(x=>x[1]),assets);
 assert.match(sop,/虛構資料/u);assert.match(sop,/不是現場紀錄/u);assert.match(sop,/並非實體 iPhone Safari/u);assert.match(sop,/合併匯入（保留現有）/u);
 const exact={'water-edit.png':'b166e48a74c55902f1bf509ead87fb9e5b5fb79e24737d9291f5661cff5a77a2','dosing-entry.png':'37c6dc437362f60b47702a69067a28ec46add670ddaef97014fdf7be9d6fa8b8','dosing-readback.png':'3c2424f828fd39c60ad11e2cc769276c6fd6984fb8183248d03d281f834e26c6'};
 for(const image of assets){const b=fs.readFileSync(path.join(__dirname,'../sop',image));assert.equal(H(b),exact[image]);assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.ok(b.readUInt32BE(16)>0&&b.readUInt32BE(20)>0);}
});
