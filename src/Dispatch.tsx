import { useState } from 'react'
import { CalendarCheck, Check, Send } from 'lucide-react'
import { langs, names, tag, useLocale } from './locale'
import type { Lang } from './locale'
import type { Bid, Room, Ticket } from './workModel'
import { dateLabel, draftReply, prompts, type Prompt } from './serviceActivity'
import { labels } from './workText'

type Save = (action: string, payload?: unknown, after?: () => void) => void
type Controls = { busy: boolean; save: Save }
export function Appointment({ room: { ticket: w, access }, busy, save }: Controls & { room: Room }) {
  const { lang, t } = useLocale()
  const slot = w.appointment
  if (!slot || w.status !== 'assigned') return null
  const status = {
    accepted: t(
      '세입자가 일정 확인',
      'Resident confirmed',
      '入居者確認済み',
      '住户已确认',
      'Confirmado por el residente',
      'Cư dân đã xác nhận',
    ),
    change: t(
      '일정 변경 요청',
      'Change requested',
      '変更希望',
      '申请改期',
      'Cambio solicitado',
      'Đã yêu cầu đổi lịch',
    ),
    pending: t(
      '세입자 확인 대기',
      'Awaiting resident confirmation',
      '入居者の確認待ち',
      '等待住户确认',
      'Pendiente de confirmación',
      'Chờ cư dân xác nhận',
    ),
  }
  return (
    <div className="wBanner appointment" aria-live="polite">
      <strong>
        <CalendarCheck size={18} />
        {dateLabel(slot.date, slot.time, lang)}
      </strong>
      <span>{status[slot.response]}</span>
      {access.role === 'owner' && slot.response === 'pending' && (
        <div className="wRow">
          <button
            className="btn"
            type="button"
            disabled={busy}
            onClick={() => save('appointment', 'accepted')}
          >
            {t('일정 확인', 'Confirm visit', '日時を確認', '确认时间', 'Confirmar visita', 'Xác nhận lịch')}
          </button>
          <button
            className="link blue"
            type="button"
            disabled={busy}
            onClick={() => save('appointment', 'change')}
          >
            {t(
              '다른 시간 요청',
              'Request a change',
              '変更を希望',
              '申请改期',
              'Pedir cambio',
              'Yêu cầu đổi lịch',
            )}
          </button>
        </div>
      )}
    </div>
  )
}
// The native time control uses the device language even after an in-app language change.
function VisitTime({ time, setTime }: { time: string; setTime: (time: string) => void }) {
  const { lang, t } = useLocale()
  const label = t(
    '현지 방문 시각 · 선택',
    'Local visit time · optional',
    '現地の訪問時刻・任意',
    '当地到访时间 · 可选',
    'Hora local · opcional',
    'Giờ đến địa phương · tùy chọn',
  )
  const format = new Intl.DateTimeFormat(tag(lang), {
    hour: 'numeric',
    timeZone: 'UTC',
    ...(lang === 'en' ? {} : { hourCycle: 'h23' as const }),
  })
  const [hour, minute] = time.split(':')
  return (
    <div role="group" aria-label={label} className="dispatchTime">
      <label>
        {label}
        <select
          value={hour}
          onChange={(e) => setTime(e.target.value ? e.target.value + ':' + (minute ?? '00') : '')}
        >
          <option value="">
            {t('날짜만 제안', 'Date only', '日付のみ', '仅日期', 'Solo fecha', 'Chỉ ngày')}
          </option>
          {Array.from({ length: 24 }, (_, h) => (
            <option key={h} value={String(h).padStart(2, '0')}>
              {format.format(h * 3600000)}
            </option>
          ))}
        </select>
      </label>
      {hour && (
        <label>
          {t('분', 'Minutes', '分', '分钟', 'Minutos', 'Phút')}
          <select value={minute} onChange={(e) => setTime(hour + ':' + e.target.value)}>
            {Array.from({ length: 60 }, (_, m) => (
              <option key={m}>{String(m).padStart(2, '0')}</option>
            ))}
          </select>
        </label>
      )}
    </div>
  )
}
export function DispatchReply({ ticket: w, bid, busy, save }: Controls & { ticket: Ticket; bid?: Bid }) {
  const { lang, t } = useLocale()
  const [prompt, setPrompt] = useState<Prompt>('received')
  const [target, setTarget] = useState<Lang>(w.language ?? lang)
  const [date, setDate] = useState(w.appointment?.date ?? bid?.date ?? '')
  const [time, setTime] = useState(w.appointment?.time ?? '')
  const [edits, setEdits] = useState<Record<string, string>>({})
  const [posted, setPosted] = useState(false)
  const key = JSON.stringify([target, prompt, date, time, w.priority, bid?.date, bid?.name])
  const auto = draftReply(
    target,
    prompt,
    w.priority === 'urgent',
    bid && { ...bid, date: date || bid.date, time },
  )
  const text = edits[key] ?? auto
  const l = labels(lang)
  const assigned = bid && w.status === 'assigned'
  const caption = bid
    ? assigned
      ? t(
          '새 일정 제안',
          'Propose a new time',
          '日時を再提案',
          '重新提议时间',
          'Proponer otra hora',
          'Đề xuất lịch mới',
        )
      : t(
          '배정 및 안내',
          'Assign & notify',
          '手配して連絡',
          '指派并通知',
          'Asignar y avisar',
          'Phân công và báo',
        )
    : t(
        '세입자에게 답장',
        'Reply to resident',
        '入居者に返信',
        '回复住户',
        'Responder al residente',
        'Trả lời cư dân',
      )
  return (
    <div>
      <details
        className="dispatchReply"
        onToggle={(ev) => {
          if (ev.currentTarget.open) setPosted(false)
        }}
      >
        <summary>{caption}</summary>
        <form
          className="wStack"
          onSubmit={(ev) => {
            ev.preventDefault()
            const container = ev.currentTarget.closest('details')
            save(
              'respond',
              {
                text,
                clarify: !bid && prompt !== 'received',
                bid: bid?.id,
                date: bid && date ? date : undefined,
                time: bid && time ? time : undefined,
              },
              () => {
                if (container) container.open = false
                setEdits({})
                setPosted(true)
              },
            )
          }}
        >
          {bid ? (
            <>
              <label>
                {t(
                  '현지 방문 날짜',
                  'Local visit date',
                  '現地の訪問日',
                  '当地上门日期',
                  'Fecha local de visita',
                  'Ngày đến theo giờ địa phương',
                )}
                <input type="date" required value={date} onChange={(ev) => setDate(ev.target.value)} />
              </label>
              <VisitTime time={time} setTime={setTime} />
            </>
          ) : (
            <div className="dispatchChoices">
              {(Object.keys(prompts) as Prompt[]).map((p) => (
                <button type="button" key={p} aria-pressed={p === prompt} onClick={() => setPrompt(p)}>
                  {t(...prompts[p])}
                </button>
              ))}
            </div>
          )}
          <label>
            {t(
              '답장 언어',
              'Reply language',
              '返信の言語',
              '回复语言',
              'Idioma de respuesta',
              'Ngôn ngữ phản hồi',
            )}
            <select value={target} onChange={(e) => setTarget(e.target.value as Lang)}>
              {langs.map((id) => (
                <option key={id} value={id} lang={tag(id)}>
                  {names[id]}
                </option>
              ))}
            </select>
          </label>
          <textarea
            aria-label={caption}
            lang={tag(target)}
            rows={4}
            maxLength={400}
            required
            value={text}
            onChange={(e) => setEdits({ ...edits, [key]: e.target.value })}
          />
          {text !== auto && (
            <button type="button" className="link" onClick={() => setEdits({ ...edits, [key]: auto })}>
              {t(
                '자동 초안 복원',
                'Restore draft',
                '下書きに戻す',
                '恢复草稿',
                'Restaurar borrador',
                'Khôi phục bản nháp',
              )}
            </button>
          )}
          <small>
            {t(
              '방로그 안에서 입주자와 관리 담당자에게만 보입니다.',
              'In-app only. Only the resident and management can see this reply.',
              'アプリ内で入居者と管理側だけが閲覧できます。',
              '仅限应用内住户和管理方查看。',
              'Solo visible para el residente y la administración en la aplicación.',
              'Chỉ cư dân và bên quản lý xem được trên ứng dụng.',
            )}
          </small>
          <button className="btn" type="submit" disabled={busy || !text.trim() || text.length > 400}>
            <Send size={16} />
            {bid && !assigned ? caption : l.send}
          </button>
        </form>
      </details>
      {posted && (
        <small role="status">
          {t(
            '작업실에 답장을 보냈어요.',
            'Reply posted in this room.',
            '返信しました。',
            '已回复。',
            'Respuesta enviada.',
            'Đã gửi phản hồi.',
          )}
        </small>
      )}
    </div>
  )
}
export function Priority({ ticket: w, save, busy }: Controls & { ticket: Ticket }) {
  const { t } = useLocale()
  if (w.status === 'closed') return null
  const options = {
    urgent: t('긴급', 'Urgent', '緊急', '紧急', 'Urgente', 'Khẩn'),
    check: t('확인 필요', 'Needs review', '要確認', '待核实', 'Revisar', 'Cần kiểm tra'),
    routine: t('일반', 'Routine', '通常', '普通', 'Normal', 'Thông thường'),
  }
  return (
    <div className="reviewPriority">
      <small>
        {w.priorityReviewed ? (
          <>
            <Check size={15} />
            {t(
              '우선순위 확인 완료',
              'Priority reviewed',
              '確認済み',
              '优先级已确认',
              'Prioridad revisada',
              'Đã kiểm tra',
            )}
          </>
        ) : (
          t(
            '우선순위 확인',
            'Review priority',
            '優先度を確認',
            '确认优先级',
            'Confirmar prioridad',
            'Xác nhận mức độ',
          )
        )}
      </small>
      <div className="dispatchChoices">
        {(Object.keys(options) as (keyof typeof options)[]).map((p) => (
          <button
            type="button"
            key={p}
            disabled={busy || (w.priorityReviewed && w.priority === p)}
            aria-pressed={(w.priority ?? 'check') === p}
            onClick={() => save('priority', p)}
          >
            {options[p]}
          </button>
        ))}
      </div>
    </div>
  )
}
