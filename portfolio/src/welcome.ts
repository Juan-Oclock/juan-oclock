import './welcome.css'
import { el } from './choreography'
import { arrival } from './journey'

export function welcomeBack(complete: boolean) {
  const scene = el('.scene')
  const portrait = el('.portrait')
  const picture = el<HTMLImageElement>('.portrait img')
  const code = el<HTMLButtonElement>('.code .toy')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const hello = el('.intro .hello')
  const replay = document.createElement('button')
  replay.type = 'button'
  replay.title = 'Replay Juan’s greeting'
  replay.className = 'welcome-replay'
  replay.innerHTML = 'Oh, you again.<span class="sr-only"> Replay Juan’s greeting</span>'
  hello.firstChild!.replaceWith(replay)

  // Keep the original About puzzle intact. Both pairs use the same artwork.
  if (complete) {
    const shades = el('.shades svg').cloneNode(true) as SVGElement
    shades.setAttribute('class','welcome-shades')
    portrait.append(shades)
    picture.alt = 'Juan in orange headphones and sunglasses, working on his laptop.'
  }

  const note = document.createElement('div')
  note.className = 'welcome-note handwriting'
  note.setAttribute('aria-hidden','true')
  note.hidden = true
  note.innerHTML = `<svg viewBox="0 0 240 144" preserveAspectRatio="none" aria-hidden="true">
    <path d="M116 5C47 4 5 26 5 69C5 116 62 132 124 130Q159 130 179 121Q202 139 229 138Q212 126 210 106Q236 88 234 62C232 24 183 6 116 5Z"/>
  </svg><span>I kept your<br>coffee warm.</span>`
  scene.append(note)
  const announce = document.createElement('span')
  announce.className = 'sr-only'
  announce.setAttribute('role','status')
  hello.after(announce)

  let animation: ReturnType<typeof import('./welcome-wave').prepareWave> | undefined
  let generation = 0, timeout = 0, raf = 0
  let busy = false
  function restorePortrait() {
    if (!portrait.classList.contains('waving')) return
    portrait.classList.remove('waving')
    portrait.querySelector('.wave-art')?.remove()
    portrait.dispatchEvent(new Event('portraitchange'))
  }
  function dismiss() {
    if (!busy) return
    busy = false
    generation++
    clearTimeout(timeout)
    cancelAnimationFrame(raf)
    restorePortrait()
    scene.classList.remove('greeting')
    note.hidden = true
    code.inert = false
    announce.textContent = ''
  }
  function speaking() {
    if (code.matches(':focus,.dragging')) return dismiss()
    scene.classList.add('greeting')
    code.inert = true
    note.hidden = false
    announce.textContent = 'I kept your coffee warm.'
    timeout = window.setTimeout(dismiss, 6600)
  }
  function blocked() {
    return document.hidden || document.querySelector('dialog[open]') ||
      portrait.classList.contains('departing') || document.body.classList.contains('in-motion')
  }
  async function greet() {
    dismiss()
    if (blocked()) return
    busy = true
    const run = generation
    if (reduced.matches) return speaking()
    try {
      animation ??= import('./welcome-wave').then(m=>m.prepareWave(picture,complete))
      const wave = await animation
      if (run !== generation) return
      if (blocked()) return dismiss()
      portrait.classList.add('waving')
      portrait.dispatchEvent(new Event('portraitchange'))
      portrait.append(wave.canvas)
      const start = performance.now()
      function tick(now:number) {
        if (blocked()) return dismiss()
        const time = (now-start)/1000
        if (time >= .74 && note.hidden) speaking()
        if (!busy) return
        if (time >= wave.duration) return restorePortrait()
        wave.draw(time)
        raf = requestAnimationFrame(tick)
      }
      tick(start)
    } catch {
      animation = undefined
      if (run === generation) {
        restorePortrait()
        speaking()
      }
    }
  }
  replay.onclick = greet
  document.addEventListener('studiochange',dismiss)
  document.addEventListener('visibilitychange',dismiss)
  window.addEventListener('pagehide',dismiss)
  window.addEventListener('scroll',dismiss,{passive:true})
  reduced.addEventListener('change',dismiss)
  el('.watch-story').addEventListener('click',dismiss)
  window.addEventListener('keydown',e=>{if(e.key==='Escape')dismiss()})

  // Project arrivals and deep links have their own choreography.
  if (arrival || (location.hash && location.hash !== '#top') ||
      performance.getEntriesByType('navigation').some(e=>(e as PerformanceNavigationTiming).type==='back_forward')) return
  let inView = false
  function onVisible() {
    if (!inView || document.hidden) return
    observer.disconnect()
    document.removeEventListener('visibilitychange',onVisible)
    if (scrollY < 8 && !busy) void greet()
  }
  const observer = new IntersectionObserver(([entry])=>{
    inView = entry.intersectionRatio >= .12
    onVisible()
  },{threshold:.12})
  document.addEventListener('visibilitychange',onVisible)
  observer.observe(portrait)
}
