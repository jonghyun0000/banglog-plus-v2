import { connectedHome } from './connection'
import replay from './replay.json'
import type { Advice, Diagnosis } from './diagnosis'
import { guides, type Kind } from './guide'
export type Entry = {
  id: string
  created: number
  kind: Kind
  note: string
  image?: string
  afterPhoto?: string
  source: 'example' | 'manual' | 'photo' | 'advice'
  initialPrediction?: { kind: Kind; model: string; proof: string }
  run?: {
    prediction?: string
    model: string
    ms: number
    recorded?: boolean
    sample?: boolean
    caseConsent?: boolean
  }
  diagnosis?: Diagnosis
  advice?: Advice
  answer: number
  size: { width: number; height: number; depth: number; damageCm: number }
  scope: 'patch' | 'wall' | 'room'
  units?: 'metric' | 'imperial'
  measured?: boolean
  measuredScope?: Entry['scope']
  selected?: string
  tone?: string
  texture?: string
  hex?: string
  room?: string
  residentRole?: 'tenant' | 'owner'
  repairCause?: 'unknown' | 'wear' | 'accident' | 'shared' | 'neighbor' | 'defect'
  residentProof?: string[]
  caseScope?: import('./caseQuery').CaseScope
  actualCost?: number
  currency?: string
  moved?: boolean
  actualCode?: string
  memo?: string
  done?: boolean
  completedAt?: number
  followUp?: { at: number; recurred: boolean }
  receipt?: import('./documentScan').ScannedReceipt
  paired?: boolean
  ticketId?: string
  ticketRevision?: number
  visits?: { at: number; fix: string; provider?: string; amount: number; approved?: boolean }[]
  previousId?: string
  visitPrep?: import('./EstimateTypes').VisitPrep
  outcome?: Omit<import('./workModel').Visit, 'total'>
  follow?: number
  quotes?: import('./quoteCheck').Quote[]
}
// Legacy records without a scope confirmed all four dimensions together.
export function selectScope(e: Entry, scope: Entry['scope']): Partial<Entry> {
  if (e.measuredScope && e.measuredScope !== scope) {
    return { scope, measured: false, measuredScope: undefined }
  }
  return { scope }
}

export function entry(kind: Kind, source: Entry['source'], note = ''): Entry {
  return {
    id: crypto.randomUUID(),
    created: Date.now(),
    kind,
    note,
    source,
    answer: source === 'example' ? 0 : -1,
    size: { width: 3.6, height: 2.3, depth: 3, damageCm: 8 },
    scope: 'patch',
  }
}
export function example(kind: Kind): Entry {
  const guide = guides[kind]
  const e = entry(kind, 'example')
  if (guide.photo) e.image = '/images/' + guide.photo + '.webp'
  if (kind === 'leak' || kind === 'drain' || kind === 'wallpaper') {
    const { model, ms, diagnosis } = replay[kind]
    return {
      ...e,
      answer: kind === 'leak' ? 1 : 0,
      diagnosis: diagnosis as Diagnosis,
      run: { model, ms, recorded: true, sample: true },
    }
  }
  const titles: Partial<Record<Kind, string>> = {
    moisture: '실리콘 주변에 검은 반점이 있어요',
    tile: '타일에 금이 갔어요',
    floor: '바닥에 긁힌 자국이 있어요',
    heating: '온수가 나오지 않아요',
    electric: '등기구가 천장에서 빠졌어요',
  }
  const details: Partial<Record<Kind, string>> = {
    moisture: '마감재 접합부에 짙은 반점이 보여요. 사진만으로 곰팡이 여부는 확정할 수 없어요.',
  }
  if (kind === 'moisture' || kind === 'electric') e.answer = 2

  const signs: Partial<Record<Kind, Diagnosis['sign']>> = {
    moisture: 'moisture',
    floor: 'floor_scratch',
    tile: 'tile_crack',
    heating: 'heater',
    electric: 'electrical_fixture',
  }
  if (titles[kind])
    e.diagnosis = {
      kind,
      title: titles[kind]!,
      sign: signs[kind],
      quality: 'clear',
      hazard: kind === 'moisture' ? 'dark_spots' : 'none',
      observation: details[kind] || guide.desc,
      reason: '이해를 돕기 위해 만든 예시 사진과 상황이에요.',
      box: guide.box ?? null,
      condition: ['tile', 'floor'].includes(kind) ? 'clear' : 'inspect',
      tone: '베이지',
      texture: '직물',
      followUp: guide.question,
    }
  return e
}
export const won = (n: number) => n.toLocaleString('ko-KR') + '원'
export async function http<T>(route: string, body: object, signal?: AbortSignal): Promise<T> {
  const res = await fetch('/api/' + route, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  })
  const data = await res.json()
  if (!res.ok) throw Error(data.error || '지금 요청을 처리할 수 없어요.')
  return data
}
export async function prepare(file: File): Promise<string> {
  if (file.size > 25 * 1024 * 1024) throw Error('25MB 이하의 사진을 선택해 주세요.')
  if (!file.type.startsWith('image/') || file.type.includes('svg')) throw Error('사진 파일을 선택해 주세요.')
  const src = URL.createObjectURL(file)
  try {
    const photo = new Image()
    photo.src = src
    try {
      await photo.decode()
    } catch {
      throw Error('사진을 열 수 없어요. JPG, PNG 또는 WebP로 다시 선택해 주세요.')
    }
    const scale = Math.min(1, 1600 / Math.max(photo.width, photo.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(photo.width * scale)
    canvas.height = Math.round(photo.height * scale)
    if (Math.min(canvas.width, canvas.height) < 64) throw Error('조금 더 큰 사진으로 다시 시도해 주세요.')
    const c = canvas.getContext('2d')!
    c.fillStyle = 'white'
    c.fillRect(0, 0, canvas.width, canvas.height)
    c.drawImage(photo, 0, 0, canvas.width, canvas.height)
    // Leave room for two base64 images plus metadata within a 4.5 MB function request.
    for (const quality of [0.88, 0.78, 0.68, 0.56, 0.42]) {
      const data = canvas.toDataURL('image/jpeg', quality)
      if (data.length <= 2_150_000) return data
    }
    throw Error('사진 용량이 너무 커요. 크기를 줄이고 다시 시도해 주세요.')
  } finally {
    URL.revokeObjectURL(src)
  }
}
export async function records(operation: 'list' | 'save' | 'delete', e?: Entry): Promise<Entry[]> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const r = indexedDB.open('banglog-repairs-v2' + (connectedHome()?.id || ''), 1)
    r.onupgradeneeded = () => r.result.createObjectStore('reports', { keyPath: 'id' })
    r.onsuccess = () => resolve(r.result)
    r.onerror = () => reject(r.error)
  })
  try {
    return await new Promise<Entry[]>((resolve, reject) => {
      const tx = db.transaction('reports', operation === 'list' ? 'readonly' : 'readwrite')
      const store = tx.objectStore('reports')
      if (operation === 'save' && e) store.put(e)
      if (operation === 'delete' && e) store.delete(e.id)
      const all = store.getAll()
      tx.oncomplete = () => resolve((all.result as Entry[]).sort((a, b) => b.created - a.created))
      tx.onabort = () => reject(tx.error)
      tx.onerror = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}
