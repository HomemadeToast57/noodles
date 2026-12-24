"""Check exported .noodle files independently with Python and Pillow."""
import io,json,re,sys,zipfile
from pathlib import Path
from PIL import Image

def verify(path):
    with zipfile.ZipFile(path) as z:
        assert path.stat().st_size<=2000000
        assert 2<=len(z.infolist())<=5 and not z.comment
        for i in z.infolist():
            assert i.compress_type==0 and i.flag_bits==0 and 0<i.file_size<=1048576
            assert not i.extra and not i.comment and i.file_size==i.compress_size
            assert i.external_attr>>28 in (0,8) and not i.external_attr&16
        assert len(z.namelist())==len(set(z.namelist())) and not z.testzip()
        assert z.getinfo('manifest.json').file_size<=16384
        m=json.loads(z.read('manifest.json'))
        assert type(m['version']) is int and m['version']==1
        assert re.fullmatch(r'[a-z][a-z0-9_-]{0,39}',m['name'])
        assert m['alt'].strip() and len(m['alt'])<=160
        names={'png':'static.png'}
        if 'animated.webp' in z.namelist():names['webp']='animated.webp'
        else:assert len(z.namelist())==2
        if 'animated.svg' in z.namelist():names['svg']='animated.svg'
        if 'fallback.gif' in z.namelist():names['gif']='fallback.gif'
        assert set(z.namelist())=={'manifest.json',*names.values()}
        for ext,name in names.items():
            data=z.read(name)
            if ext=='svg':continue
            assert len(data)<={'webp':393216,'png':327680,'gif':127999}[ext]
            with Image.open(io.BytesIO(data)) as image:
                assert image.format==ext.upper()
                if ext=='png':
                    side=image.width
                    assert 1<=side<=256 and image.height==side
                elif ext=='webp':assert image.size==(side,side)
                else:assert image.size==(128,128)
                if ext=='png':
                    assert image.n_frames==1
                    image.load()
                    continue
                assert 2<=image.n_frames<=(50 if ext=='gif' else 120)
                assert image.info['loop']==0
                total=0
                for j in range(image.n_frames):
                    image.seek(j);image.load()
                    assert image.info['duration']>=(40 if ext=='gif' else 16)
                    total+=image.info['duration']
                assert 80<=total<=5000
        print(path.name,'OK')

if __name__=='__main__':
    for file in sys.argv[1:] or (Path(__file__).resolve().parents[2]/'examples').glob('*.noodle'):
        verify(Path(file))
