import type { Pose } from './juan'

export const clamp=(x:number)=>Math.max(0,Math.min(1,x))
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t
export function ease(a:number,b:number,value:number) {
  const t=clamp((value-a)/(b-a))
  return t*t*(3-2*t)
}
export const el=<T extends HTMLElement=HTMLElement>(selector:string)=>document.querySelector<T>(selector)!
const point=(x:number,y:number,size:number)=>({x,y,size})
type Mark=ReturnType<typeof point>
function between(a:Mark,b:Mark,t:number):Mark {
  return point(mix(a.x,b.x,t),mix(a.y,b.y,t),mix(a.size,b.size,t))
}
function rect(selector:string) {
  const {left,top,width,height}=el(selector).getBoundingClientRect()
  return {x:left,y:top+scrollY,w:width,h:height}
}

// All marks use page coordinates and the actor's ground contact, independent
// of viewport scrolling. Measure only when the layout or selected view changes.
export function measure() {
  const hero=rect('.portrait'), a=rect('.calorie .art'), b=rect('.taqvo .art')
  // The portrait's entrance animation translates it for the first 790 ms.
  // Measure its resting bottom against the stationary scene instead.
  const scene=rect('.scene')
  hero.y=scene.y+scene.h-hero.h
  const list=el('.work').dataset.layout==='list'
  const photo=rect('.photos'), seat=rect('.seat'), face=rect('.face-mark')
  const contact=rect('.landing'), clip=rect('.clip'), header=el('.masthead').offsetHeight
  const trail=document.querySelector<SVGPathElement>('.trail path')!
  const length=trail.getTotalLength()
  const small=innerWidth<=760
  const size=Math.min(218,a.w*.39)
  const dock=point(hero.x+hero.w*.53,hero.y+hero.h*.98,hero.h*1.27)
  const room=innerHeight-header
  const desk=point(dock.x,dock.y-hero.h*.09,Math.min(338,hero.w*.95,room*.78))
  const edge=point(a.x+a.w*(small?.67:.895),a.y+(small?size*.55:2),small?size*.84:size)
  const orange=point(a.x+a.w*.325,a.y+a.h*.783,size)
  const sofaSize=Math.min(photo.w*.613,353)
  const sofa=point(seat.x,seat.y+sofaSize*.174,sofaSize)
  const real=point(face.x,face.y+sofaSize*.57,sofaSize)
  const lip=point(clip.x+clip.w*.576,clip.y+clip.w*.047,photo.w*.423)
  const hello=point(contact.x+contact.w*.5,contact.y+contact.h,contact.h*1.25)
  if(list) {
    const first=rect('.calorie'),second=rect('.taqvo')
    Object.assign(edge,point(first.x+first.w*.65,first.y,Math.min(146,first.h*1.1)))
    Object.assign(orange,point(a.x+a.w*.56,a.y+a.h,Math.min(175,a.h*1.2)))
    Object.assign(b,{x:second.x,w:b.w*1.82,h:b.h*1.27})
  }
  function track(t:number){
    const u=trail.getPointAtLength(length*(.069+.294*t))
    return point(b.x+u.x/600*b.w,b.y+b.h-(400-u.y)*b.w/600,list?orange.size:Math.min(195,b.w*.34))
  }
  const maxY=Math.max(0,document.documentElement.scrollHeight-innerHeight)
  const at=(y:number,fraction:number)=>Math.min(maxY,Math.max(0,y-header-room*fraction))
  // React on the first pixel. On short phones the portrait can start below
  // the fold, so wait just long enough to see the seated character.
  const start=Math.max(0,hero.y+desk.size*.65+16-innerHeight)
  const launch=Math.max(start+Math.min(60,hero.h*.14),edge.y+24-innerHeight)
  const fruit=Math.max(launch+55,hero.y+hero.h*.45-header+35,at(orange.y,.78))
  const run=Math.max(fruit+62,at(b.y+b.h*.62,.403))
  const sit=Math.max(run+55,at(photo.y+photo.h*.54,.59))
  const exit=Math.min(maxY-8,Math.max(sit+96,at(photo.y+photo.h,.26),at(rect('.contact').y,.52)))
  // Leave room for the last line of each caption, including wrapped text on phones.
  function frameCopy(selector:string,focus:number,top:number){
    const text=rect(selector)
    return Math.max(focus,Math.min(at(text.y+text.h,.93),at(top,.06)))
  }
  const artY=frameCopy('.calorie .description',at(orange.y,.71),orange.y-orange.size)
  const runY=frameCopy('.taqvo .description',at(track(.5).y,.58),track(0).y-track(0).size)
  const aboutY=frameCopy('.bio',at(photo.y+photo.h*.552,.49),photo.y)
  return {header,small,hero,dock,desk,edge,orange,sofa,real,hello,lip,photo,track,maxY,start,launch,fruit,run,sit,exit,at,artY,runY,aboutY}
}
export type Layout=ReturnType<typeof measure>

// Positions for the optional guided tour. Normal scrolling never changes
// scrollTop. Each camera move follows the action, then holds for the gesture.
export function cameraY(m:Layout,t:number) {
  const {artY:art,runY:run,aboutY:about}=m
  const keys=[
    [0,0],[.7,m.at(m.dock.y,.54)],[1.78,art],[3.28,art],[4.32,run],
    [5.55,run],[6.78,about],[9.76,about],[11.15,m.at(m.hello.y,.69)],
  ]
  for(let i=1;i<keys.length;i++){
    if(t<=keys[i][0]) return mix(keys[i-1][1],keys[i][1],ease(keys[i-1][0],keys[i][0],t))
  }
  return keys[keys.length-1][1]
}

// Keep the opening arc below the sticky header during a fast swipe. The
// takeoff point can follow the viewport, then the feet settle on the card.
function opening(m:Layout) {
  const top=scrollY+m.header+16, bottom=scrollY+innerHeight-16
  const lift=Math.min(m.desk.size*.45,(bottom-top)*.24)
  function framed(mark:Mark,reserve:number) {
    const floor=top+mark.size*.84
    const y=Math.min(bottom,Math.max(mark.y,floor+reserve))
    return point(mark.x,y,mark.size)
  }
  const desk=framed(m.desk,lift*.75)
  const edge=framed(m.edge,lift*.35)
  // Shorten the arc when a fast scroll has already lifted the landing spot.
  const headroom=(mark:Mark)=>Math.max(0,mark.y-top-mark.size*.84)
  const height=Math.min(lift,.45*(headroom(desk)+headroom(edge)))
  return {top,bottom,desk,edge,height}
}

export function action(m:Layout,p:Pose,t:number,now:number,thanks:number) {
  const e=(a:number,b:number)=>ease(a,b,t)
  const bell=(a:number,b:number)=>Math.sin(Math.PI*clamp((t-a)/(b-a)))
  let spot=m.desk, shadow=1, opacity=1, clip=1, question=0, pop=0
  function jump(a:Mark,b:Mark,start:number,end:number,height:number) {
    const u=clamp((t-start)/(end-start))
    const air=4*u*(1-u)
    spot=between(a,b,e(start,end))
    spot.y=mix(a.y,b.y,u)-air*height
    p.leap=Math.sqrt(air)
    p.crouch=bell(start-.16,start)+.76*bell(end,end+.2)
    p.tilt=(a.x>b.x?1:-1)*.154*air
    p.nod=.16*air
    shadow=1-clamp(air*5)
  }
  if(t<1.57) {
    const {top,bottom,desk,edge,height}=opening(m)
    const shrink=e(0,.36)
    const hero=el('.portrait')
    // Keep the laptop large enough to read as the lid folds.
    const seated=Math.min(m.hero.w,bottom-top)
    const scale=Math.min((bottom-top)/m.hero.h,mix(1,seated*.65/m.hero.h,shrink))
    const feet=Math.max(mix(m.dock.y,desk.y,shrink),top+m.hero.h*.98*scale)
    hero.style.transformOrigin='53% 98%'
    hero.style.transform='translateY('+(feet-m.dock.y)+'px) scale('+scale+')'
    const match=e(.34,.434)
    hero.style.opacity=String(1-match)
    opacity=match
    p.lid=1-e(.46,.78)
    p.laptop=1-e(.78,1.014)
    p.yaw=-.48+.19*e(.8,1.4)
    p.look=.21*(1-e(.6,.86))
    p.sit=1-e(.8,1.09)
    jump(desk,edge,.88,1.57,height)
    if(t<.88) p.crouch=bell(.78,.88)
    spot.size=mix(seated,spot.size,e(.52,.88))
    spot.y+=p.laptop*spot.size*.132
    p.nod+=.23*bell(.44,.84)
    p.tilt+=.075*p.laptop
    pop=.96*bell(.78,1.072)
  } else if(t<2.31) {
    const {edge}=opening(m)
    jump(edge,m.orange,1.775,2.31,88)
    p.crouch+=.74*bell(1.57,1.76)
    p.yaw=-.29+.29*e(1.9,2.31)
  } else if(t<3.51){
    spot=m.orange
    p.crouch=.76*bell(2.31,2.51)
    p.fruit=e(2.36,2.62)-e(3.2,3.5)
    p.bite=e(2.7,2.97)-e(3,3.28)
    p.lean=.17*bell(2.32,2.65)
    p.look=-.34*bell(2.37,3.02)+.65*e(3.13,3.51)
    p.nod=.22*p.bite
    p.wink=bell(2.91,3.12)
    pop=.94*bell(2.94,3.22)
    p.tilt=.059*p.fruit
    p.crouch+=bell(3.35,3.51)
  } else if(t<5.62) {
    const progress=e(4.15,5.55)
    jump(m.orange,m.track(0),3.51,4.17,Math.min(m.orange.size*.98,187))
    if(t>=4.17) spot=m.track(progress)
    p.yaw=1.035*(e(3.51,4.07)-e(5.35,5.62))
    p.run=e(3.83,4.19)-e(5.36,5.61)
    p.lean=.184*p.run
    p.look=.65*(1-e(3.51,4.08))-.34*e(5.39,5.62)
    p.step=progress*Math.PI*6
    p.crouch+=bell(5.46,5.62)
  } else if(t<6.78){
    jump(m.track(1),m.sofa,5.62,6.53,Math.min(m.sofa.size*.59,165))
    p.look=-.34+.98*e(6.04,6.65)
    p.sit=e(6.18,6.54)
    p.yaw=.28*e(6.1,6.7)
    p.tilt+=.09*p.sit
    shadow*=1-.5*p.sit
  } else if(t<9.2) {
    const turn=e(7.21,7.59)
    const merge=e(8.15,8.69)
    spot=between(m.sofa,m.real,merge)
    spot.y-=bell(8.15,8.69)*m.sofa.size*.202
    p.sit=1
    p.yaw=.28-.37*turn
    p.look=.64-.97*turn
    p.nod=.277*turn
    p.point=e(7.37,7.65)-e(8.12,8.36)
    p.tilt=.09-.19*turn
    question=p.point
    opacity=1-e(8.55,8.89)
    shadow=.5*(1-merge)
    pop=.45*bell(8.56,8.94)
  } else if(t<10.71){
    const rise=e(9.34,9.86)
    const launch=10.04
    const perch=point(m.lip.x,m.lip.y+m.lip.size*.359,m.lip.size)
    jump(perch,m.hello,launch,10.71,Math.min(m.hello.size*1.18,265))
    spot.y+=(1-rise)*m.lip.size*.48
    spot.x+=Math.sin(t*45)*3*(1-rise)
    p.climb=rise*(1-e(launch,10.21))
    p.shades=1
    clip=mix(.877+(m.lip.y-spot.y)/spot.size,1,e(launch,10.27))
    shadow=0
    p.yaw=.23*rise
    opacity=e(9.21,9.3)
  } else {
    spot=m.hello
    p.crouch=.75*bell(10.71,10.94)
    p.yaw=.23-.14*e(10.71,11.22)
    p.remove=e(10.972,11.29)-e(11.35,11.68)
    p.shades=1-e(11.27,11.53)
    p.wave=e(11.64,11.81)-e(12.51,12.89)
    p.wink=bell(11.84,12.18)
    p.tilt=.12*p.wave
    if (t>=12.9){
      p.nod=.045*Math.sin(now*2.33)
      p.look=.29*Math.sin(now*1.76)
      p.wave=.88*Math.max(0,Math.sin(now*1.22))**10
    }
    if(thanks>=0) {
      p.wave=0
      p.thumb=ease(.76,1.05,thanks)-ease(2.76,3.14,thanks)
      p.tilt=.12*p.thumb
      p.wink=ease(.9,1,thanks)-ease(1.05,1.28,thanks)
    }
  }
  return {spot,clip,shadow,opacity,question,pop}
}
