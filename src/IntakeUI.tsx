import { CalendarDays, ClipboardCheck, Send, Sparkles } from 'lucide-react'
import { langs, names, tag, translator, useLocale, type Lang } from './locale'
import type { Ticket } from './workModel'
import { commonRooms } from './roomNames'
import { intakeQuestion, type Intake, type Question } from './intake'
import { entryOptions, extentOptions, frequencyOptions, roomOptions, visitOptions } from './intakeOptions'
import type { Entry } from './state'

function questions(lang: Lang) {
  const t = translator(lang)
  return {
    room: t(
      '어느 공간인가요?',
      'Which room is affected?',
      'どの場所ですか？',
      '在哪个房间？',
      '¿En qué zona ocurre?',
      'Ở phòng nào?',
    ),
    model: t(
      '제품 모델명을 아시면 알려 주시겠어요?',
      'Could you share the appliance model if you know it?',
      '機器の型番がお分かりでしたら教えてください。',
      '如果知道设备型号，能告诉我们吗？',
      'Si sabe el modelo del aparato, ¿nos lo puede indicar?',
      'Nếu biết mã máy, bạn có thể cho chúng tôi biết không?',
    ),
    frequency: t(
      '얼마나 자주 발생하나요?',
      'How often does it happen?',
      'どのくらいの頻度ですか？',
      '发生频率如何？',
      '¿Con qué frecuencia ocurre?',
      'Xảy ra bao lâu một lần?',
    ),
    extent: t(
      '몇 곳에서 발생했나요?',
      'How much of the home is affected?',
      '影響範囲は？',
      '影响范围有多大？',
      '¿Qué zonas están afectadas?',
      'Phạm vi ảnh hưởng thế nào?',
    ),
  }
}

function useIntakeLabels() {
  const { t, lang } = useLocale()
  const rooms = [
    ...commonRooms(lang),
    t('세탁실', 'Laundry room', '洗濯室', '洗衣间', 'Lavadero', 'Phòng giặt'),
    t('복도', 'Hallway', '廊下', '走廊', 'Pasillo', 'Hành lang'),
  ]
  const options: Record<string, string> = {
    ...Object.fromEntries(roomOptions.map((code, i) => [code, rooms[i]])),
    once: t('한 번', 'Once', '一度だけ', '一次', 'Una vez', 'Một lần'),
    sometimes: t('가끔', 'Occasionally', 'ときどき', '偶尔', 'A veces', 'Thỉnh thoảng'),
    constant: t('계속', 'Constantly', '常に', '持续', 'Constantemente', 'Liên tục'),
    one: t('한 곳', 'One spot', '1か所', '一处', 'Un lugar', 'Một nơi'),
    several: t('여러 곳', 'Several spots', '複数箇所', '多处', 'Varios lugares', 'Vài nơi'),
    whole: t('집 전체', 'The whole home', '家全体', '整个房屋', 'Toda la vivienda', 'Cả nhà'),
    weekdayAM: t(
      '평일 오전',
      'Weekday mornings',
      '平日午前',
      '工作日上午',
      'Entre semana por la mañana',
      'Sáng ngày thường',
    ),
    weekdayPM: t(
      '평일 오후',
      'Weekday afternoons',
      '平日午後',
      '工作日下午',
      'Entre semana por la tarde',
      'Chiều ngày thường',
    ),
    weekendAM: t(
      '주말 오전',
      'Weekend mornings',
      '週末午前',
      '周末上午',
      'Fin de semana por la mañana',
      'Sáng cuối tuần',
    ),
    weekendPM: t(
      '주말 오후',
      'Weekend afternoons',
      '週末午後',
      '周末下午',
      'Fin de semana por la tarde',
      'Chiều cuối tuần',
    ),
    evening: t('저녁', 'Evenings', '夕方', '晚上', 'Por la noche', 'Buổi tối'),
    home: t(
      '세입자가 문을 열어 드려요',
      'Resident will let the team in',
      '入居者が開けます',
      '住户开门',
      'El residente abrirá la puerta',
      'Cư dân sẽ mở cửa',
    ),
    coordinate: t(
      '먼저 연락해 주세요',
      'Contact the resident first',
      '先に入居者に連絡',
      '请先联系住户',
      'Contactar primero al residente',
      'Liên hệ cư dân trước',
    ),
  }
  return {
    options,
    topics: questions(lang),
    availability: t(
      '방문 희망 시간대',
      'Preferred visit window',
      '訪問希望時間帯',
      '希望上门时间',
      'Horario de visita preferido',
      'Khung giờ mong muốn',
    ),
    access: t(
      '출입 방법',
      'Entry arrangements',
      '入室方法',
      '入户安排',
      'Acceso a la vivienda',
      'Cách vào nhà',
    ),
    unset: t('미정', 'Not specified', '未定', '待定', 'Sin especificar', 'Chưa rõ'),
    disclaimer: t(
      '시간은 제안이며, 부재중 출입을 허용하지 않아요.',
      'Preferences only. No permission to enter while the resident is away.',
      '希望のみです。不在時の入室は許可されません。',
      '仅为时间偏好，未授权在住户不在时入户。',
      'Solo preferencias. No se autoriza entrar en ausencia del residente.',
      'Chỉ là nguyện vọng. Không cho phép vào khi cư dân vắng nhà.',
    ),
  }
}

type Props = { e: Entry; value: Intake; change: (value: Intake) => void; busy: boolean; office?: boolean }
const choices = { room: roomOptions, frequency: frequencyOptions, extent: extentOptions }
export function IntakeForm({ e, value, change, busy, office = false }: Props) {
  const { t } = useLocale()
  const labels = useIntakeLabels()
  const question = intakeQuestion(e, office)
  const ai = (e.advice ?? e.diagnosis)?.dispatchGap === question && !e.run?.sample && !e.run?.recorded
  const answer = question === value.question ? (value.answer ?? '') : ''
  const setAnswer = (next: string) => change({ ...value, question, answer: next })
  const options = (ids: readonly string[]) =>
    ids.map((id) => (
      <option key={id} value={id}>
        {labels.options[id]}
      </option>
    ))
  return (
    <div className="intakeCheck">
      {question && (
        <label>
          <span className="intakeTitle">
            {ai ? <Sparkles size={16} aria-hidden /> : <ClipboardCheck size={16} aria-hidden />}
            {ai
              ? t(
                  'AI 추가 확인 · 선택',
                  'AI follow-up · optional',
                  'AIの追加確認・任意',
                  'AI 补充确认 · 可选',
                  'Pregunta de IA · opcional',
                  'AI hỏi thêm · tùy chọn',
                )
              : t(
                  '추가 정보 · 선택',
                  'One more detail · optional',
                  '追加情報・任意',
                  '补充信息 · 可选',
                  'Un dato más · opcional',
                  'Thông tin thêm · tùy chọn',
                )}
          </span>
          {labels.topics[question]}
          {question === 'model' ? (
            <input
              disabled={busy}
              type="text"
              autoComplete="off"
              maxLength={48}
              value={answer}
              placeholder={t(
                '모델명만 입력',
                'Model only',
                '型番のみ',
                '仅填写型号',
                'Solo el modelo',
                'Chỉ ghi mã máy',
              )}
              onChange={(ev) =>
                setAnswer(ev.target.value.replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu, ''))
              }
            />
          ) : (
            <select disabled={busy} value={answer} onChange={(ev) => setAnswer(ev.target.value)}>
              <option value="">{labels.unset}</option>
              {options(choices[question])}
            </select>
          )}
        </label>
      )}
      <details>
        <summary>
          <CalendarDays size={16} aria-hidden />
          {value.availability || value.access
            ? [value.availability, value.access]
                .map((id) => id && labels.options[id])
                .filter(Boolean)
                .join(' · ')
            : t(
                '방문 시간과 출입 방법 · 선택',
                'Visit and entry preferences · optional',
                '希望時間と入室方法・任意',
                '上门与入户安排 · 可选',
                'Visita y acceso · opcional',
                'Giờ hẹn và cách vào nhà · tùy chọn',
              )}
        </summary>
        <div className="intakePrefs">
          <label>
            {labels.availability}
            <select
              disabled={busy}
              value={value.availability ?? ''}
              onChange={(ev) =>
                change({ ...value, availability: (ev.target.value || undefined) as Intake['availability'] })
              }
            >
              <option value="">{labels.unset}</option>
              {options(visitOptions)}
            </select>
          </label>
          <label>
            {labels.access}
            <select
              disabled={busy}
              value={value.access ?? ''}
              onChange={(ev) =>
                change({ ...value, access: (ev.target.value || undefined) as Intake['access'] })
              }
            >
              <option value="">{labels.unset}</option>
              {options(entryOptions)}
            </select>
          </label>
          <small>{labels.disclaimer}</small>
        </div>
      </details>
      {(question || value.availability || value.access) && (
        <small>
          {t(
            '추가 질문과 선택한 내용은 세입자와 관리 측에만 보여요.',
            'This follow-up and your selections are shared only with the resident and management.',
            '追加質問と選択内容は入居者と管理側だけに表示されます。',
            '补充问题和选择仅住户与管理方可见。',
            'Solo el residente y la administración verán esta pregunta y las preferencias.',
            'Chỉ cư dân và ban quản lý thấy câu hỏi và lựa chọn này.',
          )}
        </small>
      )}
    </div>
  )
}

type FollowUp = {
  ticket: Ticket
  busy: boolean
  save: (action: string, payload: unknown) => void
}

// The existing private thread doubles as the durable sent marker. Do not
// offer the same question after a refresh, language change or resident reply.
function AskResident({
  question,
  followUp: { ticket, busy, save },
}: {
  question: Question
  followUp: FollowUp
}) {
  const { t, lang } = useLocale()
  if (ticket.stage || ticket.status !== 'open') return null
  const variants = langs.map((id) => questions(id)[question])
  const sent = ticket.messages.findIndex(
    (m) => (m.role === 'manager' || m.role === 'admin') && m.residentOnly && variants.includes(m.text),
  )
  if (sent >= 0) {
    const reply = ticket.messages.slice(sent + 1).find((m) => m.role === 'owner')
    return (
      <small role="status">
        {reply
          ? t(
              '세입자 답장이 있어요. 메시지에서 확인하세요.',
              'Resident replied. Check the conversation.',
              '入居者から返信があります。メッセージをご確認ください。',
              '住户已回复，请查看消息。',
              'El residente respondió. Revise la conversación.',
              'Cư dân đã trả lời. Vui lòng xem tin nhắn.',
            )
          : t(
              '질문을 보냈어요. 세입자 답변을 기다리고 있어요.',
              'Question sent. Waiting for the resident.',
              '質問を送信しました。入居者の返信待ちです。',
              '问题已发送，正在等待住户回复。',
              'Pregunta enviada. Esperando respuesta.',
              'Đã gửi câu hỏi. Đang chờ cư dân phản hồi.',
            )}
      </small>
    )
  }
  const target = ticket.language ?? lang
  const text = questions(target)[question]
  return (
    <>
      {target !== lang && (
        <small lang={tag(target)}>
          {names[target]} · {text}
        </small>
      )}
      <button
        type="button"
        className="link blue"
        disabled={busy || ticket.messages.length >= 60}
        onClick={() => save('respond', { text, clarify: true })}
      >
        <Send size={15} aria-hidden />
        {t(
          '세입자에게 이 질문 보내기',
          'Send this question to the resident',
          '入居者にこの質問を送る',
          '向住户发送此问题',
          'Enviar esta pregunta al residente',
          'Gửi câu hỏi này cho cư dân',
        )}
      </button>
    </>
  )
}

export function IntakeSummary({ intake, followUp }: { intake?: Intake; followUp?: FollowUp }) {
  const labels = useIntakeLabels()
  if (!intake) return null
  const { question, answer, availability, access } = intake
  return (
    <div className="intakeSummary">
      {question && (
        <div>
          <strong>{labels.topics[question]}</strong>
          <span>{answer ? (question === 'model' ? answer : labels.options[answer]) : labels.unset}</span>
        </div>
      )}
      {question && !answer && followUp && <AskResident followUp={followUp} question={question} />}
      {(availability || access) && (
        <>
          <div>
            <strong>{labels.availability}</strong>
            <span>{availability ? labels.options[availability] : labels.unset}</span>
          </div>
          <div>
            <strong>{labels.access}</strong>
            <span>{access ? labels.options[access] : labels.unset}</span>
          </div>
          <small>{labels.disclaimer}</small>
        </>
      )}
    </div>
  )
}
