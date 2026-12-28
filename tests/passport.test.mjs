import test from 'node:test'
import assert from 'node:assert/strict'
import { earned, readProgress, stamps } from '../portfolio/src/passport-progress.ts'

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
