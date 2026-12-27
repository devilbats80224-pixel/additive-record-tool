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
 const sop=fs.readFileSync(path.join(__dirname,'../sop/index.html'),'utf8'),exact={"step-01-desktop.png":"35cc6bc6c268c3cbfd5a9007200a4ae841f8d47d99e5546e332fad8d9e64e08d","step-01-mobile.png":"96e0c27af1436021cc9b63c8bfbe6f47440639c36b6ec0e8e3d0ebc8c14d9035","step-02-desktop.png":"c226f588b6bffc967dff3388d63460aed8d9e52fd5f9de18a844467ea82b3eb7","step-02-mobile.png":"f847f328f2d895d5fe6e707c63f6d21d1d6c0e81f1c1ce56a7a0ba94c53a8271","step-03-desktop.png":"3fd9872f148c651e7be2accf27f266b2e33bcf4b0f6321305167fc7557044999","step-03-mobile.png":"94b1207d12e1dca5c9f9c4e795d84381edbd5230581730ef44080f6fb9ea5055","step-04-desktop.png":"c352b9eaf24745cc4ce8e74b3dc6ec4a2dcb47dd734ee0197dcba57709050780","step-04-mobile.png":"70bffa4c8b60f98f9f0495895cc02a96bd7a540a0e2752dfe18aa9e0cba4a02b","step-05-desktop.png":"1d3f667f88acf94e4d091a2b287185d2445c61e24f37c7284833d2335e32720e","step-05-mobile.png":"d385e227b82c00e79461322385040ec048b63bf14d954c8d1098ced0c19fa020","step-06-desktop.png":"b9cd308cad75e5263959dd3e70faf9ea9e86aee529baee91f29acd612ea3e915","step-06-mobile.png":"b389e88cae613ee36ce5ee583074eefad23b3f8d4fa1d5aca2fc1be5a4642955","step-07-desktop.png":"3edb2ec5d51d3b689908caf180d6608f6b9ce7aad555552b0b0e11fdf16221f9","step-07-mobile.png":"7fa5e6a0a2919beabfab31fca2f86156417d863c400dbd136716ff4d722b9fa7","step-08-desktop.png":"97ef21919c519c0cae7757bbb8f37fda142eaf47d94c5e65feeec84d8258021d","step-08-mobile.png":"1d4466dd560a66f8a7829e2f7dfa200b779887de384bc105e5a16c9cd8750f4f","step-09-desktop.png":"c69a638a28283c3ea9b50d5eff90ea35342d5c5a8433cf085e551f12e69c407e","step-09-mobile.png":"e30666b046d8494195052a664926ffedd877431efd2535a86bbd383356adaede","step-10-desktop.png":"7fbaa1ab510bcaf329c726f0b4db06d57d2e7209c1f38db6901d0746d2a8754a","step-10-mobile.png":"26134db298016a687c5dc00890275eabeddacd4ad1e98482119955456caf612e"};
 assert.deepEqual([...sop.matchAll(/<img src="([^"]+)"/gu)].map(x=>x[1]),Object.keys(exact));
 assert.equal((sop.match(/電腦版（1280×900）<\/figcaption>/gu)||[]).length,10);
 assert.equal((sop.match(/手機版（iPhone 13 尺寸）<\/figcaption>/gu)||[]).length,10);
 assert.match(sop,/虛構測試資料/u);assert.match(sop,/不是實體 iPhone Safari/u);assert.match(sop,/合併匯入（保留現有）/u);assert.match(sop,/紅框/u);
 assert.deepEqual(fs.readdirSync(path.join(__dirname,'../sop')).sort(),['index.html',...Object.keys(exact)]);
 for(const [name,hash] of Object.entries(exact)){const b=fs.readFileSync(path.join(__dirname,'../sop',name));assert.equal(H(b),hash);assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.deepEqual([b.readUInt32BE(16),b.readUInt32BE(20)],name.includes('desktop')?[1280,900]:[390,664]);}
});
