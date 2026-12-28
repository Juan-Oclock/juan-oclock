import './passport.css'
import markup from './layout/passport.html?raw'
import { el } from './choreography'
import { booklet, impression, names } from './passport-art'
import { rooms, earned, stamps, readProgress, passportKey as key, walkthrough, welcomeState, type Discovery, type Room, type Stamp } from './passport-progress'

const clues = {
  owl: 'Visit Built After Bedtime.',
  puppet: 'Move my wrist or knee on the rig.',
  coffee: 'Give the dot a tiny flick into my mug.',
  cool: 'Catch three in a row for the shades.',
  time: 'Visit all three rooms.',
}
const exits = { bedtime: 'fromDesk', strings: 'fromStrings', throw: 'fromThrow' }
type View = 'index' | 'finale' | 'collect'

export function setupPassport() {
  document.body.insertAdjacentHTML('beforeend', markup)
  const book = el<HTMLDialogElement>('.passport')
  const clock = el('.header .juan-clock').cloneNode(true) as SVGElement
  clock.querySelectorAll('defs,style').forEach(n => n.remove())
  el('.passport .brand').prepend(clock)
  const trigger = document.createElement('button')
  trigger.className = 'pp-open'
  trigger.setAttribute('aria-haspopup','dialog')
  trigger.innerHTML = booklet + '<span></span>'
  el('.actions').prepend(trigger)
  const footer = document.createElement('button')
  footer.className = 'pp-footer'
  footer.setAttribute('aria-haspopup','dialog')
  el('.footer a').before(footer)
  const menuEntry = document.createElement('button')
  menuEntry.className = 'pp-menu'
  menuEntry.setAttribute('aria-haspopup','dialog')
  el('.nav').append(menuEntry)
  const close = el('.pp-close')
  const back = close.innerHTML
  const form = el('.contact-form')
  const home = document.createComment('Contact form')
  form.before(home)
  const note = document.createElement('div')
  note.className = 'pp-note'
  note.setAttribute('role','status')
  const storage = el('.pp-storage')
  const demo = import.meta.env.DEV && new URLSearchParams(location.search).get('demo')
  const sample = walkthrough(demo)
  let shortcut: View = demo === 'finale' ? 'finale' : demo === 'card' ? 'collect' : 'index'
  let saved: Storage | undefined
  let seen: Discovery[] = []
  let serial = String(Math.floor(100000 + Math.random()*900000))
  if (sample) seen = sample
  else {
    try {
      saved = demo === 'trial' ? sessionStorage : localStorage
      seen = readProgress(saved.getItem(key))
      const id = saved.getItem(key+'-id')
      if (id && /^\d{6}$/.test(id)) serial = id
    } catch { saved = undefined }
  }
  function save() {
    if (!saved) return
    try {
      saved.setItem(key, JSON.stringify(seen))
      saved.setItem(key+'-id',serial)
    } catch { saved = undefined }
  }
  let collected = earned(seen)
  let view: View = 'index'
  let pending = false
  let timer = 0
  let stop: (()=>void) | undefined
  let card: Promise<void> | undefined
  const rows = stamps.map(id => {
    const row = document.createElement('button')
    row.className = 'pp-row'
    row.innerHTML = '<span class="pp-die"></span><span><b>'+names[id]+'</b><small></small></span><svg class="icon" aria-hidden="true"><use href="#diagonal"/></svg>'
    row.onclick = () => visit(id)
    el('.pp-list').append(row)
    return row
  })
  function draw() {
    const total = collected.length
    const count = total + '/5'
    trigger.title = 'Juan Oclock Passport · ' + count
    trigger.setAttribute('aria-label', 'Open passport, ' + total + ' of 5 stamps')
    trigger.querySelector('span')!.textContent = total ? String(total) : ''
    footer.textContent = 'Passport · ' + count
    menuEntry.textContent = footer.textContent
    el('.pp-number').textContent = 'JO ' + serial
    el('.pp-count strong').textContent = total + ' / 5'
    el('.pp-rewards').hidden = total < stamps.length
    el('.pp-hint').textContent = total === 5 ? 'You found every last Juan!' : 'Get all five. I’ll make you a card.'
    storage.textContent = sample ? 'Local preview · Your saved stamps are unchanged.' : saved && demo !== 'trial' ? 'Stamps saved on this device.' : 'Progress for this session only.'
    rows.forEach((row,i) => {
      const id = stamps[i], done = collected.includes(id)
      row.classList.toggle('stamped',done)
      row.querySelector('.pp-die')!.innerHTML = impression(id,done)
      const hint = id === 'time' ? clues[id] + ' ('+rooms.filter(r=>seen.includes(r)).length+'/3)' : clues[id]
      row.querySelector('small')!.textContent = hint
      row.setAttribute('aria-label', names[id]+(done ? ' collected. Revisit. ' : '. ')+hint)
    })
  }
  function announce(ids: Stamp[]) {
    clearTimeout(timer)
    const host = document.querySelector('dialog[open]') ?? document.body
    host.append(note)
    note.innerHTML = impression(ids[0])+'<span><small>Passport · '+collected.length+'/5</small><b>'+
      ids.map(id=>names[id]).join(' + ')+'</b></span>'
    if (pending) note.querySelector('small')!.textContent = '5/5 · Finale on exit'
    timer = window.setTimeout(()=>note.remove(), 3100)
  }
  function record(item: Discovery) {
    if (seen.includes(item)) return
    seen.push(item)
    const previous = collected
    collected = earned(seen)
    save()
    draw()
    const added = collected.filter(id=>!previous.includes(id))
    if (!added.length) return
    pending = collected.length === stamps.length
    announce(added)
    if (pending && !document.querySelector('dialog[open]')) {
      note.querySelector('small')!.textContent = '5/5 · Passport complete'
      window.setTimeout(finish, 2200)
    }
  }
  function finish() {
    if (!pending || document.querySelector('dialog[open]')) return
    enter()
  }
  function visit(id: Stamp) {
    const room = id === 'owl' ? 'bedtime' : id === 'puppet' ? 'strings'
      : id === 'time' ? rooms.find(r=>!seen.includes(r)) ?? 'bedtime' : 'throw'
    history.pushState({[exits[room]]:true}, '', '#'+room)
    sync()
    window.dispatchEvent(new HashChangeEvent('hashchange'))
  }
  function show(next: View) {
    stop?.()
    stop = undefined
    if (form.parentElement === el('.pp-contact')) home.after(form)
    view = next
    close.innerHTML = view === 'index' ? back : '← Passport'
    for (const section of book.querySelectorAll<HTMLElement>('.pp-content')) {
      section.hidden = !section.classList.contains('pp-'+view)
    }
    book.scrollTop = 0
    if (view === 'index') el('.pp-title').focus({preventScroll:true})
    if (view === 'finale') {
      el('.pp-contact').append(form)
      el('.pp-contact').hidden = true
      el('.pp-sign').hidden = true
      el('.pp-sign').classList.remove('turned')
      const flip = el<HTMLButtonElement>('.pp-flip')
      flip.textContent = 'Skip intro'
      flip.focus({preventScroll:true})
      let cancelled = false
      let skip = false
      flip.onclick = () => { skip = true }
      let cleanup: (()=>void) | undefined
      stop = () => { cancelled = true; cleanup?.() }
      void import('./passport-finale').then(async module => {
        const play = await module.prepare()
        if (!cancelled) cleanup = play(skip)
      }).catch(() => {
        if (!cancelled) {
          const sign = el('.pp-sign')
          sign.style.top = '50%'
          sign.children[0].setAttribute('aria-hidden','false')
          sign.children[1].setAttribute('aria-hidden','true')
          sign.hidden = false
          el('.pp-contact').hidden = false
          flip.textContent = 'Back to passport'
          flip.onclick = () => show('index')
        }
      })
    }
    if (view === 'collect') {
      el('.pp-status').textContent = ''
      el('.pp-custom h2').focus({preventScroll:true})
      card ??= import('./passport-card').then(m=>m.setupCard(serial)).catch(()=>{
        card = undefined
        el('.pp-status').textContent = 'Card unavailable. Reopen to try again.'
      })
    }
  }
  function sync() {
    const open = location.hash === '#passport'
    if (open === book.open) return
    note.remove()
    if (open) {
      save()
      draw()
      book.showModal()
      show(pending ? 'finale' : shortcut)
      shortcut = 'index'
      pending = false
    } else {
      stop?.()
      stop = undefined
      if (form.parentElement === el('.pp-contact')) home.after(form)
      book.close()
    }
    document.dispatchEvent(new Event('studiochange'))
  }
  function enter() {
    if (book.open) return
    history.pushState({fromPassport:true}, '', '#passport')
    sync()
  }
  function leave() {
    if (view !== 'index') show('index')
    else if (history.state?.fromPassport) history.back()
    else {
      history.replaceState(null, '', location.pathname+location.search)
      sync()
    }
  }

  trigger.onclick = footer.onclick = menuEntry.onclick = enter
  close.onclick = leave
  book.addEventListener('cancel', e=>{e.preventDefault();leave()})
  el('.pp-play').onclick = () => show('finale')
  book.querySelectorAll('.pp-make').forEach(b=>b.addEventListener('click',()=>show('collect')))
  document.addEventListener('discovery', e=>record((e as CustomEvent<Discovery>).detail))
  document.addEventListener('studiochange', () => {
    const room: Room | undefined = rooms.find(r=>document.querySelector('.'+r+'[open]'))
    if (room) record(room)
    else if (!book.open) {
      note.remove()
      if (pending) window.setTimeout(finish, 0)
    }
  })
  window.addEventListener('storage', event=>{
    if (!saved || event.storageArea !== saved || event.key !== key) return
    const other = readProgress(event.newValue)
    seen = [...new Set([...seen,...other])]
    collected = earned(seen)
    if (seen.length > other.length) save()
    draw()
  })
  window.addEventListener('hashchange',sync)
  window.addEventListener('pageshow',sync)
  const visitor = welcomeState(seen,demo)
  draw()
  sync()
  return visitor
}
