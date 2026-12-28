export const rooms = ['bedtime', 'strings', 'throw'] as const
export const stamps = ['owl', 'puppet', 'coffee', 'cool', 'time'] as const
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

export function discover(action: Action) {
  document.dispatchEvent(new CustomEvent('discovery', {detail: action}))
}
