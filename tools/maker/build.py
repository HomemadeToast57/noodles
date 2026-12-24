"""Bundle Noodle Maker into one HTML file, with no network or npm install."""
from pathlib import Path
import base64,html,sys
here=Path(__file__).resolve().parent
root=here.parents[1];web=root/'web';vendor=here/'vendor'
def b64(p):return base64.b64encode(p.read_bytes()).decode()
def source(name):return (here/name).read_text()
wordmark=(web/'gallery.html').read_text().split('aria-label="Noodles home">',1)[1].split('</button>',1)[0]
page=source('template.html').replace('WORDMARK',wordmark)
page=page.replace('/*CUES*/',(web/'cuelume.js').read_text()+'\n'+(web/'cues.js').read_text())
page=page.replace('/*THEME*/',(web/'theme.js').read_text())
page=page.replace('/*STYLE*/',(web/'theme.css').read_text()+'\n'+source('style.css').replace('FONT_DATA',b64(web/'Allo-Latin.woff2'))+'\n'+(web/'style.css').read_text().split('/* Wordmark */')[1].split('.shelf{')[0]+(web/'site.css').read_text())
page=page.replace('ICON_PNG',b64(web/'favicon.png')).replace('ICON_SVG',b64(web/'favicon.svg'))
samples=root/'repository/moods/1'
page=page.replace('DEMO_PNG',b64(samples/'fire.png')).replace('DEMO_GIF',b64(samples/'love.gif')).replace('DEMO_SVG',b64(samples/'hype.svg'))
# Convert pinned ESM encoders into one classic Blob worker. Include the WASM in memory.
gif=source('vendor/gifenc.esm.js').split('export{')[0]
worker='const gifenc=(()=>{'+gif+';return {GIFEncoder:ct,quantize:H,applyPalette:nt}})();\n'
worker+=source('vendor/webp_enc.js').replace('export default Module;','').replace('import.meta.url','self.location.href')+'\n'
limits=source('limits.js')
worker+=limits+source('vendor/meta.js').replace('export ','')+'\n'
worker+='const wasm64="'+b64(vendor/'webp_enc.wasm')+'";\n'+source('encode.js')
app=(web/'app.js').read_text()
zipfn=app[app.index('function zip('):app.index('async function notices(')]
# The standalone maker has a wordmark without the gallery's sticker bed.
stickers=(web/'stickers.js').read_text()
mark=stickers[stickers.index('// Wordmark start'):stickers.index('// Wordmark end')]
mark=mark[:mark.index(' const eyes=')]+mark[mark.index(' const pops='):]
script=limits+mark+(web/'player.js').read_text().replace('export ','')+'\n'+zipfn+'\n'+source('input.js')+'\n'+source('package.js')+'\n'+source('maker.js')+'\n'+source('gallery.js')
assert '</script' not in (script+worker).lower()
licenses='Noodles Studio samples and code · MIT\n'+(root/'LICENSE').read_text()+'\nAllo by Josh Puckett\n'+(web/'OFL.txt').read_text()
licenses+='\ngifenc 1.0.3 (ES module wrapped for this offline worker)\n'+source('vendor/gifenc-LICENSE.txt')
licenses+='\n@jsquash/webp 1.5.0 · Google and jSquash contributors. ESM exports adapted to a classic worker. WASM supplied in memory.\n'+source('vendor/jsquash-LICENSE.txt')
licenses+='\nlibwebp\n'+source('vendor/WEBP-COPYING')+'\n'+source('vendor/WEBP-PATENTS')
page=page.replace('CREDITS',html.escape(licenses)).replace('WORKER_CODE',worker).replace('APP_CODE',script)
(web/'make.html').write_text(page.replace('HOMEURL','./'))
if len(sys.argv)>1:Path(sys.argv[1]).write_text(page.replace('HOMEURL','#').replace('id="brand" href="#"','id="brand" href="#" title="Noodle Maker"'))
