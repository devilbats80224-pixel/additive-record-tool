{const {readFileSync:readPurposeSync}=require('node:fs');const purposeAssert=require('node:assert/strict');const text=readPurposeSync(require('node:path').join(__dirname,'../sop/index.html'),'utf8'),changes=JSON.parse(readPurposeSync(require('node:path').join(__dirname,'purpose-callout-changes.json'),'utf8'));purposeAssert.equal(changes.length,103);const im=[...text.matchAll(/<img\b[^>]*src="([^"]+)"[^>]*>/g)];for(const change of changes){const chunks=im.map((m,i)=>m[1].endsWith(change.image.split('/').at(-1))?text.slice(m.index+m[0].length,im[i+1]?.index??text.length):'');const labels=chunks.flatMap(c=>[...c.matchAll(/<span class="(?:local-red-action|adjacent-action)[^>]*>([\s\S]*?)<\/span>/g)].map(m=>m[1].replace(/<[^>]+>/g,'').replace(/^\d+\s+/,'').trim()));purposeAssert.ok(labels.includes(change.new),'actual adjacent purpose '+change.image+' '+change.new);}}
const A=require('node:assert/strict'),{chromium,webkit}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
 const variants=[['desktop',chromium,{width:1280,height:900}],['Android',chromium,{width:390,height:844}],['iPhone',webkit,{width:390,height:844}]];
 for(const [name,engine,viewport] of variants.filter(([n])=>!process.env.SOP_GUIDE_LOCAL_CHROME_PATH||n!=='iPhone')){
  let b;
  try{
   b=await engine.launch({headless:true,...(process.env.SOP_GUIDE_LOCAL_CHROME_PATH?{executablePath:process.env.SOP_GUIDE_LOCAL_CHROME_PATH}:{})});const p=await b.newPage({viewport,isMobile:name!=='desktop',hasTouch:name!=='desktop'});
   await p.goto(pathToFileURL(path.join(__dirname,'../sop/index.html')).href);
   const expected=name==='desktop'?'desktop':'phone';await p.locator('html[data-guide-mode="'+expected+'"]').waitFor({state:'attached'});
   for(const mode of [expected==='desktop'?'phone':'desktop',expected]){
    await p.locator('button[data-guide-mode="'+mode+'"]').click();await p.locator('html[data-guide-mode="'+mode+'"]').waitFor({state:'attached'});
    A.equal(await p.locator('[data-guide-panel="'+(mode==='desktop'?'phone':'desktop')+'"]').isVisible(),false);
    const panel=p.locator('[data-guide-panel="'+mode+'"]');A.equal(await panel.isVisible(),true);A.equal(await p.locator('button[data-guide-mode="'+mode+'"]').getAttribute('aria-pressed'),'true');
    const proof=await panel.locator(mode==='desktop'?'figure.desktop':'figure.mobile').evaluateAll(async figs=>{
     const rows=[];for(const f of figs){
      const img=f.querySelector('img');img.loading='eager';await img.decode();
      const r=img.getBoundingClientRect(),frame=f.querySelector('.figure-image').getBoundingClientRect(),actions=[...f.querySelectorAll('.adjacent-action')],ol=f.querySelector('.figure-steps'),o=ol.getBoundingClientRect(),badge=f.querySelector('.single-image-number'),bb=badge?.getBoundingClientRect(),desktop=f.classList.contains('desktop');
      rows.push({full:img.naturalWidth>=390&&img.naturalHeight>=664,adjacent:(desktop?o.bottom<=frame.top&&frame.top-o.bottom<=15:o.top>=frame.bottom&&o.top-frame.bottom<=15)&&actions.length===ol.children.length&&actions.every((e,i)=>{const z=e.getBoundingClientRect();return e.dataset.number===String(i+1)&&z.left>=r.left-.5&&z.right<=r.right+.5&&z.top>=r.top-.5&&z.bottom<=r.bottom+.5&&getComputedStyle(e).color==='rgb(188, 0, 24)'&&(innerWidth!==390||desktop||parseFloat(getComputedStyle(e).fontSize)>=12)}),within:o.left>=0&&o.right<=innerWidth+1,caption:ol.children.length,number:!bb||(bb.left>=r.left&&bb.right<=r.right&&bb.top>=r.top&&bb.bottom<=r.bottom)});
     }return rows;
    });
    A.equal(proof.length,42);A.ok(proof.every(x=>x.full&&x.adjacent&&x.within&&x.caption&&x.number),JSON.stringify(proof.filter(x=>!(x.full&&x.adjacent&&x.within&&x.caption&&x.number))));
    const n=await panel.locator('figure.native-picker').evaluateAll(async figs=>{for(const f of figs){const img=f.querySelector('img');img.loading='eager';await img.decode();const r=img.getBoundingClientRect(),acts=[...f.querySelectorAll('.adjacent-action')],o=f.querySelector('.figure-steps').getBoundingClientRect();if(img.naturalWidth!==1440||img.naturalHeight!==1000||o.bottom>r.top||acts.length!==f.querySelectorAll('.native-red-box').length)return false;for(const e of f.querySelectorAll('.native-red-box,.adjacent-action')){const b=e.getBoundingClientRect();if(b.left<r.left||b.right>r.right||b.top<r.top||b.bottom>r.bottom)return false;}}return figs.length;});A.equal(n,mode==='desktop'?4:0,'actual native desktop chooser retained only in desktop mode');
    const links=await panel.locator('.guide-nav a').evaluateAll(es=>es.every(e=>document.getElementById(e.hash.slice(1))?.closest('main')===e.closest('main')));A.ok(links,'independent TOC targets');
    console.log(name+' '+mode+' full-source theme panels and nearby instructions: '+proof.length);
   }
   // Explicit selection survives reload on the same URL, even opposite device.
   const opposite=expected==='desktop'?'phone':'desktop';await p.locator('button[data-guide-mode="'+opposite+'"]').click();await p.reload();await p.locator('html[data-guide-mode="'+opposite+'"]').waitFor({state:'attached'});A.equal(await p.locator('[data-guide-panel="'+opposite+'"]').isVisible(),true);
  }finally{await b?.close();}
 }
})().catch(e=>{console.error('Actual first failed stage: inline full-image guide; expected separate device guide, desktop caption above and phone caption adjacent, within viewport; actual:',e);process.exitCode=1});
