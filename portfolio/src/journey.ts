// Keep real document links (including hash destinations and browser history).
// Only a plain click with a ready actor gets a short departure beat.
type Trip = { from:string; to:string; time:number; demo:boolean }
const key='juan-journey'
const page=()=>document.body.dataset.app||'home'
const normalMotion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches

function takeTicket(){
  try {
    const value=sessionStorage.getItem(key)
    if(!value) return
    sessionStorage.removeItem(key)
    const ticket:Trip=JSON.parse(value)
    if(ticket.to===location.pathname+location.hash&&Date.now()-ticket.time<15000) return ticket
  } catch { /* Storage can be unavailable in private browsing. */ }
}
export const arrival=takeTicket()
if(arrival&&location.hash==='#projects'){
  document.documentElement.dataset.arrived=arrival.from
  // Frame the matching card before the browser captures the incoming page.
  document.getElementById('projects')?.scrollIntoView({behavior:'instant'})
}

export interface Spot { x:number; y:number; size:number }
export function center(node:Element):Spot {
  const r=node.getBoundingClientRect()
  return {x:r.x+r.width/2,y:r.y+r.height/2,size:Math.min(r.width,r.height)}
}

export function connectPages(ready:()=>boolean, depart:(link:HTMLAnchorElement)=>void, reset:()=>void){
  const selector=page()==='home'?'.project':'.next-project,.brand,.nav a[href="/#top"],.nav a[href="/#projects"],.back'
  const links=document.querySelectorAll<HTMLAnchorElement>(selector)
  const demo=import.meta.env.DEV&&(new URLSearchParams(location.search).has('demo')||arrival?.demo)
  // Keep local preview form behavior through reloads, new tabs and direct
  // links to the contact section, even when animation is disabled.
  if(demo){
    for(const link of document.querySelectorAll<HTMLAnchorElement>('a[href^="/"]')){
      const url=new URL(link.href)
      if(url.origin===location.origin&&!url.search) link.href=url.pathname+'?demo'+url.hash
    }
  }
  let timer=0
  function restore(){
    clearTimeout(timer)
    timer=0
    delete document.documentElement.dataset.departing
    reset()
  }
  window.addEventListener('pageshow',e=>{if(e.persisted) restore()})
  document.addEventListener('keydown',e=>{if(timer&&e.key==='Escape') restore()})
  for(const link of links){
    const url=new URL(link.href)
    if(url.origin!==location.origin) continue
    link.addEventListener('click',event=>{
      if(event.defaultPrevented||event.button||event.ctrlKey||event.altKey||event.shiftKey||
        event.metaKey||link.target||link.hasAttribute('download')||!normalMotion()||!ready()) return
      event.preventDefault()
      if(timer) return
      const ticket:Trip={from:page(),to:url.pathname+url.hash,time:Date.now(),demo:!!demo}
      const prefetch=document.createElement('link')
      prefetch.rel='prefetch'
      prefetch.href=url.href
      document.head.append(prefetch)
      delete document.documentElement.dataset.arrived
      document.documentElement.dataset.departing=url.pathname.split('/').pop()||'home'
      timer=window.setTimeout(()=>{
        try { sessionStorage.setItem(key,JSON.stringify(ticket)) } catch { /* Normal link still works. */ }
        location.assign(url.href)
        timer=window.setTimeout(restore,3200)
      },490)
      depart(link)
    })
  }
}
