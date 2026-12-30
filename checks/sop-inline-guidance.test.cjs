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
  const strip=fig.match(/<div class="figure-image">[\s\S]*?<div class="image-action-strip">([\s\S]+?)<\/div><\/div>/);
  assert.ok(strip,'操作文字必須置於同一註解圖框 '+name[0]);
  const labels=[...strip[1].matchAll(/<b>(\d+)<\/b> ([^<]+)<\/span>/g)];
  const steps=[...fig.matchAll(/<li><span class="step-number">(\d+)<\/span>\s*([^<]+)<\/li>/g)];
  assert.ok(steps.length>=1,name[0]);assert.equal(labels.length,steps.length,name[0]);assert.ok(labels.every(x=>x[2].length>=3));
  assert.deepEqual(steps.map(x=>+x[1]),Array.from({length:steps.length},(_,i)=>i+1),name[0]);
  assert.ok(steps.every(x=>x[2].length>=10),name[0]);
  if(['12','13','20','34'].includes(name[1])) assert.equal(steps.length,2,name[0]);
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
 for(const [,f] of native){assert.ok(f.includes('class="image-action-strip"'));assert.equal((f.match(/class="native-red-box"/g)||[]).length,(f.match(/<span><b>\d+<\/b>/g)||[]).length)}
});
