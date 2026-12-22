type Ctx = CanvasRenderingContext2D

// Each note is a fingertip contact, in seconds. Pairs of short runs separated
// by a thinking pause keep the two hands from pulsing in lockstep.
const phrase = 6.4
const notes = [
  [.12,.57,.89,1.26,1.65,2.36,2.68,3.04,3.69,4.14,4.52,4.8,5.79,6.12],
  [.34,1.09,2.21,3.53,4.32,5.99],
  [.73,1.48,2.85,3.86,4.66,5.53,6.29],
  [.22,1.79,2.51,3.24,4.02,5.68],
]

function stroke(time: number, times: number[]) {
  // Lift, a shorter downstroke, two frames of contact, then release.
  let lift = 0
  for (const beat of times) {
    const t = (time-beat+phrase*1.5)%phrase - phrase*.5
    if (t < -.21 || t > .17) continue
    const amount = t < -.104 ? (t+.21)/.106 : t < 0 ? -t/.104 :
      t < .027 ? 0 : .36*Math.sin((t-.027)*Math.PI/.143)
    lift = Math.max(lift,amount*amount*(3-2*amount))
  }
  return lift
}

const keyboard = new Path2D('M481 838 L489 859 L500 863 L523 870 L536 875 L564 880 L597 883 L650 876 L618 847 Q586 832 540 810 Q518 824 504 806 Z')


// Wrist and knuckle coordinates, followed by the joints and pad at rest.
// z increases toward the viewer. The fingers extend along different planes.
type Point = [number,number,number]
interface Finger {
  joints: Point[]
  radius: number
  liftAngle: number
}
const fingers: Finger[] = [
  {joints:[[542,802,-52],[518,802,-42],[507,822,-30],[501,844,-23]], radius:14.5, liftAngle:.3},
  {joints:[[630,795,-32],[566,804,-27],[543,829,-21],[535,855,-15]], radius:12, liftAngle:.18},
  {joints:[[636,807,-10],[579,814,-6],[554,839,0],[546,861,3]], radius:13.5, liftAngle:.20},
  {joints:[[645,824,11],[602,832,13],[582,850,16],[571,865,17]], radius:13, liftAngle:.225},
]

// Forward kinematics. Rotate around the knuckle's inclined axis, allowing
// the middle and end joints to curl independently as a finger releases.
function pose(finger: Finger, lift: number, wrist: number) {
  const {joints,liftAngle} = finger
  const points: Point[] = [[joints[0][0],joints[0][1]-wrist,joints[0][2]]]
  const axisX = .33, axisZ = Math.sqrt(1-axisX*axisX)
  for (let i=1;i<joints.length;i++) {
    const angle = lift*liftAngle*[0,1,.83,.53][i]
    const cos = Math.cos(angle), sin = Math.sin(angle)
    const x = joints[i][0]-joints[i-1][0]
    const y = joints[i][1]-joints[i-1][1]
    const z = joints[i][2]-joints[i-1][2]
    const dot = (axisX*x+axisZ*z)*(1-cos)
    const origin = points[i-1]
    points.push([
      origin[0]+cos*x-axisZ*sin*y+axisX*dot,
      origin[1]+cos*y+sin*(axisZ*x-axisX*z),
      origin[2]+cos*z+axisX*sin*y+axisZ*dot,
    ])
  }
  return points
}

function drawFinger(c:Ctx, finger:Finger, lift:number, wrist:number, far:boolean) {
  const [base,knuckle,joint,tip] = pose(finger,lift,wrist)
  const [bx,by] = base, [kx,ky] = knuckle, [jx,jy] = joint, [tx,ty] = tip
  const r = finger.radius
  const pad = r*.92
  const curve = new Path2D()
  curve.moveTo(bx,by-r*1.28)
  curve.quadraticCurveTo(kx+3,ky-r*1.38,kx-r*.56,ky-r*.76)
  curve.quadraticCurveTo(jx-r*.89,jy-r*.85,jx-r,jy-r*.35)
  curve.lineTo(tx-pad*.95,ty-pad*.32)
  curve.bezierCurveTo(tx-pad*1.37,ty+pad*.94,tx+pad*.42,ty+pad*1.42,tx+pad*.92,ty+pad*.37)
  curve.quadraticCurveTo(jx+r*.92,jy+r*.61,kx+r*.72,ky+r*.87)
  curve.lineTo(bx+3,by+r*1.25)
  curve.closePath()

  c.save()
  c.shadowColor = '#290800b0'
  c.shadowBlur = 8
  c.shadowOffsetX = 3
  c.shadowOffsetY = 6
  const surface = c.createLinearGradient(jx-r,jy-r*.5,jx+r*1.45,jy+r*.96)
  surface.addColorStop(0,far?'#ffce9f':'#ffd2a9')
  surface.addColorStop(.1,'#f7b783')
  surface.addColorStop(.34,'#e89862')
  surface.addColorStop(.6,'#bf6234')
  surface.addColorStop(.82,'#823912')
  surface.addColorStop(1,'#542004')
  c.fillStyle = surface
  c.fill(curve)
  c.shadowColor = 'transparent'
  c.clip(curve)
  c.lineWidth=2.2
  const rim = c.createLinearGradient(jx-r,jy-r*.5,jx+r,jy+r*.5)
  rim.addColorStop(0,'#ffedcf99')
  rim.addColorStop(1,'#6b220c21')
  c.strokeStyle=rim
  c.stroke(curve)
  const top = c.createLinearGradient(kx,ky-r*1.2,kx+6,ky+r*1.7)
  top.addColorStop(0,'#fff1d9')
  top.addColorStop(.18,'#ffc794')
  top.addColorStop(.62,'#e68e54c2')
  top.addColorStop(1,'#b4542600')
  c.fillStyle=top
  c.fill(curve)
  const edge = c.createLinearGradient(0,ty-pad,0,ty+pad)
  edge.addColorStop(0,'#d67d4c00')
  edge.addColorStop(.55,'#ce704785')
  edge.addColorStop(1,'#74340ef5')
  c.fillStyle=edge
  c.fill(curve)

  // Nail and specular highlight follow the distal phalanx.
  const shine = c.createRadialGradient(jx-r*.8,jy-5,0,jx-r*.8,jy-5,r*.77)
  shine.addColorStop(0,'#fff1cd47')
  shine.addColorStop(1,'#ffddab00')
  c.fillStyle=shine
  c.fill(curve)
  c.translate(tx,ty)
  c.rotate(Math.atan2(ty-jy,tx-jx)-Math.PI/2)
  c.translate(far ? -1 : -r*.55,-r*.15)
  c.beginPath()
  c.roundRect(-r*.44,-r*.64,r*.88,r*1.13,r*.43)
  c.fillStyle = '#ffe1c725'
  c.strokeStyle = '#84340e18'
  c.lineWidth = 1.1
  c.fill()
  c.stroke()
  c.restore()
}

function drawKeyboard(c:Ctx) {
  c.save()
  c.clip(keyboard)
  const metal = c.createLinearGradient(534,848,532,871)
  metal.addColorStop(0,'#150b06')
  metal.addColorStop(.5,'#362521')
  metal.addColorStop(.82,'#5a443d')
  metal.addColorStop(1,'#86726d')
  c.fillStyle=metal
  c.fill(keyboard)
  c.transform(1,.123,1,-.56,490,861)
  c.fillStyle='#a18c89'
  c.fillRect(-16,-2,146,1.5)
  for (let i=-1;i<4;i++) {
    c.fillStyle='#473a3c'
    c.strokeStyle='#130f10'
    c.lineWidth=2
    c.beginPath()
    c.roundRect(i*29-5,-14,28,11,3)
    c.fill()
    c.stroke()
    c.fillStyle='#87716a'
    c.fillRect(i*29+5,-10,6,2)
  }
  c.restore()
}

// Soften the transition from the articulated fingers into the fixed wrists.
function blend(c:Ctx, x:number,y:number,w:number,h:number, x1:number,y1:number,x2:number,y2:number) {
  c.save()
  c.globalCompositeOperation='destination-out'
  const mask=c.createLinearGradient(x1,y1,x2,y2)
  mask.addColorStop(0,'#0000')
  mask.addColorStop(1,'#000')
  c.fillStyle=mask
  c.fillRect(x,y,w,h)
  c.restore()
}

export function drawHands(c:Ctx, time:number) {
  const lifts = notes.map(times => stroke(time,times))
  const left = lifts[0]*4
  const right = Math.max(...lifts.slice(1))*4.8
  c.save()
  // The lid occludes both the fingers and their shadows.
  c.clip(new Path2D('M464 758 L695 758 L695 893 L499 893 Z'))
  drawKeyboard(c)
  // Contact shadows tighten around the pads as they come down.
  for (const [i,finger] of fingers.entries()) {
    const [x,y] = finger.joints[3]
    c.save()
    c.translate(x,y+11)
    c.scale(1,.26)
    const shadow = c.createRadialGradient(0,0,3,0,0,25)
    shadow.addColorStop(0,'#120500ed')
    shadow.addColorStop(1,'#1f040000')
    c.globalAlpha=1-lifts[i]*.65
    c.fillStyle=shadow
    c.fillRect(-25,-25,50,50)
    c.restore()
  }
  drawFinger(c,fingers[0],lifts[0],left,true)
  blend(c,453,760,97,103,507,819,522,789)
  for (let i=1;i<4;i++) drawFinger(c,fingers[i],lifts[i],right,false)
  blend(c,552,748,143,135,578,825,616,806)
  blend(c,521,744,126,68,571,796,571,778)
  blend(c,518,756,58,70,559,798,554,786)
  c.restore()
}
