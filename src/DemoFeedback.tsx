import { useRef, useState } from 'react'
import { Check, CircleCheck, MessageCircle } from 'lucide-react'
import { canCollect, savedFeedback, submitFeedback } from './insights'
import { useLocale } from './locale'

type Answer = Parameters<typeof submitFeedback>[0]
const needs = ['access', 'timing', 'spread', 'other'] as const

// This question concerns the original request, before the simulated repair.
export function DemoFeedback({ wet }: { wet: boolean }) {
  const { lang, t, retryLabel } = useLocale()
  const live = canCollect()
  const [saved, setSaved] = useState(() => (live ? savedFeedback() : undefined))
  const [choice, setChoice] = useState<Answer | 'ask'>()
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle')
  const locked = useRef(false)
  const sending = state === 'busy'
  const value = saved ?? choice
  const asking = !!value && value !== 'ready'
  const labels = {
    ready: t('보낼 수 있어요', 'Yes, I could', '手配できる', '可以派人', 'Sí, podría', 'Có thể'),
    access: t('출입 방법', 'Unit access', '入室方法', '入户方式', 'Acceso', 'Cách vào nhà'),
    timing: t('발생 시점', 'Start time', '発生時刻', '发生时间', 'Cuándo empezó', 'Thời điểm'),
    spread: t('다른 공간 피해', 'Other rooms', '他の部屋', '其他房间', 'Otras áreas', 'Phòng khác'),
    other: t('기타', 'Other', 'その他', '其他', 'Otro', 'Khác'),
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
  async function choose(answer: Answer) {
    if (locked.current || saved) return
    setChoice(answer)
    if (!live) return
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
        <fieldset disabled={sending}>
          <legend>
            {t(
              '처음 받은 요청만 보고 수리업체를 보낼 수 있나요?',
              'Could you send a plumber based on the original request alone?',
              '最初の依頼だけで業者を手配できますか？',
              '只看最初的报修单，您能直接派水管工吗？',
              '¿Podrías enviar a un plomero solo con la solicitud inicial?',
              'Chỉ với yêu cầu ban đầu, bạn có thể cử thợ đến ngay không?',
            )}
          </legend>
          <small>
            {live
              ? t(
                  '선택 사항 · 답변은 방로그 팀에 익명으로 전송됩니다.',
                  'Optional. Your answer goes to Team Banglog Plus anonymously.',
                  '任意回答です。回答は匿名で Banglog Plus に送信されます。',
                  '自愿作答。答案将匿名发送给 Banglog Plus 团队。',
                  'Opcional. Tu respuesta se envía de forma anónima a Banglog Plus.',
                  'Không bắt buộc. Câu trả lời được gửi ẩn danh đến nhóm Banglog Plus.',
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
            <button type="button" aria-pressed={value === 'ready'} onClick={() => void choose('ready')}>
              <Check size={17} aria-hidden />
              {labels.ready}
            </button>
            <button
              type="button"
              aria-expanded={asking}
              aria-pressed={asking}
              onClick={() => {
                setChoice(asking ? undefined : 'ask')
                setState('idle')
              }}
            >
              <MessageCircle size={16} aria-hidden />
              {t('더 물어볼래요', 'I’d ask first', '確認が必要', '需要先询问', 'Preguntaría', 'Cần hỏi thêm')}
            </button>
          </div>
          {asking && (
            <fieldset className="feedbackNeeds">
              <legend>
                {t(
                  '무엇부터 확인하시겠어요?',
                  'What would you ask about first?',
                  'まず何を確認しますか？',
                  '您会先询问什么？',
                  '¿Qué preguntarías primero?',
                  'Bạn sẽ hỏi điều gì trước?',
                )}
              </legend>
              <div className="feedbackOptions">
                {needs.map((id) => (
                  <button key={id} type="button" aria-pressed={value === id} onClick={() => void choose(id)}>
                    {labels[id]}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
        </fieldset>
      )}
      <div role="status" aria-live="polite" aria-atomic="true">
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
        {state === 'failed' && value && value !== 'ask' && (
          <div className="feedbackRetry">
            {t(
              '의견을 보내지 못했어요.',
              'Feedback couldn’t be sent.',
              '送信できませんでした。',
              '未能发送反馈。',
              'No se pudo enviar.',
              'Không gửi được phản hồi.',
            )}
            <button type="button" onClick={() => void choose(value)}>
              {retryLabel}
            </button>
          </div>
        )}
        {value && value !== 'ask' && (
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
