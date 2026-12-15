import { useId, useLayoutEffect, useRef, useState } from 'react'
import { CircleCheck } from 'lucide-react'
import { choices, type Feedback } from './insightModel'
import { canCollect, savedFeedback, submitFeedback } from './insights'
import { useLocale } from './locale'

// This question concerns the original request, before the simulated repair.
export function DemoFeedback({ wet }: { wet: boolean }) {
  const { lang, t, retryLabel } = useLocale()
  const live = canCollect()
  const [saved, setSaved] = useState(() => (live ? savedFeedback() : undefined))
  const [choice, setChoice] = useState<Feedback>()
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle')
  const locked = useRef(false)
  const noticeId = useId()
  const status = useRef<HTMLDivElement>(null)
  const retry = useRef<HTMLButtonElement>(null)
  const focusPending = useRef(false)
  useLayoutEffect(() => {
    // The initiating button is disabled or removed while sending. Keep a stable
    // keyboard target, without pulling people back if they tab away meanwhile.
    if (state === 'busy' && focusPending.current) {
      focusPending.current = false
      status.current?.focus()
    } else if (state === 'failed' && document.activeElement === status.current) {
      retry.current?.focus()
    }
  }, [state])
  const sending = state === 'busy'
  const value = saved ?? choice
  const labels = {
    ready: t('이대로 충분해요', 'Nothing else', 'このままで十分', '信息已足够', 'Nada más', 'Đã đủ thông tin'),
    access: t('출입 방법', 'How to get in', '入室方法', '入户方式', 'Cómo entrar', 'Cách vào nhà'),
    timing: t('발생 시점', 'When it started', '発生時期', '何时开始', 'Cuándo empezó', 'Lúc bắt đầu'),
    spread: t('다른 공간 피해', 'Rooms affected', '他の部屋の被害', '受影响的房间', 'Áreas afectadas', 'Phòng bị ảnh hưởng'),
    other: t('기타', 'Something else', 'その他', '其他信息', 'Otro dato', 'Thông tin khác'),
  }
  const draft = {
    ready: t(
      '신고를 접수했습니다. 기사님 방문 시간이 정해지면 여기에 알려드릴게요.',
      'Thanks for reporting this. We’ll update you here as soon as we have a time for the plumber’s visit.',
      'ご連絡ありがとうございます。業者の訪問時間が決まり次第、こちらでお知らせします。',
      '已收到您的报修。确定水管工上门时间后会在这里通知您。',
      'Gracias por avisarnos. Te avisaremos por aquí en cuanto sepamos a qué hora vendrá el plomero.',
      'Cảm ơn bạn đã báo. Chúng tôi sẽ báo tại đây ngay khi có giờ đến của thợ.',
    ),
    access: t(
      '방문 시 직접 문을 열어 주실 수 있을까요? 다른 출입 방법이 필요하면 알려 주세요.',
      'Will someone be home to let the plumber in, or should we arrange access with you?',
      '訪問時はご在宅ですか？ 入室方法のご相談が必要でしたらお知らせください。',
      '您方便在家给水管工开门吗？还是需要另行商量入户方式？',
      '¿Habrá alguien para abrirle al plomero o coordinamos el acceso contigo?',
      'Sẽ có người ở nhà mở cửa cho thợ hay chúng tôi cần hẹn bạn cách vào nhà?',
    ),
    timing: wet
      ? t(
          '처음 물이 떨어지는 걸 보신 게 언제인가요?',
          'When did you first notice water dripping?',
          '水が垂れ始めたのはいつ頃ですか？',
          '您最早是什么时候发现滴水的？',
          '¿Cuándo notaste el goteo por primera vez?',
          'Bạn thấy nước nhỏ giọt lần đầu vào lúc nào?',
        )
      : t(
          '처음 천장 얼룩을 발견하신 게 언제인가요?',
          'When did you first notice the stain on the ceiling?',
          '天井の染みに気づいたのはいつ頃ですか？',
          '您最早是什么时候发现天花板水渍的？',
          '¿Cuándo notaste la mancha en el techo por primera vez?',
          'Bạn thấy vết ố trên trần lần đầu vào lúc nào?',
        ),
    spread: t(
      '다른 방에서도 물이나 물자국을 발견하셨나요?',
      'Have you noticed water or stains in any other rooms?',
      '他の部屋でも水漏れや染みに気づきましたか？',
      '其他房间也有漏水或水渍吗？',
      '¿Has visto agua o manchas en otras habitaciones?',
      'Bạn có thấy nước hay vết ố ở phòng nào khác không?',
    ),
    other: t(
      '방문 전에 기사님께 미리 전할 내용이 더 있을까요?',
      'Is there anything else the plumber should know before visiting?',
      '訪問前に業者に伝えたいことは他にありますか？',
      '上门前还有什么需要让水管工知道的吗？',
      '¿Hay algo más que deba saber el plomero antes de ir?',
      'Còn điều gì thợ cần biết trước khi đến không?',
    ),
  }
  async function choose(answer: Feedback, button: HTMLButtonElement) {
    if (locked.current || saved) return
    setChoice(answer)
    if (!live) return
    focusPending.current = button.matches(':focus-visible')
    locked.current = true
    setState('busy')
    const ok = await submitFeedback(answer, lang).catch(() => false)
    if (ok) setSaved(savedFeedback() ?? answer)
    else locked.current = false
    setState(ok ? 'idle' : 'failed')
  }

  return (
    <section
      className="demoFeedback"
      aria-label={t(
        '담당자 의견',
        'Manager feedback',
        '担当者のご意見',
        '管理人员反馈',
        'Opinión del gestor',
        'Ý kiến quản lý',
      )}
    >
      {!saved && (
        <fieldset disabled={sending} aria-describedby={noticeId}>
          <legend>
            {t(
              '처음 신고를 받았을 때, 기사님을 보내기 전에 더 필요한 정보가 있었나요?',
              'What else did you need from the resident before sending a plumber?',
              '最初の依頼を受けた時、業者の手配前に他に何を確認したいですか？',
              '收到报修后，派水管工上门前还需要向住户确认什么？',
              '¿Qué más necesitabas saber del residente antes de enviar a un plomero?',
              'Khi nhận yêu cầu, bạn cần hỏi thêm gì trước khi cử thợ sửa ống nước?',
            )}
          </legend>
          <small id={noticeId}>
            {live
              ? t(
                  '선택 사항입니다. 하나를 누르면 방로그 팀에 익명으로 전송돼요.',
                  'Optional. Choose one to send it anonymously to Team Banglog Plus.',
                  '回答は任意です。1つ選ぶと Banglog Plus チームに匿名で送信されます。',
                  '自愿作答。选择一项即可匿名发送给 Banglog Plus 团队。',
                  'Opcional. Elige una opción para enviarla de forma anónima a Banglog Plus.',
                  'Không bắt buộc. Chọn một mục để gửi câu trả lời ẩn danh đến Banglog Plus.',
                )
              : t(
                  '미리 보기 · 답변을 보내지 않아요.',
                  'Preview only. Feedback won’t be sent.',
                  'プレビューのみ。回答は送信されません。',
                  '仅供预览，反馈不会发送。',
                  'Vista previa. No se enviará tu respuesta.',
                  'Chỉ xem trước, không gửi phản hồi.',
                )}
          </small>
          <div className="feedbackOptions">
            {choices.map((id) => (
              <button
                key={id}
                type="button"
                value={id}
                aria-pressed={value === id}
                onClick={(event) => void choose(id, event.currentTarget)}
              >
                {labels[id]}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <div ref={status} role="status" tabIndex={-1} aria-live="polite" aria-atomic="true">
        {sending && (
          <small>
            {t(
              '의견을 보내고 있어요…',
              'Sending feedback…',
              '回答を送信中…',
              '正在发送反馈…',
              'Enviando respuesta…',
              'Đang gửi phản hồi…',
            )}
          </small>
        )}
        {saved && (
          <div className="feedbackThanks">
            <CircleCheck size={18} aria-hidden />
            {t(
              '의견 감사합니다',
              'Thanks for your feedback',
              'ご回答ありがとうございます',
              '感谢反馈',
              'Gracias por tu opinión',
              'Cảm ơn bạn đã góp ý',
            )}{' '}
            · {labels[saved]}
          </div>
        )}
        {state === 'failed' && value && (
          <div className="feedbackRetry">
            {t(
              '의견을 보내지 못했어요.',
              'Feedback couldn’t be sent.',
              '送信できませんでした。',
              '未能发送反馈。',
              'No se pudo enviar.',
              'Không gửi được phản hồi.',
            )}
            <button ref={retry} type="button" onClick={(event) => void choose(value, event.currentTarget)}>
              {retryLabel}
            </button>
          </div>
        )}
        {value && (
          <div className="feedbackPreview">
            <strong>
              {t(
                '세입자에게 보낼 답장 예시 · 미발송',
                'Sample reply to the resident · Not sent',
                '入居者への返信例 · 未送信',
                '给住户的回复示例 · 未发送',
                'Ejemplo de respuesta al residente · Sin enviar',
                'Tin nhắn mẫu cho cư dân · Chưa gửi',
              )}
            </strong>
            <p>{draft[value]}</p>
          </div>
        )}
      </div>
    </section>
  )
}
