import artwork from './juan-oclock.svg?raw'

export function animateLogo(brand: HTMLAnchorElement) {
  // Keeping the artwork self-contained also makes the SVG usable on its own.
  const mark = new DOMParser().parseFromString(artwork, 'image/svg+xml').documentElement
  brand.querySelector('img')!.replaceWith(mark)

  function replay() {
    // Only restart during the short rest after the wink.
    const tracks = mark.getAnimations({subtree: true})
    const progress = tracks[0]?.effect?.getComputedTiming().progress ?? 0
    if (progress > .87) {
      tracks.forEach(track => { track.currentTime = 0 })
    }
  }

  brand.addEventListener('pointerenter', replay)
  brand.addEventListener('focus', replay)
  brand.addEventListener('click', replay)
}
