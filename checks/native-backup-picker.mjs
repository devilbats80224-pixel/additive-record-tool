// Genuine isolated OS file selection, with no interception of filechooser.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {chromium} from 'playwright';
const [home,out]=process.argv.slice(2);assert.ok(home&&out);
const downloads=join(home,'Downloads');await mkdir(downloads,{recursive:true});await mkdir(out,{recursive:true});
const app=await readFile(new URL('../index.html',import.meta.url)),sha=b=>createHash('sha256').update(b).digest('hex');
const record={schema:'additive-actual-native-chooser-v1',appSHA:sha(app),publicPresetOnly:true,isolatedHome:true,noPrivateFiles:true,captures:[]};
const server=createServer((q,r)=>{if(q.url==='/'){r.writeHead(200,{'Content-Type':'text/html;charset=utf-8'}).end(app);}else{r.writeHead(404).end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const env={...process.env,HOME:home,XDG_CONFIG_HOME:join(home,'.config'),XDG_CACHE_HOME:join(home,'.cache'),XDG_DATA_HOME:join(home,'.local','share'),LANG:'en_US.UTF-8',LC_ALL:'en_US.UTF-8'};
function cmd(program,...args){const p=spawnSync(program,args,{env,encoding:'utf8',timeout:15000});if(p.error||p.status!==0)throw Error(program+' failed: '+String(p.stderr??'').slice(0,200));return p.stdout.trim();}
const key=(...a)=>cmd('xdotool','key','--clearmodifiers',...a),wait=ms=>new Promise(r=>setTimeout(r,ms));
function active(){const id=cmd('xdotool','getactivewindow');return {id,title:cmd('xdotool','getwindowname',id),geometry:cmd('xdotool','getwindowgeometry','--shell',id)};}
async function modal(){for(let i=0;i<40;i++){try{const w=active();if(/select|choose|open|file/i.test(w.title)&&!/Chromium|Chrome|氣體偵測器/i.test(w.title))return w;}catch{}await wait(200);}throw Error('Actual OS picker window did not activate');}
async function capture(name,w,kind){cmd('import','-window','root',join(out,name));const bytes=await readFile(join(out,name));const dims=[bytes.readUInt32BE(16),bytes.readUInt32BE(20)];assert.deepEqual(dims,[1440,1000]);record.captures.push({name,kind,sha256:sha(bytes),bytes:bytes.length,width:dims[0],height:dims[1],windowTitle:w.title,windowGeometry:w.geometry});}
let browser,context;try{
 browser=await chromium.launch({headless:false,env,args:['--no-first-run','--disable-default-apps','--disable-features=Translate','--start-maximized','--window-size=1440,1000']});
 context=await browser.newContext({viewport:null,locale:'en-US',serviceWorkers:'block',acceptDownloads:true});
 await context.route('**/*',r=>r.request().url().startsWith(origin)||/^(blob:|data:)/.test(r.request().url())?r.continue():r.abort());
 const page=await context.newPage();page.on('dialog',async d=>{await wait(300);if(/合併匯入/.test(d.message()))await capture('native-backup-confirm.png',active(),'actual-import-confirmation');await d.accept();});await page.goto(origin+'/');
 // Actual fresh public six-master configuration, no personal inspections or photographs.
 const state=()=>page.evaluate(async()=>{const db=await new Promise((ok,no)=>{const q=indexedDB.open('additive-record-state-db-v1',1);q.onsuccess=()=>ok(q.result);q.onerror=()=>no(Error('IDB open'));});try{return await new Promise((ok,no)=>{const tx=db.transaction('app_state','readonly'),q=tx.objectStore('app_state').get('state_v1');tx.oncomplete=()=>ok(q.result?.payload??null);tx.onerror=tx.onabort=()=>no(Error('IDB read'));});}finally{db.close();}});
 const waitState=async f=>{for(let n=0;n<100;n++){const s=await state().catch(()=>null);if(s&&f(s))return s;await wait(100)}throw Error('durable master state not ready')};
 await waitState(s=>s.machines.length===6&&s.additives.length===6);
 const downloadEvent=page.waitForEvent('download');await page.locator('#export-json-btn').click();const download=await downloadEvent;
 assert.match(download.suggestedFilename(),/_all\.json$/);
 const backup=await readFile(await download.path()),data=JSON.parse(backup.toString('utf8'));
 assert.equal(data.state.machines.length,6);assert.equal(data.state.additives.length,6);assert.equal(data.state.inspections.length,0);assert.equal(data.state.dosingRecords.length,0);assert.equal(data.images.length,0);
 const location=join(downloads,download.suggestedFilename());await writeFile(location,backup);record.actualBackupSHA=sha(backup);record.actualBackupBytes=backup.length;record.actualFilename=download.suggestedFilename();
 // Real reset ONLY of the temporary public profile, no actual user data or records.
 await page.locator('#reset-local-workspace-btn').click();await page.locator('#local-reset-phrase').fill('重置');await page.locator('#local-reset-confirm').click();
 await waitState(s=>s.machines.length===0&&s.additives.length===0);
 await page.bringToFront();void page.locator('#import-backup-btn').click().catch(()=>{});
 const w=await modal();record.realNativeChooser=true;await capture('native-backup-open.png',w,'native-open');
 key('ctrl+l');await wait(200);cmd('xdotool','type','--clearmodifiers','--delay','5',location);await wait(300);
 assert.equal(active().id,w.id);await capture('native-backup-selected.png',w,'native-file-path-entered');
 key('Return');await wait(900);
 if(active().id===w.id){const g=Object.fromEntries(w.geometry.split('\n').map(x=>x.split('=')));cmd('xdotool','mousemove',String(Number(g.X)+Number(g.WIDTH)-49),String(Number(g.Y)+Number(g.HEIGHT)-38),'click','1');}
 const restored=await waitState(s=>s.machines.length===6&&s.additives.length===6);
 const names=x=>x.map(a=>a.name).sort();assert.deepEqual(names(restored.machines),names(data.state.machines));assert.deepEqual(names(restored.additives),names(data.state.additives));
 assert.equal(restored.inspections.length,0);assert.equal(restored.dosingRecords.length,0);record.actualRestored=true;record.actualSelected=true;record.machines=6;record.additives=6;record.records=0;
 await page.locator('#history-inspection-report-sections').scrollIntoViewIfNeeded();await wait(850);await capture('native-backup-restored.png',active(),'actual-restored-result');
 console.log('Actual native file dialog opened, isolated real backup chosen, app readback confirmed');
}finally{await context?.close();await browser?.close();await new Promise(r=>server.close(r));await writeFile(join(out,'receipt.json'),JSON.stringify(record,null,2)+'\n');}
