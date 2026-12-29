const cue = name => window.noodleCue?.(name)
const $ = selector => document.querySelector(selector)
const all = selector => [...document.querySelectorAll(selector)]
const icon = name => `<svg aria-hidden="true" class="icon"><use href="#${name}"/></svg>`
const articles = all('article')
const icons = {
  start: 'M11 3 9 9 3 11l6 2 2 7 2-7 6-2-6-2ZM19 2v5m-2.5-2.5h5M19 16v5m-2.5-2.5h5',
  core: 'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
  javascript: 'm7 7-5 5 5 5M17 7l5 5-5 5M14 4l-4 16',
  swift: 'M8 2h8q2 0 2 2v16q0 2-2 2H8q-2 0-2-2V4q0-2 2-2Zm3 17h2',
  kotlin: 'M8 2h8q2 0 2 2v16q0 2-2 2H8q-2 0-2-2V4q0-2 2-2Zm3 17h2',
  python: 'M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2Zm2 5 3 3-3 3m6 0h5',
  playback: 'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0ZM10 8v8l6-4Z',
  validation: 'M12 2q4 3 9 3v6q0 7-9 11-9-4-9-11V5q5 0 9-3ZM8 12l3 3 5-6',
  libraries: 'm12 2 10 5-10 5L2 7Zm-10 10 10 5 10-5M2 17l10 5 10-5',
  agents: 'M12 3v4M5 7h14q2 0 2 2v9q0 2-2 2H5q-2 0-2-2V9q0-2 2-2Zm3 5v3m8-3v3M1 12v3m22-3v3'
}
const entries = []
let lastGroup, current
for (const article of articles) {
  const { id, dataset: { group, label } } = article
  if (group !== lastGroup) $('#sections').insertAdjacentHTML('beforeend', `<b>${group}</b>`)
  lastGroup = group
  $('#sections').insertAdjacentHTML('beforeend', `<a href="#${id}"><svg class="icon" viewBox="0 0 24 24"><path d="${icons[id]}"/></svg>${label}</a>`)
  let entry
  for (const child of article.children) {
    if (child.matches('h1,h2,h3')) {
      const title = child.textContent
      if (child.tagName !== 'H1') child.id = id + '/' + title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/, '')
      entry = { label, title, target: child.id || id, text: '' }
      entries.push(entry)
    } else if (entry && !child.matches('template')) entry.text += ' ' + child.textContent
  }
}

function menu(open) {
  $('#menu').setAttribute('aria-expanded', open)
  $('#sections').classList.toggle('open', open)
}
$('#menu').onclick = () => menu(!$('#sections').classList.contains('open'))
document.addEventListener('click', e => {
  if (!e.target.closest('#menu')) menu(false)
  if (e.target.closest('a[download]')) cue('success')
  else if (e.target.closest('#sections a:not([aria-current]), #links a, #matches a')) cue('navigate')
})
function highlight() {
  const headings = [...current.querySelectorAll('h2')]
  const active = headings.filter(h => h.getBoundingClientRect().top <= 125).pop() || headings[0]
  for (const link of all('#contents a')) link.classList.toggle('active', link.hash === '#' + active?.id)
}
function route() {
  if (location.hash === '#packs') history.replaceState(null, '', '#libraries')
  const [id] = location.hash.slice(1).split('/')
  current = articles.find(article => article.id === id) || articles[0]
  for (const article of articles) article.hidden = article !== current
  document.title = current.id === 'start' ? 'Noodles docs · Custom emoji file format and libraries' : current.dataset.label + ' · Noodles Docs'
  $('#group').textContent = current.dataset.group
  for (const link of all('#sections a')) {
    if (link.hash === '#' + current.id) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  }
  $('#contents').replaceChildren()
  for (const heading of current.querySelectorAll('h2')) {
    const a = document.createElement('a')
    a.href = '#' + heading.id
    a.textContent = heading.textContent.replace(/^\d+\. /,'')
    $('#contents').append(a)
  }
  const index = articles.indexOf(current)
  const prev = articles[index - 1], next = articles[index + 1]
  $('#links').innerHTML = (prev ? `<a href="#${prev.id}">← ${prev.dataset.label}</a>` : '') +
    (next ? `<a class="next" href="#${next.id}">${next.dataset.label} →</a>` : '')
  $('#source').href = $('#repo').href + '/blob/main/' + current.dataset.source
  $('#source').textContent = 'View source on GitHub ↗'
  const target = document.getElementById(location.hash.slice(1))
  if (target && current.contains(target) && target !== current) target.scrollIntoView()
  else window.scrollTo(0, 0)
  menu(false)
  highlight()
}
window.addEventListener('hashchange', route)
window.addEventListener('scroll', highlight, { passive: true })
route()

// The live preview and the download share the same Core bytes.
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let paused = reduced.matches, sample = 'hype'
const assets = {}
for (const [name, data] of Object.entries(samples)) {
  const bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0))
  const url = URL.createObjectURL(new Blob([bytes]))
  assets[name] = { bytes, url, webp: !!inspect(bytes).animation }
  $(`[download="${name}.noodle"]`).href = url
}
const demos = demoPlayback(createPlayer(), key => assets[key].bytes, inspect, reduced)
function preview() {
  const { url, webp } = assets[sample]
  for (const canvas of all('.stage canvas')) {
    canvas.dataset.noodle = sample
    canvas.dataset.still = paused
    demos.refresh(canvas)
  }
  for (const button of all('[data-file]')) button.setAttribute('aria-pressed', button.dataset.file === sample)
  $('#motion').hidden = !webp
  $('#motion').innerHTML = icon(paused ? 'play' : 'pause')
  $('#motion').ariaLabel = $('#motion').title = paused ? 'Play animation' : 'Pause animation'
  $('#save').href = url
  $('#save').download = sample + '.noodle'
  $('#save').title = 'Download ' + $('#save').download
}
for (const button of all('[data-file]')) button.onclick = () => {
  if (sample === button.dataset.file) return
  sample = button.dataset.file; preview(); cue('select')
}
$('#motion').onclick = () => { paused = !paused; preview(); cue('toggle') }
reduced.onchange = () => { paused = reduced.matches; preview() }
preview()

const actions = $('#start a[href="Noodles-Starter.zip"]').parentElement
actions.className = 'actions'
actions.firstElementChild.insertAdjacentHTML('afterbegin', icon('download'))
actions.lastElementChild.insertAdjacentHTML('beforeend', icon('next'))
for (const link of all('a[href="Noodles-Starter.zip"]')) link.download = 'Noodles-Starter.zip'
let timer
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text)
    cue('ready')
    const status = $('[role=status]')
    status.textContent = 'Copied to clipboard'
    clearTimeout(timer)
    timer = setTimeout(() => { status.textContent = '' }, 1600)
  } catch {
    window.prompt('Copy this text', text)
  }
}
// Narrow screens stack each table row, so every cell carries its column heading.
for (const table of document.querySelectorAll('article table')) {
  const heads = [...table.querySelectorAll('thead th')].map(h => h.textContent)
  for (const row of table.querySelectorAll('tbody tr')) [...row.cells].forEach((cell, i) => { if (i) cell.dataset.label = heads[i] })
}
$('#copy-page').onclick = () => copy(current.querySelector('template').content.textContent.replace('<!-- preview -->','').trim())
for (const pre of all('pre')) {
  const code = pre.querySelector('code')
  pre.insertAdjacentHTML('beforebegin', `<div class="codebar">${code.className.replace('language-', '') || 'text'}<button aria-label="Copy code" title="Copy code">${icon('copy')}</button></div>`)
  pre.previousElementSibling.querySelector('button').onclick = () => copy(code.textContent)
}

const dialog = $('dialog'), query = $('dialog input')
if (!/Mac|iPhone|iPad/.test(navigator.platform)) $('kbd').textContent = 'Ctrl K'
function search() {
  const term = query.value.toLowerCase().trim()
  const results = entries.filter(item => term ?
    (item.label + ' ' + item.title + item.text).toLowerCase().includes(term) : !item.target.includes('/'))
  $('#matches').replaceChildren()
  for (const item of results) {
    const link = document.createElement('a')
    link.href = '#' + item.target
    link.textContent = item.target.includes('/') ? item.label + ' / ' + item.title : item.label
    link.onclick = () => dialog.close()
    $('#matches').append(link)
  }
  if (!results.length) $('#matches').textContent = 'No matching pages'
}
query.oninput = search
$('#search').onclick = () => { query.value = ''; search(); dialog.showModal(); cue('open') }
dialog.oncancel = () => cue('close')
dialog.onkeydown = e => {
  const results = all('#matches a')
  const index = results.indexOf(document.activeElement)
  if (e.key === 'Enter' && e.target === query) { e.preventDefault(); results[0]?.click() }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault()
    const delta = e.key === 'ArrowDown' ? 1 : -1
    const target = results[index + delta] || query
    target.focus()
  }
}
dialog.onclick = e => { if (e.target === dialog) { dialog.close(); cue('close') } }
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') menu(false)
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' || e.key === '/' && !dialog.open) {
    e.preventDefault()
    $('#search').click()
  }
})

// The logo rests until you point at it; then its letters lift toward the pointer.
{
  const brand = $('#brand')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const letters = [...brand.querySelectorAll('.pop')].map(node => ({ node, x: Number(node.dataset.x) }))
  let target = 0, position = 0, amount = 0, active = false, last = 0, frame = 0
  function animate(now) {
    const dt = Math.min(50, last ? now - last : 16)
    const on = active && !reduced.matches
    frame = 0
    last = now
    position += (target - position) * (1 - Math.exp(-dt / 48))
    amount += (Number(on) - amount) * (1 - Math.exp(-dt / (on ? 60 : 90)))
    if (reduced.matches || (!on && amount < .003)) amount = 0
    for (const { node, x } of letters) {
      const lift = amount * Math.exp(-(((x - position) / 47) ** 2))
      if (lift) node.setAttribute('transform', `translate(0 ${-13 * lift}) scale(${1 + .045 * lift} ${1 + .13 * lift})`)
      else node.removeAttribute('transform')
    }
    if (on ? amount < .998 || Math.abs(position - target) > .1 : amount) wake()
    else last = 0
  }
  function wake() { frame ||= requestAnimationFrame(animate) }
  function follow(event) {
    if (event.pointerType !== 'mouse') return
    const rect = brand.getBoundingClientRect()
    target = Math.max(-130, Math.min(130, 346 * ((event.clientX - rect.left) / rect.width - .5)))
    if (!amount) position = target
    active = true
    wake()
  }
  function rest() { active = false; wake() }
  brand.addEventListener('pointerenter', follow)
  brand.addEventListener('pointermove', follow)
  brand.addEventListener('pointerleave', rest)
  brand.addEventListener('focus', () => { if (brand.matches(':focus-visible')) { target = 0; active = true; wake() } })
  brand.addEventListener('blur', rest)
}
