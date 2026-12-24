"""Noodles Studio motion lettering. Pass the path to BarlowCondensed-Black.ttf as FONT."""
import os,math
from functools import lru_cache
from PIL import Image, ImageFont, ImageDraw
from math import sin,cos,pi
S=3
colors={'ink':('#222030','#565565','#fff'),'mint':('#006244','#00b379','#c4ff50'),'blue':('#122b9c','#2677ff','#77efff'),'violet':('#481596','#8432ef','#f59aff'),'ocean':('#00565f','#00b6b5','#6fffb2'),'lime':('#176223','#6ac500','#fff033'),'red':('#99072b','#f62938','#ff9857'),'pink':('#9e0755','#f72c8f','#ffb7de'),'orange':('#98310d','#ff6c07','#ffe041'),'plum':('#5e167d','#b53fc7','#ffac43'),'brown':('#432329','#a55a32','#ffe091')}
def canvas():
 return Image.new('RGBA',(128*S,128*S))
def pts(a):return tuple(round(v*S) for v in a)
def place(im,obj,x,y):
 im.alpha_composite(obj,(round(x*S-obj.width/2),round(y*S-obj.height/2)))
@lru_cache(None)
def typeface(text):
 font=ImageFont.truetype(os.environ.get('FONT','barlow.ttf'),340)
 l,t,r,b=font.getbbox(text)
 m=Image.new('L',(r-l,b-t))
 ImageDraw.Draw(m).text((-l,-t),text,255,font=font)
 return m.crop(m.getbbox())
@lru_cache(None)
def letters(text,w,h,fg,bg=None,thick=4):
 from PIL import ImageFilter,ImageChops
 m=typeface(text).resize(pts((w,h)),Image.Resampling.LANCZOS)
 m=m.point(lambda i:255 if i>=110 else 0)
 a=Image.new('L',(w*S+S*16,h*S+S*16));a.paste(m,(8*S,8*S))
 img=Image.new('RGBA',a.size)
 if bg:
  # Stroke with rounded joins.
  mask=Image.new('L',a.size)
  for i in range(24):
   p=i*pi/12
   mask=ImageChops.lighter(mask,ImageChops.offset(a,round(thick*S*cos(p)),round(thick*S*sin(p))))
  img.paste(bg,mask=mask)
 img.paste(fg,mask=a)
 return img
def render(item,t):
 name,word,color,style,*_=item
 dark,mid,light=colors[color]
 out=canvas();im=canvas();d=ImageDraw.Draw(im)
 a=2*pi*t;wave=sin(a)
 turn=-4+5*wave;dy=3*cos(a);z=.97+.03*wave
 if style=='rays':
  m=Image.new('L',im.size)
  ImageDraw.Draw(m).rounded_rectangle(pts((4,4,124,124)),S*14,255)
  d.rectangle((0,0,*im.size),mid)
  for i in range(12):
   q=i*pi/6+a/6
   d.polygon([pts((64,64))]+[pts((64+105*cos(q+j),64+105*sin(q+j))) for j in (0,pi/12)],light)
  im.putalpha(m)
  place(out,im,64,64);im=canvas();d=ImageDraw.Draw(im)
  turn=wave*3;dy=0;z=.96+.045*cos(a*2)
 if style=='label' or style=='hazard':
  h=46 if '/' in word else 34
  r=13 if style=='label' else 7
  d.rounded_rectangle(pts((7,65-h,121,69+h)),S*r,dark)
  d.rounded_rectangle(pts((7,61-h,121,63+h)),S*r,mid if style=='label' else '#292632')
  if style=='hazard':
   for y in (64-h,52+h):
    for i in range(6):
     x=13+17*i
     d.polygon([pts((x,y+8)),pts((x+5,y)),pts((x+14,y)),pts((x+9,y+8))],light)
  turn=wave*3;dy=3*sin(a);z=.98
 if style=='stamp':
  d.rounded_rectangle(pts((7,25,121,103)),5,'#fff',mid,S*6)
  d.rectangle(pts((14,32,114,96)),outline=mid,width=S)
  impact=math.exp(-((t-.26)/.088)**2)
  z=.97+.055*math.cos(a)-.17*impact
  turn=11+3*wave-5*impact;dy=7*impact
 if style=='up':
  dy=5*sin(a);turn=0
  d.polygon([pts(t) for t in [(64,5),(98,35),(78,35),(78,52),(50,52),(50,35),(30,35)]],mid)
 if style=='pen':
  turn=9+2*wave;dy=-2
  for y,x1,x2,k in [(97,10,116,0),(109,27,105,.10)]:
   v=min(1,max(.12,(t-k)*4)) if t<.9 else 1-(t-.9)*8.8
   d.line([pts((x1+(x2-x1)*i/32,y-6*sin(i*pi/32))) for i in range(1,2+int(v*30))],mid,S*5,joint='curve')
 for j,line in enumerate(word.replace('_',' ').split('/')):
  double='/' in word
  w=min(100,45*len(line)) if style not in ('stamp','label','hazard') else 92
  h=39 if double else min(67,round(218/len(line)))
  y=64+(j-.5)*47 if double else 62
  if style=='label':h=34 if double else min(45,h)
  if style=='hazard':h=27 if double else 34;y=63+(j-.5)*31 if double else 63
  if style=='stamp':h=47 if not double else 25;y=64+(j-.5)*29 if double else 64
  if style=='up':h=49;y=82
  if style=='pen':y=53;h=56
  if style in ('rays','up','pop'):
   c=dark if style!='rays' else '#1e1826'
   place(im,letters(line,w,h,c,c,5),64,y+4)
   place(im,letters(line,w,h,'#ffffff' if color=='ink' or style=='rays' else light,c,4),64,y)
  else:
   fg=mid if style in ('stamp','pen') else '#ffffff'
   place(im,letters(line,w,h,fg),64,y)
 n=round(z*128*S)
 layer=im.resize((n,n),Image.Resampling.BICUBIC).rotate(turn,Image.Resampling.BICUBIC,expand=True)
 place(out,layer,64,64+dy)
 return out.resize((128,128),Image.Resampling.LANCZOS)
