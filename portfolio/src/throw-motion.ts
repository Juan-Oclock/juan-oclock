export const clamp=(n:number,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n))
export const mix=(a:number,b:number,f:number)=>a+(b-a)*f
export const ease=(a:number,b:number,t:number)=>{
  const u=clamp((t-a)/(b-a))
  return u*u*(3-2*u)
}
export type Result='perfect'|'catch'|'coffee'|'miss'

export function court(small:boolean){
  return small ? {w:880,h:1030,x:211,y:667,cupX:608,cupY:812,goal:200,mid:298}
    : {w:1480,h:710,x:207,y:450,cupX:627,cupY:522,goal:740,mid:259}
}
export type Court=ReturnType<typeof court>

// Interpolate a ballistic arc from the phone to the catch plane. The low end
// of the range aims for the mug on either layout.
export function path(field:Court,power:number,t:number){
  const small=field.w===880
  const low=clamp((.30-power)/.12)
  const endX=mix(field.goal,field.cupX,low)
  const endY=mix(field.mid+(.55-power)*513,field.cupY-65,low)
  const rise=mix(small?35:70,small?82:134,power)
  return {x:mix(field.x,endX,t),y:mix(field.y,endY,t)-4*rise*t*(1-t)}
}
export function judge(power:number):Result{
  if(power<=.18)return 'coffee'
  if(power<.31||power>.84)return 'miss'
  return Math.abs(power-.55)<.047?'perfect':'catch'
}
export function streakAfter(streak:number,result:Result){
  return result==='perfect'||result==='catch'?streak+1:0
}
export function powerFromGesture(x:number,y:number,width:number){
  const distance=Math.hypot(Math.max(0,x),Math.max(0,-y))
  return clamp(distance/(Math.min(width*.51,400))+.02)
}
