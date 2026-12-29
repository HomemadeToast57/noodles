from pathlib import Path
from tempfile import TemporaryDirectory
import json, shutil, unittest
from publish import publish
from PIL import Image
from verify import verify,resolve
class Releases(unittest.TestCase):
 def test_webp_input(self):
  with TemporaryDirectory() as tmp:
   root=Path(tmp)/'public';src=Path(tmp)/'source';src.mkdir()
   shutil.copyfile('examples/input/source.json',src/'source.json')
   for ext in ['webp','smooth.webp']:
    original=Path('repository/moods/1/dance.'+ext)
    shutil.copyfile(original,src/'dance.webp')
    publish(src,root,'dance',1 if ext=='webp' else 2)
    files=next(iter(verify(root).values()))
    self.assertEqual(files['webp' if ext=='webp' else 'smooth'].read_bytes(),original.read_bytes())
    with Image.open(files['gif']) as gif:
     self.assertTrue(2<=gif.n_frames<=50)
     self.assertEqual(sum((gif.seek(i),gif.info['duration'])[1] for i in range(gif.n_frames)),1440 if ext=='webp' else 1450)
   (src/'dance.webp').write_bytes(b'invalid')
   with self.assertRaises((OSError,ValueError)):publish(src,root,'dance',3)
   self.assertFalse((root/'dance/3').exists())
 def test_example(self):
  dest=Path('repository')
  catalog=json.loads((dest/'index.json').read_text())
  msg=dict(version=1,pack=catalog['packs'][0]['sha256'],id='dance',text=':dance:')
  self.assertEqual(resolve(verify(dest),msg,True).name,'dance.png')
  with TemporaryDirectory() as tmp:
   root=Path(tmp)/'public'
   publish(Path('examples/input'),root,'dance',1)
   first=verify(root)
   self.assertEqual((root/'dance/1/dance.gif').read_bytes(),Path('examples/input/dance.gif').read_bytes())
   self.assertEqual(resolve(first,msg),':dance:')
   with self.assertRaises(ValueError):publish(Path('examples/input'),root,'dance',1)
   publish(Path('examples/input'),root,'dance',2)
   self.assertEqual(first.keys(),verify(root).keys())
   gif=root/'dance/2/dance.gif'
   data=gif.read_bytes();gif.write_bytes(data[:-1]+b'x')
   with self.assertRaises(ValueError):verify(root)
   self.assertTrue((root/'dance/1/dance.gif').exists())
if __name__=='__main__':unittest.main()
