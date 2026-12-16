import type { Kind } from './guide'
import type { Access, Ticket } from './workModel'

export type Profile = {
  id: string
  building: string
  country: string
  city: string
  unit: string
  room?: string
  asset?: string
  code?: string
  kind?: Kind
}
export type Office = Pick<Profile, 'id' | 'building' | 'country' | 'city'>
export type OfficeListing = Office & {
  desk: string
  units: { profile: Profile; key: string }[]
}
export type Inbox = {
  office: Office
  requests: {
    unit: string
    access: Access
    kind: Kind
    created: number
    status: Ticket['status']
    priority?: Ticket['priority']
    task?: import('./workModel').OfficeTask
    hasPhoto?: boolean
  }[]
}
export type Connection = { profile: Profile; key: string }
export const connectionStorageKey = 'banglog.v3.connection'
const keyPattern = /^[\w-]{43}(?:~[\w-]{22})?$/
export function connection(): Connection | undefined {
  try {
    const c = JSON.parse(localStorage.getItem(connectionStorageKey) || 'null') as Connection | null
    if (c?.profile && /^[0-9a-f-]{36}$/i.test(c.profile.id) && keyPattern.test(c.key)) return c
  } catch {
    /* device storage is optional */
  }
}
export function connectedHome() {
  return connection()?.profile
}
export function parseHomeLink(value: string, origin: string) {
  try {
    const url = new URL(value.trim())
    if (url.origin !== origin || url.pathname !== '/' || url.search || url.username || url.password) return
    return /^#connect\/([\w-]{43}(?:~[\w-]{22})?)$/.exec(url.hash)?.[1]
  } catch {
    /* user can paste a corrected link */
  }
}
export function parseAccess(hash: string) {
  const match = /^#(desk|connect)\/([\w-]{43}(?:~[\w-]{22})?)$/.exec(hash)
  return match ? { manager: match[1] === 'desk', key: match[2] } : null
}
export function localReceipt(raw: string, entryId: string): Access | undefined {
  try {
    const links = JSON.parse(raw) as { entryId?: string; access: Access; office?: string }[]
    return links.find((item) => item.entryId === entryId && item.office && item.access?.role === 'owner')
      ?.access
  } catch {
    return undefined
  }
}
