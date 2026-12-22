import './site'
import { animatePortrait } from './portrait'
import { wireToys } from './interactions'

const views = document.querySelectorAll<HTMLButtonElement>('[data-view]')
const work = document.querySelector<HTMLElement>('.work')!
views.forEach(button => button.addEventListener('click', () => {
  work.dataset.layout = button.dataset.view
  views.forEach(view => view.setAttribute('aria-pressed', String(view === button)))
}))

const video = document.querySelector('video')!
const play = document.querySelector('.video-toggle')!
play.addEventListener('click', async () => {
  if (!video.paused) return video.pause()
  try { await video.play() } catch { video.controls = true }
})
function showPlayback() {
  play.setAttribute('aria-pressed', String(!video.paused))
  play.setAttribute('aria-label', video.paused ? 'Play video' : 'Pause video')
}
video.addEventListener('play', showPlayback)
video.addEventListener('pause', showPlayback)
new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) video.pause()
}).observe(video)

const form = document.querySelector<HTMLFormElement>('.contact-form')!
const feedback = form.querySelector('.form-status')!
const send = form.querySelector('button')!
const label = send.querySelector('span')!

function newSubmissionId() {
  if (crypto.randomUUID) return crypto.randomUUID()
  // Local-network HTTP previews may only provide getRandomValues.
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 15) | 64
  bytes[8] = (bytes[8] & 63) | 128
  const hex = Array.from(bytes, n => n.toString(16).padStart(2,'0')).join('')
  return [hex.slice(0,8), hex.slice(8,12), hex.slice(12,16), hex.slice(16,20), hex.slice(20)].join('-')
}

let lastBody = ''
let submissionId = ''
form.addEventListener('submit', async (event) => {
  event.preventDefault()
  if (send.disabled) return
  const data = new FormData(form)
  const field = (key: string) => String(data.get(key) ?? '').trim()
  const fields = {name:field('name'), email:field('email'), message:field('message'), website:field('website')}
  if (!fields.name || !fields.message) {
    feedback.textContent = 'Please include your name and a message.'
    return
  }
  const currentBody = JSON.stringify(fields)
  if (currentBody !== lastBody) {
    lastBody = currentBody
    submissionId = newSubmissionId()
  }
  const controls = form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLButtonElement>('input, textarea, button')
  controls.forEach(field => field.disabled = true)
  label.textContent = 'Sending…'
  feedback.textContent = ''
  try {
    const response = await fetch(form.action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({...fields, submissionId}),
      signal: AbortSignal.timeout(15000),
    })
    const result = await response.json()
    if (!response.ok || result.ok !== true) throw new Error('Submission not confirmed')
    form.reset()
    lastBody = ''
    feedback.textContent = 'Message sent. Thanks for saying hello!'
  } catch {
    feedback.textContent = 'I couldn’t confirm delivery. Your message is still here. Please try again in a moment.'
  } finally {
    controls.forEach(field => field.disabled = false)
    label.textContent = 'Send message'
  }
})
wireToys(document.querySelector('.scene')!)
animatePortrait(document.querySelector('.portrait')!)
