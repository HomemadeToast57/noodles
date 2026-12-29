"""Compile the pinned community art into ordinary, independently importable libraries."""
from concurrent.futures import ProcessPoolExecutor
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile, ZipInfo
from hashlib import sha256
import json, os, re, subprocess, unicodedata
from PIL import Image, ImageOps, UnidentifiedImageError

ROOT=Path(__file__).resolve().parents[1]
WEB=ROOT/'web'
OUT=WEB/'libraries'
PICKS=json.loads((ROOT/'tools/community-picks.json').read_text())

def encode(obj):
    return (json.dumps(obj,ensure_ascii=False,separators=(',',':'))+'\n').encode()

def slug(text):
    text=unicodedata.normalize('NFKD',text).lower().encode('ascii','ignore').decode()
    text=re.sub('[^a-z0-9_-]+','-',text).strip('-') or 'emoji'
    return (text if text[0].isalpha() else 'n-'+text)[:40]

def square(frame,side):
    frame=frame.convert('RGBA')
    frame.info.clear()
    if frame.size==(side,side): return frame
    return ImageOps.pad(frame,(side,side),method=Image.Resampling.LANCZOS,color=(0,0,0,0))

def raster(data,ext):
    if ext!='svg':
        try: return Image.open(BytesIO(data))
        except UnidentifiedImageError:
            if not data.startswith(b'\x89PNG'): raise
    # libvips handles SVG and older PNGs with broken ancillary color profiles.
    js="""const sharp=require('sharp')
    sharp(require('fs').readFileSync(0),{limitInputPixels:16777216,failOn:'error'})
    .resize(256,256,{fit:'inside',withoutEnlargement:true}).png().toBuffer()
    .then(bytes=>process.stdout.write(bytes))"""
    return Image.open(BytesIO(subprocess.run(['node','-e',js],input=data,stdout=subprocess.PIPE,
                                             check=True,timeout=15).stdout))

def render(data,ext,animated):
    im=raster(data,ext)
    side=min(256,max(im.size))
    if im.width*im.height>16777216: raise ValueError('Oversized source')
    webp=None
    if animated:
        # Pillow composites GIF disposal and APNG blend modes while seeking forward.
        first=int(bool(im.info.get('default_image')))
        frames=[];ends=[];total=0
        for i in range(first,im.n_frames):
            im.seek(i)
            frames.append(square(im,side))
            ms=round(im.info.get('duration',0) or 100)
            total+=100 if ms<11 else ms
            ends.append(total)
        # Sample the whole loop at cumulative boundaries, retaining variable holds.
        length=min(5000,max(80,total))
        samples=[];times=[];start=0
        for i,end in enumerate(ends):
            stop=round(length*end/total)
            if i<len(ends)-1 and (stop-start<16 or length-stop<16): continue
            samples.append(frames[i]);times.append(stop-start);start=stop
        if len(samples)>120:
            import bisect
            samples=[frames[bisect.bisect_right(ends,i*total/120)] for i in range(120)]
            times=[round((i+1)*length/120)-round(i*length/120) for i in range(120)]
        poster=frames[0]
        # Try lossless first. Only reduce quality or dimensions to meet Core limits.
        if len(samples)>1:
            for size in sorted({side,min(160,side),min(128,side),min(96,side),min(64,side)},reverse=True):
                images=[square(f,size) for f in samples] if size!=side else samples
                for quality in (None,85,66):
                    output=BytesIO()
                    images[0].save(output,'WEBP',save_all=True,append_images=images[1:],
                        duration=times,loop=0,lossless=quality is None,quality=quality or 80,method=2)
                    encoded=output.getvalue()
                    if len(encoded)<=393216: break
                if len(encoded)<=393216:
                    if b'ANIM' in encoded[:64]:
                        webp=encoded
                        poster=square(poster,size)
                    break
            else: raise ValueError('Animation exceeds Core budget')
    else:
        poster=square(ImageOps.exif_transpose(im),side)
    buf=BytesIO()
    poster.save(buf,'PNG')
    return buf.getvalue(),webp

def compile_one(job):
    group,folder,id,alt,source=job
    filename,ext,size,digest,animated=source
    path=WEB/'originals'/digest[:2]/(digest+'.'+ext)
    data=path.read_bytes()
    if len(data)!=size or sha256(data).hexdigest()!=digest: raise ValueError(str(path))
    try:
        png,webp=render(data,ext,animated)
    except Exception as e:
        print('Failed',group,filename,str(e),flush=True)
        return None
    if animated and not webp: print('Single pose',group,filename,flush=True)
    output=BytesIO()
    with ZipFile(output,'w') as z:
        z.writestr(ZipInfo('manifest.json'),encode(dict(version=1,name=id,alt=alt)))
        z.writestr(ZipInfo('static.png'),png)
        if webp: z.writestr(ZipInfo('animated.webp'),webp)
    data=output.getvalue()
    (OUT/folder/(id+'.noodle')).write_bytes(data)
    return [filename,ext,size,digest,int(bool(webp)),id,alt,len(data),sha256(data).hexdigest()]

def build():
    inputs=(WEB/'community-emoji.json').read_bytes()
    if sha256(inputs).hexdigest()!='605ac4c9a8eaef6481ea85a075f0ef1756e65dca9a83811ec8be87b75d67b8f8':
        raise ValueError('Review community source changes before rebuilding')
    index=json.loads(inputs)
    jobs=[];groups=[]
    for name,files in index.items():
        folder='imports-'+slug(name)
        (OUT/folder).mkdir(parents=True,exist_ok=True)
        groups.append(dict(name=name,folder=folder,files=[]))
        taken=set()
        for source in files:
            filename=source[0]
            raw=filename.rsplit('.',1)[0]
            id=base=slug(raw)
            n=1
            while id in taken:
                n+=1
                suffix='-'+str(n)
                id=base[:40-len(suffix)]+suffix
            taken.add(id)
            alt=PICKS.get(name+'/'+filename,[re.sub('[-_]+',' ',raw).strip() or 'Emoji'])[0]
            jobs.append((name,folder,id,alt,source))
    lookup={g['folder']:g for g in groups}
    failed=0
    with ProcessPoolExecutor(max_workers=min(8,os.cpu_count() or 1)) as pool:
        for i,(job,result) in enumerate(zip(jobs,pool.map(compile_one,jobs,chunksize=8)),1):
            if result is None: failed+=1
            else: lookup[job[1]]['files'].append(result)
            if i%1000==0: print('Converted',i,flush=True)
    if failed: raise ValueError(f'{failed} conversion errors')
    for g in groups:
        folder=g['folder']
        names=[row[5]+'.noodle' for row in g['files']]
        (OUT/folder/'index.json').write_bytes(encode(dict(version=1,name=g['name'],noodles=names)))
    cache=OUT/'imports.json'
    temp=cache.with_suffix('.tmp')
    temp.write_bytes(encode(dict(groups=groups,picks=PICKS)))
    temp.replace(cache)
    print(len(jobs),'entries in',len(groups),'libraries')

if __name__=='__main__': build()
