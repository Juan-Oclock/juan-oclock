import './bedtime.css'
import { animateBedtimeEyes } from './bedtime-eyes'

const stories = {
  caloriecue: {
    label: 'CalorieCue',
    title: 'Half a sandwich.',
    text: 'The camera sees a whole sandwich. It can’t tell I’m sharing. So I made it easy to log just my half.',
    path: '/projects/caloriecue',
  },
  taqvo: {
    label: 'Taqvo',
    title: 'Just a link.',
    text: 'I’m the one running. Why make you install an app? Beacon opens my live map in your browser.',
    path: '/projects/taqvo',
  },
  drawing: {
    label: 'My art director',
    title: 'The two of us.',
    text: 'I made a whole website to tell you who I am. Two stick figures would’ve done it.',
  },
  coffee: {
    label: 'The night shift',
    title: 'Still warm.',
    text: 'That’s how you know this is an illustration.',
  },
  clock: {
    label: '1:00 a.m.',
    title: 'Juan o’clock.',
    text: 'The house is quiet. I have time for exactly one more bug. I said that an hour ago.',
  },
}

type Story = keyof typeof stories

export function setupBedtime() {
  const room = document.querySelector<HTMLDialogElement>('.bedtime')!
  const invite = document.querySelector<HTMLButtonElement>('.bed-invite')!
  const dial = invite.querySelector<HTMLElement>('.bed-dial')!
  const wall = document.querySelector<HTMLButtonElement>('.bed-wall')!
  const photo = room.querySelector<HTMLImageElement>('.bed-photo')!
  const lamp = room.querySelector<HTMLButtonElement>('.lamp-spot')!
  const intro = room.querySelector<HTMLElement>('.bed-title')!
  const note = room.querySelector<HTMLElement>('.bed-note')!
  const title = note.querySelector('h2')!
  const link = note.querySelector('a')!
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const theme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!
  const look = animateBedtimeEyes(room, photo)
  let previousTheme = theme.content
  let selected: HTMLButtonElement | undefined
  let winding = 0

  // Reuse the header's actual clock and its shared gradient definitions.
  const clock = document.querySelector('.header .juan-clock')!.cloneNode(true) as SVGElement
  clock.querySelectorAll('defs,style').forEach(node => node.remove())
  dial.append(clock)
  room.querySelector('.brand')!.prepend(clock.cloneNode(true))
  link.append(document.querySelector('.talk .icon')!.cloneNode(true))

  function loadArt() {
    if (photo.hasAttribute('src')) return
    room.querySelectorAll('source').forEach(el => el.srcset = el.dataset.src!)
    photo.src = '/images/bedtime/room.webp'
  }
  const preloader = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      loadArt()
      preloader.disconnect()
    }
  }, { rootMargin: '200px' })
  preloader.observe(invite)
  invite.addEventListener('focus', loadArt)
  lamp.addEventListener('click', () => {
    const dim = room.classList.toggle('dim')
    lamp.setAttribute('aria-pressed', String(!dim))
  })

  function clearNote(refocus = false) {
    selected?.setAttribute('aria-expanded', 'false')
    if (refocus) selected?.focus({preventScroll:true})
    selected = undefined
    note.hidden = true
    intro.hidden = false
    look.at(null)
  }
  function read(spot: HTMLButtonElement) {
    if (spot === selected) return clearNote(true)
    clearNote()
    selected = spot
    const story = stories[spot.dataset.note as Story]
    spot.setAttribute('aria-expanded', 'true')
    note.querySelector('.handwriting')!.textContent = story.label
    title.textContent = story.title
    note.querySelector('p')!.textContent = story.text
    link.hidden = !('path' in story)
    if ('path' in story) {
      const demo = import.meta.env.DEV && new URLSearchParams(location.search).has('demo')
      link.href = story.path + (demo ? '?demo' : '')
      link.querySelector('span')!.textContent = 'Try ' + story.label
    }
    intro.hidden = true
    note.hidden = false
    title.focus({preventScroll:true})
    look.at(spot)
  }
  for (const spot of room.querySelectorAll<HTMLButtonElement>('[data-note]')) {
    spot.addEventListener('click', () => read(spot))
  }
  note.querySelector('button')!.addEventListener('click', () => clearNote(true))

  // The optional room has a shareable fragment. Native Back also returns the
  // visitor to the exact place in the About section where they set the clock.
  function sync() {
    const open = location.hash === '#bedtime'
    if (open === room.open) return
    if (open) {
      loadArt()
      previousTheme = theme.content
      theme.content = '#1a1016'
      room.classList.remove('dim')
      lamp.setAttribute('aria-pressed','true')
      room.showModal()
      look.start()
    } else {
      theme.content = previousTheme
      look.stop()
      clearNote()
      room.close()
      dial.style.removeProperty('--angle')
      invite.classList.remove('winding')
    }
    document.dispatchEvent(new Event('bedtimechange'))
  }
  function leave() {
    if (history.state?.fromDesk) history.back()
    else {
      history.replaceState(history.state, '', location.pathname + location.search)
      sync()
    }
  }
  function enter() {
    if (winding || room.open) return
    loadArt()
    invite.classList.add('winding')
    dial.style.setProperty('--angle', '30deg')
    winding = window.setTimeout(() => {
      winding = 0
      history.pushState({fromDesk:true}, '', '#bedtime')
      sync()
    }, reduced.matches ? 0 : 460)
  }

  // A tap or keyboard activation sets the hour automatically. Dragging the
  // orange clock moves its hour hand before it springs to one on release.
  function turn(event: PointerEvent) {
    if (!dial.hasPointerCapture(event.pointerId)) return
    const box = dial.getBoundingClientRect()
    const angle = Math.atan2(event.clientX-box.left-box.width/2, box.top+box.height/2-event.clientY)
    dial.style.setProperty('--angle', angle * 180 / Math.PI + 'deg')
  }
  dial.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !e.isPrimary || winding) return
    dial.setPointerCapture(e.pointerId)
    turn(e)
  })
  dial.addEventListener('pointermove', turn)
  dial.addEventListener('pointerup', e => { if (dial.hasPointerCapture(e.pointerId)) enter() })
  dial.addEventListener('pointercancel', () => dial.style.removeProperty('--angle'))
  invite.addEventListener('click', enter)
  wall.addEventListener('click', enter)
  room.querySelector('.bed-exit')!.addEventListener('click', leave)
  room.addEventListener('cancel', event => {
    event.preventDefault()
    if (selected) clearNote(true)
    else leave()
  })
  window.addEventListener('hashchange', sync)
  window.addEventListener('pageshow', sync)
  sync()
}
