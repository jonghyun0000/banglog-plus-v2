import { standalone } from './standalone'
import { useRef, useState } from 'react'
import { ArrowUpRight, MapPin, Search } from 'lucide-react'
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
  if (!costs.length) return <p className="muted">{tr('localQuote')}</p>
  return (
    <div className="costEx">
      <div className="line">
        <h3>{tr('costs')}</h3>
        <span className="caps">KRW · 2026.12.12</span>
      </div>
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
      <small>{tr('costFoot')}</small>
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
  const term = encodeURIComponent(where.trim() + ' ' + placeKeywords[kind])
  const map = overseasMap(country, where, kind)
  async function search() {
    if (!country) return openSettings()
    if (!kr) {
      if (!map) {
        setError('mapHint')
        return
      }
      mapLink.current?.click()
      return
    }
    if (!validRegion(where)) {
      setError('badRegion')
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
    <section className={compact ? 'placeBox' : 'narrow page'}>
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
      {!country && <p>{tr('chooseHint')}</p>}
      <button className="link blue" onClick={openSettings}>
        <MapPin size={16} />
        {countryLabel || tr('choose')}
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
            <label className="where">
              <MapPin size={20} />
              <input
                aria-label={tr('where')}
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
            </label>
            {!compact && (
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
            )}
            {map ? (
              <a
                ref={mapLink}
                className="btn"
                target="_blank"
                rel="noreferrer"
                href={map}
                aria-label={tr('maps')}
                onClick={() => setRegion(where.trim())}
              >
                <ArrowUpRight size={17} />
                Google Maps
              </a>
            ) : (
              <button className="btn" disabled={busy}>
                <Search size={18} />
                {standalone && kr ? 'NAVER Map ↗' : tr('search')}
              </button>
            )}
          </form>
          {!error && <small>{tr(kr ? 'privacy' : 'mapHint')}</small>}
          {busy && <Busy text={tr('busy')} />}
          {error && (
            <p role="alert" className="warning">
              {tr(error)}
            </p>
          )}
          {kr && result && result.area === where.trim() && (
            <div className="results">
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
                    <a href={p.url} target="_blank" rel="noreferrer" className="placeResult" key={p.url}>
                      <div>
                        <b>{p.name}</b>
                        <p>
                          {p.address} {p.phone}
                        </p>
                      </div>
                      <ArrowUpRight size={18} />
                    </a>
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
          {kind === 'wallpaper' ? (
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
