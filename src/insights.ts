import { standalone } from './standalone'
import { steps, choices, type Feedback, type Pulse, type Step } from './insightModel'
import type { Lang } from './locale'

type Session = Pulse & { at: number; delivered: number }
const key = 'banglog.v3.pulse'
const idle = 30 * 60 * 1000
let timer: ReturnType<typeof setTimeout> | undefined
let listening = false
// Some browsers expose sessionStorage but reject or silently drop writes.
// Fall back to preview for this page instead of offering an impossible retry.
let storageBlocked = false

export function canCollect() {
  try {
    return (
      !standalone &&
      !storageBlocked &&
      typeof window !== 'undefined' &&
      !!window.crypto?.randomUUID &&
      (location.hash === '' || location.hash === '#home') &&
      !new URLSearchParams(location.search).getAll('qa').includes('1') &&
      navigator.doNotTrack !== '1' &&
      !(navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl &&
      localStorage.getItem('banglog.v3.noMetrics') !== '1' &&
      !!sessionStorage
    )
  } catch {
    return false
  }
}

function read(): Session | undefined {
  if (!canCollect()) return
  try {
    const current: Session = JSON.parse(sessionStorage.getItem(key) || 'null')
    if (
      current &&
      Date.now() >= current.at &&
      Date.now() - current.at < idle &&
      typeof current.id === 'string' &&
      /^[a-f0-9-]{36}$/.test(current.id) &&
      steps.includes(current.step) &&
      ['ko', 'en', 'ja', 'zh', 'es', 'vi'].includes(current.lang) &&
      (current.feedback === undefined || choices.includes(current.feedback))
    )
      return current
    if (current) sessionStorage.removeItem(key)
  } catch (error) {
    // Invalid JSON can be replaced on the next step if storage itself works.
    if (!(error instanceof SyntaxError)) storageBlocked = true
  }
}

function save(value: Session) {
  if (storageBlocked) return false
  try {
    const encoded = JSON.stringify(value)
    sessionStorage.setItem(key, encoded)
    if (sessionStorage.getItem(key) === encoded) return true
  } catch {
    // A disabled or full store should leave the demo usable.
  }
  storageBlocked = true
  return false
}

export function savedFeedback() {
  return read()?.feedback
}

export function resetInsights() {
  storageBlocked = false
  clearTimeout(timer)
  timer = undefined
  if (listening) {
    window.removeEventListener('pagehide', flushInsights)
    document.removeEventListener('visibilitychange', hide)
    listening = false
  }
  try {
    sessionStorage.removeItem(key)
  } catch {
    /* disabled storage */
  }
}

function advance(step: Step, lang: Lang) {
  if (!canCollect()) return
  const s = read() ?? { id: window.crypto.randomUUID(), lang, step, at: 0, delivered: -1 }
  s.at = Date.now()
  if (steps.indexOf(step) > steps.indexOf(s.step)) s.step = step
  if (save(s)) return s
}

// Send a cumulative checkpoint, never raw page URLs, repair details or free text.
// Monotonic acknowledgements also handle out-of-order replies and pagehide races.
async function send(s: Session, feedback?: Feedback, retry = true): Promise<boolean> {
  const { id, lang, step } = s
  const body = JSON.stringify({ action: 'pulse', payload: { id, lang, step, feedback } })
  try {
    if (read()?.id !== id) return false
    const response = await fetch('/api/work', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
      credentials: 'omit',
      referrerPolicy: 'origin',
      signal: AbortSignal.timeout(8000),
    })
    if (response.status === 409 || response.status >= 500) throw Error()
    if (!response.ok || (await response.json()).ok !== true) return false
    const latest = read()
    if (!latest || latest.id !== id) return false
    latest.delivered = Math.max(latest.delivered, steps.indexOf(step))
    if (feedback) latest.feedback = feedback
    save(latest)
    return true
  } catch {
    if (!retry) return false
    await new Promise((resolve) => setTimeout(resolve, 550 + Math.random() * 400))
    return send(s, feedback, false)
  }
}
export function flushInsights() {
  clearTimeout(timer)
  timer = undefined
  const s = read()
  if (s && steps.indexOf(s.step) > s.delivered) void send(s)
}
function hide() {
  if (document.visibilityState === 'hidden') flushInsights()
}
export function trackStep(step: Step, lang: Lang) {
  const s = advance(step, lang)
  if (!s || s.delivered >= steps.indexOf(s.step)) return
  if (!listening) {
    window.addEventListener('pagehide', flushInsights)
    document.addEventListener('visibilitychange', hide)
    listening = true
  }
  // Batch quick taps and the initial home + welcome render into one write.
  if (timer === undefined) timer = setTimeout(flushInsights, 1400)
}
export async function submitFeedback(value: Feedback, lang: Lang): Promise<boolean> {
  const s = advance('inbox', lang)
  if (!s) return false
  if (s.feedback) return s.feedback === value
  clearTimeout(timer)
  timer = undefined
  return send(s, value)
}
