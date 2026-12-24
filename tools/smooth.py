"""Build optional high frame rate variants from vector source, never from duplicated GIF frames."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import os,subprocess,json
from PIL import Image
from publish import record,encode
repo=Path('repository')
cat=json.loads((repo/'index.json').read_text())
packs=[(r,repo/r['path'],json.loads((repo/r['path']).read_text())) for r in cat['packs']]
count=87
durations=[round((i+1)*1450/count)-round(i*1450/count) for i in range(count)]
def make(item):
 folder,e=item
 key=e['id']
 subprocess.run(['node','tools/draw.cjs',key],check=True,env={**os.environ,'NOODLE_SMOOTH':'1'})
 frames=[]
 for i in range(count):
  with Image.open(f'frames/smooth/{key}{i}.png') as im:frames.append(im.quantize(32).convert('RGBA'))
 output=folder/(key+'.smooth.webp')
 frames[0].save(output,save_all=True,append_images=frames[1:],loop=0,duration=durations,method=2,lossless=True)
 assert output.stat().st_size<=393216
 with Image.open(output) as im:
  assert im.n_frames==count and im.size==(128,128) and im.info['loop']==0
  for i,dt in enumerate(durations):
   im.seek(i);im.load();assert im.info['duration']==dt
 e['files']['smooth']=record(output.read_bytes())
 print(key,output.stat().st_size,flush=True)
with ThreadPoolExecutor(max_workers=4) as pool:
 list(pool.map(make,[(path.parent,e) for r,path,p in packs for e in p['emoji']]))
for r,path,p in packs:
 data=encode(p);path.write_bytes(data);r.update(record(data))
(repo/'index.json').write_bytes(encode(cat))
Path('examples/message.json').write_text(json.dumps(dict(version=1,pack=cat['packs'][0]['sha256'],id='dance',text=':dance:'),indent=2)+'\n')
