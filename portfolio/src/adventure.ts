import { clamp, ease, el, mix } from './choreography'
import { arrival, center, connectPages, type Spot } from './journey'
import type { Screen } from './project'
import type { Move } from './project-poses'

const time=()=>performance.now()/1000
const arc=(u:number)=>4*u*(1-u)
function between(a:Spot,b:Spot,u:number,lift=0){
  return {x:mix(a.x,b.x,u),y:mix(a.y,b.y,u)-arc(u)*lift,size:mix(a.size,b.size,u)}
}
function cycle(t:number,period:number){return t/period%1}
function svg<T extends SVGElement>(selector:string){return document.querySelector<T>(selector)!}

// Same textured head and articulated body as the homepage. The atlas only
// loads on devices that can't create a WebGL context.
async function renderer(canvas:HTMLCanvasElement){
  const portrait=new Image()
  portrait.src='/images/juan-3d.webp'
  const [rig,{perform,moves}]=await Promise.all([import('./juan'),import('./project-poses'),portrait.decode()])
  if(canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})){
    const draw=rig.createJuan(canvas,portrait)
    return (move:Move,u:number,t:number)=>draw(perform(move,u),t)
  }
  const sheet=new Image()
  sheet.src='/images/juan-projects.webp'
  await sheet.decode()
  const ctx=canvas.getContext('2d')!
  canvas.width=canvas.height=240
  const index=new Map<string,number>()
  let start=0
  for(const [name,count] of Object.entries(moves)){
    index.set(name,start)
    start+=count
  }
  return (move:Move,u:number)=>{
    const frame=index.get(move)!+Math.round(u*(moves[move]-1))
    ctx.clearRect(0,0,240,240)
    ctx.drawImage(sheet,frame%12*240,Math.floor(frame/12)*240,240,240,0,0,240,240)
    if(perform(move,u).fruit>.5) return {x:.38,y:.50}
    return {x:move==='jog'||move==='run'||move==='sprint'?.39:.68,y:.35}
  }
}

export function startAdventure(calorie:boolean,initial:Screen){
  const art=el('.case-art'), phone=el('.device-tilt'), inside=el('.story-art'), next=el('.next-project')
  const masthead=el('.masthead'), citrus=calorie?el('.citrus'):undefined
  const quip=el('.quip'), secret=el<HTMLButtonElement>('.secret'), status=el('#secret-status')
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const actor=document.createElement('div')
  actor.className='scene-juan'
  actor.setAttribute('aria-hidden','true')
  actor.hidden=true
  const canvas=document.createElement('canvas')
  actor.append(canvas)
  const trail=document.createElementNS('http://www.w3.org/2000/svg','svg')
  const path=document.createElementNS(trail.namespaceURI!,'path') as SVGPathElement
  trail.classList.add('running-trail')
  trail.setAttribute('aria-hidden','true')
  trail.append(path)
  document.body.append(trail,actor)
  let screen=initial, started=0, entered=false, frame=0, lastPaint=0
  let draw:Awaited<ReturnType<typeof renderer>>|undefined
  let marker:SVGGraphicsElement|undefined, route:SVGPathElement|undefined, length=0
  let clicks=0, lastClick=-10, dash=-10, reaction=-10, delta=0
  let course=0, runClock=0, movingBack=false
  let hit={x:.5,y:.5}, fruitTarget={x:.38,y:.5}
  let departure:{from:Spot;to:Spot;start:number}|undefined
  let previous:Spot|undefined, origin:Spot|undefined, previousScroll=0
  let intro=0, wake=0
  let quote=''
  function say(words:string){
    if(words===quote) return
    quip.textContent=quote=words
  }
  function schedule(){
    if(draw&&!document.hidden&&!frame) frame=requestAnimationFrame(tick)
  }
  function change(name:Screen){
    const now=time()
    movingBack=screen==='beacon'&&name===initial
    origin=previous&&{...previous,y:previous.y+previousScroll}
    screen=name
    entered=true
    intro=movingBack?.63:0
    started=now
    reaction=dash=lastClick=-10
    clicks=0
    status.textContent=''
    route=marker=undefined
    if(screen==='beacon'){
      route=svg<SVGPathElement>('#park-loop')
      marker=svg<SVGGraphicsElement>('.where')
      length=route.getTotalLength()
      course=0
      runClock=now+.68
    }
    schedule()
  }
  function portion(by:number){
    reaction=time()
    lastClick=-10
    clicks=0
    delta=by
    schedule()
  }

  secret.title=calorie?'Tap the orange':'Tap the headphones'
  secret.setAttribute('aria-label',calorie?'Tap Juan’s orange three times':'Tap Juan’s headphones to sprint')
  secret.addEventListener('click',()=>{
    const now=time()
    if(calorie){
      reaction=-10
      clicks=now-lastClick>2||clicks>=3?1:clicks+1
      lastClick=now
      status.textContent=clicks===3?'Juan hid the orange behind his back.':(3-clicks)+' more '+(clicks===2?'tap':'taps')+'…'
    }else{
      dash=now
      status.textContent='Juan is sprinting!'
    }
    schedule()
  })

  connectPages(()=>!!draw,link=>{
    const dest=link.matches('.next-project')?link.querySelector('.icon')!:el('.brand')
    const to=center(dest)
    const from=previous&&previous.y>0&&previous.y<innerHeight+80?previous:
      {x:to.x+(link===next?-90:100),y:to.y+60,size:130}
    departure={from,to:{...to,size:0},start:time()}
    schedule()
  },()=>{departure=undefined;schedule()})

  function tick(ms:number){
    frame=0
    if(!draw||document.hidden) return
    const now=ms/1000, reduced=motion.matches
    const box=art.getBoundingClientRect(), device=phone.getBoundingClientRect()
    const h=masthead.offsetHeight
    const room=innerHeight-h
    const mobile=innerWidth<=760
    // Use the unrotated layout for the seat. Pointer tilt only affects the
    // places where Juan actually makes contact with the phone.
    const side=phone.offsetLeft
    const baseSize=Math.min(box.height*.565,side*1.91,Math.max(148,room*.88),346)
    const track=box.top+box.height*.5+Math.min(box.width*(mobile?.165:.305),box.height*.32)
    const ground:Spot={x:box.left+side*.48,y:citrus?box.bottom-citrus.offsetWidth*.66:track,size:baseSize}
    const ready=screen===initial
    if(!entered&&ground.y-baseSize*.15<innerHeight&&box.bottom>h){
      entered=true
      started=now
      intro=arrival?.69:.48
    }
    const age=Math.max(0,now-started)
    const sprinting=now-dash<2.55
    const taps=now-lastClick
    const fromPhone=origin&&{...origin,y:origin.y-scrollY}
    const roomForIntro=box.top>h-120
    let spot=ground, move:Move=calorie?'sit':'rest', u=reduced?.16:cycle(age,4.25)
    let caption='',shadow=1,seat=calorie?1:0,mirror=false
    const elapsed=Math.max(0,age-intro)
    // All actions follow the actual demo state. Rapid changes interrupt
    // gestures without queuing callbacks against an old phone screen.
    if(ready&&age<intro&&!reduced&&roomForIntro){
      const from=movingBack&&fromPhone?fromPhone:{x:device.left+device.width*.42,y:device.top+device.height*.58,size:8}
      u=ease(0,intro,age)
      spot=between(from,ground,u,baseSize*.61)
      move='jump'
      shadow=0
    }else if(calorie){
      if(screen==='meal'&&age<1.27&&reaction<started&&!reduced){
        const a=center(el('.scan-target'))
        const peek=ease(0,.34,age)-ease(.69,1.27,age)
        spot=between(ground,{x:a.x,y:a.y+baseSize*.15,size:baseSize*.54},peek,baseSize*.39)
        u=age/1.27
        move='scan'
        shadow=1-peek
        if(age>.32&&age<1.07) caption='Me?'
      }else if(now-reaction<1.18){
        u=reduced?.5:clamp((now-reaction)/1.02)
        move=delta>0?'more':'less'
        caption=delta>0?'Seconds!':'We’re sharing?'
        if(!reduced&&delta>0) spot={...ground,y:ground.y-arc(clamp(u*1.68))*baseSize*.16}
      }else if(screen==='diary'&&age<2.42&&lastClick<started){
        move='eat'
        u=reduced?.25:clamp(age/2)
        if(age>.42) caption='I was going to log that.'
      }else if(clicks===3&&taps<2.5){
        move='hide'
        u=reduced?.5:taps/2.5
        caption='What orange?'
      }else if(taps<.8){
        move='peek'
        u=reduced?.4:clamp(taps/.65)
        caption=clicks===1?'Hey.':'Last chance…'
      }else if(ready&&elapsed<2.7&&elapsed>.32&&!reduced&&lastClick<started){
        caption='Is it lunch yet?'
      }
    }else if(screen==='beacon'&&route&&marker){
      // Same projected SVG track and location pin. Reading the transformed pin
      // also accounts for the device's pointer tilt and current aspect ratio.
      // A sprint changes speed from the current point, even mid-wave.
      course=(course+Math.max(0,now-runClock)*(sprinting?2.7:1))%8.5
      runClock=Math.max(runClock,now)
      if(sprinting&&course>=3.9&&course<5.05) course=5.05
      const hold=!reduced&&course>=3.9&&course<5.05
      const pct=reduced?.37:(course-Math.min(1.15,Math.max(0,course-3.9)))/7.35
      const at=route.getPointAtLength(length*pct)
      marker.setAttribute('transform','translate('+at.x+' '+at.y+')')
      const loc=center(marker)
      const target={x:loc.x,y:loc.y,size:device.width*.32}
      const jump=reduced?1:ease(0,.68,age)
      spot=between(fromPhone||ground,target,jump,baseSize*.56)
      move=jump<1?'jump':reduced?'rest':hold?'wave':sprinting?'sprint':'run'
      mirror=jump===1&&!hold&&route.getPointAtLength(length*pct+1).x<at.x
      u=reduced?.16:jump<1?jump:hold?(course-3.9)/1.15:cycle(age,sprinting?.23:.44)
      shadow=0
      if(hold) caption='Still here!'
      if(sprinting) caption='“Easy pace.”'
    }else if(screen==='recap'&&age<3.7&&!sprinting){
      const jump=reduced?1:clamp(age/.93)
      const edge={x:device.left,y:device.top+device.height*.49,size:baseSize*.49}
      spot=jump<.38
        ?between(fromPhone||ground,edge,ease(0,.38,jump),baseSize*.14)
        :between(edge,ground,ease(.44,1,jump),baseSize*.25)
      move=jump<1?'climb':'finish'
      u=jump<1?jump:reduced?.8:clamp((age-.93)/2.52)
      if(jump===1) caption='He said this would be a light jog.'
      shadow=ease(.85,1,jump)
    }else if(sprinting){
      move=reduced?'rest':'sprint'
      u=reduced?.16:cycle(now-dash,.23)
      caption='“Easy pace.”'
    }else if(ready&&!reduced){
      if(elapsed<2.98){
        move='warmup'
        u=elapsed/2.98
      }else{
        move='jog'
        u=cycle(elapsed,.68)
      }
      if(elapsed>1.9&&elapsed<4.6) caption='Just a light jog.'
    }
    // Keep every control usable until the phone header has scrolled away.
    const photo=inside.getBoundingClientRect()
    const end=next.getBoundingClientRect()
    const start=box.top-h+Math.max(box.height*.21,box.height-room+8)
    const rest=photo.top-h-Math.min(room*.23,Math.max(0,room-photo.height*.9))
    const progress=reduced?0:clamp(-start/Math.max(120,rest-start))
    let routeD=''
    if(progress>0){
      const landing:Spot={x:photo.x+photo.width*(calorie?.755:.53),y:photo.y+photo.height*.93,size:Math.min(242,photo.width*.46)}
      const lip={x:device.left-device.width*.09,y:device.bottom-6,size:baseSize*.72}
      seat=0
      if(calorie&&progress<.31){
        u=progress/.31
        spot=between(spot,lip,ease(0,1,u))
        move='slide'
        shadow=0
      }else if(progress<1){
        const travel=calorie?(progress-.31)/.69:progress
        if(calorie){
          u=ease(0,1,travel)
          spot=between(lip,landing,u,baseSize*.55)
          move='jump'
        }else{
          const startX=mix(spot.x,ground.x,ease(0,.28,progress))
          const startY=mix(spot.y,ground.y,ease(0,.28,progress))
          const dx=mobile?Math.min(72,box.width*.19):0
          routeD='M'+startX+' '+startY+' C'+(startX+dx)+' '+(startY+120)+' '+(landing.x-dx)+' '+(photo.y-70)+' '+landing.x+' '+landing.y
          path.setAttribute('d',routeD)
          const at=path.getPointAtLength(path.getTotalLength()*travel)
          spot={x:at.x,y:at.y,size:mix(spot.size,landing.size,travel)}
          move='run'
          mirror=!mobile
          u=cycle(travel*5,1)
        }
        shadow=0
      }else{
        spot=landing
        u=cycle(now,4.25)
        move=calorie?'sit':'rest'
        seat=calorie?1:0
      }
      const exit=ease(innerHeight-8,innerHeight-end.height*.96,end.top)
      if(exit>0){
        const arrow=center(next.querySelector('.icon')!)
        const target={x:arrow.x-(mobile?0:Math.min(120,end.width*.15)),y:arrow.y+(mobile?-33:end.height*.32),size:Math.min(166,end.height*(mobile?.59:.82))}
        // Pass under the store link. In a single column the photo is already
        // offscreen here, so pop up directly beside the next-project arrow.
        if(mobile){
          spot=between({...target,y:end.bottom,size:0},target,exit,36)
        }else{
          const edge={x:photo.right-72,y:target.y,size:target.size}
          spot=exit<.49?between(spot,edge,exit/.49):between(edge,target,(exit-.49)/.51,24)
        }
        u=exit===1?cycle(now,2):exit
        move=exit===1?'wave':'jump'
        seat=0
        shadow=exit===1?1:0
        routeD=''
      }
      mirror=move==='run'&&mirror
      caption=''
    }
    if(departure){
      u=ease(0,.46,now-departure.start)
      spot=between(departure.from,departure.to,u,Math.min(96,room*.16))
      move='jump'
      caption=routeD=''
      shadow=seat=0
    }
    if(!routeD) path.removeAttribute('d')
    previous=spot
    previousScroll=scrollY
    const {size,x,y}=spot
    const shown=(entered||progress>0||!!departure)&&y>h-10&&y-size*.9<innerHeight&&size>1
    actor.hidden=!shown
    if(shown){
      const left=x-size/2,top=y-size*4.65/5.3
      actor.style.transform='translate3d('+left+'px,'+top+'px,0) scale('+size/300+')'
      actor.style.setProperty('--ground',String(shadow))
      actor.style.setProperty('--seat',(-98*seat)+'%')
      actor.classList.toggle('dashing',move==='sprint')
      canvas.style.transform=mirror?'scaleX(-1)':''
      const animated=move!=='rest'&&move!=='sit'
      if(actor.dataset.move!==move||(!reduced&&now-lastPaint>1/(animated?60:24))){
        hit=draw(move,u,reduced?1.2:now)
        actor.dataset.move=move
        lastPaint=now
      }
      // Don't make visitors chase the fruit between taps or the ear during
      // a stride. Follow individual poses again after the interaction.
      if(move==='sit'&&clicks===0) fruitTarget=hit
      const hand=move==='sit'||move==='peek'||move==='hide'?fruitTarget:hit
      const target=move==='jog'?{x:.355,y:.34}:hand
      const hitX=mirror?1-target.x:target.x
      secret.style.left=left-box.left+size*hitX+'px'
      secret.style.top=top-box.top+size*target.y+'px'
      secret.style.width=secret.style.height=Math.max(44,(calorie?.2:.16)*size)+'px'
      if(!calorie) secret.style.setProperty('--other-ear',(hitX>.5?-.33:.33)*size+'px')
    }
    const unavailable=!shown||progress>0||!!departure||move==='jump'||move==='scan'||move==='slide'||move==='climb'
    secret.hidden=unavailable
    if(shown&&caption){
      quip.style.left=Math.max(ground.x-box.left,box.width*.145)+'px'
      quip.style.top=Math.max(58,ground.y-box.top-baseSize*.86-8)+'px'
    }
    say(shown?caption:'')
    if((shown&&!reduced)||departure) schedule()
    else if(reduced&&(caption||move==='eat')){
      clearTimeout(wake)
      wake=window.setTimeout(schedule,200)
    }
  }
  document.addEventListener('visibilitychange',schedule)
  window.addEventListener('scroll',schedule,{passive:true})
  window.addEventListener('resize',schedule)
  motion.addEventListener('change',schedule)
  new ResizeObserver(schedule).observe(el('main'))
  renderer(canvas).then(render=>{draw=render;schedule()}).catch(err=>console.warn('Could not load Juan',err))
  return {change,portion}
}
