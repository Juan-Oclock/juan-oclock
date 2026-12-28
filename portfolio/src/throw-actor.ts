import { Vector3 as V } from 'three'
import { expression } from './portrait'
import { grain,volume } from './jump-renderer'
import {clamp,mix} from './throw-motion'

type C=CanvasRenderingContext2D
type Pose={
  dive:number, height:number, wind:number, close:number, lift:number, tumble:number,
  mood:number, shades:number, gaze:number, down:number, blink:number, float:number,
}

function ellipse(c:C,x:number,y:number,w:number,h:number,fill:string|CanvasGradient) {
  c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fillStyle=fill;c.fill()
}
export async function image(url:string){
  const img=new Image()
  img.src=url
  await img.decode()
  return img
}

export function makeFace(c:C,source:HTMLImageElement){
  const headShape=new Path2D('M351 0H967V454H821L807 426Q801 452 761 470Q700 526 615 535H351Z')
  const bare=new Path2D('M439 219L392 186L416 106L453 131L491 122L485 89L531 90L608 67Q731 13 831 122L846 214Q762 229 808 417Q777 535 610 531Q504 522 495 410L460 290Z')
  const pads=new Path2D('M360 295H459L492 392L533 510H360Z M773 213L929 210L970 447L817 449Q776 395 791 300Q796 231 851 215Z')
  // Interpolate the neutral skin across the original smile in portrait space.
  // Keep the surrounding cheek and nose texture when Juan changes expression.
  const lips=document.createElement('canvas')
  lips.width=198;lips.height=94
  const skin=lips.getContext('2d')!
  skin.translate(99,47);skin.rotate(.34);skin.translate(-625,-432)
  skin.drawImage(source,0,0,1254,1254)
  const patch=skin.getImageData(0,0,lips.width,lips.height)
  const pixels=patch.data
  for(let x=0;x<198;x++){
    const u=(x-99)/73
    const top=Math.round(47-22*u*u)
    const bottom=top+35
    for(let y=0;y<94;y++){
      const i=(y*198+x)*4
      const v=clamp((y-top)/(bottom-top))
      const opacity=clamp((1-Math.abs(u))*7)*clamp(Math.min(y-top,bottom-y)/6)
      for(let j=0;j<3;j++){
        const shade=mix(pixels[(top*198+x)*4+j],pixels[(bottom*198+x)*4+j],v)
        pixels[i+j]=mix(pixels[i+j],shade,opacity)
      }
    }
  }
  skin.putImageData(patch,0,0)
  const glasses=Array.from(document.querySelectorAll('.shades svg path'),el=>new Path2D(el.getAttribute('d')!))
  function headphones(offset:number) {
    c.save()
    c.translate(0,-offset*187)
    c.lineCap='round'
    for(const [width,tone] of [[46,'#ac2e06'],[39,'#eb480b'],[26,'#ff590d'],[6,'#ff8137']] as const){
      c.beginPath()
      c.moveTo(420,320)
      c.bezierCurveTo(372,-7,808,-70,875,236)
      c.strokeStyle=tone;c.lineWidth=width;c.stroke()
    }
    c.clip(pads)
    c.drawImage(source,0,0,1254,1254)
    c.restore()
  }
  return function face(p:Pick<Pose,'lift'|'gaze'|'down'|'blink'|'mood'|'shades'>){
    c.save()
    c.translate(-665,-276)
    if(p.lift>.002){
      ellipse(c,649,195,196,149,'#201814')
      const ear=c.createRadialGradient(828,346,3,802,343,56)
      ear.addColorStop(0,'#ae5635');ear.addColorStop(.6,'#f59a5f');ear.addColorStop(1,'#c97444')
      ellipse(c,801,343,46,64,ear)
      c.save();c.clip(bare)
      c.drawImage(source,0,0,1254,1254)
      c.restore()
      headphones(p.lift)
    }else{
      c.save();c.clip(headShape);c.drawImage(source,0,0,1254,1254);c.restore()
    }
    expression(c,p.gaze,p.down,p.blink,p.blink,1+.06*Math.max(p.mood,0))
    if(Math.abs(p.mood)>.01){
      c.save()
      c.translate(625,432);c.rotate(-.34)
      // Blend the neutral smile into a gasp or a disappointed frown.
      c.globalAlpha=clamp(Math.abs(p.mood)*2)
      c.drawImage(lips,-99,-47)
      c.translate(0,17)
      if(p.mood>0){
        const h=38*p.mood
        const inside=c.createLinearGradient(0,-h,0,h)
        inside.addColorStop(0,'#200f0d');inside.addColorStop(.7,'#52180e');inside.addColorStop(1,'#b44928')
        ellipse(c,0,6,33,h+4,'#b85d38')
        ellipse(c,0,6,29,h,inside)
        ellipse(c,0,6+h*.62,16,h*.25,'#d46a57')
      }else{
        c.lineWidth=6;c.lineCap='round';c.strokeStyle='#7e3621'
        c.beginPath();c.moveTo(-39,19);c.quadraticCurveTo(0,-12,39,16);c.stroke()
      }
      c.restore()
    }
    if(p.shades>0){
      c.save()
      c.translate(608,340-520*(1-p.shades));c.rotate(-.28);c.scale(2.99,2.99);c.translate(-54,-22)
      c.fillStyle='#121112';c.fill(glasses[0]);c.strokeStyle='#ffffff77';c.lineWidth=2.5;c.stroke(glasses[1])
      c.restore()
    }
    c.restore()
  }

}

export async function makeActor(c:C){
  const source=document.querySelector<HTMLImageElement>('.portrait img')!
  const [shoe,hand]=await Promise.all([image('/images/strings/shoe.webp'),image('/images/strings/hand.webp'),source.decode()])
  const cloth=c.createPattern(grain(),'repeat')!
  const face=makeFace(c,source)
  return (p:Pose)=>{
    const d=p.dive,reach=p.close, wind=p.wind
    // Pivot the torso about the pelvis and solve the bent limbs in camera space.
    const hip=new V(mix(1151,1141,d),mix(411,385,d)+p.height*.5+p.float+wind*22,0)
    const frame={zoom:1,project:(v:V)=>{
      const k=3600/(3600-v.z)
      return new V(hip.x+(v.x-hip.x)*k,hip.y+(v.y-hip.y)*k,v.z)
    }}
    function point(x:number,y:number,a:number,b:number,z:number){
      return new V(mix(x,a,d),mix(y,b,d)+p.height*.7+p.float+wind*22,z)
    }
    function skin(a:V,b:V,r:number,end:number,mat:Parameters<typeof volume>[8],capA=.55,capB=.55,fold=0){
      volume(c,frame,false,cloth,a,b,r,end,mat,capA,capB,fold)
    }
    function stamp(img:HTMLImageElement,where:V,w:number,angle:number,x:number,y:number,flip=false){
      const at=frame.project(where)
      c.save();c.translate(at.x,at.y);c.rotate(angle);c.scale(flip?-1:1,1)
      c.drawImage(img,-x*w,-y*w,w,w*img.height/img.width);c.restore()
    }
    const chest=point(1118,301,1032,307,15)
    const head=point(1080,191,989,168,94)
    head.y+=wind*7-Math.min(0,p.height)*.69+50*p.lift
    const roll=.12+d*.116+p.tumble*.42+wind*.09
    const leg=(front:boolean)=>{
      const start=hip.clone().add(new V(front?37:-31,0,front?39:-62))
      const knee=front?point(1211,459,1251,431,70):point(1068,448,1231,344,-81)
      const ankle=front?point(1258,482,1315,439,50):point(1039,481,1318,279,-92)
      knee.y+=wind*15-p.tumble*32
      ankle.y-=p.float*(1-d)+wind*22+p.tumble*(front?26:81)
      ankle.y+=d*(front?12:-12)*Math.sin(p.float*.22)
      const angle=front?mix(-.23,-.52,d):mix(.32,-1.88,d)
      skin(start,knee,64,58,'trousers',.7,.95,2.6)
      skin(knee,ankle,58,42,'trousers',.86,.2,3)
      skin(knee.clone().lerp(ankle,.66),ankle,36,28,'skin')
      stamp(shoe,ankle,front?152:146,angle,.62,.16,front)
      skin(knee.clone().lerp(ankle,.53),knee.clone().lerp(ankle,.78),54,53,'rib',.34,.39)
    }
    const arm=(near:boolean)=>{
      const a=near?point(1200,334,1091,383,69):point(1051,322,958,260,-60)
      const wrist=near?point(1044,394,844,322,190):point(938,317,780,210,-12)
      wrist.y+=p.height*.3-(near?19:-28)*reach-18*wind
      wrist.x+=reach*4
      if(p.lift>0){
        const u=clamp(p.lift*3)
        wrist.lerp(head.clone().add(new V(near?157:-147,68-105*p.lift,100)),u)
      }
      const delta=wrist.clone().sub(a)
      const axis=new V(-delta.y,delta.x,0).normalize()
      const bend=Math.sqrt(Math.max(0,134**2-delta.lengthSq()*.25))
      const elbow=a.clone().lerp(wrist,.47).addScaledVector(axis,-bend*(near?.74:.55))
      elbow.y-=d*(near?0:77)
      elbow.z+=near?24:-25
      skin(a,elbow,38,39,'skin',.86,1)
      skin(elbow,wrist,39,23,'skin',.98,.37)
      const dir=Math.atan2(wrist.y-elbow.y,wrist.x-elbow.x)
      const angle=dir-Math.PI+(near?.1:.04)
      stamp(hand,wrist,near?182:179,angle,.75,.51)
      skin(a,a.clone().lerp(elbow,.62),55,49,'shirt',.93,.44,1.8)
      skin(a.clone().lerp(elbow,.51),a.clone().lerp(elbow,.69),51,51,'rib',.15,.19)
      if(near){
        skin(elbow.clone().lerp(wrist,.68),elbow.clone().lerp(wrist,.93),33,31,'watch',.17,.2)
        const at=frame.project(elbow.clone().lerp(wrist,.81))
        c.save();c.translate(at.x,at.y);c.rotate(angle+.23)
        ellipse(c,0,0,24,29,'#151212');ellipse(c,0,-2,21,27,'#504847');ellipse(c,0,-2,18,24,'#1b191b')
        c.strokeStyle='#90887b';c.lineWidth=2;c.beginPath();c.moveTo(-9,-10);c.lineTo(0,-1);c.lineTo(4,-14);c.stroke()
        c.restore()
      }
    }
    const center=frame.project(head)
    c.save()
    c.translate(hip.x,hip.y);c.rotate(-p.tumble*.46);c.translate(-hip.x,-hip.y)
    leg(false)
    arm(false)
    skin(hip,chest,90,98,'shirt',.68,.64,3.1)
    leg(true)
    skin(chest.clone().lerp(hip,.72),hip,97,95,'shirt',.22,.27,3)
    const neck=chest.clone().lerp(head,.5)
    skin(chest,neck,41,42,'skin')
    c.save();c.translate(center.x,center.y);c.rotate(roll)
    const scale=mix(.50,.553,d)
    c.scale(scale,scale);face(p);c.restore()
    arm(true)
    c.restore()
  }
}
