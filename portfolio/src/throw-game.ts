import { discover } from './passport-progress'
import {el} from './choreography'
import {court,clamp,ease,judge,mix,path,powerFromGesture,streakAfter,type Result} from './throw-motion'
import {image,makeActor} from './throw-actor'
import {relay} from './throw-link'
import {grain} from './jump-renderer'

const orange='#ff5109'
const tau=Math.PI*2
const feedback={
  perfect:'Perfect. Think fast!',
  catch:'Got it. Juan more?',
  coffee:'That was my good coffee.',
  miss:'I blame the headphones.',
  shades:'Three in a row. Suddenly I’m an athlete.'
}
type Shot={power:number,start:number,result:Result,scored:boolean,returned:boolean}

export function game(room:HTMLDialogElement){
  const field=el('.throw-field')
  const canvas=el<HTMLCanvasElement>('.throw-scene')
  const c=canvas.getContext('2d')!
  const ball=el<HTMLButtonElement>('.throw-ball')
  const line=el('.throw-line')
  const loading=el('.throw-loading')
  const board=el('.throw-score')
  const solo=el<HTMLButtonElement>('.throw-solo')
  const scan=el('.throw-scan'), flick=el('.flick')
  const score=el('.throw-score strong')
  const small=matchMedia('(max-aspect-ratio: 1/1)')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const art=Promise.all([makeActor(c),image('/images/coffee.webp')])
  const texture=grain()
  el('.throw-room').style.setProperty('--grain','url('+texture.toDataURL()+')')
  const surface=c.createPattern(texture,'repeat')!
  let paint:Awaited<ReturnType<typeof makeActor>>|undefined
  let mug:HTMLImageElement
  let layout=court(small.matches)
  let frame=0, timer=0, startTime=0, began=0, lastFrame=0, streak=0
  let live=false, connected=false, playing=false, aiming=false, aim=.55
  let shot:Shot|null=null
  let drag:{x:number,y:number,id:number}|null=null
  let pointer:{x:number,y:number}|null=null
  let entry={x:0,y:0}
  const link=relay((type,power=.55)=>{
    if(!live)return
    if(type==='offline'||type==='disconnected'){
      connected=false
      if(!playing || type==='disconnected')playHere()
      if(type==='disconnected')line.textContent='Phone disconnected. Flick the dot here.'
    } else if(type==='connected'){
      connected=true
      activate()
    } else if(connected&&!shot){
      if(type==='aim')setAim(power)
      if(type==='cancel'){aiming=false;prompt();schedule()}
      if(type==='throw')launch(power)
    }
  })
  function prompt(){
    line.textContent=connected?'Flick the dot from your phone. I’ll try to catch it.':
      playing?'Flick the dot. I’ll try to catch it.':'Flick the dot from your phone. I’ll try to catch it.'
  }
  function setScore(value:number){
    streak=value;score.textContent=String(streak)
    board.querySelectorAll('i').forEach((dot,i)=>dot.classList.toggle('lit',i<value))
  }
  function activate(){
    shot=null;drag=null;aiming=false;aim=.55
    if(!playing)began=performance.now()
    playing=true
    board.hidden=false;solo.hidden=scan.hidden=true;flick.hidden=false
    setScore(0);prompt()
    ball.disabled=connected
    if(!connected)ball.focus({preventScroll:true})
    schedule()
  }
  function playHere(){
    if(connected){connected=false;link.stop()}
    el<HTMLDialogElement>('.throw-code').close()
    activate()
  }
  function setAim(power:number){
    if(shot)return
    aim=power;aiming=true
    line.textContent='Release to throw.'
    schedule()
  }
  function launch(power:number){
    if(!live||shot||!paint)return
    if(!playing)playHere()
    aiming=false;drag=null
    shot={power,start:performance.now(),result:judge(power),scored:false,returned:false}
    link.send('busy')
    line.textContent='Heads up, Juan!'
    schedule()
  }
  function scoreShot(s:Shot){
    s.scored=true
    setScore(streakAfter(streak,s.result))
    if(s.result==='coffee')discover('coffee')
    if(streak===3)discover('cool')
    const event=streak===3?'shades':s.result
    line.textContent=feedback[event]
    link.send(event)
  }
  function reset(){
    link.stop()
    connected=false;playing=false;shot=null;aiming=false;drag=null;aim=.55
    setScore(0)
    board.hidden=flick.hidden=true;solo.hidden=scan.hidden=false
    ball.disabled=!paint
    startTime=performance.now()
    prompt();link.start();schedule()
  }
  solo.addEventListener('click',playHere)
  el('.pair-solo').addEventListener('click',playHere)
  el('.throw-reset').addEventListener('click',()=>{
    shot=null;activate();link.send('ready')
  })
  ball.addEventListener('keydown',e=>{
    if(shot||connected)return
    if(e.key.startsWith('Arrow')){
      e.preventDefault()
      if(!playing)playHere()
      setAim(clamp(aim+(['ArrowUp','ArrowRight'].includes(e.key)?.06:-.06)))
    }
  })
  ball.addEventListener('click',e=>{if(!e.detail&&!connected)launch(aiming?aim:.55)})
  field.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||shot||connected||!paint||(!playing&&e.target!==ball))return
    e.preventDefault()
    if(!playing)playHere()
    drag={id:e.pointerId,x:e.clientX,y:e.clientY}
    field.setPointerCapture(e.pointerId)
    setAim(.55)
  })
  field.addEventListener('pointermove',e=>{
    const b=field.getBoundingClientRect()
    pointer={x:(e.clientX-b.left)*layout.w/b.width,y:(e.clientY-b.top)*layout.h/b.height}
    if(drag?.id===e.pointerId){
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y
      if(Math.hypot(dx,dy)>6)setAim(powerFromGesture(dx,dy,b.width))
    }
    schedule()
  })
  field.addEventListener('pointerup',e=>{
    if(drag?.id!==e.pointerId)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(dy>24&&dx<12){drag=null;aiming=false;prompt();schedule();return}
    launch(Math.hypot(dx,dy)<7?.55:powerFromGesture(dx,dy,field.getBoundingClientRect().width))
  })
  field.addEventListener('lostpointercapture',()=>{
    if(drag){drag=null;aiming=false;prompt();schedule()}
  })
  field.addEventListener('pointerleave',()=>{pointer=null;schedule()})
  function resize(){
    if(!live)return
    layout=court(small.matches)
    const scale=Math.min(2,field.getBoundingClientRect().width*devicePixelRatio/layout.w)
    canvas.width=Math.round(layout.w*scale);canvas.height=Math.round(layout.h*scale)
    const bounds=field.getBoundingClientRect()
    const dot=el('.throw-heading h2 span').getBoundingClientRect()
    entry={x:(dot.left+dot.width/2-bounds.left)*layout.w/bounds.width,
      y:(dot.top+dot.height/2-bounds.top)*layout.h/bounds.height}
    schedule()
  }
  new ResizeObserver(resize).observe(field)
  function schedule(){
    if(!frame&&live&&!document.hidden&&paint)frame=requestAnimationFrame(draw)
  }
  function shadow(x:number,y:number,w:number,h:number,opacity:number){
    c.save();c.translate(x,y);c.scale(w,h)
    const fade=c.createRadialGradient(0,0,0,0,0,1)
    fade.addColorStop(0,'rgba(93,41,10,'+opacity+')');fade.addColorStop(1,'rgba(109,39,0,0)')
    c.fillStyle=fade;c.fillRect(-1,-1,2,2);c.restore()
  }
  function coffee(splash:number,compact:boolean){
    const {cupX:x,cupY:y}=layout
    const k=compact?1.06:1
    shadow(x+9,y+88*k,160*k,22,.37)
    c.save()
    c.translate(x,y+88*k);c.rotate(.105*Math.sin(splash*11)*(1-splash))
    c.scale(-k,k)
    c.drawImage(mug,-118,-215,255,255)
    c.restore()
    if(splash<=0||splash>=1)return
    for(let i=0;i<31;i++){
      const vx=335*Math.sin(i*124.3),vy=350+440*(.5+.5*Math.cos(i*79.1))
      const height=vy*splash-815*splash*splash
      if(height<0)continue
      const r=(5+6*Math.cos(i)**2)*(1-splash)
      c.save();c.translate(x+vx*splash,y-71-height);c.rotate(Math.atan2(vx,vy-1630*splash))
      c.fillStyle=i%4?'#643316':'#ac6131'
      c.beginPath();c.ellipse(0,0,r,1.7*r,0,0,tau);c.fill()
      c.fillStyle='#ffd491';c.beginPath();c.arc(-r*.4,-r*.61,r*.28,0,tau);c.fill();c.restore()
    }
  }
  function trail(bx:number,by:number,compact:boolean,t:number){
    c.save();c.strokeStyle=orange;c.lineWidth=4.7;c.setLineDash([12,14])
    c.beginPath()
    if(!playing){
      if(compact){
        c.moveTo(208,518);c.bezierCurveTo(35,349,251,369,128,442);c.quadraticCurveTo(47,448,bx-22,by+44)
      } else {
        c.moveTo(187,309);c.bezierCurveTo(290,55,464,243,339,259)
        c.bezierCurveTo(244,265,350,172,bx-48,by+4)
      }
    }else{
      const power=shot?.power??(aiming?aim:.55)
      const end=shot?clamp(t):1
      for(let i=0;i<=50;i++){
        const pt=path(layout,power,end*i/50);c.lineTo(pt.x,pt.y)
      }
      if(!aiming&&!shot)c.globalAlpha=.49
      if(shot)c.globalAlpha=1-ease(.75,1.16,t)
    }
    c.stroke();c.setLineDash([])
    if(playing&&!shot){
      const hit=path(layout,aiming?aim:.55,1)
      c.beginPath();c.arc(hit.x,hit.y,31,0,tau);c.stroke()
    }else if(!playing){
      c.translate(bx,by)
      if(compact)c.rotate(-1.03)
      c.beginPath();c.moveTo(-111,-43);c.quadraticCurveTo(-75,-70,-46,-57)
      c.moveTo(-73,-30);c.quadraticCurveTo(-60,-37,-48,-35);c.stroke()
    }
    c.restore()
  }
  function draw(now:number){
    frame=0
    if(!live||!paint||document.hidden)return
    const still=reduced.matches,compact=small.matches
    if(!shot&&!drag&&!still&&now-lastFrame<31){schedule();return}
    lastFrame=now
    const idle=still?0:Math.sin((now-startTime)/550)*5
    const waiting=playing?ease(0,480,now-began):0
    const w=layout.w,h=layout.h
    const phase=shot?(now-shot.start)/740:0
    const power=shot?.power??(aiming?aim:.55)
    const reducedPhase=phase<1?0:phase<1.76?1:2
    const t=still?reducedPhase:phase
    const splash=shot?.result==='coffee'
    const missed=shot?.result==='miss'
    const success=!!shot&&!splash&&!missed
    const impact=splash?.91:1
    const after=phase-impact
    if(shot&&after>=0&&!shot.scored)scoreShot(shot)
    const recover=ease(1.33,2.17,t)
    const fly=ease(.12,.94,t)*(1-recover)
    const anticipation=shot?Math.sin(clamp(t/.31)*Math.PI):aiming?.67:0
    const ready=still?1:waiting
    const dive=playing?Math.max(1-ready,fly*(splash?.26:1)):1
    const pickUp=playing&&!shot&&!still&&now-began<1030?Math.sin(Math.PI*ease(40,1030,now-began)):0
    const height=fly*clamp((.55-power)*513,missed?-36:-148,missed?61:121)*(splash?.2:1)
    const tumble=missed?Math.sin(Math.PI*ease(.96,2.1,t)):0
    const retreat=success?ease(1.12,1.42,t)*(1-ease(1.46,1.86,t)):0
    const catchY=layout.mid+(.55-power)*513
    const intoPlay=still?1:ease(210,920,now-startTime)
    let bx=mix(entry.x,compact?120:619,intoPlay)
    let by=mix(entry.y,(compact?219:165)+idle,intoPlay)-Math.sin(intoPlay*Math.PI)*73
    if(playing){
      const pt=path(layout,power,clamp(t))
      bx=pt.x;by=pt.y
      if(shot&&t>1){
        if(success){
          const f=ease(1.32,2.03,t)
          bx=mix(layout.goal+retreat*29,layout.x,f)
          by=mix(catchY+retreat*12,layout.y,f)-4*138*f*(1-f)
        }else if(missed){
          bx+=Math.min(1,t-1)*(compact?186:451)
          by+=(t-1)*110+(t-1)**2*585
        }
      }
    }
    const phoneReturn=connected&&shot?.result==='perfect'&&t>=1.77
    if(phoneReturn&&shot&&!shot.returned){
      shot.returned=true;link.send('return')
    }
    const vanished=shot&&((splash&&t>.97)||(missed&&t>1.31)||phoneReturn)
    ball.classList.toggle('away',!!vanished)
    ball.style.left=bx/w*100+'%';ball.style.top=by/h*100+'%'
    ball.style.scale=shot?String(1+.13*Math.sin(Math.PI*clamp(t))):'1'
    c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
    c.clearRect(0,0,w,h);c.lineCap='round';c.lineJoin='round'
    const zoom=compact?.835:1
    const x0=layout.goal-740*zoom,y0=layout.mid-259*zoom
    c.save()
    c.translate(x0,y0);c.scale(zoom,zoom)
    shadow(1114,578,345,30,.38-dive*.17)
    c.restore()
    if(t<1.16&&(playing||intoPlay>.97))trail(bx,by,compact,t)
    coffee(splash&&after>0&&!still?clamp(after):0,compact)
    const pupilTarget=pointer&&!playing?pointer:{x:bx,y:by}
    const eyeX=x0+(1080-dive*91)*zoom,eyeY=y0+(200+height*.7)*zoom
    const dx=pupilTarget.x-eyeX,dy=pupilTarget.y-eyeY
    c.save();c.translate(x0,y0);c.scale(zoom,zoom)
    // The dive has follow-through after contact, then a soft landing.
    c.translate(retreat*19,0)
    const freeze=splash&&t>=.91&&t<1.54
    const lookAtPlayer=(missed||splash)&&t>=1
    paint({dive,height,wind:anticipation,close:retreat,tumble,lift:pickUp*.61,
      mood:missed&&t>1?-(1-recover):splash&&t>1?1:dive,
      shades:streak>=3?(!shot||streak>3||!shot.scored?1:ease(1,1.32,t)):0,
      gaze:lookAtPlayer?0:clamp(dx/304,-1,1),down:lookAtPlayer?0:clamp(dy/392,-1,1),
      blink:still||freeze?0:Math.pow(Math.max(0,Math.cos((now-startTime)/682-3.2)),180),
      float:freeze?0:idle*(.36+dive*.6)})
    if(!playing||freeze||streak===3&&shot?.scored){
      c.save();c.translate(1160,91)
      c.strokeStyle='#1a1716';c.lineWidth=9;c.beginPath()
      c.moveTo(0,-8);c.lineTo(-5,-40);c.moveTo(16,-10);c.lineTo(35,-34);c.moveTo(27,8);c.lineTo(48,3);c.stroke();c.restore()
    }
    c.restore()
    // Surface speckle ties the moving pieces to the printed background.
    c.globalAlpha=.4;c.globalCompositeOperation='source-atop';c.fillStyle=surface;c.fillRect(0,0,w,h)
    c.globalAlpha=1;c.globalCompositeOperation='source-over'
    if(shot&&phase>2.18){
      shot=null;aim=.55;link.send('ready')
      clearTimeout(timer)
      timer=window.setTimeout(()=>{if(!shot&&!aiming&&live)prompt()},1550)
      schedule()
    }
    if(!still||shot)schedule()
  }
  function visibility(){
    if(document.hidden){cancelAnimationFrame(frame);frame=0}
    else schedule()
  }
  document.addEventListener('visibilitychange',visibility)
  reduced.addEventListener('change',schedule)
  window.addEventListener('pagehide',()=>link.stop())
  window.addEventListener('pageshow',e=>{if(e.persisted&&live)reset()})
  function start(){
    live=true
    loading.hidden=!!paint
    reset();resize()
    art.then(([actor,cup])=>{
      paint=actor;mug=cup
      if(!live)return
      loading.hidden=true;ball.disabled=connected
      resize()
    }).catch(()=>{loading.textContent='Couldn’t load Juan. Try reloading.'})
  }
  function stop(){
    live=false
    link.stop();clearTimeout(timer);cancelAnimationFrame(frame)
    shot=null;frame=0;pointer=null;drag=null
  }
  return {start,stop}
}
