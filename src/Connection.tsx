import { taskText } from './officeTaskText'
import { IntakeForm } from './IntakeUI'
import { type Intake, selectedIntake } from './intake'
import { useState, useEffect, useRef, type FormEvent } from 'react'
import {
  ArrowRight,
  Building2,
  Check,
  ChevronRight,
  Download,
  QrCode,
  RefreshCw,
  Send,
  Image as PhotoIcon,
} from 'lucide-react'
import QRCode from 'qrcode'
import { AttachPhoto, suggestedPriority, PriorityBadge, PriorityChoice, type Priority } from './Receipt'
import { watchOffice } from './officeRefresh'
import { labels } from './workText'
import { getSetting, setSetting, useLocale } from './locale'
import { api, savedRooms } from './Work'
import { roomAddress } from './LinkLedger'
import {
  connectedHome,
  connection,
  connectionStorageKey,
  localReceipt,
  parseAccess,
  parseHomeLink,
  type Profile,
  type OfficeListing,
  type Inbox,
  type Connection,
} from './connection'
import { kinds, getTrade } from './guide'
import { guideFor } from './guideLocale'
import { printable } from './RepairSheet'
import { genuine } from './House'
import { standalone } from './standalone'
import { draft, isTailored } from './draft'
import type { Entry } from './state'
import type { Access, Room } from './workModel'

function useOfficeTask() {
  const { t, lang } = useLocale(),
    words = labels(lang)
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('')
  const badLink = t(
    '사용할 수 없는 링크예요. 관리실에 새 링크를 요청하세요.',
    'Invalid or expired link. Ask your manager for a new one.',
    'リンクが無効です。管理者に再発行を依頼してください。',
    '链接已失效，请向物业索取新链接。',
    'Enlace no válido. Pide otro a la administración.',
    'Liên kết không hợp lệ. Hãy xin liên kết mới.',
  )
  async function run(fn: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await fn()
    } catch (e) {
      const code = (e as Error).message
      setError(
        code === '403' || code === '404'
          ? badLink
          : code === '409'
            ? t(
                '이미 등록된 호실이에요. 기존 QR을 확인하세요.',
                'That unit already has a QR code.',
                '登録済みです。既存のQRを確認してください。',
                '此房号已有二维码。',
                'Ya hay un QR para esta vivienda.',
                'Căn hộ này đã có mã QR.',
              )
            : code === '429'
              ? words.limit
              : words.error,
      )
    } finally {
      setBusy(false)
    }
  }
  return {
    busy,
    run,
    words,
    t,
    lang,
    badLink,
    setError,
    notice: error ? (
      <p role="alert" className="workError">
        {error}
      </p>
    ) : busy ? (
      <span role="status">•••</span>
    ) : null,
  }
}
function homeTitle(p: Profile) {
  return [p.building, p.unit].join(' · ')
}
function homeUrl(key: string, manager = false) {
  return location.origin + '/#' + (manager ? 'desk/' : 'connect/') + key
}
function ShareAddress({ title, url }: { title: string; url: string }) {
  const { lang } = useLocale(),
    w = labels(lang)
  const [manual, setManual] = useState(false),
    [copied, setCopied] = useState(false)
  return (
    <>
      <button
        type="button"
        className="btn secondary"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url)
            setCopied(true)
          } catch {
            setManual(true)
          }
        }}
      >
        {copied ? (
          <>
            <Check size={17} />
            {w.copied}
          </>
        ) : (
          title
        )}
      </button>
      {manual && (
        <input autoFocus readOnly onFocus={(e) => e.target.select()} value={url} aria-label={title} />
      )}
    </>
  )
}
function ResidentQR({ item }: { item: Connection }) {
  const { t } = useLocale(),
    [image, setImage] = useState('')
  const url = homeUrl(item.key)
  useEffect(() => {
    let active = true
    QRCode.toDataURL(url, { width: 500, margin: 4, errorCorrectionLevel: 'M' })
      .then((data) => {
        if (active) setImage(data)
      })
      .catch(() => {
        if (active) setImage('')
      })
    return () => {
      active = false
    }
  }, [url])
  return (
    <div className="qrPreview">
      <strong>{homeTitle(item.profile)}</strong>
      {image && <img src={image} alt={homeTitle(item.profile) + ' QR'} width="200" height="200" />}
      <div className="qrRow">
        <ShareAddress
          url={url}
          title={t(
            '입주자 링크 복사',
            'Copy resident link',
            '入居者リンクをコピー',
            '复制住户链接',
            'Copiar enlace del residente',
            'Sao chép liên kết cư dân',
          )}
        />
        {image && (
          <a className="btn secondary" download="Banglog-QR.png" href={image}>
            <Download size={16} />
            QR
          </a>
        )}
      </div>
    </div>
  )
}
export function ConnectionAdmin({ code }: { code: string }) {
  const { country, countryLabel, region, openSettings } = useLocale()
  const { busy, run, notice, t, lang, words } = useOfficeTask()
  const [data, setData] = useState<OfficeListing[]>(),
    [office, setOffice] = useState(''),
    [unit, setUnit] = useState('')
  const current = data?.find((x) => x.id === office)
  const selected = current?.units.find((x) => x.profile.id === unit)
  function update(row: OfficeListing) {
    setData((old) => [row, ...(old ?? []).filter((x) => x.id !== row.id)])
    setOffice(row.id)
    setUnit(row.units[0]?.profile.id ?? '')
  }
  async function load() {
    const rows = await api<OfficeListing[]>('homeList', code)
    setData(rows)
    setOffice(rows[0]?.id ?? '')
    setUnit(rows[0]?.units[0]?.profile.id ?? '')
  }
  const issue = (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault()
    const form = ev.currentTarget,
      fields = new FormData(form)
    const value = (name: string) => String(fields.get(name) ?? '').trim() || undefined
    void run(async () => {
      const item = await api<OfficeListing>('homeIssue', code, {
        office: current?.id || { country, building: value('building'), city: value('city') },
        unit: value('unit'),
        asset: value('asset'),
        code: value('code'),
        room: value('room'),
        kind: value('kind'),
      })
      form.reset()
      update(item)
    })
  }
  const property = t('건물 이름', 'Building', '建物名', '楼名', 'Edificio', 'Tên tòa nhà')
  const number = t('호실', 'Unit', '部屋番号', '房号', 'Vivienda', 'Căn hộ')
  const rotate = t(
    '관리실 링크 교체',
    'Replace office link',
    '管理者リンクを更新',
    '更换物业链接',
    'Renovar enlace de gestión',
    'Đổi liên kết quản lý',
  )
  const revoke = t(
    '이 QR 사용 중지',
    'Disable this QR',
    'このQRを無効にする',
    '停用该二维码',
    'Desactivar este QR',
    'Vô hiệu mã này',
  )
  if (standalone) return null
  return (
    <details
      className="workCard panel homeConnect noPrint"
      onToggle={(ev) => {
        if (ev.currentTarget.open && !data) void run(load)
      }}
    >
      <summary>
        <QrCode size={19} />
        {t(
          '건물·세대 QR 발급',
          'Building and unit QR codes',
          '建物・部屋のQR発行',
          '生成住户二维码',
          'Códigos QR por vivienda',
          'Tạo QR cho căn hộ',
        )}
      </summary>
      <div className="qrStack">
        <p>
          {t(
            '입주자 QR은 해당 세대에만, 관리실 링크는 건물 담당자에게만 전달하세요.',
            'Send the QR only to its resident. Keep the office link private to the building manager.',
            'QRは対象の住戸、管理リンクは建物担当者のみに共有してください。',
            '二维码只发给对应住户，物业链接只发给楼宇负责人。',
            'Comparte el QR solo con el residente y el enlace de gestión solo con el responsable del edificio.',
            'Chỉ gửi QR cho đúng cư dân và liên kết quản lý cho người phụ trách tòa nhà.',
          )}
        </p>
        {data && (
          <>
            {data.length > 0 && (
              <label>
                {property}
                <select
                  value={office}
                  onChange={(ev) => {
                    const id = ev.target.value
                    setOffice(id)
                    setUnit(data.find((x) => x.id === id)?.units[0]?.profile.id ?? '')
                  }}
                >
                  <option value="">
                    {t('새 건물', 'New building', '新規建物', '新楼宇', 'Nuevo edificio', 'Tòa nhà mới')}
                  </option>
                  {data.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.building} · {o.city} ({o.country})
                    </option>
                  ))}
                </select>
              </label>
            )}
            {current && (
              <>
                <div className="qrRow">
                  <a href={'#desk/' + current.desk} className="link blue">
                    {t(
                      '관리실 접수함',
                      'Office inbox',
                      '管理受付',
                      '物业工单',
                      'Buzón de gestión',
                      'Hộp thư quản lý',
                    )}{' '}
                    <ChevronRight size={16} />
                  </a>
                  <ShareAddress
                    key={current.desk}
                    title={t(
                      '관리실 링크 복사',
                      'Copy office link',
                      '管理リンクをコピー',
                      '复制物业链接',
                      'Copiar enlace de gestión',
                      'Sao chép liên kết quản lý',
                    )}
                    url={homeUrl(current.desk, true)}
                  />
                  <button
                    className="link"
                    disabled={busy}
                    type="button"
                    onClick={() => {
                      if (confirm(rotate + '?'))
                        void run(async () => update(await api<OfficeListing>('homeRotate', code, current.id)))
                    }}
                  >
                    {rotate}
                  </button>
                </div>
                {current.units.length > 0 && (
                  <label>
                    {number}
                    <select value={unit} onChange={(e) => setUnit(e.target.value)}>
                      {current.units.map((u) => (
                        <option key={u.profile.id} value={u.profile.id}>
                          {u.profile.unit}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {selected && (
                  <>
                    <ResidentQR key={selected.key} item={selected} />
                    <button
                      type="button"
                      disabled={busy}
                      className="link"
                      onClick={() => {
                        if (!confirm(homeTitle(selected.profile) + ' · ' + revoke + '?')) return
                        void run(async () => {
                          await api('homeRevoke', code, selected.profile.id)
                          update({ ...current, units: current.units.filter((u) => u.profile.id !== unit) })
                        })
                      }}
                    >
                      {revoke}
                    </button>
                  </>
                )}
              </>
            )}
            <form className="qrStack" onSubmit={issue} key={office}>
              {!current && (
                <>
                  <button type="button" className="link blue" onClick={openSettings}>
                    {countryLabel || words.region} <ChevronRight size={16} />
                  </button>
                  <div className="qrFields">
                    <label>
                      {property}
                      <input name="building" maxLength={28} required />
                    </label>
                    <label>
                      {words.city}
                      <input
                        key={country + ':' + region}
                        name="city"
                        maxLength={42}
                        defaultValue={region.slice(0, 42)}
                        required
                      />
                    </label>
                  </div>
                </>
              )}
              <label>
                {current ? '+ ' : ''}
                {number}
                <input name="unit" maxLength={30} required />
              </label>
              <details>
                <summary>
                  {t(
                    '시공 자재 미리 등록 (선택)',
                    'Preload a material (optional)',
                    '資材の事前登録（任意）',
                    '预填材料（可选）',
                    'Añadir material (opcional)',
                    'Thêm vật liệu (tùy chọn)',
                  )}
                </summary>
                <div className="qrFields">
                  <label>
                    {t('공간', 'Room', '場所', '房间', 'Estancia', 'Phòng')}
                    <input name="room" maxLength={40} />
                  </label>
                  <label>
                    {words.trade}
                    <select name="kind">
                      <option value="">—</option>
                      {kinds.map((k) => (
                        <option key={k} value={k}>
                          {guideFor(k, lang).name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {t(
                      '자재·제품',
                      'Material or item',
                      '資材・製品',
                      '材料或设备',
                      'Material o producto',
                      'Vật liệu hoặc thiết bị',
                    )}
                    <input name="asset" maxLength={80} />
                  </label>
                  <label>
                    {t('품번', 'Model code', '品番', '型号', 'Referencia', 'Mã sản phẩm')}
                    <input name="code" maxLength={80} />
                  </label>
                </div>
              </details>
              <button className="btn" disabled={busy || (!current && !country)}>
                <QrCode size={18} />
                {t(
                  '세대 QR 만들기',
                  'Create unit QR',
                  '住戸QRを作成',
                  '生成住户二维码',
                  'Crear QR de vivienda',
                  'Tạo QR căn hộ',
                )}
              </button>
            </form>
          </>
        )}
        {notice}
      </div>
    </details>
  )
}

export function HouseConnection() {
  const { t, recordError } = useLocale(),
    { badLink } = useOfficeTask()
  const [error, setError] = useState('')
  if (standalone) return null
  const p = connectedHome()
  const disconnect = t(
    '이 기기 연결 해제',
    'Disconnect this device',
    'この端末の連携解除',
    '断开此设备',
    'Desvincular dispositivo',
    'Ngắt kết nối thiết bị này',
  )
  return (
    <details className="homeConnect noPrint">
      <summary>
        <QrCode size={18} />
        {p
          ? homeTitle(p)
          : t(
              '관리실 QR로 우리 집 연결',
              'Link with your building QR',
              '管理のQRで連携',
              '用物业二维码关联住房',
              'Vincular con QR del edificio',
              'Kết nối bằng QR của tòa nhà',
            )}
      </summary>
      {p && (
        <div className="qrRow">
          <span>
            {p.city} · {p.country}
          </span>
          <button
            type="button"
            className="link"
            onClick={() => {
              if (!confirm(disconnect + '?')) return
              try {
                localStorage.removeItem(connectionStorageKey)
                location.reload()
              } catch {
                setError(recordError)
              }
            }}
          >
            {disconnect}
          </button>
        </div>
      )}
      <form
        className="qrStack"
        onSubmit={(e) => {
          e.preventDefault()
          const key = parseHomeLink(String(new FormData(e.currentTarget).get('link')), location.origin)
          if (!key) {
            setError(badLink)
            return
          }
          location.hash = 'connect/' + key
        }}
      >
        <label>
          {t(
            '휴대폰 카메라로 관리실 QR을 찍거나 입주자 링크를 붙여 넣으세요.',
            'Scan the QR with your phone camera or paste the resident link.',
            'スマホでQRを読み取るか入居者リンクを貼り付けます。',
            '用手机相机扫码，或粘贴住户链接。',
            'Escanea el QR con la cámara o pega el enlace del residente.',
            'Dùng máy ảnh điện thoại quét QR hoặc dán liên kết cư dân.',
          )}
          <input
            autoComplete="off"
            type="url"
            name="link"
            required
            placeholder="https://…"
            onChange={() => setError('')}
          />
        </label>
        <button className="btn secondary">
          {t(
            '집 정보 확인',
            'Review home',
            '住戸を確認',
            '核对房屋信息',
            'Ver vivienda',
            'Xem thông tin nhà',
          )}
          <ArrowRight size={16} />
        </button>
        {error && <p role="alert">{error}</p>}
      </form>
    </details>
  )
}
type Linked = { onConnected: (profile: Profile) => void | Promise<void> }
export function ConnectionPage({ onConnected }: Linked) {
  const { t, lang, words, notice, busy, run, badLink, setError } = useOfficeTask()
  const { recordError } = useLocale()
  const [profile, setProfile] = useState<Profile>(),
    [inbox, setInbox] = useState<Inbox>()
  const access = parseAccess(location.hash)
  const key = access?.key,
    manager = access?.manager
  const [failed, setFailed] = useState(false)
  const [offline, setOffline] = useState(false)
  const monitor = useRef<ReturnType<typeof watchOffice> | null>(null)
  useEffect(() => {
    if (!key || standalone) return
    let disposed = false
    const action = manager ? 'homeDesk' : 'homeProfile'
    const watch = watchOffice(async () => {
      try {
        const data = await api<Inbox | Profile>(action, key)
        if (disposed) return
        if ('requests' in data) setInbox(data)
        else setProfile(data)
        setFailed(false)
        setOffline(false)
      } catch (error) {
        if (disposed) return
        if (['400', '403', '404'].includes((error as Error).message)) {
          setInbox(undefined)
          setProfile(undefined)
          setFailed(true)
          return
        }
        setOffline(true)
      }
    }, !!manager)
    monitor.current = watch
    return () => {
      disposed = true
      monitor.current = null
      watch.close()
    }
  }, [key, manager])
  const refresh = (
    <button type="button" className="link blue" onClick={() => void monitor.current?.load()}>
      <RefreshCw size={16} />
      {words.refresh}
    </button>
  )
  const previous = connectedHome()
  if (standalone || !key || failed)
    return (
      <section className="homeConnect panel">
        <p role="alert">{badLink}</p>
        {key && !standalone && refresh}
      </section>
    )
  return (
    <section className="homeConnect qrStack panel">
      {key.includes('~') && <small className="wBanner">{words.betaHint}</small>}
      {offline ? (
        <div className="qrRow" role="status">
          <small>
            {t(
              '최신 정보를 불러오지 못했어요.',
              'Couldn’t load the latest updates.',
              '最新情報を取得できませんでした。',
              '无法加载最新信息。',
              'No se pudo actualizar.',
              'Không tải được thông tin mới nhất.',
            )}
          </small>
          {!inbox && refresh}
        </div>
      ) : (
        !profile && !inbox && <p role="status">•••</p>
      )}
      {inbox && (
        <>
          <h1>{inbox.office.building}</h1>
          <div className="qrRow">
            <strong>
              {t(
                '관리실 접수함',
                'Office inbox',
                '管理受付',
                '物业工单',
                'Buzón de gestión',
                'Hộp thư quản lý',
              )}{' '}
              · {inbox.requests.length}
            </strong>
            {refresh}
          </div>
          <small aria-live="polite">
            {t(
              '열어 두면 20초마다 갱신 · 긴급 요청 우선',
              'Refreshes every 20 seconds while open · Urgent first',
              '表示中は20秒ごとに更新・緊急を優先',
              '打开时每20秒刷新 · 紧急优先',
              'Se actualiza cada 20 segundos al estar visible · Urgentes primero',
              'Cập nhật mỗi 20 giây khi mở · Ưu tiên khẩn cấp',
            )}
          </small>
          {!inbox.requests.length && <p>{words.none}</p>}
          {inbox.requests.map((r) => (
            <a key={r.access.id} href={roomAddress(r.access)} className="qrRequest">
              <span>
                <strong>
                  {r.unit} · {guideFor(r.kind, lang).name}
                </strong>
                <small>
                  {new Date(r.created).toLocaleString(lang, { dateStyle: 'short', timeStyle: 'short' })} ·{' '}
                  {words[r.status]}
                  {r.task && <span className="officeTask">{taskText(r.task,lang)}</span>}
                </small>
              </span>
              {r.hasPhoto && (
                <PhotoIcon
                  size={16}
                  aria-label={t(
                    '첨부 사진',
                    'Photo attached',
                    '添付写真',
                    '附图',
                    'Foto adjunta',
                    'Ảnh đính kèm',
                  )}
                />
              )}
              {r.status !== 'closed' && <PriorityBadge value={r.priority} />}
              <ChevronRight size={16} />
            </a>
          ))}
        </>
      )}
      {profile && (
        <>
          <h1>{homeTitle(profile)}</h1>
          <p>
            {[profile.city, profile.country, profile.room, profile.asset, profile.code]
              .filter(Boolean)
              .join(' · ')}
          </p>
          {previous && previous.id !== profile.id && (
            <p>
              {homeTitle(previous)} ·{' '}
              {t(
                '기존 집의 기록은 별도로 유지돼요.',
                'Your previous home’s records stay separate.',
                '以前の家の履歴は別で保存されます。',
                '原住房记录将单独保存。',
                'Se conservará aparte el historial anterior.',
                'Hồ sơ nhà cũ được lưu riêng.',
              )}
            </p>
          )}
          <p>
            {t(
              '건물과 호실을 확인하세요. 이 기기에 집 정보를 저장하고 접수할 때만 관리실과 공유해요.',
              'Check the building and unit. Save them here and share reports only when you submit them.',
              '建物と部屋番号を確認してください。端末に保存し、申請時のみ共有します。',
              '请核对楼名和房号。资料保存在本机，提交时才共享。',
              'Verifica la vivienda. Se guardará aquí y solo se compartirá al enviar una solicitud.',
              'Kiểm tra tòa nhà và số căn hộ. Lưu tại đây, chỉ chia sẻ khi bạn gửi yêu cầu.',
            )}
          </p>
          <button
            className="btn"
            disabled={busy}
            onClick={() =>
              void run(async () => {
                const latest = await api<Profile>('homeProfile', key)
                if (profile.id !== latest.id) throw Error('403')
                try {
                  localStorage.setItem(connectionStorageKey, JSON.stringify({ key, profile: latest }))
                } catch {
                  setError(recordError)
                  return
                }
                await onConnected(latest)
              })
            }
          >
            <Building2 size={18} />
            {t(
              '우리 집으로 연결',
              'Connect my home',
              'わが家に連携',
              '关联我的家',
              'Vincular mi vivienda',
              'Kết nối nhà tôi',
            )}
          </button>
          {notice}
        </>
      )}
    </section>
  )
}
export function connectedRoom(e: Entry) {
  return localReceipt(getSetting('rooms'), e.id)
}
type OfficeProps = { e: Entry; onSent?: (room: Room) => void | Promise<void> }
export function OfficeRequest({ e, onSent }: OfficeProps) {
  const current = connection()
  if (standalone || !current || !genuine(e) || !printable(e) || e.done) return null
  return <Request key={current.profile.id + e.id + e.answer} e={e} current={current} onSent={onSent} />
}
function Request({ e, current, onSent }: OfficeProps & { current: Connection }) {
  const { t, busy, run, lang, notice, setError, words } = useOfficeTask()
  const { recordError } = useLocale()
  const [ready, setReady] = useState<Access | undefined>(() => connectedRoom(e))
  const [stats, agree] = useState(false)
  const [answers, changeAnswers] = useState<Intake>({})
  const [priority, setPriority] = useState<Priority>(() => suggestedPriority(e))
  const [attachment, setAttachment] = useState<{ source: string; photo: string }>()
  const source = e.image?.startsWith('data:image/jpeg;base64,') ? e.image : ''
  const photo = source && attachment?.source === source ? attachment.photo : undefined
  const { profile, key } = current
  const generated = draft(e, lang, profile.country, isTailored(e), false, 'office')
  const context = JSON.stringify([lang, e.kind, e.answer, e.follow, e.residentRole, e.repairCause, generated])
  const kind = getTrade(e.kind, e.answer)
  const [custom, edit] = useState<{ context: string; text: string }>()
  const brief = custom?.context === context ? custom.text : generated
  async function submit() {
    if (!brief.trim() || connection()?.key !== key) throw Error('403')
    const room = await api<Room>('homeSend', key, {
      request: e.id,
      intake: selectedIntake(e, answers, true),
      priority,
      language: lang,
      ...(photo ? { photoConsent: true, photo } : {}),
      consent: true,
      brief,
      stats,
      kind,
      predicted: stats ? (e.initialPrediction?.kind ?? e.diagnosis?.kind ?? e.advice?.kind) : undefined,
      model: stats ? (e.initialPrediction?.model ?? e.run?.model) : undefined,
      prediction: stats ? (e.initialPrediction?.proof ?? e.run?.prediction) : undefined,
      scope: kind === 'wallpaper' && e.answer === 0 ? e.scope : 'visit',
    })
    if (connection()?.key !== key) throw Error('403')
    const access = room.access
    const record = { kind, date: room.ticket.created, entryId: e.id, office: profile.id, access }
    if (
      !setSetting(
        'rooms',
        JSON.stringify([record, ...savedRooms().filter((x) => x.access.id !== access.id)].slice(0, 80)),
      )
    )
      setError(recordError)
    setReady(access)
    await onSent?.(room)
  }
  return (
    <section className="homeConnect officeRequest qrStack noPrint">
      <strong>
        <Building2 size={18} />
        {homeTitle(profile)}
      </strong>
      {ready ? (
        <a className="btn secondary" href={roomAddress(ready)}>
          <Check size={17} />
          {t(
            '관리실 접수 완료 · 진행 보기',
            'Sent to manager · Track',
            '管理者へ送信済み · 進捗',
            '已报物业 · 查进度',
            'Enviado · Ver estado',
            'Đã gửi · Xem tiến độ',
          )}
          <ChevronRight size={16} />
        </a>
      ) : (
        <>
          <details>
            <summary>
              {t(
                '보낼 내용 확인·수정',
                'Review or edit message',
                '内容確認・編集',
                '查看或编辑',
                'Revisar o editar mensaje',
                'Xem và sửa nội dung',
              )}
            </summary>
            <small>
              {profile.city} · {guideFor(kind, lang).name} ·{' '}
              {key.includes('~') ? words.betaHint : words.shareHint}
            </small>
            <textarea
              aria-label={t('접수 내용', 'Report', '報告内容', '报修内容', 'Solicitud', 'Nội dung')}
              maxLength={1000}
              rows={6}
              value={brief}
              onChange={(ev) => edit({ context, text: ev.target.value })}
            />
            <label className="consent">
              <input type="checkbox" checked={stats} onChange={(ev) => agree(ev.target.checked)} />
              {t(
                '검토된 공종·비용 통계와 AI 평가에 참여 (선택)',
                'Include verified trade, costs and AI evaluation (optional)',
                '確認した工種・費用の集計とAI評価に参加（任意）',
                '参与已核实工种、费用统计与 AI 评估（可选）',
                'Incluir oficio y costes verificados y evaluar IA (opcional)',
                'Tham gia thống kê chi phí, loại việc và đánh giá AI (tùy chọn)',
              )}
            </label>
          </details>
          <IntakeForm e={e} value={answers} busy={busy} change={changeAnswers} office />
          <PriorityChoice value={priority} change={setPriority} disabled={busy} />
          {source && (
            <AttachPhoto
              source={source}
              beta={key.includes('~')}
              photo={photo}
              change={(next) => setAttachment(next ? { source, photo: next } : undefined)}
              disabled={busy}
            />
          )}
          {key.includes('~') && <small className="wBanner">{words.betaHint}</small>}
          <small>
            {t(
              '호실, 요청문과 우선순위를 관리실에 보내고 이 기기에 접수 기록을 남겨요. 사진은 직접 첨부한 경우에만 공유해요.',
              'Share your unit, message and priority with management. Only an attached photo is shared. The receipt stays on this device.',
              '部屋番号、依頼文、優先度を管理会社に送り、受付記録をこの端末に保存します。添付した写真のみを共有します。',
              '将房号、请求和优先级发给物业，在本机保存记录。只分享手动附上的照片。',
              'Envía la unidad, el mensaje y la prioridad a la administración. Solo se comparte la foto adjunta. El comprobante queda en este dispositivo.',
              'Gửi số căn hộ, yêu cầu và mức ưu tiên cho ban quản lý. Chỉ chia sẻ ảnh đính kèm. Biên nhận được lưu trên máy này.',
            )}
          </small>
          <button
            type="button"
            className="btn"
            disabled={busy || !brief.trim() || brief.length > 1000}
            onClick={() => void run(submit)}
          >
            <Send size={17} />
            {t(
              '동의하고 관리실에 접수',
              'Agree and submit to manager',
              '同意して管理者に依頼',
              '同意并报修给物业',
              'Aceptar y enviar a gestión',
              'Đồng ý và gửi quản lý',
            )}
          </button>
        </>
      )}
      {notice}
    </section>
  )
}
