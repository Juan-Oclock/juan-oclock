// Small, articulated version of the desk portrait. Units are in character space,
// y up, origin between the feet. Joints are posed in the body's local frame.
import {
  BufferGeometry, CatmullRomCurve3, DirectionalLight, Float32BufferAttribute, Group,
  HemisphereLight, LatheGeometry, Mesh, MeshStandardMaterial, OrthographicCamera, Scene,
  SphereGeometry, CanvasTexture, PlaneGeometry, MeshBasicMaterial, SRGBColorSpace, Vector2, Vector3 as V, WebGLRenderer,
} from 'three'
import { expression } from './portrait'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export interface Pose {
  yaw:number; look:number; nod:number; tilt:number; lean:number
  sit:number; leap:number; run:number; step:number; crouch:number
  bite:number; fruit:number; point:number; climb:number
  shades:number; remove:number; wave:number; wink:number; thumb:number
  laptop:number; lid:number
  stretch:number; lace:number; check:number; puff:number
  hide:number; wipe:number; delight:number; pout:number
}
export function pose(): Pose {
  return {yaw:0,look:0,nod:0,tilt:0,lean:0,sit:0,leap:0,run:0,step:0,crouch:0,
    bite:0,fruit:0,point:0,climb:0,shades:0,remove:0,wave:0,wink:0,thumb:0,laptop:0,lid:0,
    stretch:0,lace:0,check:0,puff:0,hide:0,wipe:0,delight:0,pout:0}
}

const pi = Math.PI
const skin = 0xe49963, ink = 0x302e31, shirt = 0x232226, tangerine = 0xff570c
const v = (x:number,y:number,z:number) => new V(x,y,z)
const mix = (a:number,b:number,t:number) => a+(b-a)*t
function group(parent:Group | Scene,x=0,y=0,z=0) {
  const g = new Group()
  g.position.set(x,y,z)
  parent.add(g)
  return g
}

// Swept, tapered shapes for locks of hair, eyebrows, the smile and laces.
function sweep(points:number[][], radii:number[]) {
  const path = new CatmullRomCurve3(points.map(a=>new V(...a)))
  const n=16, sides=9, pos:number[]=[], index:number[]=[]
  const {normals,binormals}=path.computeFrenetFrames(n,false)
  for(let i=0;i<=n;i++){
    const u=i/n, c=path.getPointAt(u), k=u*(radii.length-1), j=Math.min(radii.length-2,Math.floor(k))
    const radius=mix(radii[j],radii[j+1],k-j)
    for(let s=0;s<sides;s++){
      const a=s*2*pi/sides
      const p=c.clone().addScaledVector(normals[i],radius*Math.cos(a)).addScaledVector(binormals[i],radius*Math.sin(a))
      pos.push(...p.toArray())
      const l=i*sides+s, r=i*sides+(s+1)%sides
      if(i<n) index.push(l,r,l+sides,r,r+sides,l+sides)
    }
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(pos,3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

export function createJuan(canvas:HTMLCanvasElement, source=document.querySelector<HTMLImageElement>('.portrait img')!) {
  const renderer=new WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
  renderer.setSize(512,512,false)
  const scene=new Scene()
  const camera=new OrthographicCamera(-2.65,2.65,4.65,-.65,.1,30)
  camera.position.z=10
  scene.add(new HemisphereLight(0xfff8ed,0xf0c2a9,1.32))
  function light(x:number,y:number,z:number,intensity:number,color:number) {
    const lamp=new DirectionalLight(color,intensity)
    lamp.position.set(x,y,z)
    scene.add(lamp)
  }
  light(-4,6,5,2.2,0xfff4e7)
  light(4,1,3,.78,0xe1edff)
  light(3,4,-4,3.9,0xffe7c0)
  const materials=new Map<number,MeshStandardMaterial>()
  const sphere=new SphereGeometry(1,28,18)
  function mesh(parent:Group,geo:BufferGeometry,color:number,x=0,y=0,z=0) {
    if(!materials.has(color)) materials.set(color,new MeshStandardMaterial({
      color, roughness:color===tangerine?.33:color===ink||color===shirt?.88:.55,
    }))
    const m=new Mesh(geo,materials.get(color)!)
    m.position.set(x,y,z)
    parent.add(m)
    return m
  }
  function oval(g:Group,c:number,x:number,y:number,z:number,w:number,h:number,d:number) {
    const m=mesh(g,sphere,c,x,y,z)
    m.scale.set(w,h,d)
    return m
  }
  function box(g:Group,c:number,x:number,y:number,z:number,w:number,h:number,d:number,r:number) {
    return mesh(g,new RoundedBoxGeometry(w,h,d,3,r),c,x,y,z)
  }
  function line(g:Group,c:number,points:number[][],r:number[]) {
    return mesh(g,sweep(points,r),c)
  }
  function profile(g:Group,c:number,points:number[][],aspect=1) {
    const m=mesh(g,new LatheGeometry(points.map(([r,y])=>new Vector2(r,y)),48),c)
    m.scale.z=aspect
    return m
  }
  const root=group(scene), hip=group(root), torso=group(hip)
  oval(hip,ink,0,.02,0,.56,.32,.42)
  profile(torso,shirt,[[0,-.11],[.52,-.1],[.59,-.05],[.6,.06],[.56,.14],[.58,.36],[.59,.68],[.565,.81],[.49,.91],[.32,1.03],[0,1.04]],.76)
  oval(torso,0x19171b,0,1,0,.38,.1,.34)
  oval(torso,0xb66a3e,0,1.14,0,.237,.303,.235)

  // Project the actual portrait onto the head. Keep its silhouette, headphones,
  // and lighting intact, with relief through the cheeks and recessed ear cups.
  const surface=document.createElement('canvas')
  surface.width=616
  surface.height=560
  const ctx=surface.getContext('2d')!
  const map=new CanvasTexture(surface)
  map.colorSpace=SRGBColorSpace
  ctx.translate(-351,0)
  ctx.save()
  ctx.scale(1254/750,1254/750)
  ctx.clip(new Path2D('M210 0H580V285H493L483 256Q462 296 399 312Q380 320 349 318L210 312Z'))
  ctx.scale(750/1254,750/1254)
  const head=group(torso,0,2.024,.012)
  const portrait=new PlaneGeometry(2.47,2.246,44,40)
  const pos=portrait.attributes.position
  for (let i=0;i<pos.count;i++){
    const x=pos.getX(i), y=pos.getY(i)
    pos.setZ(i,.13+.604*Math.max(0,1-x*x*.82-y*y*.72))
  }
  const likeness=new Mesh(portrait,new MeshBasicMaterial({map,alphaTest:.18}))
  head.add(likeness)
  let expressionKey=''
  function paint(p:Pose,t:number,side:number){
    const blink=Math.round(5*Math.pow(Math.max(0,Math.cos(t*1.78)),104))/5
    const wink=Math.round(p.wink*5)/5
    const gaze=Math.round(3*Math.min(1,Math.max(-1,side*p.look*2+.3)))/3
    const down=Math.round(3*Math.min(1,p.nod*3))/3
    const surprise=Math.round(p.delight*5)/5
    const squint=Math.round(p.pout*5)/5
    const key=[blink,wink,gaze,down,surprise,squint].join()
    if(key===expressionKey) return
    expressionKey=key
    ctx.clearRect(351,0,616,560)
    ctx.drawImage(source,0,0,1254,1254)
    expression(ctx,gaze,down,Math.max(blink,.37*squint),wink,1+surprise*.22)
    map.needsUpdate=true
  }
  const specs=group(head,0,-.084,.821)
  for(const s of [-1,1]){
    const lens=group(specs,s*.34,0,-.054)
    lens.rotation.y=s*.30
    lens.rotation.z=s*.055
    box(lens,0x101014,0,0,0,.63,.425,.105,.148)
    box(lens,0x212026,0,-.006,.043,.535,.348,.065,.12)
    for (const n of [0,1]) box(lens,0x686771,-.108+n*.08,.036,.081,.025,.169-n*.042,.01,.004).rotation.z=-.67
    box(lens,0x0e0d10,s*.272,.12,-.274,.057,.082,.678,.025)
  }
  box(specs,0x111014,0,.085,0,.24,.089,.081,.03)

  const laptop=group(hip,0,.196,.954)
  box(laptop,0x969597,0,0,0,1.72,.065,.97,.03)
  box(laptop,0x343436,0,.038,.1,1.51,.02,.57,.009)
  const lid=group(laptop,0,.037,.455)
  box(lid,0xb9b8b7,0,.56,0,1.72,1.14,.076,.036)
  oval(lid,tangerine,0,.54,.045,.186,.186,.013)
  for(const s of [-1,1]) oval(lid,ink,s*.046,.585,.062,.013,.035,.01)
  line(lid,ink,[[-.096,.53,.062],[-.067,.48,.062],[0,.465,.062],[.067,.48,.062],[.096,.53,.062]],[.014,.014])

  const fruit=group(root)
  oval(fruit,0xff810b,0,0,0,.29,.27,.28)
  oval(fruit,0x508522,.102,.286,0,.148,.049,.071).rotation.z=.4
  oval(fruit,0x568130,-.009,.274,0,.019,.083,.02).rotation.z=.18
  const up=v(0,1,0)
  // Two-bone limbs with a shared joint and overlapping, rounded cuffs.
  function span(obj:Mesh,a:V,b:V,length=1.1) {
    const axis=b.clone().sub(a)
    obj.position.copy(a).lerp(b,.5)
    obj.scale.y=length*axis.length()*.5
    obj.quaternion.setFromUnitVectors(up,axis.normalize())
  }
  function side(s:number){
    const thigh=oval(hip,ink,0,0,0,.254,1,.24), knee=oval(hip,ink,0,0,0,.212,.21,.21)
    const shin=oval(hip,ink,0,0,0,.214,1,.203)
    const cuff=oval(hip,0x353338,0,0,0,.217,1,.209)
    const shoe=group(hip)
    shoe.scale.set(1.16,1.1,1.18)
    box(shoe,0xe0d5c2,0,-.092,.09,.42,.13,.707,.064)
    box(shoe,0xfff9ee,0,.015,.085,.40,.228,.67,.111)
    box(shoe,0xfff6ea,0,.084,-.014,.381,.251,.422,.11)
    box(shoe,tangerine,s*.199,-.085,-.031,.027,.061,.166,.013)
    box(shoe,tangerine,0,.158,.116,.088,.14,.074,.03)
    for(const n of [0,1,2]) box(shoe,0xded4c3,0,.191-n*.024,.164+n*.056,.222,.031,.038,.014)
    const sleeve=oval(torso,shirt,0,0,0,.221,1,.227)
    const seam=oval(torso,ink,0,0,0,.226,1,.232)
    const arm=oval(torso,skin,0,0,0,.155,1,.156)
    const elbow=oval(torso,skin,0,0,0,.15,.15,.15)
    const forearm=oval(torso,skin,0,0,0,.157,1,.157)
    const watch=oval(torso,0x29272b,0,0,0,.15,1,.15)
    watch.visible=s>0
    const palm=group(torso)
    oval(palm,skin,0,0,0,.163,.164,.125)
    const fingers=[-1.5,-.5,.5,1.5].map(i=>oval(palm,skin,i*.069,.119,0,.05,.095,.071))
    const thumb=oval(palm,skin,-s*.129,.015,.059,.067,.104,.073)
    return (p:Pose,hipY:number,t:number)=>{
      const stride=Math.sin(p.step)*s*p.run
      const launch=p.leap
      const seat=p.sit
      const socket=v(.27*s,.025,0)
      const k=v(s*(.308+.082*launch),-.453+.31*stride*stride+launch*(s>0?.45:.16)+p.crouch*.22,
        .064+.47*stride+.24*launch+.23*p.crouch)
      const ankle=v(s*.322,.156-hipY+.315*Math.max(0,-stride)+.21*Math.abs(stride)+launch*(s>0?.368:.42),
        .01+.68*stride+launch*(s>0?.46:-.475))
      k.lerp(v(s*.38,.015,.53),seat)
      ankle.lerp(v(.358*s,-.451,.59),seat)
      const folded=p.laptop
      k.lerp(v(s*.699,.018,.386),folded)
      ankle.lerp(v(s*.27,-.22,.842),folded)
      k.lerp(v(s*.39,.035,.38),p.lace)
      ankle.lerp(v(s*.33,.156-hipY,s>0?.49:-.22),p.lace)
      span(thigh,socket,k,1.65)
      knee.position.copy(k)
      span(shin,k,ankle,1.46)
      span(cuff,k.clone().lerp(ankle,.60),k.clone().lerp(ankle,.96),1.1)
      shoe.position.copy(ankle)
      shoe.rotation.set(.84*Math.max(0,-stride)+launch*(s>0?-.21:.89)-seat*.23,s*(.12+.14*seat+.42*folded),-s*.09*launch)
      const a=v(s*.473,.797,0)
      const e=v(s*.69,.31+.03*Math.sin(t*3),.01)
      const h=v(s*.675,-.044,.239)
      e.lerp(v(s*.685,.416,-.46*stride),p.run)
      h.lerp(v(s*.52,.61-.35*stride,.263-.437*stride),p.run)
      e.lerp(v(s*.93,.846+s*.236,.025),launch)
      h.lerp(v(s*1.26,1.126+s*.388,.28),launch)
      e.lerp(v(s*.596,.332,.113),seat)
      h.lerp(v(s*.26,.149,.548),seat)
      e.lerp(v(s*.71,.479,.105),folded)
      h.lerp(v(s*.30,.463,.71),folded)
      e.lerp(v(s*.782,.588,.334),p.climb)
      h.lerp(v(s*.593,.924,.696),p.climb)
      e.lerp(v(s*.72,1.37,.16),p.stretch)
      h.lerp(v(s*1.09,1.97,.39),p.stretch)
      e.lerp(v(s*.63,.32,.2),p.lace)
      h.lerp(v(.30+s*(.13+.08*Math.sin(t*17)),.04,.80),p.lace)
      e.lerp(v(s*.56,.38,.38),p.check)
      h.lerp(v(s*.09,.79,.84+s*.08),p.check)
      e.lerp(v(s*.68,.4,-.12),p.puff)
      h.lerp(v(s*.38,-.03,.16),p.puff)
      if(s===-1){
        const b=p.bite
        e.lerp(v(-.817,.46+.199*b,.255),p.fruit)
        h.lerp(v(-.83+mix(.571,.31,seat)*b,.72+mix(.4,.335,seat)*b,.69+.226*b),p.fruit)
        e.lerp(v(-.62,.37,-.43),p.hide)
        h.lerp(v(-.04,.08,-.62),p.hide)
        fruit.position.copy(h).add(v(.046,.256,.03)).applyEuler(torso.rotation).add(hip.position)
        fruit.visible=p.fruit>.005
        fruit.scale.setScalar(p.fruit*(1-b*.17))
        e.lerp(v(-.751,.39,.237),p.point)
        h.lerp(v(-.22,.714,.558),p.point)
      } else {
        e.lerp(v(.979,.691,.445),p.remove)
        h.lerp(v(.769,1.74,.821),p.remove)
        e.lerp(v(.96,.738,.16),p.wave)
        h.lerp(v(1.075+.153*Math.sin(t*10),1.24,.339),p.wave)
        e.lerp(v(.864,.51,.195),p.thumb)
        h.lerp(v(.808,.832,.663),p.thumb)
        e.lerp(v(.77,.67,.46),p.wipe)
        h.lerp(v(-.16+.24*Math.sin(t*15),1.39,.98),p.wipe)
      }
      span(sleeve,a,e,1.52)
      span(seam,a.clone().lerp(e,.53),a.clone().lerp(e,.93),1)
      span(arm,a,e,1.14)
      elbow.position.copy(e)
      span(forearm,e,h,1.34)
      span(watch,e.clone().lerp(h,.56),e.clone().lerp(h,.95))
      palm.position.copy(h)
      const open=s===1?p.wave:0
      const upThumb=s===1?p.thumb:0
      const pointing=s===-1?p.point:0
      palm.rotation.set(-p.climb*1.34,0,(-pi*.91*s)*(1-Math.max(open,pointing,upThumb,p.climb,p.remove,p.leap))
        +open*.38*Math.sin(t*10)-pointing*1.05+s*p.leap*-.49-upThumb*1.42)
      fingers.forEach((f,i)=>{
        const extend=open+(i===2?pointing:0)
        f.scale.y=.084+extend*(i===0||i===3?.071:.117)
        f.position.y=.102+extend*.109
        f.rotation.z=-(i-1.5)*extend*.196
      })
      thumb.position.x=-s*(.134+.051*upThumb)
      thumb.scale.x=.066+.107*upThumb
      thumb.rotation.z=s*(.57-.57*upThumb)
    }
  }
  const left=side(-1), right=side(1)
  return (p:Pose,t:number) => {
    const y=1.075-.32*p.crouch-.48*p.lace+.102*Math.abs(Math.sin(p.step))*p.run+.01*Math.sin(t*3.5)
    hip.position.y=y
    root.rotation.y=p.yaw
    torso.rotation.set(p.lean,p.laptop*-.07,p.tilt)
    const facing=p.run>.04? -1 : 1
    const angle=p.yaw+p.look
    // Counter the torso bend at the neck when lacing shoes or catching breath.
    const bend=p.lean*Math.max(p.lace,p.puff)
    head.rotation.set(p.nod*.55-bend*.88,angle*.38-p.yaw,-.17*facing+p.tilt*.4+.035*Math.sin(t*2.2),'YXZ')
    head.scale.x=facing
    paint(p,t,facing)
    laptop.visible=p.laptop>.01
    laptop.scale.set(p.laptop,.825*p.laptop,p.laptop)
    lid.rotation.x=-1.56+1.86*p.lid
    specs.visible=p.shades>.01
    specs.scale.setScalar(p.shades)
    specs.position.set(-.22+p.remove*.35,-.248+.31*p.remove,.849+.356*p.remove)
    specs.rotation.z=.261-.24*p.remove
    left(p,y,t)
    right(p,y,t)
    renderer.render(scene,camera)
    // Project the actual moving prop or ear cup into the canvas for touch targets.
    const hit=p.fruit>.5 ? fruit.getWorldPosition(new V()) : head.localToWorld(v(1,-.16,.22))
    return {x:.5+hit.x/5.3,y:(4.65-hit.y)/5.3}
  }
}
