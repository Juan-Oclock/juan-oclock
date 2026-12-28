export const rooms = ['bedtime', 'strings', 'throw'] as const
export const stamps = ['owl', 'puppet', 'coffee', 'cool', 'time'] as const
export const passportKey = 'juan-passport-v1'
export type Room = typeof rooms[number]
export type Stamp = typeof stamps[number]
type Action = 'puppet' | 'coffee' | 'cool'
export type Discovery = Room | Action
const discoveries: readonly Discovery[] = [...rooms, 'puppet', 'coffee', 'cool']

export function readProgress(raw: string | null): Discovery[] {
  try {
    const saved: unknown = JSON.parse(raw ?? '[]')
    if (Array.isArray(saved)) return discoveries.filter(d => saved.includes(d))
  } catch { /* Ignore a damaged save. */ }
  return []
}

export function earned(seen: readonly Discovery[]) {
  return stamps.filter(stamp => {
    if (stamp === 'owl') return seen.includes('bedtime')
    if (stamp === 'time') return rooms.every(room => seen.includes(room))
    return seen.includes(stamp)
  })
}

// Local walkthroughs never read or overwrite the visitor's Passport.
export function walkthrough(demo: string | false | null): Discovery[] | undefined {
  if (demo === 'first') return []
  if (demo === 'return') return ['bedtime', 'strings', 'puppet']
  if (demo === 'vip' || demo === 'passport' || demo === 'finale' || demo === 'card')
    return [...discoveries]
}

export function welcomeState(seen: readonly Discovery[], demo: string | false | null,
                             storage?: Pick<Storage, 'getItem' | 'setItem'>) {
  const complete = earned(seen).length === stamps.length
  if (demo !== null && demo !== false)
    return { returning: demo === 'return' || demo === 'vip', complete }
  let returning = seen.length > 0
  try {
    const local = storage ?? window.localStorage
    returning ||= local.getItem('juan-visited-v1') === '1' ||
      /^\d{6}$/.test(local.getItem(passportKey + '-id') ?? '')
    if (!returning) local.setItem('juan-visited-v1','1')
  } catch { /* Keep the original introduction if the browser blocks storage. */ }
  return { returning, complete }
}

export function discover(action: Action) {
  document.dispatchEvent(new CustomEvent('discovery', {detail: action}))
}
