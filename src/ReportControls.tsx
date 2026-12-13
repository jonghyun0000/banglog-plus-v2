import { useState, useEffect, useRef, type ReactNode } from 'react'
import { ChevronDown, Square, Volume2 } from 'lucide-react'
import { tag, useLocale } from './locale'

export function More({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <details className="moreHelp">
      <summary>
        {title}
        <ChevronDown aria-hidden size={22} />
      </summary>
      <div className="moreContent">{children}</div>
    </details>
  )
}

// Only offer speech when this language has a voice on this device.
// Free-form notes, photos and contact details never enter the narration.
export function ReadSteps({ text }: { text: string }) {
  const { lang, t } = useLocale()
  const [voice, setVoice] = useState<SpeechSynthesisVoice>()
  const speech = useRef<SpeechSynthesisUtterance | null>(null)
  const [reading, setReading] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return
    const synth = window.speechSynthesis
    const choose = () =>
      setVoice(synth.getVoices().find((v) => v.localService && v.lang.split(/[-_]/)[0] === lang))
    choose()
    synth.addEventListener?.('voiceschanged', choose)
    return () => {
      synth.removeEventListener?.('voiceschanged', choose)
      if (speech.current) {
        speech.current = null
        synth.cancel()
      }
    }
  }, [lang])
  if (!voice || voice.lang.split(/[-_]/)[0] !== lang) return null
  function play() {
    if (speech.current) {
      speech.current = null
      window.speechSynthesis.cancel()
      setReading(false)
      return
    }
    setFailed(false)
    try {
      const item = new SpeechSynthesisUtterance(text)
      item.lang = voice?.lang || tag(lang)
      item.voice = voice || null
      item.rate = 0.9
      item.onend = item.onerror = (event: SpeechSynthesisEvent) => {
        if (speech.current !== item) return
        setFailed(event.type === 'error')
        setReading(false)
        speech.current = null
      }
      speech.current = item
      setReading(true)
      window.speechSynthesis.speak(item)
    } catch {
      speech.current = null
      setReading(false)
      setFailed(true)
    }
  }
  return (
    <>
      <button type="button" className="speakSteps noPrint" onClick={play}>
        {reading ? <Square aria-hidden size={18} /> : <Volume2 aria-hidden size={22} />}
        {reading
          ? t('멈추기', 'Stop', '停止', '停止', 'Detener', 'Dừng')
          : t('소리로 듣기', 'Read aloud', '読み上げ', '朗读', 'Escuchar', 'Nghe hướng dẫn')}
      </button>
      {failed && (
        <span role="status">
          {t(
            '소리를 재생하지 못했어요.',
            'Audio unavailable.',
            '音声を再生できません。',
            '无法播放。',
            'Audio no disponible.',
            'Không phát được âm thanh.',
          )}
        </span>
      )}
    </>
  )
}

type Task = 'costs' | 'request' | 'nearby' | 'details' | 'office'
export function useResultNavigation(id: string, answer: number, initial: Task) {
  const [view, setView] = useState<{ step: Task; answer: number }>()
  const screen = view?.answer === answer ? view.step : initial
  const titleRef = useRef<HTMLHeadingElement>(null)
  const actionRef = useRef<HTMLDivElement>(null)
  const top = () =>
    requestAnimationFrame(() => {
      titleRef.current?.focus({ preventScroll: true })
      window.scrollTo({ top: 0, behavior: 'instant' })
    })
  const reveal = (focus: boolean) =>
    requestAnimationFrame(() => {
      const el = actionRef.current
      if (!el) return
      if (focus) el.focus({ preventScroll: true })
      const y = el.getBoundingClientRect().top
      if (y < 0 || y > window.innerHeight * (focus ? 0.38 : 0.66)) el.scrollIntoView({ block: 'start' })
    })
  // Never serialize the photo, symptoms or drafts into browser history.
  useEffect(() => {
    const fromPop = (event: PopStateEvent) => {
      if (event.state?.reportId !== id) return
      const step = event.state.answer === answer ? event.state.view : initial
      const next = ['costs', 'request', 'nearby', 'details', 'office'].includes(step) ? step : initial
      setView({ answer, step: next })
      reveal(true)
    }
    try {
      window.history.replaceState({ reportId: id, answer, view: initial }, '')
    } catch {
      /* offline */
    }
    window.addEventListener('popstate', fromPop)
    return () => window.removeEventListener('popstate', fromPop)
  }, [id, answer, initial])
  const go = (step: Task, focus = false) => {
    if (step !== screen) {
      const h = window.history
      try {
        const state = { reportId: id, answer, view: step }
        if (screen === initial) h.pushState(state, '')
        else if (step === initial && h.state?.reportId === id && h.state.view === screen) h.back()
        else h.replaceState(state, '')
      } catch {
        /* in-page controls work without history */
      }
      setView({ step, answer })
    }
    reveal(focus)
  }
  return {
    screen,
    go,
    titleRef,
    actionRef,
    top,
    reset: () => {
      setView(undefined)
      top()
    },
  }
}
