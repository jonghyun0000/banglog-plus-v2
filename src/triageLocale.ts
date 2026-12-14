import type { Lang } from './locale'
import { areaIds, patternIds, type Advice, type Diagnosis, type Topic } from './diagnosis'
import { adviceText, type Phrases } from './triageAdvice'
import { emergencyText } from './triageSafety'
import { retakeText, seen, surfaces } from './triagePhotos'
export { urgentText, guessIssue } from './triageSignals'

const index = { en: 0, ja: 1, zh: 2, es: 3, vi: 4 } as const
const areaText: Phrases = [
  'Entrance|Living room|Room|Bedroom|Kitchen|Sink|Bathroom|Toilet|Balcony|Window|Ceiling|Laundry room|Hallway|Whole building',
  '玄関|リビング|部屋|寝室|キッチン|流し台|浴室|トイレ|ベランダ|窓辺|天井|洗濯室|廊下|建物全体',
  '玄关|客厅|房间|卧室|厨房|水槽|浴室|卫生间|阳台|窗边|天花板|洗衣间|走廊|整栋楼',
  'Entrada|Sala|Habitación|Dormitorio|Cocina|Fregadero|Baño|Aseo|Balcón|Ventana|Techo|Lavadero|Pasillo|Edificio entero',
  'Lối vào|Phòng khách|Phòng|Phòng ngủ|Bếp|Bồn rửa|Phòng tắm|Nhà vệ sinh|Ban công|Cửa sổ|Trần nhà|Phòng giặt|Hành lang|Cả tòa nhà',
]
const patternText: Phrases = [
  'At night|In the morning|When it rains|During water use|While running|Recurring|Sudden onset',
  '夜間|朝|雨天時|水を使う時|運転中|繰り返し|突然発生',
  '夜间|早晨|下雨时|用水时|运行中|反复出现|突然出现',
  'De noche|Por la mañana|Cuando llueve|Al usar agua|En funcionamiento|Recurrente|De repente',
  'Ban đêm|Buổi sáng|Khi mưa|Khi dùng nước|Khi vận hành|Lặp lại|Đột ngột',
]
function noNumbers(value: string) {
  return value.replace(/119/g, '현지 긴급 구조기관').replace(/112/g, '현지 경찰')
}
type NonKorean = Exclude<Lang, 'ko'>
const byKind: Record<Diagnosis['kind'], Topic> = {
  wallpaper: 'wallpaper',
  floor: 'floor',
  tile: 'tile',
  silicone: 'silicone',
  moisture: 'moisture',
  leak: 'leak',
  drain: 'drain',
  heating: 'heating',
  electric: 'electric',
  fixture: 'fixture',
  window: 'window',
  pest: 'pest',
  unknown: 'other_home',
}
function legacyTopic(a: Advice): Topic {
  const named: [RegExp, Topic][] = [
    [/발걸음|충격 소음/, 'impact_noise'],
    [/기계음|진동/, 'machine_noise'],
    [/소음/, 'noise'],
    [/하수구 냄새/, 'drain_odor'],
    [/악취/, 'odor'],
    [/잠금|도어록/, 'door_lock'],
    [/경첩/, 'door'],
    [/세탁기/, 'washer'],
    [/냉장고/, 'fridge'],
    [/방충망/, 'screen'],
    [/냉방/, 'cooling'],
    [/변기/, 'toilet'],
    [/수압|급수/, 'supply'],
    [/통신|인터넷/, 'internet'],
  ]
  return named.find(([pattern]) => pattern.test(a.title))?.[1] ?? byKind[a.kind] ?? 'other_home'
}
function urgentWords(data: Diagnosis | Advice, lang: NonKorean) {
  const signal = data.emergency ?? (data.hazard === 'unstable' ? 'falling' : data.hazard)
  const id =
    signal && Object.hasOwn(emergencyText, signal)
      ? (signal as keyof typeof emergencyText)
      : data.kind === 'electric'
        ? 'electrical'
        : 'trade' in data && data.trade === '112'
          ? 'intrusion'
          : /가스|화재|연기/.test(data.title + data.observation)
            ? 'gas_smoke'
            : 'unknown'
  const [title, trade, question, first, second, third] = emergencyText[id][index[lang]].split('|')
  const observation = [
    'There may be immediate danger. Get to safety before any inspection or repair.',
    '危険な状態の可能性があります。点検や修理の前に安全を確保してください。',
    '可能存在紧急危险，请先确保安全，再考虑检查或维修。',
    'Puede haber peligro inmediato. Ponte a salvo antes de cualquier revisión o reparación.',
    'Có thể có nguy hiểm tức thời. Hãy đến nơi an toàn trước khi kiểm tra hoặc sửa chữa.',
  ][index[lang]]
  return { title, trade, question, observation, first, second, third }
}

// Rebuild only the bounded location and timing labels. Never copy a private note into a draft.
export function reportedDetails(a: Advice | undefined, lang: Lang) {
  const ai = areaIds.indexOf(a?.area ?? '미상')
  const pi = patternIds.indexOf(a?.pattern ?? '미상')
  return {
    area:
      ai < 0 || ai === areaIds.length - 1
        ? ''
        : lang === 'ko'
          ? areaIds[ai]
          : areaText[index[lang]].split('|')[ai],
    pattern:
      pi < 0 || pi === patternIds.length - 1
        ? ''
        : lang === 'ko'
          ? patternIds[pi]
          : patternText[index[lang]].split('|')[pi],
  }
}

export function localizeAdvice(a: Advice, lang: Lang): Advice {
  if (lang === 'ko')
    return {
      ...a,
      title: noNumbers(a.title),
      observation: noNumbers(a.observation),
      question: noNumbers(a.question),
      trade: noNumbers(a.trade),
      steps: [noNumbers(a.steps[0]), noNumbers(a.steps[1]), noNumbers(a.steps[2])],
    }
  if (a.urgent) {
    const { title, trade, question, observation, first, second, third } = urgentWords(a, lang)
    return { ...a, title, trade, question, observation, steps: [first, second, third] }
  }
  const i = index[lang]
  const topic = a.topic && Object.hasOwn(adviceText, a.topic) ? (a.topic as Topic) : legacyTopic(a)
  const [title, trade, question, first, second] = adviceText[topic][i].split('|')
  if (topic === 'deposit') {
    const observation = [
      'Check the reasons and amounts for each deduction against your records.',
      '敷金から引かれる費用の理由と金額を手元の記録と照らし合わせましょう。',
      '对照手里的记录，核实每项押金扣款的理由和金额。',
      'Comprueba el motivo y el importe de cada descuento con tus documentos.',
      'Đối chiếu lý do và số tiền của từng khoản khấu trừ với hồ sơ của bạn.',
    ][i]
    const contact = [
      'Ask your landlord in writing for an itemized list of charges, reasons and estimates or receipts.',
      '大家さんに各項目の理由と金額、見積書や領収書を書面で求めましょう。',
      '书面向房东索要每项扣款的理由、金额和报价单或收据。',
      'Pide por escrito al arrendador el motivo y el importe de cada descuento y los presupuestos o recibos.',
      'Đề nghị chủ nhà cung cấp bằng văn bản lý do, số tiền từng khoản và báo giá hoặc hóa đơn.',
    ][i]
    return { ...a, title, trade, observation, question, steps: [first, second, contact] }
  }
  const { area, pattern } = reportedDetails(a, lang)
  const description = [
    'Your description helps narrow down the issue. An on-site inspection can help confirm the cause.',
    'ご説明の症状をもとに整理しました。原因は現場での確認が必要です。',
    '根据您描述的症状整理。具体原因需现场确认。',
    'Orientación basada en tus síntomas. La causa requiere una revisión en el lugar.',
    'Hướng dẫn dựa trên mô tả của bạn. Cần kiểm tra tại chỗ để xác định nguyên nhân.',
  ][i]
  const contact = [
    topic === 'internet'
      ? 'Share your notes with your internet provider and ask about outages in your area.'
      : ['impact_noise', 'noise', 'other_home'].includes(topic)
        ? 'Send your notes to your property manager and ask when to expect an update.'
        : 'Share your notes with your property manager or a repair professional and ask what they need before a visit.',
    trade + 'に記録を伝え、訪問前に必要な確認事項を聞きましょう。',
    '把记录交给' + trade + '，询问上门前需要确认哪些事项。',
    'Comparte tus notas con el servicio indicado y pregunta qué necesitan antes de la visita.',
    'Gửi ghi chú cho bên phụ trách và hỏi cần xác nhận gì trước khi đến kiểm tra.',
  ][i]
  return {
    ...a,
    title,
    trade,
    observation: [area, pattern, description].filter(Boolean).join(' · '),
    question,
    steps: [first, second, contact],
  }
}

function legacySign(d: Diagnosis): Diagnosis['sign'] {
  if (d.sign) return d.sign
  if (d.condition !== 'clear') return undefined
  if (d.kind === 'wallpaper')
    return /들|뜬|벗겨/.test(d.title)
      ? 'wallpaper_lift'
      : /찢|뜯/.test(d.title)
        ? 'wallpaper_tear'
        : undefined
  if (d.kind === 'floor')
    return /찍|패|눌/.test(d.title) ? 'floor_dent' : /긁|기스/.test(d.title) ? 'floor_scratch' : undefined
  if (d.kind === 'tile')
    return /깨짐|깨져|파손/.test(d.title) ? 'tile_chip' : /금|갈라/.test(d.title) ? 'tile_crack' : undefined
  if (d.kind === 'silicone')
    return /틈|벌어/.test(d.title) ? 'silicone_gap' : /갈라/.test(d.title) ? 'silicone_crack' : undefined
}
export function localizeDiagnosis(d: Diagnosis, lang: Lang): Diagnosis {
  if (lang === 'ko')
    return {
      ...d,
      title: noNumbers(d.title),
      observation: noNumbers(d.observation),
      reason: noNumbers(d.reason),
      followUp: noNumbers(d.followUp),
    }
  const i = index[lang]
  const t = (...words: Phrases) => words[i]
  if (d.urgent) {
    const { title, observation, first, second, third } = urgentWords(d, lang)
    return { ...d, title, observation, reason: first, followUp: second + ' ' + third }
  }
  if (d.condition === 'retake') {
    return {
      ...d,
      title: t(
        'Please take another photo',
        'もう一度撮影してください',
        '请重新拍照',
        'Toma otra foto',
        'Vui lòng chụp lại',
      ),
      observation: (retakeText[d.quality ?? 'uncertain'] ?? retakeText.uncertain)[i],
      reason: t(
        'A clearer view helps identify the damage before comparing repairs.',
        '修理方法を比べるには、傷みの場所と種類の確認が必要です。',
        '需要先确认损坏位置和类型，再比较维修办法。',
        'Hace falta identificar el daño antes de comparar reparaciones.',
        'Cần xác định vị trí và loại hư hỏng trước khi so sánh cách sửa.',
      ),
      followUp: t(
        'If safe, take a well-lit front view and a close-up of the same spot.',
        '安全な場合のみ、明るい場所で正面から同じ箇所の全体とアップを撮ってください。',
        '仅在安全时，在光线充足处正对同一位置拍全景和近照。',
        'Si es seguro, toma una vista frontal bien iluminada y un detalle del mismo lugar.',
        'Nếu an toàn, chụp thẳng mặt ở nơi đủ sáng, gồm ảnh tổng thể và cận cảnh cùng vị trí.',
      ),
    }
  }
  const sign = legacySign(d)
  if (d.condition === 'clear' && sign && Object.hasOwn(surfaces, sign)) {
    const [title, observation, followUp] = surfaces[sign as keyof typeof surfaces][i].split('|')
    const reason = t(
      'The photo shows surface detail. Confirm the actual size and depth in person.',
      '写真で分かるのは表面の状態です。実際の大きさと深さは現場で確認してください。',
      '照片只能显示表面情况，实际尺寸和深度需现场确认。',
      'La foto muestra la superficie. Confirma las medidas y la profundidad en persona.',
      'Ảnh chỉ cho thấy bề mặt. Cần xác nhận kích thước và độ sâu thực tế tại chỗ.',
    )
    return { ...d, title, observation, reason, followUp }
  }
  const [subject, , question, first] = adviceText[byKind[d.kind] ?? 'other_home'][i].split('|')
  const title =
    d.kind === 'unknown'
      ? t(
          'An inspection is needed',
          '現場での点検が必要です',
          '需要现场检查',
          'Hace falta una inspección',
          'Cần kiểm tra tại chỗ',
        )
      : subject
  const observationKey = d.hazard === 'dark_spots' ? 'dark_spots' : d.kind === 'moisture' ? 'moisture' : sign
  const observation =
    observationKey &&
    Object.hasOwn(seen, observationKey) &&
    (!d.quality || d.quality === 'clear' || d.kind === 'moisture')
      ? seen[observationKey as keyof typeof seen][i]
      : t(
          'The exact condition cannot be confirmed from the available information.',
          '現在の情報だけでは詳しい状態を確認できません。',
          '根据现有信息无法确认具体情况。',
          'No se puede confirmar el estado exacto con la información disponible.',
          'Chưa thể xác nhận tình trạng chính xác từ thông tin hiện có.',
        )
  const reason =
    d.kind === 'leak'
      ? t(
          'A photograph cannot establish where the water originated or why.',
          '水の発生源や原因は写真だけでは分かりません。',
          '仅凭照片无法确定水的来源或原因。',
          'Una foto no permite saber de dónde viene el agua ni por qué.',
          'Không thể xác định nguồn nước hay nguyên nhân chỉ bằng ảnh.',
        )
      : t(
          'An on-site check is needed before confirming the cause or repair scope.',
          '原因や修理範囲を確かめるには現場での点検が必要です。',
          '确定原因和维修范围前需要现场检查。',
          'Hace falta una revisión presencial para confirmar la causa y el alcance de la reparación.',
          'Cần kiểm tra tại chỗ để xác định nguyên nhân và phạm vi sửa chữa.',
        )
  return { ...d, title, observation, reason, followUp: first + ' ' + question }
}
