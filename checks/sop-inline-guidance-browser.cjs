const A=require('node:assert/strict'),{chromium,webkit}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path');
(async()=>{
 for(const [name,engine,viewport] of [['desktop',chromium,{width:1280,height:900}],['Android',chromium,{width:390,height:844}],['iPhone',webkit,{width:390,height:844}]]){
  let b;
  try{
   b=await engine.launch({headless:true});const p=await b.newPage({viewport,isMobile:name!=='desktop',hasTouch:name!=='desktop'});
   await p.goto(pathToFileURL(path.join(__dirname,'../sop/index.html')).href);
   const proof=await p.locator('figure').evaluateAll(async figs=>{
    const rows=[];for(const f of figs){
     const img=f.querySelector('img');img.loading='eager';await img.decode();
     const r=img.getBoundingClientRect(),frame=f.querySelector('.figure-image').getBoundingClientRect(),strip=f.querySelector('.image-action-strip'),st=strip.getBoundingClientRect(),ol=f.querySelector('.figure-steps'),o=ol.getBoundingClientRect(),badge=f.querySelector('.single-image-number'),bb=badge?.getBoundingClientRect();
     rows.push({full:img.naturalWidth>=390&&img.naturalHeight>=664,adjacent:o.top>=frame.bottom&&o.top-frame.bottom<=15&&st.top>=r.bottom&&st.bottom<=frame.bottom&&strip.children.length===ol.children.length&&getComputedStyle(strip).color==='rgb(181, 0, 24)',within:o.left>=0&&o.right<=innerWidth+1,caption:ol.children.length,number:!bb||(bb.left>=r.left&&bb.right<=r.right&&bb.top>=r.top&&bb.bottom<=r.bottom)});
    }return rows;
   });
   A.equal(proof.length,84);A.ok(proof.every(x=>x.full&&x.adjacent&&x.within&&x.caption&&x.number),JSON.stringify(proof.filter(x=>!(x.full&&x.adjacent&&x.within&&x.caption&&x.number))));
   console.log(name+' full-source, immediately numbered captions: '+proof.length);
  }finally{await b?.close();}
 }
})().catch(e=>{console.error('Actual first failed stage: inline full-image guide; expected caption immediately after original and within viewport; actual:',e);process.exitCode=1});
