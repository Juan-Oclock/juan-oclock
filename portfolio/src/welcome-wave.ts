import { Vector3 as V } from 'three'
import { ease, mix } from './choreography'
import { grain, volume } from './jump-renderer'
import { image, makeFace } from './throw-actor'

// The hero illustration supplies the seated pose, face, and foreground laptop.
// The far arm pivots behind the lid so there's no switch to a standing avatar.
export async function prepareWave(source:HTMLImageElement, shades:boolean) {
  const [palm] = await Promise.all([image('/images/strings/hand.webp'),source.decode()])
  const canvas = document.createElement('canvas')
  canvas.width=canvas.height=1254
  canvas.className='wave-art'
  canvas.setAttribute('aria-hidden','true')
  const c=canvas.getContext('2d')!
  const face=makeFace(c,source)
  const fabric=c.createPattern(grain(),'repeat')!
  const frame={zoom:1, project:(p:V)=>{
    const k=3200/(3200-p.z)
    return new V(436+(p.x-436)*k,650+(p.y-650)*k,p.z)
  }}
  const layer=document.createElement('canvas')
  layer.width=layer.height=1254
  const body=layer.getContext('2d')!
  body.save()
  const torso=new Path2D('M0 541H600L630 531L748 479L793 444H1254V1254H0Z')
  body.clip(torso)
  body.drawImage(source,0,0)
  body.restore()
  const neck=body.createLinearGradient(713,451,736,542)
  neck.addColorStop(0,'#5f301c');neck.addColorStop(.68,'#964922');neck.addColorStop(1,'#bb6838')
  body.fillStyle=neck
  body.fill(new Path2D('M630 531L625 475L787 417L795 451Q741 511 630 531Z'))

  const lid=new Path2D('M162 615L418 629Q434 633 440 664L490 860L471 891L160 867Z')
  const nearHand=new Path2D('M523 878Q525 832 557 798L584 795L597 884Z')
  const inset=new Path2D('M453 719Q493 700 537 735L563 805L530 865L470 852Z')
  function raiseArm(level:number,seconds:number) {
    const wave=Math.sin((seconds-1.18)*10.5)*level
    const shoulder=new V(554,625,-65)
    const elbow=new V(465-100*level,739-47*level,-18)
    const wrist=new V(418-143*level+38*wave,764-245*level+8*wave,18+55*level)
    c.save()
    // The shirt behind his resting fingers becomes visible as he lifts his arm.
    c.globalAlpha=ease(.01,.29,level)
    const cloth=c.createLinearGradient(464,739,533,851)
    cloth.addColorStop(0,'#2b2626');cloth.addColorStop(.89,'#100e0e');cloth.addColorStop(1,'#403636')
    c.fillStyle=cloth;c.fill(inset);c.fillStyle=fabric;c.fill(inset)
    volume(c,frame,false,fabric,shoulder.clone().lerp(elbow,.58),elbow,68,63,'skin')
    volume(c,frame,false,fabric,elbow,wrist,65,39,'skin',.98,.53)
    volume(c,frame,false,fabric,shoulder,shoulder.clone().lerp(elbow,.68),87,83,'shirt',.58,.26,3)
    volume(c,frame,false,fabric,shoulder.clone().lerp(elbow,.56),shoulder.clone().lerp(elbow,.72),85,84,'rib',.14,.12)
    const anchor=frame.project(wrist)
    const width=mix(189,259,level)
    c.save()
    c.translate(anchor.x,anchor.y)
    c.rotate(-1.38*(1-level)-.16*level+.32*wave)
    c.scale(-1,1)
    c.rotate(Math.PI/2)
    c.drawImage(palm,-.76*width,-.50*width,width,width)
    c.restore()
    for(const mask of [lid,nearHand]){
      c.save();c.clip(mask);c.drawImage(source,0,0);c.restore()
    }
    c.restore()

    const emphasis=ease(1.06,1.26,seconds)-ease(2.1,2.34,seconds)
    if(!emphasis)return
    c.save()
    c.translate(98+12*wave,436)
    c.scale(emphasis,emphasis)
    c.beginPath()
    c.moveTo(0,0);c.quadraticCurveTo(-25,-9,-49,-36)
    c.moveTo(-6,42);c.lineTo(-69,39)
    c.moveTo(2,78);c.lineTo(-34,96)
    c.lineWidth=11;c.lineCap='round';c.strokeStyle='#ff581a';c.stroke()
    c.restore()
  }
  const duration=3.75
  function draw(t:number) {
    const lift=ease(.65,1.16,t)-ease(2.37,2.92,t)
    const look=ease(.38,.79,t)
    const settle=ease(2.72,duration,t)
    const nod=Math.sin((t-.42)*5)*Math.PI*.013*look
    const tilt=(-.127*(1-look)+.072*look+nod)*(1-settle)
    const blink=(center:number)=>1-ease(.017,.115,Math.abs(t-center))
    c.clearRect(0,0,1254,1254)
    c.drawImage(layer,0,0)
    if(lift>0)raiseArm(lift,t)
    c.save()
    c.translate(699,473+10*(1-look)-7*lift)
    c.rotate(tilt)
    c.translate(-699,-473)
    c.translate(665,276)
    face({
      lift:0, gaze:mix(-.76,.47,look)-.84*settle, down:mix(.99,-.14,look)+.99*settle,
      blink:Math.max(blink(.47),blink(2.62)), mood:0, shades:Number(shades),
    })
    c.restore()
  }
  return {canvas,draw,duration}
}
