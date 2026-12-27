import { animateLogo } from './logo'

const header = document.querySelector('.header')!
const menu = document.querySelector<HTMLButtonElement>('.menu')!
const nav = document.querySelector('nav')!
const navLinks = Array.from(nav.querySelectorAll('a'))
const sections = [...navLinks, document.querySelector<HTMLAnchorElement>('.talk')!]
  .filter(link => link.pathname === location.pathname)
  .map(link => document.getElementById(link.hash.slice(1))!)

function setMenu(open: boolean) {
  nav.classList.toggle('open', open)
  menu.setAttribute('aria-expanded', String(open))
  menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation')
}
menu.addEventListener('click', event => {
  const opening = !nav.classList.contains('open')
  setMenu(opening)
  if (opening && !event.detail) navLinks[0].focus()
})
document.addEventListener('click', (event) => {
  if (!menu.contains(event.target as Node)) setMenu(false)
})
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false)
    menu.focus()
  }
})
header.addEventListener('focusout', (event) => {
  if (!header.contains((event as FocusEvent).relatedTarget as Node)) setMenu(false)
})
matchMedia('(max-width: 760px)').addEventListener('change', () => setMenu(false))

let previous = -1
function onScroll() {
  header.classList.toggle('raised', scrollY > 8)
  if (!sections.length) return
  const current = sections.reduce((active, section, i) =>
    section.getBoundingClientRect().top <= innerHeight * .34 ? i : active, 0)
  if (current === previous) return
  previous = current
  navLinks.forEach((link, i) => {
    if (i === current) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  })
}
addEventListener('scroll', onScroll, {passive:true})
addEventListener('resize', onScroll)
onScroll()
if (location.hash === '#portfolio') location.replace('#projects')

const theme = document.querySelector<HTMLButtonElement>('.theme')!
const root = document.documentElement
function updateTheme() {
  const dark = root.dataset.theme === 'dark'
  document.querySelector('meta[name="theme-color"]')!.setAttribute('content', dark ? '#1a1a19' : '#f9f9f6')
  theme.title = dark ? 'Use light theme' : 'Use dark theme'
  theme.setAttribute('aria-label', theme.title)
}
theme.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
  try { localStorage.setItem('juan-theme', root.dataset.theme) } catch { /* Private browsing */ }
  updateTheme()
})
updateTheme()

document.querySelector('.year')!.textContent = String(new Date().getFullYear())
animateLogo(document.querySelector('.brand')!, document.querySelector('.footer img')!)
