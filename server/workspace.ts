import { createHash } from 'node:crypto'
import { equals, Limit, mac, state } from './store.js'
import type { Ticket } from '../src/workModel.js'

// The browser owns a random beta capability. Invitations carry only the public
// workspace ID, never the capability. Production keys and storage stay unchanged.
export function workspace(auth: unknown) {
  const key = typeof auth === 'object' && auth && 'key' in auth ? auth.key : auth
  const token = typeof key === 'string' ? key : ''
  const owner = /^beta\.[a-f0-9]{64}$/.test(token)
  const id = owner ? mac('beta/' + token).slice(0, 22) : /~([\w-]{22})$/.exec(token)?.[1]
  const suffix = id ? '~' + id : ''
  function admin(value: unknown) {
    if (typeof value !== 'string' || (id ? !owner || !equals(value, token) : !equals(value, mac('admin'))))
      throw new Limit(403)
  }
  function store<T extends { tickets: Ticket[] }, R>(empty: () => T, write: boolean, fn: (d: T) => R) {
    if (!id) return state('work', empty, write, fn)
    // Bound anonymous storage. Read-only visits don't allocate a persistent workspace.
    type Bucket = Record<string, { updated: number; data: T }>
    const shard = createHash('sha256').update(id).digest('hex').slice(0, 2)
    return state(
      'beta/' + shard,
      (): Bucket => ({}),
      write,
      (bucket) => {
        const now = Date.now()
        for (const [slot, row] of Object.entries(bucket))
          if (now - row.updated > 7 * 86400000) delete bucket[slot]
        const data = bucket[id]?.data ?? { ...empty(), tickets: examples(id, now) }
        const result = fn(data)
        if (write) {
          if (!bucket[id] && Object.keys(bucket).length >= 8) throw new Limit(429)
          bucket[id] = { updated: now, data }
        }
        return result
      },
    )
  }
  return { admin, store, suffix, beta: !!id }
}
export type Workspace = ReturnType<typeof workspace>

function examples(id: string, now: number): Ticket[] {
  return (['leak', 'drain'] as const).map((kind, index) => {
    const hex = createHash('sha256')
      .update(id + '/' + kind)
      .digest('hex')
    const created = now - (index + 1) * 3600000
    return {
      id: [
        hex.slice(0, 8),
        hex.slice(8, 12),
        '4' + hex.slice(13, 16),
        'a' + hex.slice(17, 20),
        hex.slice(20, 32),
      ].join('-'),
      kind,
      created,
      updated: created,
      country: 'US',
      city: 'San Jose',
      building: 'Demo A',
      brief: index ? 'The kitchen sink drains slowly.' : 'A ceiling stain appeared after a leak upstairs.',
      scope: 'visit',
      currency: 'USD',
      trial: true,
      stats: false,
      rev: 1,
      epoch: 0,
      status: 'open',
      messages: [],
      bids: index
        ? []
        : [
            {
              id: 'example',
              name: 'Demo Plumbing',
              scope: 'Inspect the ceiling and locate the leak.',
              price: 85,
              date: new Date(now + 86400000).toISOString().slice(0, 10),
            },
          ],
    }
  })
}
