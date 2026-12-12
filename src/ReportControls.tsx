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

export type Screen = 'overview' | 'costs' | 'request'
// Keep the entry in React. History contains only a transient ID and screen,
// never the report, image, note or estimates. Keep the hash for App routing.
export function useResultNavigation(id: string) {
  const [screen, setScreen] = useState<Screen>('overview')
  const titleRef = useRef<HTMLHeadingElement>(null)
  const top = () =>
    requestAnimationFrame(() => {
      if (!titleRef.current) return
      titleRef.current.focus({ preventScroll: true })
      window.scrollTo({ top: 0, behavior: 'instant' })
    })
  useEffect(() => {
    const fromPop = (event: PopStateEvent) => {
      if (event.state?.reportId !== id) return
      const step = event.state.view
      setScreen(step === 'costs' || step === 'request' ? step : 'overview')
      top()
    }
    try {
      window.history.replaceState({ reportId: id, view: 'overview' }, '')
    } catch {
      /* Local file preview */
    }
    window.addEventListener('popstate', fromPop)
    return () => window.removeEventListener('popstate', fromPop)
  }, [id])
  const go = (view: Screen) => {
    if (view !== screen) {
      const h = window.history
      try {
        if (screen === 'overview') h.pushState({ reportId: id, view }, '')
        else if (view === 'overview' && h.state?.reportId === id && h.state.view === screen) {
          h.back()
        } else h.replaceState({ reportId: id, view }, '')
      } catch {
        /* History isn't required to operate the back button. */
      }
      setScreen(view)
    }
    top()
  }
  return { screen, go, titleRef, top }
}
