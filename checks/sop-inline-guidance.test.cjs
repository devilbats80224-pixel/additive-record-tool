const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../sop/index.html'),'utf8');
test('每張完整實圖後面立即逐項說明，編號與原標記相連',()=>{
 const figs=[...html.matchAll(/<figure class="(?:desktop|mobile)">([\s\S]*?)<\/figure>/g)];
 assert.equal(figs.length,84);
 for(const [,fig] of figs){
  const name=fig.match(/src="context-(\d+)-(desktop|mobile)\.png"/);
  assert.ok(name);
  assert.match(fig,new RegExp('</div>\\s*<ol class="figure-steps" data-context="'+name[1]+'-'+name[2]+'">'));
  const labels=[...fig.matchAll(/<span class="adjacent-action" data-number="(\d+)"[^>]*>((?:<span>[^<]+<br>[^<]+<\/span>)|[^<]+)<\/span>/g)].map(x=>[x[0],x[1],x[2].replace(/<[^>]+>/g,"")]);
  assert.ok(labels.length,'每個操作短詞必須直接與同一個源圖紅框相鄰 '+name[0]);assert.doesNotMatch(fig,/class="image-action-strip"/);
  const steps=[...fig.matchAll(/<li><span class="step-number">(\d+)<\/span>\s*([^<]+)<\/li>/g)];
  assert.ok(steps.length>=1,name[0]);assert.equal(labels.length,steps.length,name[0]);assert.ok(labels.every(x=>x[2].length>=2));
  assert.deepEqual(steps.map(x=>+x[1]),Array.from({length:steps.length},(_,i)=>i+1),name[0]);
  assert.ok(steps.every(x=>x[2].length>=10),name[0]);
  if(['12','13','20','32','34'].includes(name[1])) assert.equal(steps.length,2,name[0]);
  if(name[1]==='32')assert.doesNotMatch(fig,/single-image-number/);
  if(name[1]==='37')assert.equal(steps.length,3,name[0]);
 }
 assert.ok(html.indexOf('context-12-desktop.png')<html.indexOf('context-01-desktop.png'));
});

test('actual native backup chooser, selected valid file, confirmation and restored six masters have matching raw evidence',()=>{
 const r=JSON.parse(fs.readFileSync(path.join(__dirname,'native-picker-receipt.json'),'utf8'));
 const H=b=>require('node:crypto').createHash('sha256').update(b).digest('hex');assert.equal(r.appSHA,H(fs.readFileSync(path.join(__dirname,'../index.html'))));
 assert.equal(r.publicPresetOnly,true);assert.equal(r.noPrivateFiles,true);assert.equal(r.actualSelected,true);assert.equal(r.actualRestored,true);assert.equal(r.machines,6);assert.equal(r.additives,6);assert.equal(r.records,0);
 assert.deepEqual(r.captures.map(x=>x.kind),['native-open','native-file-path-entered','actual-import-confirmation','actual-restored-result']);
 for(const c of r.captures){const b=fs.readFileSync(path.join(__dirname,'../sop',c.name));assert.equal(H(b),c.sha256);assert.deepEqual([b.readUInt32BE(16),b.readUInt32BE(20)],[1440,1000]);assert.ok(html.includes('src="'+c.name+'"')); }
 const native=[...html.matchAll(/<figure class="native-picker">([\s\S]*?)<\/figure>/g)];assert.equal(native.length,4);
 for(const [,f] of native){assert.doesNotMatch(f,/class="image-action-strip"/);assert.equal((f.match(/class="native-red-box"/g)||[]).length,(f.match(/<span class="adjacent-action" data-number="\d+"/g)||[]).length)}
});

test('historical full-guide actual browser admits exact new native capture names only',()=>{const code=fs.readFileSync(path.join(__dirname,'additive-mobile-date-browser.cjs'),'utf8');assert.ok(code.includes('^native-backup-(open|selected|confirm|restored)'));});
