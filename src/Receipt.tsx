import { useEffect, useRef, useState } from 'react'
import { Building2, ImagePlus, X } from 'lucide-react'
import { useLocale } from './locale'
import { MaskPhoto } from './CaptureTools'
import { Modal } from './Home'
import type { Entry } from './state'
import type { Ticket } from './workModel'

export type Priority = NonNullable<Ticket['priority']>

// A dispatch suggestion for routine maintenance. Emergency handling stays upstream in printable().
export function suggestedPriority(e: Entry): Priority {
  if ((e.kind === 'leak' && e.answer === 1) || (e.kind === 'drain' && e.answer === 1)) return 'urgent'
  if (e.kind === 'leak' && e.answer === 0) return 'routine'
  if (e.diagnosis?.sign === 'water_drip') return 'urgent'
  if (e.answer === 0 && ['wallpaper', 'floor', 'tile', 'drain'].includes(e.kind)) return 'routine'
  return 'check'
}

function usePriorities() {
  const { t } = useLocale()
  return {
    urgent: t('긴급', 'Urgent', '緊急', '紧急', 'Urgente', 'Khẩn'),
    check: t('우선순위 확인 필요', 'Needs review', '要確認', '需确认', 'Por revisar', 'Cần xem xét'),
    routine: t('일반', 'Routine', '通常', '一般', 'Normal', 'Thông thường'),
  }
}

export function PriorityBadge({ value = 'check' }: { value?: Priority }) {
  const labels = usePriorities()
  return (
    <span className="qrPriority" data-priority={value}>
      {labels[value]}
    </span>
  )
}

export function PriorityChoice({
  value,
  change,
  disabled,
}: {
  value: Priority
  change: (value: Priority) => void
  disabled: boolean
}) {
  const { t } = useLocale()
  const labels = usePriorities()
  return (
    <label className="qrPriorityChoice">
      {t(
        '접수 우선순위',
        'Request priority',
        '依頼の優先度',
        '报修优先级',
        'Prioridad de la solicitud',
        'Mức ưu tiên',
      )}
      <select value={value} onChange={(ev) => change(ev.target.value as Priority)} disabled={disabled}>
        {(['urgent', 'check', 'routine'] as const).map((id) => (
          <option key={id} value={id}>
            {labels[id]}
          </option>
        ))}
      </select>
    </label>
  )
}

export function Receipt({ ticket }: { ticket: Ticket }) {
  const { t } = useLocale()
  const [show, setShow] = useState(false)
  if (!ticket.officeId) return null
  const label = t(
    '세입자가 공유한 사진',
    'Photo shared by resident',
    '入居者の共有写真',
    '住户分享的照片',
    'Foto compartida por el residente',
    'Ảnh cư dân chia sẻ',
  )
  return (
    <div className="qrReceipt noPrint">
      {ticket.photo && (
        <button className="qrThumb" type="button" aria-label={label} onClick={() => setShow(true)}>
          <img src={ticket.photo} alt="" />
        </button>
      )}
      <div>
        <strong>
          <Building2 size={17} aria-hidden />
          {[ticket.building, ticket.unit].filter(Boolean).join(' · ')}
        </strong>
        <PriorityBadge value={ticket.priority} />
      </div>
      {show && ticket.photo && (
        <Modal title={label} close={() => setShow(false)}>
          <img className="qrEnlarged" src={ticket.photo} alt={label} />
        </Modal>
      )}
    </div>
  )
}

// Re-encode locally before presenting the actual preview for separate approval.
async function previewPhoto(source: string) {
  const image = new Image()
  image.src = source
  await image.decode()
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) throw Error('canvas')
  for (const size of [480, 360, 260, 180]) {
    const scale = Math.min(1, size / Math.max(image.naturalWidth, image.naturalHeight))
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    const result = canvas.toDataURL('image/jpeg', 0.74)
    if (result.length <= 45000 && result.startsWith('data:image/jpeg;base64,')) return result
  }
  throw Error('preview')
}

export function PhotoReview({
  disclosure,
  source,
  beta,
  close,
  apply,
}: {
  disclosure?: string
  source: string
  beta: boolean
  close: () => void
  apply: (photo: string) => void
}) {
  const { t, imageError } = useLocale()
  const [copy, setCopy] = useState(source)
  const [preview, setPreview] = useState('')
  const [error, fail] = useState(false)
  const [editing, edit] = useState(false)
  const wrapper = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const node = wrapper.current
    if (!node) return
    const toggle = () => edit(!!node.querySelector('details[open]'))
    node.addEventListener('toggle', toggle, true)
    return () => node.removeEventListener('toggle', toggle, true)
  }, [preview])
  const title = t(
    '사진 공유 전 확인',
    'Review photo',
    '共有前の写真確認',
    '分享前预览照片',
    'Revisar foto',
    'Xem trước ảnh',
  )
  useEffect(() => {
    let active = true
    previewPhoto(copy)
      .then((photo) => {
        if (active) setPreview(photo)
      })
      .catch(() => {
        if (active) fail(true)
      })
    return () => {
      active = false
    }
  }, [copy])
  return (
    <Modal close={close} title={title}>
      <div className="qrStack">
        {error ? (
          <p role="alert">{imageError}</p>
        ) : !preview ? (
          <p role="status">•••</p>
        ) : (
          <>
            {!editing && <img className="qrEnlarged" src={preview} alt={title} />}
            <div ref={wrapper}>
              <MaskPhoto
                key={preview}
                src={preview}
                onChange={(photo) => {
                  edit(false)
                  setPreview('')
                  setCopy(photo)
                }}
              />
            </div>
            <small>
              {disclosure ?? t(
                '개인정보를 가려 주세요. 접수할 때 이 축소본을 관리실·운영 관리자와 공유해요. 수리업체는 볼 수 없어요.',
                'Hide private details. On submission, the property manager and administrators can view this reduced copy. Contractors cannot see the photo.',
                '個人情報を隠してください。送信後、管理会社と運営管理者が縮小画像を閲覧できます。修理業者には共有しません。',
                '请遮挡隐私。提交后，物业和平台管理员可查看缩略图，维修商无法查看。',
                'Oculta los datos privados. Al enviar, el gestor y los administradores podrán ver esta copia reducida. Los contratistas no verán la foto.',
                'Hãy che thông tin riêng tư. Sau khi gửi, ban quản lý và quản trị viên có thể xem bản thu nhỏ. Thợ sửa không thấy ảnh này.',
              )}{' '}
              {beta
                ? t(
                    '체험 공간은 마지막 변경 후 7일간 열려요.',
                    'Demo access expires after 7 days of workspace inactivity.',
                    '体験用スペースは最終更新後7日間閲覧可能です。',
                    '演示空间最后更新后可访问7天。',
                    'La demo caduca tras 7 días sin cambios.',
                    'Bản thử hết hạn 7 ngày sau lần cập nhật cuối.',
                  )
                : t(
                    '요청을 마지막으로 수정한 뒤 90일간 볼 수 있어요.',
                    'Access lasts 90 days after the last request update.',
                    '依頼の最終更新後90日間閲覧できます。',
                    '工单最后更新后可查看90天。',
                    'El acceso dura 90 días desde la última actualización de la solicitud.',
                    'Có thể xem trong 90 ngày kể từ lần cập nhật yêu cầu cuối cùng.',
                  )}
            </small>
            <button
              className="btn"
              type="button"
              disabled={editing}
              onClick={() => {
                if (!wrapper.current?.querySelector('details[open]')) apply(preview)
              }}
            >
              {t(
                '이 사진 첨부에 동의',
                'Agree to attach this photo',
                'この写真の添付に同意',
                '同意附上此照片',
                'Acepto adjuntar esta foto',
                'Đồng ý đính kèm ảnh',
              )}
            </button>
          </>
        )}
      </div>
    </Modal>
  )
}

export function AttachPhoto({
  source,
  beta,
  photo,
  change,
  disabled,
}: {
  source: string
  beta: boolean
  photo?: string
  change: (photo?: string) => void
  disabled: boolean
}) {
  const { t } = useLocale()
  const [previewing, preview] = useState(false)
  if (photo)
    return (
      <div className="qrRow">
        <img
          className="qrAttached"
          src={photo}
          alt={t('공유할 사진', 'Attached photo', '添付写真', '附图', 'Foto adjunta', 'Ảnh đính kèm')}
        />
        <button type="button" className="link blue" disabled={disabled} onClick={() => change()}>
          <X size={16} />
          {t('사진 빼기', 'Remove photo', '写真を外す', '移除照片', 'Quitar foto', 'Bỏ ảnh')}
        </button>
      </div>
    )
  return (
    <>
      <button className="link blue" type="button" disabled={disabled} onClick={() => preview(true)}>
        <ImagePlus size={17} aria-hidden />
        {t(
          '사진 첨부 (선택)',
          'Attach a photo (optional)',
          '写真を添付（任意）',
          '附加照片（可选）',
          'Adjuntar foto (opcional)',
          'Đính kèm ảnh (tùy chọn)',
        )}
      </button>
      {previewing && (
        <PhotoReview
          source={source}
          beta={beta}
          close={() => preview(false)}
          apply={(photo) => {
            change(photo)
            preview(false)
          }}
        />
      )}
    </>
  )
}
