import type { Stamp } from './passport-progress'

export const names = {
  owl: 'Night Owl', puppet: 'Puppet Master', coffee: 'Butterfingers',
  cool: 'Cool Juan', time: 'Time Traveler',
}

export const booklet = `<svg class="icon" viewBox="0 0 28 28" aria-hidden="true" stroke-width="1.8">
  <path d="M5 6Q5 3 8 3H21Q23 3 23 5V23Q23 25 21 25H8Q5 25 5 22ZM5 6H8"/>
  <circle cx="14" cy="12" r="5.4"/><path d="M9 12H19M14 7Q10 12 14 17Q18 12 14 7M11 21H17"/>
</svg>`

// Each impression is self-contained so the printed card can use the same dies.
const dies = {
  owl: ['#4949a0', '<circle cx="40" cy="40" r="36"/>', `
    <path d="M39 20A21 21 0 1 0 60 45Q38 51 39 20Z" fill="currentColor"/>
    <path d="M52 19Q52 28 44 28Q52 28 52 37Q52 28 60 28Q52 28 52 19Z" fill="currentColor"/>`],
  puppet: ['#cf3d10', '<rect x="7" y="7" width="66" height="66" rx="13"/>', `
    <path d="M20 27L59 20M31 18L48 31M23 27V47M55 22V43M40 26V53"/>
    <circle cx="23" cy="51" r="4"/><circle cx="55" cy="47" r="4"/><circle cx="40" cy="57" r="4"/>`],
  coffee: ['#934222','<path d="M40 3L72 21V59L40 77L8 59V21Z"/>',`
    <g transform="rotate(24 40 40)"><path d="M22 32H51V49Q51 58 43 58H30Q22 58 22 49ZM51 35Q69 34 59 46L52 48M31 25Q27 22 30 19M40 25Q36 22 39 19"/>
    <path d="M30 44Q36 52 43 44M31 39V40M42 39V40" stroke-width="3"/></g><path d="M60 28L63 32M56 32V34"/>`],
  cool: ['#067463','<rect x="3" y="10" width="74" height="60" rx="28"/>',`
    <path d="M11 31Q23 27 39 32Q54 27 69 31L64 43Q55 53 46 44L40 36L34 44Q22 54 16 43Z" fill="currentColor"/>
    <path stroke="#fff4d5" stroke-width="2.7" d="M20 37L23 34M24 41L30 35M48 37L51 34M52 41L58 35"/>
    <path d="M33 54Q40 60 47 54"/>`],
  time: ['#2365a5','<circle cx="40" cy="40" r="36"/>',`
    <circle cx="40" cy="40" r="22"/><path d="M40 24V40L46 30M31 45Q40 56 49 45"/>
    <path d="M10 36H16M10 44H16M64 36H70M64 44H70"/>`],
}

export function impression(id: Stamp, printed = true) {
  const [color, rim, design] = dies[id]
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" color="${printed ? color : '#777362'}" aria-hidden="true"
    fill="none" stroke="currentColor" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round">
    <g stroke-width="3.2" ${printed ? '' : 'stroke-dasharray="2 6"'}>${rim}</g>
    ${printed ? '<g transform="translate(5 5) scale(.875)" stroke-width="1.4">' + rim + '</g>' : ''}
    ${design}</svg>`
}
