const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
async function captureRedBox({page,locator,dir,step,device}){
 assert.ok(dir&&/^\d{2}$/u.test(step)&&['desktop','mobile'].includes(device));
 await locator.waitFor({state:'visible',timeout:10000});await locator.scrollIntoViewIfNeeded();
 const helper=await locator.evaluate(e=>{
  let r=e.getBoundingClientRect();
  const vw=innerWidth,vh=innerHeight;
  // For wide controls highlight their exact printable label, not a long empty toolbar.
  if(r.width>400||r.height>120){
   if(e.tagName==='BUTTON'||e.tagName==='A'){
    const range=document.createRange();range.selectNodeContents(e);const text=range.getBoundingClientRect();
    if(text.width>0&&text.width<400&&text.height>0)r=text;
   }else if(e.labels?.length===1){
    const label=e.labels[0],node=[...label.childNodes].find(n=>n.nodeType===Node.TEXT_NODE&&n.textContent.trim().length>0);
    if(node){
     const raw=node.textContent,start=raw.search(/\S/u),end=raw.indexOf('（',start),last=end>start?end:raw.trimEnd().length;
     const range=document.createRange();range.setStart(node,start);range.setEnd(node,last);
     const text=range.getBoundingClientRect();
     if(text.width>0&&text.width<400&&text.height>0)r=text;
    }
   }
  }
  const left=Math.max(3,r.left-3),top=Math.max(3,r.top-3),right=Math.min(vw-3,r.right+3),bottom=Math.min(vh-3,r.bottom+3);
  if(right-left<8||bottom-top<8)return null;
  const marker=document.createElement('div');marker.id='synthetic-sop-redbox';marker.setAttribute('aria-hidden','true');Object.assign(marker.style,{position:'fixed',left:left+'px',top:top+'px',width:(right-left)+'px',height:(bottom-top)+'px',boxSizing:'border-box',border:'3px solid rgb(220, 0, 0)',borderRadius:'5px',pointerEvents:'none',zIndex:'2147483647'});document.body.appendChild(marker);
  const rr=marker.getBoundingClientRect();const width=Math.min(vw,Math.max(360,Math.ceil(rr.width+48))),height=Math.min(vh,Math.max(220,Math.ceil(rr.height+150)));
  const x=Math.max(0,Math.min(vw-width,Math.floor(rr.left+rr.width/2-width/2))),y=Math.max(0,Math.min(vh-height,Math.floor(rr.top+rr.height/2-height/2)));
  if(rr.left<x||rr.right>x+width||rr.top<y||rr.bottom>y+height)return null;
  return {width:rr.width,height:rr.height,color:getComputedStyle(marker).borderTopColor,clip:{x,y,width,height}};
 });
 assert.ok(helper&&helper.width>0&&helper.height>0);assert.equal(helper.color,'rgb(220, 0, 0)');fs.mkdirSync(dir,{recursive:true});
 try{await page.screenshot({path:path.join(dir,'step-'+step+'-'+device+'.png'),animations:'disabled',scale:'css',clip:helper.clip});}finally{await page.locator('#synthetic-sop-redbox').evaluate(e=>e.remove());}
 assert.equal(await page.locator('#synthetic-sop-redbox').count(),0);
}
module.exports={captureRedBox};
// Entire actual viewport; show meaningful context with numbered markers on
// currently visible controls. Auxiliary controls outside this viewport never
// acquire a marker; each primary control must be fully visible.
async function captureFullContext({page,dir,step,device,locator,extras=[],requireAll=false,omitSingleBadge=false,verifyMarkerPixels=false}){
 assert.ok(dir&&/^\d{2}$/u.test(step)&&['desktop','mobile'].includes(device));
 await locator.waitFor({state:'visible'});await locator.scrollIntoViewIfNeeded();
 const targetList=[locator,...extras],elements=await Promise.all(targetList.map(async(l,i)=>i===0||await l.count()===1?await l.elementHandle():null));
 assert.ok(elements[0],'missing primary control');const markers=await page.evaluate(({els,requireAll,useRightBadge,omitSingleBadge})=>{
  const result=[];for(let i=0;i<els.length;i++){const e=els[i];if(!e||!e.isConnected)continue;const r=e.getBoundingClientRect(),style=getComputedStyle(e);
   const visible=r.width>0&&r.height>0&&style.visibility!=='hidden'&&style.display!=='none'&&r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1;
   if(!visible)continue;
   let roundedCornerHit=null;if(requireAll){const mx=r.left+r.width/2,my=r.top+r.height/2,dx=Math.min(13,r.width/4),dy=Math.min(13,r.height/4);
    // Interior corners avoid the control's real rounded transparent corners.
    // Near-edge midpoints still detect an overlapping sticky toolbar.
    const testPoints=[[r.left+dx,r.top+dy],[r.right-dx,r.top+dy],[r.left+dx,r.bottom-dy],[r.right-dx,r.bottom-dy],[mx,r.top+3],[mx,r.bottom-3],[r.left+3,my],[r.right-3,my],[mx,my]];
    const own=([x,y])=>{const hit=document.elementFromPoint(x,y);return hit===e||e.contains(hit);};
    roundedCornerHit=[[r.left+3,r.top+3],[r.right-3,r.top+3],[r.left+3,r.bottom-3],[r.right-3,r.bottom-3]].every(own);
    if(!testPoints.every(own))continue;}
   const marker=document.createElement('div');marker.className='synthetic-guide-context-marker';Object.assign(marker.style,{position:'fixed',left:Math.max(0,r.left-2)+'px',top:Math.max(0,r.top-2)+'px',width:Math.min(innerWidth-r.left+2,r.width+4)+'px',height:Math.min(innerHeight-r.top+2,r.height+4)+'px',boxSizing:'border-box',border:'3px solid #dc0000',borderRadius:'5px',zIndex:'2147483647',pointerEvents:'none'});
   const badge=document.createElement('span');badge.textContent=String(i+1);Object.assign(badge.style,{position:'absolute',top:'-3px',...(useRightBadge?{right:'-3px'}:{left:'-3px'}),background:'#dc0000',color:'#fff',padding:'2px 5px',font:'bold 13px system-ui',borderRadius:'50%',lineHeight:'16px'});if(!omitSingleBadge||els.length!==1)marker.appendChild(badge);(e.closest("dialog[open]")||document.body).appendChild(marker);
   const box=marker.getBoundingClientRect();result.push({number:i+1,width:r.width,height:r.height,roundedCornerHit,box:{left:box.left,top:box.top,right:box.right,bottom:box.bottom}});
  }return result;
 },{els:elements,requireAll,useRightBadge:['12','13'].includes(step),omitSingleBadge});if(requireAll&&markers.length!==elements.length){await page.locator('.synthetic-guide-context-marker').evaluateAll(es=>es.forEach(e=>e.remove()));assert.fail('required red marker target not fully visible/unobscured: '+step+' '+device+' '+markers.map(m=>m.number).join(','));}assert.ok(markers.some(m=>m.number===1),'primary not completely visible');
 fs.mkdirSync(dir,{recursive:true});try{
  const png=await page.screenshot({path:path.join(dir,'context-'+step+'-'+device+'.png'),animations:'disabled',scale:'css'});
  if(verifyMarkerPixels){const visible=await page.evaluate(async({data,boxes})=>{
    const img=new Image();img.src='data:image/png;base64,'+data;await img.decode();
    const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;const ctx=c.getContext('2d');ctx.drawImage(img,0,0);const pixels=ctx.getImageData(0,0,c.width,c.height).data;
    const red=(x,y)=>{x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=c.width||y>=c.height)return false;const i=4*(y*c.width+x);return pixels[i]===220&&pixels[i+1]===0&&pixels[i+2]===0;};
    return boxes.map(b=>{const x=(b.left+b.right)/2,y=(b.top+b.bottom)/2;
      const edge=(px,py)=>[-1,0,1].some(dx=>[-1,0,1].some(dy=>red(px+dx,py+dy)));
      return [edge(x,b.top+1),edge(x,b.bottom-2),edge(b.left+1,y),edge(b.right-2,y)].every(Boolean);
    });
  },{data:png.toString('base64'),boxes:markers.map(m=>m.box)});
  assert.ok(visible.every(Boolean),'actual screenshot red marker missing: '+step+' '+device+' '+visible.join(','));}
 }finally{await page.locator('.synthetic-guide-context-marker').evaluateAll(es=>es.forEach(e=>e.remove()));}
 assert.equal(await page.locator('.synthetic-guide-context-marker').count(),0);return markers;
}
module.exports.captureFullContext=captureFullContext;
