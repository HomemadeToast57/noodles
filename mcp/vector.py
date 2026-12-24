"""Small declarative SVG profile. Intentionally rejects general SVG documents."""
import re
import xml.etree.ElementTree as ET

def validate_svg(data):
    def need(test):
        if not test:raise ValueError('Outside the Noodle Packs animated SVG profile')
    need(0<len(data)<=65536)
    s=data.decode('ascii').strip()
    need(not re.search(r"[!?&']",s) and s.count('<')<=512)
    ns='http://www.w3.org/2000/svg'
    need(s.count('xmlns')==1 and s.count(':')==1 and 'xmlns="'+ns+'"' in s)
    root=ET.fromstring(s)
    count=0
    anim=0
    allowed={'svg':{'width','height','viewBox','stroke-linecap','stroke-linejoin'},
             'g':{'transform'},'path':{'d','stroke-width','fill','stroke'},
             'ellipse':{'cx','cy','rx','ry','stroke-width','fill','stroke'},
             'animate':{'attributeName','values','dur','repeatCount'},
             'animateTransform':{'attributeName','values','dur','repeatCount','type'}}
    numeric=r'-?[0-9]{1,4}(?:[.][0-9]{1,6})?'
    def shape(v):return re.fullmatch('[0-9 .,+MmLlHhVvCcSsQqTtAaZz-]+',v) and v.startswith(('M','m'))
    def visit(node,parent,depth):
        nonlocal count,anim
        count+=1
        need(count<=256 and depth<=24 and node.tag.startswith('{'+ns+'}'))
        need(not (node.text or '').strip() and not (node.tail or '').strip())
        tag=node.tag.split('}')[1]
        a=node.attrib
        need(tag in allowed and set(a)<=allowed[tag])
        if tag=='svg':
            need(depth==1 and a.get('width')=='128' and a.get('height')=='128' and a.get('viewBox')=='0 0 128 128')
            need(a.get('stroke-linecap','round')=='round' and a.get('stroke-linejoin','round')=='round')
        elif tag in ('g','path','ellipse'):
            need(parent in ('svg','g'))
            if tag=='path':need(shape(a.get('d','')))
            if tag=='ellipse':need(all(key in a for key in ['cx','cy','rx','ry']))
            for k,v in a.items():
                if k in ('fill','stroke'):need(re.fullmatch(r'none|#[A-Fa-f0-9]{6}',v))
                elif k=='transform':need(re.fullmatch(r'(translate|rotate|scale)\([-+.0-9 ,]+\)',v))
                elif k!='d':need(re.fullmatch(numeric,v))
        else:
            anim+=1
            need(anim<=32 and not len(node) and set(a)==allowed[tag] and a['repeatCount']=='indefinite')
            need(re.fullmatch('[0-9]{3,4}ms',a['dur']) and 200<=int(a['dur'][:-2])<=5000)
            target=a['attributeName']
            values=a['values'].split(';')
            need(2<=len(values)<=121)
            if tag=='animateTransform':
                need(parent=='g' and target=='transform' and a['type'] in ('rotate','scale','translate'))
                need(all(re.fullmatch('[-+.0-9 ,]+',v) for v in values))
            elif parent=='path':
                need(target=='d' and all(shape(v) for v in values))
            else:
                need(parent=='ellipse' and target in ('cx','cy','rx','ry') and all(re.fullmatch(numeric,v) for v in values))
        for child in node:visit(child,tag,depth+1)
    visit(root,'',1)
    need(anim>0)
