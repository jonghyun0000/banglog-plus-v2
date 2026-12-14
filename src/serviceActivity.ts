import { tag, translator, type Lang, type Words } from './locale'
import type { Ticket } from './workModel'

export const prompts = {
  received: ['접수 확인', 'Acknowledge', '受付確認', '确认收到', 'Confirmar recepción', 'Xác nhận đã nhận'],
  access: ['출입 방법', 'Access', '入室方法', '入户方式', 'Acceso', 'Cách vào nhà'],
  timing: ['시작 시각', 'Start time', '発生時刻', '发生时间', 'Hora de inicio', 'Thời điểm'],
  spread: ['피해 범위', 'Other rooms', '他の部屋', '其他房间', 'Otras habitaciones', 'Phòng khác'],
} satisfies Record<string, Words>
export type Prompt = keyof typeof prompts
export function dateLabel(date: string, time: string | undefined, lang: Lang) {
  const when = new Date(date + 'T' + (time || '00:00') + ':00Z')
  return new Intl.DateTimeFormat(tag(lang), {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...(time ? ({ hour: 'numeric', minute: '2-digit' } as const) : {}),
    timeZone: 'UTC',
  }).format(when)
}

export function draftReply(
  lang: Lang,
  prompt: Prompt,
  urgent: boolean,
  slot?: { date: string; time?: string; name: string },
) {
  const t = translator(lang)
  if (slot) {
    const date = dateLabel(slot.date, slot.time, lang)
    const team = slot.name
    return t(
      team +
        '에 수리를 배정했습니다. ' +
        date +
        '에 방문을 제안드려요. 현지 시간 기준으로 가능한지 확인해 주세요.',
      'We’ve assigned ' +
        team +
        '. Would ' +
        date +
        ' work for a visit? Please confirm or request a change. Times are local to the property.',
      team + 'に依頼しました。' + date + '（物件の現地時間）に訪問できますか。確認または変更をお願いします。',
      '已安排 ' + team + '。建议于 ' + date + '（房屋所在地时间）上门，请确认或申请改期。',
      'Asignamos a ' +
        team +
        '. ¿Le viene bien una visita el ' +
        date +
        '? Confirme o solicite un cambio. Se usa la hora local de la vivienda.',
      'Đã phân công ' +
        team +
        '. Bạn có thể đón thợ vào ' +
        date +
        ' (giờ tại căn hộ) không? Vui lòng xác nhận hoặc yêu cầu đổi lịch.',
    )
  }
  const opening = urgent
    ? t(
        '긴급 건으로 접수했습니다.',
        'We received your request and marked it urgent.',
        '緊急の依頼として受け付けました。',
        '已按紧急请求受理。',
        'Recibimos su solicitud y la marcamos como urgente.',
        'Đã ghi nhận yêu cầu khẩn cấp của bạn.',
      )
    : t(
        '요청을 접수했습니다.',
        'We received your maintenance request.',
        'ご依頼を受け付けました。',
        '已收到您的报修请求。',
        'Recibimos su solicitud de reparación.',
        'Chúng tôi đã nhận được yêu cầu sửa chữa.',
      )
  const next = {
    received: t(
      '일정이 정해지면 여기에서 알려드릴게요.',
      'We’ll post an update here when a visit is scheduled.',
      '訪問日時が決まり次第、こちらでお知らせします。',
      '确定上门时间后，我们会在此通知您。',
      'Le avisaremos aquí cuando tengamos una fecha de visita.',
      'Chúng tôi sẽ thông báo tại đây khi có lịch hẹn.',
    ),
    access: t(
      '방문 시 문을 열어줄 분이 계실까요? 출입 방법을 따로 조율할 수도 있어요.',
      'Will someone be home to let the technician in, or should we arrange access with you?',
      '訪問時にご在宅でしょうか。別途入室方法の相談も可能です。',
      '到访时有人开门吗？是否需要另行协调进入方式？',
      '¿Habrá alguien para abrirle al técnico o debemos coordinar el acceso?',
      'Sẽ có người ở nhà mở cửa cho thợ hay chúng tôi cần hẹn cách vào nhà?',
    ),
    timing: t(
      '언제부터 이 문제가 보였는지 알려주세요.',
      'About when did you first notice the issue?',
      'いつ頃この問題に気づきましたか。',
      '您大约是什么时候发现问题的？',
      '¿Cuándo notó el problema por primera vez?',
      'Bạn nhận thấy sự cố lần đầu vào khoảng lúc nào?',
    ),
    spread: t(
      '다른 방에서도 같은 증상을 보셨나요?',
      'Have you noticed the same issue in any other rooms?',
      '他の部屋にも同じ症状がありますか。',
      '其他房间也有类似问题吗？',
      '¿Ha notado el mismo problema en otras habitaciones?',
      'Bạn có thấy tình trạng tương tự ở phòng nào khác không?',
    ),
  }
  return opening + ' ' + next[prompt]
}

export function activityMetrics(rows: Ticket[]) {
  const eligible = rows.filter((w) => w.stats && !w.trial)
  const replies = eligible
    .flatMap((w) => {
      const at = w.firstReplyAt ?? w.messages.find((m) => m.role === 'manager' || m.role === 'admin')?.at
      return at && at >= w.created ? [(at - w.created) / 60000] : []
    })
    .sort((a, b) => a - b)
  const timed = eligible.filter(
    (w) =>
      w.status === 'closed' &&
      w.confirmed &&
      w.reviewed &&
      w.visit &&
      w.handlingMinutes !== undefined &&
      w.handlingMinutes > 0,
  )
  const middle = Math.floor(replies.length / 2)
  return {
    eligible: eligible.length,
    replies: replies.length,
    median: replies.length
      ? (replies[middle] + replies[Math.floor((replies.length - 1) / 2)]) / 2
      : undefined,
    clarified: eligible.filter((w) => w.clarificationCount).length,
    priorities: eligible.filter((w) => w.priorityReviewed).length,
    escalated: eligible.filter(
      (w) => w.priorityReviewed && w.initialPriority !== 'urgent' && w.priority === 'urgent',
    ).length,
    timed: timed.length,
    total: timed.reduce((sum, w) => sum + w.handlingMinutes!, 0),
  }
}
export function timeDifference(stats: ReturnType<typeof activityMetrics>, baseline: number) {
  if (!stats.timed || !Number.isFinite(baseline) || baseline <= 0 || baseline > 1440) return undefined
  return baseline * stats.timed - stats.total
}
