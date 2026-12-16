import { ReviewScreen, TourProof, useReviewTitle } from './TourReview'
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarCheck,
  Check,
  ChevronDown,
  CircleCheck,
  ClipboardCheck,
  Inbox,
  Languages,
  MessageSquareText,
  RotateCcw,
  Wrench,
} from 'lucide-react'
import { useId, useState, type Dispatch, type ReactNode } from 'react'
import { DemoFeedback } from './DemoFeedback'
import { canCollect, trackStep } from './insights'
import { names, tag, translator, useLocale } from './locale'
import { labels } from './workText'
import { accessQuestion, returnVisitTime, visitSlot, type DemoTicket, type TourAction } from './tourTicket'

type Props = {
  ticket: DemoTicket
  image?: string
  dispatch: Dispatch<TourAction>
  resident: () => void
  restart: () => void
  close: () => void
  photo: () => void
}

export function useDeskTitle(ticket: DemoTicket) {
  const { t } = useLocale()
  const reviewTitle = useReviewTitle(ticket)
  if (reviewTitle) return reviewTitle
  if (ticket.followUp && ticket.repeat)
    return t(
      '두 번 방문했지만 해결되지 않았어요',
      'Still unresolved after two visits',
      '2回の訪問後も未解決です',
      '两次上门后仍未解决',
      'Sigue sin resolverse tras dos visitas',
      'Vẫn chưa giải quyết sau hai lần đến',
    )
  if (ticket.followUp)
    return t(
      '관리실에 재점검 요청이 왔어요',
      'Follow-up requested',
      '再点検の依頼が届きました',
      '收到复查申请',
      'Nueva solicitud de revisión',
      'Đã nhận yêu cầu kiểm tra lại',
    )
  switch (ticket.status) {
    case 'open':
      return t(
        '관리실 접수함',
        'Manager inbox',
        '管理会社の受付',
        '物业收件箱',
        'Buzón de gestión',
        'Hộp thư ban quản lý',
      )
    case 'assigned':
      return t(
        '세입자가 받은 답변',
        'What the resident sees',
        '入居者への連絡',
        '住户收到的回复',
        'Respuesta al residente',
        'Phản hồi cho cư dân',
      )
    case 'finished':
      return t(
        '방문 후 세입자 확인',
        'Resident review after the visit',
        '訪問後の入居者確認',
        '上门后由住户确认',
        'Revisión tras la visita',
        'Cư dân xác nhận sau khi thợ đến',
      )
    case 'closed':
      return t(
        '세입자가 해결을 확인했어요',
        'Resident confirmed the fix',
        '入居者が解決を確認しました',
        '住户已确认解决',
        'El residente confirmó la solución',
        'Cư dân đã xác nhận xử lý xong',
      )
  }
}
function History({ children }: { children: ReactNode }) {
  const { t } = useLocale()
  return (
    <details className="deskHistory">
      <summary>
        {t(
          '처리 내역과 요청 원문',
          'Visit details and original request',
          '訪問内容と依頼原文',
          '上门记录和报修原文',
          'Visita y solicitud original',
          'Lịch sử xử lý và yêu cầu gốc',
        )}
      </summary>
      {children}
    </details>
  )
}

function AccessCheck({ ticket, dispatch }: Pick<Props, 'ticket' | 'dispatch'>) {
  const { lang, t } = useLocale()
  return (
    <details className="deskAccess" data-checked={ticket.checkedAccess}>
      <summary>
        {ticket.checkedAccess
          ? t(
              '세입자가 문을 열어 주기로 했어요',
              'Resident will let the team in',
              '入居者が立ち会います',
              '住户会开门',
              'El residente abrirá la puerta',
              'Cư dân sẽ mở cửa',
            )
          : t(
              '출입 방법이 빠졌어요',
              'Missing detail · Who will let us in?',
              '入室方法が未確認です',
              '待确认入户方式',
              'Falta confirmar el acceso',
              'Chưa rõ cách vào nhà',
            )}
        <ChevronDown size={16} aria-hidden />
      </summary>
      <p>
        <strong>{t('관리실 질문', 'Manager', '管理会社', '物业', 'Administración', 'Ban quản lý')}</strong>
        {accessQuestion(lang)}
      </p>
      {!ticket.checkedAccess ? (
        <button type="button" className="askSample" onClick={() => dispatch({ type: 'checkAccess' })}>
          {t(
            '세입자에게 묻고 답변 보기',
            'Ask and see the resident’s reply',
            '入居者に聞いて回答を見る',
            '询问并查看住户回复',
            'Preguntar y ver respuesta',
            'Hỏi và xem câu trả lời',
          )}
        </button>
      ) : (
        <p>
          <strong>
            {t(
              '세입자 답변 예시',
              'Sample resident reply',
              '入居者の回答例',
              '住户回复示例',
              'Respuesta de ejemplo',
              'Câu trả lời mẫu',
            )}
          </strong>
          {t(
            '오늘 집에 있어요. 도착하면 노크해 주세요. 제가 문을 열어 드릴게요.',
            'I’ll be home today. Please knock and I’ll let the team in.',
            '今日は家にいます。着いたらノックしてください。ドアを開けます。',
            '我今天在家，到了请敲门，我来开门。',
            'Hoy estaré en casa. Que toquen y les abro.',
            'Hôm nay tôi ở nhà. Khi đến cứ gõ cửa, tôi sẽ mở.',
          )}
        </p>
      )}
    </details>
  )
}

export function ManagerTour({ ticket, image, dispatch, resident, restart, close, photo }: Props) {
  const { t, lang } = useLocale()
  const l = labels(lang)
  const [preview, setPreview] = useState(false)
  const alternative = ticket.language !== lang ? ticket.language : lang === 'en' ? 'es' : 'en'
  const viewLang = preview ? alternative : lang
  const replyId = useId()
  const replyTarget = preview ? lang : alternative
  const message = translator(viewLang)
  const { wet, followUp, repeat, status, selected } = ticket
  const bid = visitSlot(ticket)
  const open = status === 'open',
    assigned = status === 'assigned' && !followUp,
    finished = status === 'finished',
    closed = status === 'closed'
  const targetName = assigned
    ? (new Intl.DisplayNames([tag(lang)], { type: 'language' }).of(tag(replyTarget)) ?? names[replyTarget])
    : ''
  const team = (id: string) =>
    t('설비팀', 'Plumbing team', '設備班', '管道组', 'Equipo', 'Đội sửa ống') + ' ' + id
  const unit = t('4B호', 'Unit 4B', '4B号室', '4B 室', 'Unidad 4B', 'Căn 4B')
  const issue = wet
    ? t(
        '천장에서 물이 떨어져요',
        'Ceiling leak',
        '天井から水滴',
        '天花板滴水',
        'Goteo en el techo',
        'Trần nhỏ nước',
      )
    : t(
        '천장에 마른 얼룩이 있어요',
        'Dry stain on ceiling',
        '天井の乾いた染み',
        '天花板干水渍',
        'Mancha seca en el techo',
        'Vết ố khô trên trần',
      )
  const original = (
    <details className="deskOriginal">
      <summary>
        {open ? (
          <>
            {image && <img src={image} alt="" className="deskThumbnail" />}
            <span className="deskBrief">
              <strong>
                {wet
                  ? t(
                      '천장에서 계속 물이 떨어져요',
                      'Ceiling still dripping',
                      '天井から水が漏れています',
                      '天花板仍在滴水',
                      'El techo sigue goteando',
                      'Trần vẫn nhỏ nước',
                    )
                  : issue}
              </strong>
              <span>
                {wet
                  ? t(
                      '피해가 커지지 않도록 바로 점검하세요.',
                      'Inspect now to limit water damage.',
                      'すぐに点検してください。',
                      '请立即检查，避免水损扩大。',
                      'Revisar ahora para evitar más daños.',
                      'Kiểm tra ngay để hạn chế thiệt hại.',
                    )
                  : t(
                      '지금은 물이 떨어지지 않아요. 점검 일정을 잡으세요.',
                      'No dripping reported. Schedule an inspection.',
                      '水滴はありません。点検日時を調整してください。',
                      '住户说目前没有滴水。请安排检查。',
                      'No hay goteo. Programar una revisión.',
                      'Hiện không nhỏ nước. Hẹn lịch kiểm tra.',
                    )}
              </span>
              <span className="deskSource">
                {t('신고 원문', 'Full request', '依頼原文', '报修原文', 'Ver solicitud', 'Xem yêu cầu')} ·{' '}
                {names[ticket.language]} <ChevronDown size={15} aria-hidden />
              </span>
            </span>
          </>
        ) : (
          <>
            {t(
              '세입자 요청 원문과 사진',
              'Request and photo',
              '依頼原文',
              '报修原文',
              'Solicitud original',
              'Yêu cầu gốc',
            )}{' '}
            · {names[ticket.language]}
          </>
        )}
      </summary>
      <p lang={tag(ticket.language)}>{ticket.brief}</p>
      {image && <img src={image} alt={issue} />}
    </details>
  )
  const visit = team(selected) + ' · ' + bid.date + ' PT'
  const secondReport = t(
    '배관과 천장을 다시 확인했습니다. 새로 젖은 곳은 없었습니다.',
    'The team checked the pipe and ceiling again and found no new moisture.',
    '配管と天井を再確認し、新たな水濡れはありませんでした。',
    '复查了管道和天花板，未发现新的潮湿。',
    'Se revisaron la tubería y el techo de nuevo. No se detectó humedad nueva.',
    'Đã kiểm tra lại ống và trần, không thấy ẩm mới.',
  )
  const firstReport = wet
    ? t(
        '천장 위 급수관의 연결부에서 물이 샜습니다. 연결부를 교체하고 물이 더 떨어지지 않는 것을 확인했습니다.',
        'A supply line fitting above the ceiling was leaking. The team replaced it and found no further dripping.',
        '天井裏の給水管継手から漏水。継手を交換し、水滴が止まったことを確認しました。',
        '天花板上方的供水接头漏水。更换后确认不再滴水。',
        'Una unión de la tubería sobre el techo goteaba. El equipo la cambió y comprobó que ya no goteaba.',
        'Khớp nối ống nước trên trần bị rò. Đội đã thay và kiểm tra, không còn nhỏ giọt.',
      )
    : t(
        '기존 물자국은 말라 있었고 점검 중에는 누수가 발견되지 않았습니다.',
        'The stain was dry. The team found no active leak during the inspection.',
        '染みは乾いており点検時に漏水は見つかりませんでした。',
        '水渍已干，检查时未发现漏水。',
        'La mancha estaba seca. No se detectó una fuga activa durante la visita.',
        'Vết ố đã khô. Không phát hiện rò rỉ khi kiểm tra.',
      )
  const outcome = repeat ? secondReport : firstReport
  const escalation = repeat && followUp
  const note = t(
    '모의 체험 · 실제 예약이나 발송은 없어요.',
    'Demo only. No messages or bookings.',
    'デモです。予約・送信はされません。',
    '仅为演示，不会预约或发消息。',
    'Simulación sin reservas ni envíos.',
    'Mô phỏng, không đặt lịch hay gửi tin thật.',
  )
  const measurement = t(
    '체험 단계는 익명으로 집계돼요.',
    'Demo steps are counted anonymously.',
    '体験の進行を匿名で集計します。',
    '匿名统计体验进度。',
    'Contamos los pasos de forma anónima.',
    'Các bước được thống kê ẩn danh.',
  )
  if ((open && ticket.approval) || (closed && ticket.invoice && ticket.invoice !== 'approved'))
    return (
      <ReviewScreen
        ticket={ticket}
        dispatch={dispatch}
        team={team(selected)}
        issue={issue}
        restart={restart}
        close={close}
      />
    )
  const action = open
    ? t(
        '집주인 승인 여부 확인',
        'Check owner approval',
        'オーナーの承認を確認',
        '检查业主审批',
        'Revisar aprobación',
        'Kiểm tra phê duyệt',
      )
    : assigned
      ? t(
          '시간 확인 후 방문 결과 보기',
          'Confirm time & view report',
          '日時を確認して結果を見る',
          '确认时间并查看上门报告',
          'Confirmar hora y ver informe',
          'Xác nhận giờ và xem báo cáo',
        )
      : finished
        ? t(
            '해결 확인 후 청구서 검토',
            'Confirm fix & review invoice',
            '解決を確認して請求書へ',
            '确认解决并核对账单',
            'Confirmar y revisar factura',
            'Xác nhận và xem hóa đơn',
          )
        : escalation
          ? t('다시 체험', 'Restart demo', '最初から', '重新体验', 'Reiniciar', 'Thử lại')
          : followUp
            ? t(
                '같은 팀에 재점검 배정',
                'Schedule a return visit',
                '同じ業者に再依頼',
                '安排原团队复查',
                'Programar otra visita',
                'Hẹn đội cũ kiểm tra lại',
              )
            : t(
                '내 사진으로 시작하기',
                'Try my own photo',
                '自分の写真で試す',
                '用自己的照片试试',
                'Probar con mi foto',
                'Thử với ảnh của tôi',
              )
  return (
    <div
      className="deskTour"
      data-state={followUp ? 'followUp' : status}
      onClickCapture={(event) => {
        // A direct manager link can be opened by a link preview. Count active use only.
        if (open && (event.target as Element).closest('summary, label, input, button:not(.deskExit)')) {
          trackStep('start', lang)
          trackStep('inbox', lang)
        }
      }}
    >
      <div className="deskMeta">
        <span>{unit} · San Jose, CA</span>
        <span>#{ticket.id}</span>
      </div>
      {open && (
        <>
          <section className="deskNew">
            <div className="deskTop">
              <span>
                <Inbox size={16} />
                {t(
                  '세입자 신고',
                  'Resident report',
                  '入居者の申告',
                  '住户报修',
                  'Aviso del residente',
                  'Cư dân báo',
                )}{' '}
                · 9 AM PT
              </span>
              <strong className={wet ? 'deskAlert' : ''}>
                {wet
                  ? t('긴급', 'Urgent', '緊急', '紧急', 'Urgente', 'Khẩn')
                  : t('일반', 'Routine', '通常', '常规', 'Normal', 'Thường')}
              </strong>
            </div>
            {original}
            <AccessCheck ticket={ticket} dispatch={dispatch} />
          </section>
          <fieldset className="deskBids">
            <legend>
              {t(
                '방문할 업체를 고르세요',
                'Choose a team for today',
                '本日訪問する業者を選択',
                '选择今日上门团队',
                'Elige un equipo para hoy',
                'Chọn đội đến hôm nay',
              )}
            </legend>
            <small>
              {wet
                ? t(
                    '점검·간단 수리 예시 견적',
                    'Sample inspection and minor repair bids',
                    '点検・軽微な修理の見積例',
                    '检查和小修的示例报价',
                    'Ejemplos de revisión y reparación menor',
                    'Báo giá mẫu kiểm tra và sửa nhỏ',
                  )
                : t(
                    '점검 예시 견적',
                    'Sample inspection bids',
                    '点検の見積例',
                    '检查示例报价',
                    'Presupuestos de revisión de ejemplo',
                    'Báo giá kiểm tra mẫu',
                  )}
            </small>
            {ticket.bids.map((b) => (
              <label key={b.id}>
                <input
                  type="radio"
                  name="demo-team"
                  checked={b.id === selected}
                  onChange={() => dispatch({ type: 'pick', id: b.id })}
                />
                <span>
                  {team(b.id)}
                  <small>
                    {b.date} PT
                    {ticket.preferred === b.id && (
                      <span className="prefTag">
                        {' '}
                        · {t('희망 시간', 'Preferred', '希望時間', '首选', 'Preferida', 'Ưu tiên')}
                      </span>
                    )}
                  </small>
                </span>
                <b>${b.price}</b>
              </label>
            ))}
          </fieldset>
        </>
      )}
      {assigned && (
        <>
          <div className="deskMessage">
            <span>
              <Building2 size={17} aria-hidden />
              {t(
                '관리실 답변',
                'From management',
                '管理会社から',
                '物业回复',
                'De administración',
                'Từ ban quản lý',
              )}
              <button
                type="button"
                className="deskLang"
                aria-controls={replyId}
                aria-label={t(
                  `${targetName}로 답변 보기`,
                  `Show reply in ${targetName}`,
                  `${targetName}で返信を表示`,
                  `用${targetName}查看回复`,
                  `Ver respuesta en ${targetName}`,
                  `Xem phản hồi bằng ${targetName}`,
                )}
                onClick={() => setPreview(!preview)}
              >
                <Languages size={16} aria-hidden />
                {targetName}
              </button>
            </span>
            <div id={replyId} lang={tag(viewLang)} aria-live="polite" aria-atomic="true">
              <p>
                {repeat
                  ? message(
                      '재점검 요청을 받았습니다. 같은 팀이 다시 방문할 예정입니다.',
                      'We received your follow-up request. The same team will return.',
                      '再点検のご依頼を受け付けました。同じ業者が再訪します。',
                      '已收到复查申请，原团队将再次上门。',
                      'Recibimos tu solicitud de revisión. Volverá el mismo equipo.',
                      'Đã nhận yêu cầu kiểm tra lại. Đội cũ sẽ quay lại.',
                    )
                  : wet
                    ? message(
                        '천장 누수를 긴급 접수해 설비팀을 배정했습니다.',
                        'We’ve flagged your ceiling leak as urgent and assigned a plumbing team.',
                        '天井の漏水を緊急案件として設備班に依頼しました。',
                        '天花板漏水已列为紧急工单并指派管道组。',
                        'Marcamos la fuga como urgente y asignamos un equipo.',
                        'Đã đánh dấu khẩn và phân công đội xử lý rò nước trần.',
                      )
                    : message(
                        '천장 얼룩을 확인할 설비팀을 배정했습니다.',
                        'We’ve assigned a team to inspect the stain on your ceiling.',
                        '天井の染みを点検する業者を手配しました。',
                        '已指派团队检查天花板水渍。',
                        'Asignamos un equipo para revisar la mancha del techo.',
                        'Đã phân công đội kiểm tra vết ố trên trần.',
                      )}
              </p>
              <b>
                <CalendarCheck size={18} aria-hidden />
                {message('설비팀', 'Plumbing team', '設備班', '管道组', 'Equipo', 'Đội sửa ống')} {selected} ·{' '}
                {bid.date} PT
              </b>
              <p>
                {ticket.checkedAccess && !repeat
                  ? message(
                      '직접 문을 열어 주신다니 감사합니다. 이 시간에 방문해도 될까요?',
                      'Thanks for offering to let us in. Does this time work for you?',
                      'お立ち会いありがとうございます。この時間に伺ってもよろしいですか？',
                      '谢谢您帮忙开门。这个时间上门方便吗？',
                      'Gracias por abrirnos la puerta. ¿Te viene bien esta hora?',
                      'Cảm ơn bạn đã đồng ý mở cửa. Giờ này bạn có tiện không?',
                    )
                  : message(
                      '이 시간에 방문해도 될까요?',
                      'Please let us know if this time works for you.',
                      'この時間でよいかお知らせください。',
                      '请确认这个时间是否方便。',
                      'Confirma si te va bien esta hora.',
                      'Vui lòng xác nhận giờ này có phù hợp không.',
                    )}
              </p>
            </div>
          </div>
          {original}
        </>
      )}
      {finished && (
        <section className="deskMessage">
          <span>
            <Wrench size={17} />
            {visit}
          </span>
          <p>{outcome}</p>
          <TourProof wet={wet} />
          <b>
            {t(
              '세입자 입장에서 문제가 해결됐나요?',
              'As the resident, is the issue resolved?',
              '入居者として解決を確認しますか？',
              '作为住户，问题解决了吗？',
              'Como residente, ¿se resolvió el problema?',
              'Là cư dân, bạn thấy vấn đề đã được giải quyết chưa?',
            )}
          </b>
        </section>
      )}
      {(closed || followUp) && (
        <section className="deskSummary">
          <div className="deskTop">
            <span>
              <Inbox size={17} aria-hidden />
              {closed
                ? t(
                    '관리실 처리 기록',
                    'Manager history',
                    '管理履歴',
                    '物业处理记录',
                    'Historial de gestión',
                    'Lịch sử xử lý',
                  )
                : issue}
            </span>
            <strong className={closed ? '' : 'deskAlert'}>
              {closed
                ? l.closed
                : escalation
                  ? t(
                      '관리자 검토 필요',
                      'Needs manager review',
                      '管理者の確認が必要',
                      '需管理员复核',
                      'Requiere revisión del gestor',
                      'Cần quản lý xem xét',
                    )
                  : t(
                      '재방문 일정 미정',
                      'Not scheduled',
                      '再訪日時は未定',
                      '复查待安排',
                      'Sin programar',
                      'Chưa hẹn lịch',
                    )}
            </strong>
          </div>
          {closed ? (
            <div className="deskResolved">
              {issue} · {team(selected)}
              <div className="tourDone">
                <CircleCheck size={16} />
                {t(
                  '청구서 승인',
                  'Invoice approved',
                  '請求書を承認',
                  '已批准账单',
                  'Factura aprobada',
                  'Đã duyệt hóa đơn',
                )}{' '}
                · ${bid.price}
              </div>
            </div>
          ) : escalation ? (
            <p className="deskNext">
              {t(
                '관리자가 검토할 때까지 접수를 유지합니다. 세입자에게 어떤 문제가 남았는지 묻고 두 방문 기록을 비교하세요.',
                'This ticket stays open for manager review. Ask the resident what’s still wrong and compare both visit reports.',
                '管理者が確認するまで受付を継続します。入居者に何が解決していないかを聞き、2回分の訪問記録を比較してください。',
                '工单保持开启，等待管理员复核。请向住户了解还有哪些问题，并对比两次上门记录。',
                'El caso sigue abierto para revisión del gestor. Pregunta qué problema persiste y compara los dos informes.',
                'Yêu cầu vẫn mở để quản lý xem xét. Hãy hỏi cư dân còn vấn đề gì và đối chiếu hai báo cáo.',
              )}
            </p>
          ) : (
            <div className="deskNext">
              {t(
                '세입자가 재점검을 요청했어요. 오늘 같은 팀이 아래 시간에 다시 방문할 수 있어요.',
                'The resident asked for another inspection. The same team can return today.',
                '入居者から再点検の依頼です。同じ業者が本日再訪できる時間です。',
                '住户申请复查。原团队今天可在以下时间再次上门。',
                'El residente pidió otra revisión. El mismo equipo puede volver hoy a esta hora.',
                'Cư dân yêu cầu kiểm tra lại. Hôm nay đội cũ có thể quay lại vào giờ sau.',
              )}
              <b>
                <CalendarCheck size={17} aria-hidden />
                {team(selected)} · {returnVisitTime(selected)} PT
              </b>
            </div>
          )}
          <History>
            {ticket.approval && (
              <p className="tourRecord">
                {ticket.approval === 'approved'
                  ? t(
                      '집주인 승인',
                      'Owner approved',
                      'オーナー承認',
                      '业主已批准',
                      'Propietario aprobó',
                      'Chủ nhà đã duyệt',
                    )
                  : t(
                      '승인 불필요',
                      'Approval not required',
                      '承認不要',
                      '无需批准',
                      'No requiere aprobación',
                      'Không cần duyệt',
                    )}{' '}
                · ${bid.price}
              </p>
            )}
            <ol>
              <li>
                <Check />
                {issue}
              </li>
              {ticket.checkedAccess && (
                <li className="deskAccessNote">
                  <MessageSquareText aria-hidden />
                  {t(
                    '첫 방문 때 세입자가 직접 문을 열어 주기로 했습니다.',
                    'The resident agreed to let the team in for the first visit.',
                    '初回訪問時は入居者が立ち会うと回答しました。',
                    '住户表示首次上门时会在家开门。',
                    'El residente confirmó que abriría la puerta en la primera visita.',
                    'Cư dân đồng ý mở cửa cho đội trong lần đến đầu tiên.',
                  )}
                </li>
              )}
              <li>
                <Check />
                {team(selected)} · {repeat ? ticket.bids.find((b) => b.id === selected)?.date : bid.date} PT ·{' '}
                {t('견적', 'Bid', '見積', '报价', 'Oferta', 'Báo giá')} ${bid.price}
              </li>
              <li>
                <ClipboardCheck />
                {firstReport}
              </li>
              {(followUp || repeat) && (
                <li>
                  <MessageSquareText />
                  {t(
                    '첫 방문 후 세입자가 재점검을 요청했습니다.',
                    'The resident requested another inspection after the first visit.',
                    '初回訪問後に入居者から再点検の依頼がありました。',
                    '首次上门后，住户申请复查。',
                    'El residente pidió otra revisión tras la primera visita.',
                    'Cư dân yêu cầu kiểm tra lại sau lần đến đầu tiên.',
                  )}
                </li>
              )}
              {repeat && (
                <>
                  <li>
                    <Check />
                    {t('재방문', 'Return visit', '再訪', '复查', 'Segunda visita', 'Tái kiểm tra')} · {visit}
                  </li>
                  <li>
                    <ClipboardCheck />
                    {secondReport}
                  </li>
                </>
              )}
              {escalation && (
                <li>
                  <MessageSquareText />
                  {t(
                    '재방문 후에도 문제가 남아 세입자가 관리자 검토를 요청했습니다.',
                    'The resident requested manager review after the second visit.',
                    '再訪後も解決せず、入居者が管理者の確認を依頼しました。',
                    '第二次上门后仍未解决，住户申请管理员复核。',
                    'El residente pidió que el gestor revisara el caso tras la segunda visita.',
                    'Cư dân yêu cầu quản lý xem xét sau lần đến thứ hai.',
                  )}
                </li>
              )}
              {closed && (
                <li className="invoiceLog">
                  <ClipboardCheck />
                  {t(
                    '청구서 수정 후 승인',
                    'Corrected invoice approved',
                    '修正後に承認',
                    '更正后批准',
                    'Factura corregida y aprobada',
                    'Đã sửa và duyệt hóa đơn',
                  )}{' '}
                  · ${bid.price + 45} → ${bid.price}
                </li>
              )}
              {closed && (
                <li>
                  <CircleCheck />
                  {t(
                    '세입자 확인 후 접수를 종료했습니다.',
                    'Closed after resident confirmation.',
                    '入居者の確認後に終了しました。',
                    '住户确认后已关闭。',
                    'Cerrada tras la confirmación del residente.',
                    'Đã đóng sau khi cư dân xác nhận.',
                  )}
                </li>
              )}
            </ol>
            <TourProof wet={wet} />
            {original}
          </History>
        </section>
      )}
      {(closed || escalation) && <DemoFeedback wet={wet} />}
      <small className="deskDisclaimer">
        {note}
        {open && canCollect() && ' ' + measurement}
      </small>
      <div className="tourControls">
        <button
          className={closed ? 'btn secondary' : 'btn'}
          type="button"
          onClick={() =>
            escalation
              ? restart()
              : closed
                ? photo()
                : dispatch({
                    type: open ? 'review' : assigned ? 'report' : finished ? 'confirm' : 'returnVisit',
                  })
          }
        >
          {action}
          <ArrowRight size={18} />
        </button>
        {assigned && (
          <button type="button" className="deskShortcut" onClick={() => dispatch({ type: 'reschedule' })}>
            {ticket.rescheduled
              ? t(
                  '원래 시간으로 돌아가기',
                  'Use original time',
                  '元の時間に戻す',
                  '恢复原时间',
                  'Volver a la hora inicial',
                  'Dùng giờ ban đầu',
                )
              : t(
                  '다른 시간 요청',
                  'Request another time',
                  '変更を希望',
                  '申请改期',
                  'Pedir otra hora',
                  'Đề nghị đổi giờ',
                )}
          </button>
        )}
        {finished && (
          <button type="button" className="deskReopen" onClick={() => dispatch({ type: 'reopen' })}>
            {repeat
              ? t(
                  '관리자 검토 요청',
                  'Request manager review',
                  '管理者に確認を依頼',
                  '申请管理员复核',
                  'Pedir revisión al gestor',
                  'Yêu cầu quản lý xem xét',
                )
              : l.reopen}
          </button>
        )}
        <div>
          {open ? (
            <button onClick={resident}>
              <ArrowLeft size={15} />
              {t(
                '세입자 화면',
                'Resident view',
                '入居者画面',
                '住户视图',
                'Vista del residente',
                'Góc nhìn cư dân',
              )}
            </button>
          ) : assigned && !repeat ? (
            <button onClick={() => dispatch({ type: 'edit' })}>
              <ArrowLeft size={15} />
              {t('배정 변경', 'Change team', '業者変更', '更换团队', 'Cambiar equipo', 'Đổi đội')}
            </button>
          ) : escalation ? (
            <span />
          ) : (
            <button onClick={restart}>
              <RotateCcw size={15} />
              {t('다시 체험', 'Restart demo', '最初から', '重新体验', 'Reiniciar', 'Thử lại')}
            </button>
          )}
          <button className="deskExit" onClick={close}>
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
