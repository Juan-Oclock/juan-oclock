import './site'

const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const art = document.querySelector<HTMLElement>('.case-art')!
const phone = document.querySelector<HTMLElement>('.demo-screen')!
const feedback = document.querySelector<HTMLElement>('#demo-status')!
const story = document.querySelector<HTMLElement>('.inside')!
const calorie = document.body.dataset.app === 'caloriecue'

type Screen = 'today' | 'meal' | 'diary' | 'workout' | 'beacon' | 'recap'
const first: Screen = calorie ? 'today' : 'workout'
let portions = 1
const meal = () => Math.round(482 * portions)

function button(label: string, next: Screen, secondary = false) {
  return '<button type="button" class="app-action' + (secondary ? ' secondary' : '') +
    '" data-screen="' + next + '">' + label + '</button>'
}
function title(text: string, label: string) {
  return '<div class="app-heading"><h2>' + text + '</h2><span>' + label + '</span></div>'
}
function progress(saved: boolean) {
  const left = 1093 - (saved ? meal() : 0)
  const percent = Math.round(100 * (1-left/3318))
  const nutrients = [['Protein',128,36,160], ['Carbs',181,42,280], ['Fat',79,18,103]] as const
  return `<div class="daily">
      <div class="daily-top">
        <div>Daily progress<strong>${left.toLocaleString('en-US')}</strong>cal left</div>
        <div class="ring" style="--percent:${percent}%"><b>${percent}%</b></div>
      </div>
      <div class="macros">${nutrients.map(([name,base,amount,target])=>{
        const total = base + (saved ? Math.round(amount*portions) : 0)
        return `<div>${name}<i style="--value:${Math.min(100,100*total/target)}%"></i><b>${total}g</b></div>`
      }).join('')}</div>
    </div>`
}

function diary(saved: boolean) {
  return `${title('Today', 'Sample diary')}
    ${progress(saved)}
    <div class="meal-log">
      <h3>${saved ? 'Added to your diary' : 'Last meal'}</h3>
      <div><img src="/images/projects/${saved ? 'meal':'target'}.webp" alt="">
        <div><b>${saved ? 'Chicken & rice' : 'Salmon bowl'}</b>
        <span>${saved ? meal() : 520} cal</span></div>
        <span class="logged" aria-hidden="true">✓</span>
      </div>
    </div>
    ${saved ? button('Restart demo','today') : button('Scan a meal','meal')}`
}

function mealReview() {
  return `${title('Photo scan','Demo')}
    <div class="scan"><img src="/images/projects/meal.webp" alt="A sample plate of chicken, rice, corn, avocado, and greens"></div>
    <div class="meal-result"><h3>Chicken &amp; rice</h3>
      <output class="calories">${meal()} cal</output>
      <div class="quantity">
        <button type="button" data-step="-0.5" aria-label="Decrease portion">−</button>
        <span class="servings"></span>
        <button type="button" data-step="0.5" aria-label="Increase portion">+</button>
      </div>
    </div>
    ${button('Add to diary','diary')}${button('Cancel','today',true)}`
}

function updatePortion() {
  const value = portions + (portions === 1 ? ' serving' : ' servings')
  phone.querySelector('.servings')!.textContent = value
  phone.querySelector('.calories')!.textContent = meal() + ' cal'
  for (const step of phone.querySelectorAll<HTMLButtonElement>('[data-step]')) {
    const next = portions + Number(step.dataset.step)
    step.setAttribute('aria-disabled',String(next < .5 || next > 2))
  }
}

function route(label: string) {
  return `<div class="route-map"><img src="/images/projects/route.webp" alt="A sample route around Alder Green and across Juniper Bridge">
    <div class="run-badge"><i></i>${label}</div>
  </div>`
}
function workout(done:boolean) {
  return `${title(done?'Run saved':'Morning run','Demo')}
    ${route(done?'Workout complete':'Live · 18:42')}
    <div class="run-stats">
      <strong>3.18 <small>km</small></strong>
      <div><span>Pace <b>5:53 /km</b></span><span>Time <b>18:42</b></span><span>Heart rate <b>142 bpm</b></span></div>
    </div>
    ${done ? button('Restart demo','workout') : button('Preview Beacon','beacon')}`
}
function beacon() {
  return `${title('Beacon','Demo')}
    <div class="route-map">
      <img src="/images/projects/beacon.svg" alt="Juan’s sample location just north of Juniper Bridge">
      <span class="locator"></span>
      <div class="run-badge"><i></i>68% battery</div>
    </div>
    <div class="beacon-copy"><h3>Following Juan</h3>
    <p>A friend sees your position and battery level. This demo shares no location.</p></div>
    ${button('Finish run','recap')}${button('Back to tracker','workout',true)}`
}

const screens = {
  today: () => diary(false), meal: mealReview, diary: () => diary(true),
  workout: () => workout(false), beacon, recap: () => workout(true),
}

function show(screen:Screen, initial=false) {
  if (screen === first) portions = 1
  const keyboard = phone.contains(document.activeElement) && document.activeElement?.matches(':focus-visible')
  phone.dataset.screen = screen
  phone.innerHTML = screens[screen]()
  if (screen === 'meal') updatePortion()
  if (initial) return
  art.classList.toggle('tried', screen !== first)
  // A tap near the bottom can leave the new screen's title above the viewport.
  if (screen !== first) art.scrollIntoView({block: 'nearest'})
  const heading = phone.querySelector('h2')!
  if (keyboard) {
    heading.tabIndex = -1
    heading.focus({preventScroll:true})
  }
  feedback.textContent = screen === 'diary' ? `Meal added, ${1093-meal()} calories left.` : heading.textContent
  if (!reduced.matches) {
    phone.animate([{opacity:.4, transform:'translateY(8px)'},{opacity:1,transform:'none'}],
      {duration:270,easing:'ease-out'})
  }
}

show(first,true)
phone.addEventListener('click', event => {
  const target = (event.target as Element).closest('button')
  if (!target || target.getAttribute('aria-disabled') === 'true') return
  if (target.dataset.screen) show(target.dataset.screen as Screen)
  if (target.dataset.step) {
    portions += Number(target.dataset.step)
    updatePortion()
  }
})

// Tilt the whole phone as a single object. Keep the controls stable on touch.
const tilt = document.querySelector<HTMLElement>('.device-tilt')!
art.addEventListener('pointermove', event => {
  if (reduced.matches || event.pointerType !== 'mouse') return
  const rect = art.getBoundingClientRect()
  const dx = (event.clientX-rect.left)/rect.width-.5
  const dy = (event.clientY-rect.top)/rect.height-.5
  tilt.style.transform = `perspective(1100px) rotateY(${dx*14}deg) rotateX(${-dy*12}deg)`
})
art.addEventListener('pointerleave', () => tilt.style.removeProperty('transform'))

// Tie the artwork to actual scroll position so reversing direction rewinds it.
let frame = 0
function scrollScene() {
  frame = 0
  const hero = art.getBoundingClientRect()
  const section = story.getBoundingClientRect()
  const limit = (n:number) => Math.min(1,Math.max(0,n))
  const exit = limit((innerHeight*.18-hero.top)/hero.height)
  const reveal = limit((innerHeight-section.top)/(innerHeight*.75))
  art.style.setProperty('--exit',String(reduced.matches ? 0 : exit))
  story.style.setProperty('--reveal',String(reduced.matches ? 1 : reveal))
}
function schedule() {
  if (!frame) frame=requestAnimationFrame(scrollScene)
}
addEventListener('scroll',schedule,{passive:true})
addEventListener('resize',schedule)
reduced.addEventListener('change',()=>{
  tilt.style.removeProperty('transform')
  schedule()
})
scrollScene()
