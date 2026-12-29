const links = document.querySelectorAll('nav a[href^="#"]')
function markSection() {
  let current = '#top'
  for (const section of document.querySelectorAll('section[id]')) {
    if (section.getBoundingClientRect().top <= innerHeight * .4) current = '#' + section.id
  }
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) current = '#contact'
  for (const link of links) {
    if (link.hash === current) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  }
}
addEventListener('scroll', markSection, {passive:true})
addEventListener('resize', markSection)
markSection()

function setupBackground() {
  const canvas = document.querySelector('#motion')
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const portrait = document.querySelector('.orbit')
  const motion = matchMedia('(any-pointer: fine) and (prefers-reduced-motion: no-preference)')
  let width, height, ink, frame, lastTime
  let x, y, targetX, targetY
  let strength = 0
  let active = false

  function draw() {
    ctx.clearRect(0, 0, width, height)
    const radius = Math.min(360, width * .42)
    if (strength > 0) {
      const light = ctx.createRadialGradient(x, y, 0, x, y, radius)
      light.addColorStop(0, 'rgba(74,255,212,.20)')
      light.addColorStop(.48, 'rgba(50,175,210,.10)')
      light.addColorStop(1, 'rgba(78,115,255,0)')
      ctx.globalAlpha = strength
      ctx.fillStyle = light
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
    }

    // Bend the contours locally, with a gentler shift across the whole field.
    const phase = (x / width - .5) * 1.6
    const spacing = Math.max(18, height / 46)
    ctx.strokeStyle = ink
    ctx.lineWidth = .9
    for (let row = -6; row * spacing < height + 110; row++) {
      const base = row * spacing
      const band = base / height
      const amplitude = Math.min(64, width * .065)
      ctx.beginPath()
      for (let px = 0; px <= width + 12; px += 12) {
        const u = px / width
        const wave = amplitude * (Math.sin(u * 6 + band * 4 + phase) +
          .48 * Math.sin(u * 10 - band * 5 + y / height))
        const dy = base + wave - y
        const distance = ((px - x) ** 2 + dy ** 2) / (radius * radius)
        const pull = Math.max(0, 1 - distance) ** 2 * strength
        ctx.lineTo(px, base + wave - dy * pull * .64)
      }
      ctx.globalAlpha = .055 + .115 * Math.cos(band * 7 + phase) ** 6
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  }

  function animate(time) {
    const ease = 1 - Math.exp(-Math.min(64, time - lastTime) / 95)
    lastTime = time
    x += (targetX - x) * ease
    y += (targetY - y) * ease
    strength += (Number(active) - strength) * ease
    const moving = Math.abs(targetX - x) + Math.abs(targetY - y) > .25 ||
      Math.abs(Number(active) - strength) > .005
    if (!moving) {
      x = targetX
      y = targetY
      strength = Number(active)
    }
    portrait.style.translate = ((x / width - .5) * 24) + 'px ' +
      ((y / height - .5) * 24) + 'px'
    draw()
    frame = moving ? requestAnimationFrame(animate) : null
  }

  function follow(event) {
    if (!motion.matches || event?.pointerType === 'touch') return
    active = Boolean(event)
    targetX = active ? event.clientX : width / 2
    targetY = active ? event.clientY : height / 2
    if (frame == null) {
      lastTime = performance.now()
      frame = requestAnimationFrame(animate)
    }
  }

  function reset() {
    cancelAnimationFrame(frame)
    frame = null
    active = false
    strength = 0
    portrait.style.translate = ''
    width = canvas.clientWidth
    height = canvas.clientHeight
    if (!width || !height) return
    x = targetX = width / 2
    y = targetY = height / 2
    const scale = Math.min(devicePixelRatio, 1.5)
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(height * scale)
    ctx.scale(scale, scale)
    ink = ctx.createLinearGradient(0, 0, width, height)
    ink.addColorStop(0, '#64ffcf')
    ink.addColorStop(.5, '#70aaff')
    ink.addColorStop(1, '#64ffcf')
    draw()
  }

  reset()
  motion.addEventListener('change', reset)
  addEventListener('resize', reset)
  addEventListener('pointermove', follow, { passive: true })
  document.documentElement.addEventListener('pointerleave', () => follow())
  addEventListener('blur', () => follow())
}
setupBackground()

fetch('https://api.github.com/users/code-with-ritish/repos?per_page=100')
  .then(response => response.ok ? response.json() : [])
  .then(repos => {
    for (const card of document.querySelectorAll('.card')) {
      const repo = repos.find(item => item.html_url.toLowerCase() === card.href.toLowerCase())
      if (repo?.description) card.querySelector('span').textContent = repo.description
    }
  })
  .catch(() => {}) // Keep the static project links when GitHub is unavailable.

