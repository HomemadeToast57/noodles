// Apply the preferred colors before the first paint, including in the offline builds.
(() => {
  const root = document.documentElement
  const system = matchMedia('(prefers-color-scheme: dark)')
  const key = 'noodles.appearance'
  const icons = {
    system: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18Z" fill="currentColor"/>',
    light: '<circle cx="12" cy="12" r="4"/><path d="M12 1.5V4m0 16v2.5M1.5 12H4m16 0h2.5M4.6 4.6l1.8 1.8m11.2 11.2 1.8 1.8m0-14.8-1.8 1.8M6.4 17.6l-1.8 1.8"/>',
    dark: '<path d="M20.9 14.1A9.3 9.3 0 0 1 9.9 3.1a9.2 9.2 0 1 0 11 11Z"/>'
  }
  const labels = {system:'System', light:'Light', dark:'Dark'}
  let paint = () => {}
  let selected = 'system'
  function apply(value) {
    selected = value === 'dark' || value === 'light' ? value : 'system'
    const theme = selected === 'system' ? (system.matches ? 'dark' : 'light') : selected
    if (root.dataset.theme !== theme) {
      root.dataset.theme = theme
      window.dispatchEvent(new Event('noodlesthemechange'))
    }
    paint()
  }
  function restore() {
    try { apply(localStorage.getItem(key)) } catch { apply(selected) }
  }
  restore()
  system.addEventListener('change', () => apply(selected))
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) restore()
  })
  window.addEventListener('pageshow', event => { if (event.persisted) restore() })
  document.addEventListener('DOMContentLoaded', () => {
    if (window.top === window) {
      let pageTitle = document.title
      function updateTitle() {
        if (document.title !== 'Noodles?') pageTitle = document.title
        document.title = document.hidden ? 'Noodles?' : pageTitle
      }
      document.addEventListener('visibilitychange', updateTitle)
      window.addEventListener('hashchange', updateTitle)
      updateTitle()
    }

    const slot = document.querySelector('.appearance')
    const glyph = path => `<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`
    const check = glyph('<path d="m5 12 4.5 4.5L19 7"/>')
    const choices = Object.keys(icons).map(value => `
      <button type="button" role="menuitemradio" tabindex="-1" value="${value}">
        ${glyph(icons[value])}<span>${labels[value]}</span>${check}
      </button>`)
    slot.innerHTML = `
      <button type="button" class="theme-trigger" aria-controls="theme-menu" aria-expanded="false" aria-haspopup="menu"></button>
      <span id="theme-menu" role="menu" aria-label="Appearance" hidden>${choices.join('')}</span>`
    const trigger = slot.querySelector('.theme-trigger')
    const menu = slot.querySelector('#theme-menu')
    const items = [...menu.querySelectorAll('button')]
    paint = () => {
      trigger.innerHTML = glyph(icons[selected])
      trigger.setAttribute('aria-label', 'Appearance, ' + labels[selected])
      for (const item of items) item.setAttribute('aria-checked', item.value === selected)
    }
    paint()
    function open() {
      menu.hidden = false
      trigger.setAttribute('aria-expanded', 'true')
      menu.querySelector('[aria-checked="true"]').focus({preventScroll:true})
    }
    function close(restoreFocus = false) {
      if (menu.hidden) return
      menu.hidden = true
      trigger.setAttribute('aria-expanded', 'false')
      if (restoreFocus) trigger.focus({preventScroll:true})
    }
    trigger.onclick = () => menu.hidden ? open() : close(true)
    for (const item of items) item.onclick = () => {
      if (item.value !== selected) window.noodleCue?.('toggle')
      apply(item.value)
      try { localStorage.setItem(key, selected) } catch { /* Session-only if storage is blocked. */ }
      close(true)
    }
    slot.addEventListener('keydown', event => {
      const { key } = event
      if (menu.hidden) {
        if (key === 'ArrowDown' || key === 'ArrowUp') {
          event.preventDefault()
          open()
        }
        return
      }
      if (key === 'Tab') return close(true)
      if (key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        return close(true)
      }
      const index = items.indexOf(document.activeElement)
      const next = {ArrowDown:index+1, ArrowUp:index-1, Home:0, End:items.length-1}[key]
      if (next === undefined) return
      event.preventDefault()
      items[(next + items.length) % items.length].focus()
    })
    function dismiss(event) {
      if (!slot.contains(event.target)) close()
    }
    document.addEventListener('pointerdown', dismiss, true)
    document.addEventListener('focusin', dismiss)
  })
})()
