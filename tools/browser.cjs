const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),http=require('http'),assert=require('node:assert/strict')
function serve(root){return new Promise(resolve=>{const s=http.createServer((req,res)=>{const file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!file.startsWith(path.resolve(root)+'/')||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){res.writeHead(404).end();return}res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Content-Type',({js:'application/javascript',html:'text/html',css:'text/css',json:'application/json'})[file.split('.').pop()]||'application/octet-stream');const data=fs.readFileSync(file)
 const match=/^bytes=(\d+)-(\d+)$/.exec(req.headers.range)
 if(match&&file.endsWith('.noodle')){
  const start=Number(match[1]),end=Number(match[2])
  res.writeHead(206,{'Content-Range':'bytes '+start+'-'+end+'/'+data.length})
  return res.end(data.subarray(start,end+1))
 }
 res.end(data)}).listen(0,'127.0.0.1',()=>resolve(s))})}
const {webkit,firefox}=require('playwright')
const edge=process.env.EDGE_PATH
const scenarios={Chrome:[chromium,{channel:'chrome'}],Firefox:[firefox,{}],WebKit:[webkit,{}],Edge:[chromium,{executablePath:edge}],iPhone:[webkit,{},true],Android:[chromium,{},true]}
async function checkStarSync(page){
 await page.locator('#features .trio').evaluate(el=>el.scrollIntoView({behavior:'instant',block:'center'}))
 const ready=()=>page.waitForFunction(()=>document.querySelectorAll('#features canvas:is([data-media="gif"],[data-media="webp"])').length===7)
 await ready()
 await page.locator('#calmSwitch').evaluate(b=>b.click())
 assert.equal(await page.locator('#calm canvas[data-media="webp"]').count(),0)
 assert.equal(await page.locator('#features canvas:is([data-media="gif"],[data-media="webp"])').count(),6)
 await page.locator('#calmSwitch').evaluate(b=>b.click())
 await ready()
 await page.evaluate(async()=>{
  const copies=[...document.querySelectorAll('#features canvas[data-media="webp"]')]
  const gif=document.querySelector('#features canvas[data-media="gif"]')
  const frames=new Set()
  for(let n=0;n<32;n++){
   await new Promise(requestAnimationFrame)
   const frame=copies[0].last
   if(copies.length!==6||copies.some(c=>c.last!==frame))throw Error('Star copies drifted apart')
   // The demo assets sample the same 1440 ms loop at 36 and 86 frames.
   const delta=frame*1440/86-gif.last*40
   if(!(delta>=-17.5&&delta<=40.5))throw Error('GIF and WebP are out of step')
   frames.add(frame)
  }
  if(frames.size<2)throw Error('Star playback stalled')
  if(new Set(copies.map(c=>c.toDataURL())).size!==1)throw Error('Star pixels differ')
 })
}
async function test(name,url){
 const [engine,opts,touch]=scenarios[name]
 if(name==='Edge'&&!edge)return
 const b=await engine.launch({headless:true,...opts})
 let errors=[]
 const use=touch?{viewport:{width:390,height:844},hasTouch:true,isMobile:true}:{viewport:{width:1320,height:960}}
 try{
 const context=await b.newContext(use)
 const raw=[],archives=[]
 context.on('response',r=>{
  if(r.url().endsWith('.noodle'))archives.push({url:r.url(),status:r.status()})
 })
 context.on('request',req=>{if(req.url().includes('/originals/'))raw.push(req.url())})
 const p=await context.newPage()
 const listen=p=>{p.on('pageerror',e=>{errors.push(e.message);console.log(name,e.message.slice(0,200))});p.setDefaultTimeout(8000)}
 listen(p)
 await p.goto(url)
 const wait=async(sel,ext)=>p.waitForFunction(([s,x])=>document.querySelector(s)?.dataset.media===x,[sel,ext])
 const search=async id=>{await p.fill('#query',':'+id+':');await p.waitForSelector('#grid canvas[data-id="'+id+'"]')}
 await p.waitForSelector('#grid canvas[data-media]',{state:'attached'})
 await p.waitForTimeout(650)
 console.log(name,b.version(),await p.evaluate(()=>[document.body.scrollWidth,innerWidth,...Array.from(document.querySelectorAll('canvas[data-media]')).map(c=>c.dataset.media)]))
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
 if(name==='Chrome'||name==='iPhone')await p.screenshot({path:name+'.png'})
 const active=()=>p.locator('#filters .mood[aria-pressed=true]').innerText()
 assert.equal(await active(),'Popular')
 const columns=await p.locator('#grid').evaluate(grid=>getComputedStyle(grid).gridTemplateColumns.split(' ').length)
 assert.equal(40%columns,0)
 const picks=await p.locator('#grid canvas').evaluateAll(nodes=>nodes.map(n=>n.dataset.id))
 assert.equal(new Set(picks).size,40)
 for(const id of ['jammies-dog','eyes','typingcat','partyparrot','dumpster-fire','alert'])assert(picks.includes(id))
 assert(!picks.includes('openapi'))
 await search('openapi')
 assert.equal(await active(),'All')
 await p.fill('#query','')
 assert.equal(await active(),'Popular')
 await p.getByRole('button',{name:'Explore all emoji',exact:true}).click()
 assert.equal(await active(),'All')
 assert(await p.locator('#grid .face').evaluateAll(cards=>cards.length>0&&cards.every(card=>
  card.textContent===card.querySelector('.short').textContent&&card.getAttribute('aria-description'))),
  'Grid shows just the shortcode and keeps sources accessible')
 const firstPage=await p.locator('#grid canvas').evaluateAll(nodes=>nodes.map(n=>n.dataset.id))
 const checkRows=async minimum=>{
  await p.waitForFunction(min=>{
   const grid=document.querySelector('#grid'),cols=getComputedStyle(grid).gridTemplateColumns.split(' ').length
   const shown=grid.querySelectorAll('article').length
   return shown>=min && shown<min+cols && shown%cols===0
  },minimum)
  return p.locator('#grid article').count()
 }
 assert.equal(new Set(firstPage.slice(0,60)).size,60)
 await checkRows(60)
 assert(firstPage.includes('meow-party') && firstPage.includes('openapi') && firstPage.includes('party-blob'))
 assert(firstPage.slice(0,60).filter(id=>/blob|meow/.test(id)).length<=5)
 if(!touch){
  await p.setViewportSize({width:1077,height:800})
  assert.equal(await checkRows(60),64)
  await p.getByRole('button',{name:/^Show more/}).click()
  assert.equal(await checkRows(124),128)
  await p.setViewportSize(use.viewport)
  await checkRows(124)
  await p.evaluate(()=>window.scrollTo(0,0))
 }
 for(const [filter,id] of [['Text','done'],['Tech','postman'],['Animals','goat'],['Food','taco']]){
  await p.getByRole('button',{name:filter,exact:true}).click()
  if(await p.locator('#grid article').count()>=60)await checkRows(60)
  assert(await p.locator('#grid canvas[data-id="'+id+'"]').count())
 }
 await p.getByRole('button',{name:'All',exact:true}).click()
 if(touch){
  await p.locator('#filters .mood').last().click()
  assert.equal(await p.locator('#filters [aria-pressed=true]').innerText(),'Happy')
  assert(await p.locator('#filters').evaluate(f=>f.scrollLeft>0 && f.lastElementChild.getBoundingClientRect().right<=f.getBoundingClientRect().right+1))
  await p.locator('#filters .mood').first().click()
 }
 for(const [id,variant] of [['partyparrot','webp'],['meow-party','webp'],['meow_party','webp'],['party-blob','webp'],['party_blob','webp'],['meow_popcorn','png'],['facepalm','webp']]){
  await search(id)
  assert.equal(await p.locator('#grid canvas').first().getAttribute('data-id'),id)
  await wait('#grid canvas',variant)
 }
 await p.fill('#query',':typingcat:')
 assert.equal(await p.locator('#grid canvas[data-id="typingcat"]').count(),1)
 await p.locator('.face').first().click()
 assert.equal(await p.locator('#moreDetail').getAttribute('aria-expanded'),'false')
 assert.equal(await p.locator('.sample canvas').count(),3)
 assert(await p.locator('.sample').isVisible())
 assert(await p.locator('#other button').first().isHidden())
 const [noodle]=await Promise.all([p.waitForEvent('download',{timeout:25000}),p.click('#noodle')])
 assert.equal(noodle.suggestedFilename(),'typingcat.noodle')
 assert(archives.some(r=>r.url.endsWith('/typingcat.noodle')&&r.status===200),'download gets the entire archive')
 const {inspect}=await import('../web/core.js')
 const converted=inspect(fs.readFileSync(await noodle.path()))
 assert.equal(converted.name,'typingcat')
 assert(converted.animation)
 await p.waitForFunction(()=>document.querySelectorAll('#dialog canvas[data-media="webp"]').length>=4)
 assert(await p.evaluate(()=>new Set([...document.querySelectorAll('#dialog canvas[data-media]')].map(c=>c.toDataURL())).size===1))
 await p.click('#closeDialog');await p.waitForSelector('#dialog',{state:'hidden'})
 await search('meow-party')
 const main='#grid [data-id="meow-party"]:not([data-original])'
 await wait(main,'webp')
 const get=()=>p.locator(main).evaluate(c=>c.toDataURL())
 const start=await get();await p.waitForTimeout(210);assert.notEqual(await get()===start,true)
 await p.locator(main).click()
 await wait('.sample canvas','webp')
 await wait('.preview canvas','webp')
 const equal=async sel=>p.evaluate(s=>{const list=[...document.querySelectorAll(s)];return list.length>1&&list.every(c=>c.dataset.media)&&new Set(list.map(c=>c.toDataURL())).size===1},sel)
 await p.waitForTimeout(380)
 assert(await equal('.sample canvas'),'3 Core previews in sync')
 assert(await equal(main+',.preview canvas'),'late arrival in sync')
 await p.click('#closeDialog');await p.waitForSelector('#dialog',{state:'hidden'})
 assert.equal(await p.locator('#quality,select').count(),0)
 // Simulate the browser's Data Saver signal. Core keeps one animated representation.
 await p.evaluate(()=>Object.defineProperty(navigator,'connection',{configurable:true,value:{saveData:true}}))
 await p.click('#motion');await wait(main,'png')
 await p.click('#motion');await wait(main,'webp')
 const now=await get();await p.waitForTimeout(230);assert.notEqual(now===await get(),true)
 await p.locator(main).click()
 await wait('.preview canvas','webp')
 await p.click('#moreDetail')
 assert.equal(await p.locator('#moreDetail').getAttribute('aria-expanded'),'true')
 const [webp]=await Promise.all([p.waitForEvent('download'),p.locator('#other button').filter({hasText:'WebP'}).click()])
 assert.equal(webp.suggestedFilename(),'meow-party.webp')
 await p.click('#closeDialog');await p.waitForSelector('#dialog',{state:'hidden'})
 await p.evaluate(()=>{delete navigator.connection})
 await p.click('#motion');await wait(main,'png')
 const stopped=await get();await p.waitForTimeout(170);assert.equal(stopped===await get(),true)
 await p.click('#motion');await wait(main,'webp')
 await search('party_blob');await wait('#grid canvas','webp')
 await p.locator('.face').first().click()
 await wait('.sample canvas','webp')
 await p.waitForTimeout(400)
 assert(await equal('.sample canvas'))
 await p.click('#closeDialog');await p.waitForSelector('#dialog',{state:'hidden'})
 await search('blob_smiley');await wait('#grid canvas','png')
 await p.locator('.face').first().click();await wait('.sample canvas','png')
 assert.match(await p.textContent('#slackDownload'),/PNG/)
 await p.click('#closeDialog');await p.waitForSelector('#dialog',{state:'hidden'})
 await search('alert');await wait('#grid canvas','webp')
 await p.locator('.face').first().click();await wait('.sample canvas','webp')
 const [file]=await Promise.all([p.waitForEvent('download'),p.click('#slackDownload')])
 assert.equal(file.suggestedFilename(),'alert.gif')
 await p.click('#closeDialog');await p.waitForSelector('#dialog',{state:'hidden'})
 assert.equal(await p.locator('#packs').count(),0)
 // The library is searchable through its last filename without fetching all its media.
 const folder=new URL('libraries/imports-random/',url).href
 const seen=[]
 p.on('request',req=>{if(req.url().startsWith(folder))seen.push(req.url())})
 async function connectLibrary(address){
  await p.click('#add')
  await p.fill('#address',address)
  await p.click('.library-dialog form button')
  await p.waitForSelector('#dialog',{state:'hidden'})
 }
 await connectLibrary(folder)
 await p.waitForSelector('#grid canvas[data-media]')
 assert.equal(seen[0],folder+'index.json')
 assert(seen.length<61&&!seen.includes(folder+'zwift.noodle'))
 await search('zwift')
 await p.waitForSelector('#grid canvas[data-id="zwift"][data-media="png"]')
 assert(seen.includes(folder+'zwift.noodle'))
 assert(archives.some(r=>r.url===folder+'zwift.noodle'&&r.status===200),'external library works with plain files')
 await connectLibrary(new URL('libraries/community/',url).href)
 await wait('#grid canvas[data-id="jammies-dog"]','webp')
 assert.equal(await p.locator('.face').count(),1)
 assert.equal(await p.locator('.short').first().textContent(),':jammies-dog:')
 // The same file from a second URL appears once in global search.
 await p.click('#explore')
 await search('jammies-dog')
 assert.equal(await p.locator('#grid canvas[data-id="jammies-dog"]').count(),1)
 await p.emulateMedia({reducedMotion:'reduce'});await wait('#grid canvas','png')
 // Theme follows the device until the user chooses a persistent override.
 const appearance='.theme-trigger'
 const choose=async(page,option)=>{
  await page.locator(appearance).click()
  await page.locator('#theme-menu [value="'+option+'"]').click()
  assert.equal(await page.locator(appearance).getAttribute('aria-expanded'),'false')
 }
 const expectTheme=(page,value)=>page.locator('html[data-theme="'+value+'"]').waitFor({state:'attached'})
 await p.emulateMedia({colorScheme:'dark'})
 await expectTheme(p,'dark')
 await p.click(appearance)
 assert.equal(await p.locator('#theme-menu [aria-checked=true]').innerText(),'System')
 await p.keyboard.press('Escape')
 assert.equal(await p.locator(appearance).getAttribute('aria-expanded'),'false')
 await p.locator(appearance).press('ArrowDown')
 await p.keyboard.press('ArrowDown')
 await p.keyboard.press('Enter')
 await expectTheme(p,'light')
 const docs=await context.newPage();listen(docs)
 await docs.emulateMedia({colorScheme:'dark'})
 await docs.goto(new URL('docs.html',url).href)
 await expectTheme(docs,'light')
 await choose(docs,'dark')
 await expectTheme(p,'dark')
 await p.evaluate(()=>document.querySelector('#make').click())
 const maker=p.frameLocator('#makerDialog iframe')
 await expectTheme(maker,'dark')
 await choose(docs,'system')
 await p.emulateMedia({colorScheme:'light'})
 await expectTheme(p,'light')
 await expectTheme(maker,'light')
 // The other pages fit, share one menu and link only to files that exist.
 for(const page of ['index.html','terms.html','make.html','docs.html']){
  const q=await context.newPage();listen(q)
  await q.goto(new URL(page,url).href);await q.waitForTimeout(500)
  assert(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),page+' fits')
  if(page!=='docs.html')assert.equal(await q.locator('.site nav a').allTextContents().then(a=>a.join()),'Home,Docs,Make,Gallery')
  const links=await q.evaluate(()=>[...new Set([...document.querySelectorAll('a[href],img[src],source[src],script[src],link[rel=stylesheet]')].map(n=>n.href||n.src))].filter(u=>u.startsWith(location.origin)&&!u.includes('#')&&!u.endsWith('/')))
  for(const link of links)assert.equal((await context.request.get(link)).status(),200,link)
  if(page==='index.html'){
   const heart=q.locator('.sticker-bed .heart'),x=()=>heart.evaluate(n=>Number(n.style.getPropertyValue('--x'))),from=await x()
   await heart.scrollIntoViewIfNeeded();const h=await heart.boundingBox(),hx=h.x+h.width*.7,hy=h.y+h.height/2
   await q.mouse.move(hx,hy);await q.mouse.down();await q.mouse.move(hx-50,hy,{steps:5});await q.mouse.up()
   assert(await x()<from-20,'homepage stickers drag');await q.click('#resetStickers');assert.equal(await x(),from)
   await q.locator('.thread').scrollIntoViewIfNeeded()
   await q.waitForFunction(()=>[...document.querySelectorAll('.cheer span')].map(n=>n.textContent).join()==='7,4,3,3,2',null,{timeout:12000})
   await q.click('#cheer');assert.equal(await q.locator('#cheer').getAttribute('aria-pressed'),'true')
   // The 3D files need WebGL. Without it they step aside, so only check them where they're drawn.
   await q.locator('#idea').scrollIntoViewIfNeeded();await q.waitForFunction(()=>!document.querySelector('.file3d')||document.querySelector('.file3d.drawn'),null,{timeout:20000})
   if(await q.locator('.file3d').count()){await q.click('.file3d .next');await q.waitForFunction(()=>document.querySelector('.file3d .inside').textContent.startsWith('love.noodle'),null,{timeout:12000})}
   await checkStarSync(q)
   await q.locator('#join').scrollIntoViewIfNeeded()
   await q.waitForSelector('.wish-flight canvas[data-media="webp"]')
   await q.click('#watch');assert(await q.locator('#film').isVisible());assert.equal(await q.evaluate(()=>document.querySelector('#film video').controls||document.activeElement.className==='shut'),false);await q.click('.shut')
   await q.click('#t-swift');assert(await q.locator('#p-swift').isVisible())
  }
  if(page==='docs.html'){
   await q.waitForFunction(()=>document.querySelectorAll('.stage canvas[data-media="webp"]').length===3)
   await q.click('[data-file="fire"]')
   await q.waitForFunction(()=>document.querySelectorAll('.stage canvas[data-media="png"]').length===3)
   await q.click('[data-file="hype"]')
   await q.waitForFunction(()=>document.querySelectorAll('.stage canvas[data-media="webp"]').length===3)
  }
  if(page==='make.html'){
   await q.waitForSelector('.drop-art canvas[data-media="webp"]')
   await q.click('#demoGif');await q.waitForSelector('#pose:not([hidden])',{timeout:40000})
   const still=()=>q.evaluate(()=>document.querySelector('#big').toDataURL())
   await q.locator('#frame').fill('0');await q.waitForTimeout(250);const first=await still()
   await q.locator('#frame').fill(await q.locator('#frame').getAttribute('max').then(n=>String(Math.floor(n/2))));await q.waitForTimeout(250)
   assert.notEqual(await still(),first)
   const [made]=await Promise.all([q.waitForEvent('download'),q.click('#save')])
   const chosen=await still()
   await q.setInputFiles('#input',{name:'again.noodle',mimeType:'application/zip',buffer:fs.readFileSync(await made.path())})
   await q.waitForSelector('#pose:not([hidden])',{timeout:40000})
   if(await q.locator('#play').innerText()==='Pause')await q.click('#play')
   await q.waitForTimeout(250);assert.equal(await still(),chosen,'the chosen still survives a round trip')
  }
  await q.close()
 }
 assert.deepEqual(raw,[],'No raw images needed for playback or Slack export')
 assert(!errors.length)
 console.log('PASS hosted',name)
 if(process.env.OFFLINE&&!touch){
  const f=await b.newPage(use);listen(f)
  await f.goto(require('url').pathToFileURL(path.resolve(process.env.OFFLINE)).href,{timeout:45000})
  await f.waitForSelector('#grid canvas[data-media]',{timeout:18000})
  await f.fill('#query','party_blob')
  await f.waitForSelector('#grid canvas[data-media="webp"]')
  console.log('PASS offline',name)
 }
 }catch(e){console.log('FAIL',name,String(e).slice(0,360),e.stack?.split('\n').slice(-4));process.exitCode=1}
 finally{await b.close()}
}
;(async()=>{
 const server=await serve(process.env.ROOT||'.')
 try{for(const name of process.argv.slice(2))try{await test(name,'http://127.0.0.1:'+server.address().port+'/web/gallery.html')}catch(e){console.log('LAUNCH FAIL',name,String(e).slice(0,380));process.exitCode=1}}finally{server.close()}
})()
