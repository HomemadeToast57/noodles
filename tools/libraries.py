"""Build static Libraries from the original artwork. Only web/ gets deployed."""
from pathlib import Path
from hashlib import sha256
from io import BytesIO
from zipfile import ZipFile,ZipInfo
import json

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT/'repository'
OUT = ROOT/'web/libraries'
# These retired collections stay out of the gallery.
HIDDEN = {'moods','afterhours','crew','quick-replies'}

def encode(value):
    return (json.dumps(value,ensure_ascii=False,separators=(',',':'))+'\n').encode()

def record(data):
    return dict(bytes=len(data),sha256=sha256(data).hexdigest())

def checked(path, expected):
    data=path.read_bytes()
    if record(data)!={k:expected[k] for k in ('bytes','sha256')}:
        raise ValueError(f'Artwork changed: {path}')
    return data

def archive(folder,e):
    output=BytesIO()
    name=e['id']
    with ZipFile(output,'w') as z:
        z.writestr(ZipInfo('manifest.json'),encode(dict(version=1,name=name,alt=e['alt'])))
        for kind,member in [('png','static.png'),('smooth' if 'smooth' in e['files'] else 'webp','animated.webp'),
                            ('gif','fallback.gif'),('svg','animated.svg')]:
            if kind not in e['files']: continue
            ext='smooth.webp' if kind=='smooth' else kind
            z.writestr(ZipInfo(member),checked(folder/f'{name}.{ext}',e['files'][kind]))
    return output.getvalue()

def build():
    # The homepage demonstrates the same archive readers download in the starter kit.
    examples=OUT/'examples'
    examples.mkdir(parents=True,exist_ok=True)
    for name in ['index.json','hype.noodle','fire.noodle']:
        (examples/name).write_bytes((ROOT/'examples'/name).read_bytes())
    groups=[]
    for ref in json.loads((SOURCE/'index.json').read_bytes())['packs']:
        path=SOURCE/ref['path']
        source=json.loads(checked(path,ref))
        slug=ref['path'].split('/')[0]
        target=OUT/slug
        target.mkdir(parents=True,exist_ok=True)
        notices=source.get('notices',{})
        for filename,rec in notices.items():
            (target/filename).write_bytes(checked(path.parent/filename,rec))
        if not notices and source['author']=='Noodles Studio':
            license=(ROOT/'LICENSE').read_bytes()
            (target/'LICENSE.txt').write_bytes(license)
            notices['LICENSE.txt']=record(license)
        items=[]
        for e in source['emoji']:
            data=archive(path.parent,e)
            (target/(e['id']+'.noodle')).write_bytes(data)
            items.append(dict(id=e['id'],alt=e['alt'],tags=e['tags'],source=e.get('source'),
                              animated='gif' in e['files'],archive=record(data)))
        (target/'index.json').write_bytes(encode(dict(version=1,name=source['name'],
                                                     noodles=[i['id']+'.noodle' for i in items])))
        # Internal search/credits cache. A self-hosted library never needs this.
        groups.append(dict(slug=slug,name=source['name'],author=source['author'],license=source['license'],
                           notices=notices,legacy=ref['sha256'],visible=slug not in HIDDEN,emoji=items))
    (OUT/'gallery.json').write_bytes(encode(groups))
    print(f"{sum(len(g['emoji']) for g in groups)} files in {len(groups)} libraries")
if __name__=='__main__':
    import community, subprocess
    build()
    community.build()
    subprocess.run(["node", str(ROOT/"tools/previews.mjs")], check=True)
