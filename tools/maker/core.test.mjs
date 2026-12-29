// Exercise the same archive code that ships in the browser. Pillow and browser
// tests cover image decoding separately. These checks require no dependencies.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'

const root = new URL('../../', import.meta.url)
const source = name => readFileSync(new URL(name, root), 'utf8')
const sample = new Uint8Array(readFileSync(new URL('examples/hype.noodle', root)))
const gallery = source('web/app.js')
const { pack, unpack, zip, unzip, suggestedName, slug } = runInNewContext([
  source('web/player.js').replaceAll('export ', ''),
  gallery.slice(gallery.indexOf('function zip('), gallery.indexOf('async function notices(')),
  source('tools/maker/limits.js'),
  source('tools/maker/input.js'),
  source('web/core.js').match(/function unzip[\s\S]*?(?=export const maxBytes)/)[0],
  source('tools/maker/package.js'),
  '({pack,unpack,zip,unzip,suggestedName,slug})'
].join('\n'), {
  Uint8Array, TextEncoder, TextDecoder, Blob, URL, crypto,
  Image: class { async decode() {} }
})
const bytes = async blob => new Uint8Array(await blob.arrayBuffer())
const json = value => new TextEncoder().encode(JSON.stringify(value))
const files = unzip(sample)
const manifest = JSON.parse(new TextDecoder().decode(files.get('manifest.json')))
const archive = (meta, extra=[]) => bytes(zip([
  ['manifest.json',json(meta)],
  ['animated.webp',files.get('animated.webp')],
  ['static.png',files.get('static.png')],
  ...extra
]))

test('upload suggestions prefer dashes while explicit names preserve underscores', () => {
  assert.equal(suggestedName('Jammies_dog.gif'), 'jammies-dog')
  assert.equal(suggestedName('jammies_dog (1).gif'), 'jammies-dog')
  assert.equal(suggestedName('My__ happy - dog.png'), 'my-happy-dog')
  assert.equal(slug('party_blob'), 'party_blob')
})

test('three-file sample round trips with a three-field manifest', async () => {
  const item = await unpack(sample)
  assert.deepEqual(manifest,{version:1,name:'hype',alt:'A smiling star bouncing'})
  assert.equal(item.total,1440)
  const output = unzip(await bytes(pack(item,item.id,item.alt)))
  assert.deepEqual([...output.keys()],['manifest.json','animated.webp','static.png'])
  for(const [key,value] of files)assert.deepEqual(output.get(key),value)
  await unpack(await archive({...manifest,author:'Example'}))
})

test('reject incompatible fields, duplicate names and corrupt entries', async () => {
  for(const change of [{version:2},{name:'Bad Name'},{name:undefined},{alt:' '}]){
    await assert.rejects(unpack(await archive({...manifest,...change})))
  }
  await assert.rejects(unpack(await archive(manifest,[['static.png',files.get('static.png')]])))
  const corrupt=sample.slice()
  corrupt[512]^=1
  await assert.rejects(unpack(corrupt))
})

test('the Maker checks file records before normalizing non-Core inputs', async () => {
  const gif=new Uint8Array(readFileSync(new URL('repository/moods/1/hype.gif',root)))
  const records={}
  for(const [key,path,data] of [['webp','animated.webp'],['png','static.png'],['gif','fallback.gif',gif]]){
    const body=data||files.get(path)
    records[key]={path,bytes:body.length,sha256:createHash('sha256').update(body).digest('hex')}
  }
  const legacy={version:1,format:'noodle',id:'hype',alt:manifest.alt,loopMs:1440,files:records}
  const extra=[['fallback.gif',gif]]
  const item=await unpack(await archive(legacy,extra))
  const converted=unzip(await bytes(pack(item,item.id,item.alt)))
  assert.equal(converted.size,3)
  assert.deepEqual(converted.get('manifest.json'),files.get('manifest.json'))
  records.png.bytes++
  await assert.rejects(unpack(await archive(legacy,extra)))
})

test('WebP timing is independent of extra manifest fields', async () => {
  const item=await unpack(await archive({...manifest,loopMs:500}))
  assert.equal(item.total,1440)
  assert.equal(item.frameCount,86)
  const next=unzip(await bytes(pack(item,item.id,item.alt)))
  assert.deepEqual(next.get('manifest.json'),files.get('manifest.json'))
})

test('verify WebP duration, frame bounds and size independently of JSON', async () => {
  const original=files.get('animated.webp')
  assert.ok(original.length>192*1024&&original.length<=384*1024)
  const first=Buffer.from(original).indexOf('ANMF')+8
  assert.ok(first>8)
  for(const edit of [
    w=>w.fill(0,first+12,first+15),
    w=>w.set([137,19,0],first+12), // 5001 ms for one frame
    w=>w[first+6]=128,
    w=>w[4]^=1,
    w=>w[42]=1 // finite loop count
  ]){
    const webp=original.slice()
    edit(webp)
    const invalid=await bytes(zip([['manifest.json',json(manifest)],['static.png',files.get('static.png')],['animated.webp',webp]]))
    await assert.rejects(unpack(invalid))
  }
})

const {schedule,animatedWebp}=runInNewContext([
  source('tools/maker/limits.js'),source('tools/maker/encode.js'),'({schedule,animatedWebp})'
].join('\n'), {TextEncoder,Uint8Array,self:{},defaultOptions:{}})

test('preserve variable delays and round cumulative boundaries without drift',()=>{
  const durations=[81,90,86,52,92]
  assert.deepEqual(Array.from(schedule(durations.map(ms=>({ms})),401,120,1,16),p=>p.ms),durations)
  const frames=Array.from({length:87},()=>({ms:1443/87}))
  const motion=schedule(frames,1443,120,1,16)
  assert.equal(motion.length,87)
  assert.ok(motion.every(p=>p.ms===16||p.ms===17))
  assert.equal(motion.reduce((n,p)=>n+p.ms,0),1443)
  const gif=schedule(frames,1443,50,10,4)
  assert.ok(gif.every(p=>p.ms>=40&&p.ms%10===0))
  assert.equal(gif.reduce((n,p)=>n+p.ms,0),1440)
})

test('compress before sacrificing frames when the high quality pass overflows',()=>{
  const qualities=new Set()
  const encoder={encode(rgba,w,h,{quality}){
    qualities.add(quality)
    const size=quality===82?5000:4000
    const block=new Uint8Array(size+20)
    block.set(new TextEncoder().encode('VP8 '),12)
    new DataView(block.buffer).setUint32(16,size,true)
    return block
  }}
  const data=animatedWebp(encoder,Array.from({length:86},()=>({ms:1440/86})),1440)
  assert.deepEqual([...qualities],[82,68])
  assert.ok(data.length<=384*1024)
  assert.equal(Buffer.from(data).toString('latin1').split('ANMF').length-1,86)
})

test('two entries represent a still, with no motion metadata or fake frame',async()=>{
  const data=new Uint8Array(readFileSync(new URL('examples/fire.noodle',root)))
  const item=await unpack(data)
  assert.equal(item.side,128)
  assert.deepEqual(Object.keys(item.files),['png'])
  assert.equal(item.total,undefined)
  const out=unzip(await bytes(pack(item,item.id,item.alt)))
  assert.deepEqual([...out.keys()],['manifest.json','static.png'])
  assert.deepEqual(out.get('static.png'),item.files.png)
  assert.deepEqual(JSON.parse(new TextDecoder().decode(out.get('manifest.json'))),
    {version:1,name:'fire',alt:'A smiling flame'})
})

test('reject oversize, non-square, mismatched and orphan animation members',async()=>{
  const png=files.get('static.png')
  const fixture=async(w,h,extra=[])=>{
    const a=png.slice(),v=new DataView(a.buffer,a.byteOffset,a.byteLength)
    v.setUint32(16,w)
    v.setUint32(20,h)
    return bytes(zip([['manifest.json',json(manifest)],['static.png',a],...extra]))
  }
  for(const [w,h] of [[0,0],[257,257],[256,128]])await assert.rejects(unpack(await fixture(w,h)))
  await assert.rejects(unpack(await fixture(256,256,[['animated.webp',files.get('animated.webp')]])))
  for(const path of ['animated.svg','fallback.gif']){
    await assert.rejects(unpack(await fixture(128,128,[[path,png]])))
  }
})

test('step down the canvas before losing animation samples',()=>{
  const encoder={encode(rgba,w,h){
    assert.equal(w,h)
    assert.equal(rgba.length,w*h*4)
    const size=w>192?6000:3800
    const block=new Uint8Array(size+20)
    block.set(new TextEncoder().encode('VP8 '),12)
    new DataView(block.buffer).setUint32(16,size,true)
    return block
  }}
  const frame={ms:1440/86,rgba:new Uint8ClampedArray(256*256*4)}
  const webp=animatedWebp(encoder,Array(86).fill(frame),1440,256)
  assert.equal(webp[24]+1,192)
  assert.equal(webp[27]+1,192)
  assert.equal(Buffer.from(webp).toString('latin1').split('ANMF').length-1,86)
})

test('starter JavaScript reads the same metadata and images as the Maker', async () => {
  const readNoodle = runInNewContext(source('examples/read-noodle.js') + '\nreadNoodle', {
    TextDecoder, Blob
  })
  for (const name of ['fire', 'hype']) {
    const input = new Uint8Array(readFileSync(new URL(`examples/${name}.noodle`, root)))
    const expected = unzip(input)
    const meta = JSON.parse(new TextDecoder().decode(expected.get('manifest.json')))
    const result = readNoodle(input.buffer)
    assert.equal(result.name, meta.name)
    assert.equal(result.alt, meta.alt)
    assert.equal(result.still.type, 'image/png')
    assert.deepEqual(await bytes(result.still), expected.get('static.png'))
    if (name === 'fire') assert.equal(result.animation, null)
    else {
      assert.equal(result.animation.type, 'image/webp')
      assert.deepEqual(await bytes(result.animation), expected.get('animated.webp'))
    }
  }
  assert.throws(() => readNoodle(sample.slice(0, 20).buffer))
  const unsupported = await archive({...manifest, version: 2})
  assert.throws(() => readNoodle(unsupported.buffer), /Invalid Noodle/)
})
