import { drawEye } from './portrait'
import { ease } from './choreography'

// Left/right socket centers and rig scale in the three original illustrations.
const artwork = {
  room:     { left:[946,344], right:[1027,318], scale:.645 },
  tablet:   { left:[713,844], right:[774,825], scale:.49 },
  portrait: { left:[457,982], right:[531,959], scale:.60 },
}

export function animateBedtimeEyes(room: HTMLDialogElement, photo: HTMLImageElement) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const eyes = document.createElement('canvas')
  const ctx = eyes.getContext('2d')
  eyes.ariaHidden = 'true'
  eyes.width = 320
  eyes.height = 190
  eyes.style.position = 'absolute'

  let frame = 0, timer = 0, blinkAt = 0, time = 0
  let x = .4, y = -.12, toX = x, toY = y
  let art = artwork.room
  let subject: HTMLElement | null = null

  function stop() {
    clearTimeout(timer)
    cancelAnimationFrame(frame)
    frame = timer = 0
    eyes.remove()
  }
  function follow(px: number, py: number) {
    const box = eyes.getBoundingClientRect()
    const dx = px - box.left - box.width/2
    const dy = py - box.top - box.height/2
    const distance = Math.hypot(dx,dy,box.width*1.5)
    toX = dx/distance
    toY = dy/distance
    schedule()
  }
  function at(target: HTMLElement | null) {
    subject = target
    if (target) {
      const box = target.getBoundingClientRect()
      follow(box.left+box.width/2, box.top+box.height/2)
    } else {
      toX = .4
      toY = -.12
      schedule()
    }
  }
  function schedule() {
    if (!frame && eyes.isConnected) frame = requestAnimationFrame(paint)
  }
  function paint(now: number) {
    frame = 0
    if (!ctx) return
    const speed = 1 - Math.exp(-Math.min(now-time,44)/62)
    x += (toX-x)*speed
    y += (toY-y)*speed
    time = now
    const t = now-blinkAt
    const blink = ease(0,85,t) - ease(127,260,t)
    ctx.clearRect(0,0,eyes.width,eyes.height)
    for (const [i,[cx,cy]] of [art.left,art.right].entries()) {
      drawEye(ctx, {
        x:2*(cx-art.left[0]+38), y:2*(cy-art.right[1]+36),
        w:i ? 35 : 32, h:i ? 32 : 28, iris:i ? 24.5 : 21.5,
        tilt:i ? -.09 : .11, angle:-.293,
        light:i ? '#f39452' : '#ffb270', shade:i ? '#ac461a' : '#c15b28',
      },x,y,blink,art.scale*2)
    }
    if (t >= 260) blinkAt = now + 2800 + Math.random()*2600
    if (Math.abs(x-toX) + Math.abs(y-toY) > .002 || now >= blinkAt) schedule()
    else {
      clearTimeout(timer)
      timer = window.setTimeout(schedule, blinkAt-now+1)
    }
  }

  function start() {
    stop()
    if (!room.open || !ctx || !photo.naturalWidth || reduced.matches || document.hidden) return
    const scene = photo.currentSrc.includes('portrait') ? 'portrait' :
      photo.currentSrc.includes('tablet') ? 'tablet' : 'room'
    art = artwork[scene]
    eyes.dataset.scene = scene
    ctx.clearRect(0,0,eyes.width,eyes.height)
    const w = photo.naturalWidth, h = photo.naturalHeight
    Object.assign(eyes.style, {
      left:(art.left[0]-38)*100/w+'%', top:(art.right[1]-36)*100/h+'%',
      width:16000/w+'%', height:9500/h+'%',
    })
    photo.parentElement!.after(eyes)
    time = performance.now()
    blinkAt = time+2300
    at(subject)
  }
  room.addEventListener('pointermove', event => {
    if (eyes.isConnected && !subject && event.pointerType === 'mouse') follow(event.clientX,event.clientY)
  })
  room.addEventListener('pointerleave', () => at(subject))
  photo.addEventListener('load',start)
  document.addEventListener('visibilitychange',start)
  reduced.addEventListener('change',start)
  return { start, stop, at }
}
