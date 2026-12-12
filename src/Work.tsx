import { useState, useEffect, useRef, type FormEvent } from 'react'
import {
  ArrowUpRight,
  ClipboardList,
  RefreshCw,
  ChevronRight,
  LockKeyhole,
  ShieldCheck,
  Send,
  ArrowLeft,
  ChartNoAxesColumn,
  Copy,
  Tags,
  Languages,
  CircleCheck,
} from 'lucide-react'
import { type Entry } from './state'
import { useLocale, getSetting, setSetting, amount, entryCurrency, type Lang } from './locale'
import { guideFor } from './guideLocale'
import { kinds, getTrade, type Kind } from './guide'
import { bidText } from './EstimateTools'
import { standalone } from './standalone'
import { labels } from './workText'
import { type Desk, type Room, type Access, type Rates, type Ticket, groupAlerts } from './workModel'

type Words = ReturnType<typeof labels>
function useWords() {
  return labels(useLocale().lang)
}
async function api<T>(action: string, auth?: unknown, payload?: unknown, rev?: number): Promise<T> {
  const res = await fetch('/api/work', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, auth, payload, rev }),
    signal: AbortSignal.timeout(32000),
  })
  if (!res.ok) throw Error(String(res.status))
  return res.json()
}
function useTask() {
  const l = useWords(),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  async function run(fn: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await fn()
    } catch (err) {
      const e = (err as Error).message
      setError(e === '409' ? l.conflict : e === '403' ? l.private : e === '429' ? l.limit : l.error)
    } finally {
      setBusy(false)
    }
  }
  return {
    busy,
    run,
    notice: error ? (
      <p className="workError" role="alert">
        {error}
      </p>
    ) : busy ? (
      <span className="workActivity" role="status">
        •••
      </span>
    ) : null,
  }
}
const link = (a: Access) => location.origin + location.pathname + '#work/' + a.id + '/' + a.role + '/' + a.key
const stamp = (ts: number, l: Lang) => new Date(ts).toLocaleDateString(l, { month: 'short', day: 'numeric' })
type LocalLink = { kind: Kind; date: number; access: Access }
function savedRooms(): LocalLink[] {
  try {
    return (JSON.parse(getSetting('rooms')) as LocalLink[]).filter(
      (x) => x.access.role === 'owner' && kinds.includes(x.kind),
    )
  } catch {
    return []
  }
}
export function RoomLinks() {
  const [rooms, setRooms] = useState(savedRooms)
  const { lang } = useLocale(),
    l = useWords()
  if (standalone || !rooms.length) return null
  return (
    <details className="workCard panel">
      <summary>
        {l.history} · {rooms.length}
      </summary>
      {rooms.map(({ kind, date, access }) => (
        <div className="wRow" key={access.id}>
          <a href={link(access)}>
            {guideFor(kind, lang).name} · {stamp(date, lang)} ↗
          </a>
          <button
            className="link"
            onClick={() => {
              if (!confirm(l.forget + '?')) return
              const next = rooms.filter((x) => x.access.id !== access.id)
              setSetting('rooms', JSON.stringify(next))
              setRooms(next)
            }}
          >
            {l.forget}
          </button>
        </div>
      ))}
    </details>
  )
}
export function WorkStart({ e, prices = false }: { e: Entry; prices?: boolean }) {
  const { country, lang, openSettings, t } = useLocale(),
    l = useWords()
  const [city, setCity] = useState(''),
    [rates, setRates] = useState<Rates>(),
    [copy, setCopy] = useState<string>(),
    [agree, consent] = useState(false),
    [stats, share] = useState(false)
  const { run, busy, notice } = useTask()
  const trial = e.source === 'example' || !!e.run?.sample
  const currency = entryCurrency(e, country),
    kind = getTrade(e.kind, e.answer)
  const text = bidText(e, lang, country)
  const spec = {
    city: city.trim(),
    kind,
    country,
    currency,
    scope: kind === 'wallpaper' && e.answer === 0 ? e.scope : 'visit',
  }
  const [saved, keep] = useState(true)
  const [ready, setReady] = useState<Access>()
  const [approved, setApproved] = useState('')
  const agreed = agree && approved === (copy ?? text)
  if (standalone) return null
  return (
    <details className="workCard panel noPrint">
      <summary>
        {prices ? <ChartNoAxesColumn size={19} /> : <ClipboardList size={19} />}
        {prices ? l.localRates : l.share}
      </summary>
      {!country || !currency ? (
        <button type="button" className="link blue" onClick={openSettings}>
          {l.region}
        </button>
      ) : ready ? (
        <a className="btn" href={link(ready)}>
          {l.work}
          <ArrowUpRight size={17} />
        </a>
      ) : (
        <form
          className="wStack"
          onSubmit={(ev) => {
            ev.preventDefault()
            void run(async () => {
              if (prices) {
                setRates(await api<Rates>('rates', undefined, spec))
                return
              }
              if (!agreed) return
              const room = await api<Room>('create', undefined, {
                ...spec,
                predicted: e.diagnosis?.kind || e.advice?.kind,
                brief: copy ?? text,
                consent: true,
                trial,
                stats,
              })
              const access = room.access
              if (saved)
                setSetting(
                  'rooms',
                  JSON.stringify([{ kind, date: Date.now(), access }, ...savedRooms()].slice(0, 80)),
                )
              setReady(access)
              location.hash = link(access).split('#')[1]
            })
          }}
        >
          <small>
            {country} · {currency} · {guideFor(kind, lang).name}
            {trial && !prices ? ' · ' + l.demo : ''}
          </small>
          <label>
            {l.city}
            <input
              required
              maxLength={42}
              value={city}
              onChange={(ev) => {
                setCity(ev.target.value)
                setRates(undefined)
                consent(false)
              }}
            />
          </label>
          {prices ? (
            <>
              <button className="btn secondary" disabled={busy}>
                {l.check}
              </button>
              {rates?.mid !== undefined ? (
                <div className="wBanner">
                  <b>{amount(rates.mid, currency, lang)}</b>
                  <small>
                    {l.median} · {amount(rates.low!, currency, lang)} – {amount(rates.high!, currency, lang)}{' '}
                    · n = {rates.n}
                  </small>
                </div>
              ) : (
                <small>
                  {rates ? 'n = ' + rates.n + ' · ' : ''}
                  {l.few}
                </small>
              )}
            </>
          ) : (
            <>
              <label>
                {l.work}
                <textarea
                  required
                  maxLength={1000}
                  rows={6}
                  value={copy ?? text}
                  onChange={(ev) => {
                    setCopy(ev.target.value)
                    consent(false)
                  }}
                />
              </label>
              <small>
                {l.shareHint}{' '}
                {t(
                  '미국에 암호화 저장합니다.',
                  'Encrypted storage in the US.',
                  '米国で暗号化保存。',
                  '在美国加密存储。',
                  'Datos cifrados en EE. UU.',
                  'Lưu mã hóa tại Mỹ.',
                )}
              </small>
              {!trial && (
                <label className="consent">
                  <input type="checkbox" checked={stats} onChange={(ev) => share(ev.target.checked)} />
                  {l.stats}
                </label>
              )}
              <label className="consent">
                <input type="checkbox" checked={saved} onChange={(ev) => keep(ev.target.checked)} />
                {t(
                  '이 기기의 수리 기록에 작업실 링크 보관',
                  'Keep the room link in history on this device',
                  '端末の履歴にリンクを保存',
                  '在本机记录中保留链接',
                  'Guardar enlace en el historial local',
                  'Lưu liên kết vào lịch sử trên máy',
                )}
              </label>
              <label className="consent">
                <input
                  type="checkbox"
                  required
                  checked={agreed}
                  onChange={(ev) => {
                    setApproved(copy ?? text)
                    consent(ev.target.checked)
                  }}
                />
                {l.consent}
              </label>
              <button className="btn" disabled={!agreed || busy || !city.trim()}>
                {l.start}
              </button>
            </>
          )}
        </form>
      )}
      {notice}
    </details>
  )
}
function RoomText({ room, text, index }: { room: Room; text: string; index: number }) {
  const l = useWords(),
    { lang } = useLocale()
  const [translated, set] = useState(''),
    { run, busy, notice } = useTask()
  return (
    <div>
      <p className="wText">{text}</p>
      {translated && <p className="wTranslation">{translated}</p>}
      <button
        disabled={busy}
        onClick={() => {
          if (!confirm(l.consentAI)) return
          void run(async () =>
            set(
              (
                await api<{ text: string }>(
                  'translate',
                  room.access,
                  { index, lang, consent: true },
                  room.ticket.rev,
                )
              ).text,
            ),
          )
        }}
        className="link blue"
      >
        <Languages size={14} />
        {l.translate}
      </button>
      {notice}
    </div>
  )
}
function visitForm(ev: FormEvent<HTMLFormElement>) {
  ev.preventDefault()
  return Object.fromEntries(new FormData(ev.currentTarget).entries())
}
export function WorkRoom({ admin, exit }: { admin?: Access; exit?: () => void }) {
  const l = useWords(),
    { lang, t } = useLocale()
  const [loading, setLoading] = useState(true)
  const [room, setRoom] = useState<Room>(),
    { run, busy, notice } = useTask()
  const [copied, setCopied] = useState(''),
    [linkFallback, setLink] = useState('')
  const [auth] = useState<Access>(() => {
    if (admin) return admin
    const [, id, role, key] = location.hash.split('/')
    return { id, role: role as Access['role'], key }
  })

  const last = useRef(0)
  async function refresh() {
    const result = await api<Room>('read', auth)
    if (result.ticket.rev >= last.current) {
      last.current = result.ticket.rev
      setRoom(result)
    }
  }
  useEffect(() => {
    let done = false
    void refresh()
      .catch(() => {
        if (!done) setRoom(undefined)
      })
      .finally(() => {
        if (!done) setLoading(false)
      })
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible' && !done) void refresh().catch(() => setRoom(undefined))
    }, 30000)
    return () => {
      done = true
      clearInterval(timer)
    }
  }, [])
  const save = (action: string, payload?: unknown, after?: () => void) =>
    void run(async () => {
      const next = await api<Room>(action, auth, payload, room?.ticket.rev)
      if (action === 'delete') {
        setSetting('rooms', JSON.stringify(savedRooms().filter((x) => x.access.id !== auth.id)))
        setRoom(undefined)
        if (exit) exit()
        else location.hash = 'records'
        return
      }
      last.current = next.ticket.rev
      setRoom(next)
      setCopied('')
      setLink('')
      after?.()
    })
  async function copy(a: Access) {
    const url = link(a)
    setLink('')
    try {
      await navigator.clipboard.writeText(url)
      setCopied(a.role)
    } catch {
      setLink(url)
    }
    if (a.role === 'tech') await refresh()
  }
  const bar = (
    <div className="wRow">
      {exit ? (
        <button className="link" onClick={exit}>
          <ArrowLeft size={16} />
          {l.dashboard}
        </button>
      ) : (
        <span className="wKicker">{l.work}</span>
      )}
      <button disabled={busy} className="link" onClick={() => void run(refresh)}>
        <RefreshCw size={16} />
        {l.refresh}
      </button>
    </div>
  )
  if (!room)
    return (
      <section className="desk">
        {bar}
        {notice ||
          (loading ? (
            <span className="wActivity" role="status">
              •••
            </span>
          ) : (
            <p>{l.private}</p>
          ))}
      </section>
    )
  const w = room.ticket,
    role = auth.role
  const canAssign = role !== 'tech',
    lead = role === 'owner' || role === 'admin',
    myBid = role === 'tech' ? w.bids[0] : undefined
  const fields = room.invites
  return (
    <section className="desk">
      {bar}
      <div className="wRow">
        <h1>{guideFor(w.kind, lang).name}</h1>
        <b className="wState">{l[w.status]}</b>
      </div>
      <p>
        {l[role]} · {w.city}, {w.country} · {stamp(w.created, lang)} {w.trial ? ' · ' + l.demo : ''}
      </p>
      {notice}
      <div className="workGrid">
        <div className="wStack">
          <section className="panel workCard">
            <h2>
              {l.work} · {w.id.slice(0, 6)}
            </h2>
            <RoomText room={room} text={w.brief} index={-1} key={lang} />
          </section>
          {fields && (
            <section className="panel workCard">
              <h2>{l.invites}</h2>
              <small>{l.inviteHint}</small>
              {[role === 'owner' ? auth : null, fields.manager, w.status === 'open' ? fields.tech : null].map(
                (a) =>
                  a && (
                    <button
                      disabled={busy}
                      key={a.role}
                      className="wButton"
                      onClick={() => void run(() => copy(a))}
                    >
                      <span>{l[a.role]}</span>
                      <span>
                        <Copy size={15} /> {copied === a.role ? l.copied : l.copy}
                      </span>
                    </button>
                  ),
              )}
              {linkFallback && (
                <textarea readOnly onFocus={(e) => e.currentTarget.select()} value={linkFallback} />
              )}
            </section>
          )}
          {(role === 'manager' || role === 'admin') && (
            <form className="panel workCard" onSubmit={(ev) => save('group', visitForm(ev).group)}>
              <label>
                {l.group}
                <input name="group" maxLength={28} defaultValue={w.building} />
              </label>
              <button className="link blue" disabled={busy}>
                {l.save}
              </button>
            </form>
          )}
          {(w.bids.length > 0 || w.status === 'open') && (
            <section className="panel workCard">
              <h2>
                {l.bids} · {w.bids.length}
              </h2>
              {w.bids.map((b, i) => (
                <div className="wBid" key={b.id}>
                  <div className="wRow">
                    <b>{b.name}</b>
                    <strong>{amount(b.price, w.currency, lang)}</strong>
                  </div>
                  <RoomText room={room} index={-3 - i} key={lang + b.scope} text={b.scope} />
                  <small>
                    {b.date} {b.id === w.selected ? ' · ' + l.picked : ''}
                  </small>
                  {canAssign && w.status === 'open' && (
                    <button
                      disabled={busy}
                      className="link blue"
                      onClick={() => {
                        if (confirm(l.assign + ' · ' + b.name + '?')) save('assign', b.id)
                      }}
                    >
                      {l.assign}
                    </button>
                  )}
                </div>
              ))}
              {role === 'tech' && w.status === 'open' && (
                <form
                  className="wStack"
                  onSubmit={(ev) => {
                    const p = visitForm(ev)
                    save('bid', { ...p, price: Number(p.price) })
                  }}
                >
                  <label>
                    {l.tech}
                    <input required name="name" maxLength={48} defaultValue={myBid?.name} />
                  </label>
                  <label>
                    {l.amount} · {w.currency}
                    <input
                      required
                      name="price"
                      type="number"
                      step="any"
                      min=".01"
                      max="99999999999"
                      defaultValue={myBid?.price}
                    />
                  </label>
                  <label>
                    {l.scope}
                    <textarea required name="scope" maxLength={220} defaultValue={myBid?.scope} />
                  </label>
                  <label>
                    {l.date}
                    <input required name="date" type="date" defaultValue={myBid?.date} />
                  </label>
                  <button className="btn" disabled={busy}>
                    {l.bid}
                  </button>
                </form>
              )}
            </section>
          )}
          {role === 'tech' && w.status === 'assigned' && (
            <form
              className="panel workCard"
              onSubmit={(ev) => {
                const p = visitForm(ev)
                save('visit', { ...p, total: Number(p.total) })
              }}
            >
              <h2>{l.visit}</h2>
              <label>
                {l.trade}
                <select name="trade" defaultValue="" required>
                  <option value="" disabled>
                    —
                  </option>
                  {kinds.map((k) => (
                    <option key={k} value={k}>
                      {guideFor(k, lang).name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {l.cause}
                <input name="cause" required maxLength={160} />
              </label>
              <label>
                {l.fix}
                <textarea name="fix" required maxLength={240} />
              </label>
              <label>
                {l.total} · {w.currency}
                <input name="total" required type="number" step="any" min="0" max="99999999999" />
              </label>
              <button className="btn" disabled={busy}>
                {l.visit}
              </button>
            </form>
          )}
          {w.visit && (
            <section className="panel workCard">
              <h2>{l.audit}</h2>
              {w.predicted && (
                <small>
                  {l.raw} · {guideFor(w.predicted, lang).name} ·{' '}
                  {w.predicted === w.visit.trade ? l.matched : l.different}
                </small>
              )}
              <b>
                {guideFor(w.visit.trade, lang).name} · {amount(w.visit.total, w.currency, lang)}
              </b>
              <RoomText
                room={room}
                index={-2}
                key={lang + w.visit.cause + w.visit.fix}
                text={[w.visit.cause, w.visit.fix].join('\n')}
              />
              {role === 'owner' && w.status === 'finished' && (
                <>
                  <button disabled={busy} className="btn" onClick={() => save('confirm', true)}>
                    {l.confirm}
                  </button>
                  <button className="link" disabled={busy} onClick={() => save('confirm', false)}>
                    {l.reopen}
                  </button>
                </>
              )}
              {role === 'admin' && w.status === 'closed' && w.stats && !w.trial && (
                <button disabled={busy} className="btn secondary" onClick={() => save('review', !w.reviewed)}>
                  {w.reviewed ? l.undo : l.verify}
                </button>
              )}
            </section>
          )}
        </div>
        <div className="wStack">
          <section className="panel workCard">
            <h2>{l.messages}</h2>
            <small>
              {t(
                '업체는 관리사·입주자의 공지와 자기 답변만 봅니다. 30초마다 갱신돼요.',
                'Pros see notices and their own replies. Refreshes every 30s.',
                '業者には通知と自分の返信のみ表示。30秒毎更新。',
                '商家仅可见公告和自己的回复。每30秒更新。',
                'Los profesionales ven avisos y sus respuestas. Se actualiza cada 30 s.',
                'Thợ chỉ thấy thông báo và phản hồi của mình. Cập nhật mỗi 30 giây.',
              )}
            </small>
            {w.messages.map((m, i) => (
              <div className="wMsg" key={m.at + lang}>
                <b>
                  {w.bids.find((b) => b.id === m.from)?.name || l[m.role]} ·{' '}
                  {new Date(m.at).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' })}
                </b>
                <RoomText room={room} text={m.text} index={i} />
              </div>
            ))}
            {w.status !== 'closed' && (
              <form
                className="wStack"
                onSubmit={(ev) => {
                  const f = ev.currentTarget
                  save('message', visitForm(ev).text, () => f.reset())
                }}
              >
                <textarea aria-label={l.messages} name="text" maxLength={400} rows={3} required />
                <button className="btn" disabled={busy}>
                  <Send size={16} />
                  {l.send}
                </button>
              </form>
            )}
          </section>
          {lead && (
            <details className="panel workCard">
              <summary>
                {l.work} · {l.admin}
              </summary>
              <button
                className="link"
                disabled={busy}
                onClick={() => {
                  if (confirm(l.rotate + '?')) save('reissue')
                }}
              >
                {l.rotate}
              </button>
              <button
                className="link wRed"
                disabled={busy}
                onClick={() => {
                  if (confirm(l.remove + '?')) save('delete')
                }}
              >
                {l.remove}
              </button>
            </details>
          )}
          {notice}
        </div>
      </div>
    </section>
  )
}
function deskMetric(label: string, n: string | number) {
  return (
    <div className="wMetric">
      <span>{label}</span>
      <strong>{n}</strong>
    </div>
  )
}
function Results({ w, l, lang }: { w: Ticket; l: Words; lang: Lang }) {
  return (
    <>
      <div className="wCaseIcon">
        {w.status === 'closed' ? <CircleCheck size={20} /> : <Tags size={20} />}
      </div>
      <span>
        <b>
          {guideFor(w.kind, lang).name} {w.trial && <small>{l.demo}</small>}
        </b>
        <small>
          {w.city} · {stamp(w.created, lang)} · {w.id.slice(0, 6)} {w.building ? ' · ' + w.building : ''}
        </small>
      </span>
      <span className="wState">{l[w.status]}</span>
      <ChevronRight size={17} />
    </>
  )
}
export function AdminPage() {
  const [code, setCode] = useState(''),
    [desk, setDesk] = useState<Desk>(),
    [active, setActive] = useState(''),
    [apiKey, setApi] = useState(''),
    [filter, setFilter] = useState(''),
    [stage, setStage] = useState('all')
  const l = useWords(),
    { lang, t } = useLocale(),
    { run, notice, busy } = useTask()
  async function load() {
    const data = await api<Desk>('dashboard', code)
    setDesk(data)
  }
  function logout() {
    setCode('')
    setDesk(undefined)
    setActive('')
    setApi('')
    setFilter('')
    setStage('all')
  }
  useEffect(() => {
    if (!desk) return
    let timer = window.setTimeout(logout, 900000)
    const reset = () => {
      clearTimeout(timer)
      timer = window.setTimeout(logout, 900000)
    }
    window.addEventListener('pointerdown', reset)
    window.addEventListener('keydown', reset)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('pointerdown', reset)
      window.removeEventListener('keydown', reset)
    }
  }, [desk])
  if (!desk)
    return (
      <div className="loginBox">
        <div className="lock">
          <LockKeyhole size={26} />
        </div>
        <h1>{l.dashboard}</h1>
        <p>{l.intro}</p>
        <form
          className="wStack"
          onSubmit={(e) => {
            e.preventDefault()
            void run(load)
          }}
        >
          <label>
            {l.login}
            <input
              required
              value={code}
              autoComplete="current-password"
              type="password"
              maxLength={100}
              onChange={(e) => setCode(e.target.value.trim())}
            />
          </label>
          {notice}
          <button className="btn" disabled={busy || !code}>
            {l.enter}
            <ArrowUpRight size={18} />
          </button>
        </form>
        <small>
          <ShieldCheck size={15} /> {l.local}
        </small>
      </div>
    )
  if (active)
    return (
      <WorkRoom
        admin={{ id: active, role: 'admin', key: code }}
        exit={() => {
          setActive('')
          void run(load)
          window.scrollTo(0, 0)
        }}
      />
    )
  const cases = desk.tickets,
    alerts = groupAlerts(cases)
  const verified = cases.filter(
    (x) => !x.trial && x.stats && x.reviewed && x.confirmed && x.visit && x.predicted,
  )
  const matched = verified.filter((x) => x.visit!.trade === x.predicted)
  const rows = cases.filter(
    (w) =>
      (stage === 'all' || stage === w.status) &&
      [w.id, w.building, w.city, guideFor(w.kind, lang).name]
        .join(' ')
        .toLowerCase()
        .includes(filter.trim().toLowerCase()),
  )
  return (
    <section className="desk">
      <div className="wRow wHead">
        <h1>{l.dashboard}</h1>
        <div className="wRow">
          <button disabled={busy} className="link" onClick={() => void run(load)}>
            <RefreshCw size={15} />
            {l.refresh}
          </button>
          <button className="link" onClick={logout} disabled={busy}>
            {l.logout}
          </button>
        </div>
      </div>
      <div className="wStats">
        {deskMetric(l.count, cases.length)}
        {deskMetric(l.closed, cases.filter((x) => !x.trial && x.confirmed).length)}
        {deskMetric(l.matched, verified.length ? matched.length + ' / ' + verified.length : '—')}
        {deskMetric(l.today, desk.today + ' / ' + desk.limit)}
      </div>
      <small>
        {t(
          '예시 건은 해결·공종 통계에서 제외합니다. 공종은 검토된 현장 결과와 최초 AI 분류를 대조합니다.',
          'Excludes demos from resolutions and trade matches. Reviewed on-site results are compared with the first AI classification.',
          '完了・一致は例を除外。確認済みの現場結果を初回AI分類と比較。',
          '已解决和工种匹配不含示例。将审核结果与 AI 初次分类对比。',
          'Se excluyen ejemplos de cierres y coincidencias. Se compara la revisión con la primera clasificación de IA.',
          'Không tính ví dụ trong kết quả và mức khớp. So sánh xác nhận với phân loại ban đầu.',
        )}
      </small>
      {alerts.map(([key, ids]) => (
        <div className="wBanner" key={key}>
          <b>{l.related}</b>
          <p>
            {key} · {ids.length}
          </p>
          {ids.map((id) => (
            <button key={id} className="link blue" onClick={() => setActive(id)}>
              {id.slice(0, 6)} ↗
            </button>
          ))}
        </div>
      ))}
      {notice}
      <div className="wStack">
        <div className="wFilters">
          <input
            type="search"
            aria-label={l.filter}
            placeholder={l.filter}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
          <select aria-label={l.count} value={stage} onChange={(e) => setStage(e.target.value)}>
            {(['all', 'open', 'assigned', 'finished', 'closed'] as const).map((s) => (
              <option key={s} value={s}>
                {s === 'all' ? l.count : l[s]}
              </option>
            ))}
          </select>
        </div>
        <section className="caseList">
          {rows.length ? (
            rows.map((w) => (
              <button
                className="wCase"
                key={w.id}
                onClick={() => {
                  setActive(w.id)
                  window.scrollTo(0, 0)
                }}
              >
                <Results w={w} l={l} lang={lang} />
              </button>
            ))
          ) : (
            <div className="wEmpty">
              <ClipboardList size={28} />
              <b>{l.none}</b>
              <small>{l.local}</small>
            </div>
          )}
        </section>
        <details className="workCard panel">
          <summary>
            {l.keys} {desk.partner ? '· ON' : ''}
          </summary>
          <p>
            {t(
              '서버 간 연동 전용입니다. 키는 발급할 때 한 번만 표시됩니다. 사진·증상 전송 전 동의를 받으세요.',
              'Server to server only. Keys are shown once. Obtain consent before sending a photo or note.',
              'サーバー間専用。キー表示は一度のみ。送信前に同意が必要です。',
              '仅限服务器间，密钥仅显示一次，发送前请取得同意。',
              'Solo entre servidores. La clave se muestra una vez. Solicita permiso antes del envío.',
              'Chỉ dùng giữa máy chủ. Khóa hiện một lần. Cần có sự đồng ý trước khi gửi.',
            )}
          </p>
          <code>
            POST /api/advice · /api/diagnose
            <br />
            Authorization: Bearer &lt;key&gt;
            <br />
            Content-Type: application/json
          </code>
          <button
            className="btn secondary"
            disabled={busy}
            onClick={() => {
              if (confirm(l.generate + '?'))
                void run(async () => {
                  setApi((await api<{ key: string }>('apiKey', code)).key)
                  await load()
                })
            }}
          >
            {l.generate}
          </button>
          {apiKey && (
            <input readOnly aria-label={l.keys} value={apiKey} onFocus={(ev) => ev.target.select()} />
          )}
          {desk.partner && (
            <button
              className="link wRed"
              disabled={busy}
              onClick={() => {
                if (confirm(l.revoke + '?'))
                  void run(async () => {
                    await api('revoke', code)
                    setApi('')
                    await load()
                  })
              }}
            >
              {l.revoke}
            </button>
          )}
        </details>
      </div>
    </section>
  )
}
