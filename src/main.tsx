import { flushInsights, trackStep } from './insights'
import { Welcome } from './Welcome'
import { welcomeKey, showWelcome } from './welcomePolicy'
import { lookupUs, usIndex, usState, type Area, type UsArea } from './geo'
import { ConnectionPage } from './Connection.tsx'
import { connectedHome, connectionStorageKey, type Profile } from './connection'
import { houseFile, profileHouse } from './House'
import { cacheTicket } from './LinkLedger'
import { HomeStatus } from './Timeline'
import { guessArea } from './journey'
import { withCompletion } from './fieldReview'
import { AdminPage, WorkRoom, RoomLinks } from './Work'
import { createRoot } from 'react-dom/client'
import { useState, useEffect, useEffectEvent, useLayoutEffect, useRef, type ChangeEvent } from 'react'
import {
  Menu,
  Globe2,
  MapPin,
  Images,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  ShieldCheck,
  Camera,
  Clock3,
  Trash2,
  FileText,
  House,
  X,
  ArrowRight,
} from 'lucide-react'
import {
  initialLang,
  languageUrl,
  linkLanguage,
  type Lang,
  getCountry,
  getSetting,
  setSetting,
  LocaleContext,
  makeLocale,
  names,
  tag,
  amount,
  entryCurrency,
} from './locale'
import { Privacy, Settings, EmergencyContacts } from './Settings'
import { guideFor } from './guideLocale'
import { localizeDiagnosis, localizeAdvice } from './triageLocale'
import { instantWarning } from './triageSafety'
import { analyzeTextSignals, guessIssue, hasSewageBackflow } from './triageSignals'
import { Gallery, Hero, Modal, Busy, pictures } from './Home'
import { Places } from './PlacesView'
import { CameraCapture } from './CameraCapture'
import { Report, SaveDialog } from './Report'
import { entry, example, records, prepare, http, type Entry } from './state'
import { kinds, type Kind } from './guide'
import type { Diagnosis, Advice } from './diagnosis'

import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css'
import './style.css'
import './finish.css'
import './repairSheet.css'
import './House.css'
import './Capture.css'
import './EstimateTools.css'
import './follow.css'
import './work.css'
import './intake.css'
import './repairProof.css'
import './insights.css'
import './stages.css'
import './connection.css'
import './documentScan.css'
import './journey.css'
import './result.css'
import './costEase.css'
import './quoteEase.css'
import './quickCost.css'
import './caseNotes.css'
import './resident.css'
import { HouseView } from './HouseView'
import { CaptureInput, MaskPhoto } from './CaptureTools'
import { labels } from './workText'
import { ShieldUser } from 'lucide-react'
import { asset, standalone } from './standalone'

type Page = 'home' | 'gallery' | 'records' | 'nearby' | 'report' | 'house' | 'admin' | 'work' | 'connect'
const pageIds = ['home', 'gallery', 'nearby', 'records', 'house'] as const
function forCurrentHome(e: Entry): Entry {
  const state =
    getCountry() === 'US' && getSetting('regionCountry') === 'US' ? usState(getSetting('region')) : undefined
  if (state && !e.done) return { ...e, caseScope: state === 'CA' ? 'US-CA' : undefined }
  if (e.caseScope || e.done) return e
  const place = getSetting('caseScope')
  const country = getCountry()
  if ((place === 'KR' && !country) || (place === 'US-CA' && (!country || country === 'US')))
    return { ...e, caseScope: place }
  return e
}
function linkedExample() {
  const kind = pictures.find((k) => '#' + k === location.hash)
  return kind ? forCurrentHome(example(kind)) : undefined
}
const path = (): Page => {
  const hash = location.hash.slice(1)
  if (hash.startsWith('connect/') || hash.startsWith('desk/')) return 'connect'
  if (hash === 'admin') return 'admin'
  if (hash.startsWith('work/')) return 'work'
  return pageIds.some((id) => id === hash)
    ? (hash as Page)
    : hash === 'report' || pictures.some((k) => k === hash)
      ? 'report'
      : 'home'
}
function syncLanguageUrl(lang: Lang, force = false) {
  const href = languageUrl(location.href, lang, force)
  if (href === location.href) return
  try {
    history.replaceState(history.state, '', href)
  } catch {
    // A file-based demo may block rewriting the query. Keep the in-memory selection.
  }
}
function App() {
  const [page, setPage] = useState<Page>(path)
  // Changing a private link can change the authenticated role without changing the page.
  const [roomHash, setRoomHash] = useState(() => location.hash)
  const [modal, setModal] = useState<
    | 'welcome'
    | 'managerWelcome'
    | 'photo'
    | 'camera'
    | 'text'
    | 'settings'
    | 'menu'
    | 'save'
    | 'delete'
    | 'privacy'
    | null
  >(() => {
    if (standalone || !showWelcome(location.hash, location.search, getSetting(welcomeKey))) return null
    return new URLSearchParams(location.search).get('demo') === 'manager' ? 'managerWelcome' : 'welcome'
  })
  const [report, setReport] = useState<Entry | undefined>(linkedExample)
  const [lang, setLang] = useState(initialLang)
  const showingTour = modal === 'welcome' || modal === 'managerWelcome'
  useEffect(() => {
    if (page === 'home' && !standalone) trackStep('visit', lang)
  }, [page, lang])
  const [country, setCountry] = useState(getCountry)
  const [region, setRegion] = useState(() =>
    country && country === getSetting('regionCountry') ? getSetting('region') : '',
  )
  const [area, setArea] = useState<UsArea>()
  useEffect(() => {
    if (showingTour || country !== 'US' || !region || standalone) return
    let active = true
    void usIndex()
      .then((data) => {
        if (active) setArea(lookupUs(region, data))
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [country, region, showingTour])
  const locale = makeLocale(
    lang,
    country,
    () => setModal('settings'),
    region,
    applyArea,
    country === 'US' && area?.region === region ? area : undefined,
  )
  const {
    t,
    brand,
    openSettings,
    settingsLabel,
    uploadLabel,
    photoLabel,
    textLabel,
    privacyLabel,
    imageError,
    recordError,
  } = locale
  const words = labels(lang)
  const pages = {
    house: words.house,
    home: t('홈', 'Home', 'ホーム', '首页', 'Inicio', 'Trang chủ'),
    gallery: t('수리 사례', 'Repair examples', '修理事例', '维修示例', 'Ejemplos', 'Ví dụ sửa chữa'),
    nearby: t(
      '주변 업체',
      'Find a local pro',
      '近くの業者',
      '附近商家',
      'Buscar profesionales',
      'Tìm thợ gần đây',
    ),
    records: t('수리 기록', 'Repair history', '修理記録', '维修记录', 'Historial', 'Lịch sử sửa chữa'),
  }
  const menu = t('메뉴', 'Menu', 'メニュー', '菜单', 'Menú', 'Trình đơn')
  const removeLabel = t('기록 삭제', 'Delete report', '記録を削除', '删除记录', 'Borrar informe', 'Xóa hồ sơ')
  const headline = t(
    '우리 집 수리와 관리',
    'Home repairs and history',
    '住まいの修理と履歴',
    '家庭维修与记录',
    'Reparaciones e historial de tu hogar',
    'Sửa chữa và lịch sử nhà ở',
  )
  useLayoutEffect(() => {
    if (linkLanguage(location.search) === lang && getSetting('lang') !== lang) setSetting('lang', lang)
    const sync = () => syncLanguageUrl(lang)
    sync()
    window.addEventListener('popstate', sync)
    window.addEventListener('hashchange', sync)
    return () => {
      window.removeEventListener('popstate', sync)
      window.removeEventListener('hashchange', sync)
    }
  }, [lang])
  useLayoutEffect(() => {
    document.documentElement.lang = tag(lang)
    document.title = brand + ' Plus · ' + headline
    document.querySelector('meta[name="description"]')?.setAttribute('content', headline)
    document
      .querySelector('meta[name="apple-mobile-web-app-title"]')
      ?.setAttribute('content', brand + ' Plus')
    if (!standalone)
      document
        .querySelector('link[rel="manifest"]')
        ?.setAttribute('href', lang === 'ko' ? '/manifest.webmanifest' : '/manifest-' + lang + '.webmanifest')
  }, [lang, headline, brand])
  const [saved, setSaved] = useState<Entry[]>([])
  const [remove, setRemove] = useState<Entry>()
  const [note, setNote] = useState('')
  const [image, setImage] = useState('')
  const [sample, setSample] = useState(false)
  const [configured, setConfigured] = useState<boolean | undefined>(standalone ? false : undefined)
  useEffect(() => {
    if (standalone || showingTour || configured !== undefined) return
    const controller = new AbortController()
    fetch('/api/status', { signal: controller.signal })
      .then((r) => r.json())
      .then((s) => {
        if (!controller.signal.aborted) setConfigured(s.configured === true)
      })
      .catch(() => {
        if (!controller.signal.aborted) setConfigured(false)
      })
    return () => controller.abort()
  }, [showingTour, configured])
  const [zoom, setZoom] = useState('')
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const camera = useRef<HTMLInputElement>(null),
    upload = useRef<HTMLInputElement>(null),
    detail = useRef<HTMLInputElement>(null)
  const current = useRef<AbortController | null>(null)
  const previous = useRef<Page>('home')
  const activeHash = useRef(location.hash)
  const showRecordError = useEffectEvent(() => setToast(recordError))
  useEffect(() => {
    // The sample needs no saved repairs or photos. Read them when the visitor
    // enters the app, including after a hash change or photo handoff.
    if (showingTour) return
    let active = true
    const storageError = () => {
      if (active) showRecordError()
    }
    const refresh = () => {
      const id = connectedHome()?.id
      records('list')
        .then((items) => {
          if (active && id === connectedHome()?.id) {
            setSaved(items)
            setReport((prev) => {
              const persisted = items.find((x) => x.id === prev?.id)
              return prev && persisted?.followUp ? { ...prev, followUp: persisted.followUp } : prev
            })
          }
        })
        .catch(storageError)
    }
    refresh()
    window.addEventListener('banglog-records', refresh)
    window.addEventListener('banglog-store-error', storageError)
    return () => {
      active = false
      window.removeEventListener('banglog-records', refresh)
      window.removeEventListener('banglog-store-error', storageError)
    }
  }, [showingTour])
  useEffect(() => {
    const switchHome = (ev: StorageEvent) => {
      if (ev.key === connectionStorageKey || ev.key === null) location.reload()
    }
    window.addEventListener('storage', switchHome)
    // Query and fragment changes together can trigger only popstate. A tab switch
    // within the same report also fires popstate and must keep the current draft.
    const navigate = () => {
      if (activeHash.current === location.hash) return
      activeHash.current = location.hash
      close()
      setReport(linkedExample())
      setRoomHash(location.hash)
      setPage(path())
      window.scrollTo(0, 0)
    }
    window.addEventListener('popstate', navigate)
    window.addEventListener('hashchange', navigate)
    return () => {
      window.removeEventListener('popstate', navigate)
      window.removeEventListener('hashchange', navigate)
      window.removeEventListener('storage', switchHome)
    }
  }, [])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 3500)
    return () => clearTimeout(t)
  }, [toast])
  function applyLanguage(id: Lang) {
    setLang(id)
    const stored = setSetting('lang', id)
    syncLanguageUrl(id, !stored)
    if (!stored) setToast(recordError)
  }
  function finishTour() {
    setSetting(welcomeKey, '1')
    close()
  }
  function close() {
    current.current?.abort()
    current.current = null
    setBusy('')
    setError('')
    setConsent(false)
    setModal(null)
    setZoom('')
    setSample(false)
    setImage('')
    setNote('')
  }
  function navigate(next: Page, slug: string = next) {
    if (page === 'home' && next !== 'home') flushInsights()
    close()
    if (next === 'report' && page !== 'report') previous.current = page
    if (next !== 'report') setReport(undefined)
    if (location.hash !== '#' + slug) history.pushState(null, '', '#' + slug)
    activeHash.current = location.hash
    setRoomHash(location.hash)
    setPage(next)
    window.scrollTo(0, 0)
  }
  function open(e: Entry) {
    const area = e.source === 'example' || e.run?.sample ? undefined : guessArea(e.note, lang)
    setReport(forCurrentHome(!e.room && area ? { ...e, room: area } : e))
    navigate('report', e.source === 'example' && page !== 'records' ? e.kind : 'report')
  }
  function updateRegion(value: string, areaCountry = country) {
    setRegion(value)
    if (!setSetting('region', value) || !setSetting('regionCountry', areaCountry)) setToast(recordError)
  }
  function applyArea({ country: next, region: district }: Area) {
    const scope = next === 'US' && usState(district) === 'CA' ? 'US-CA' : undefined
    const stored = setSetting('country', next)
    if (!setSetting('caseScope', scope ?? '') || !stored) setToast(recordError)
    setCountry(next)
    updateRegion(district, next)
    setReport((s) => (s ? { ...s, caseScope: scope } : s))
  }
  async function connect(p: Profile) {
    setSaved([])
    setReport(undefined)
    applyArea({ country: p.country, region: p.city })
    try {
      const file = await houseFile()
      if (connectedHome()?.id !== p.id) return
      await houseFile(profileHouse(file, p))
      setSaved(await records('list'))
    } catch {
      setToast(recordError)
    }
    if (connectedHome()?.id === p.id) {
      history.replaceState(null, '', '#house')
      navigate('house')
    }
  }
  function write(value = '') {
    close()
    setNote(value)
    setModal('text')
  }
  function openPhoto() {
    close()
    setModal('photo')
  }
  async function trySample(kind: Kind) {
    const src = example(kind).image
    if (!src || configured === false) return
    openPhoto()
    const controller = new AbortController()
    current.current = controller
    setBusy(
      t(
        '예시 사진 준비 중',
        'Preparing sample',
        '写真を準備中',
        '正在加载示例',
        'Preparando ejemplo',
        'Đang tải ảnh mẫu',
      ),
    )
    try {
      const result = await fetch(src, { signal: controller.signal })
      if (!result.ok) throw Error()
      const file = await result.blob()
      const jpg = await prepare(new File([file], 'sample.webp', { type: file.type }))
      if (!controller.signal.aborted) {
        setImage(jpg)
        setSample(true)
      }
    } catch {
      if (!controller.signal.aborted) setError(imageError)
    } finally {
      if (!controller.signal.aborted) setBusy('')
    }
  }
  async function selectPhoto(file: File, extra = false) {
    if (busy) return
    if (!extra && modal !== 'photo') {
      setModal('photo')
      setConsent(false)
    }
    if (!extra) setZoom('')
    setBusy(
      t(
        '사진을 준비하고 있어요',
        'Preparing photo…',
        '写真を準備しています',
        '正在准备照片',
        'Preparando la foto…',
        'Đang chuẩn bị ảnh…',
      ),
    )
    setError('')
    const token = new AbortController()
    current.current = token
    try {
      const src = await prepare(file)
      if (!token.signal.aborted) {
        if (extra) setZoom(src)
        else {
          setImage(src)
          setSample(false)
        }
        setConsent(false)
      }
    } catch (e) {
      if (!token.signal.aborted) setError(lang === 'ko' ? (e as Error).message : imageError)
    } finally {
      if (!token.signal.aborted) setBusy('')
    }
  }
  const fileChange = (ev: ChangeEvent<HTMLInputElement>, extra = false) => {
    const f = ev.target.files?.[0]
    ev.target.value = ''
    if (f) void selectPhoto(f, extra)
  }
  const signal = analyzeTextSignals(note).urgent
  const urgent =
    signal !== 'none'
      ? instantWarning(signal, lang)
      : hasSewageBackflow(note)
        ? [
            t(
              '오수 역류가 의심돼요',
              'Possible sewage backup',
              '汚水逆流の疑い',
              '可能出现污水倒灌',
              'Posible reflujo de aguas residuales',
              'Có thể nước thải đang trào ngược',
            ),
            guideFor('drain', lang).first[2],
          ]
        : null
  async function analyze() {
    if (busy || !consent || urgent || configured === false) return
    const start = performance.now()
    const controller = new AbortController()
    current.current = controller
    setBusy(
      t(
        '위험 신호와 증상을 확인하고 있어요',
        'Checking symptoms and risks…',
        '症状と危険の兆候を確認中です',
        '正在检查症状和危险迹象',
        'Revisando síntomas y riesgos…',
        'Đang kiểm tra triệu chứng và nguy cơ…',
      ),
    )
    setError('')
    try {
      if (image) {
        const {
          diagnosis: d,
          model,
          prediction,
        } = await http<{ diagnosis: Diagnosis; model: string; prediction?: string }>(
          'diagnose',
          { image, detailImage: zoom || undefined, note, language: lang, consent: true },
          controller.signal,
        )
        if (controller.signal.aborted) return
        open({
          ...entry(d.kind, 'photo', note),
          diagnosis: d,
          image,
          run: { model, prediction, caseConsent: true, ms: Math.round(performance.now() - start), sample },
        })
      } else {
        const { advice, model, prediction } = await http<{
          advice: Advice
          model: string
          prediction?: string
        }>('advice', { note, language: lang, consent: true }, controller.signal)
        if (controller.signal.aborted) return
        open({
          ...entry(advice.kind, 'advice', note),
          advice,
          run: { model, prediction, caseConsent: true, ms: Math.round(performance.now() - start) },
        })
      }
    } catch (err) {
      if (!controller.signal.aborted) {
        const message = (err as Error).message
        setError(
          lang === 'ko' && /[가-힣]/.test(message)
            ? message
            : /한도|1분/.test(message)
              ? t(
                  '잠시 후 다시 시도하세요.',
                  'Analysis limit reached. Try later or choose a topic below.',
                  '分析の上限に達しました。時間をおくか下から選択してください。',
                  '已达分析上限。请稍后重试或选择下方类别。',
                  'Límite alcanzado. Inténtalo más tarde o elige una categoría.',
                  'Đã đạt giới hạn. Hãy thử lại sau hoặc chọn mục bên dưới.',
                )
              : /실제 증상과 발생 장소/.test(message)
                ? t(
                    '무슨 일이 어디서 생겼는지 적어 주세요. 예를 들어 주방 천장에서 물이 떨어져요.',
                    'Describe what happened and where. For example, “Water is dripping from my kitchen ceiling.”',
                    '何がどこで起きたかを書いてください。例「台所の天井から水が垂れています」',
                    '请说明发生了什么以及发生的地点。例如“厨房天花板在滴水”。',
                    'Describe qué pasó y dónde. Por ejemplo, «Gotea agua del techo de la cocina».',
                    'Hãy mô tả sự cố và vị trí. Ví dụ “Nước đang nhỏ từ trần nhà bếp.”',
                  )
                : /사진|이미지/.test(message)
                  ? imageError
                  : t(
                      '연결을 확인해 주세요.',
                      'Analysis unavailable. Try again or choose a topic below.',
                      '分析できません。再試行するか下から選んでください。',
                      '分析暂不可用，请重试或选择下方类别。',
                      'Análisis no disponible. Vuelve a intentarlo o elige un tema.',
                      'Không thể phân tích. Thử lại hoặc chọn một mục bên dưới.',
                    ),
        )
      }
    } finally {
      if (!controller.signal.aborted) setBusy('')
    }
  }
  function choose(kind: Kind) {
    if (urgent) return
    open({ ...entry(kind, 'manual', note), image: image || undefined })
  }
  const icons = { home: House, gallery: Images, nearby: MapPin, records: Clock3, house: House }
  const takePhoto = () => setModal('camera')
  const nearbyTitle = region || locale.countryLabel
  const back = page === 'report' && report ? previous.current : 'home'
  return (
    <LocaleContext.Provider value={locale}>
      <header className="appBar">
        <div className="wrap headerIn">
          <button
            className="brand"
            onClick={() => navigate('home')}
            aria-label={brand + ' Plus ' + pages.home}
          >
            <img src={asset('/logo.svg')} alt="" />
            <span>
              {brand} <em>Plus</em>
            </span>
          </button>
          <nav className="desktopNav" aria-label={menu}>
            {pageIds.slice(1).map((id) => (
              <button key={id} aria-current={page === id ? 'page' : undefined} onClick={() => navigate(id)}>
                {pages[id]}
              </button>
            ))}
          </nav>
          <button
            className="location"
            onClick={openSettings}
            aria-label={'Language · ' + settingsLabel}
            title={nearbyTitle || settingsLabel}
          >
            <Globe2 size={17} />
            <span>Language</span>
            <ChevronDown size={14} />
          </button>
          {!standalone && (
            <button
              className="adminEntry"
              aria-label={words.dashboard}
              title={words.dashboard}
              onClick={() => navigate('admin')}
              aria-current={page === 'admin' ? 'page' : undefined}
            >
              <ShieldUser size={18} />
              <span>{words.admin}</span>
            </button>
          )}
          <button className="iconButton mobileMenu" onClick={() => setModal('menu')} aria-label={menu}>
            <Menu size={22} />
          </button>
        </div>
      </header>
      {showingTour && page === 'home' && (
        <Welcome
          startAtInbox={modal === 'managerWelcome'}
          close={finishTour}
          language={applyLanguage}
          photo={() => {
            setSetting(welcomeKey, '1')
            openPhoto()
          }}
        />
      )}
      {modal === 'menu' && (
        <Modal title={menu} close={close}>
          <div className="menuList">
            {pageIds.map((id) => {
              const Icon = icons[id]
              return (
                <button className="listItem" key={id} onClick={() => navigate(id)}>
                  <span className="iconSquare">
                    <Icon size={20} />
                  </span>
                  {pages[id]}
                  <ChevronRight size={18} />
                </button>
              )
            })}
            <button className="listItem" onClick={openSettings}>
              <span className="iconSquare">
                <Globe2 size={20} />
              </span>
              <span>
                {settingsLabel}
                <small>
                  {names[lang]}
                  {nearbyTitle ? ' · ' + nearbyTitle : ''}
                </small>
              </span>
              <ChevronRight size={18} />
            </button>
          </div>
        </Modal>
      )}
      {modal === 'settings' && (
        <Settings
          region={region}
          close={close}
          apply={(id, next, district) => {
            applyLanguage(id)
            if (country !== next || district !== region) applyArea({ country: next, region: district })
            close()
          }}
        />
      )}
      <input
        ref={camera}
        hidden
        type="file"
        accept="image/*"
        capture="environment"
        aria-label={photoLabel}
        onChange={fileChange}
      />
      <input
        ref={upload}
        hidden
        type="file"
        accept="image/*"
        aria-label={uploadLabel}
        onChange={fileChange}
      />
      <input
        ref={detail}
        hidden
        type="file"
        accept="image/*"
        aria-label={t('상세 사진', 'Close-up', '接写写真', '特写', 'Primer plano', 'Ảnh cận cảnh')}
        onChange={(ev) => fileChange(ev, true)}
      />
      <main
        className={'wrap view-' + page}
        onDragOver={(ev) => {
          if (page === 'home') ev.preventDefault()
        }}
        onDrop={(ev) => {
          ev.preventDefault()
          const file = ev.dataTransfer.files[0]
          if (page === 'home' && file) void selectPhoto(file)
        }}
      >
        {page !== 'home' && page !== 'house' && !(page === 'report' && report) && (
          <button className="link back" onClick={() => navigate(back)}>
            <ChevronLeft size={18} />
            {pages[back as keyof typeof pages] || pages.home}
          </button>
        )}
        {page === 'home' && !showingTour && (
          <Hero
            tour={standalone ? undefined : () => setModal('welcome')}
            photo={openPhoto}
            write={() => write()}
            open={open}
            more={() => navigate('gallery')}
            status={<HomeStatus history={saved} onOpen={open} house={() => navigate('house')} />}
          />
        )}
        {!standalone && page === 'connect' && <ConnectionPage key={roomHash} onConnected={connect} />}
        {!standalone && page === 'admin' && <AdminPage />}
        {!standalone && page === 'work' && <WorkRoom key={roomHash} />}
        {page === 'house' && <HouseView history={saved} onClose={() => navigate('home')} onOpen={open} />}
        {page === 'gallery' && <Gallery onReport={open} />}
        {page === 'nearby' && <Places key={country} region={region} setRegion={updateRegion} />}
        {page === 'records' && (
          <section className="narrow page">
            <h1>{pages.records}</h1>
            <RoomLinks />
            <p className="subtitle">
              {t(
                '이 브라우저에 저장한 점검과 견적을 모아 봐요.',
                'Reports and quotes saved in this browser.',
                'このブラウザに保存した記録と見積もりです。',
                '本浏览器中保存的报告和报价。',
                'Informes y presupuestos guardados en este navegador.',
                'Hồ sơ và báo giá đã lưu trong trình duyệt này.',
              )}
            </p>
            {!saved.length ? (
              <div className="empty">
                <Clock3 size={36} />
                <h2>
                  {t(
                    '아직 저장한 기록이 없어요',
                    'No saved reports yet',
                    '保存した記録はありません',
                    '还没有记录',
                    'Aún no hay informes',
                    'Chưa có hồ sơ',
                  )}
                </h2>
                <p>
                  {t(
                    '점검 결과에서 기록 저장을 눌러 주세요.',
                    'Save a report to find it here.',
                    '結果画面から記録を保存してください。',
                    '在结果页保存记录后即可在此查看。',
                    'Guarda un informe para verlo aquí.',
                    'Lưu hồ sơ từ màn hình kết quả để xem tại đây.',
                  )}
                </p>
                <button className="btn" onClick={() => navigate('home')}>
                  {pages.home} <ArrowRight size={17} />
                </button>
              </div>
            ) : (
              <div className="history">
                {saved.map((r) => (
                  <div className="historyRow" key={r.id}>
                    <button className="grow" onClick={() => open(r)}>
                      {r.image ? (
                        <img src={asset(r.image)} alt="" />
                      ) : (
                        <span className="historyIcon">
                          <FileText />
                        </span>
                      )}
                      <div className="grow">
                        <small>
                          {new Date(r.created).toLocaleDateString(tag(lang))} ·{' '}
                          {r.source === 'example' || r.run?.sample ? locale.exampleLabel + ' · ' : ''}
                          {r.done
                            ? locale.doneLabel
                            : t('확인 중', 'Open', '確認中', '待确认', 'Pendiente', 'Đang kiểm tra')}
                        </small>
                        <h3>
                          {r.room ? r.room + ' · ' : ''}
                          {r.advice
                            ? localizeAdvice(r.advice, lang).title
                            : r.diagnosis
                              ? localizeDiagnosis(r.diagnosis, lang).title
                              : guideFor(r.kind, lang).name}
                        </h3>
                        <p>
                          {r.done && r.actualCost !== undefined
                            ? amount(r.actualCost, entryCurrency(r, country), lang)
                            : r.note || guideFor(r.kind, lang).name}
                        </p>
                      </div>
                      <ChevronRight size={20} />
                    </button>
                    <button
                      className="iconButton"
                      aria-label={removeLabel}
                      onClick={() => {
                        setRemove(r)
                        setModal('delete')
                      }}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
        {page === 'report' && (
          <>
            {report ? (
              <Report
                key={report.id}
                leave={() => navigate(back)}
                leaveLabel={pages[back as keyof typeof pages] || pages.home}
                e={report}
                change={(patch) => {
                  if (patch.caseScope === 'KR') applyArea({ country: 'KR', region: '' })
                  else if (patch.caseScope === 'US-CA')
                    applyArea({ country: 'US', region: usState(region) === 'CA' ? region : 'CA' })
                  else if ('caseScope' in patch) applyArea({ country, region: '' })
                  setReport((s) => (s ? { ...s, ...patch } : s))
                }}
                history={saved}
                save={() => setModal('save')}
                region={region}
                setRegion={updateRegion}
                onNew={open}
                onLinked={(room) => void cacheTicket(room, report)}
                retry={() => {
                  openPhoto()
                  if (report.source !== 'example' && !report.run?.sample) setNote(report.note)
                }}
                testPhoto={configured === true ? trySample : undefined}
                manual={() => write(report.note)}
              />
            ) : (
              <div className="empty">
                <House size={34} />
                <h2>
                  {t(
                    '저장하지 않은 진단은 남지 않아요',
                    'This report was not saved.',
                    '保存されていない記録です。',
                    '此记录未保存。',
                    'El informe no se guardó.',
                    'Hồ sơ này chưa được lưu.',
                  )}
                </h2>
                <button className="btn" onClick={() => navigate('home')}>
                  {pages.home}
                </button>
              </div>
            )}
          </>
        )}
      </main>
      <footer className="wrap">
        {standalone && (
          <small className="offlineNote">
            {t(
              '오프라인 시연판 · 예시 사진의 저장된 분석 결과와 직접 선택한 증상을 사용해요. 새 AI 분석은 연결된 앱에서 할 수 있어요.',
              'Offline demo with recorded examples and a manual guide. Live analysis needs the connected app.',
              'オフライン版では記録済みの例と手動選択を利用できます。新規AI分析には接続が必要です。',
              '离线版提供已保存的分析示例和手动选择。新 AI 分析需要连接服务器。',
              'Demostración sin conexión con ejemplos guardados y guía manual. Para nuevos análisis, usa la aplicación conectada.',
              'Bản ngoại tuyến dùng kết quả mẫu và hướng dẫn thủ công. Cần kết nối để phân tích AI mới.',
            )}
          </small>
        )}
        <div className="line">
          <span>© {brand} Plus</span>
          <button className="link" onClick={() => setModal('privacy')}>
            <ShieldCheck size={15} />
            {privacyLabel}
          </button>
        </div>
      </footer>
      {toast && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
      {modal === 'camera' && (
        <CameraCapture
          close={() => setModal('photo')}
          onFile={(file) => void selectPhoto(file)}
          pick={() => {
            setModal('photo')
            upload.current?.click()
          }}
        />
      )}
      {(modal === 'photo' || modal === 'text') && (
        <Modal
          title={
            modal === 'photo'
              ? t(
                  '사진으로 확인하기',
                  'Check with a photo',
                  '写真で確認',
                  '照片检查',
                  'Revisar con una foto',
                  'Kiểm tra bằng ảnh',
                )
              : textLabel
          }
          close={close}
        >
          <div className="stack">
            {modal === 'photo' && !urgent && (
              <>
                {image ? (
                  <div className="imagePreview">
                    <img src={image} alt={uploadLabel} />
                    <button className="tiny" disabled={!!busy} onClick={() => upload.current?.click()}>
                      {locale.retryLabel}
                    </button>
                  </div>
                ) : (
                  <div className="photoPicker">
                    <button className="btn" disabled={!!busy} onClick={takePhoto}>
                      <Camera size={20} />
                      {photoLabel}
                    </button>
                    <button
                      className="btn secondary"
                      disabled={!!busy}
                      onClick={() => upload.current?.click()}
                    >
                      <ImagePlus size={20} />
                      {uploadLabel}
                    </button>
                    <small>
                      {t(
                        '문제 부위와 주변이 함께 보이게 찍어 주세요.',
                        'Include the damage and its surroundings.',
                        '気になる場所とその周囲を一緒に写してください。',
                        '请同时拍下问题部位和周围环境。',
                        'Incluye el daño y lo que lo rodea.',
                        'Chụp cả chỗ hư hỏng và vùng xung quanh.',
                      )}
                    </small>
                  </div>
                )}
                {image && !busy && (
                  <MaskPhoto
                    src={image}
                    onChange={(src) => {
                      setImage(src)
                      setConsent(false)
                    }}
                  />
                )}
                {zoom && !busy && (
                  <MaskPhoto
                    key="zoom"
                    detail
                    src={zoom}
                    onChange={(src) => {
                      setZoom(src)
                      setConsent(false)
                    }}
                  />
                )}
                {!busy && !image && (
                  <CaptureInput
                    onPhoto={(f) => void selectPhoto(f)}
                    onText={(v) => {
                      setNote((old) => [old, v].filter(Boolean).join('\n').slice(0, 500))
                      setConsent(false)
                      if (!image) setModal('text')
                    }}
                  />
                )}
                {zoom ? (
                  <div className="row">
                    <img className="detailPhoto" src={zoom} alt={uploadLabel} />
                    <button className="link" disabled={!!busy} onClick={() => setZoom('')}>
                      <X size={16} />
                      {t(
                        '상세 사진 삭제',
                        'Remove close-up',
                        '接写写真を削除',
                        '移除特写',
                        'Quitar primer plano',
                        'Bỏ ảnh cận cảnh',
                      )}
                    </button>
                  </div>
                ) : (
                  image && (
                    <button className="link blue" disabled={!!busy} onClick={() => detail.current?.click()}>
                      <ImagePlus size={18} />
                      {t(
                        '가까이 찍은 사진 추가 (선택)',
                        'Add a close-up (optional)',
                        '接写写真を追加（任意）',
                        '添加特写（可选）',
                        'Añadir primer plano (opcional)',
                        'Thêm ảnh cận cảnh (tùy chọn)',
                      )}
                    </button>
                  )
                )}
              </>
            )}
            <label>
              {t(
                '어떤 문제가 생겼나요?',
                'What happened?',
                '何が起きましたか？',
                '发生了什么问题？',
                '¿Qué ha pasado?',
                'Đã xảy ra chuyện gì?',
              )}{' '}
              {modal === 'photo' && (
                <small>{t('선택', 'Optional', '任意', '可选', 'Opcional', 'Tùy chọn')}</small>
              )}
              <textarea
                disabled={!!busy}
                maxLength={500}
                placeholder={t(
                  '예) 어제부터 천장에 얼룩이 생기고 벽지가 젖어 있어요.',
                  'A ceiling stain appeared yesterday and the wallpaper is damp.',
                  '昨日から天井に染みができ、壁紙が湿っています。',
                  '昨天天花板出现水渍，墙纸也是湿的。',
                  'Desde ayer hay una mancha en el techo y el papel está húmedo.',
                  'Hôm qua trần nhà xuất hiện vết ố và giấy dán tường bị ẩm.',
                )}
                value={note}
                onChange={(ev) => setNote(ev.target.value)}
              />
            </label>
            {urgent ? (
              <div role="alert" className="alert">
                <b>{urgent[0]}</b>
                <p>{urgent[1]}</p>
                <EmergencyContacts police={signal === 'intrusion'} />
              </div>
            ) : (
              <>
                {configured === false ? (
                  <small className="offlineHint">
                    {t(
                      '기기에서 직접 증상을 선택할 수 있어요. 실시간 AI 분석은 서버 연결이 필요해요.',
                      'Choose symptoms locally. Live AI needs a connected server.',
                      '症状を端末で選べます。AI分析にはサーバー接続が必要です。',
                      '可在本机选择症状。实时 AI 分析需要服务器连接。',
                      'Elige síntomas aquí. El análisis con IA necesita conexión al servidor.',
                      'Chọn triệu chứng trên thiết bị. AI cần kết nối máy chủ.',
                    )}
                  </small>
                ) : (
                  <>
                    {sample && (
                      <small className="sampleTag">
                        {t(
                          '예시 사진으로 새 분석을 시작해요.',
                          'Run a new analysis on the sample photo.',
                          'サンプル写真を新たに分析します。',
                          '重新分析示例照片。',
                          'Nuevo análisis de la foto de ejemplo.',
                          'Phân tích lại ảnh mẫu.',
                        )}
                      </small>
                    )}
                    <label className="consent">
                      <input
                        type="checkbox"
                        disabled={!!busy}
                        checked={consent}
                        onChange={(ev) => setConsent(ev.target.checked)}
                      />
                      <span>
                        {t(
                          '사진과 설명을 OpenAI로 보내고, 지역이 확인되면 증상 분류와 판례 발췌도 자동 비교하는 데 동의해요.',
                          'I agree to OpenAI analyzing my input and photos, then comparing symptom tags with case excerpts when the location is known.',
                          '写真と説明をOpenAIで分析し、地域確認後に症状の分類と判例の抜粋を自動照合することに同意します。',
                          '我同意由 OpenAI 分析照片和说明，并在确认地区后自动比对症状标签和判例摘录。',
                          'Acepto que OpenAI analice el texto y las fotos y, al confirmar la región, compare automáticamente las etiquetas de síntomas con extractos de sentencias.',
                          'Tôi đồng ý để OpenAI phân tích ảnh và mô tả, rồi tự đối chiếu nhãn triệu chứng với trích đoạn bản án khi biết khu vực.',
                        )}
                        <small>
                          {t(
                            '얼굴·주소·연락처는 빼 주세요. 방로그 서버에는 원본을 저장하지 않아요.',
                            'Exclude faces, addresses and contact details. Banglog does not store originals on its server.',
                            '顔・住所・連絡先は除いてください。当社サーバーに原本は保存しません。',
                            '请勿包含人脸、住址或联系方式。我们的服务器不保存原件。',
                            'Evita caras, direcciones y datos personales. Banglog no guarda los originales en su servidor.',
                            'Bỏ khuôn mặt, địa chỉ và thông tin liên hệ. Máy chủ Banglog không lưu bản gốc.',
                          )}
                        </small>
                      </span>
                    </label>
                    {error && (
                      <p className="warning" role="alert">
                        {error}
                      </p>
                    )}
                    {busy ? (
                      <Busy text={busy} />
                    ) : (
                      <button
                        className="btn"
                        disabled={!consent || (modal === 'photo' ? !image : note.trim().length < 2)}
                        onClick={analyze}
                      >
                        {t(
                          'AI로 확인하기',
                          'Start AI check',
                          'AIで確認',
                          '开始 AI 分析',
                          'Analizar con IA',
                          'Phân tích bằng AI',
                        )}{' '}
                        <ArrowRight size={18} />
                      </button>
                    )}
                  </>
                )}
                {configured === false && busy && <Busy text={busy} />}
                {configured === false && error && <p role="alert">{error}</p>}
                {!busy && (
                  <>
                    {modal === 'text' && note.trim().length >= 2 && (
                      <button className="link blue" onClick={() => choose(guessIssue(note))}>
                        {t(
                          '기기에서 보기',
                          'On-device guide',
                          '端末で確認',
                          '本地指南',
                          'Guía local',
                          'Xem trên thiết bị',
                        )}{' '}
                        · {guideFor(guessIssue(note), lang).name} <ChevronRight size={16} />
                      </button>
                    )}
                    <details open={configured === false || !!error || (modal === 'text' && !note)}>
                      <summary>
                        {t(
                          'AI 전송 없이 직접 선택하기',
                          'Choose a topic without sending to AI',
                          'AIに送らずに選ぶ',
                          '不发送给 AI，直接选择',
                          'Elegir sin enviar datos a la IA',
                          'Chọn mục mà không gửi cho AI',
                        )}
                      </summary>
                      <div className="kindGrid">
                        {kinds.map((k) => (
                          <button className="tiny" key={k} onClick={() => choose(k)}>
                            {guideFor(k, lang).name}
                          </button>
                        ))}
                      </div>
                    </details>
                  </>
                )}
              </>
            )}
          </div>
        </Modal>
      )}
      {modal === 'save' && report && (
        <SaveDialog
          e={report}
          previouslySavedPhotos={saved.some(
            (r) =>
              r.id === report.id &&
              !!(r.image || r.afterPhoto) &&
              r.image === report.image &&
              r.afterPhoto === report.afterPhoto,
          )}
          close={close}
          save={async (item) => {
            item = withCompletion(item)
            setSaved(await records('save', item))
            setReport({
              ...item,
              image: item.image ?? report.image,
              afterPhoto: item.afterPhoto ?? report.afterPhoto,
            })
            close()
            setToast(
              t(
                '이 기기에 저장했어요.',
                'Saved on this device.',
                'この端末に保存しました。',
                '已保存到本机。',
                'Guardado en este dispositivo.',
                'Đã lưu trên thiết bị.',
              ),
            )
          }}
        />
      )}
      {modal === 'delete' && remove && (
        <Modal title={removeLabel} close={close}>
          <div className="stack">
            <p>
              {t(
                '사진과 견적을 포함한 이 기록을 영구 삭제할까요?',
                'Permanently delete this report, photos and quotes?',
                '写真や見積もりを含む記録を完全に削除しますか？',
                '确定永久删除这份记录、照片和报价吗？',
                '¿Eliminar el informe, las fotos y los presupuestos de forma permanente?',
                'Xóa vĩnh viễn hồ sơ này cùng ảnh và báo giá?',
              )}
            </p>
            <button
              className="btn red"
              onClick={async () => {
                try {
                  setSaved(await records('delete', remove))
                  close()
                  setToast(
                    t(
                      '기록을 삭제했어요.',
                      'Report deleted.',
                      '削除しました。',
                      '记录已删除。',
                      'Informe eliminado.',
                      'Đã xóa hồ sơ.',
                    ),
                  )
                } catch {
                  setToast(recordError)
                }
              }}
            >
              {removeLabel}
            </button>
            <button className="link" onClick={close}>
              {locale.cancel}
            </button>
          </div>
        </Modal>
      )}
      {modal === 'privacy' && <Privacy close={close} />}
    </LocaleContext.Provider>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
