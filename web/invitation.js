(() => {
  const track = document.querySelector('#join .wish-track')
  const apps = [...track.querySelectorAll('.wish-app')]
  const dog = track.querySelector('.wish-flight')
  const body = dog.querySelector('picture')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let current = 0
  let direction = 1
  let visible = false
  let pointing = false
  let timer

  function land(i) {
    if (i === current) return
    const tilt = Math.sign(i - current) * 9
    current = i
    apps.forEach((app, n) => app.setAttribute('aria-pressed', String(i === n)))
    dog.style.setProperty('--position', (i + .5) * 100 / apps.length + '%')
    if (reduced.matches || !body.animate) return
    const start = getComputedStyle(body).transform
    body.getAnimations().forEach(a => a.cancel())
    body.animate([
      { transform: start, easing: 'ease-out' },
      { transform: 'translateY(-22px) rotate(' + tilt + 'deg)', offset: .4, easing: 'ease-in' },
      { transform: 'translateY(2px)', offset: .8, easing: 'ease-out' },
      { transform: 'none' }
    ], { duration: 440 })
  }

  // Reverse at the ends so automatic hops are always one app wide.
  function schedule(delay = 1250) {
    clearTimeout(timer)
    if (!visible || document.hidden || reduced.matches || pointing || track.querySelector(':focus-visible')) return
    timer = setTimeout(() => {
      if (current === 0) direction = 1
      if (current === apps.length - 1) direction = -1
      land(current + direction)
      schedule()
    }, delay)
  }

  apps.forEach((app, i) => {
    app.addEventListener('pointermove', e => {
      // Scrolling the row under a stationary pointer shouldn't take over the demo.
      if (e.pointerType !== 'mouse' || !(e.movementX || e.movementY)) return
      pointing = true
      clearTimeout(timer)
      land(i)
    })
    app.addEventListener('click', () => {
      land(i)
      schedule(2800)
    })
    app.addEventListener('focus', () => {
      if (!app.matches(':focus-visible')) return
      clearTimeout(timer)
      land(i)
    })
    app.addEventListener('keydown', e => {
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return
      e.preventDefault()
      apps[(i + (e.key === 'ArrowLeft' ? -1 : 1) + apps.length) % apps.length].focus()
    })
  })
  track.addEventListener('pointerleave', () => {
    pointing = false
    schedule()
  })
  track.addEventListener('focusout', () => schedule())
  document.addEventListener('visibilitychange', () => schedule())
  reduced.addEventListener('change', () => {
    if (reduced.matches) body.getAnimations?.().forEach(a => a.cancel())
    schedule()
  })
  new IntersectionObserver(entries => {
    visible = entries[entries.length - 1].intersectionRatio >= .6
    schedule(850)
  }, { threshold: .6 }).observe(track)
})()
