// Run from the repo root with Playwright, sharp, Chrome and ffmpeg (or FFMPEG=/path).
// Use the actual hero SVGs, CSS and font. Pause each timeline and step a full cycle.
const fs = require('node:fs')
const sharp = require('sharp')
const path = require('node:path')
const {pathToFileURL} = require('node:url')
const {spawn} = require('node:child_process')
const {once} = require('node:events')
const {chromium} = require('playwright')

async function render(){
  const browser = await chromium.launch({channel:'chrome'})
  try {
    const page = await browser.newPage({viewport:{width:1200,height:630},deviceScaleFactor:2,colorScheme:'light',reducedMotion:'no-preference'})
    const source = fs.readFileSync('web/gallery.html','utf8')
    const hero = source.match(/<section id="hero"[\s\S]*?<\/section>/)[0]
    const url = pathToFileURL(path.resolve('web/card.html')).href
    await page.route(url, route=>route.fulfill({contentType:'text/html',body:
      '<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="theme.css"><link rel="stylesheet" href="style.css"><style>'+
      'body{margin:0;padding:0;max-width:none;background:#f8f5ff;display:grid;place-items:center;height:630px;overflow:hidden}'+
      '#hero{width:1200px;margin:0;pointer-events:none;transform:translateY(-4px)}.sticker-bed{width:1110px}'+
      '#hero .tagline{font-size:41px;letter-spacing:-.035em;font-weight:600;line-height:1.15;margin:34px auto 0;color:#270d4b}'+
      '.main-sticker .noodle-mark{animation:none!important}</style><body>'+hero}))
    await page.goto(url)
    await page.evaluate(async()=>{
      await document.fonts.ready
      window.motion=document.getAnimations().map(anim=>{
        anim.pause()
        const {duration,direction}=anim.effect.getTiming()
        return {anim,period:duration*(direction.startsWith('alternate')?2:1)}
      })
      window.waves=[...document.querySelectorAll('svg:has(animate)')].map(svg=>{
        svg.pauseAnimations()
        return {svg,period:svg.querySelector('animate').getSimpleDuration()}
      })
    })
    const video=spawn(process.env.FFMPEG||'ffmpeg',['-y','-v','error','-f','image2pipe','-framerate','30','-i','pipe:0','-an','-pix_fmt','yuv420p','-c:v','libx264','-crf','17','-preset','medium','-movflags','+faststart','web/noodles-hero.mp4'],{stdio:['pipe','ignore','inherit']})
    const done=once(video,'exit')
    try {
      for (let i=0;i<120;i++){
        await page.evaluate(phase=>{
          for (const {anim,period} of window.motion) anim.currentTime=period*phase
          for (const {svg,period} of window.waves) svg.setCurrentTime(phase*period)
        },i/120)
        const frame=await sharp(await page.screenshot({type:'png'})).resize(1200,630).png().toBuffer()
        if (!i) fs.writeFileSync('web/noodles-hero.png',frame)
        if (!video.stdin.write(frame)) await once(video.stdin,'drain')
      }
    } finally {video.stdin.end()}
    if ((await done)[0]!==0) throw Error('Video encoding failed')
  } finally {await browser.close()}
}
render().catch(err=>{console.error(err);process.exitCode=1})
