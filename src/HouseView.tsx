import { roomName } from './roomNames'
import { HouseConnection } from './Connection.tsx'
import { ScanAsset } from './ScanAsset'
import { Timeline } from './Timeline'
import { standalone } from './standalone'
import { useEffect, useState } from 'react'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  House as HouseIcon,
  LockKeyhole,
  Package,
  Plus,
  Printer,
  Trash2,
} from 'lucide-react'
import { guideFor } from './guideLocale'
import { kinds, type Kind } from './guide'
import type { Entry } from './state'
import { useLocale } from './locale'
import { Modal } from './Home'
import { printable } from './RepairSheet'
import { PhotoSlot, MoveEditor, PrintMove } from './HouseMove'
import {
  genuine,
  emptyInfo,
  emptyHouse,
  houseFile,
  localDay,
  daysLeft,
  milestones,
  relatedAssets,
  matchingRepairs,
  calendarEvent,
  reoccurs,
  finishTask,
  newAsset,
  type Asset,
  type House,
  type Comparison,
  type HomeInfo,
  type Milestone,
} from './House'

function useText() {
  const { t } = useLocale()
  return {
    title: t('우리 집', 'My home', 'わが家', '我的家', 'Mi vivienda', 'Nhà tôi'),
    profile: t(
      '집 정보',
      'Home details',
      '住まいの情報',
      '住宅信息',
      'Datos de la vivienda',
      'Thông tin nhà',
    ),
    store: t('자재·보증', 'Items', '設備・保証', '物品与保修', 'Inventario', 'Vật dụng'),
    care: t('점검 일정', 'Schedule', '点検予定', '检查日程', 'Agenda', 'Lịch'),
    move: t('입주·퇴거', 'Move in/out', '入退去', '入住与退房', 'Mudanza', 'Bàn giao'),
    warranty: t('보증 만료일', 'Warranty ends', '保証期限', '保修到期', 'Fin de garantía', 'Hạn bảo hành'),
    task: t('점검 내용', 'Task', '点検内容', '检查内容', 'Tarea', 'Nội dung'),
    date: t('다음 점검일', 'Next check', '次回点検日', '下次检查', 'Próxima revisión', 'Lần kiểm tra tới'),
    last: t('최근 점검', 'Last check', '前回点検', '上次检查', 'Última revisión', 'Lần kiểm tra trước'),
    room: t('공간 이름', 'Room', '場所', '房间', 'Habitación', 'Phòng'),
    code: t(
      '모델명 또는 자재 품번',
      'Model or material code',
      '型番・品番',
      '型号或材料编号',
      'Modelo o referencia',
      'Mẫu hoặc mã vật liệu',
    ),
    add: t('추가', 'Add', '追加', '添加', 'Añadir', 'Thêm'),
    edit: t('수정', 'Edit', '編集', '编辑', 'Editar', 'Sửa'),
    repair: t('수리 기록', 'Repair history', '修理履歴', '维修记录', 'Reparaciones', 'Lịch sử sửa chữa'),
    remove: t('삭제', 'Delete', '削除', '删除', 'Eliminar', 'Xóa'),
    storage: t(
      '이 브라우저에만 저장되며, 브라우저 데이터를 지우면 사라져요.',
      'Stored only in this browser. Clearing browser data removes these details.',
      'このブラウザだけに保存され、データを消すと失われます。',
      '仅保存在此浏览器中。清除浏览器数据会删除记录。',
      'Se guarda solo aquí. Si borras los datos del navegador, perderás la información.',
      'Chỉ lưu trong trình duyệt này. Xóa dữ liệu trình duyệt sẽ làm mất thông tin.',
    ),
  }
}

type EditProps<T> = {
  initial: T
  onSave: (data: T) => void
  onDelete?: () => void
  close: () => void
  busy: boolean
  error: string
}
function SaveControls({ busy, error, onDelete }: { busy: boolean; error: string; onDelete?: () => void }) {
  const { t, saveLabel } = useLocale(),
    w = useText()
  const [ask, setAsk] = useState(false)
  return (
    <>
      {error && <small role="alert">{error}</small>}
      <button className="btn" type="submit" disabled={busy}>
        {saveLabel}
      </button>
      {onDelete && (
        <button
          type="button"
          disabled={busy}
          className="hfRemove"
          onClick={() => (ask ? onDelete() : setAsk(true))}
        >
          <Trash2 size={15} />
          {ask
            ? t(
                '다시 눌러 삭제',
                'Tap again to delete',
                '再度押して削除',
                '再次点击删除',
                'Pulsa otra vez para borrar',
                'Nhấn lại để xóa',
              )
            : w.remove}
        </button>
      )}
    </>
  )
}

function HomeEditor(props: EditProps<HomeInfo>) {
  const { t } = useLocale(),
    w = useText()
  const [data, set] = useState(props.initial),
    [pending, busy] = useState(false)
  return (
    <Modal title={w.profile} close={props.close}>
      <form
        className="hfForm"
        onSubmit={(ev) => {
          ev.preventDefault()
          if (!pending && !props.busy) props.onSave({ ...data, nickname: data.nickname.trim() || w.title })
        }}
      >
        <label>
          {t('집 별명', 'Nickname', '家の名前', '住宅昵称', 'Nombre de la casa', 'Tên nhà')}
          <input
            autoComplete="off"
            maxLength={44}
            placeholder={w.title}
            value={data.nickname}
            onChange={(ev) => set({ ...data, nickname: ev.target.value })}
          />
        </label>
        <label>
          {t('주택 유형', 'Home type', '住宅の種類', '房屋类型', 'Tipo de vivienda', 'Loại nhà')}
          <input
            maxLength={32}
            value={data.type}
            onChange={(ev) => set({ ...data, type: ev.target.value })}
          />
        </label>
        <div className="hfFields">
          <label>
            {t('건축 연도', 'Year built', '建築年', '建造年份', 'Año de construcción', 'Năm xây')}
            <input
              type="number"
              min="1"
              max={new Date().getFullYear()}
              value={data.year}
              onChange={(ev) => set({ ...data, year: ev.target.value })}
            />
          </label>
          <label>
            {t('방 개수', 'Rooms', '部屋数', '房间数', 'Habitaciones', 'Số phòng')}
            <input
              type="number"
              min="0"
              max="999"
              value={data.rooms}
              onChange={(ev) => set({ ...data, rooms: ev.target.value })}
            />
          </label>
        </div>
        <label>
          {t(
            '관리 담당자 연락처',
            'Property manager contact',
            '管理者の連絡先',
            '物业联系方式',
            'Contacto de administración',
            'Liên hệ quản lý',
          )}
          <input
            autoComplete="off"
            maxLength={95}
            value={data.contact}
            onChange={(ev) => set({ ...data, contact: ev.target.value })}
          />
        </label>
        <div>
          <b>{t('평면도', 'Floor plan', '間取り図', '户型图', 'Plano', 'Sơ đồ nhà')}</b>
          <PhotoSlot
            value={data.plan}
            label={w.profile}
            pending={busy}
            change={(plan) => set((old) => ({ ...old, plan }))}
          />
        </div>
        <small>{w.storage}</small>
        <SaveControls {...props} busy={pending || props.busy} />
      </form>
    </Modal>
  )
}

function AssetEditor(props: EditProps<Asset> & { schedule: boolean }) {
  const { t, lang } = useLocale(),
    w = useText()
  const [a, set] = useState(props.initial)
  const field = (
    name: keyof Pick<
      Asset,
      'name' | 'room' | 'code' | 'provider' | 'purchased' | 'warranty' | 'task' | 'next'
    >,
    label: string,
    mode: 'text' | 'date' = 'text',
  ) => {
    const required =
      name === 'name' || (name === 'next' && Boolean(props.schedule || a.every || (a.task.trim() && !a.last)))
    return (
      <label>
        {label}
        {required ? ' *' : ''}
        <input
          type={mode}
          maxLength={85}
          autoComplete="off"
          min={mode === 'date' ? '1800-01-01' : undefined}
          max={mode === 'date' ? '9998-12-31' : undefined}
          required={required}
          value={a[name] || ''}
          onChange={(ev) => set({ ...a, [name]: ev.target.value })}
        />
      </label>
    )
  }
  const dates = (
    <>
      {field('task', w.task)}
      {field('next', w.date, 'date')}
      <label>
        {t(
          '점검 주기',
          'Repeat after completion',
          '完了後の繰り返し',
          '完成后重复',
          'Repetir tras completar',
          'Lặp lại sau khi hoàn tất',
        )}
        <select value={a.every} onChange={(ev) => set({ ...a, every: Number(ev.target.value) })}>
          {[0, 1, 3, 6, 12].map((n) => (
            <option key={n} value={n}>
              {n === 0
                ? t('한 번', 'Once', '1回のみ', '仅一次', 'Una vez', 'Một lần')
                : t(
                    n + '개월',
                    n === 1 ? 'Every month' : 'Every ' + n + ' months',
                    n + 'か月ごと',
                    '每' + n + '个月',
                    'Cada ' + n + (n === 1 ? ' mes' : ' meses'),
                    n + ' tháng',
                  )}
            </option>
          ))}
        </select>
      </label>
    </>
  )
  return (
    <Modal close={props.close} title={props.schedule ? w.care : w.store}>
      <form
        className="hfForm"
        onSubmit={(ev) => {
          ev.preventDefault()
          if (a.name.trim() && !props.busy) props.onSave({ ...a, name: a.name.trim(), room: a.room.trim() })
        }}
      >
        {field(
          'name',
          t(
            '자재·제품 또는 점검 대상',
            'Item or area',
            '設備・製品・点検対象',
            '物品或检查对象',
            'Elemento o zona',
            'Vật dụng hoặc khu vực',
          ),
        )}
        <div className="hfFields">
          {field('room', w.room)}
          <label>
            {t('관련 수리', 'Repair type', '関連工事', '相关维修', 'Tipo de reparación', 'Loại sửa chữa')}
            <select value={a.kind} onChange={(ev) => set({ ...a, kind: ev.target.value as Kind })}>
              {['unknown', ...kinds.filter((k) => k !== 'unknown')].map((k) => (
                <option key={k} value={k}>
                  {k === 'unknown' ? '—' : guideFor(k as Kind, lang).name}
                </option>
              ))}
            </select>
          </label>
        </div>
        {props.schedule && dates}
        {field('code', w.code)}
        {field(
          'provider',
          t(
            '구입처 또는 수리 업체',
            'Supplier or repair company',
            '購入先・修理業者',
            '供应商或维修公司',
            'Proveedor o empresa',
            'Nhà cung cấp hoặc đơn vị sửa chữa',
          ),
        )}
        {field(
          'purchased',
          t('구입일', 'Purchase date', '購入日', '购买日期', 'Fecha de compra', 'Ngày mua'),
          'date',
        )}
        {field('warranty', w.warranty, 'date')}
        {!props.schedule && dates}
        <SaveControls {...props} />
      </form>
    </Modal>
  )
}

function exportEvent(m: Milestone, label: string) {
  const url = URL.createObjectURL(
    new Blob([calendarEvent(m, label)], { type: 'text/calendar;charset=utf-8' }),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = 'Banglog-' + m.type + '-' + m.day + '.ics'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2500)
}

function WarrantyRequest({ a }: { a: Asset }) {
  const { t } = useLocale(),
    w = useText()
  const [copied, setCopied] = useState(false)
  const label = t(
    '보증 점검 요청서',
    'Request a warranty check',
    '保証点検の依頼',
    '保修检查申请',
    'Solicitar revisión en garantía',
    'Yêu cầu kiểm tra bảo hành',
  )
  const text = [
    t(
      '안녕하세요. 아래 항목의 보증 적용 여부와 재점검 가능 일정을 알려 주세요.',
      'Please confirm warranty coverage and available dates for a follow-up inspection.',
      '下記の保証適用と再点検可能な日程を教えてください。',
      '请确认以下项目是否在保修范围内，并提供复查日期。',
      'Confirmen la cobertura de garantía y las fechas disponibles para una revisión.',
      'Xin xác nhận phạm vi bảo hành và lịch kiểm tra lại.',
    ),
    [a.name, a.code].filter(Boolean).join(' · '),
    w.warranty + ' · ' + a.warranty,
  ].join('\n')
  return (
    <details>
      <summary>{label}</summary>
      <textarea aria-label={label} value={text} readOnly onFocus={(e) => e.currentTarget.select()} />
      <button
        className="hfAction"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text)
            setCopied(true)
          } catch {
            setCopied(false)
          }
        }}
      >
        {copied ? '✓ ' : ''}
        {t('문구 복사', 'Copy text', 'コピー', '复制', 'Copiar', 'Sao chép')}
      </button>
    </details>
  )
}
function Deadline({ day }: { day: string }) {
  const { t } = useLocale(),
    n = daysLeft(day)
  return (
    <span className={'hfDate' + (n <= 30 ? ' hfSoon' : '')}>
      {day}
      {n === 0
        ? ' · ' + t('오늘', 'Today', '今日', '今天', 'Hoy', 'Hôm nay')
        : n < 0
          ? ' · ' + t('지남', 'Past', '経過', '已过', 'Pasado', 'Đã qua')
          : n <= 30
            ? ' · D−' + n
            : ''}
    </span>
  )
}

type HouseProps = { history: Entry[]; onClose: () => void; onOpen: (e: Entry) => void }
type Dialog =
  | { type: 'home' }
  | { type: 'item'; data: Asset }
  | { type: 'move' | 'print'; data: Comparison }
  | { type: 'clear' }
export function HouseView({ history, onClose, onOpen }: HouseProps) {
  const { t, lang, recordError, cancel } = useLocale(),
    w = useText()
  const [picked, setTab] = useState<'store' | 'care' | 'move' | 'timeline'>()
  const tab = picked ?? (history.some(genuine) ? 'timeline' : 'store')
  const timeline = t('수리 이력', 'Timeline', '修理履歴', '维修历史', 'Historial', 'Lịch sử')
  const [house, setHouse] = useState<House>()
  const [dialog, setDialog] = useState<Dialog | null>(null),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  useEffect(() => {
    let live = true
    houseFile().then(
      (file) => {
        if (live) setHouse(file)
      },
      () => {
        if (live) setError('storage')
      },
    )
    return () => {
      live = false
    }
  }, [])
  const err =
    error === 'stale'
      ? t(
          '다른 창에서 변경했어요. 새로고침 후 다시 시도하세요.',
          'Another tab made changes. Refresh and retry.',
          '別の画面で変更されました。再読み込みしてください。',
          '其他窗口有修改。请刷新重试。',
          'Otra pestaña hizo cambios. Recarga la página.',
          'Đã có thay đổi ở thẻ khác. Hãy tải lại.',
        )
      : error
        ? recordError
        : ''
  const today = localDay()
  const file = house ?? emptyHouse
  const info = file.info
  const repairs = history.filter(genuine)
  const events = milestones(file.assets)
  const alerts = events.filter((i) => daysLeft(i.day, today) <= 30 && (i.type === 'check' || i.day >= today))
  const show = (d: Dialog | null) => {
    if (!busy) {
      setError('')
      setDialog(d)
    }
  }
  const write = async (patch: Partial<House>) => {
    if (!house || busy) return
    setBusy(true)
    setError('')
    try {
      setHouse(await houseFile({ ...house, ...patch }))
      setDialog(null)
    } catch (e) {
      setError(e instanceof Error && e.message === 'stale' ? 'stale' : 'storage')
    } finally {
      setBusy(false)
    }
  }
  const saveItem = (item: Asset) =>
    void write({ assets: [item, ...file.assets.filter((a) => a.id !== item.id)] })
  const editItem = (item: Asset) => show({ type: 'item', data: item })
  const shared = { busy, error: err, close: () => show(null) }
  const create = () =>
    tab === 'move'
      ? show({
          type: 'move',
          data: {
            id: crypto.randomUUID(),
            room: '',
            before: { day: today, notes: '' },
            after: { day: '', notes: '' },
            finding: 'unknown',
            record: '',
          },
        })
      : editItem(newAsset())
  const noData = !file.assets.length && !file.moves.length && !info.nickname
  const empty =
    (tab === 'store' && !file.assets.length) ||
    (tab === 'care' && !events.length) ||
    (tab === 'move' && !file.moves.length)
  const emptyMessage =
    tab === 'store'
      ? t(
          '자재 품번과 가전 모델명, 보증 만료일을 한곳에 보관하세요.',
          'Keep material codes, appliance models and warranty dates together.',
          '資材の品番、家電の型番、保証期限をまとめて記録。',
          '集中记录材料编号、家电型号和保修期限。',
          'Guarda referencias, modelos y garantías en un solo lugar.',
          'Lưu mã vật liệu, mẫu thiết bị và hạn bảo hành.',
        )
      : tab === 'care'
        ? t(
            '점검할 곳과 날짜를 등록하면 이곳에서 일정을 확인할 수 있어요.',
            'Add a date to track a check or warranty here.',
            '点検や保証の日付を登録すると、ここで確認できます。',
            '添加日期后可在此查看检查或保修日程。',
            'Añade fechas para ver aquí revisiones y garantías.',
            'Thêm ngày để xem lịch kiểm tra và bảo hành.',
          )
        : t(
            '입주할 때 상태를 기록하고 퇴거할 때 사진과 설명을 나란히 비교하세요.',
            'Record each room at move-in. Compare photos and notes at move-out.',
            '入居時の各部屋を記録し、退去時に写真とメモを比較します。',
            '入住时记录房间情况，退房时并排比较照片和说明。',
            'Registra cada zona al entrar y compara fotos y notas al salir.',
            'Lưu ảnh và ghi chú lúc nhận nhà để so sánh khi trả nhà.',
          )
  const Icon = tab === 'store' ? Package : tab === 'care' ? CalendarDays : FileText
  return (
    <section className="hfPage noPrint">
      <button className="link hfBack" onClick={onClose}>
        <ChevronLeft size={18} />
        {t('홈', 'Home', 'ホーム', '首页', 'Inicio', 'Trang chủ')}
      </button>
      <div className="hfLine">
        <h1>{info.nickname || w.title}</h1>
        <button disabled={!house} className="hfAction" onClick={() => show({ type: 'home' })}>
          <HouseIcon size={16} />
          {w.profile}
          <ChevronRight size={15} />
        </button>
      </div>
      <small className="hfPrivacy">
        <LockKeyhole size={14} />
        {w.storage}
      </small>
      {!dialog && err && <p role="alert">{err}</p>}
      {house && (
        <>
          {!standalone && <HouseConnection />}
          {alerts.length > 0 && tab !== 'care' && (
            <button className="hfAlert" onClick={() => setTab('care')}>
              <CalendarDays size={17} />
              {t(
                '지났거나 30일 내 확인할 일정',
                'Overdue or due in 30 days',
                '期限経過または30日以内',
                '逾期或30天内到期',
                'Vencido o en los próximos 30 días',
                'Quá hạn hoặc trong 30 ngày tới',
              )}{' '}
              · {alerts.length}
              <ChevronRight size={16} />
            </button>
          )}
          <div className="hfTabs">
            <button aria-pressed={tab === 'timeline'} onClick={() => setTab('timeline')}>
              {timeline}
            </button>
            {(['store', 'care', 'move'] as const).map((id) => (
              <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>
                {w[id]}
              </button>
            ))}
          </div>
          {tab === 'timeline' ? (
            <Timeline history={repairs} assets={file.assets} onOpen={onOpen} onAsset={editItem} />
          ) : (
            <>
              <div className="hfLine">
                <h3>{w[tab]}</h3>
                <button className="btn slim" onClick={create}>
                  <Plus size={17} />
                  {w.add}
                </button>
              </div>
              {tab === 'store' && !standalone && (
                <ScanAsset onAsset={(a) => editItem({ ...a, room: roomName(a.room, lang) })} />
              )}
            </>
          )}
          {empty && (
            <div className="hfEmpty">
              <Icon size={30} />
              <p>{emptyMessage}</p>
            </div>
          )}
          {tab === 'store' &&
            file.assets.map((a) => {
              const linked = repairs.find((r) => r.id === a.record)
              return (
                <div className="hfCard" key={a.id}>
                  <div className="hfLine">
                    <h3>{[roomName(a.room, lang), a.name].filter(Boolean).join(' · ')}</h3>
                    <button className="hfAction" onClick={() => editItem(a)}>
                      {w.edit}
                    </button>
                  </div>
                  {(a.code || a.provider) && <p>{[a.code, a.provider].filter(Boolean).join(' · ')}</p>}
                  {a.purchased && (
                    <small>
                      {t('구입일', 'Purchase date', '購入日', '购买日期', 'Fecha de compra', 'Ngày mua')} ·{' '}
                      {a.purchased}
                    </small>
                  )}
                  {a.warranty && (
                    <div>
                      {w.warranty} <Deadline day={a.warranty} />
                    </div>
                  )}
                  {a.last && (
                    <small>
                      {w.last} · {a.last}
                    </small>
                  )}
                  {a.next && (
                    <div>
                      {a.task || w.date} <Deadline day={a.next} />
                    </div>
                  )}
                  {linked && (
                    <button className="hfAction" onClick={() => onOpen(linked)}>
                      {w.repair} · {localDay(new Date(linked.created))}
                      <ChevronRight size={16} />
                    </button>
                  )}
                  {a.warranty && <WarrantyRequest a={a} />}
                </div>
              )
            })}
          {tab === 'store' && repairs.length > 0 && (
            <div className="hfRecent">
              <h3>{w.repair}</h3>
              {repairs.map((r) => (
                <div className="hfLine" key={r.id}>
                  <button onClick={() => onOpen(r)}>
                    <b>{[r.room, guideFor(r.kind, lang).name].filter(Boolean).join(' · ')}</b>
                    <small>
                      {[
                        localDay(new Date(r.created)),
                        r.actualCode,
                        reoccurs(repairs, r) &&
                          t(
                            '같은 공간에 후속 기록 있음',
                            'Later report in this room',
                            '同じ場所の続報あり',
                            '该处有后续记录',
                            'Otra incidencia posterior aquí',
                            'Có ghi nhận tiếp theo ở đây',
                          ),
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </small>
                  </button>
                  {!file.assets.some((a) => a.record === r.id) && (
                    <button
                      className="hfAction"
                      onClick={() => editItem({ ...newAsset(r), name: guideFor(r.kind, lang).name })}
                    >
                      <Plus size={15} />
                      {w.store}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
          {tab === 'care' && events.length > 0 && (
            <>
              <small>
                {t(
                  '달력 파일을 가져오면 점검 하루 전, 보증 만료 7일 전 알림을 설정할 수 있어요. 일정 변경 시 파일을 다시 받아 주세요.',
                  'Import each calendar file for a one-day check or seven-day warranty reminder. Re-import after changes.',
                  '予定ファイルを取り込むと点検の1日前、保証期限の7日前に通知できます。変更後は再登録してください。',
                  '导入日历文件可在检查前1天、保修到期前7天提醒。更改后请重新导入。',
                  'Importa el archivo para avisos un día antes de la revisión o siete antes de vencer la garantía. Repite tras cambios.',
                  'Nhập tệp lịch để nhắc trước hạn kiểm tra 1 ngày hoặc hạn bảo hành 7 ngày. Nhập lại khi thay đổi.',
                )}
              </small>
              {events.map((m) => {
                const a = m.asset,
                  check = m.type === 'check',
                  label = check ? a.task || w.date : w.warranty
                return (
                  <div key={a.id + m.type} className="hfCard">
                    <div className="hfLine">
                      <h3>{a.name}</h3>
                      <button className="hfAction" onClick={() => editItem(a)}>
                        {w.edit}
                      </button>
                    </div>
                    <div>
                      {label} <Deadline day={m.day} />
                    </div>
                    <div className="hfLine">
                      {m.day >= today && (
                        <button className="hfAction" onClick={() => exportEvent(m, a.name + ' · ' + label)}>
                          <Download size={15} />
                          {t(
                            '달력 파일',
                            'Calendar',
                            'カレンダー',
                            '日历文件',
                            'Calendario',
                            'Tệp lịch',
                          )}{' '}
                          (.ics)
                        </button>
                      )}
                      {check && (
                        <button
                          className="btn slim secondary"
                          disabled={busy}
                          onClick={() => saveItem(finishTask(a))}
                        >
                          {t(
                            '오늘 점검 완료',
                            'Checked today',
                            '本日点検済み',
                            '今日已检查',
                            'Revisado hoy',
                            'Đã kiểm tra hôm nay',
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </>
          )}
          {tab === 'move' &&
            file.moves.map((m) => (
              <div key={m.id} className="hfCard">
                <div className="hfLine">
                  <h3>{m.room}</h3>
                  <button className="hfAction" onClick={() => show({ type: 'move', data: m })}>
                    {w.edit}
                  </button>
                </div>
                <small>
                  {m.before.day} → {m.after.day || '…'}
                </small>
                <button className="hfAction" onClick={() => show({ type: 'print', data: m })}>
                  <Printer size={16} />
                  {t(
                    '비교표 보기 · PDF',
                    'Comparison · PDF',
                    '比較表・PDF',
                    '查看对比表 · PDF',
                    'Comparar · PDF',
                    'So sánh · PDF',
                  )}
                </button>
              </div>
            ))}
          {!noData && (
            <button className="hfRemove" onClick={() => show({ type: 'clear' })}>
              <Trash2 size={15} />
              {t(
                '우리 집 데이터 지우기',
                'Clear home data',
                '住まいのデータを消去',
                '清除住宅数据',
                'Borrar datos de vivienda',
                'Xóa dữ liệu nhà',
              )}
            </button>
          )}
        </>
      )}
      {dialog?.type === 'home' && (
        <HomeEditor
          {...shared}
          initial={info}
          onSave={(info) => void write({ info })}
          onDelete={info.nickname ? () => void write({ info: emptyInfo }) : undefined}
        />
      )}
      {dialog?.type === 'item' && (
        <AssetEditor
          {...shared}
          schedule={tab === 'care' && !file.assets.some((a) => a.id === dialog.data.id)}
          initial={dialog.data}
          onSave={saveItem}
          onDelete={
            file.assets.some((a) => a.id === dialog.data.id)
              ? () => void write({ assets: file.assets.filter((a) => a.id !== dialog.data.id) })
              : undefined
          }
        />
      )}
      {dialog?.type === 'move' && (
        <MoveEditor
          {...shared}
          initial={dialog.data}
          history={repairs}
          onSave={(m) => void write({ moves: [m, ...file.moves.filter((v) => v.id !== m.id)] })}
          onRemove={
            file.moves.some((m) => m.id === dialog.data.id)
              ? () => void write({ moves: file.moves.filter((m) => m.id !== dialog.data.id) })
              : undefined
          }
        />
      )}
      {dialog?.type === 'print' && <PrintMove move={dialog.data} history={repairs} close={shared.close} />}
      {dialog?.type === 'clear' && (
        <Modal title={w.remove} close={shared.close}>
          <div className="hfForm">
            <p>
              {t(
                '집 정보, 자재, 일정과 입퇴거 기록을 모두 삭제할까요? 별도 수리 기록은 유지돼요.',
                'Delete your home profile, items, schedule and inspections? Separate repair records will remain.',
                '住宅情報、設備、予定、入退去記録を削除しますか？修理履歴は残ります。',
                '删除住宅信息、物品、日程及入住退房记录？单独的维修记录会保留。',
                '¿Borrar perfil, artículos, agenda e inspecciones? Se conservan las reparaciones.',
                'Xóa thông tin nhà, vật dụng, lịch và bàn giao? Lịch sử sửa chữa riêng vẫn còn.',
              )}
            </p>
            {err && <small role="alert">{err}</small>}
            <button
              className="btn red"
              disabled={busy}
              onClick={() => write({ info: emptyInfo, assets: [], moves: [] })}
            >
              {w.remove}
            </button>
            <button className="btn secondary" onClick={shared.close}>
              {cancel}
            </button>
          </div>
        </Modal>
      )}
    </section>
  )
}

export function HouseHint({ e, history = [] }: { e: Entry; history?: Entry[] }) {
  const { t, lang } = useLocale(),
    w = useText()
  const [assets, setAssets] = useState<Asset[]>([])
  const visible = genuine(e) && printable(e) && e.kind !== 'unknown'
  useEffect(() => {
    if (!visible) return
    let active = true
    houseFile(undefined, true)
      .then((f) => {
        if (active) setAssets(f.assets)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [visible, e.id])
  if (!visible) return null
  const items = relatedAssets(assets, e)
  const older = matchingRepairs(history, e)
  if (!items.length && !older.length) return null
  return (
    <details className="hfHint noPrint" open={!!e.room && items.length + older.length <= 2}>
      <summary>
        {t(
          '우리 집 관련 기록',
          'Related home records',
          '関連する住まいの記録',
          '相关住宅记录',
          'Registros relacionados',
          'Hồ sơ nhà liên quan',
        )}{' '}
        · {items.length + older.length}
      </summary>
      <small>
        {t(
          '같은 곳과 제품인지 먼저 확인하세요.',
          'First check that the room and item match.',
          '場所と製品が同じかご確認ください。',
          '请先确认位置和产品一致。',
          'Confirma primero la habitación y el producto.',
          'Hãy kiểm tra phòng và sản phẩm có trùng khớp.',
        )}
      </small>
      {items.map((a) => (
        <p key={a.id}>
          {[roomName(a.room, lang), a.name, a.code].filter(Boolean).join(' · ')}{' '}
          {a.warranty && (
            <>
              {w.warranty} <Deadline day={a.warranty} />
            </>
          )}
        </p>
      ))}
      {older.map((r) => (
        <p key={r.id}>
          {[roomName(r.room, lang), localDay(new Date(r.created)), r.actualCode].filter(Boolean).join(' · ')}
        </p>
      ))}
    </details>
  )
}
