import './site'
import { setupPassport } from './passport'
import { welcomeBack } from './welcome'
import { setupBedtime } from './bedtime'
import { setupStrings } from './strings'
import { setupThrow } from './throw'
import { startStory } from './story'
import { animatePortrait } from './portrait'
import { wireToys } from './interactions'

const views = document.querySelectorAll<HTMLButtonElement>('[data-view]')
const work = document.querySelector<HTMLElement>('.work')!
views.forEach(button => button.addEventListener('click', () => {
  work.dataset.layout = button.dataset.view
  views.forEach(view => view.setAttribute('aria-pressed', String(view === button)))
}))

const celebrate = startStory()
const visitor = setupPassport()
setupBedtime()
const openStrings = setupStrings()
setupThrow()

const form = document.querySelector<HTMLFormElement>('.contact-form')!
const feedback = form.querySelector('.form-status')!
const send = form.querySelector('button')!
const label = send.querySelector('span')!
// The opt-in local walkthrough can trigger the final scene with no mail delivery.
const preview = import.meta.env.DEV && new URLSearchParams(location.search).has('demo')
if (preview) {
  const notice = document.createElement('p')
  notice.className = 'story-preview'
  notice.textContent = 'Local demo only. Try the form to see Juan catch your message. No email will be sent.'
  label.textContent = 'Preview send'
  form.prepend(notice)
}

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
  if (preview) {
    feedback.textContent = 'Preview complete. No email was sent.'
    celebrate()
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
    celebrate()
  } catch {
    feedback.textContent = 'I couldn’t confirm delivery. Your message is still here. Please try again in a moment.'
  } finally {
    controls.forEach(field => field.disabled = false)
    label.textContent = 'Send message'
  }
})
wireToys(document.querySelector('.scene')!, openStrings)
animatePortrait(document.querySelector('.portrait')!)
if (visitor.returning) welcomeBack(visitor.complete)
