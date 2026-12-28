import artwork from './juan-oclock.svg?raw'
import { animateFavicon } from './favicon'

export function animateLogo(brand: HTMLAnchorElement, footerIcon: HTMLImageElement) {
  // Keeping the artwork self-contained also makes the SVG usable on its own.
  const mark = new DOMParser().parseFromString(artwork, 'image/svg+xml').documentElement
  const footerMark = mark.cloneNode(true) as SVGElement
  // Share the gradients and animations without duplicating IDs in the document.
  footerMark.querySelectorAll('style, defs').forEach(node => node.remove())
  brand.querySelector('img')!.replaceWith(mark)
  footerIcon.replaceWith(footerMark)
  animateFavicon(mark)

  function replay() {
    // Only restart during the short rest after the wink.
    const tracks = [mark, footerMark].flatMap(icon => icon.getAnimations({subtree: true}))
    const progress = tracks[0]?.effect?.getComputedTiming().progress ?? 0
    if (progress > .87) {
      tracks.forEach(track => { track.currentTime = 0 })
    }
  }

  brand.addEventListener('pointerenter', replay)
  brand.addEventListener('focus', replay)
  brand.addEventListener('click', replay)
  footerMark.addEventListener('pointerenter', replay)
}
