const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../sop/index.html'),'utf8');
test('每張完整實圖後面立即逐項說明，編號與原標記相連',()=>{
 const figs=[...html.matchAll(/<figure\b[^>]*>([\s\S]*?)<\/figure>/g)];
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
