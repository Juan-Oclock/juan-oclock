import { discover } from './passport-progress'
import { clamp, ease, el } from './choreography'
import { skeleton, type Pull } from './jump-motion'
import { loadJump, drawBones } from './jump-renderer'

const rad=Math.PI*2
const orange='#ff5108'
const point=(x:number,y:number)=>({x,y})

export async function mountJump(studio:HTMLDialogElement){
  const paint=await loadJump(el<HTMLImageElement>('.portrait img'))
  const stage=el('.jump-stage')
  const canvas=el<HTMLCanvasElement>('.jump-canvas')
  const c=canvas.getContext('2d')!
  const rig=el<HTMLButtonElement>('.rig-switch'), overlay=el('.rig-only')
  const split=el('.split'), compare=el<HTMLInputElement>('.split input')
  const play=el<HTMLButtonElement>('.jump-play')
  const timeline=el<HTMLInputElement>('.jump-track input')
  const bar=el<HTMLProgressElement>('.jump-track progress')
  const pins=[el<HTMLButtonElement>('.wrist'),el<HTMLButtonElement>('.joint')]
  const eyes=el('.callout.gaze'), knee=el('.callout.knee')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const portrait=matchMedia('(max-aspect-ratio: 9/10)')
  let t=.56, slider=50, showing=true, playing=false
  let drag:Pull|null=null, pointer:ReturnType<typeof point>|null=null,hot=''
  let frame=0, timer=0, last=0, blinkAt=0, x=.38, y=-.07, resetTime=0, origin:Pull|null=null
  for(const beat of [18,38,56,73,92]){
    const key=new Image()
    key.src='/images/strings/mark.svg';key.alt=''
    key.style.left=beat+'%'
    el('.stops').append(key)
  }
  function schedule(){
    clearTimeout(timer)
    if(studio.open&&!document.hidden&&!frame) frame=requestAnimationFrame(draw)
  }
  function playState(flag:boolean){
    playing=flag;last=0
    play.toggleAttribute('data-running',flag)
    play.setAttribute('aria-label',flag?'Pause jump':'Play jump')
    schedule()
  }
  function seek(time:number){
    drag=null;origin=null; t=clamp(time)
    playState(false)
  }
  function replay(){
    seek(0);playState(true)
  }
  function togglePlay(){
    if(!playing&&t>=1) t=0
    origin=null;drag=null
    playState(!playing)
  }
  play.addEventListener('click',togglePlay)
  el('.strings-key').addEventListener('click',replay)
  studio.addEventListener('keydown',e=>{
    if(e.code==='Space'&&!(e.target instanceof HTMLButtonElement)){
      e.preventDefault()
      if(!e.repeat) togglePlay()
    }
  })
  timeline.addEventListener('input',()=>seek(timeline.valueAsNumber/1000))
  timeline.addEventListener('pointerdown',()=>playState(false))
  timeline.addEventListener('keydown',e=>{
    if(!['ArrowRight','ArrowLeft'].includes(e.key))return
    e.preventDefault()
    seek(t+(e.key==='ArrowRight'?1:-1)*(e.shiftKey?.1:.01))
  })
  const poses=studio.querySelectorAll<HTMLButtonElement>('[data-phase]')
  for(const p of poses) p.addEventListener('click',()=>seek(Number(p.dataset.phase)/100))
  rig.addEventListener('click',()=>{
    showing=!showing
    overlay.hidden=!showing
    rig.setAttribute('aria-checked',String(showing))
    if(showing&&(slider===100||slider===0)) slider=50
    schedule()
  })
  function coords(e:PointerEvent) {
    const b=canvas.getBoundingClientRect()
    return point((e.clientX-b.left)*1000/b.width,(e.clientY-b.top)*824/b.height)
  }
  compare.addEventListener('input',()=>{
    slider=compare.valueAsNumber
    schedule()
  })
  // Let the entire rule act as a grip while retaining native keyboard semantics.
  let offset=0
  compare.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0) return
    e.preventDefault()
    offset=coords(e).x-(90+slider*8.2)
    compare.setPointerCapture(e.pointerId)
  })
  compare.addEventListener('pointermove',e=>{
    if(!compare.hasPointerCapture(e.pointerId)) return
    slider=Math.round(clamp((coords(e).x-offset-90)/820)*100)
    schedule()
  })
  compare.addEventListener('pointerup',e=>{
    if(compare.hasPointerCapture(e.pointerId))compare.releasePointerCapture(e.pointerId)
  })
  studio.addEventListener('pointermove',e=>{
    if(reduced.matches||!studio.open)return
    pointer=coords(e)
    schedule()
  })
  function resetGaze(){pointer=null;schedule()}
  studio.addEventListener('pointerleave',resetGaze)
  studio.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')resetGaze()})
  function springBack(){
    if(!drag)return
    if(reduced.matches) drag=null
    else {origin={...drag};resetTime=performance.now()}
    schedule()
  }
  pins.forEach((pin,i)=>{
    const joint=i?'knee':'wrist'
    let start=point(0,0)
    pin.addEventListener('pointerenter',()=>{hot=joint;schedule()})
    pin.addEventListener('pointerleave',()=>{hot='';schedule()})
    pin.addEventListener('pointerdown',e=>{
      if(e.button!==0||!e.isPrimary)return
      playState(false)
      pin.setPointerCapture(e.pointerId)
      start=coords(e);origin=null;drag={joint,dx:0,dy:0}
    })
    pin.addEventListener('pointermove',e=>{
      if(!pin.hasPointerCapture(e.pointerId))return
      const p=coords(e)
      drag={joint,dx:p.x-start.x,dy:p.y-start.y}
      schedule()
    })
    pin.addEventListener('lostpointercapture',()=>{
      if(drag)discover('puppet')
      if(drag&&Math.hypot(drag.dx,drag.dy)<3) drag={joint,dx:-54,dy:-72}
      springBack()
    })
    pin.addEventListener('keydown',e=>{
      if(!e.key.startsWith('Arrow'))return
      discover('puppet')
      e.preventDefault()
      playState(false)
      if(!drag||drag.joint!==joint)drag={joint,dx:0,dy:0}
      origin=null
      drag.dx+=e.key==='ArrowLeft'?-12:e.key==='ArrowRight'?12:0
      drag.dy+=e.key==='ArrowUp'?-12:e.key==='ArrowDown'?12:0
      schedule()
    })
    pin.addEventListener('blur',()=>{if(drag?.joint===joint)springBack()})
    pin.addEventListener('click',e=>{
      if(e.detail)return
      discover('puppet')
      playState(false);drag={joint,dx:-60,dy:-75};springBack()
    })
  })

  function locate(label:HTMLElement,p:{x:number,y:number}){
    label.style.left=p.x/10+'%'
    label.style.top=p.y/8.24+'%'
  }
  // Project the leader lines directly from the eye socket and the moving knee.
  function leader(label:HTMLElement,from:{x:number,y:number},tx:number,ty:number,bend:number){
    locate(label,point(tx,ty))
    const dx=tx-12-from.x
    c.beginPath();c.moveTo(from.x,from.y)
    c.bezierCurveTo(from.x+dx*.38,from.y+bend,from.x+dx*.68,ty+30,tx-12,ty+1)
    c.lineWidth=2.15;c.strokeStyle='#1d1b1b';c.stroke()
    const angle=Math.atan2(bend,dx*.38)
    c.beginPath()
    for(const s of [-1,1]){
      c.moveTo(from.x,from.y)
      c.lineTo(from.x+15*Math.cos(angle+.45*s),from.y+15*Math.sin(angle+.45*s))
    }
    c.stroke()
  }
  function resize(){
    if(!studio.open)return
    const scale=Math.min(1.9,stage.offsetWidth/1000*devicePixelRatio)
    canvas.width=Math.round(1000*scale)
    canvas.height=Math.round(824*scale)
    schedule()
  }
  function draw(now:number){
    frame=0
    if(document.hidden||!studio.open)return
    const elapsed=last?Math.min(50,now-last):0
    last=now
    if(playing) {
      t+=elapsed/2050
      if(t>1)t-=1
    }
    if(origin){
      const k=Math.min(1,(now-resetTime)/520)
      const damp=(1-k)**3*Math.cos(7*k)
      drag={joint:origin.joint,dx:origin.dx*damp,dy:origin.dy*damp}
      if(k===1)origin=drag=null
    }
    const f=skeleton(t,drag)
    const eye=f.project(f.eye),leg=f.project(f.R.knee)
    const dx=pointer?pointer.x-eye.x:74,dy=pointer?pointer.y-eye.y:-14
    const distance=Math.hypot(dx,dy,179)
    const factor=1-Math.exp(-Math.max(16,elapsed)/55)
    x+=(dx/distance-x)*factor
    y+=(dy/distance-y)*factor
    const time=now-blinkAt
    const blink=reduced.matches?0:ease(0,83,time)-ease(116,240,time)
    if(time>240)blinkAt=now+2800+Math.random()*2400
    const cut=showing?90+slider*8.2:1000
    c.setTransform(canvas.width/1000,0,0,canvas.height/824,0,0)
    c.clearRect(0,0,1000,824)
    c.lineCap='round';c.lineJoin='round'
    if(showing){
      c.save()
      c.setLineDash([10,12]);c.lineWidth=2.9;c.strokeStyle=orange
      c.beginPath();c.moveTo(26,752)
      c.bezierCurveTo(187,502,295,492,479,566)
      c.bezierCurveTo(599,617,714,539,810,675)
      c.stroke();c.restore()
    }
    c.save();c.translate(480+f.x,773);c.scale(302,25)
    const shadow=c.createRadialGradient(0,0,0,0,0,1)
    shadow.addColorStop(0,'#33201844');shadow.addColorStop(1,'#33201800')
    c.fillStyle=shadow;c.fillRect(-1,-1,2,2);c.restore()
    for(const ink of showing?[false,true]:[false]){
      c.save()
      c.beginPath();c.rect(ink?cut:0,0,ink?1000-cut:cut,824);c.clip()
      paint(c,f,ink,x,y,blink)
      if(ink)drawBones(c,f,hot)
      c.restore()
    }
    if(showing){
      split.style.left=(cut/10)+'%'
      compare.value=String(slider)
      compare.setAttribute('aria-valuetext',slider+'% color')
      const small=portrait.matches
      const sx=eye.x+18
      c.beginPath();c.arc(sx,eye.y,6.2,0,rad)
      c.fillStyle='#fff';c.fill();c.strokeStyle=orange;c.lineWidth=3.6;c.stroke()
      c.beginPath();c.arc(sx,eye.y,1.8,0,rad);c.fillStyle=orange;c.fill()
      leader(eyes,point(sx+14,eye.y+3),small?694:734,Math.max(91,eye.y-(small?90:36)),15)
      const margin=61*f.zoom
      const labelX=small?730:843
      const labelY=small?leg.y+35:leg.y-30
      leader(knee,point(leg.x+margin,leg.y-4),labelX,labelY,small?4:-37)
      for(const [i,p] of [f.project(f.R.wrist),leg].entries()){
        const pin=pins[i]
        locate(pin,p)
        pin.hidden=p.x<cut+8 && !drag
      }
    }
    bar.value=Math.round(t*1000);timeline.value=String(bar.value)
    timeline.setAttribute('aria-valuetext',Math.round(t*100)+'% through the jump')
    if(playing||origin||(!reduced.matches&&(now>=blinkAt||Math.abs(dx/distance-x)+Math.abs(dy/distance-y)>.009)))schedule()
    else if(!reduced.matches) timer=window.setTimeout(schedule,Math.max(1,blinkAt-now))
  }
  function visibility(){
    last=0
    if(document.hidden){clearTimeout(timer);cancelAnimationFrame(frame);frame=0}
    else schedule()
  }
  new ResizeObserver(resize).observe(stage)
  document.addEventListener('visibilitychange',visibility)
  reduced.addEventListener('change',()=>{pointer=null;playState(false)})
  function stop(){
    clearTimeout(timer);cancelAnimationFrame(frame)
    frame=0;last=0;pointer=null;drag=origin=null;hot=''
  }
  function start(){
    stop()
    showing=true;slider=50;overlay.hidden=false
    rig.setAttribute('aria-checked','true')
    blinkAt=performance.now()+3100
    seek(.56);resize()
  }
  return {start,stop}
}
