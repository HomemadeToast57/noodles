from publish import record,encode
import json,pathlib,subprocess,sys
from PIL import Image
P=pathlib.Path
rows="""dance|A yellow noodle dancing|party happy excited dance yay fun celebration
hype|A grinning star bouncing|party yay amazing excited happy celebrate wow
love|A smiling pink heart beating|love heart hugs thanks appreciate grateful
side-eye|Two eyes glancing sideways|awkward suspicious looking watching skeptical what really
fire|A dancing flame|hot lit awesome amazing win party
melt|A blue face melting into a puddle|tired monday burnout sad overwhelmed awkward help
ship-it|A rocket blasting off|work launch deploy release shipped go
sob|A purple face crying rivers|sad tears crying emotional overwhelmed pain
cool|A mint smiley wearing sunglasses|chill nice awesome sunglasses yes
bloom|A smiling flower swaying|love spring happy thanks sunshine cute
panic|A shaking face with a drop of sweat|help stressed scared panic nervous awkward work
ramen|A rocking bowl of noodles|food lunch noodles hungry break slurp
done|A bouncing green check mark|work yes approved complete check ok agree
crush|A heart-eyed smiley|love heart eyes happy obsessed adorable
lurk|A ghost peeking around|boo ghost watching spooky eyes awkward
tiny-win|A gold trophy rocking|party work win victory congrats good job
coffee|A steaming coffee cup|morning tired monday work caffeine break
rip|A bobbing skull|dead funny laughing fail oops sad
zap|A lightning bolt bouncing|power fast energy electric excited
brain-fog|A dazed floating cloud|tired confused lost thinking work monday
party|A confetti popper|party birthday celebrate congratulations yay
nope|A shaking red cross|no reject stop disagree work fail
disco|A sparkling disco ball|party dancing friday weekend celebration
waiting|An hourglass turning over|waiting time slow work patience soon"""
entries=[r.split('|') for r in rows.splitlines()]
if '--draw' in sys.argv:subprocess.run(['node','tools/draw.cjs',*[e[0] for e in entries]],check=True)
repo=P('repository')
cat=dict(version=1,name='Noodles',packs=[])
sheet=Image.new('RGBA',(768,512),'#fffaf1')
for n,(slug,label) in enumerate([('moods','Everyday Moods'),('afterhours','After Hours'),('crew','Team Chat')]):
 folder=repo/slug/'1';folder.mkdir(parents=True,exist_ok=True)
 pack=dict(version=1,name=label,author='Noodles Studio',license='MIT',emoji=[])

 for i,(key,alt,tags) in enumerate(entries[n*8:n*8+8]):
  frames=[Image.open(f'frames/{key}{f}.png').convert('RGBA') for f in range(36)]
  sheet.alpha_composite(frames[0],((8*n+i)%6*128,(8*n+i)//6*128))
  frames[0].save(folder/(key+'.png'),optimize=True)
  web=[f.quantize(32).convert('RGBA') for f in frames]
  web[0].save(folder/(key+'.webp'),save_all=True,append_images=web[1:],duration=40,loop=0,lossless=True,method=5)
  # Share a palette across the entire loop for stable colors and smaller GIFs.
  swatches=Image.new('RGB',(128,128*len(frames)))
  for ix,frame in enumerate(frames):swatches.paste(frame.convert('RGB'),(0,128*ix))
  palette=swatches.quantize(colors=63,dither=Image.Dither.NONE)
  colors=palette.getpalette()
  palette.putpalette(colors+colors[:3]*((768-len(colors))//3))
  def indexed(im):
   p=im.convert('RGB').quantize(palette=palette,dither=Image.Dither.NONE)
   p.putpalette(colors+[0]*(192-len(colors)))
   p.paste(63,mask=im.getchannel('A').point(lambda v:255 if v<115 else 0))
   return p
  gifs=list(map(indexed,frames))
  gifs[0].save(folder/(key+'.gif'),save_all=True,append_images=gifs[1:],disposal=2,duration=40,loop=0,transparency=63,palette=gifs[0].getpalette(),optimize=False)
  sizes={}
  for ext in ['png','gif','webp']:
   file=folder/(key+'.'+ext)
   im=Image.open(file)
   print(key,ext,im.n_frames,file.stat().st_size,flush=True)
   assert im.size==(128,128) and im.n_frames==(1 if ext=='png' else 36)
   for f in range(im.n_frames):
    im.seek(f);im.load();assert im.convert('RGBA').getpixel((0,0))[3]==0
   im.close()
   sizes[ext]=file.stat().st_size
   assert sizes[ext]<128000
  print(key,sizes)
  pack['emoji'].append(dict(id=key,alt=alt,tags=tags.split(),files={ext:record((folder/(key+'.'+ext)).read_bytes()) for ext in sizes}))
 data=encode(pack)
 (folder/'pack.json').write_bytes(data)
 cat['packs'].append(dict(path=f'{slug}/1/pack.json',**record(data)))
(repo/'index.json').write_bytes(encode(cat))
sheet.save('frames/sheet.png')
P('examples/message.json').write_text(json.dumps(dict(version=1,pack=cat['packs'][0]['sha256'],id='dance',text=':dance:'),indent=2)+'\n')
