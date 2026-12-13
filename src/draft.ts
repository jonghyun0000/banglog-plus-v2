import { followQuestion } from './follow'
import { displayLength } from './units'
import { getTrade } from './guide'
import { guideFor } from './guideLocale'
import { type Lang, translator, tag } from './locale'
import type { Entry } from './state'
import { localizeAdvice, localizeDiagnosis } from './triageLocale'
import { copyFor } from './marketText'
import { wallpapers } from './pricing'
import { noticeText } from './noticeText'
import type { Recipient } from './residentPlan'

// Keep the QR request and the on-screen draft on the same questionnaire.
export function isTailored(e: Entry) {
  return (
    !!e.advice &&
    (['하수구 냄새', '변기 작동 이상'].includes(e.advice.title) ||
      ['drain_odor', 'toilet', 'supply', 'cooling', 'deposit'].includes(e.advice.topic || '') ||
      ![
        'wallpaper',
        'leak',
        'drain',
        'heating',
        'electric',
        'moisture',
        'floor',
        'tile',
        'silicone',
      ].includes(e.kind))
  )
}

// Only confirmed fields enter outgoing drafts. Free text, contact data and photos stay out by default.
export function draft(
  e: Entry,
  lang: Lang,
  country: string,
  tailored: boolean,
  contactOnly: boolean,
  recipient: Recipient | boolean = false,
) {
  const t = translator(lang),
    guide = guideFor(e.kind, lang)
  // Legacy callers pass true for management, false for a service quote.
  const to = recipient === true ? 'office' : recipient === false ? 'provider' : recipient
  const issue = e.advice
    ? localizeAdvice(e.advice, lang).title
    : e.diagnosis && to === 'provider'
      ? localizeDiagnosis(e.diagnosis, lang).observation
      : guide.name
  const water = getTrade(e.kind, e.answer) === 'leak'
  const symptoms = [
    issue,
    e.answer >= 0 && !tailored ? guide.options[e.answer] : '',
    !tailored && e.follow !== undefined ? followQuestion(e, lang)?.selected : '',
  ]
  if (to !== 'provider') return noticeText(e, lang, to, symptoms)
  const paper =
    e.kind === 'wallpaper' && e.answer === 0 && (!e.diagnosis || e.diagnosis.condition === 'clear')
  const code = country === 'KR' && paper ? wallpapers.find((w) => w.id === e.selected)?.code : undefined
  const n = (v: number) => v.toLocaleString(tag(lang), { maximumFractionDigits: 3 })
  const { width, height, depth, damageCm } = e.size
  const imperial = country === 'US' && e.units !== 'metric'
  const feet = (x: number) => n(displayLength(x, 'm', true))
  const measured =
    e.measured &&
    (!e.measuredScope || e.measuredScope === e.scope) &&
    [width, height, depth, damageCm].every((v) => v > 0 && Number.isFinite(v))
  return [
    t(
      '안녕하세요. 아래 문제를 점검해 주실 수 있을까요?',
      'Hello, could you inspect the following issue in my home?',
      'こんにちは。次の症状について点検をお願いできますか。',
      '您好，可以帮我检查一下家中出现的以下问题吗？',
      'Hola, ¿podrían revisar el siguiente problema en mi vivienda?',
      'Xin chào, anh chị có thể kiểm tra vấn đề sau tại nhà tôi được không?',
    ),
    ...symptoms,
    water
      ? t(
          '물의 유입 원인을 먼저 확인하고, 원인 수리와 마감 복구를 구분해 주세요.',
          'Please check the source of moisture first. Quote separately for fixing the cause and restoring finishes.',
          '水分の原因を先に確認し、原因の修理と内装復旧の費用を分けてください。',
          '请先检查水分来源，并将源头维修和饰面恢复分开报价。',
          'Identifiquen primero el origen del agua y separen el coste de la reparación del de los acabados.',
          'Vui lòng kiểm tra nguồn nước trước và báo riêng phí xử lý nguyên nhân và phục hồi bề mặt.',
        )
      : '',
    paper
      ? [
          e.scope === 'patch'
            ? t(
                '찢어진 부분만 보수할 수 있을까요?',
                'Could you patch just the torn area?',
                '破れた部分だけ補修できますか？',
                '可以只修补破损的部分吗？',
                '¿Se podría reparar solo la parte rota?',
                'Có thể chỉ vá phần bị rách không?',
              )
            : copyFor(lang)(e.scope),
          code,
          t(
            '기존 벽지와 비슷한 자재를 찾고 있어요.',
            'Please suggest a match for the existing wallpaper.',
            '既存の壁紙に近い製品を希望します。',
            '希望使用与原墙纸相似的材料。',
            'Busco un papel similar al actual.',
            'Tôi muốn tìm giấy dán tương tự loại hiện có.',
          ),
        ]
          .filter(Boolean)
          .join(' · ')
      : '',
    paper && measured
      ? [
          e.measuredScope === 'patch'
            ? ''
            : t('벽', 'Wall', '壁', '墙面', 'Pared', 'Tường') +
              ' ' +
              (imperial ? feet(width) + ' × ' + feet(height) + ' ft' : n(width) + ' × ' + n(height) + ' m'),
          e.scope === 'room'
            ? t('방 깊이', 'Depth', '奥行き', '进深', 'Fondo', 'Chiều sâu') +
              ' ' +
              (imperial ? feet(depth) + ' ft' : n(depth) + ' m')
            : '',
          e.measuredScope && e.measuredScope !== 'patch'
            ? ''
            : t(
                '손상 길이',
                'Damage length',
                '損傷の長さ',
                '破损长度',
                'Longitud del daño',
                'Chiều dài vết rách',
              ) +
              ' ' +
              (imperial ? n(displayLength(damageCm, 'cm', true)) + ' in' : n(damageCm) + ' cm'),
        ]
          .filter(Boolean)
          .join(' · ')
      : '',
    contactOnly
      ? t(
          '접수 및 점검 절차를 알려 주세요.',
          'Please let me know how to report this and arrange an inspection.',
          '受付と点検の手順を教えてください。',
          '请告知报修及检查流程。',
          '¿Cómo puedo registrar el aviso y solicitar la revisión?',
          'Xin cho biết thủ tục báo sự cố và kiểm tra.',
        )
      : t(
          '방문 가능한 시간과 출장비, 점검비, 인건비, 자재비, 철거비를 나눠 알려 주세요. 점검 후 확인된 원인은 문자로 남겨 주시고 추가 비용은 작업 전 상의 부탁드립니다.',
          'Please send available times and an itemized quote for travel, inspection, labor, materials and removal. Please text me your findings and check with me before any extra charges.',
          '訪問可能な日時と、出張・点検・作業・材料・撤去の費用を分けた見積もりをお願いします。点検結果はメッセージでお知らせいただき、追加料金は作業前にご相談ください。',
          '请提供可上门的时间，并列明上门、检查、人工、材料和拆除费用。请用短信告知检查结果，额外收费请事先与我商量。',
          'Indiquen su disponibilidad y un presupuesto con desplazamiento, revisión, mano de obra, materiales y retirada por separado. Envíenme los resultados por mensaje y consulten conmigo antes de cualquier cargo extra.',
          'Xin cho biết lịch hẹn và báo giá riêng chi phí đi lại, kiểm tra, nhân công, vật tư và tháo dỡ. Vui lòng nhắn kết quả kiểm tra và trao đổi với tôi trước khi tính thêm phí.',
        ),
  ]
    .filter(Boolean)
    .join('\n')
}
