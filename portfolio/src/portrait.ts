import { drawHands } from './typing'

// All positions are in the original illustration's 1254-unit coordinate space.
// Only two small areas need to be redrawn, even on high density screens.
function layer(parent: HTMLElement, x: number, y: number, width: number, height: number) {
  const canvas = document.createElement('canvas')
  const percent = (n: number) => 100 * n / 1254 + '%'
  Object.assign(canvas.style, {
    position: 'absolute', left: percent(x), top: percent(y),
    width: percent(width), height: percent(height),
  })
  canvas.setAttribute('aria-hidden', 'true')
  // Supersample the curves, then resolve to screen pixels to avoid shimmer.
  const buffer = document.createElement('canvas')
  buffer.width = width * 2
  buffer.height = height * 2
  const context = buffer.getContext('2d')!
  const screen = canvas.getContext('2d')!
  context.scale(2, 2)
  context.translate(-x, -y)
  parent.append(canvas)
  function resize() {
    const size = parent.getBoundingClientRect().width * devicePixelRatio / 1254
    canvas.width = Math.ceil(width * Math.min(2, size))
    canvas.height = Math.ceil(height * Math.min(2, size))
    screen.imageSmoothingQuality = 'high'
    screen.globalCompositeOperation = 'copy'
  }
  resize()
  return {
    context, resize,
    show() { screen.drawImage(buffer, 0, 0, canvas.width, canvas.height) },
    clear() { context.clearRect(x, y, width, height) },
    remove() { canvas.remove() },
  }
}

type Ctx = CanvasRenderingContext2D
const tau = 2 * Math.PI
const clamp = (v: number) => Math.max(0, Math.min(1, v))
function ease(v: number) {
  const t = clamp(v)
  return t * t * (3 - 2 * t)
}

function oval(c: Ctx, x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient) {
  c.beginPath()
  c.ellipse(x,y,rx,ry,0,0,tau)
  c.fillStyle = fill
  c.fill()
}

const sockets = [
  { x:536, y:362, angle:-.285, w:31, h:29, iris:20.5, tilt:.11, light:'#f4b17a', shade:'#cd7546' },
  { x:666, y:324, angle:-.285, w:36, h:32, iris:24, tilt:-.09, light:'#efa56b', shade:'#bc6537' },
]

export function drawEye(c: Ctx, eye: typeof sockets[number], gazeX: number, gazeY: number, closed: number, scale = 1) {
  const { x, y, angle, w, h, iris, tilt } = eye
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  c.scale(scale,scale)
  c.transform(1, tilt, 0, 1, 0, 0)

  // The socket remains fixed while the lids travel along the globe.
  const skin = c.createLinearGradient(-w*.45,-h,w*.36,h)
  skin.addColorStop(0,eye.shade)
  skin.addColorStop(.55,eye.light)
  skin.addColorStop(1,eye.light)
  const socket = new Path2D()
  socket.moveTo(-w,-4)
  socket.bezierCurveTo(-w,-h*1.34,w,-h*1.37,w,-4)
  socket.bezierCurveTo(w+2,h*.72,w*.56,h+1,0,h+1)
  socket.bezierCurveTo(-w*.72,h+1,-w-2,h*.58,-w,-4)
  c.fillStyle = skin
  c.fill(socket)
  c.globalAlpha = .35
  c.lineWidth = 8
  c.strokeStyle = skin
  c.stroke(socket)
  c.globalAlpha = 1
  c.lineWidth = 3
  c.strokeStyle = skin
  c.stroke(socket)

  const corner = -4 + closed * 8
  const top = (1-closed)*(-h*1.19) + closed*h*.65
  const lower = (1-closed)*(h*1.43) + closed*h*.65
  const aperture = new Path2D()
  aperture.moveTo(-w,corner)
  aperture.bezierCurveTo(-w*.89,top,w*.89,top,w,corner)
  aperture.bezierCurveTo(w,lower,-w,lower,-w,corner)
  c.save()
  c.clip(aperture)
  const sclera = c.createLinearGradient(0,-h,0,h)
  sclera.addColorStop(0,'#a34e25')
  sclera.addColorStop(.41,'#f4b47a')
  sclera.addColorStop(1,'#d98752')
  oval(c,0,0,w*1.2,h*1.2,sclera)

  // Project a turning iris onto the tilted face. It foreshortens at the edges.
  const u = gazeX * Math.cos(angle) + gazeY * Math.sin(angle)
  const v = gazeY * Math.cos(angle) - gazeX * Math.sin(angle)
  const yaw = .53*u + .055
  const pitch = v*.36
  const px = w*.78*Math.sin(yaw)
  const py = h*.85*Math.sin(pitch)
  c.translate(px,py)
  c.scale(Math.cos(yaw*.85),Math.cos(pitch))
  const irisFill = c.createRadialGradient(3,9,1,0,0,h*.95)
  irisFill.addColorStop(0,'#291911')
  irisFill.addColorStop(.6,'#17110f')
  irisFill.addColorStop(.9,'#100b0a')
  irisFill.addColorStop(1,'#090403')
  c.shadowColor = '#70340fd9'
  c.shadowOffsetY = 2
  c.shadowBlur = 4
  oval(c,0,0,iris,h*.91,irisFill)
  c.shadowBlur = c.shadowOffsetY = 0
  const gloss = c.createRadialGradient(-7,-h*.58,1,-6,-h*.6,iris*.69)
  gloss.addColorStop(0,'#ffffff31')
  gloss.addColorStop(1,'#ffffff00')
  oval(c,0,0,iris,h*.91,gloss)
  oval(c,6-px*.26,-h*.48-py*.27,iris*.246,iris*.246,'#fffdf9')
  c.restore()

  const lash = new Path2D()
  lash.moveTo(-w-1,corner)
  lash.bezierCurveTo(-w*.9,top-8,w*.9,top-5,w+1,corner)
  lash.bezierCurveTo(w*.88,top+1,-w*.86,top+1,-w-1,corner)
  c.fillStyle = '#190e0a'
  c.shadowColor = '#752f1390'
  c.shadowBlur = 5
  c.fill(lash)
  c.restore()
}

// Both rigs share the same eyes, including the lids and specular highlights.
export function expression(c:Ctx, gaze:number, down:number, blink:number, wink:number, scale=1){
  drawEye(c,sockets[0],gaze,down,blink,scale)
  drawEye(c,sockets[1],gaze,down,Math.max(blink,wink),scale)
}

export function animatePortrait(parent: HTMLElement) {
  const picture = parent.querySelector('img')!
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let visible = false
  let frame = 0
  let eyes: ReturnType<typeof layer> | undefined
  let hands: ReturnType<typeof layer> | undefined
  let elapsed = 0, last = 0, blinkAt = 2.65
  let repaint = true, lastBlink = -1
  let x = .55, y = -.12
  let pointer: {x:number; y:number; touch:boolean; time:number} | null = null
  let bounds = parent.getBoundingClientRect()
  const measure = () => { bounds = parent.getBoundingClientRect() }
  function follow(event: PointerEvent) {
    if (!visible || motion.matches) return
    pointer = {x:event.clientX, y:event.clientY, touch:event.pointerType === 'touch', time:elapsed}
  }
  function reset() { pointer = null }
  function tick(now: number) {
    frame = requestAnimationFrame(tick)
    const dt = Math.min((now-last)/1000,.05)
    if (dt < 1/65 || !eyes || !hands) return
    last = now
    elapsed += dt
    const blinkTime = elapsed - blinkAt
    const blink = ease(blinkTime/.078) - ease((blinkTime-.118)/.122)
    if (blinkTime > .28) blinkAt = elapsed + 2.6 + Math.random()*3.1

    // Glance at the laptop between bursts. A parked mouse still holds his attention.
    const glance = ease((elapsed%6.4-2.3)/.26)-ease((elapsed%6.4-4.6)/.27)
    let targetX = .6 - glance*1.25, targetY = -.08 + glance*1.03
    if (pointer && (!pointer.touch || elapsed-pointer.time<1.6)) {
      const dx = pointer.x - (bounds.left + bounds.width*601/1254)
      const dy = pointer.y - (bounds.top + bounds.height*343/1254)
      const distance = Math.hypot(dx, dy, bounds.width*.24)
      targetX = dx/distance
      targetY = dy/distance
    }
    if (parent.classList.contains('departing')) { targetX = -.48; targetY = .97 }
    const speed = 1 - Math.exp(-dt * 17)
    if (repaint || blink !== lastBlink || Math.abs(targetX-x)+Math.abs(targetY-y) > .001) {
      x += (targetX-x)*speed
      y += (targetY-y)*speed
      eyes.clear()
      for (const socket of sockets) drawEye(eyes.context,socket,x,y,blink)
      eyes.show()
      lastBlink = blink
      repaint = false
    }
    hands.clear()
    drawHands(hands.context,elapsed)
    hands.show()
  }

  function sync() {
    if (motion.matches || document.hidden || !visible || !picture.naturalWidth || parent.classList.contains('waving') || document.querySelector('dialog[open]')) {
      cancelAnimationFrame(frame)
      frame = 0
      eyes?.remove()
      hands?.remove()
      eyes = hands = undefined
      reset()
    } else if (!frame) {
      measure()
      repaint = true
      eyes = layer(parent,485,277,236,132)
      hands = layer(parent,445,740,304,155)
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    sync()
  }).observe(parent)
  new ResizeObserver(() => {
    measure()
    eyes?.resize()
    hands?.resize()
    repaint = true
  }).observe(parent)
  parent.addEventListener('animationend',measure)
  parent.addEventListener('portraitchange',sync)
  window.addEventListener('scroll',measure,{passive:true})
  window.addEventListener('resize',measure)
  window.addEventListener('pointermove',follow,{passive:true})
  window.addEventListener('pointerdown',follow,{passive:true})
  document.documentElement.addEventListener('pointerleave',event => {
    if (event.pointerType !== 'touch') reset()
  })
  window.addEventListener('blur',reset)
  picture.addEventListener('load',sync)
  document.addEventListener('visibilitychange',sync)
  document.addEventListener('studiochange',sync)
  motion.addEventListener('change',sync)
}
