import { useRef, useState } from 'react'
import { ClipboardCheck, Copy, FileText } from 'lucide-react'
import { amount, tag, translator, useLocale, type Lang } from './locale'
import { guideFor } from './guideLocale'
import { labels } from './workText'
import { staleApproval, type Bid, type Room, type Ticket } from './workModel'

type Controls = { busy: boolean; save: (action: string, payload?: unknown) => void }
type Props = Controls & { w: Ticket }

// Never copy the raw resident message, photo, access instructions or private link to the owner.
export function ownerDraft(w: Ticket, bid: Bid | undefined, lang: Lang) {
  const t = translator(lang)
  const issue = [w.building, w.unit, guideFor(w.kind, lang).name].filter(Boolean).join(' · ')
  const proposal = bid
    ? [bid.name, amount(bid.price, w.currency, lang), bid.date, bid.scope].join(' · ')
    : t(
        '아직 견적이 없습니다.',
        'No quote yet.',
        '見積もりは未着です。',
        '尚无报价。',
        'Aún no hay presupuesto.',
        'Chưa có báo giá.',
      )
  const intro = t(
    '안녕하세요. 아래 수리 요청이 접수되어 연락드립니다.',
    'Hello, we received the following maintenance request.',
    '下記の修理依頼が届きました。',
    '您好，我们收到了以下维修申请。',
    'Hola, recibimos esta solicitud de reparación.',
    'Xin chào, chúng tôi đã nhận được yêu cầu sửa chữa sau.',
  )
  const ask = bid
    ? t(
        '이 견적 범위에서 작업을 진행해도 될까요? 추가 비용은 별도 승인을 받겠습니다.',
        'May we proceed with the quoted work? We’ll seek separate approval for any extra cost.',
        'この見積もりの範囲で作業してよろしいですか？ 追加費用は別途承認をお願いします。',
        '请问是否同意按此报价安排维修？如有额外费用，我们会另行申请批准。',
        '¿Nos autoriza a proceder con este presupuesto? Pediremos autorización para cualquier gasto adicional.',
        'Chủ nhà có đồng ý cho thực hiện theo báo giá này không? Nếu có phụ phí, chúng tôi sẽ xin duyệt riêng.',
      )
    : t(
        '우선 견적을 받아도 될까요? 비용이 드는 작업은 견적을 받은 뒤 다시 여쭙겠습니다.',
        'May we request a quote? We’ll ask again before authorizing any paid work.',
        'まず見積もりを依頼してよろしいですか？ 費用が発生する作業は改めて承認をお願いします。',
        '可以先询价吗？收费工作将另行申请批准。',
        '¿Podemos pedir un presupuesto? Volveremos a solicitar su autorización antes de incurrir en gastos.',
        'Chúng tôi có thể xin báo giá không? Nếu cần chi phí, chúng tôi sẽ xin duyệt lại.',
      )
  return [intro, issue, proposal, ask].join('\n\n')
}

function statusWords(lang: Lang) {
  const t = translator(lang)
  return {
    waived: t(
      '승인 불필요',
      'Approval not needed',
      '承認不要',
      '无需批准',
      'No requiere aprobación',
      'Không cần duyệt',
    ),
    pending: t(
      '집주인 답변 대기',
      'Awaiting owner reply',
      '貸主の回答待ち',
      '等待房东回复',
      'Esperando al propietario',
      'Đang chờ chủ nhà',
    ),
    approved: t(
      '집주인 승인',
      'Owner approved',
      '貸主承認済み',
      '房东已批准',
      'Propietario aprobó',
      'Chủ nhà đã duyệt',
    ),
    declined: t(
      '집주인 거절 · 배정 보류',
      'Owner declined · dispatch on hold',
      '貸主が却下・手配保留',
      '房东拒绝，暂停派单',
      'Propietario rechazó · asignación en pausa',
      'Chủ nhà từ chối · tạm dừng phân công',
    ),
    accepted: t(
      '청구서 승인',
      'Invoice approved',
      '請求承認済み',
      '账单已批准',
      'Factura aprobada',
      'Đã duyệt hóa đơn',
    ),
    returned: t(
      '청구서 반려',
      'Invoice returned',
      '請求差戻し',
      '账单已退回',
      'Factura devuelta',
      'Đã trả lại hóa đơn',
    ),
  }
}

function Request({ w, busy, save }: Props) {
  const { lang, t } = useLocale()
  const l = labels(lang)
  const [selected, setSelected] = useState(w.landlord?.bid?.id)
  const bid = w.bids.find((b) => b.id === selected) ?? w.bids[0]
  const generated = ownerDraft(w, bid, lang)
  const [edited, setEdited] = useState<{ source: string; value: string }>()
  const text = edited?.source === generated ? edited.value : generated
  const [copied, setCopied] = useState('')
  const draft = useRef<HTMLTextAreaElement>(null)
  const manual = t(
    '선택된 문구를 복사하세요.',
    'Copy the selected text.',
    '選択された文をコピーしてください。',
    '请复制选中的文字。',
    'Copia el texto seleccionado.',
    'Hãy sao chép văn bản đã chọn.',
  )
  const [fallback, setFallback] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(text)
      setFallback(false)
    } catch {
      draft.current?.select()
      setFallback(true)
    }
  }
  return (
    <details className="wStack">
      <summary>
        {t(
          '집주인 승인 요청서 작성',
          'Draft owner request',
          '貸主への承認依頼を作成',
          '起草房东审批申请',
          'Preparar solicitud al propietario',
          'Soạn yêu cầu chủ nhà phê duyệt',
        )}
      </summary>
      <div className="wStack" style={{ marginTop: 12 }}>
        {w.bids.length > 1 && (
          <label>
            {l.bids}
            <select value={bid.id} onChange={(e) => setSelected(e.target.value)}>
              {w.bids.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} · {amount(b.price, w.currency, lang)}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          {t(
            '전달할 내용',
            'Message to owner',
            '貸主への文面',
            '发给房东的内容',
            'Mensaje al propietario',
            'Lời nhắn cho chủ nhà',
          )}
          <textarea
            rows={7}
            ref={draft}
            maxLength={1500}
            value={text}
            onChange={(e) => setEdited({ source: generated, value: e.target.value })}
          />
        </label>
        <button type="button" className="link blue" disabled={!text.trim()} onClick={() => void copy()}>
          <Copy size={16} />
          {copied === text && text
            ? l.copied
            : t(
                '요청서 복사',
                'Copy request',
                '依頼文をコピー',
                '复制申请',
                'Copiar solicitud',
                'Sao chép yêu cầu',
              )}
        </button>
        {fallback && <small role="status">{manual}</small>}
        <small>
          {t(
            '내용을 확인해 직접 전달한 뒤 요청을 기록하세요. 자동으로 발송되지 않아요.',
            'Review and send the text yourself, then log the request here. Nothing is sent automatically.',
            '内容を確認し、ご自身で送信してから記録してください。自動送信されません。',
            '请核对后自行发送并记录。系统不会自动发送。',
            'Revisa y envía el texto por tu cuenta. Luego registra la solicitud aquí. No se envía automáticamente.',
            'Hãy kiểm tra và tự gửi, sau đó ghi nhận yêu cầu tại đây. Hệ thống không tự gửi.',
          )}
        </small>
        <button
          type="button"
          className="btn"
          disabled={busy || !text.trim()}
          onClick={() => save('landlord', { state: 'pending', text, bid: bid?.id })}
        >
          {t(
            '승인 요청 기록',
            'Log request sent',
            '依頼済みと記録',
            '记录已提交',
            'Registrar solicitud enviada',
            'Ghi nhận đã gửi',
          )}
        </button>
      </div>
    </details>
  )
}

function Approval({ w, busy, save }: Props) {
  const { t, lang } = useLocale()
  const current = w.landlord
  const stale = staleApproval(w)
  const record = (state: string) => save('landlord', { state })
  return (
    <>
      <h2>
        <FileText size={18} aria-hidden />{' '}
        {t(
          '집주인 승인',
          'Owner approval',
          '貸主の承認',
          '房东审批',
          'Aprobación del propietario',
          'Chủ nhà phê duyệt',
        )}
      </h2>
      {current && (
        <small className="wBanner" role="status">
          {stale ? (
            t(
              '견적이 바뀌었어요. 배정 전에 승인을 다시 받으세요.',
              'Quote changed. Request approval again before dispatch.',
              '見積もりが変わりました。再承認をお願いします。',
              '报价有变，请重新申请批准。',
              'El presupuesto cambió. Vuelve a pedir aprobación.',
              'Báo giá đã đổi. Hãy xin duyệt lại.',
            )
          ) : (
            <>
              {statusWords(lang)[current.state]}
              {current.bid && (
                <>
                  {' '}
                  · {current.bid.name} · {amount(current.bid.price, w.currency, lang)}
                </>
              )}
            </>
          )}
        </small>
      )}
      {current?.state === 'pending' && !stale ? (
        <>
          <small>
            {t(
              '받은 답변을 기록하세요.',
              'Record the owner’s reply.',
              '貸主の回答を記録してください。',
              '请记录房东回复。',
              'Registra la respuesta del propietario.',
              'Ghi lại phản hồi của chủ nhà.',
            )}
          </small>
          <button type="button" className="btn" disabled={busy} onClick={() => record('approved')}>
            {statusWords(lang).approved}
          </button>
          <button type="button" className="link" disabled={busy} onClick={() => record('declined')}>
            {statusWords(lang).declined}
          </button>
        </>
      ) : (
        <>
          <Request w={w} save={save} busy={busy} key={current?.at} />
          {!current && (
            <button type="button" className="link blue" disabled={busy} onClick={() => record('waived')}>
              {statusWords(lang).waived}
            </button>
          )}
        </>
      )}
    </>
  )
}

function Invoice({ w, busy, save }: Props) {
  const { t, lang } = useLocale()
  const current = w.invoice
  // No invoice is inferred from a quote or a work report. The reviewer confirms the source amount.
  const [total, setTotal] = useState('')
  const [note, setNote] = useState('')
  if (!w.visit) return null
  const bid = w.visitProvider ?? w.bids.find((b) => b.id === w.selected)
  const money = (value: number) => amount(value, w.currency, lang)
  const value = Number(total)
  const valid = total !== '' && Number.isFinite(value) && value >= 0 && value <= 99999999999
  const difference = bid ? value - bid.price : undefined
  const mismatch = difference !== 0 || value !== w.visit.total
  const record = (state: string) => save('invoice', { state, total: value, note: note.trim() || undefined })
  const title = t(
    '청구서 검토',
    'Review invoice',
    '請求書を確認',
    '审核账单',
    'Revisar factura',
    'Kiểm tra hóa đơn',
  )
  const event = current ? statusWords(lang)[current.state] : ''
  const controls = (
    <div className="wStack">
      {bid && (
        <div className="wRow">
          <span>
            {t('견적', 'Quote', '見積', '报价', 'Presupuesto', 'Báo giá')} · {bid.name}
          </span>
          <b>{money(bid.price)}</b>
        </div>
      )}
      <div className="wRow">
        <span>
          {t(
            '현장 보고 금액',
            'Reported cost',
            '作業報告額',
            '报工金额',
            'Costo informado',
            'Chi phí báo cáo',
          )}
        </span>
        <b>{money(w.visit.total)}</b>
      </div>
      <label>
        {t(
          '청구 금액 입력',
          'Enter invoice total',
          '請求総額を確認',
          '核对账单总额',
          'Verifica el total facturado',
          'Xác minh tổng hóa đơn',
        )}{' '}
        · {w.currency}
        <input
          type="number"
          min="0"
          step="any"
          max="99999999999"
          value={total}
          onChange={(ev) => setTotal(ev.target.value)}
        />
      </label>
      {!total && (
        <button type="button" className="link blue" onClick={() => setTotal(String(w.visit!.total))}>
          {t(
            '청구서가 현장 보고 금액과 같아요',
            'Invoice matches reported cost',
            '請求額は報告額と同じです',
            '账单与报工金额一致',
            'La factura coincide con el costo informado',
            'Hóa đơn khớp với chi phí báo cáo',
          )}
        </button>
      )}
      {valid && (
        <small role="status" className={mismatch ? 'wError' : 'wBanner'}>
          {difference === undefined
            ? t(
                '비교할 견적이 없습니다.',
                'No quote to compare.',
                '比較する見積もりがありません。',
                '无报价可对比。',
                'No hay presupuesto para comparar.',
                'Không có báo giá để so sánh.',
              )
            : mismatch
              ? t(
                  '견적 대비',
                  'Difference from quote',
                  '見積との差',
                  '与报价差额',
                  'Diferencia con el presupuesto',
                  'Chênh lệch so với báo giá',
                ) +
                ' ' +
                (difference > 0 ? '+' : '') +
                money(difference)
              : t(
                  '견적·현장 보고·청구 금액 일치',
                  'Quote, report and invoice totals match.',
                  '見積・報告・請求額が一致',
                  '报价、报工和账单金额一致',
                  'Los tres importes coinciden.',
                  'Ba số tiền đều khớp.',
                )}
          {value !== w.visit.total && (
            <>
              {' '}
              ·{' '}
              {t(
                '현장 보고 금액과 다름',
                'Differs from report',
                '報告額と異なります',
                '与报工金额不同',
                'Difiere del informe',
                'Khác báo cáo',
              )}
            </>
          )}
        </small>
      )}
      <label>
        {t(
          '금액 차이 또는 반려 사유',
          'Reason for difference or return',
          '差額・差戻し理由',
          '差额或退回原因',
          'Motivo de diferencia o devolución',
          'Lý do chênh lệch hoặc trả lại',
        )}
        <input value={note} maxLength={300} onChange={(ev) => setNote(ev.target.value)} />
      </label>
      <small>
        {t(
          '내부 검토 기록입니다. 지급과 업체 연락은 별도입니다.',
          'Internal record only. Contact the contractor or pay separately.',
          '内部記録です。支払いや業者への連絡は別途行います。',
          '仅供内部记录，请另行联系维修商或付款。',
          'Solo para registro interno. Los pagos y avisos se hacen por separado.',
          'Chỉ ghi nhận nội bộ. Liên hệ thợ và thanh toán riêng.',
        )}
      </small>
      <button
        type="button"
        className="btn"
        disabled={busy || !valid || (mismatch && !note.trim())}
        onClick={() => record('accepted')}
      >
        {t('승인 기록', 'Log approval', '承認を記録', '记录批准', 'Registrar aprobación', 'Ghi nhận duyệt')}
      </button>
      <button
        type="button"
        className="link blue"
        disabled={busy || !valid || !note.trim()}
        onClick={() => record('returned')}
      >
        {t('반려 기록', 'Log return', '差戻しを記録', '记录退回', 'Registrar devolución', 'Ghi nhận trả lại')}
      </button>
    </div>
  )
  return (
    <>
      <h2>
        <ClipboardCheck size={18} aria-hidden /> {title}
      </h2>
      {current && (
        <div className="wBanner" role="status">
          {event} · {money(current.total)}
          {current.note && <p>{current.note}</p>}
        </div>
      )}
      {current ? (
        <details className="wStack">
          <summary>
            {t(
              '수정 청구서 검토',
              'Review revised invoice',
              '修正請求書を確認',
              '审核更正账单',
              'Revisar factura corregida',
              'Kiểm tra hóa đơn đã sửa',
            )}
          </summary>
          {controls}
        </details>
      ) : (
        controls
      )}
    </>
  )
}

export function OfficeReview({ room, busy, save }: Controls & { room: Room }) {
  const { lang, t } = useLocale()
  const { ticket: w, access } = room
  if (access.role !== 'manager' && access.role !== 'admin') {
    return access.role === 'owner' && w.dispatchHold ? (
      <small className="wBanner">
        {t(
          '관리실 검토 중으로 업체 배정이 보류됐어요.',
          'Assignment is on hold for management review.',
          '管理会社の確認のため手配保留中です。',
          '等待物业审核，暂缓派单。',
          'Asignación en pausa por revisión de la administración.',
          'Tạm dừng phân công để ban quản lý xem xét.',
        )}
      </small>
    ) : null
  }
  const history = w.officeLog
  if (w.status !== 'open' && !w.visit && !history?.length) return null
  const props = { w, busy, save }
  const date = new Intl.DateTimeFormat(tag(lang), { dateStyle: 'medium', timeStyle: 'short' })
  return (
    <section className="panel workCard">
      {w.status === 'open' && <Approval {...props} key={w.id + '-' + lang} />}
      {w.visit && <Invoice {...props} key={[w.id, w.submittedAt, w.invoice?.at].join('-')} />}
      {!!history?.length && (
        <details>
          <summary>
            {t(
              '검토 기록',
              'Review history',
              '審査履歴',
              '审核记录',
              'Historial de revisión',
              'Lịch sử xét duyệt',
            )}{' '}
            · {history.length}
          </summary>
          <div className="wStack">
            {history
              .slice()
              .reverse()
              .map((item, i) => (
                <div className="wMsg" key={history.length - i}>
                  <b>{statusWords(lang)[item.state]}</b>
                  <small>
                    {date.format(item.at)} · {labels(lang)[item.by]}
                  </small>
                  {'total' in item ? (
                    <span>
                      {amount(item.total, w.currency, lang)} {item.note}
                    </span>
                  ) : (
                    item.state === 'pending' && <p className="wText">{item.text}</p>
                  )}
                </div>
              ))}
          </div>
        </details>
      )}
    </section>
  )
}
