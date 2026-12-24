"""Build a versioned repository from GIFs, animated WebPs or PNGs and source.json. Requires Pillow with WebP."""
from pathlib import Path
import hashlib, json, re, sys, shutil, tempfile
from PIL import Image
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"mcp"))
from vector import validate_svg
from slack_export import read_webp, slack_gif
def record(data):
 return dict(bytes=len(data),sha256=hashlib.sha256(data).hexdigest())
def encode(obj):return (json.dumps(obj,ensure_ascii=False,separators=(',',':'))+'\n').encode()
def require(condition,msg):
 if not condition:raise ValueError(msg)
def publish(src,root,slug,release):
 release=str(release)
 require(re.fullmatch('[a-z][a-z0-9-]{0,39}',slug) and re.fullmatch('[1-9][0-9]{0,7}',release),'Bad slug or release')
 doc=json.loads((src/'source.json').read_text())
 path=f'{slug}/{release}/pack.json'
 out=(root/path).parent
 require(not out.exists(),'Release already exists. Use a new release number.')
 root.mkdir(exist_ok=True,parents=True)
 idx=root/'index.json'
 catalog=json.loads(idx.read_text()) if idx.exists() else dict(version=1,name=root.name,packs=[])
 pack=dict(version=1,name=doc['name'],author=doc['author'],license=doc['license'],emoji=[])
 for k in ('name','author','license'):require(isinstance(pack[k],str) and 0<len(pack[k].strip())<=100,'Invalid '+k)
 require(1<=len(doc['emoji'])<=128,'Need 1–128 images')
 with tempfile.TemporaryDirectory(dir=root) as tmp:
  for key,item in doc['emoji'].items():
   require(re.fullmatch('[a-z][a-z0-9_-]{0,39}',key),'Bad shortcode')
   require(isinstance(item['alt'],str) and 1<=len(item['alt'].strip())<=160 and len(item['alt'])<=160,'Bad alt')
   tags=item.get('tags',[])
   require(isinstance(tags,list) and len(tags)<=24 and all(isinstance(t,str) and t.strip() and len(t)<=40 for t in tags),'Bad tags')
   if item.get('still') is True:
    png=src/(key+'.png')
    require(0<png.stat().st_size<128000,'PNG too large')
    with Image.open(png) as poster:
     require(poster.format=='PNG' and poster.size==(128,128) and poster.n_frames==1,'Expected 128px static PNG')
     poster.load()
    shutil.copyfile(png,Path(tmp)/png.name)
    pack['emoji'].append(dict(id=key,alt=item['alt'],tags=tags,still=True,files={'png':record(png.read_bytes())}))
    continue
   gif=src/(key+'.gif')
   web=src/(key+'.webp')
   smooth=src/(key+'.smooth.webp')
   primary=smooth if smooth.exists() else web
   original=read_webp(primary) if primary.exists() else None
   if not gif.exists():
    require(original is not None,'Provide an animated WebP or GIF for '+key)
    gif=Path(tmp)/(key+'.gif')
    gif.write_bytes(slack_gif(*original))
   require(0<gif.stat().st_size<128000,'GIF too large')
   with Image.open(gif) as im:
    require(im.format=='GIF' and im.size==(128,128) and 2<=im.n_frames<=50 and im.info.get('loop')==0,'Expected 128px animated looping GIF, 2–50 frames')
    frames=[];times=[]
    for i in range(im.n_frames):
     im.seek(i);require(im.size==(128,128),'Invalid frame size')
     frames.append(im.convert('RGBA'));times.append(im.info.get('duration',0))
    require(min(times)>=40 and sum(times)<=5000,'Expected >=40 ms/frame, <=5 s/loop')
    if gif.parent!=Path(tmp):shutil.copyfile(gif,Path(tmp)/(key+'.gif'))
    poster=original[0][0] if original else frames[0]
    poster.save(Path(tmp)/(key+'.png'),optimize=True)
    compact=Path(tmp)/(key+'.webp')
    if web.exists():
     _,ds=read_webp(web) if web!=primary else original
     if web.stat().st_size<128000 and len(ds)<=50 and min(ds)>=40:
      shutil.copyfile(web,compact)
      if primary==web:primary=None
     else:require(primary==web,'A separate compact WebP must fit the compact profile')
    if not compact.exists() and not web.exists():
     frames[0].save(compact,save_all=True,append_images=frames[1:],duration=times,loop=0,lossless=True)
   files={}
   for ext in ['png','gif','webp']:
    p=Path(tmp)/(key+'.'+ext)
    if ext=='webp':
     if not p.exists():continue
     with Image.open(p) as decoded:bad=decoded.n_frames<2 or p.stat().st_size>=128000
     if bad:p.unlink();continue
    files[ext]=record(p.read_bytes())
   if primary and primary.exists():
    shutil.copyfile(primary,Path(tmp)/(key+'.smooth.webp'))
    files['smooth']=record(primary.read_bytes())
   vector=src/(key+'.svg')
   if vector.exists():
    require(0<vector.stat().st_size<=65536,'SVG too large')
    content=vector.read_bytes()
    validate_svg(content)
    (Path(tmp)/vector.name).write_bytes(content)
    files['svg']=record(content)
   pack['emoji'].append(dict(id=key,alt=item['alt'],tags=tags,loopMs=sum(times),files=files))
  for name in ['LICENSE.txt','NOTICE.txt']:
   p=src/name
   if p.exists():
    require(0<p.stat().st_size<=65536,'Invalid notice')
    shutil.copyfile(p,Path(tmp)/name)
    pack.setdefault('notices',{})[name]=record(p.read_bytes())
  data=encode(pack);require(len(data)<=131072,'Manifest too large')
  (Path(tmp)/'pack.json').write_bytes(data)
  catalog['packs']=[p for p in catalog['packs'] if p['path'].split('/')[0]!=slug]+[dict(path=path,**record(data))]
  require(len(catalog['packs'])<=64,'Catalog full')
  out.parent.mkdir(parents=True,exist_ok=True)
  shutil.copytree(tmp,out)
  idx.with_suffix('.tmp').write_bytes(encode(catalog));idx.with_suffix('.tmp').replace(idx)
 print(idx)
if __name__=='__main__':
 if len(sys.argv)!=5:sys.exit('python3 tools/publish.py SOURCE REPOSITORY SLUG RELEASE')
 publish(Path(sys.argv[1]),Path(sys.argv[2]),*sys.argv[3:])
