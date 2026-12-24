// One quiet cue per action. Never block the UI when Web Audio is unavailable.
;(() => {
  const levels = {
    open: .23, close: .18, navigate: .23, tap: .19, toggle: .24,
    select: .26, ready: .27, success: .26, error: .19
  }
  let last = -Infinity
  window.noodleCue = (name, volume = levels[name], theme = 'default') => {
    if (document.hidden || !Object.hasOwn(levels, name)) return
    const now = performance.now()
    if (now - last < 65) return
    last = now
    try {
      window.Cuelume?.play(name, { volume, theme, emphasis: 'subtle' })
    } catch { /* Audio is optional. */ }
  }
})()
