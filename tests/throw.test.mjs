import test from 'node:test'
import assert from 'node:assert/strict'
import {court, judge, path, powerFromGesture, streakAfter} from '../portfolio/src/throw-motion.ts'

test('desktop and portrait throws start on the phone and finish at the selected target',()=>{
  for(const compact of [true,false]){
    const f=court(compact)
    for(const power of [0,.18,.29,.33,.55,.75,.89,1]){
      assert.deepEqual(path(f,power,0),{x:f.x,y:f.y})
      const end=path(f,power,1)
      if(judge(power)==='coffee'){
        assert.equal(end.x,f.cupX)
        assert.equal(end.y,f.cupY-65)
      }else if(judge(power)==='perfect'){
        assert.equal(end.x,f.goal)
        assert.equal(end.y,f.mid)
      }
      for(let i=0;i<=100;i++){
        const p=path(f,power,i/100)
        assert.ok(p.x>0&&p.x<f.w&&p.y>0&&p.y<f.h)
      }
    }
  }
})
test('swipe distance controls aim, and a third catch earns sunglasses until a miss or spill',()=>{
  assert.equal(judge(powerFromGesture(25,-28,1200)),'coffee')
  assert.equal(judge(powerFromGesture(110,-110,1200)),'catch')
  assert.equal(judge(powerFromGesture(0,-105,390)),'perfect')
  assert.equal(judge(powerFromGesture(580,-100,1200)),'miss')
  const streak=['catch','perfect','catch'].reduce(streakAfter,0)
  assert.equal(streak,3)
  assert.equal(streakAfter(streak,'miss'),0)
  assert.equal(streakAfter(streak,'coffee'),0)
})
