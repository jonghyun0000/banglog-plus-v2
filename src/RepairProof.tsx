import { useRef, useState } from 'react'
import { Images, ImagePlus } from 'lucide-react'
import { Modal } from './Home'
import { PhotoReview } from './Receipt'
import { tag, useLocale } from './locale'
import { activeVisit, canAttach, maxProofPhotos, visitPhoto, type ProofSide } from './repairProofModel'
import { prepare } from './state'
import type { Room } from './workModel'
import { labels } from './workText'

type Props = {
  room: Room
  busy: boolean
  save: (action: string, payload?: unknown, after?: () => void) => void
}

export function RepairProof(props: Props) {
  const { ticket, access } = props.room
  if (access.role === 'tech') return null
  return <Comparison {...props} key={ticket.id + '/' + activeVisit(ticket)} />
}

function Comparison(props: Props) {
  const { lang, t } = useLocale()
  const ticket = props.room.ticket
  const current = activeVisit(ticket)
  const [visit, select] = useState(current)
  const title = t(
    '수리 전후 사진 공유',
    'Shared before & after photos',
    '修理前後の写真共有',
    '共享维修前后照片',
    'Fotos compartidas del antes y después',
    'Chia sẻ ảnh trước và sau sửa chữa',
  )
  const visitLabel = t('방문', 'Visit', '訪問', '上门', 'Visita', 'Lần đến')
  const photos = ticket.repairPhotos?.length ?? 0
  const full = photos >= maxProofPhotos
  const sides = ['before', 'after'] as const
  const count = sides.filter((side) => visitPhoto(ticket, visit, side)).length
  return (
    <details className="panel workCard repairProof noPrint">
      <summary>
        <Images aria-hidden size={18} /> {title} <small>{count}/2</small>
      </summary>
      {current > 0 && (
        <label>
          {visitLabel}
          <select value={visit} onChange={(e) => select(Number(e.target.value))} disabled={props.busy}>
            {Array.from({ length: current + 1 }, (_, i) => {
              const n = current - i
              const date = ticket.history?.[n]?.at
              return (
                <option value={n} key={n}>
                  {visitLabel} {n + 1} ·{' '}
                  {date ? new Date(date).toLocaleDateString(tag(lang)) : labels(lang)[ticket.status]}
                </option>
              )
            })}
          </select>
        </label>
      )}
      <div className="sharedProofPair">
        {sides.map((side) => (
          <PhotoSlot key={visit + side} {...props} visit={visit} side={side} />
        ))}
      </div>
      <div>
        <small>
          {full
            ? t(
                '사진 8장을 모두 사용했어요.',
                'All 8 upload slots are in use.',
                '写真は8枚までです。',
                '已达到8张上限。',
                'Ya hay 8 fotos.',
                'Đã đủ 8 ảnh.',
              )
            : ticket.visit && visit === current
              ? t(
                  '사진을 누르면 크게 볼 수 있어요. 날짜는 공유한 날이에요.',
                  'Tap a photo to enlarge it. Dates show when photos were shared.',
                  'タップで拡大できます。日付は共有日です。',
                  '点按可放大。日期为分享日期。',
                  'Toca una foto para ampliarla. Las fechas indican cuándo se compartieron.',
                  'Nhấn để phóng to. Ngày hiển thị là ngày chia sẻ ảnh.',
                )
              : visit < current
                ? t(
                    '이전 방문 기록',
                    'Previous visit',
                    '過去の訪問記録',
                    '上次上门记录',
                    'Visita anterior',
                    'Lần đến trước',
                  )
                : t(
                    '같은 각도에서 촬영해 주세요. 작업 보고서가 도착하면 수리 후 사진을 추가할 수 있어요.',
                    'Use the same angle. Add the after photo once the work report arrives.',
                    '同じ角度で撮影してください。作業報告が届くと修理後の写真を追加できます。',
                    '请从同一角度拍照。收到工作报告后可添加维修后的照片。',
                    'Usa el mismo ángulo. Añade la foto final al recibir el informe.',
                    'Chụp cùng góc. Thêm ảnh sau khi nhận báo cáo công việc.',
                  )}
        </small>
      </div>
    </details>
  )
}

function PhotoSlot({
  room: { ticket, access },
  save,
  busy,
  visit,
  side,
}: Props & { visit: number; side: ProofSide }) {
  const { lang, t, imageError } = useLocale()
  const input = useRef<HTMLInputElement>(null)
  const [source, setSource] = useState('')
  const [zoom, setZoom] = useState(false)
  const [reading, setReading] = useState(false)
  const [error, setError] = useState(false)
  const info = visitPhoto(ticket, visit, side)
  const title =
    side === 'before'
      ? t('수리 전', 'Before', '修理前', '维修前', 'Antes', 'Trước')
      : t('수리 후', 'After', '修理後', '维修后', 'Después', 'Sau')
  const add = t('사진 추가', 'Add photo', '写真を追加', '添加照片', 'Añadir foto', 'Thêm ảnh')
  const remove = t('사진 삭제', 'Remove photo', '写真を削除', '删除照片', 'Eliminar foto', 'Xóa ảnh')
  const intake = visit === 0 && side === 'before' && !!ticket.photo
  const share = t(
    '개인정보를 가려 주세요. 동의하면 이 축소본이 즉시 저장되며 입주자, 관리실, 운영 관리자만 볼 수 있어요.',
    'Hide private details. Agreeing saves this reduced copy immediately for the resident, manager and administrators only.',
    '個人情報を隠してください。同意すると縮小版がすぐに保存され、入居者、管理会社、運営管理者だけに共有されます。',
    '请遮挡隐私。同意后会立即保存此缩略图，仅住户、物业和平台管理员可见。',
    'Oculta los datos privados. Al aceptar se guarda esta copia reducida al instante. Solo la verán el residente, el gestor y los administradores.',
    'Hãy che thông tin riêng tư. Khi đồng ý, bản thu nhỏ được lưu ngay và chỉ cư dân, ban quản lý và quản trị viên có thể xem.',
  )
  async function select(file: File) {
    setReading(true)
    setError(false)
    try {
      setSource(await prepare(file))
    } catch {
      setError(true)
    } finally {
      setReading(false)
    }
  }
  return (
    <div>
      <strong>{title}</strong>
      {info ? (
        <>
          <button type="button" className="proofTile" onClick={() => setZoom(true)}>
            <img src={info.photo} alt={title} />
          </button>
          <small>
            {labels(lang)[info.role]} · {new Date(info.at).toLocaleDateString(tag(lang))}
          </small>
          {!intake && info.role === access.role && (
            <button
              className="link"
              type="button"
              disabled={busy}
              aria-label={remove + ' · ' + title}
              onClick={() => {
                if (window.confirm(remove + ' · ' + title + '?'))
                  save('repairProof', { visit, side, remove: true })
              }}
            >
              {remove}
            </button>
          )}
          {zoom && (
            <Modal title={title} close={() => setZoom(false)}>
              <img className="qrEnlarged" src={info.photo} alt={title} />
            </Modal>
          )}
        </>
      ) : canAttach(ticket, visit, side) ? (
        <>
          <input
            ref={input}
            hidden
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
            aria-label={add + ' · ' + title}
            onChange={(ev) => {
              const file = ev.target.files?.[0]
              ev.target.value = ''
              if (file) void select(file)
            }}
          />
          <button
            className="proofTile"
            type="button"
            aria-label={add + ' · ' + title}
            disabled={busy || reading}
            onClick={() => input.current?.click()}
          >
            <ImagePlus size={20} aria-hidden /> {reading ? '…' : add}
          </button>
          <small>JPG · PNG · WebP ≤ 25 MB</small>
          {error && <small role="alert">{imageError}</small>}
          {source && (
            <PhotoReview
              source={source}
              disclosure={share}
              beta={access.key.startsWith('beta.') || access.key.includes('~')}
              close={() => setSource('')}
              apply={(photo) => {
                setSource('')
                save('repairProof', { visit, side, photo, consent: true })
              }}
            />
          )}
        </>
      ) : (
        <div className="proofTile">
          {t('사진 없음', 'No photo', '写真なし', '暂无照片', 'Sin foto', 'Chưa có ảnh')}
        </div>
      )}
    </div>
  )
}
