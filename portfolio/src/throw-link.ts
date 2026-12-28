import { channel } from './throw-channel'
import qr from 'qrcode-generator'
import { el } from './choreography'

type EventName='connected'|'disconnected'|'aim'|'throw'|'cancel'|'offline'
function code(url:string){
  const grid=qr(0,'M')
  grid.addData(url)
  grid.make()
  const n=grid.getModuleCount()
  for(const canvas of document.querySelectorAll<HTMLCanvasElement>('.throw-scan canvas,.throw-code canvas')){
    const c=canvas.getContext('2d')!
    canvas.width=canvas.height=(n+8)*12
    c.fillStyle='#fff';c.fillRect(0,0,canvas.width,canvas.height)
    c.fillStyle='#151311'
    for(let x=0;x<n;x++)for(let y=0;y<n;y++)
      if(grid.isDark(y,x))c.fillRect((x+4)*12,(y+4)*12,12,12)
  }
}
export function relay(notify:(event:EventName,power?:number)=>void){
  const sheet=el<HTMLDialogElement>('.throw-code')
  const pair=el<HTMLButtonElement>('.throw-pair')
  const label=el('.throw-pair span')
  const link=el<HTMLAnchorElement>('.throw-code a')
  const scan=el<HTMLButtonElement>('.throw-scan')
  const text=el('.throw-code p')
  const headline=el('.throw-code h3')
  const canvas=el('.throw-code canvas')
  let connection:ReturnType<typeof channel>|undefined
  let paired=false
  function stop(){
    connection?.close()
    connection=undefined
    paired=false
    sheet.close()
    pair.classList.remove('paired')
    label.textContent='Connect phone'
    link.removeAttribute('href')
    canvas.hidden=link.hidden=true
    scan.disabled=true
    for(const c of scan.querySelectorAll('canvas'))c.getContext('2d')?.clearRect(0,0,c.width,c.height)
  }
  function start(){
    stop()
    pair.hidden=false
    label.textContent='Connect phone'
    text.textContent='Getting your code…'
    connection=channel(null,url=>{
      link.href=url
      code(url)
      scan.disabled=false
      canvas.hidden=link.hidden=false
      text.textContent='Scan with your phone’s camera to play.'
    },(type,power)=>{
      if(type==='connected'){
        paired=true
        pair.classList.add('paired')
        label.textContent='Phone connected'
        sheet.close()
      }
      notify(type,power)
    },()=>{
      const wasPaired=paired
      stop()
      notify(wasPaired?'disconnected':'offline')
      label.textContent='Retry pairing'
    })
  }
  function show(){
    if(!connection)start()
    canvas.hidden=link.hidden=paired||!link.hasAttribute('href')
    headline.textContent=paired?'Phone connected':'Grab your phone.'
    if(paired)text.textContent='Flick the dot up on your phone. You can also switch to this screen.'
    sheet.showModal()
  }
  pair.addEventListener('click',show)
  scan.addEventListener('click',show)
  el('.throw-code .throw-exit').addEventListener('click',()=>sheet.close())
  window.addEventListener('pageshow',e=>{
    if(e.persisted&&el<HTMLDialogElement>('.throw').open){
      if(paired)notify('disconnected')
      start()
    }
  })
  return {start,stop,show,send:(type:string)=>connection?.send(type)}
}
