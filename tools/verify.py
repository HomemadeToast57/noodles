"""Independent local reader and release checker for Noodle Packs."""
from pathlib import Path
import hashlib,json,re,sys
from PIL import Image
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"mcp"))
from vector import validate_svg
def need(v,reason):
 if not v:raise ValueError(reason)
def text(s,n):return type(s)==str and s.strip() and len(s)<=n
def check(path,record,limit):
 need(type(record['bytes'])==int and 0<record['bytes']<=limit and path.stat().st_size==record['bytes'],f'Bad size {path}')
 data=path.read_bytes()
 need(hashlib.sha256(data).hexdigest()==record['sha256'],f'Bad digest {path}')
 return data
def verify(root):
 root=Path(root).resolve()
 def local(rel):
  target=(root/rel).resolve()
  need(root in target.parents,'External path')
  return target
 idx=local('index.json')
 need(idx.stat().st_size<=32768,'Index too large')
 i=json.loads(idx.read_text(encoding='utf-8'))
 need(i['version']==1 and type(i['version'])==int and text(i['name'],100) and type(i['packs'])==list and 1<=len(i['packs'])<=64,'Bad catalog')
 paths=set();results={}
 for item in i['packs']:
  rel=item['path']
  need(re.fullmatch('[a-z][a-z0-9-]{0,39}/[1-9][0-9]{0,7}/pack[.]json',rel) and rel not in paths,'Bad path')
  paths.add(rel)
  pack=json.loads(check(local(rel),item,131072).decode('utf8'))
  need(pack['version']==1 and type(pack['version'])==int and all(text(pack[k],100) for k in ('name','author','license')),'Bad pack')
  need(type(pack['emoji'])==list and 1<=len(pack['emoji'])<=128,'Bad entry count')
  for name,r in pack.get('notices',{}).items():
   need(name in ('NOTICE.txt','LICENSE.txt'),'Invalid notice')
   check(local(Path(rel).parent/name),r,65536)
  seen=set()
  for e in pack['emoji']:
   key=e['id']
   need(re.fullmatch('[a-z][a-z0-9_-]{0,39}',key) and key not in seen,'Invalid or duplicate ID')
   seen.add(key)
   need(text(e['alt'],160) and type(e['tags'])==list and len(e['tags'])<=24 and all(text(t,40) for t in e['tags']),'Bad text')
   result={}
   if 'loopMs' in e:need(type(e['loopMs']) is int and 80<=e['loopMs']<=5000,'Bad loop duration')
   if e.get('still') is True:need(not set(e['files']) & {'gif','smooth','svg','webp'},'Unexpected animation')
   for ext in ['png']+([] if e.get('still') is True else ['gif'])+[x for x in ['webp','smooth','svg'] if x in e['files']]:
    smooth=ext=='smooth'
    f=local(Path(rel).parent/(key+'.'+('smooth.webp' if smooth else ext)))
    if ext=='svg':
     validate_svg(check(f,e['files'][ext],65536));result[ext]=f;continue
    check(f,e['files'][ext],393216 if smooth else 127999)
    with Image.open(f) as im:
     need(im.format.lower()==('webp' if smooth else ext) and im.size==(128,128),f'Wrong format or dimensions {f}')
     if ext=='png':need(im.n_frames==1,'Animated poster')
     else:need(2<=im.n_frames<=(120 if smooth else 50) and im.info.get('loop')==0,f'Bad animation {f}')
     total=0
     for j in range(im.n_frames):
      im.seek(j);need(im.size==(128,128),'Wrong frame size');im.load()
      if ext not in ('png','svg'):
       delay=im.info.get('duration',0);need(delay>=(16 if smooth else 40),'Frames too fast');total+=delay
     need(total<=5000,'Loop too long')
     if ext=='gif' and 'loopMs' in e:need(e['loopMs']==total,f'GIF period mismatch {f}')
    result[ext]=f
   results[(item['sha256'],key)]=result
 return results
def resolve(entries,message,still=False):
 files=entries.get((message['pack'],message['id'])) if message['version']==1 else None
 if not files:return message['text']
 return files['png'] if still or 'gif' not in files else files.get('smooth') or min((f for ext,f in files.items() if ext not in ('png','svg')),key=lambda f:f.stat().st_size)
if __name__=='__main__':
 entries=verify(sys.argv[1] if len(sys.argv)>1 else 'repository')
 print(f'OK · {len(entries)} emoji · {sum(map(len,entries.values()))} files')
 if len(sys.argv)>2:print(resolve(entries,json.loads(Path(sys.argv[2]).read_text())))
