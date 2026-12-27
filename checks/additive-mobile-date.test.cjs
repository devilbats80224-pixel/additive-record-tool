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

test('chronological paired SOP uses exact hosted red-box screenshots and no old duplicate images',()=>{
 const sop=fs.readFileSync(path.join(__dirname,'../sop/index.html'),'utf8'),exact={"step-01-desktop.png":"7ea9391cac5dc1a3b8799c8103dade37f01afe2a2cf61c653b1316ff83cad69d","step-01-mobile.png":"381ad5e0529ce6f81d75e7ad7bdf9627740a09570e348d0cff3f3ea9c45d978f","step-02-desktop.png":"6b1441b823ff390f2fd254f648c39ab245dfe7129d61df929452262bd96a4447","step-02-mobile.png":"436629806b780335c5cfe004165a4d92b274b8e9028825dfae18d81d6e726af8","step-03-desktop.png":"387210c527ed7e5c6483b86163b3ed15e5c3c68be4e7bc8f4d13f93470156c4a","step-03-mobile.png":"3eddb4f53c54ae7cb48274cb3951ce333ff621fd81259b1d0a48318f869d3a4d","step-04-desktop.png":"e6413f7ff4b3f2f7d4ac9734f28201fb0ab3528b424e75902d1c1867e7bdffba","step-04-mobile.png":"2d63dea0879d4d54b90dfadb9c2d9a68ad469413befbd8aada1bc150a2970a16","step-05-desktop.png":"129027a7db5639ccf3604ab8015d6683c5495134e2cf15e4b760da5c47543b08","step-05-mobile.png":"ce77e7ae286af6940a8ff51aa10771d33772907d36166e80eed4c4d498106db9","step-06-desktop.png":"7d87655cb5466531c0f3f89556711b7ebd7835cea878ec1b40a9ce8100126120","step-06-mobile.png":"7b063b130a311f1e123241e400b164aeba486bb814b852bfff8f294c8af38d40","step-07-desktop.png":"6531fc1d01d72f92bdfbd2d58c125ab89c35a7d8353ad4503906562d10e551f1","step-07-mobile.png":"4cabd0c5f824ba3688a14df5eff2e298690140e75ecdadb0c3019da1626c2eb0","step-08-desktop.png":"4f635f953de0d4976066ab0a0776c431359b97917f7b6c4ff50c0d4ad5626df7","step-08-mobile.png":"86d573d9eb4a2b4a913446c3118b4dc2a23260d314bf44e1cc4b856fdfcef8ee","step-09-desktop.png":"68a7fce7461f1a62a50c545cb57ef926aaa5d9bb893419da941aaddd93eb13be","step-09-mobile.png":"2e1614fd591b2cb32d4803e80b51e018e3b97cbac88a89f48673d4633c89ba66","step-10-desktop.png":"d10a4efed307920f030f67134b7e6f9496030e033bad619cfcee316a40763d99","step-10-mobile.png":"a10e881739b8887750b5b3196785e6a2a50bc53e6ab9d5c4a5383ccd99db0e8c"};
 assert.deepEqual([...sop.matchAll(/<img src="([^"]+)"/gu)].map(x=>x[1]),Object.keys(exact));
 assert.equal((sop.match(/電腦操作<\/figcaption>/gu)||[]).length,10);
 assert.equal((sop.match(/手機操作<\/figcaption>/gu)||[]).length,10);
 assert.match(sop,/虛構測試資料/u);assert.match(sop,/不是實體 iPhone Safari/u);assert.match(sop,/合併匯入（保留現有）/u);assert.match(sop,/紅框/u);
 assert.deepEqual(fs.readdirSync(path.join(__dirname,'../sop')).sort(),['index.html',...Object.keys(exact)]);
 for(const [name,hash] of Object.entries(exact)){const b=fs.readFileSync(path.join(__dirname,'../sop',name));assert.equal(H(b),hash);assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');const w=b.readUInt32BE(16),h=b.readUInt32BE(20);assert(w>=320&&w<=440&&h>=200&&h<=300,'actual control-context crop required');}
});

test('complete original workflow preserves setup, integrated entry, lookup, handoff and backup rationale',()=>{
 const guide=fs.readFileSync(path.join(__dirname,'../sop/index.html'),'utf8');
 const ids=[...guide.matchAll(/<section id="([^"]+)">/gu)].map(m=>m[1]);
 assert.deepEqual(ids,['workflow','setup','input','dashboard','step-01','step-02','step-03','step-04','step-05','step-06','step-07','step-08','handoff','exports','step-09','step-10']);
 for(const text of ['範本照片框選辨識','逐項核對辨識結果','貼上交接字串匯入','master_state.json','incoming JSON','Excel／CSV','完整 JSON（含圖片）'])assert.ok(guide.includes(text),text);
});
