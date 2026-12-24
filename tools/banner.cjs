// Run with Node and sharp 0.35+ from the repo root. Reuse the gallery's
// wordmark and the original Noodles Studio vector animation functions.
const fs = require('node:fs')
const sharp = require('sharp')
const draw = require('./draw.cjs')
const { sin, cos, PI } = Math
const wordmark = fs.readFileSync('web/gallery.html', 'utf8')
  .split('class="noodle-mark"')[1].split('<defs>')[1].split('<g class="glints">')[0]
  .replaceAll('href=', 'xlink:href=')
  .replaceAll('var(--sugar)', '#ff85c8').replaceAll('var(--rim)', '#30005b').replaceAll('var(--edge)', '#7500fe')
const width = 1440, height = 352, frames = 48
const svg = (dark, t) => {
  const sticker = (name, x, y, size, angle, offset) =>
    `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${size / 128}) translate(-64 -64)">${draw(name, t + offset).replace('stroke="#221c20"', dark && name === 'ramen' ? 'stroke="#f3ce9b"' : 'stroke="#221c20"')}</g>`
  const spark = (x, y, r, color, phase) =>
    `<path fill="${color}" transform="translate(${x} ${y}) rotate(${10 * cos(t + phase)}) scale(${r * (.81 + .19 * sin(t * 2 + phase))})" d="M0-1Q.1-.12 1 0Q.12.1 0 1Q-.1.12-1 0Q-.12-.1 0-1"/>`
  const accent = dark ? '#bfa4ff' : '#8450ff'
  const mint = dark ? '#55edcc' : '#14cb9a'
  const yellow = '#ffbb29', pink = '#ff559e'
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 900 220" stroke-linecap="round" stroke-linejoin="round">
    <rect width="900" height="220" rx="25" fill="${dark ? '#241a39' : '#f3eeff'}"/>
    <g fill="none" stroke-width="6">
      <path stroke="${mint}" d="M-12 38q9-14 18 0t18 0t18 0" transform="rotate(-24 10 38)"/>
      <path stroke="${yellow}" d="M177 188q9-14 18 0t18 0t18 0" transform="rotate(17 204 188)"/>
      <path stroke="${pink}" d="M657 36q9-14 18 0t18 0t18 0" transform="rotate(-19 683 36)"/>
      <path stroke="${accent}" d="M853 176q9-14 18 0t18 0t18 0" transform="rotate(-20 873 176)"/>
    </g>
    ${spark(52,147,15,pink,0)}${spark(147,32,10,accent,1)}
    ${spark(261,60,16,accent,2)}${spark(287,48,8,pink,0)}
    ${spark(572,28,17,pink,1)}${spark(599,37,7,accent,4)}
    ${spark(650,166,15,mint,4)}${spark(627,179,8,accent,2)}
    ${spark(782,187,13,yellow,3)}${spark(853,54,13,mint,0)}
    ${sticker('hype',91,82,98,-11,0)}
    ${sticker('side-eye',130,157,77,12,.8)}
    ${sticker('love',198,83,78,-12,1.3)}
    ${sticker('ramen',706,135,114,10,.6)}
    ${sticker('cool',793,65,76,14,1.1)}
    ${sticker('zap',826,145,70,5,1.7)}
    <g transform="translate(447 111) scale(1.18)"><defs>${wordmark}</g>
  </svg>`)
}
async function render(theme) {
  const dark = theme === 'dark'
  const name = 'artwork/noodles-' + theme
  await sharp(svg(dark, 0)).png({palette:true, dither:0}).toFile(name + '.png')
  if (process.argv.includes('--still')) return
  const pages = []
  for (let i = 0; i < frames; i++) {
    pages.push(await sharp(svg(dark, 2 * PI * i / frames)).ensureAlpha().raw().toBuffer())
  }
  await sharp(Buffer.concat(pages), {raw: {width, height: height * frames, channels: 4, pageHeight: height}})
    .gif({loop:0, delay:Array(frames).fill(30), dither:0, effort:6, interFrameMaxError:4})
    .toFile(name + '.gif')
}
render('light').then(() => render('dark'))
