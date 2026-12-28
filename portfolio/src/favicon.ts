import frames from './clock-frames.png'

// Small PNGs work in tab bars that only show the first frame of an SVG.
// The strip follows juan-oclock.svg, with thicker hands and four hour marks.
export function animateFavicon(mark: Element) {
  if (window.top !== window) return
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const sheet = new Image()
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const fallbacks = Array.from(document.head.querySelectorAll('link[rel="icon"]'))
  const icon = document.createElement('link')
  icon.rel = 'icon'
  icon.type = 'image/png'
  icon.sizes.add('any')
  const cache: string[] = []
  let timer = 0

  function stop() {
    clearTimeout(timer)
    if (icon.isConnected) icon.replaceWith(...fallbacks)
  }

  const start = () => {
    clearTimeout(timer)
    if (motion.matches) return stop()
    if (!sheet.src) {
      sheet.src = frames
      return
    }
    const size = sheet.naturalHeight
    const track = mark.querySelector('.dial')?.getAnimations()[0]
    const duration = Number(track?.effect?.getComputedTiming().duration)
    if (!size || !track || !(duration > 0)) return stop()
    const count = sheet.naturalWidth / size
    const origin = performance.now() - Number(track.currentTime)

    const update = () => {
      // A hidden page may not receive the media query change event until it paints.
      if (document.hidden && motion.matches) return stop()
      // CSS animation time can freeze in a background tab. Sample elapsed
      // time there so throttled timers skip directly to the current frame.
      const elapsed = document.hidden ? performance.now() - origin : Number(track.currentTime)
      const position = elapsed / duration * count
      const index = Math.round(position) % count
      if (!cache[index]) {
        ctx.clearRect(0, 0, size, size)
        ctx.drawImage(sheet, index * size, 0, size, size, 0, 0, size, size)
        cache[index] = canvas.toDataURL()
      }
      if (icon.href !== cache[index]) icon.href = cache[index]
      timer = window.setTimeout(update, document.hidden ? 250 : duration / count)
    }
    update()
    if (!icon.isConnected) {
      document.head.append(icon)
      fallbacks.forEach(link => link.remove())
    }
  }

  sheet.onload = () => {
    canvas.width = canvas.height = sheet.naturalHeight
    start()
  }
  motion.addEventListener('change', start)
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden || icon.isConnected) start()
  })
  window.addEventListener('pagehide', stop)
  window.addEventListener('pageshow', event => { if (event.persisted) start() })
  start()
}
