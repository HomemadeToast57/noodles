import {parseWebp} from './player.js'
// Shared checks adapted from Noodle Maker and the Noodles player. See LICENSE.
const ensure=(ok,message='The image data is incomplete or invalid.')=>{if(!ok)throw Error(message)}
const decodeText=a=>new TextDecoder('utf-8',{fatal:true}).decode(a)
const fileNames={webp:'animated.webp',gif:'fallback.gif',png:'static.png',svg:'animated.svg'}
function unzip(a){
 const v=new DataView(a.buffer,a.byteOffset,a.byteLength),u16=i=>v.getUint16(i,true),u32=i=>v.getUint32(i,true)
 const check=c=>ensure(c,'This file is not a valid stored .noodle v1 archive.')
 const end=a.length-22
 check(a.length<=2000000&&end>0&&u32(end)===0x06054b50&&u16(end+20)===0&&u32(end+4)===0)
 const n=u16(end+10)
 check(n>=2&&n<=5&&n===u16(end+8))
 let dir=u32(end+16),pos=0
 check(dir+u32(end+12)===end)
 const entries=new Map()
 for(let j=0;j<n;j++){
  check(u32(dir)===0x02014b50&&u32(dir+42)===pos&&u32(pos)===0x04034b50)
  check(u16(dir+10)===0&&u16(pos+8)===0&&u16(dir+30)===0&&u16(dir+32)===0&&u16(dir+34)===0)
  const kind=(u32(dir+38)>>>28)
  check((kind===0||kind===8)&&!(u32(dir+38)&16))
  const size=u32(pos+18),nameLen=u16(pos+26),body=pos+30+nameLen
  check(!u16(pos+28)&&u32(pos+6)===0&&u32(dir+8)===0&&u32(dir+20)===size&&u32(dir+24)===size&&u32(pos+22)===size&&size>0&&body+size<=u32(end+16))
  const name=decodeText(a.subarray(pos+30,body))
  check(nameLen===u16(dir+28)&&decodeText(a.subarray(dir+46,dir+46+nameLen))===name)
  check(!entries.has(name)&&['manifest.json',...Object.values(fileNames)].includes(name))
  const data=a.subarray(body,body+size)
  let crc=-1;for(const octet of data){crc^=octet;for(let i=0;i<8;i++)crc=crc&1?(crc>>>1)^0xedb88320:crc>>>1}
  check((~crc>>>0)===u32(pos+14)&&u32(dir+16)===u32(pos+14))
  entries.set(name,data)
  dir+=46+nameLen+u16(dir+30)+u16(dir+32);pos=body+size
 }
 check(dir===end&&pos===u32(end+16))
 return entries
}

export const maxBytes = 2_000_000
export const filename = /^[a-z][a-z0-9_-]{0,39}\.noodle$/
export function validateIndex(index) {
  ensure(index?.version === 1 && typeof index.name === 'string' && index.name.trim() &&
    [...index.name].length <= 80 && Array.isArray(index.noodles) &&
    index.noodles.every(f => typeof f === 'string' && filename.test(f)) &&
    new Set(index.noodles).size === index.noodles.length, 'Expected a version 1 Noodles library index.')
  return index
}

export function inspect(bytes) {
  const entries = unzip(bytes)
  const manifest = entries.get('manifest.json')
  ensure(manifest?.length <= 16384, 'Missing or oversized manifest.')
  const m = JSON.parse(decodeText(manifest))
  ensure(m?.version === 1 && typeof m.name === 'string' && /^[a-z][a-z0-9_-]{0,39}$/.test(m.name) &&
    typeof m.alt === 'string' && m.alt.trim() && [...m.alt].length <= 160, 'Check the name and description.')
  const still = entries.get('static.png'), animation = entries.get('animated.webp')
  ensure(still?.length <= 327680 && (!animation || animation.length <= 393216))
  for (const [key,limit] of [['animated.svg',1048576],['fallback.gif',127999]]) {
    if (entries.has(key)) ensure(animation && entries.get(key).length <= limit)
  }
  // The picker never interprets SVG or GIF entries.
  const v = new DataView(still.buffer,still.byteOffset,still.length)
  ensure(v.getUint32(0)===0x89504e47 && v.getUint32(4)===0x0d0a1a0a && v.getUint32(8)===13 && v.getUint32(12)===0x49484452)
  const side = v.getUint32(16)
  ensure(side > 0 && side <= 256 && v.getUint32(20) === side)
  for(let pos=8;pos<still.length;){
    const size=v.getUint32(pos)
    ensure(pos+size+12<=still.length && v.getUint32(pos+4)!==0x6163544c)
    pos+=size+12
  }
  const webp = animation && parseWebp(animation)
  if (webp) ensure(webp.width === side)
  return {name:m.name, alt:m.alt, side, still, animation, duration:webp?.duration, frames:webp?.parts, entries}
}
