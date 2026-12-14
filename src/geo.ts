import { regions } from './countries'
import { validRegion } from './places'

export type Area = { country: string; region: string }
export type UsArea = { region: string; rate: number; metro: boolean; market?: string; santaClara: boolean }
type Zip = [string, string, number, number, string, boolean]
type Ring = [number, number][]
export type Index = {
  zips: Zip[]
  states: Record<string, Ring[]>
  metros: Record<string, number>
  rates: Record<string, number>
}

let pending: Promise<Index> | undefined
async function read<T>(path: string): Promise<T> {
  const res = await fetch(path, { signal: AbortSignal.timeout(12000) })
  if (!res.ok) throw Error('area data')
  return res.json()
}
export function usIndex() {
  return (pending ??= read<Index>('/us-areas-v1.json').catch((err) => {
    pending = undefined
    throw err
  }))
}
export const usState = (region: string) => region.match(/(?:^|, )([A-Z]{2})$/)?.[1]
function fromZip(row: Zip, data: Index): UsArea {
  const [, region, , , metro, santaClara] = row
  return {
    region,
    rate: data.metros[metro] ?? data.rates[usState(region)!],
    metro: !!metro,
    market: metro,
    santaClara,
  }
}
export function lookupUs(raw: string, data: Index): UsArea | undefined {
  const norm = (s: string) =>
    s
      .normalize('NFD')
      .replace(/\p{M}|[.,]/gu, '')
      .trim()
      .replace(/ +/g, ' ')
      .toLowerCase()
  const key = norm(raw)
  if (!key) return
  const state = key.toUpperCase()
  if (Object.hasOwn(data.rates, state))
    return { region: state, rate: data.rates[state], metro: false, santaClara: false }
  const zip = /^\d{5}$/.test(key)
  const matches = new Map<string, { count: number; area: UsArea }>()
  let name: string | undefined
  for (const row of data.zips) {
    if (zip) {
      if (row[0] === key) return fromZip(row, data)
      continue
    }
    const city = norm(row[1])
    if (city !== key && city.slice(0, -3) !== key) continue
    if (name && name !== row[1]) return // ambiguous town without state
    name = row[1]
    // Use the most common market for a city spanning several postal counties.
    const group = row[4] + '-' + row[5]
    const item = matches.get(group)
    if (item) item.count++
    else matches.set(group, { count: 1, area: fromZip(row, data) })
  }
  return [...matches.values()].sort((a, b) => b.count - a.count)[0]?.area
}
function contains(rings: Ring[], x: number, y: number) {
  let inside = false
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [a, b] = ring[i],
        [c, d] = ring[j]
      if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) inside = !inside
    }
  }
  return inside
}
const distance = (lat: number, lon: number, y: number, x: number) =>
  111.2 * Math.hypot(y - lat, (x - lon) * Math.cos((lat * Math.PI) / 180))
export function nearbyUs(lat: number, lon: number, data: Index, accuracy = 0) {
  const state = Object.keys(data.states).find((id) => contains(data.states[id], lon, lat))
  if (!state) return ''
  // Near borders don't infer a legal jurisdiction from an uncertain fix.
  const dy = Math.max(0.005, accuracy / 110000),
    dx = dy / Math.cos((lat * Math.PI) / 180)
  if (
    ![
      [dx, 0],
      [-dx, 0],
      [0, dy],
      [0, -dy],
    ].every(([x, y]) => contains(data.states[state], lon + x, lat + y))
  )
    return ''
  let best = 35,
    region = state
  if (accuracy > 10000) return state
  for (const [, name, y, x] of data.zips) {
    if (Math.abs(y - lat) > 0.33 || !name.endsWith(', ' + state)) continue
    const km = distance(lat, lon, y, x)
    if (km < best) {
      best = km
      region = name
    }
  }
  return region
}
export async function resolveLocation({
  latitude: lat,
  longitude: lon,
  accuracy,
}: Pick<GeolocationCoordinates, 'latitude' | 'longitude' | 'accuracy'>): Promise<Area> {
  if (
    ![lat, lon, accuracy].every(Number.isFinite) ||
    Math.abs(lat) > 90 ||
    Math.abs(lon) > 180 ||
    accuracy < 0 ||
    accuracy > 50000
  )
    throw Error('accuracy')
  const { iso1A2Code } = await import('@rapideditor/country-coder')
  const country = iso1A2Code([lon, lat])
  if (!country || !regions.has(country)) throw Error('country')
  let region = ''
  if (country === 'US') region = nearbyUs(lat, lon, await usIndex(), accuracy)
  if (country === 'KR' && accuracy <= 10000) {
    const districts = await read<[string, number, number][]>('/kr-areas-v1.json')
    let best = 30
    for (const [name, y, x] of districts) {
      const km = distance(lat, lon, y, x)
      if (km < best && validRegion(name)) {
        region = name
        best = km
      }
    }
  }
  return { country, region }
}
