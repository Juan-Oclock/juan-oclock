import './strings.css'
import { el } from './choreography'
import type { mountJump } from './jump-editor'

export function setupStrings() {
  const studio=el<HTMLDialogElement>('.strings')
  const invite=el<HTMLButtonElement>('.strings-invite')
  const theme=el<HTMLMetaElement>('meta[name="theme-color"]')
  let prevColor=theme.content
  let editor:Awaited<ReturnType<typeof mountJump>>|undefined
  let pending=false
  const clock=el('.header .juan-clock').cloneNode(true) as SVGElement
  clock.querySelectorAll('defs,style').forEach(n=>n.remove())
  el('.strings .brand').prepend(clock)
  el('.strings-key').append(el('.hello svg').cloneNode(true))
  const arrow=el<HTMLImageElement>('.bed-prompt img').cloneNode() as HTMLImageElement
  arrow.style.filter='brightness(.09)'
  el('.jump-caption').append(arrow)

  async function load(){
    if(editor||pending) return
    pending=true
    const status=el('.jump-loading')
    try {
      const {mountJump}=await import('./jump-editor')
      editor=await mountJump(studio)
      status.hidden=true
      if(studio.open) editor.start()
    } catch (error) {
      status.textContent='Couldn’t load Juan. Close and try again.'
      console.error(error)
    } finally { pending=false }
  }
  function sync(){
    const open=location.hash==='#strings'
    if(open===studio.open) return
    if(open){
      prevColor=theme.content
      theme.content='#fbfaf7'
      studio.showModal()
      studio.scrollTop=0
      if(editor) editor.start()
      else void load()
    }else{
      theme.content=prevColor
      editor?.stop()
      studio.close()
    }
    document.dispatchEvent(new Event('studiochange'))
  }
  function enter(){
    if(studio.open) return
    history.pushState({fromStrings:true},'','#strings')
    sync()
  }
  function leave(){
    if(history.state?.fromStrings) history.back()
    else {
      history.replaceState(history.state,'',location.pathname+location.search)
      sync()
    }
  }
  for(const item of [invite,el('.key .toy')]){
    item.addEventListener('pointerenter',load,{once:true})
    item.addEventListener('focus',load,{once:true})
  }
  invite.addEventListener('click',enter)
  el('.strings-exit').addEventListener('click',leave)
  studio.addEventListener('cancel',e=>{e.preventDefault();leave()})
  window.addEventListener('hashchange',sync)
  window.addEventListener('pageshow',sync)
  sync()
  return enter
}
