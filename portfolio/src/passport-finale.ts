import { Vector3 as V } from 'three'
import { clamp, ease, el, mix } from './choreography'
import { grain, volume } from './jump-renderer'
import { image, makeFace } from './throw-actor'

const tau = Math.PI*2
const knocks = [2.64, 3.05]
const pulse = (t:number,center:number,span:number) => ease(0,1,1-Math.abs(t-center)/span)

export async function prepare() {
  const canvas = el<HTMLCanvasElement>('.pp-theater canvas')
  const c = canvas.getContext('2d')!
  const source = el<HTMLImageElement>('.portrait img')
  const [shoe] = await Promise.all([image('/images/strings/shoe.webp'), source.decode()])
  const face = makeFace(c,source)
  const cloth = c.createPattern(grain(),'repeat')!
  const sign = el('.pp-sign')
  const flip = el<HTMLButtonElement>('.pp-flip')
  const contact = el('.pp-contact')
  const still = matchMedia('(prefers-reduced-motion:reduce)')
  const frame = {zoom:1,project:(p:V)=>{
    const k = 2350/(2350-p.z)
    return new V(p.x*k,500+(p.y-500)*k,p.z)
  }}
  function bone(a:V,b:V,r:number,s:number,material:Parameters<typeof volume>[8],cap=.76,end=.76,fold=0) {
    volume(c,frame,false,cloth,a,b,r,s,material,cap,end,fold)
  }
  function oval(x:number,y:number,w:number,h:number,color:string|CanvasGradient) {
    c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fillStyle=color;c.fill()
  }
  function portal(t:number) {
    const size = ease(0,.38,t)*(1-ease(.84,1.98,t))
    if (!size) return
    c.save()
    c.translate(500,486)
    c.scale(size,size)
    const hole = new Path2D()
    for (let i=0;i<48;i++) {
      const a=i*tau/48, r=i%2?1.03:.94+.05*Math.sin(i*33)
      hole.lineTo(209*r*Math.cos(a),258*r*Math.sin(a))
    }
    hole.closePath()
    c.strokeStyle='#fffaf0';c.lineWidth=19;c.stroke(hole)
    c.fillStyle='#233041';c.fill(hole)
    c.restore()
    for (let i=0;i<21;i++) {
      const u=clamp((t-.16-i%6*.02)/1.1), a=i*tau/21
      c.save()
      c.translate(500+(150+309*u)*Math.cos(a),460+(193+240*u)*Math.sin(a)+245*u*u)
      c.rotate(a+u*7)
      c.scale((1-u)*size,1-u)
      c.fillStyle=['#ff5718','#fffbee','#295c98'][i%3];c.fillRect(-16,-9,32,18)
      c.restore()
    }
  }
  function draw(t:number) {
    c.setTransform(canvas.width/1000,0,0,canvas.height/1000,0,0)
    c.clearRect(0,0,1000,1000)
    portal(t)
    const walk=ease(.18,.53,t)*(1-ease(1.78,2.25,t))
    const emerge=ease(.11,.42,t), progress=clamp((t-.3)/1.94)
    const step=progress*tau*2.5, sway=walk*Math.sin(step)
    // A linear approach in depth produces an accelerating change in scale.
    const scale=emerge/(2.28-1.28*(progress*.6+ease(0,1,progress)*.4))
    if (!scale) return
    const tap=Math.max(...knocks.map(n=>pulse(t,n,.17)))
    const reach=ease(2.05,2.41,t)*(1-ease(3.14,3.53,t))
    const lift=ease(3.46,4.13,t)
    const jump=Math.sin(Math.PI*clamp((t-.17)/.62))
    const dip=54*pulse(t,3.48,.31)
    const bob=-28*Math.abs(sway)+dip+4*Math.sin(t*3)
    c.save()
    c.translate(500+19*sway,485+20*progress-125*jump)
    c.scale(scale,scale);c.translate(0,-500)
    const hip=new V(0,715+bob,0), chest=new V(-7*reach,507+bob,26)
    const shadow=c.createRadialGradient(0,962,0,0,962,213)
    shadow.addColorStop(0,'#25191155');shadow.addColorStop(1,'#25191100')
    c.save();c.translate(0,962);c.scale(1,.17);c.translate(0,-962);oval(0,962,213,213,shadow);c.restore()
    function leg(side:number) {
      const stride=walk*side*Math.cos(step)
      const bend=Math.max(0,-sway*side)
      const root=new V(side*68,hip.y,0)
      const knee=new V(side*83,802+bob*.43-62*bend,110+stride*75)
      const ankle=new V(side*99,856-bend*79,107*stride)
      bone(root,knee,81,65,'trousers',.8,.85,4)
      bone(knee,ankle,65,54,'trousers',.92,.24,3)
      bone(knee.clone().lerp(ankle,.52),ankle,58,56,'rib',.22,.35)
      const p=frame.project(ankle)
      c.save();c.translate(p.x,p.y);c.rotate(side*(.12+stride*.15))
      const k=1+stride*.09
      c.scale(-side*k,k);c.drawImage(shoe,-114,-42,178,150);c.restore()
    }
    const near=Math.cos(step)>0 ? 1 : -1
    leg(-near);leg(near)
    bone(chest,hip,155,163,'shirt',.51,.52,4)
    bone(chest.clone().lerp(hip,.87),hip,167,167,'rib',.07,.16)
    bone(chest,new V(0,405+bob,45),66,70,'skin')
    c.save()
    c.translate(1+9*sway,259+bob+tap*7)
    c.rotate(.13+.05*sway-.13*reach+.023*Math.sin(t*2))
    c.scale(.89,.89)
    face({lift:0,gaze:.22+reach*.58,down:.07+dip/80,blink:Math.max(pulse(t%3.8,1.46,.105),pulse(t,3.48,.12)),mood:0,shades:0})
    c.restore()

    for(const side of [-1,1]) {
      const knock=side===1?reach:0
      const swing=-walk*side*Math.cos(step)
      const shoulder=new V(127*side,525+bob,0)
      const elbow=new V(side*(186+61*knock+103*lift),636+bob-38*knock+50*lift,51+swing*75)
      const wrist=new V(side*(212+55*knock+131*lift),733+bob-308*knock-53*lift-39*Math.abs(swing),74+swing*181+knock*(137+340*tap))
      bone(shoulder,elbow,55,54,'skin')
      bone(elbow,wrist,54,39,'skin',.96,.52)
      bone(shoulder,shoulder.clone().lerp(elbow,.64),76,70,'shirt',.88,.3,2)
      bone(shoulder.clone().lerp(elbow,.56),shoulder.clone().lerp(elbow,.72),72,71,'rib',.18,.14)
      if(side===1) {
        bone(elbow.clone().lerp(wrist,.57),elbow.clone().lerp(wrist,.86),50,49,'watch',.2,.21)
        const watch=frame.project(elbow.clone().lerp(wrist,.71))
        c.save();c.translate(watch.x+16,watch.y);c.rotate(-.18)
        oval(0,0,28,33,'#171415');oval(0,-2,25,30,'#5b5554');oval(0,-2,22,27,'#262427')
        c.lineWidth=2.5;c.strokeStyle='#e7dbc7';c.beginPath();c.moveTo(0,-20);c.lineTo(0,0);c.lineTo(7,-11);c.stroke();c.restore()
      }
      const hand=frame.project(wrist)
      c.save();c.translate(hand.x,hand.y);c.rotate(-.2*side+knock*.46)
      const k=1+.4*knock+.43*tap*knock+.12*swing
      c.scale(side*k,k)
      const skin=c.createRadialGradient(-21,-22,0,0,0,61)
      skin.addColorStop(0,'#ffd3a1');skin.addColorStop(.67,'#ea8a4b');skin.addColorStop(1,'#a84b23')
      oval(0,0,54,56,skin)
      for(let i=0;i<4;i++) bone(new V(-29+i*21,-18+2*i),new V(-31+i*21,6+2*i),13,12,'skin',1,1)
      bone(new V(-43,-7),new V(-15,17),17,15,'skin',.94,1)
      c.restore()
    }
    c.restore()
    for(const n of knocks) {
      const u=(t-n)/.45
      if (u<0||u>1) continue
      c.save();c.translate(847,402)
      c.globalAlpha=1-u;c.lineWidth=6*(1-u)+1;c.strokeStyle='#fffdf5'
      c.beginPath();c.arc(0,0,96+88*u,0,tau);c.stroke()
      c.rotate(-.21);c.font='750 74px "Caveat Variable"';c.fillStyle='#242123'
      c.fillText('tok!',-28,-114-u*70);c.restore()
    }
    sign.hidden = t<3.46
    sign.style.top = (mix(104,50,lift)-1.1*pulse(t,4.13,.17))+'%'
  }

  return (skip:boolean) => {
    let t=still.matches||skip?4.4:0, last=0, raf=0, flipped=false
    const stage=el('.pp-stage')
    let movement: Animation | undefined
    function reveal(value:boolean) {
      movement?.cancel()
      const before=stage.getBoundingClientRect()
      flipped=value
      contact.hidden=!value
      sign.classList.toggle('turned',value)
      sign.children[0].setAttribute('aria-hidden',String(value))
      sign.children[1].setAttribute('aria-hidden',String(!value))
      flip.textContent=value?'Read again':'Flip sign'
      if(!still.matches){
        const after=stage.getBoundingClientRect()
        const dx=before.left-after.left, dy=before.top-after.top
        movement=stage.animate([
          {transformOrigin:'0 0',transform:'translate('+dx+'px,'+dy+'px) scale('+before.width/after.width+')'},
          {transformOrigin:'0 0',transform:'none'}
        ],{duration:660,easing:'cubic-bezier(.26,.7,.2,1)'})
      }
    }
    function tick(now:number) {
      if(last) t+=Math.min(.06,(now-last)/1000)
      last=now
      if(still.matches) t=4.4
      draw(t)
      if (t>=4.13 && !flipped) flip.textContent='Flip sign'
      if (t>=11.2 && !flipped) reveal(true)
      if (!still.matches && t<12.1) raf=requestAnimationFrame(tick)
    }
    reveal(false)
    if(!still.matches) flip.textContent='Skip intro'
    flip.onclick=()=>{
      if(t<4.13){t=4.4;draw(t);flip.textContent='Flip sign';return}
      cancelAnimationFrame(raf)
      draw(4.4)
      reveal(!flipped)
    }
    tick(performance.now())
    return ()=>{cancelAnimationFrame(raf);movement?.cancel();flip.onclick=null}
  }
}
