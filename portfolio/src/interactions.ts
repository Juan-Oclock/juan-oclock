import type { createStage } from './models'

type Stage = ReturnType<typeof createStage>
const clamp = (n:number, lo:number, hi:number) => Math.min(hi, Math.max(lo, n))
const tau = 2 * Math.PI

export function wireToys(host: HTMLElement, openStrings: () => void) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const covered = () => !!document.querySelector('dialog[open]')
  const parts = [...host.querySelectorAll<HTMLButtonElement>('.toy')].map(button => ({
    button, model:button.dataset.model!, hover:false,
    x:0, y:0, dx:0, dy:0, vx:0, vy:0, size:0, turn:0, tilt:0,
    drag: null as null | {x:number; y:number; id:number; moved:boolean},
  }))
  let stage: Stage = null
  let frame = 0, visible = false, time = 0, previous = 0
  let mouseX = 0, mouseY = 0, lastInput = 0
  let leftInset = 0, topInset = 0

  function resize() {
    stage?.resize()
    leftInset = stage ? -stage.canvas.offsetLeft : 0
    topInset = stage ? -stage.canvas.offsetTop : 0
    for (const part of parts) {
      const slot = part.button.parentElement!
      part.x = slot.offsetLeft
      part.y = slot.offsetTop
      part.size = slot.offsetWidth
    }
    schedule()
  }
  function schedule() {
    if (visible && !document.hidden && !frame) frame = requestAnimationFrame(tick)
  }
  function tick(now:number) {
    frame = 0
    if (!visible || document.hidden || covered()) return
    // Idle floating needs fewer frames than a drag or spin.
    if (!reduced.matches && now - lastInput > 1200 && now - previous < 32) {
      schedule()
      return
    }
    const dt = clamp((now-previous)/1000,0,1/30)
    time += dt
    previous = now
    let moving = false
    const positions = parts.map((part,i) => {
      const {drag, model, size, button} = part
      const coffee = model === 'coffee'
      if (!drag) {
        // Damped spring, integrated with a capped timestep after backgrounding.
        const k = 180, damping = 18
        part.vx += (-k * part.dx - damping * part.vx) * dt
        part.vy += (-k * part.dy - damping * part.vy) * dt
        part.dx += part.vx * dt
        part.dy += part.vy * dt
        if (reduced.matches || (Math.abs(part.dx)+Math.abs(part.dy)+Math.abs(part.vx)+Math.abs(part.vy) < .1))
          part.dx = part.dy = part.vx = part.vy = 0
      }
      const float = coffee || reduced.matches ? 0 : Math.sin(time*1.42 + i*2) * size * .039
      const x = part.dx
      const y = part.dy + float
      const goal = reduced.matches ? 0 : part.hover || drag ? .22 : 0
      part.tilt += (goal - part.tilt) * Math.min(1,dt*9)
      part.turn = reduced.matches ? 0 : Math.max(0,part.turn - dt*1.32)
      const spin = part.turn > 0 ? tau * (1 - part.turn**3) : 0
      const parallax = reduced.matches ? 0 : coffee ? .05 : .16
      const yaw = spin + part.tilt + mouseX*parallax + clamp(x/size,-1,1)*.4
      const pitch = mouseY*parallax - clamp(y/size,-1,1)*.25
      const roll = coffee ? 0 : float/size + part.tilt*.28
      button.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)'
      if (!stage) button.querySelector('img')!.style.transform = 'perspective(500px) rotateY('+yaw+'rad) rotateZ('+roll+'rad)'
      if (drag || part.dx || part.dy || spin) moving = true
      return {x:part.x + x + leftInset, y:part.y + y + topInset, size:button.inert?0:size, yaw,pitch,roll}
    })
    stage?.draw(positions)
    if (moving || (!reduced.matches && stage)) schedule()
  }

  for (const part of parts) {
    const {button} = part
    const spin = () => {
      if (part.model === 'key') return openStrings()
      lastInput = performance.now()
      if (reduced.matches) {
        button.classList.toggle('turned')
        button.querySelector('img')!.style.rotate = button.classList.contains('turned') ? '15deg' : '0deg'
      } else part.turn = 1
      schedule()
    }
    button.addEventListener('pointerenter', () => part.hover = true)
    button.addEventListener('pointerleave', () => part.hover = false)
    button.addEventListener('pointerdown', e => {
      if (e.button !== 0 || part.drag) return
      lastInput = performance.now()
      button.setPointerCapture(e.pointerId)
      part.drag = {x:e.clientX-part.dx, y:e.clientY-part.dy, id:e.pointerId, moved:false}
      part.vx = part.vy = 0
      button.classList.add('dragging')
    })
    button.addEventListener('pointermove', e => {
      const drag = part.drag
      if (!drag || drag.id !== e.pointerId) return
      lastInput = performance.now()
      const dx = e.clientX-drag.x, dy = e.clientY-drag.y
      if (!drag.moved && Math.hypot(dx,dy) < 5) return
      drag.moved = true
      host.classList.add('played')
      const margin = part.size * .18
      part.dx = clamp(dx,-part.x-margin,host.offsetWidth-part.x-part.size+margin)
      part.dy = clamp(dy,-part.y-margin,host.offsetHeight-part.y-part.size+margin)
      schedule()
    })
    function release(event: PointerEvent) {
      if (!part.drag || part.drag.id !== event.pointerId) return
      lastInput = performance.now()
      if (!part.drag.moved && event.type === 'pointerup') spin()
      part.drag = null
      button.classList.remove('dragging')
      schedule()
    }
    button.addEventListener('pointerup', release)
    button.addEventListener('lostpointercapture', release)
    button.addEventListener('click', e => { if (!e.detail) spin() })
  }
  window.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !visible || reduced.matches || covered()) return
    lastInput = performance.now()
    mouseX = event.clientX/innerWidth * 2 - 1
    mouseY = event.clientY/innerHeight * 2 - 1
  }, {passive:true})

  function showStatic() {
    parts.forEach(({button}) => button.classList.remove('live'))
    stage?.dispose()
    stage = null
  }
  async function enable3D() {
    if (stage || reduced.matches || covered()) return
    try {
      const {createStage} = await import('./models')
      if (reduced.matches || stage || !visible || covered()) return
      stage = createStage(host,parts.map(p => p.model))
      if (!stage) return
      stage.canvas.addEventListener('webglcontextlost',showStatic,{once:true})
      resize()
      parts.forEach(({button}) => button.classList.add('live'))
    } catch { showStatic() }
  }
  function resume() {
    if (visible && !covered()) { void enable3D(); schedule() }
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    resume()
  }).observe(host)
  document.addEventListener('studiochange',resume)
  new ResizeObserver(resize).observe(host)
  document.addEventListener('visibilitychange',schedule)
  reduced.addEventListener('change',() => {
    if (reduced.matches) showStatic()
    else void enable3D()
    schedule()
  })
}
