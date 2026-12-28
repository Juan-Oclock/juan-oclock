import './throw.css'
import { el } from './choreography'
import type { game } from './throw-game'

export function setupThrow() {
  const room=el<HTMLDialogElement>('.throw')
  const invite=el<HTMLButtonElement>('.throw-invite')
  const theme=el<HTMLMetaElement>('meta[name="theme-color"]')
  const clock=el('.header .juan-clock').cloneNode(true) as SVGElement
  clock.querySelectorAll('defs,style').forEach(node=>node.remove())
  el('.throw-head .brand').prepend(clock)
  let prev=theme.content
  let player:ReturnType<typeof game>|undefined
  let loading=false

  async function sync(){
    const opened=location.hash==='#throw'
    if(opened===room.open)return
    if(!opened) {
      player?.stop()
      room.close()
      theme.content=prev
    } else {
      prev=theme.content
      theme.content='#ffddba'
      room.showModal()
      room.scrollTop=0
    }
    document.dispatchEvent(new Event('studiochange'))
    if(!opened||loading)return
    loading=true
    try {
      player??=(await import('./throw-game')).game(room)
      if(room.open)player.start()
    } catch {
      el('.throw-loading').textContent='Couldn’t load the game. Please reload.'
    } finally { loading=false }
  }
  function leave(){
    if(history.state?.fromThrow)history.back()
    else {
      history.replaceState(history.state,'',location.pathname+location.search)
      void sync()
    }
  }
  invite.addEventListener('click',()=>{
    history.pushState({fromThrow:true},'','#throw')
    void sync()
  })
  room.addEventListener('cancel',e=>{if(e.target===room){e.preventDefault();leave()}})
  el('.throw-head .throw-exit').addEventListener('click',leave)
  window.addEventListener('hashchange',sync)
  window.addEventListener('pageshow',sync)
  void sync()
}
