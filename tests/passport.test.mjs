import test from 'node:test'
import assert from 'node:assert/strict'
import { earned, readProgress, stamps, walkthrough, welcomeState, passportKey } from '../portfolio/src/passport-progress.ts'

test('a second visit gets a wave even without stamps',()=>{
  const data = new Map()
  const storage = { getItem: key=>data.get(key), setItem:(key,value)=>data.set(key,value) }
  assert.deepEqual(welcomeState([],null,storage),{returning:false,complete:false})
  assert.deepEqual([...data],[['juan-visited-v1','1']])
  assert.deepEqual(welcomeState([],false,storage),{returning:true,complete:false})
})

test('existing Passport holders get a wave and only a full book gets shades',()=>{
  const storage = { getItem: key=>key===passportKey+'-id'?'902018':null }
  assert.deepEqual(welcomeState([],false,storage),{returning:true,complete:false})
  assert.deepEqual(welcomeState(['puppet'],false,{}),{returning:true,complete:false})
  const all = ['strings','throw','coffee','bedtime','puppet','cool']
  assert.deepEqual(welcomeState(all,false,{}),{returning:true,complete:true})
})

test('storage restrictions leave the first introduction intact',()=>{
  const blocked = ()=>{throw new Error('Storage disabled')}
  for (const getItem of [blocked,()=>null])
    assert.deepEqual(welcomeState([],null,{getItem,setItem:blocked}),{returning:false,complete:false})
})

test('greeting previews have isolated progress and never access real storage',()=>{
  let touched = false
  const access = ()=>{touched=true}
  for (const [demo,count] of [['first',0],['return',2],['vip',5]]) {
    const sample = walkthrough(demo)
    assert.equal(earned(sample).length,count)
    assert.deepEqual(welcomeState(sample,demo,{getItem:access,setItem:access}),
      {returning:count>0,complete:count===5})
  }
  assert.equal(touched,false)
})

test('a visit can earn Night Owl and Time Traveler together, without granting action stamps',()=>{
  assert.deepEqual(earned(['throw','strings','throw']),[])
  assert.deepEqual(earned(['strings','throw','bedtime']),['owl','time'])
  assert.deepEqual(earned(['bedtime','bedtime']),['owl'])
})

test('five unique stamps require every action and all three rooms, in any order',()=>{
  const actions=['cool','strings','puppet','bedtime','throw','coffee']
  assert.deepEqual(earned(actions),stamps)
  for (const item of actions) assert.ok(earned(actions.filter(x=>x!==item)).length<5)
  assert.deepEqual(earned(['cool','cool','puppet','throw','coffee']),['puppet','coffee','cool'])
})

test('browser saves keep only recognized discoveries and ignore corrupt values',()=>{
  for(const invalid of [null,'','[','123','{}','"coffee"'])assert.deepEqual(readProgress(invalid),[])
  assert.deepEqual(readProgress('["owl","coffee","coffee","wrong",null,4,"strings"]'),['strings','coffee'])
  assert.deepEqual(earned(readProgress(JSON.stringify(['coffee','strings','throw','puppet','cool','bedtime']))),stamps)
})
