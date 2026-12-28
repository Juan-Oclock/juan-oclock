// One skeleton drives the shaded figure, the pencil mesh and the orange controls.
// Dimensions are in the jump stage's 1000 × 824 coordinate system.
import { MathUtils, Vector3 as V } from 'three'

export type Pull = { joint:'wrist'|'knee', dx:number, dy:number }
export const keyframes = [0, .18, .3, .38, .56, .73, .82, .92, 1]

// Root position, camera scale, chest, tilt, elbows, wrists, knees and ankles.
// The first and last poses let playback loop without popping.
const beats = [
  [   0, 524,.79,  7,-146,.13, -139,-59, -157, 53, 143,-53, 161, 59, -85,133,-82,196, 90,132, 82,196],
  [ -10, 626,.78, 26,-112,.26, -149,-28, -176, 80, 167,-30, 179, 81,-125, 13,-77, 71,134, 14, 82, 71],
  [ -26, 502,.79, 29,-150,.18, -159,-69, -258,-19, 181,-57, 230, 40, -88,126,-69,226, 95,118, 97,226],
  [ -23, 463,.88, 18,-142,.11, -178,-98, -283,-46, 191,-111,278,-64,-123, 46,-143,161,154, 53, 66,153],
  [   0, 451,.99,-10,-152,.00, -180,-157,-265,-133, 176,-143,292,-84,-162,-34,-110, 77,139,100, 49,179],
  [  27, 466,.87,-20,-151,.04, -185,-130,-282,-67, 162,-88,259,-29,-136, 54, -70,170,119, 97,123,168],
  [  28, 519,.79, 13,-147,.16, -160,-59, -193, 45, 174,-61,208, 42, -99,118,-102,203, 95,116, 75,203],
  [  14, 629,.78, 24,-109,.28, -145,-24, -165, 79, 155,-27,173, 78,-129, 10, -85, 67,127, 14, 79, 67],
  [   0, 524,.79,  7,-146,.13, -139,-59, -157, 53, 143,-53, 161, 59, -85,133, -82,196, 90,132, 82,196],
]

// Shape-preserving Hermite interpolation avoids overshooting the ground on contact.
function sample(t:number) {
  const i = keyframes.findIndex((v,k)=> k>0 && v>=t)-1
  const u = (t-keyframes[i])/(keyframes[i+1]-keyframes[i])
  const slope = (n:number,m:number) => {
    if (n <= 0 || n >= beats.length-1) return 0
    const a=(beats[n][m]-beats[n-1][m])/(keyframes[n]-keyframes[n-1])
    const b=(beats[n+1][m]-beats[n][m])/(keyframes[n+1]-keyframes[n])
    return a*b <= 0 ? 0 : 2*a*b/(a+b)
  }
  return beats[i].map((v,m) => MathUtils.lerp(v,beats[i+1][m], u*u*(3-2*u))
    + u*(1-u)*(keyframes[i+1]-keyframes[i])*((1-u)*slope(i,m) - u*slope(i+1,m)))
}

export function skeleton(t:number, pull:Pull|null) {
  const [x,y,zoom,cx,cy,tilt,lex,ley,lwx,lwy,rex,rey,rwx,rwy,lkx,lky,lax,lay,rkx,rky,rax,ray]=sample(MathUtils.clamp(t,0,1))
  const hip=new V(0,0,0), chest=new V(cx,cy,25)
  const head=new V(cx-20+tilt*96,cy-137+tilt*72,100+tilt*195)
  const roll=tilt*.82-.02
  const eye=head.clone().add(new V(9,28,65).applyAxisAngle(new V(0,0,1),roll))
  const lift = Math.max(0,1-((t-.56)/.26)**2)
  const R = { shoulder:new V(cx+91,cy-10,0), elbow:new V(rex,rey), wrist:new V(rwx,rwy),
    hip:new V(41,0), knee:new V(rkx,rky), ankle:new V(rax,ray) }
  const L = { shoulder:new V(cx-86,cy+5,0), elbow:new V(lex,ley), wrist:new V(lwx,lwy),
    hip:new V(-41,0), knee:new V(lkx,lky), ankle:new V(lax,lay) }

  // Limit the pull to a reachable radius and solve the elbow on its bend plane.
  if(pull) {
    const delta=new V(pull.dx/zoom,pull.dy/zoom,0)
    // Ease from the animated pose to the constrained pose on grab and release.
    const weight=MathUtils.smoothstep(delta.length(),0,54)
    if(pull.joint==='knee'){
      const target=R.knee.clone().add(delta)
      const goal=target.clone().sub(R.hip).clampLength(45,161)
      goal.x=Math.max(34,goal.x)
      goal.y=Math.max(-76,Math.min(128,goal.y))
      const from=R.knee.clone()
      R.knee.copy(target).lerp(goal.add(R.hip),weight)
      R.ankle.add(R.knee.clone().sub(from).multiplyScalar(.68))
      R.ankle.y=MathUtils.lerp(R.ankle.y,Math.min(R.ankle.y,(774-y)/zoom-98),weight)
      R.ankle.x=Math.max(12,R.ankle.x)
    } else {
      const target=R.wrist.clone().add(delta)
      const dir=target.clone().sub(R.shoulder)
      dir.x=Math.max(23,dir.x)
      dir.clampLength(62,242)
      R.wrist.copy(target).lerp(R.shoulder.clone().add(dir),weight)
      const d=dir.length(), along=(d*d+115**2-130**2)/(2*d)
      dir.normalize()
      const bend=new V(dir.y,-dir.x,0).multiplyScalar(Math.sqrt(Math.max(0,115**2-along**2)))
      R.elbow.lerp(R.shoulder.clone().addScaledVector(dir,along).add(bend),weight)
    }
  }

  // Reconstruct the depth of each bone from its length and screen-space pose.
  function bone(start:V, end:V, length:number, sign=1) {
    const reach = Math.hypot(start.x-end.x,start.y-end.y)
    end.z=start.z+sign*Math.sqrt(Math.max(0,length*length-reach*reach))
  }
  for(const a of [L,R]){
    bone(a.shoulder,a.elbow,116,-1)
    bone(a.elbow,a.wrist,132)
    bone(a.hip,a.knee,158)
    bone(a.knee,a.ankle,150,-1)
  }
  // A long lens keeps the drawing easy to follow while preserving foreshortening.
  function project(point:V) {
    const s=zoom*3400/(3400-point.z)
    return new V(500+x+point.x*s,y+point.y*s,point.z)
  }
  return {L,R,head,eye,roll,hip,chest,zoom,lift,x,y,project}
}

export type Frame = ReturnType<typeof skeleton>
export type Limb = Frame['R']
