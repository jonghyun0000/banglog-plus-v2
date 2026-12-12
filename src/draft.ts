import { followQuestion } from './follow'
import { displayLength } from './units'
import { getTrade } from './guide'
import { guideFor } from './guideLocale'
import { type Lang, translator, tag } from './locale'
import type { Entry } from './state'
import { localizeAdvice, localizeDiagnosis } from './triageLocale'
import { copyFor } from './marketText'
import { wallpapers } from './pricing'

// Only confirmed fields enter outgoing drafts. Free text, contact data and photos stay out by default.
export function draft(
  e: Entry,
  lang: Lang,
  country: string,
  tailored: boolean,
  contactOnly: boolean,
  toManager = false,
) {
  const t = translator(lang),
    guide = guideFor(e.kind, lang)
  const issue = e.advice
    ? localizeAdvice(e.advice, lang).title
    : e.diagnosis
      ? localizeDiagnosis(e.diagnosis, lang).observation
      : guide.name
  const water = getTrade(e.kind, e.answer) === 'leak'
  const symptoms = [
    issue,
    e.answer >= 0 && !tailored ? guide.options[e.answer] : '',
    !tailored && e.follow !== undefined ? followQuestion(e, lang)?.selected : '',
  ]
  if (toManager && !contactOnly) {
    return [
      t(
        '안녕하세요. 집에 문제가 생겨 연락드립니다.',
        'Hello, I’m reporting a problem in my home.',
        'お世話になっております。住まいの不具合についてご連絡します。',
        '您好，家中出现以下问题。',
        'Hola, les escribo para avisar de un problema en mi vivienda.',
        'Xin chào, tôi muốn báo sự cố trong nhà.',
      ),
      ...symptoms,
      water
        ? t(
            '어디서 물이 새는지 먼저 확인해 주실 수 있을까요?',
            'Could you arrange a check for the source of the water first?',
            'まず水がどこから来ているか調べていただけますか。',
            '可以先安排检查水是从哪里渗进来的吗？',
            '¿Podrían revisar primero de dónde viene el agua?',
            'Anh chị có thể cho kiểm tra nguồn nước rò rỉ trước được không?',
          )
        : '',
      t(
        '점검 가능한 시간과 수리 절차를 알려 주세요. 비용이 들 경우 미리 상의 부탁드립니다.',
        'Please let me know when an inspection is possible and how repairs are arranged. Please discuss any costs with me in advance.',
        '点検可能な日時と修理の流れを教えてください。費用が発生する場合は事前にご相談ください。',
        '请告知可上门检查的时间和维修流程。如涉及费用，请事先与我沟通。',
        '¿Cuándo pueden hacer una revisión y cómo se tramita la reparación? Por favor, consulten conmigo cualquier gasto por adelantado.',
        'Xin cho biết thời gian kiểm tra và quy trình sửa chữa. Nếu có chi phí, xin trao đổi trước với tôi.',
      ),
    ]
      .filter(Boolean)
      .join('\n')
  }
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
          '방문 가능 시간과 출장비, 점검비, 자재비, 철거비를 구분한 견적을 부탁드립니다. 추가 비용이 생기는 조건도 알려 주세요.',
          'Please send available times and an itemized quote for travel, inspection, labor, materials and removal. When would extra charges apply?',
          '訪問可能な日時と、出張・点検・作業・材料・撤去の費用を分けた見積もりをお願いします。追加料金がかかる条件も教えてください。',
          '请提供可上门的时间，并列明上门、检查、人工、材料和拆除费用，以及可能加收费用的情况。',
          'Indiquen su disponibilidad y un presupuesto con desplazamiento, revisión, mano de obra, materiales y retirada por separado. ¿En qué casos habría cargos adicionales?',
          'Xin cho biết lịch hẹn và báo giá riêng chi phí đi lại, kiểm tra, nhân công, vật tư và tháo dỡ. Khi nào sẽ phát sinh phụ phí?',
        ),
  ]
    .filter(Boolean)
    .join('\n')
}
