import { lookupUs, usIndex, type UsArea } from './geo'
import { Locate } from './Locate'
import { UsPrice } from './UsPrice'
import { standalone } from './standalone'
import { useEffect, useId, useRef, useState } from 'react'
import { ArrowUpRight, MapPin, Phone, Search } from 'lucide-react'
import { Busy } from './Home'
import { http } from './state'
import { kinds, type Kind } from './guide'
import { guideFor } from './guideLocale'
import { placeKeywords, validRegion, type PlaceResults } from './places'
import { useLocale } from './locale'
import { koreanMarket, overseasMap } from './market'
import { copyFor } from './marketText'
import { costsFor } from './serviceCostLocale'

export function CostExamples({ kind, answer = -1 }: { kind: Kind; answer?: number }) {
  const { lang, country } = useLocale()
  const tr = copyFor(lang)
  const costs = costsFor(kind, answer, country, lang)
  if (!costs.length) return <p className="muted costEase">{tr('localQuote')}</p>
  if (country === 'US') return <UsPrice kind={kind} answer={answer} />
  return (
    <div className="costEx costEase">
      <div className="line">
        <h3>{tr('costs')}</h3>
        <span className="caps">KRW · 2026.12.12</span>
      </div>
      <small>{tr('costFoot')}</small>
      {costs.map((c) => (
        <div key={c.label} className="costRow">
          <div className="line">
            <strong>{c.label}</strong>
            <b>{c.price}</b>
          </div>
          <p>{c.note}</p>
          <a target="_blank" rel="noreferrer" href={c.url}>
            {c.source} <ArrowUpRight size={14} />
          </a>
        </div>
      ))}
    </div>
  )
}

type PlacesProps = {
  region: string
  setRegion: (a: string) => void
  kind?: Kind
  compact?: boolean
}

export function Places(props: PlacesProps) {
  const { country } = useLocale()
  // A country change must discard any open search and the old provider results.
  return <LocalSearch key={country} {...props} />
}

function LocalSearch({ region, setRegion, kind: initial = 'wallpaper', compact = false }: PlacesProps) {
  const { lang, country, countryLabel, openSettings, t } = useLocale()
  const kr = koreanMarket(country)
  const tr = copyFor(lang)
  const [kind, setKind] = useState(initial)
  const [draft, setDraft] = useState({ saved: region, value: region })
  const where = draft.saved === region ? draft.value : region
  const [result, setResult] = useState<PlaceResults & { area: string }>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<'badRegion' | 'failed' | 'mapHint'>()
  const mapLink = useRef<HTMLAnchorElement>(null)
  const locationInput = useRef<HTMLInputElement>(null)
  const areaId = useId()
  const hintId = useId()
  const term = encodeURIComponent(where.trim() + ' ' + placeKeywords[kind])
  const [preview, setPreview] = useState<{ query: string; area?: UsArea }>()
  useEffect(() => {
    if (country !== 'US' || standalone || !where || where === region) return
    let active = true
    const id = setTimeout(() => {
      void usIndex()
        .then((data) => {
          if (active) setPreview({ query: where, area: lookupUs(where, data) })
        })
        .catch(() => {})
    }, 180)
    return () => {
      active = false
      clearTimeout(id)
    }
  }, [country, where, region])
  const match = preview?.query === where ? preview.area : undefined
  const map = overseasMap(country, match?.region ?? where, kind)
  async function search() {
    if (!country) return openSettings()
    if (!kr) {
      if (!map) {
        setError('mapHint')
        locationInput.current?.focus()
        return
      }
      mapLink.current?.click()
      return
    }
    if (!validRegion(where)) {
      setError('badRegion')
      locationInput.current?.focus()
      return
    }
    if (standalone) {
      window.open('https://map.naver.com/p/search/' + term, '_blank', 'noopener,noreferrer')
      return
    }
    setRegion(where.trim())
    setBusy(true)
    setResult(undefined)
    setError(undefined)
    try {
      setResult({
        ...(await http<PlaceResults>('places', { region: where.trim(), kind })),
        area: where.trim(),
      })
    } catch {
      setError('failed')
    } finally {
      setBusy(false)
    }
  }
  const trade = guideFor(kind, lang).trade
  return (
    <section className={compact ? 'placeBox costEase' : 'narrow page costEase'}>
      {compact ? (
        <h2>
          {lang === 'ko' && kr ? '주변 ' + placeKeywords[kind] + ' 업체 찾기' : tr('nearby') + ' · ' + trade}
        </h2>
      ) : (
        <>
          <h1>{tr('nearby')}</h1>
          <p className="subtitle">{tr('intro')}</p>
        </>
      )}
      <Locate />
      {!country && <p>{tr('chooseHint')}</p>}
      <button className={country ? 'link blue' : 'btn'} onClick={openSettings}>
        <MapPin size={20} />
        {countryLabel
          ? countryLabel +
            ' · ' +
            t('국가 변경', 'Change country', '国を変更', '更换国家', 'Cambiar país', 'Đổi quốc gia')
          : tr('choose')}
      </button>
      {country && (
        <>
          <form
            onSubmit={(ev) => {
              ev.preventDefault()
              void search()
            }}
            className="searchBar"
          >
            <label htmlFor={areaId}>
              {kr
                ? t(
                    '시·군·구 또는 동 이름만 적어 주세요',
                    'City or district in Korean only',
                    '市・区・町名のみを韓国語で入力',
                    '请仅用韩文输入市区或街区名称',
                    'Solo ciudad o distrito en coreano',
                    'Chỉ nhập tên thành phố hoặc quận bằng tiếng Hàn',
                  )
                : country === 'US'
                  ? t(
                      '도시와 주 또는 ZIP 코드',
                      'City and state or ZIP',
                      '都市・州またはZIP',
                      '城市和州或邮编',
                      'Ciudad y estado o ZIP',
                      'Thành phố và bang hoặc ZIP',
                    )
                  : tr('city')}
            </label>
            <div className="where">
              <input
                ref={locationInput}
                id={areaId}
                aria-describedby={hintId}
                aria-invalid={error === 'badRegion' || error === 'mapHint'}
                type="search"
                enterKeyHint="search"
                disabled={busy}
                placeholder={kr ? (lang === 'ko' ? '예) 서울 마포구' : '서울 마포구') : tr('city')}
                value={where}
                autoComplete="off"
                maxLength={kr ? 35 : 65}
                onChange={(e) => {
                  setDraft({ saved: region, value: e.target.value })
                  setError(undefined)
                  setResult(undefined)
                }}
              />
            </div>
            {!compact && (
              <label>
                {tr('kind')}
                <select
                  aria-label={tr('kind')}
                  disabled={busy}
                  value={kind}
                  onChange={(e) => {
                    setKind(e.target.value as Kind)
                    setResult(undefined)
                    setError(undefined)
                  }}
                >
                  {kinds.map((k) => (
                    <option key={k} value={k}>
                      {guideFor(k, lang).name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <small id={hintId}>
              {standalone && kr
                ? t(
                    '동네 이름과 업종으로 네이버지도를 열어요.',
                    'Naver Map will open with your area and trade.',
                    '地域と業種でNAVER地図を開きます。',
                    '将使用地区和服务类型打开 Naver 地图。',
                    'Se abrirá Naver Map con tu zona y el oficio.',
                    'Mở Naver Map với khu vực và ngành nghề đã chọn.',
                  )
                : tr(kr ? 'privacy' : 'mapHint')}
            </small>
            {(error === 'badRegion' || error === 'mapHint') && (
              <p role="alert" className="warning">
                {error === 'badRegion'
                  ? tr('badRegion')
                  : t(
                      '도로명이나 번지를 빼고 도시 또는 동네 이름을 확인하세요.',
                      'Check the city or neighborhood and leave out the street address.',
                      '番地を除いて市区町村名を確認してください。',
                      '请检查城市或街区名称，不要输入详细地址。',
                      'Comprueba la ciudad o el barrio y omite la dirección exacta.',
                      'Kiểm tra tên thành phố hoặc khu vực, không ghi địa chỉ cụ thể.',
                    )}
              </p>
            )}
            {map ? (
              <a
                ref={mapLink}
                className="btn"
                target="_blank"
                rel="noreferrer"
                href={map}
                aria-label={tr('maps')}
                onClick={() => {
                  if (country !== 'US') setRegion(where.trim())
                }}
              >
                <ArrowUpRight size={17} />
                {tr('maps')}
              </a>
            ) : (
              <button className="btn" disabled={busy}>
                <Search size={18} />
                {kr ? (standalone ? 'NAVER Map ↗' : tr('search')) : tr('maps')}
              </button>
            )}
          </form>
          {busy && <Busy text={tr('busy')} />}
          {error === 'failed' && (
            <p role="alert" className="warning">
              {tr(error)}
            </p>
          )}
          {kr && result && result.area === where.trim() && (
            <div className="results" aria-live="polite">
              {result.places.length ? (
                <>
                  <p className="caps">
                    {tr('source')} ·{' '}
                    {lang === 'ko'
                      ? result.provider
                      : result.provider.includes('카카오')
                        ? 'Kakao Maps'
                        : 'Astra'}
                  </p>
                  {result.places.map((p) => (
                    <div className="providerResult" key={p.url}>
                      <a href={p.url} target="_blank" rel="noreferrer" className="placeResult">
                        <div>
                          <b>{p.name}</b>
                          <p>{p.address}</p>
                        </div>
                        <ArrowUpRight size={20} />
                      </a>
                      {p.phone && /^(?:0\d{1,3}-\d{3,4}-\d{4}|1\d{3}-\d{4})$/.test(p.phone) && (
                        <a className="callProvider" href={'tel:' + p.phone.replaceAll('-', '')}>
                          <Phone size={19} />
                          {t('전화하기', 'Call', '電話する', '打电话', 'Llamar', 'Gọi')} {p.phone}
                        </a>
                      )}
                    </div>
                  ))}
                </>
              ) : (
                <p className="muted">{tr('none')}</p>
              )}
            </div>
          )}
          {kr && validRegion(where) && (
            <div className="links">
              <a target="_blank" rel="noreferrer" href={'https://map.naver.com/p/search/' + term}>
                {t('네이버지도에서 보기', 'Naver Map', 'NAVER 地図', 'Naver 地图', 'Naver Map', 'Naver Map')}{' '}
                <ArrowUpRight size={15} />
              </a>
              <a target="_blank" rel="noreferrer" href={'https://map.kakao.com/link/search/' + term}>
                {t(
                  '카카오맵에서 보기',
                  'Kakao Maps',
                  'Kakao マップ',
                  'Kakao 地图',
                  'Kakao Maps',
                  'Kakao Maps',
                )}{' '}
                <ArrowUpRight size={15} />
              </a>
            </div>
          )}
        </>
      )}
      {!compact && (
        <div className="panel">
          {country === 'US' && where !== region && kind !== 'unknown' ? (
            <UsPrice kind={kind} answer={-1} area={match ?? null} />
          ) : kind === 'wallpaper' && country !== 'US' ? (
            <>
              <h3>{tr(kr ? 'wallpaperCost' : 'wallpaperArea')}</h3>
              <p>{tr('calc')}</p>
              <a href="#wallpaper">
                {tr('openCalc')} <ArrowUpRight size={16} />
              </a>
            </>
          ) : (
            <CostExamples kind={kind} />
          )}
        </div>
      )}
    </section>
  )
}
