import { action, cameraY, clamp, ease, el, measure, mix } from './choreography'
import { glasses } from './glasses'
import { arrival, center, connectPages, type Spot } from './journey'
import type { pose, Pose } from './juan'

const closed=.78, movie=7, end=9.1, finish=13
const svg=<T extends SVGElement=SVGElement>(selector:string)=>document.querySelector<T>(selector)!

export function startStory(){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const video=el<HTMLVideoElement>('.clip video')
  const afterHours=el<HTMLDialogElement>('.bedtime')
  const play=el<HTMLButtonElement>('.clip')
  const photos=el('.photos'), actor=el('.traveller'), hero=el('.portrait')
  const canvas=el<HTMLCanvasElement>('.traveller canvas')
  const guide=el<HTMLButtonElement>('.watch-story'), stop=el<HTMLButtonElement>('.skip-story')
  // Keep the stop control off the text at every scroll position.
  el('.talk').after(stop)
  const status=el('.story-status')
  const bonus=glasses(el('.photo-frame'),play,status)
  const dial=svg('.wall-clock'), short=svg('.short-hand'), long=svg('.long-hand')
  const signal=svg('.signal'), beam=svg<SVGPathElement>('.signal path'), spark=svg('.signal circle')
  const distance=beam.getTotalLength()
  const grip=el('.grip'), caption=el('.punchline'), flash=el('.shutter'), shadow=el('.footprint'), question=el('.question'), pop=el('.pop')
  const plane=el('.airmail')
  // Mark the punchlines on the same clock as the poses, in either direction.
  const accents = [
    [el('.sit-still'), .47, .77],
    [el('.first-bite'), 2.73, 3.14],
    [el('.couch'), 5.08, 5.58],
    [el('.three'), 6.54, 6.99],
    [el('.sign-off'), 11.62, 12.32],
  ] as const
  let draw:((p:Pose,time:number)=>void)|undefined, base:typeof pose
  let flight:{from:Spot;to:Spot;start:number;home:boolean}|undefined
  let lastSpot:Spot|undefined
  let layout=measure(), dirty=true, raf=0, prev=0, t=0, clock=0, sent=-1
  let directed=false, returning=false, returnY=0, returnTime=0
  let manual=false, paused=false, replay=false, keyboard=false, played=false, launched=false
  let blocked=false, playing=false, hintTime=0, first=true, pending=false
  let lastPhase=-1, returnFlight=0, lastIdle=0, thanks=-1
  const idling=()=>t===closed||t===1.72||t===3.26||t===5.62||t===finish
  const enabled=()=>!!draw&&!reduced.matches
  const stamp=()=>performance.now()/1000
  function schedule(){
    if(!raf&&!document.hidden) raf=requestAnimationFrame(tick)
  }
  function resize(){ dirty=true; schedule() }
  function button(){
    play.classList.toggle('played-once',played&&video.paused)
    play.setAttribute('aria-pressed',String(!video.paused))
    play.setAttribute('aria-label',!video.paused?'Pause video':played?'Replay video for the sunglasses surprise':'Play video')
  }
  function startMovie(){
    if(playing||blocked) return
    playing=true
    video.play().catch(()=>{
      if(!playing) return
      playing=false
      blocked=true
      button()
      schedule()
    })
  }
  function rewind(){
    playing=paused=manual=replay=launched=blocked=played=false
    video.pause()
    if(video.currentTime>0) video.currentTime=0
    play.style.rotate=''
    bonus.hide()
    button()
  }
  function endTour(){
    if(!directed) return
    directed=false
    stop.hidden=true
    guide.disabled=false
    schedule()
  }
  function cancelTour(){
    endTour()
    returning=false
    returnFlight=0
  }
  connectPages(enabled,link=>{
    cancelTour()
    const to=center(link.querySelector('.phone:not(.second)')!)
    const from=lastSpot && lastSpot.y>layout.header && lastSpot.y<innerHeight+50
      ? lastSpot : {x:to.x-link.clientWidth*.28,y:to.y+to.size*.32,size:Math.min(185,link.clientWidth*.44)}
    flight={from,to:{...to,size:0},start:stamp(),home:false}
    schedule()
  },()=>{flight=undefined;resize()})
  guide.addEventListener('click',()=>{
    if(!enabled()) return
    cancelTour()
    rewind()
    t=0
    directed=true
    guide.disabled=true
    stop.hidden=false
    stop.focus({preventScroll:true})
    schedule()
  })
  stop.addEventListener('click',endTour)
  for(const type of ['wheel','touchstart','pointerdown']){
    window.addEventListener(type,event=>{
      if(stop.contains(event.target as Node)) return
      cancelTour()
    },{passive:true})
  }
  window.addEventListener('keydown',e=>{
    if(['Escape','ArrowDown','ArrowUp','PageUp','PageDown','Home','End',' ','Tab'].includes(e.key)) cancelTour()
  })
  play.addEventListener('click',event=>{
    cancelTour()
    if(!video.paused) {
      paused=true
      playing=false
      video.pause()
    } else {
      if(played||video.ended||!paused){
        replay=played
        launched=false
        played=false
        keyboard=event.detail===0
        if(enabled()) t=movie
        bonus.hide()
        video.currentTime=0
      }
      manual=true
      paused=blocked=false
      startMovie()
    }
    button()
    schedule()
  })
  function giveShades(){
    if(!replay||launched) return
    launched=true
    bonus.launch(keyboard)
  }
  video.addEventListener('playing',button)
  video.addEventListener('pause',button)
  video.addEventListener('ended',()=>{
    played=true
    playing=false
    hintTime=stamp()+2.6
    giveShades()
    button()
    schedule()
  })
  video.addEventListener('timeupdate',()=>{
    if(video.currentTime>=1.84) giveShades()
  })
  function film(value:number){
    const hand=ease(.88,1.64,value)
    const drawLine=ease(.36,.93,value)
    dial.style.opacity=String(ease(.53,.92,value))
    short.setAttribute('transform','rotate('+(248+502*hand)+')')
    long.setAttribute('transform','rotate('+(71+1009*hand)+')')
    signal.style.opacity=String(ease(.34,.45,value)-ease(.98,1.32,value))
    beam.style.strokeDashoffset=String(1-drawLine)
    const at=beam.getPointAtLength(drawLine*distance)
    spark.setAttribute('transform','translate('+at.x+' '+at.y+')')
    flash.style.opacity=String(.84*(ease(1.53,1.739,value)-ease(1.739,2.033,value)))
    const display=ease(1.72,2.05,value)
    const hint=played&&stamp()>hintTime&&t<=end+.02
    photos.classList.toggle('show-hint',hint||bonus.active())
    caption.style.opacity=String(hint||bonus.active()?0:display)
    caption.style.scale=String(.74+.26*display)
    const hold=ease(9.19,9.42,t)-ease(10.014,10.125,t)
    grip.style.opacity=String(hold)
    grip.style.scale=String(.5+.5*hold)
    play.style.rotate=t>9.21&&t<9.98?Math.sin(t*46)*3*(1-ease(9.55,9.98,t))+'deg':''
  }

  function destination(){
    const {start,launch,fruit,run,sit,exit,maxY}=layout
    if(directed) return finish
    const y=scrollY
    if(y<=start) return 0
    if(manual&&y>layout.photo.y-innerHeight&&y<layout.photo.y+layout.photo.h-layout.header&&maxY-y>3) return end
    if(maxY-y<3||y>=exit) return finish
    if(y>=sit|| (played&&y>sit-100)) return end
    if(y>=run) return 5.62
    if(y>=fruit) return 3.26
    return y>=launch?1.72:closed
  }

  function advance(goal:number,dt:number){
    // The pointing sequence follows the actual video playback clock. Jumping
    // straight to a distant anchor never makes the visitor wait for earlier acts.
    if(!directed&&goal===end&&t<4.4&&scrollY>layout.sit+12) t=6.16
    if(t>=movie&&goal<movie) {
      if(playing||played||manual||paused||blocked) rewind()
      t=Math.min(t,6.88)
    }
    if(goal===finish&&t<end&&!directed) {
      playing=paused=manual=false
      video.pause()
      t=end
    }
    if(goal===end&&t>end) {
      if(!played) { t=movie; blocked=false }
      else t=Math.max(end,t-dt*3.4)
      return
    }
    if(t>=movie&&t<end&&goal>=end) {
      if(paused) return
      if(!played) startMovie()
      if(blocked) { t=Math.min(end,t+dt); return }
      t=played?end:movie+Math.min(2.099,video.currentTime)
      if(!video.paused&&video.currentTime>1.83) giveShades()
      return
    }
    if(goal===0&&t>1.52) t=1.52
    // Hand off to the hinged laptop promptly on a manual scroll. Keep the
    // slower camera timing for Play story and the original reverse motion.
    const speed=directed?1:goal<t?3.1:t<.44?2.8:goal-t>4?2.5:goal-t>2?1.48:1.1
    const next=t+Math.sign(goal-t)*Math.min(Math.abs(goal-t),dt*speed)
    t=t<movie&&next>=movie?movie:next
  }

  function render(thanks:number){
    if(!draw) return
    const p=base()
    const scene=action(layout,p,t,clock,thanks)
    const spot={...scene.spot}
    let {clip,shadow:shade,opacity,question:ask,pop:burst}=scene
    // One uninterrupted flight back to the laptop, without replaying the flash.
    if(returning&&returnFlight<1) {
      const u=returnFlight
      const arch=4*u*(1-u)
      const {hello,desk}=layout
      spot.x=mix(hello.x,desk.x,u)+arch*innerWidth*.117
      spot.y=mix(hello.y,desk.y+desk.size*.132,u)-arch*innerHeight*.26
      spot.size=mix(hello.size,desk.size,u)-arch*48
      p.leap=arch**.42
      p.crouch=0
      p.laptop=ease(.83,1,u)
      p.sit=p.laptop
      p.lid=0
      p.yaw=.09-.57*u
      p.tilt=-.19*arch
    }
    if(flight){
      const {from,to,start,home}=flight
      const elapsed=stamp()-start
      const u=clamp(elapsed/(home?.74:.46)), arch=4*u*(1-u)
      const travel=ease(0,1,u)
      Object.assign(p,base())
      p.leap=Math.sqrt(arch)
      p.tilt=.17*arch
      p.laptop=p.sit=home?ease(.71,1,u):0
      p.yaw=-.48*p.sit
      spot.x=mix(from.x,to.x,travel)
      spot.y=scrollY+mix(from.y,to.y,travel)-arch*Math.min(114,innerHeight*.12)
      spot.size=mix(from.size,to.size,home?travel:u*u)
      shade=ask=burst=0
      opacity=clip=1
      if(home&&u===1) {
        flight=undefined
        t=.808
      }
    }
    const {x,y,size}=spot
    const resting=t===0&&!flight
    lastSpot=resting||!opacity?undefined:{x,y:y-scrollY,size}
    const coversGuide=t>0&&t<=closed&&y-size*.132>layout.dock.y
    guide.disabled=directed||t>closed||scrollY>=layout.launch||coversGuide
    document.body.classList.toggle('in-motion',!!flight||t>closed||returning&&returnFlight<1)
    if(resting) {
      hero.style.removeProperty('transform')
      hero.style.removeProperty('opacity')
    }
    actor.hidden=resting||(!opacity&&!burst)
    hero.classList.toggle('departing',t>0&&!returning)
    if(!actor.hidden){
      actor.style.transform='translate3d('+(x-size/2)+'px,'+(y-scrollY-size*4.65/5.3)+'px,0) scale('+size/300+')'
      canvas.style.opacity=String(opacity)
      const bottom=clamp(clip)*100
      canvas.style.clipPath=clip<.999?'polygon(0 0,100% 0,100% '+(bottom+6)+'%,0 '+(bottom-6)+'%)':''
      const sitting=ease(6.32,6.62,t)-ease(8.21,8.63,t)
      shadow.style.transform='translateY('+(-144*sitting-132*p.laptop)+'%)'
      shadow.style.opacity=String((shade+.38*sitting)*opacity)
      question.style.opacity=String(ask)
      pop.style.opacity=String(burst)
      pop.style.transform='scale('+burst+') rotate('+burst*51+'deg)'
      if(y>scrollY&&y-size<scrollY+innerHeight&&(!idling()||t!==lastPhase||clock-lastIdle>1/25)){
        draw(p,clock)
        lastIdle=clock
      }
    }
    if(t!==lastPhase) {
      for(const [line,from,to] of accents){
        const progress=ease(from,to,t)
        if(lastPhase<0||progress!==ease(from,to,lastPhase)) line.style.setProperty('--written',String(progress))
      }
    }
    if((t>=movie&&(t!==lastPhase||t===end))||(lastPhase>=movie&&t<movie)) film(t-movie)
    lastPhase=t
    plane.hidden=thanks<0||thanks>1.05
    if(!plane.hidden){
      const from=el('.send').getBoundingClientRect()
      const u=ease(0,.96,thanks)
      const tx=mix(from.x+from.width*.7,x+.14*size,u)
      const ty=mix(from.y+16,y-scrollY-.36*size,u)-Math.sin(u*Math.PI)*140
      const heading=from.x>x?182-58*u:-40+56*u
      plane.style.transform='translate('+(tx-22)+'px,'+(ty-16)+'px) rotate('+heading+'deg) scale('+(1-ease(.77,.99,thanks))+')'
    }
  }
  function tick(now:number){
    raf=0
    if(document.hidden||afterHours.open||!enabled()) return
    // Time spent idle at the top should not skip the first frames of the close.
    const dt=Math.min(t===0?1/60:.06,(now-prev)/1000)
    prev=now
    clock+=dt
    if(dirty){
      // The original portrait itself can be scaled mid-take.
      const transform=hero.style.transform
      hero.style.transform='none'
      layout=measure()
      hero.style.transform=transform
      dirty=false
    }
    const goal=destination()
    if(first) {
      first=false
      if(goal===finish) t=10.62
      else if(goal===end) t=6.25
      else if(goal>0) t=Math.max(0,goal-1.25)
      if(arrival&&location.hash==='#top'&&goal===0){
        const desk=layout.desk
        flight={from:center(el('.brand')),to:{...desk,y:desk.y+desk.size*.132},start:stamp(),home:true}
      } else if(arrival&&location.hash==='#projects'&&goal>0){
        t=arrival.from==='taqvo'?5.62:3.26
      }
    }
    if(flight?.home&&scrollY>3) flight=undefined
    if(returning) {
      const duration=stamp()-returnTime
      returnFlight=ease(0,1.19,duration)
      window.scrollTo({top:returnY*(1-returnFlight),behavior:'instant'})
      t=returnFlight<1?1.25:.808*(1-ease(1.19,1.91,duration))
      if(t===0) {returning=false;returnFlight=0}
    } else if(!flight) {
      advance(goal,dt)
      if(directed) {
        window.scrollTo({top:cameraY(layout,t),behavior:'instant'})
        if(t>=finish) endTour()
      }
    }
    thanks=sent<0?-1:stamp()-sent
    render(thanks)
    if((goal!==t&&!paused)||flight||returning||directed||idling()||
      (played&&stamp()<hintTime+.2)||(thanks>=0&&thanks<3.25)) schedule()
  }
  el('.footer a').addEventListener('click',e=>{
    if(!enabled()||t<1||e.ctrlKey||e.metaKey||e.shiftKey) return
    e.preventDefault()
    endTour()
    rewind()
    returnY=scrollY
    returnFlight=0
    returnTime=stamp()
    returning=true
    history.replaceState(null,'','#top')
    el('.brand').focus({preventScroll:true})
    schedule()
  })
  function fallback(){
    endTour()
    rewind()
    document.body.classList.remove('with-juan','in-motion')
    actor.hidden=plane.hidden=guide.hidden=true
    hero.classList.remove('departing')
    hero.style.removeProperty('transform')
    hero.style.removeProperty('opacity')
    returning=false
    flight=undefined
    t=0
    first=true
    film(0)
  }
  async function enable(){
    if(reduced.matches) { fallback();return }
    if(pending) return
    pending=true
    try {
      if(!draw){
        const [rig]=await Promise.all([import('./juan'),el<HTMLImageElement>('.portrait img').decode()])
        if(reduced.matches) return
        base=rig.pose
        if(canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})) {
          draw=rig.createJuan(canvas)
          // Compile the laptop and character shaders while the canvas is hidden.
          draw({...base(),laptop:1,lid:1,sit:1},0)
        } else {
          // 12 fps render of the same joint rig, loaded only without WebGL.
          const sheet=new Image()
          sheet.src='/images/juan-motion.webp'
          await sheet.decode()
          canvas.width=canvas.height=240
          const context=canvas.getContext('2d')!
          draw=()=>{
            let frame=Math.min(156,Math.round(t*12))
            if(t===finish) frame=thanks>=.78&&thanks<3?167:156+Math.floor(clock*10)%10
            if(flight) frame=14
            context.clearRect(0,0,240,240)
            context.drawImage(sheet,frame%12*240,Math.floor(frame/12)*240,240,240,0,0,240,240)
          }
        }
        canvas.addEventListener('webglcontextlost',()=>{draw=undefined;fallback()},{once:true})
        canvas.addEventListener('webglcontextrestored',enable,{once:true})
      }
      if(reduced.matches) return
      document.body.classList.add('with-juan')
      guide.hidden=false
      resize()
    } catch(error) {
      console.warn('Using static portrait',error)
      fallback()
    } finally { pending=false }
  }
  reduced.addEventListener('change',enable)
  window.addEventListener('scroll',schedule,{passive:true})
  window.addEventListener('resize',resize)
  function visibility(){
    if(document.hidden||afterHours.open) { if(playing) video.pause() }
    else { if(playing){playing=false;startMovie()} schedule() }
  }
  document.addEventListener('visibilitychange',visibility)
  document.addEventListener('bedtimechange',()=>{
    if(afterHours.open) cancelTour()
    visibility()
  })
  new ResizeObserver(resize).observe(el('main'))
  el('.views').addEventListener('click',resize)
  document.fonts.ready.then(resize)
  void enable()
  return ()=>{ sent=stamp();if(enabled()&&destination()===finish) t=finish; schedule() }
}
