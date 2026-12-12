import { CompareHighlight } from './CaptureCompare'
import { validPair, snapshotReady as isComplete } from './House'
import { useState, useLayoutEffect } from 'react'
import { createPortal } from 'react-dom'
import { ImagePlus, Printer, Trash2, X } from 'lucide-react'
import { Modal } from './Home'
import { prepare, type Entry } from './state'
import { guideFor } from './guideLocale'
import { useLocale, tag } from './locale'
import { localDay, genuine, type Comparison, type Snapshot } from './House'

function useLabels() {
  const { t } = useLocale()
  return {
    title: t(
      '입주·퇴거 점검표',
      'Move inspection',
      '入退去点検表',
      '入住与退房检查',
      'Inspección de vivienda',
      'Biên bản bàn giao',
    ),
    before: t('입주', 'Move-in', '入居', '入住', 'Entrada', 'Nhận nhà'),
    after: t('퇴거', 'Move-out', '退去', '退房', 'Salida', 'Trả nhà'),
    room: t(
      '공간 또는 점검 위치',
      'Room or spot',
      '場所',
      '房间或位置',
      'Espacio o zona',
      'Phòng hoặc vị trí',
    ),
    date: t('기록일', 'Date', '記録日', '记录日期', 'Fecha', 'Ngày'),
    notes: t('상태 설명', 'Condition', '状態', '状况', 'Estado', 'Tình trạng'),
    result: t(
      '직접 비교한 결과',
      'Your comparison',
      'ご自身の比較結果',
      '个人对比结果',
      'Tu comparación',
      'Kết quả bạn đối chiếu',
    ),
    unknown: t('확인 전', 'Unreviewed', '未確認', '待确认', 'Sin revisar', 'Chưa kiểm tra'),
    same: t('변화 없음', 'No change', '変化なし', '无变化', 'Sin cambios', 'Không thay đổi'),
    changed: t('변화 발견', 'Change noted', '変化あり', '有变化', 'Se observan cambios', 'Có thay đổi'),
    linked: t(
      '연결한 수리 기록',
      'Linked repair',
      '関連修理記録',
      '关联维修记录',
      'Reparación vinculada',
      'Hồ sơ liên kết',
    ),
    print: t(
      '인쇄 또는 PDF 저장',
      'Print or save PDF',
      '印刷・PDF保存',
      '打印或保存 PDF',
      'Imprimir o guardar PDF',
      'In hoặc lưu PDF',
    ),
    note: t(
      '직접 기록한 내용입니다. 비용 부담이나 책임을 판정하지 않습니다.',
      'Self-reported observations. No decision on liability or payment.',
      '本人の記録です。費用負担や責任を判定しません。',
      '本人记录，不判定责任或费用归属。',
      'Observaciones personales. No determina responsabilidad ni pagos.',
      'Ghi nhận cá nhân, không xác định trách nhiệm hoặc chi phí.',
    ),
  }
}

export function PhotoSlot({
  value,
  change,
  label,
  pending,
}: {
  value?: string
  change: (value?: string) => void
  label: string
  pending?: (busy: boolean) => void
}) {
  const { imageError, uploadLabel, retryLabel, t } = useLocale()
  const [loading, setLoading] = useState(false),
    [invalid, setInvalid] = useState(false)
  return (
    <div className="hfPhoto">
      {value && <img src={value} alt={label} />}
      <div className="hfLine">
        <label className="hfUpload">
          <ImagePlus size={17} />
          {value ? retryLabel : uploadLabel}
          <input
            type="file"
            aria-label={label}
            accept="image/jpeg,image/png,image/webp"
            disabled={loading}
            onChange={async (ev) => {
              const input = ev.target,
                file = input.files?.[0]
              if (!file) return
              input.value = ''
              setLoading(true)
              pending?.(true)
              setInvalid(false)
              try {
                change(await prepare(file))
              } catch {
                setInvalid(true)
              } finally {
                setLoading(false)
                pending?.(false)
              }
            }}
          />
        </label>
        {value && (
          <button
            type="button"
            disabled={loading}
            className="hfAction"
            aria-label={t('사진 삭제', 'Remove image', '画像を削除', '移除图片', 'Quitar foto', 'Gỡ ảnh')}
            onClick={() => change()}
          >
            <X size={18} />
          </button>
        )}
        {loading && <span role="status">…</span>}
      </div>
      {invalid && <small role="alert">{imageError}</small>}
    </div>
  )
}

export function MoveEditor({
  initial,
  history,
  onSave,
  onRemove,
  busy,
  error,
  close,
}: {
  initial: Comparison
  history: Entry[]
  onSave: (next: Comparison) => void
  onRemove?: () => void
  busy: boolean
  error: string
  close: () => void
}) {
  const { t, lang, saveLabel } = useLocale(),
    w = useLabels()
  const [copy, setCopy] = useState(initial),
    [loading, setLoading] = useState(0)
  const [section, setSection] = useState<'before' | 'after'>(onRemove ? 'after' : 'before')
  const [ask, setAsk] = useState(false)
  const update = (field: 'before' | 'after', patch: Partial<Snapshot>) =>
    setCopy((old) => ({ ...old, [field]: { ...old[field], ...patch } }))
  const valid = validPair(copy)
  const linkedHistory = history.filter(genuine)
  const ready = isComplete(copy.after)
  return (
    <Modal title={w.title} close={close}>
      <form
        className="hfForm"
        onSubmit={(ev) => {
          ev.preventDefault()
          if (!valid || loading || busy || !copy.room.trim()) return
          onSave({ ...copy, room: copy.room.trim(), finding: ready ? copy.finding : 'unknown' })
        }}
      >
        <label>
          {w.room}
          <input
            required
            maxLength={65}
            value={copy.room}
            onChange={(ev) => setCopy({ ...copy, room: ev.target.value })}
          />
        </label>
        <div className="hfTabs">
          {(['before', 'after'] as const).map((side) => (
            <button type="button" key={side} aria-pressed={section === side} onClick={() => setSection(side)}>
              {w[side]} {isComplete(copy[side]) ? '✓' : ''}
            </button>
          ))}
        </div>
        <small>
          {t(
            '입주 기록부터 저장하세요. 각 시점마다 날짜와 설명 또는 사진을 남겨 주세요.',
            'Start at move-in. Add a date and a note or photo for each visit.',
            'まず入居時を登録します。各回に日付とメモまたは写真が必要です。',
            '先记录入住。每次请填写日期和说明或添加照片。',
            'Empieza con la entrada. Indica fecha y añade una nota o foto por visita.',
            'Bắt đầu khi nhận nhà. Mỗi lần cần ngày và ghi chú hoặc ảnh.',
          )}
        </small>
        {(['before', 'after'] as const).map(
          (side) =>
            section === side && (
              <div key={side} className="hfForm">
                <label>
                  {w[side]} · {w.date}
                  <input
                    type="date"
                    min={side === 'after' && copy.before.day ? copy.before.day : '1800-01-01'}
                    max={localDay()}
                    value={copy[side].day}
                    onChange={(ev) => update(side, { day: ev.target.value })}
                  />
                </label>
                <label>
                  {w.notes}
                  <textarea
                    rows={2}
                    maxLength={480}
                    value={copy[side].notes}
                    onChange={(ev) => update(side, { notes: ev.target.value })}
                  />
                </label>
                <PhotoSlot
                  label={w[side]}
                  value={copy[side].photo}
                  change={(photo) => update(side, { photo })}
                  pending={(b) => setLoading((n) => n + (b ? 1 : -1))}
                />
              </div>
            ),
        )}
        {copy.after.day && copy.after.day < copy.before.day && (
          <small role="alert">
            {t(
              '퇴거일은 입주일 이후로 선택해 주세요.',
              'Move-out cannot be earlier than move-in.',
              '退去日は入居日以降を指定してください。',
              '退房日期不能早于入住日期。',
              'La salida no puede ser anterior a la entrada.',
              'Ngày trả nhà không thể trước ngày nhận nhà.',
            )}
          </small>
        )}
        {ready && (
          <label>
            {w.result}
            <select
              value={copy.finding}
              onChange={(ev) => setCopy({ ...copy, finding: ev.target.value as Comparison['finding'] })}
            >
              {(['unknown', 'same', 'changed'] as const).map((x) => (
                <option key={x} value={x}>
                  {w[x]}
                </option>
              ))}
            </select>
          </label>
        )}
        {linkedHistory.length > 0 && (
          <label>
            {w.linked}
            <select value={copy.record} onChange={(ev) => setCopy({ ...copy, record: ev.target.value })}>
              <option value="">—</option>
              {linkedHistory.map((r) => (
                <option key={r.id} value={r.id}>
                  {recordTitle(r, lang)} {r.room}
                </option>
              ))}
            </select>
          </label>
        )}
        {error && <small role="alert">{error}</small>}
        <button className="btn" type="submit" disabled={busy || loading > 0 || !valid || !copy.room.trim()}>
          {saveLabel}
        </button>
        {onRemove && (
          <button
            type="button"
            className="hfRemove"
            disabled={busy}
            onClick={() => (ask ? onRemove() : setAsk(true))}
          >
            <Trash2 size={14} />
            {ask
              ? t(
                  '다시 눌러 삭제',
                  'Tap again to delete',
                  '再度押して削除',
                  '再次点击删除',
                  'Pulsa otra vez para borrar',
                  'Nhấn lại để xóa',
                )
              : t('삭제', 'Delete', '削除', '删除', 'Eliminar', 'Xóa')}
          </button>
        )}
      </form>
    </Modal>
  )
}

function recordTitle(e: Entry, lang: Parameters<typeof guideFor>[1]) {
  return localDay(new Date(e.created)) + ' · ' + guideFor(e.kind, lang).name
}

type ReportProps = { move: Comparison; history: Entry[]; photos: boolean }
export function MoveSheet({ move, history, photos }: ReportProps) {
  const { lang, brand } = useLocale(),
    w = useLabels()
  const record = history.find((r) => genuine(r) && r.id === move.record)
  return (
    <div className="hfSheet" lang={tag(lang)}>
      <small>
        {brand} Plus · {w.title}
      </small>
      <h2>{move.room}</h2>
      <div className="hfPair">
        {(['before', 'after'] as const).map((k) => (
          <div key={k}>
            <b>{w[k]}</b>
            <small>{move[k].day || '—'}</small>
            {photos && move[k].photo && <img alt={w[k]} src={move[k].photo} />}
            <p>{move[k].notes || '—'}</p>
          </div>
        ))}
      </div>
      <div>
        {w.result} · <b>{w[move.finding]}</b>
      </div>
      {record && (
        <div>
          {w.linked} · {recordTitle(record, lang)}
        </div>
      )}
      <small>{w.note}</small>
    </div>
  )
}

export function PrintMove({
  move,
  history,
  close,
}: {
  move: Comparison
  history: Entry[]
  close: () => void
}) {
  const { t } = useLocale(),
    w = useLabels()
  const [photos, setPhotos] = useState(false)
  useLayoutEffect(() => {
    document.body.classList.add('hfPrinting')
    return () => document.body.classList.remove('hfPrinting')
  }, [])
  const sheet = <MoveSheet move={move} history={history} photos={photos} />
  return (
    <>
      <Modal title={w.title} close={close}>
        <div className="hfForm">
          {(move.before.photo || move.after.photo) && (
            <label className="consent">
              <input type="checkbox" checked={photos} onChange={(ev) => setPhotos(ev.target.checked)} />
              {t(
                '점검 사진을 출력에 포함',
                'Include inspection photos',
                '点検写真を印刷に含める',
                '打印时包含检查照片',
                'Incluir fotos de inspección',
                'In kèm ảnh kiểm tra',
              )}
            </label>
          )}
          {sheet}
          {photos && move.before.photo && move.after.photo && (
            <CompareHighlight before={move.before.photo} after={move.after.photo} />
          )}
          <button className="btn" onClick={() => window.print()}>
            <Printer size={17} />
            {w.print}
          </button>
        </div>
      </Modal>
      {createPortal(<div className="hfPrint">{sheet}</div>, document.body)}
    </>
  )
}
