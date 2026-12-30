{const {readFileSync:readPurposeSync}=require('node:fs');const purposeAssert=require('node:assert/strict');const text=readPurposeSync(require('node:path').join(__dirname,'../sop/index.html'),'utf8'),changes=JSON.parse(readPurposeSync(require('node:path').join(__dirname,'purpose-callout-changes.json'),'utf8'));purposeAssert.equal(changes.length,100);const im=[...text.matchAll(/<img\b[^>]*src="([^"]+)"[^>]*>/g)];for(const change of changes){const chunks=im.map((m,i)=>m[1].endsWith(change.image.split('/').at(-1))?text.slice(m.index+m[0].length,im[i+1]?.index??text.length):'');const labels=chunks.flatMap(c=>[...c.matchAll(/<span class="(?:local-red-action|adjacent-action)[^>]*>([\s\S]*?)<\/span>/g)].map(m=>m[1].replace(/<[^>]+>/g,'').replace(/^\d+\s+/,'').trim()));purposeAssert.ok(labels.includes(change.new),'actual adjacent purpose '+change.image+' '+change.new);}}
const A=require('node:assert/strict'),{chromium,webkit}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
 for(const [name,engine,viewport] of [['desktop',chromium,{width:1280,height:900}],['Android',chromium,{width:390,height:844}],['iPhone',webkit,{width:390,height:844}]]){
  let b;
  try{
   b=await engine.launch({headless:true});const p=await b.newPage({viewport,isMobile:name!=='desktop',hasTouch:name!=='desktop'});
   await p.goto(pathToFileURL(path.join(__dirname,'../sop/index.html')).href);
   const proof=await p.locator('figure.desktop,figure.mobile').evaluateAll(async figs=>{
    const rows=[];for(const f of figs){
     const img=f.querySelector('img');img.loading='eager';await img.decode();
     const r=img.getBoundingClientRect(),frame=f.querySelector('.figure-image').getBoundingClientRect(),actions=[...f.querySelectorAll('.adjacent-action')],ol=f.querySelector('.figure-steps'),o=ol.getBoundingClientRect(),badge=f.querySelector('.single-image-number'),bb=badge?.getBoundingClientRect();
     rows.push({full:img.naturalWidth>=390&&img.naturalHeight>=664,adjacent:o.top>=frame.bottom&&o.top-frame.bottom<=15&&actions.length===ol.children.length&&actions.every((e,i)=>{const z=e.getBoundingClientRect();return e.dataset.number===String(i+1)&&z.left>=r.left-.5&&z.right<=r.right+.5&&z.top>=r.top-.5&&z.bottom<=r.bottom+.5&&getComputedStyle(e).color==='rgb(188, 0, 24)'&&(innerWidth!==390||!f.classList.contains('mobile')||parseFloat(getComputedStyle(e).fontSize)>=12)}),within:o.left>=0&&o.right<=innerWidth+1,caption:ol.children.length,number:!bb||(bb.left>=r.left&&bb.right<=r.right&&bb.top>=r.top&&bb.bottom<=r.bottom)});
    }return rows;
   });
   A.equal(proof.length,84);A.ok(proof.every(x=>x.full&&x.adjacent&&x.within&&x.caption&&x.number),JSON.stringify(proof.filter(x=>!(x.full&&x.adjacent&&x.within&&x.caption&&x.number))));
   const n=await p.locator('figure.native-picker').evaluateAll(async figs=>{for(const f of figs){const img=f.querySelector('img');img.loading='eager';await img.decode();const r=img.getBoundingClientRect(),acts=[...f.querySelectorAll('.adjacent-action')];if(img.naturalWidth!==1440||img.naturalHeight!==1000||acts.length!==f.querySelectorAll('.native-red-box').length)return false;for(const e of f.querySelectorAll('.native-red-box,.adjacent-action')){const b=e.getBoundingClientRect();if(b.left<r.left||b.right>r.right||b.top<r.top||b.bottom>r.bottom)return false;}}return figs.length===4;});A.ok(n,'actual native capture and caption geometry');
   console.log(name+' full-source, immediately numbered captions: '+proof.length);
  }finally{await b?.close();}
 }
})().catch(e=>{console.error('Actual first failed stage: inline full-image guide; expected caption immediately after original and within viewport; actual:',e);process.exitCode=1});
