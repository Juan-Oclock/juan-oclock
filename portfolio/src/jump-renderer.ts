import { Vector3 as V } from 'three'
import { expression } from './portrait'
import { ease, mix } from './choreography'
import type { Frame, Limb } from './jump-motion'

type Ctx=CanvasRenderingContext2D
type ImageMap = { color: HTMLCanvasElement, ink:HTMLCanvasElement }
type Finish = 'skin'|'shirt'|'trousers'|'rib'|'watch'
const tau=Math.PI*2
const orange='#ff5108'
const canvas=(w:number,h:number)=>{
  const el=document.createElement('canvas')
  el.width=w; el.height=h
  return el
}

function line(c:Ctx,points:V[],stroke:string,width:number) {
  c.beginPath()
  points.forEach(({x,y},i)=>i ? c.lineTo(x,y) : c.moveTo(x,y))
  c.strokeStyle=stroke; c.lineWidth=width; c.stroke()
}

// Bake the pencil material once per texture. The outer boundary follows alpha,
// and local luminance changes preserve the curls, ear pads, laces and fingers.
function material(color:HTMLCanvasElement):ImageMap {
  const {width:w,height:h}=color
  const ink=canvas(w,h), c=ink.getContext('2d')!
  const pixels=color.getContext('2d')!.getImageData(0,0,w,h)
  const b=pixels.data, values=new Float32Array(w*h)
  for(let i=0;i<values.length;i++) values[i]=(b[4*i]*.29+b[4*i+1]*.6+b[4*i+2]*.11)*b[4*i+3]/255
  const d=Math.max(2,Math.round(w/245))
  for(let i=w*d;i<values.length-w*d;i++){
    if(!b[i*4+3]) continue
    const v=values[i]
    const edge=Math.hypot(values[i+d]-values[i-d],values[i+w*d]-values[i-w*d])
    const border = [i+d,i-d,i+w*d,i-w*d].some(j=>b[j*4+3]<68)
    const pencil=border?53:Math.max(56,248-(230-v)*.105-Math.min(172,edge*1.67)+Math.random()*9)
    b[i*4]=pencil; b[i*4+1]=pencil-2; b[i*4+2]=pencil-5
  }
  c.putImageData(pixels,0,0)
  c.globalCompositeOperation='source-atop'
  c.lineWidth=w/400
  c.strokeStyle='#38353165'
  const grid=w/21
  for(let i=-1;i<=23;i++){
    const x=i*grid, y=i*grid
    c.beginPath()
    c.moveTo(x,0)
    c.bezierCurveTo(x+(x-w/2)*.31,h*.3,x+(x-w/2)*.19,h*.71,x-6,h)
    c.moveTo(0,y)
    c.bezierCurveTo(w*.33,y+(y-h/2)*.39,w*.78,y+(y-h/2)*.04,w,y-grid*.7)
    c.stroke()
  }
  return {color,ink}
}
async function texture(url:string) {
  const img=new Image()
  img.src=url
  await img.decode()
  const layer=canvas(img.width,img.height)
  layer.getContext('2d')!.drawImage(img,0,0)
  return material(layer)
}

const faceLeft=351
function face(source:HTMLImageElement) {
  const c=canvas(616,558).getContext('2d')!
  c.translate(-faceLeft,0)
  c.clip(new Path2D('M351 0H967V454H817L807 430Q799 450 761 470Q700 526 615 535H351Z'))
  c.drawImage(source,0,0,1254,1254)
  return material(c.canvas)
}

const palette: Record<Finish,string[]>={
  shirt:['#171619','#302d31','#252428','#141316','#08080a','#252326'],
  trousers:['#1f1d1f','#454146','#383539','#242226','#161517','#333033'],
  rib:['#232126','#514b50','#3c383e','#2c292e','#201d20','#443f43'],
  skin:['#cd7540','#ffbd89','#f7a569','#db7842','#a44621','#da915e'],
  watch:['#141215','#68636a','#363439','#282629','#0d0b0f','#49454b'],
}
export const grain=()=>{
  const ctx=canvas(147,147).getContext('2d')!
  const p=ctx.createImageData(147,147)
  for(let i=0;i<p.data.length;i+=4){
    p.data[i]=p.data[i+1]=p.data[i+2]=Math.random()<.5?0:255
    p.data[i+3]=Math.random()*14
  }
  ctx.putImageData(p,0,0)
  return ctx.canvas
}

// A turned cross section around each bone. The rings are projected onto the
// view plane. Both materials use the same lengths, perspective and cap radii.
export function volume(c:Ctx,f:Pick<Frame,'project'|'zoom'>,ink:boolean,noise:CanvasPattern,a:V,b:V,
                start:number,end:number,finish:Finish,capA=.75,capB=.75,fold=0) {
  const A=f.project(a),B=f.project(b), scale=f.zoom
  const axis=b.clone().sub(a).normalize()
  const len=Math.hypot(B.x-A.x,B.y-A.y)
  const r1=start*scale,r2=end*scale
  c.save()
  c.translate(A.x,A.y)
  const rotation=Math.atan2(B.y-A.y,B.x-A.x)
  c.rotate(rotation)
  const x0=-r1*capA,x1=len+r2*capB
  const waist=(u:number)=>mix(r1,r2,u)+Math.sin(u*Math.PI)*r1*.06+fold*Math.sin(u*15)*Math.sin(u*Math.PI)
  // The profile's elliptical ends overlap adjacent bones at their joint.
  c.beginPath()
  c.moveTo(0,-r1)
  for(let i=1;i<=20;i++) c.lineTo(len*i/20,-waist(i/20))
  c.ellipse(len,0,r2*capB,r2,0,-Math.PI/2,Math.PI/2)
  for(let i=19;i>=0;i--) c.lineTo(len*i/20,waist(i/20))
  c.ellipse(0,0,r1*capA,r1,0,Math.PI/2,1.5*Math.PI)
  c.closePath()
  if(ink) {
    c.lineWidth=2.8; c.strokeStyle='#393632'; c.stroke()
  }
  c.clip()
  const r=Math.max(r1,r2)
  const shade=c.createLinearGradient(0,-r,0,r)
  const stops=ink?['#d0cbc5','#f6f5f1','#fffdfa','#f4f2ed','#d7d3cf','#eeeae6']:palette[finish]
  const light=Math.sin(rotation)*.49-Math.cos(rotation)*.87
  ;[0,.12,.33,.65,.92,1].forEach((t,i)=>shade.addColorStop(light<0?t:1-t,stops[i]))
  c.fillStyle=shade
  c.fillRect(x0,-r-6,x1-x0,2*r+12)
  const ends=c.createLinearGradient(x0,0,x1,0)
  const dark=ink?'#1a120919':finish==='skin'?'#451b0d2a':'#0b010356'
  ends.addColorStop(0,dark);ends.addColorStop(.21,'#0000')
  ends.addColorStop(.76,'#0000');ends.addColorStop(1,dark)
  c.fillStyle=ends; c.fillRect(x0,-r-6,x1-x0,2*r+12)
  if(fold){
    for(const [u,bias] of [[.32,.64],[.73,-.76],[.91,.51]]){
      const x=u*len
      c.beginPath();c.moveTo(x,r*bias*1.7);c.quadraticCurveTo(x-fold*5,r*bias*.6,x+7,-r*bias*.27)
      c.lineWidth=fold*1.8;c.strokeStyle='#0002';c.stroke()
      c.translate(3,1);c.strokeStyle='#fff1';c.stroke();c.translate(-3,-1)
    }
  }
  if(ink){
    const count=Math.max(4,Math.round(r/scale/8))
    const curve=axis.z*.72
    c.lineWidth=.86*scale
    c.strokeStyle='#46413b92'
    c.beginPath()
    for(let i=1;i<count;i++) {
      const n=Math.cos(Math.PI*i/count)
      c.moveTo(x0,0)
      c.quadraticCurveTo(x0*.77,n*r1,0,n*r1)
      for(let k=1;k<=12;k++) c.lineTo(k/12*len,n*waist(k/12))
      c.quadraticCurveTo(len+r2*capB*.62,n*r2,x1,0)
    }
    const segments=Math.max(2,Math.round(len/(16*scale)))
    for(let i=0;i<=segments;i++){
      const u=i/segments,X=u*len,R=waist(u)
      c.moveTo(X,-R);c.bezierCurveTo(X-R*curve,-R,X-R*curve,R,X,R)
    }
    c.stroke()
    for(const [x,rr,s] of [[0,r1,-capA],[len,r2,capB]]){
      for(const angle of [.35,.76]){
        c.beginPath()
        c.ellipse(x,0,Math.abs(rr*s*angle),rr,0,s>0?-Math.PI/2:Math.PI/2,s>0?Math.PI/2:Math.PI*1.5)
        c.stroke()
      }
    }
  }
  c.fillStyle=noise;c.fillRect(x0,-r-6,x1-x0,2*r+12)
  c.restore()
}

// Interpolate the skin continuously around the elbow. Normals follow the
// bent centerline so the inside compresses while the outer surface stretches.
function sleeveToWrist(c:Ctx,f:Frame,s:Limb,ink:boolean,noise:CanvasPattern){
  const A=f.project(s.shoulder.clone().lerp(s.elbow,.73))
  const B=f.project(s.elbow),C=f.project(s.wrist)
  const steps=20
  const rings=Array.from({length:steps+1},(_,i)=>{
    const t=i/steps
    const u=A.clone().lerp(B,t),v=B.clone().lerp(C,t)
    const radius=(36-19*t*t)*f.zoom
    const center=u.clone().lerp(v,t)
    const axis=v.sub(u).normalize()
    const normal=new V(-axis.y,axis.x,0).normalize()
    return {center,normal,radius,axis}
  })
  const arc=(i:number,h:number)=>{
    const {center,normal,radius,axis}=rings[i]
    const r=radius*Math.sin(h)
    const z=radius*Math.cos(h)
    return center.clone().addScaledVector(normal,r).addScaledVector(axis,-axis.z*z*.26)
  }
  c.save()
  c.beginPath()
  for(const side of [1,-1]){
    for(let k=0;k<=steps;k++){
      const {x,y}=arc(side===1?k:steps-k,side*Math.PI/2)
      c.lineTo(x,y)
    }
    if(side===1) {
      // Round the join at the palm, including when the hand rotates in the crouch.
      const {axis, radius}=rings[steps]
      const tip=arc(steps,-Math.PI/2)
      c.quadraticCurveTo(C.x+axis.x*radius,C.y+axis.y*radius,tip.x,tip.y)
    }
  }
  c.closePath()
  if(ink){c.strokeStyle='#514941';c.lineWidth=2.6;c.stroke()}
  c.clip()
  const n=rings[9].normal
  const grad=c.createLinearGradient(B.x-n.x*40,B.y-n.y*40,B.x+n.x*40,B.y+n.y*40)
  const hues=ink?['#dad7d4','#fdfbf9','#f9f7f3','#f4f1ec','#dfdbd6','#d7d4cf']:palette.skin
  const top=n.y+.51*n.x
  ;[0,.16,.34,.62,.91,1].forEach((t,i)=>grad.addColorStop(top>0?t:1-t,hues[i]))
  const fill=(style:CanvasGradient|CanvasPattern)=>{
    c.fillStyle=style;c.fillRect(B.x-196,B.y-196,392,392)
  }
  fill(grad);fill(noise)
  if(ink){
    for(let k=0;k<=steps;k+=2)line(c,Array.from({length:9},(_,i)=>arc(k,(i-4)*.39)),'#38342e74',.9)
    for(let i=-3;i<=3;i++)line(c,rings.map((_,k)=>arc(k,i*.39)),'#38342e74',.9)
  }
  c.restore()
}

export async function loadJump(source:HTMLImageElement) {
  const [shoe,hand]=await Promise.all([texture('/images/strings/shoe.webp'),texture('/images/strings/hand.webp'),source.decode()])
  const head=face(source), textureNoise=grain()
  return (c:Ctx,f:Frame,ink:boolean,gazeX:number,gazeY:number,blink:number) => {
    const noise=c.createPattern(textureNoise,'repeat')!
    const skin=(a:V,b:V,r1:number,r2:number)=>volume(c,f,ink,noise,a,b,r1,r2,'skin')
    const tube=(a:V,b:V,r1:number,r2:number,mat:Finish,start=.75,end=.75,fold=0)=>volume(c,f,ink,noise,a,b,r1,r2,mat,start,end,fold)
    const along=(a:V,b:V,u:number)=>a.clone().lerp(b,u)
    const draw=(map:ImageMap,p:V,angle:number,width:number,ox:number,oy:number,flip=1,tongue=false)=>{
      const pos=f.project(p)
      const img=ink?map.ink:map.color
      c.save();c.translate(pos.x,pos.y);c.rotate(angle)
      const size=width*f.zoom*3400/(3400-p.z)/img.width
      c.scale(size*flip,size)
      if(tongue){
        c.beginPath()
        c.moveTo(-.25*img.width,0)
        c.quadraticCurveTo(-.11*img.width,.13*img.height,.23*img.width,.01*img.height)
        c.lineTo(.28*img.width,.42*img.height)
        c.lineTo(-.27*img.width,.42*img.height)
        c.clip()
      }
      c.translate(-img.width*ox,-img.height*oy)
      c.drawImage(img,0,0)
      if(map===head&&!ink){
        // The portrait animation is positioned relative to the uncropped artwork.
        c.translate(-faceLeft,0)
        expression(c,gazeX,gazeY,blink,0)
      }
      c.restore()
    }
    function arm(s:Limb,side:number) {
      const {elbow,wrist}=s
      const angle=Math.atan2(wrist.y-elbow.y,side*(wrist.x-elbow.x))*side
      sleeveToWrist(c,f,s,ink,noise)
      const open=1-ease(17,88,wrist.y)
      const handAngle=angle*.82-side*.28*(1-open)
      draw(hand,wrist,handAngle,125+open*19,.755,.51,-side)
      if(side===1){
        const slot=along(elbow,wrist,.84)
        tube(along(elbow,wrist,.72),along(elbow,wrist,.94),33,33,'watch',.13,.13)
        const top=new V(Math.sin(angle)*26,-Math.cos(angle)*26,16).add(slot)
        const dir=new V(Math.sin(angle)*9,-Math.cos(angle)*9,6)
        tube(top,top.clone().add(dir),22,22,'watch',.18,.35)
      }
    }
    function leg(s:Limb,side:number) {
      const {hip,knee,ankle}=s
      const angle=side===1 ? -.12+.62*f.lift : .12*(1-f.lift)
      const width=151+(side===1?-9:17)*f.lift
      // Place the ankle inside the opening before laying in the rolled cuff.
      draw(shoe,ankle,angle,width,.621,.153,-side)
      const sock=along(knee,ankle,.72)
      skin(sock,ankle,34,31)
      draw(shoe,ankle,angle,width,.621,.153,-side,true)
      tube(hip,knee,61,56,'trousers',.61,.96,3.25)
      tube(knee,along(knee,ankle,.69),55,47,'trousers',.94,.4,2.4)
      tube(along(knee,ankle,.53),along(knee,ankle,.74),58,56,'rib',.34,.34)
    }
    for(const {shoulder,elbow} of [f.R,f.L]){
      tube(shoulder,along(shoulder,elbow,.71),49,46,'shirt',.81,.31,1.3)
      tube(along(shoulder,elbow,.63),along(shoulder,elbow,.79),48,47,'shirt',.22,.21)
    }
    tube(new V(-43,1,0),new V(43,1,0),56,58,'trousers',.77,.77)
    tube(f.hip,f.chest,93,103,'shirt',.18,.55,2.5)
    tube(f.hip.clone().add(new V(0,6,0)),along(f.hip,f.chest,.07),95,95,'shirt',.08,.11)
    const neck=f.chest.clone().add(new V(-3,-25,7))
    tube(neck,neck.clone().add(new V(1,-16)),59,51,'shirt',.25,.16)
    skin(neck.clone().add(new V(0,-8)),f.head,44,56)
    leg(f.R,1)
    leg(f.L,-1)
    arm(f.L,-1)
    arm(f.R,1)
    draw(head,f.head,f.roll,328,.507,.489)
  }
}

export function drawBones(c:Ctx,f:Frame,hot:string) {
  const dot=(v:V,r:number,active=false)=>{
    const p=f.project(v)
    c.beginPath();c.arc(p.x,p.y,r,0,tau)
    c.fillStyle=active?orange:'#fffdf8';c.fill()
    c.strokeStyle=orange;c.lineWidth=3;c.stroke()
  }
  const bones=(joints:V[])=>{
    const path=joints.map(f.project)
    line(c,path,'#fffc',6)
    line(c,path,orange,3.1)
  }
  const spine=f.chest.clone().add(new V(12,39,45))
  const pelvis=f.hip.clone().add(new V(5,3,0))
  bones([f.head,spine,pelvis])
  for(const arm of [f.L,f.R]){
    const palm=arm.wrist.clone().add(arm.wrist.clone().sub(arm.elbow).multiplyScalar(.32))
    const toe=arm.ankle.clone().add(new V((arm===f.L?-1:1)*(47-35*f.lift),76))
    bones([spine,arm.shoulder,arm.elbow,arm.wrist,palm])
    bones([pelvis,arm.knee,arm.ankle,toe])
    dot(arm.shoulder,6.8);dot(arm.elbow,6.8);dot(arm.wrist,6.4,arm===f.R&&hot==='wrist')
    dot(arm.knee,7.7,arm===f.R&&hot==='knee');dot(arm.ankle,6.7)
  }
  for(const t of [0,.3,.57,1]) dot(pelvis.clone().lerp(spine,t),t===0||t===1?6.8:4)
}
