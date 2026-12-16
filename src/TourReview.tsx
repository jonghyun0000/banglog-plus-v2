import { asset } from './standalone'
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  Check,
  CircleCheck,
  ClipboardCheck,
  FileText,
  ReceiptText,
  TriangleAlert,
} from 'lucide-react'
import type { Dispatch } from 'react'
import { useLocale } from './locale'
import { demoAmounts, visitSlot, type DemoTicket, type TourAction } from './tourTicket'

type Props = { ticket: DemoTicket; dispatch: Dispatch<TourAction> }

export function TourPreferences({ ticket, dispatch }: Props) {
  const { t } = useLocale()
  return (
    <div className="tourPref">
      <fieldset className="tourChoice">
        <legend>
          <CalendarCheck size={16} />
          {t(
            '오늘 가능한 시간 · 선택',
            'When are you free today? · Optional',
            '本日の希望時間・任意',
            '今天方便的时间 · 可选',
            'Disponibilidad de hoy · Opcional',
            'Giờ thuận tiện hôm nay · Tùy chọn',
          )}
        </legend>
        <div>
          {ticket.bids.map((b) => (
            <button
              type="button"
              key={b.id}
              aria-pressed={ticket.preferred === b.id}
              onClick={() => dispatch({ type: 'prefer', id: ticket.preferred === b.id ? undefined : b.id })}
            >
              {b.date} PT
            </button>
          ))}
        </div>
      </fieldset>
      <label>
        <input
          type="checkbox"
          checked={ticket.checkedAccess}
          onChange={() => dispatch({ type: 'toggleAccess' })}
        />
        {t(
          '방문 시 제가 문을 열어 드릴게요',
          'I’ll be home to let the team in',
          '訪問時は在宅してドアを開けます',
          '我会在家开门',
          'Estaré en casa para abrirles',
          'Tôi sẽ ở nhà để mở cửa',
        )}
      </label>
    </div>
  )
}

export function TourProof({ wet }: { wet: boolean }) {
  const { t } = useLocale()
  const labels = [
    t('방문 전', 'Before', '訪問前', '上门前', 'Antes', 'Trước'),
    t('방문 후', 'After', '訪問後', '上门后', 'Después', 'Sau'),
  ]
  return (
    <figure className="tourProof">
      {labels.map((label, i) => (
        <div key={label}>
          <img src={asset(i && wet ? '/images/demo-after.svg' : '/images/demo-before.svg')} alt="" />
          <b>{label}</b>
        </div>
      ))}
      <figcaption>
        {t(
          '전후 비교용 예시 그림',
          'Illustrations of the visit',
          '比較用イラスト',
          '前后对比示意图',
          'Ilustraciones de la visita',
          'Hình minh họa trước và sau',
        )}
      </figcaption>
    </figure>
  )
}

export function useReviewTitle(ticket: DemoTicket) {
  const { t } = useLocale()
  if (ticket.status === 'open')
    switch (ticket.approval) {
      case 'draft':
        return t(
          '집주인에게 승인을 요청할까요?',
          'Does the owner need to approve?',
          'オーナーの承認が必要ですか？',
          '需要业主批准吗？',
          '¿Se necesita la aprobación del propietario?',
          'Cần chủ nhà duyệt không?',
        )
      case 'pending':
        return t(
          '집주인의 답변을 기다리고 있어요',
          'Waiting for the owner',
          'オーナーの回答待ち',
          '等待业主回复',
          'Esperando al propietario',
          'Đang chờ chủ nhà',
        )
      case 'approved':
        return t(
          '승인 완료, 이제 배정하세요',
          'Approved and ready to assign',
          '承認済み・手配へ',
          '已批准，可以派单',
          'Aprobado, listo para asignar',
          'Đã duyệt, sẵn sàng phân công',
        )
      case 'declined':
        return t(
          '승인 거절로 배정을 중단했어요',
          'Owner declined the work',
          '承認されず手配を中止',
          '业主拒绝，已停止派单',
          'El propietario rechazó el trabajo',
          'Chủ nhà từ chối sửa chữa',
        )
    }
  if (ticket.status === 'closed')
    switch (ticket.invoice) {
      case 'flagged':
        return t(
          '청구 금액이 견적보다 높아요',
          'The invoice is over budget',
          '請求額が見積額を超えています',
          '账单高于报价',
          'La factura supera el presupuesto',
          'Hóa đơn cao hơn báo giá',
        )
      case 'returned':
        return t(
          '업체에 수정을 요청했어요',
          'Correction requested',
          '業者に修正を依頼しました',
          '已要求更正',
          'Corrección solicitada',
          'Đã yêu cầu điều chỉnh',
        )
      case 'corrected':
        return t(
          '수정된 청구서를 검토하세요',
          'Review the revised invoice',
          '修正後の請求書を確認',
          '核对修正账单',
          'Revisa la factura corregida',
          'Kiểm tra hóa đơn đã sửa',
        )
      case 'approved':
        return t(
          '수리와 청구서 검토가 끝났어요',
          'Repair and invoice reviewed',
          '修理と請求書の確認完了',
          '维修和账单审核已完成',
          'Reparación y factura revisadas',
          'Đã kiểm tra sửa chữa và hóa đơn',
        )
    }
}

export function ReviewScreen({
  ticket,
  dispatch,
  team,
  issue,
  restart,
  close,
}: Props & { team: string; issue: string; restart: () => void; close: () => void }) {
  const { t } = useLocale()
  const { approval, invoice } = ticket
  const bid = visitSlot(ticket)
  const { quote, total, extra } = demoAmounts(ticket)
  const draft = approval === 'draft',
    pending = approval === 'pending',
    denied = approval === 'declined'
  const scope = ticket.wet
    ? t(
        '점검 및 간단 수리',
        'inspection and minor repairs',
        '点検・軽微な修理',
        '检查和小修',
        'inspección y reparaciones menores',
        'kiểm tra và sửa chữa nhỏ',
      )
    : t('누수 점검', 'leak inspection', '漏水点検', '漏水检查', 'inspección de fugas', 'kiểm tra rò rỉ')
  const details = team + ' · ' + bid.date + ' PT'
  const request = t(
    '4B호에서 다음 문제가 접수됐습니다. ' +
      issue +
      '. ' +
      details +
      ' 방문으로 ' +
      scope +
      ' 비용을 최대 $' +
      quote +
      '까지 승인해 주실 수 있을까요? 추가 비용은 별도로 확인하겠습니다.',
    'The resident of Unit 4B reported a ceiling ' +
      (ticket.wet ? 'leak' : 'stain') +
      '. May we authorize ' +
      team +
      ' for ' +
      scope +
      ' up to $' +
      quote +
      ' today at ' +
      bid.date +
      ' PT? We’ll ask before exceeding that amount.',
    '4B号室からの連絡です。' +
      issue +
      '。' +
      details +
      'の' +
      scope +
      'を上限$' +
      quote +
      'で承認いただけますか？超過時には再度確認します。',
    '4B 室报修，' +
      issue +
      '。请批准' +
      details +
      '进行' +
      scope +
      '，费用上限为 $' +
      quote +
      '。如有额外费用会事先确认。',
    'Aviso de la unidad 4B. ' +
      issue +
      '. ¿Autoriza al ' +
      details +
      ' para ' +
      scope +
      ' hasta $' +
      quote +
      '? Consultaremos antes de superar ese monto.',
    'Căn 4B báo sự cố. ' +
      issue +
      '. Xin duyệt ' +
      details +
      ' để ' +
      scope +
      ', tối đa $' +
      quote +
      '. Chúng tôi sẽ hỏi trước nếu phát sinh thêm chi phí.',
  )
  const corrected = invoice === 'corrected',
    returned = invoice === 'returned'
  const action: TourAction['type'] = invoice
    ? corrected
      ? 'approveInvoice'
      : returned
        ? 'correctInvoice'
        : 'returnInvoice'
    : draft
      ? 'requestApproval'
      : pending
        ? 'approve'
        : 'assign'
  const button = invoice
    ? corrected
      ? t(
          '청구서 승인 및 기록',
          'Approve & file invoice',
          '承認して保存',
          '批准并存档',
          'Aprobar y archivar',
          'Duyệt và lưu hóa đơn',
        )
      : returned
        ? t(
            '수정된 청구서 보기',
            'View revised invoice',
            '修正版を見る',
            '查看更正账单',
            'Ver factura corregida',
            'Xem hóa đơn đã sửa',
          )
        : t(
            '업체에 수정 요청',
            'Request a correction',
            '修正を依頼',
            '要求更正',
            'Solicitar corrección',
            'Yêu cầu điều chỉnh',
          )
    : draft
      ? t(
          '승인 요청 보내기 · 체험',
          'Simulate approval request',
          '承認依頼を体験',
          '模拟申请批准',
          'Simular solicitud',
          'Gửi yêu cầu thử',
        )
      : pending
        ? t(
            '집주인 승인 체험',
            'Simulate owner approval',
            '承認を体験',
            '模拟业主批准',
            'Simular aprobación',
            'Mô phỏng chủ nhà duyệt',
          )
        : denied
          ? t('처음부터 다시 체험', 'Restart demo', '最初から', '重新体验', 'Reiniciar', 'Thử lại')
          : t(
              '업체 배정하고 세입자에게 알리기',
              'Assign team & notify resident',
              '業者を決めて入居者に通知',
              '指派并通知住户',
              'Asignar y avisar',
              'Phân công và báo cư dân',
            )
  return (
    <div className="deskTour tourReview" data-state={invoice ?? approval}>
      <div className="deskMeta">
        <span>4B · San Jose, CA</span>
        <span>#{ticket.id}</span>
      </div>
      {invoice ? (
        <section className="tourBill">
          <div>
            <ReceiptText size={19} />
            {team}
            <b>#INV-204</b>
          </div>
          <dl>
            <div>
              <dt>{t('견적', 'Quote', '見積', '报价', 'Presupuesto', 'Báo giá')}</dt>
              <dd>${quote}</dd>
            </div>
            <div>
              <dt>
                {t(
                  '작업 보고액',
                  'Work report',
                  '作業報告額',
                  '完工报告金额',
                  'Informe de trabajo',
                  'Chi phí báo cáo',
                )}
              </dt>
              <dd>${quote}</dd>
            </div>
            <div>
              <dt>{t('청구액', 'Invoice', '請求額', '账单金额', 'Factura', 'Hóa đơn')}</dt>
              <dd>${total}</dd>
            </div>
          </dl>
          <div className={corrected ? 'tourGood' : 'tourWarn'} role="status">
            {corrected ? <CircleCheck size={18} /> : <TriangleAlert size={18} />}
            {corrected
              ? t(
                  '추가 비용 삭제 · 금액 일치',
                  'Extra fee removed. Totals match.',
                  '追加費用を削除・一致',
                  '附加费用已删除，金额一致',
                  'Cargo retirado. Los importes coinciden.',
                  'Đã bỏ phụ phí. Số tiền khớp.',
                )
              : t(
                  '미승인 출장비',
                  'Unapproved travel fee',
                  '未承認の出張費',
                  '未批准的上门费',
                  'Desplazamiento sin aprobar',
                  'Phí đi lại chưa duyệt',
                )}
            {!!extra && <b>+${extra}</b>}
          </div>
          <p>
            {corrected
              ? t(
                  '검토 결과를 저장합니다. 실제 결제는 하지 않습니다.',
                  'Your review will be filed. No money will be transferred.',
                  '確認結果を保存します。決済は行いません。',
                  '仅保存审核结果，不会付款。',
                  'Se guarda la revisión sin efectuar pagos.',
                  'Lưu kết quả duyệt, không chuyển tiền.',
                )
              : returned
                ? t(
                    '업체가 추가 비용을 뺀 청구서를 다시 보냈어요.',
                    'The team has sent a new invoice without the fee.',
                    '追加費用を除いた修正版が届きました。',
                    '维修方已重发不含附加费的账单。',
                    'El equipo envió una nueva factura sin el cargo.',
                    'Đội đã gửi lại hóa đơn không có phụ phí.',
                  )
                : t(
                    '세입자가 해결을 확인했어요. 출장비가 견적에 없어 업체 확인이 필요해요.',
                    'The resident confirmed the fix. Ask the team about the fee missing from the quote.',
                    '入居者が解決を確認。見積にない出張費を確認しましょう。',
                    '住户确认已解决。请核实报价外的上门费。',
                    'El residente confirmó la solución. Consulta el cargo que no figuraba en el presupuesto.',
                    'Cư dân đã xác nhận. Hỏi đội về phí ngoài báo giá.',
                  )}
          </p>
        </section>
      ) : (
        <section className="tourBill">
          <div>
            <FileText size={18} />
            {t(
              '집주인 승인 요청서',
              'Owner approval request',
              'オーナー承認依頼',
              '业主审批申请',
              'Solicitud al propietario',
              'Yêu cầu chủ nhà duyệt',
            )}
          </div>
          <p>{request}</p>
          {!draft && (
            <div role="status" className={denied ? 'tourWarn' : pending ? 'tourWaiting' : 'tourGood'}>
              {pending ? (
                <ClipboardCheck size={18} />
              ) : denied ? (
                <TriangleAlert size={18} />
              ) : (
                <Check size={18} />
              )}
              {pending
                ? t(
                    '승인 전까지 배정 보류',
                    'Dispatch on hold until approval',
                    '承認まで手配を保留',
                    '批准前暂缓派单',
                    'Asignación en espera',
                    'Tạm dừng đến khi được duyệt',
                  )
                : denied
                  ? t(
                      '업체 배정과 예약이 취소됐어요.',
                      'No team was dispatched.',
                      '業者は未手配です。',
                      '未派出维修人员。',
                      'No se envió a ningún equipo.',
                      'Chưa phân công đội.',
                    )
                  : t(
                      '승인 한도',
                      'Approved limit',
                      '承認上限',
                      '批准上限',
                      'Límite aprobado',
                      'Mức đã duyệt',
                    ) +
                    ' · $' +
                    bid.price}
            </div>
          )}
        </section>
      )}
      <small className="deskDisclaimer">
        {t(
          '체험용 예시 · 실제 발송이나 결제는 없어요.',
          'Demo only. Nothing will be sent or paid.',
          'デモです。送信・支払いはありません。',
          '仅演示，不会发送或支付。',
          'Simulación sin envíos ni pagos.',
          'Chỉ minh họa, không gửi hoặc trả tiền thật.',
        )}
      </small>
      <div className="tourControls">
        <button className="btn" onClick={() => (denied ? restart() : dispatch({ type: action }))}>
          {button}
          <ArrowRight size={18} />
        </button>
        {draft && (
          <button className="deskShortcut" onClick={() => dispatch({ type: 'exempt' })}>
            {t(
              '승인 불필요 · 바로 배정',
              'No approval needed · Assign now',
              '承認不要・すぐ手配',
              '无需批准，直接派单',
              'Asignar sin requerir aprobación',
              'Không cần duyệt · Phân công',
            )}
          </button>
        )}
        {pending && (
          <button className="deskShortcut" onClick={() => dispatch({ type: 'decline' })}>
            {t(
              '승인 거절 체험',
              'Simulate a decline',
              '承認拒否を体験',
              '模拟拒绝',
              'Simular rechazo',
              'Mô phỏng từ chối',
            )}
          </button>
        )}
        <div>
          {!invoice && !denied ? (
            <button onClick={() => dispatch({ type: 'back' })}>
              <ArrowLeft size={15} />
              {t('업체 다시 선택', 'Change team', '業者変更', '更换团队', 'Cambiar equipo', 'Đổi đội')}
            </button>
          ) : (
            <span />
          )}
          <button onClick={close}>
            {t(
              '홈 둘러보기',
              'Explore the app',
              'ホームを見る',
              '浏览主页',
              'Explorar la app',
              'Khám phá ứng dụng',
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
