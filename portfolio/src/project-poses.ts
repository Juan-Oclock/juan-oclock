import { pose } from './juan'
import { clamp, ease } from './choreography'

// Normalized gestures are shared with the non-WebGL sprite renderer.
export const moves = {
  sit:10, peek:8, hide:15, scan:10, more:10, less:10, eat:20,
  warmup:28, jog:12, run:12, sprint:12, wave:10, finish:24, slide:6, jump:10, rest:8, climb:14,
}
export type Move=keyof typeof moves

export function perform(move:Move,phase:number){
  const p=pose()
  const e=(a:number,b:number)=>ease(a,b,phase)
  const bell=(a:number,b:number)=>Math.sin(Math.PI*clamp((phase-a)/(b-a)))
  const pulse=Math.sin(phase*Math.PI*2)
  if(['sit','peek','hide','scan','more','less','eat'].includes(move)){
    p.sit=p.fruit=1
    p.yaw=.22
    p.tilt=.055
    p.look=.49
    if(move==='sit'){
      // Glance at the phone, then at the orange, then back.
      const glance=e(.22,.36)-e(.59,.79)
      p.look-=glance*1.33
      p.nod=.06*pulse+.52*glance
      p.tilt+=.11*glance
    } else if(move==='peek'){
      p.bite=.58*bell(0,1)
      p.tilt=.21*bell(0,1)
      p.look=-.76
      p.delight=bell(0,1)
    } else if(move==='hide'){
      p.hide=e(.04,.24)-e(.80,1)
      p.yaw-=.8*p.hide
      p.look=-.31+1.07*(e(.2,.4)-e(.55,.75))
      p.tilt=-.18*p.hide
      p.wink=bell(.51,.67)
    } else if(move==='scan'){
      p.fruit=1-e(0,.27)+e(.78,1)
      p.tilt=-.41*bell(0,.83)
      p.nod=.28*bell(.39,.91)
      p.crouch=bell(.45,.87)
      p.delight=bell(.05,.61)
    } else if(move==='more'){
      p.delight=bell(0,.94)
      p.wink=bell(.73,.98)
      p.thumb=e(0,.27)-e(.62,1)
      p.tilt+=.2*bell(0,1)
      p.nod=-.17*bell(0,.8)
    } else if(move==='less'){
      p.pout=bell(0,1)
      p.nod=.63*p.pout
      p.tilt=-.2*p.pout
      p.look-=1.3*p.pout
      p.lean=.16*p.pout
    } else if(move==='eat'){
      p.bite=e(0,.21)-e(.31,.5)
      p.nod=.2*p.bite+.23*(bell(.34,.49)+bell(.5,.64))
      p.look=-.55+e(.5,.82)
      p.wipe=e(.51,.65)-e(.79,.97)
      p.wink=bell(.76,.93)
    }
  } else if(move==='warmup'){
    p.stretch=e(0,.12)-e(.21,.33)
    p.lace=e(.3,.42)-e(.62,.75)
    p.check=e(.71,.8)-e(.93,1)
    p.nod=.49*p.lace+.49*p.check-.19*p.stretch
    p.lean=.69*p.lace
    p.tilt=p.stretch*.22*Math.sin(phase*25)-.12*p.lace
    p.look=.34-.9*p.check
    p.yaw=.28
  } else if(move==='run'||move==='jog'||move==='sprint'){
    const jog=move==='jog', sprint=move==='sprint'
    p.run=jog?.59:1
    p.step=phase*Math.PI*2
    p.lean=sprint?.34:jog?.115:.18
    p.yaw=sprint?1.09:jog?.57:.89
    p.look=jog?.04:.29
    p.tilt=.04*pulse
    p.nod=sprint?.17:.04*pulse
  } else if(move==='finish'){
    p.puff=e(.01,.12)-e(.52,.68)
    p.lean=(.52+.075*Math.sin(phase*30))*p.puff
    p.nod=.23*p.puff
    p.crouch=.74*p.puff
    p.thumb=e(.64,.74)-e(.9,1)
    p.wink=bell(.73,.85)
    p.tilt=.12*p.thumb
  } else if(move==='wave'){
    p.wave=e(0,.2)-e(.8,1)
    p.wink=bell(.53,.75)
    p.tilt=.12*p.wave
  } else if(move==='jump'){
    p.leap=Math.sqrt(4*phase*(1-phase))
    p.tilt=.18*p.leap
    p.nod=.12*p.leap
  } else if(move==='slide'){
    p.climb=e(0,.25)-e(.7,1)
    p.sit=.72
    p.tilt=-.2
    p.look=.7
    p.nod=.29
  } else if(move==='climb'){
    p.climb=e(0,.27)-e(.43,.68)
    p.leap=bell(.44,1)
    p.crouch=.5*p.climb
    p.tilt=-.14*bell(0,1)
    p.look=-.72
    p.yaw=-.35
    p.nod=.19*p.leap
  } else {
    p.look=.42*pulse
    p.nod=.06*pulse
  }
  return p
}
