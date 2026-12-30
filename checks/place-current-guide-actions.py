from pathlib import Path
import numpy as np,re,runpy,html
from PIL import Image
from scipy.ndimage import label,find_objects
place=runpy.run_path('checks/place-action-labels.py')['place_labels']
short={1:['新增水位'],2:['選日期'],3:['點儲存'],4:['新增加酸'],5:['填日期'],6:['填批號'],7:['點儲存'],8:['核對水位'],9:['完整備份'],10:['匯入備份'],11:['新增機台'],12:['填機名','選3D'],13:['填品名','填料號'],14:['新增欄位'],15:['看複製表'],16:['輸入關鍵字'],17:['複製今日'],18:['拖曳排序'],19:['貼上交接'],20:['貼字串','點解析'],21:['核對加酸'],22:['新增批次'],23:['填效期'],24:['選添加劑'],25:['共用資料'],26:['匯出Excel'],27:['確認文字'],28:['關聯品名'],29:['補必填'],30:['核對料號'],31:['確認瓶位'],32:['選同型機','核對表格'],33:['填新機型'],34:['還原','永久刪除'],35:['新增巡檢','核對空表'],36:['巡檢者欄','核對人員'],37:['看照片','點編輯','點刪除'],38:['複製交接'],39:['確認匯入'],40:['核對合併'],41:['查看班別'],42:['選班別']}
native=[([(346,168,118,24)],['開下載夾']), ([(348,102,928,36),(1190,879,85,35)],['核對檔名','點開啟']), ([(513,137,426,188),(839,339,90,48)],['核對預覽','按確定']), ([(42,144,1340,39)],['合併完成'])]
fallback=[]; total=0
def markup(path,rects,words,avoid=()):
 global total
 W,H=Image.open(path).size;out=''
 large=len(rects)<=2
 results=place(path,rects,words,avoid,large=large)
 if large and any(b is None for b,_,_ in results):large=False;results=place(path,rects,words,avoid)
 for i,(r,(b,line,word)) in enumerate(zip(rects,results),1):
  total+=1
  if not b:
   fallback.append((path.name,i,word));continue
  x,y,w,h=b
  out+=f'<span class="adjacent-action" data-number="{i}" style="left:{x/W*100:.5f}%;top:{y/H*100:.5f}%;width:{w/W*100:.5f}%;height:{h/H*100:.5f}%;font-size:{(13 if large else (9 if W<500 else 11))/W*100:.5f}cqw">{word}</span>'
  if line:
   x,y,w,h=line;out+=f'<i class="action-leader" data-number="{i}" style="left:{x/W*100:.5f}%;top:{y/H*100:.5f}%;width:{w/W*100:.5f}%;height:{h/H*100:.5f}%"></i>'
 return out
def boxes(path,n,d):
 a=np.asarray(Image.open(path).convert('RGB'));m=np.all(a==[220,0,0],axis=2);l,v=label(m);rs=[]
 for q in find_objects(l):
  y,x=q;h=y.stop-y.start;w=x.stop-x.start
  if w>=15 and h>=15:rs.append((x.start,y.start,w,h))
 if n==20 and d=='desktop':rs=rs[::-1]
 if n==35:rs=rs[::-1]
 if n==36:
  rs=[(350,429,187,41),(350,467,187,89)] if d=='desktop' else [(123,311,144,40),(123,348,144,88)]
 if n==37:
  rs=[(1130,432,88,39),(1130,396,88,39),(1130,467,88,37)] if d=='desktop' else [(277,305,77,54),(277,270,77,39),(277,357,77,37)]
 assert len(rs)==(2 if n==25 and d=='mobile' else len(short[n])),(n,d,rs)
 return rs
s=Path('sop/index.html').read_text()
def fig(m):
 frag=m[0];n,d=re.search(r'context-(\d+)-(desktop|mobile).png',frag).groups();n=int(n);path=Path(f'sop/context-{n:02d}-{d}.png');words=short[n];rs=boxes(path,n,d)
 if n==25 and d=='mobile':words=['貼上交接','複製今日']
 if d=='mobile':words=[{'新增水位':'新增','新增加酸':'新增','核對水位':'核對','完整備份':'備份','匯入備份':'匯入','新增機台':'新增','新增欄位':'新增','看複製表':'看表','輸入關鍵字':'搜尋','複製今日':'複製','拖曳排序':'排序','貼上交接':'貼上','核對加酸':'核對','新增批次':'新增','選添加劑':'選劑','匯出Excel':'匯出','確認文字':'確認','關聯品名':'品名','核對料號':'料號','確認瓶位':'瓶位','核對表格':'看表','填新機型':'機型','永久刪除':'刪除','新增巡檢':'新增','核對空表':'空表','巡檢者欄':'巡檢者','核對人員':'核對','看照片':'照片','點編輯':'編輯','點刪除':'刪除','複製交接':'複製','確認匯入':'匯入','核對合併':'核對','查看班別':'班別'}.get(x,x) for x in words]
 avoid=[]
 # Existing standalone red number was added outside the raw source rectangle.
 badge=re.search(r'class="single-image-number"[^>]*style="left:([\d.]+)%;top:([\d.]+)%',frag)
 if badge and n!=32:
  W,H=Image.open(path).size;x=round(float(badge[1])*W/100);y=round(float(badge[2])*H/100);avoid=[(x-10,y-10,20,20)]
 out=markup(path,rs,words,avoid)
 if n==32:frag=re.sub(r'<span class="single-image-number"[^>]*>1</span>','',frag);frag=frag.replace('<li><span class="step-number">1</span> 核對相同機型、相同類型的兩張表格預覽，再決定是否複用。</li>','<li><span class="step-number">1</span> 選擇同型同類的來源機台，此圖選好 HUECL2。</li><li><span class="step-number">2</span> 核對兩張表格預覽，再決定是否複用。</li>')
 return re.sub(r'</div><div class="image-action-strip">.*?</div></div><ol',out+'</div></div><ol',frag,flags=re.S)
s=re.sub(r'<figure class="(?:desktop|mobile)">.*?</figure>',fig,s,flags=re.S)
for i,n in enumerate(('open','selected','confirm','restored')):
 pattern=rf'<figure class="native-picker">(?:(?!</figure>).)*?native-backup-{n}.png.*?</figure>';m=re.search(pattern,s,re.S);frag=m[0];out=markup(Path(f'sop/native-backup-{n}.png'),*native[i]);new=re.sub(r'</div><div class="image-action-strip">.*?</div></div><ol',out+'</div></div><ol',frag,flags=re.S);s=s.replace(frag,new)
s=s.replace('</style>','.adjacent-action{position:absolute;z-index:3;color:#bc0018;background:#fff3f3;border:1px solid #d50000;border-radius:2px;font-weight:750;line-height:1;display:grid;place-items:center;white-space:nowrap;pointer-events:none;box-sizing:border-box}.action-leader{position:absolute;z-index:2;background:#d50000;pointer-events:none}</style>')
Path('sop/index.html').write_text(s);print('total',total,'fallback',fallback)
