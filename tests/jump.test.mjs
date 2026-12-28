import test from 'node:test'
import assert from 'node:assert/strict'
import { keyframes, skeleton } from '../portfolio/src/jump-motion.ts'

function points(frame) {
  return [frame.head, frame.eye, ...Object.values(frame.L), ...Object.values(frame.R)].map(frame.project)
}

test('playback loops cleanly and each scrubber step keeps the joints in frame', () => {
  const first = points(skeleton(0, null))
  let prev = first
  for (let step = 1; step <= 1000; step++) {
    const current = points(skeleton(step / 1000, null))
    current.forEach(({x, y}, index) => {
      assert.ok(x > 0 && x < 1000 && y > 0 && y < 824)
      assert.ok(Math.hypot(x - prev[index].x, y - prev[index].y) < 4)
    })
    prev = current
  }
  assert.deepEqual(prev, first)
})

test('grabbing or releasing a joint without displacement preserves every pose', () => {
  for (const t of keyframes) {
    const atRest = points(skeleton(t, null))
    for (const joint of ['wrist', 'knee']) {
      assert.deepEqual(points(skeleton(t, {joint, dx: 0, dy: 0})), atRest)
    }
  }
})

test('dragging across the stage keeps limbs within reach and leaves the head in place', () => {
  for (const t of keyframes) {
    const base = skeleton(t, null)
    for (const joint of ['wrist', 'knee']) {
      for (const [dx, dy] of [[1200, -900], [-1200, 900], [0, 1000], [1200, 0]]) {
        const {R, head} = skeleton(t, {joint, dx, dy})
        assert.deepEqual(head, base.head)
        const origin = joint === 'wrist' ? R.shoulder : R.hip
        const reach = Math.hypot(R[joint].x - origin.x, R[joint].y - origin.y)
        assert.ok(reach > 0 && reach <= (joint === 'wrist' ? 242.01 : 161.01))
      }
    }
  }
})
