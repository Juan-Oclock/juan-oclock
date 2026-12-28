import { channel } from '../src/throw-channel'
const statusLabel=document.querySelector('#status'),note=document.querySelector('#note')
const dot=document.querySelector('#dot'),pad=document.querySelector('#pad')
const feedback={catch:'Caught it!',perfect:'Perfect! Here it comes…',miss:'He meant to do that.',coffee:'Well, that was his coffee.',shades:'Three in a row. 😎'}
let connection,drag,timeout,flight
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function send(type,power) {
  connection?.send(type,power)
}
function reset(){
  clearTimeout(timeout)
  dot.style.translate=''
  pad.classList.remove('drag')
  drag=null
}
function ready(){
  reset()
  dot.disabled=false
}
function launch(power) {
  if(dot.disabled)return
  reset()
  dot.disabled=true
  note.textContent='Heads up, Juan!'
  send('throw',power)
  if(!reduced.matches)flight=dot.animate([{transform:'translateY(0)',opacity:1},{transform:'translateY(-85dvh) scale(.55)',opacity:1}],{duration:360,easing:'ease-in'})
  timeout=setTimeout(()=>{if(connection)ready()},4000)
}
pad.onpointerdown=e=>{
  if(!e.isPrimary||dot.disabled||e.button!==0)return
  drag={y:e.clientY,power:.55}
  pad.setPointerCapture(e.pointerId)
  pad.classList.add('drag')
  send('aim',drag.power)
}
pad.onpointermove=e=>{
  if(!drag||!pad.hasPointerCapture(e.pointerId))return
  const up=Math.max(0,drag.y-e.clientY)
  drag.power=Math.min(1,up/Math.min(innerHeight*.37,295))
  dot.style.translate='0 '+(-up*.48)+'px'
  send('aim',drag.power)
}
pad.onpointerup=e=>{
  if(!drag||!pad.hasPointerCapture(e.pointerId))return
  if(e.clientY-drag.y>24){send('cancel');reset();return}
  launch(drag.y-e.clientY<8?.55:drag.power)
}
pad.onlostpointercapture=()=>{if(drag){reset();send('cancel')}}
dot.onclick=e=>{if(e.detail===0)launch(.55)}
function connect(){
  const code=location.hash.slice(1)
  if(!/^[a-zA-Z0-9_-]{24}$/.test(code)){
    statusLabel.textContent='Offline'
    note.textContent='Scan the QR code in Juan more throw.'
    return
  }
  connection=channel(code,()=>{},type=>{
    if(type==='connected'){
      document.body.classList.add('live')
      statusLabel.textContent='Connected'
      note.textContent='Go easy. It’s his first day.'
      ready()
    } else if(type==='ready')ready()
    else if(type==='busy')dot.disabled=true
    else if(feedback[type])note.textContent=feedback[type]
    else if(type==='return'&&!reduced.matches){
      flight?.cancel()
      dot.animate([{transform:'translateY(-78dvh) scale(.55)',opacity:1},{transform:'translateY(0)',opacity:1}],{duration:340,easing:'ease-out'})
    }
  },reason=>{
    connection=null
    reset()
    dot.disabled=true
    document.body.classList.remove('live')
    statusLabel.textContent='Offline'
    note.textContent=reason===409?'Another phone is playing.':'Scan a new code on the big screen.'
  })
}
window.addEventListener('pageshow',e=>{if(e.persisted)connect()})
connect()
