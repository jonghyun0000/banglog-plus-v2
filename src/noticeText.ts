import { reportedDetails } from './triageLocale'
import { type Lang, translator } from './locale'
import { causesFor, residentIssue, type Recipient } from './residentPlan'
import { commonRooms, roomName } from './roomNames'
import type { Entry } from './state'

// These are requests to check a possible cause, never claims about fault.
function checkCause(cause: Entry['repairCause'], lang: Lang) {
  const t = translator(lang)
  switch (cause) {
    case 'wear':
      return t(
        '기존 상태와 비교해 자연스럽게 낡은 부분인지도 확인해 주세요.',
        'Could you compare it with the earlier condition and check for normal wear?',
        '以前の状態と比べ、自然な劣化かどうかもご確認ください。',
        '请对照之前的情况，看看是否属于正常损耗。',
        '¿Pueden comparar el estado anterior y comprobar si es desgaste normal?',
        'Xin so sánh với tình trạng trước đây để xem có phải hao mòn tự nhiên không.',
      )
    case 'accident':
      return t(
        '기존 손상과 새로 생긴 부분을 나눠서 견적을 부탁드립니다.',
        'Please separate any previous damage from new damage in the estimate.',
        '以前からの傷みと新しい傷みを分けてお見積もりください。',
        '请将原有损坏和新增损坏分开估价。',
        'Por favor, separen los daños anteriores de los nuevos en el presupuesto.',
        'Xin tách riêng chi phí cho hư hỏng cũ và mới khi báo giá.',
      )
    case 'shared':
      return t(
        '관련 공용 시설의 점검 이력도 확인해 주세요.',
        'Please also check the maintenance records for the shared facilities involved.',
        '関連する共用設備の点検履歴もご確認ください。',
        '请一并查看相关公共设施的检修记录。',
        'Revisen también el historial de mantenimiento de las instalaciones comunes relacionadas.',
        'Xin kiểm tra cả lịch sử bảo trì của các thiết bị dùng chung liên quan.',
      )
    case 'neighbor':
      return t(
        '다른 세대도 점검해야 한다면 관리실을 통해 일정을 조율해 주세요.',
        'If another unit needs checking, please coordinate access through building management.',
        '他の住戸の点検が必要な場合は管理会社を通して日程をご調整ください。',
        '如需检查其他住户的房屋，请通过物业协调时间。',
        'Si hay que revisar otra vivienda, coordinen la visita con la administración.',
        'Nếu cần kiểm tra căn hộ khác, xin nhờ ban quản lý sắp xếp lịch.',
      )
    case 'defect':
      return t(
        '시공 내역과 하자보수 접수 가능 여부를 확인해 주세요.',
        'Please check the work records and whether a warranty repair is possible.',
        '施工記録と保証修理の対象になるかをご確認ください。',
        '请查看施工记录，确认是否可申请保修。',
        'Revisen el historial de la obra y si la reparación puede entrar en garantía.',
        'Xin kiểm tra hồ sơ thi công và xem có thể yêu cầu bảo hành không.',
      )
    default:
      return ''
  }
}

export function noticeText(
  e: Entry,
  lang: Lang,
  to: Exclude<Recipient, 'provider'>,
  symptoms: (string | undefined)[],
) {
  const t = translator(lang)
  const issue = residentIssue(e)
  const office = to === 'office'
  const greeting = office
    ? t(
        '안녕하세요. 관리실에 문의드립니다.',
        issue === 'leak'
          ? 'Hi, I’m reporting a possible leak.'
          : 'Hello, I’d like to report an issue to building management.',
        '管理ご担当者様、お世話になっております。',
        '物业您好，有件事想向您反映。',
        'Hola, quisiera comunicar una incidencia a la administración.',
        'Chào ban quản lý, tôi có việc cần báo.',
      )
    : t(
        '안녕하세요. 집 상태와 관련해 연락드립니다.',
        'Hello, I’d like to discuss an issue with the property.',
        '大家さん、お世話になっております。住まいの件でご相談です。',
        '房东您好，想和您商量一下房子的情况。',
        'Hola, quería consultarle un asunto de la vivienda.',
        'Chào anh chị chủ nhà, tôi muốn trao đổi về căn nhà.',
      )
  const room = roomName(e.room, lang)
  // Custom room names can contain a unit number, an address or someone's name.
  const { area, pattern } = reportedDetails(e.advice, lang)
  const place = commonRooms(lang).includes(room) ? room : area
  const [subject, condition, follow] = symptoms
  const details = [place, subject, condition, pattern].filter(Boolean).join(' · ')

  if (issue === 'deposit') {
    const request = office
      ? t(
          '보증금 정산에 필요한 입주·퇴거 점검 기록과 사진을 받을 수 있을까요? 수리 이력이 있다면 작업 내역과 비용 확인 방법도 알려 주세요.',
          'Could you share the move-in and move-out inspection records and photos for my deposit review? Please let me know how to obtain any repair records and costs.',
          '敷金精算のため、入退去時の点検記録と写真をいただけますか。修理歴があれば内容と費用の確認方法も教えてください。',
          '为核对押金结算，能否提供入住、退房检查记录及照片？如有维修，请告知如何查询项目及费用。',
          'Para revisar la fianza, ¿pueden enviarme las actas y fotos de entrada y salida? ¿Cómo puedo consultar las reparaciones y su coste?',
          'Để đối chiếu tiền cọc, xin cho tôi biên bản kiểm tra và ảnh khi nhận và trả nhà. Nếu đã sửa chữa, xin cho biết cách xem nội dung và chi phí.',
        )
      : t(
          '보증금에서 수리비를 공제하신다면 항목별 금액과 산정 근거, 입주·퇴거 당시 사진, 견적서나 영수증을 보내 주실 수 있을까요? 나머지 보증금 반환 일정도 알려 주세요.',
          'If you plan to deduct repairs from my security deposit, could you send the amount and basis for each deduction, move-in and move-out photos, and estimates or receipts? When can I expect the balance?',
          '敷金から修理費を差し引く場合は、項目ごとの金額と算出根拠、入退去時の写真、見積書か領収書をいただけますか。残額の返金予定日も教えてください。',
          '如需从押金扣除维修费，请提供各项扣款金额及依据、入住和退房时的照片、报价单或收据，并告知剩余押金的退还时间。',
          'Si se descuentan reparaciones de la fianza, ¿podría enviarme el importe y motivo de cada descuento, fotos de entrada y salida y presupuestos o recibos? ¿Cuándo se devolverá el saldo?',
          'Nếu trừ phí sửa chữa vào tiền cọc, xin gửi số tiền và căn cứ từng khoản, ảnh lúc nhận và trả nhà, báo giá hoặc hóa đơn. Khi nào tôi có thể nhận lại số dư?',
        )
    const item = /벽지|도배|wallpaper|壁紙|墙纸|papel (?:de pared|pintado|tapiz)|giấy dán tường/iu.test(
      e.note,
    )
      ? t(
          '벽지 비용 문의',
          'Wallpaper charges',
          '壁紙の費用について',
          '墙纸费用',
          'Coste del papel pintado',
          'Chi phí giấy dán tường',
        )
      : ''
    const reference = e.kind === 'unknown' ? [place, item].filter(Boolean).join(' · ') : details
    return [greeting, reference, request].filter(Boolean).join('\n')
  }

  if (issue === 'noise') {
    const request = office
      ? t(
          '소음으로 불편을 겪고 있어요. 발생 장소를 확인하고 중재해 주실 수 있을까요? 접수 번호와 필요한 기록을 문자로 알려 주세요.',
          'The noise is disruptive. Could you help identify the source and mediate? Please send a reference number and let me know what to document.',
          '騒音に困っています。発生源の確認と仲介をお願いできますか。受付番号と必要な記録をメッセージで教えてください。',
          '噪声影响生活，能否帮忙查明来源并协调？请发来受理编号，并说明需要哪些记录。',
          'El ruido causa molestias. ¿Pueden localizar el origen y mediar? Envíenme el número de incidencia y qué datos debo registrar.',
          'Tiếng ồn ảnh hưởng đến sinh hoạt. Xin giúp xác định nguồn và hòa giải. Vui lòng nhắn mã tiếp nhận và những gì tôi cần ghi lại.',
        )
      : t(
          '집에서 소음이 들려 불편합니다. 설비에서 나는 소리인지 확인할 수 있게 관리실과 점검 일정을 잡아 주실 수 있을까요?',
          'Noise in the home is disruptive. Could you arrange a check with management to see if it comes from building equipment?',
          '室内で騒音に困っています。設備からの音かどうか、管理会社と点検日程を調整していただけますか。',
          '家中有噪声影响生活。能否和物业安排检查，看看是否来自楼内设备？',
          'Hay ruido molesto en la vivienda. ¿Podría coordinar una revisión con la administración para ver si viene de los equipos del edificio?',
          'Tiếng ồn trong nhà ảnh hưởng đến sinh hoạt. Anh chị có thể hẹn ban quản lý kiểm tra xem tiếng ồn có phát ra từ thiết bị của tòa nhà không?',
        )
    return [greeting, e.advice ? details : place, request].filter(Boolean).join('\n')
  }

  const prompt =
    issue === 'leak' && e.kind === 'leak' && e.answer === 1
      ? t(
          '피해가 번지지 않도록 바로 점검을 부탁드립니다.',
          'Can you send someone to check it right away?',
          '被害の拡大を防ぐため、至急点検をお願いします。',
          '为避免损失扩大，请尽快安排检查。',
          'Les agradecería una revisión urgente para evitar más daños.',
          'Xin sắp xếp kiểm tra ngay để hạn chế thiệt hại thêm.',
        )
      : ''
  const action = {
    leak: office
      ? t(
          '세대 내부와 공용 배관, 외벽 중 어디에서 새는지 확인하고, 누수 지점과 공용·전용 여부를 점검서에 적어 주세요.',
          'Please note where the water is coming from and whether the source is shared or specific to my unit.',
          '住戸内・共用配管・外壁を調べ、漏水箇所と共用・専有の区分を点検報告書にご記載ください。',
          '请排查户内、公共管道和外墙，并在报告中注明漏水位置和共用或专用范围。',
          'Indiquen en el informe si el agua viene de la vivienda, las tuberías comunes o la fachada y si la parte afectada es común o privada.',
          'Xin kiểm tra trong căn hộ, ống chung và tường ngoài. Vui lòng ghi điểm rò và phần dùng chung hay riêng vào biên bản.',
        )
      : t(
          '물이 어디서 들어오는지 먼저 점검하고 원인 수리와 마감 복구를 나눠 진행할 수 있을까요?',
          'Could you have someone find and fix the leak before repairing the damaged surfaces?',
          'まず水の浸入経路を調べ、原因箇所の修理と内装復旧を分けて進めていただけますか。',
          '能否先查明渗水来源，再将源头维修和表面修复分开处理？',
          '¿Podría localizar primero el origen del agua y separar su reparación de la restauración de los acabados?',
          'Xin kiểm tra nguồn nước thấm trước và tách việc xử lý nguyên nhân khỏi việc phục hồi bề mặt.',
        ),
    drain: t(
      '세대 내부와 공용 배관 중 어느 구간에 문제가 있는지, 막힘이 있다면 원인과 제거한 물질도 점검서에 남겨 주세요.',
      'Please document whether the drain problem is private or shared and what caused any blockage, including any material removed.',
      '排水不良が住戸内か共用管か、詰まりがあれば原因と除去物も点検記録に残してください。',
      '请记录排水问题在户内还是公共管道，如有堵塞也请写明原因及清除物。',
      'Indiquen si la avería es privada o común, así como el motivo de cualquier atasco y el material retirado.',
      'Xin ghi rõ sự cố ở căn hộ hay ống chung. Nếu bị tắc, hãy ghi cả nguyên nhân và vật đã lấy ra.',
    ),
    mold: t(
      '표면을 덮기 전에 누수나 결로, 환기·단열 문제를 확인해 주세요.',
      'Before covering the area, please check for leaks, condensation, ventilation and insulation problems.',
      '表面を覆う前に水漏れや結露、換気・断熱の状態をご確認ください。',
      '请在覆盖表面前排查渗漏、结露、通风和保温问题。',
      'Antes de cubrir la zona, revisen posibles fugas, condensación, ventilación y aislamiento.',
      'Trước khi che phủ bề mặt, xin kiểm tra rò rỉ, đọng sương, thông gió và cách nhiệt.',
    ),
    finish: t(
      '손상된 부분만 보수할 수 있는지 확인해 주세요.',
      'Could you check whether a repair to just the damaged area would be enough?',
      '傷んだ部分だけで補修できるかご確認ください。',
      '请看看是否只需修复受损部分。',
      '¿Bastaría con reparar solo la zona dañada?',
      'Xin xem có thể chỉ sửa phần bị hỏng không.',
    ),
    defect: checkCause('defect', lang),
    other: '',
  }[issue]
  const close = office
    ? t(
        '접수 후 점검 일정과 확인된 원인을 문자로 알려 주세요. 비용이 든다면 작업 전에 얼마인지, 누가 부담할지 먼저 상의해 주세요.',
        issue === 'leak'
          ? 'Please text me when to expect maintenance and what they find. Can we confirm the cost and who will pay before work starts?'
          : 'Please confirm the report, inspection time and findings by text. Before any paid work, let’s discuss the estimate and who would pay.',
        '受付後、点検日時と確認できた原因をメッセージでお知らせください。有料作業の前に概算と費用負担をご相談ください。',
        '请受理后发短信告知检查时间和查明的原因。收费作业前，请与我商量预计费用及由谁承担。',
        'Confirmen por mensaje el registro del aviso, la fecha de revisión y los resultados. Antes de cualquier trabajo de pago, acordemos cuánto costaría y quién pagaría.',
        'Sau khi tiếp nhận, xin nhắn lịch kiểm tra và nguyên nhân tìm được. Trước khi làm việc có tính phí, xin trao đổi về chi phí dự kiến và bên chi trả.',
      )
    : t(
        '점검 가능한 날짜와 확인된 원인을 문자로 알려 주세요. 수리 전 예상 비용과 누가 부담할지 먼저 상의하고 싶습니다.',
        'Could you arrange an inspection and text me the date and findings? I’d like to discuss the estimate and who would pay before repairs begin.',
        '点検の手配と、日時・確認できた原因のご連絡をお願いします。修理前に見積額と費用負担についてご相談したいです。',
        '请安排检查，短信告知时间和查明的原因。我想在维修前先商量预计费用及由谁承担。',
        '¿Podría concertar una revisión y enviarme por mensaje la fecha y la causa identificada? Antes de reparar, quisiera acordar el presupuesto y quién pagaría.',
        'Xin sắp xếp kiểm tra và nhắn cho tôi lịch hẹn cùng nguyên nhân tìm được. Trước khi sửa, tôi muốn trao đổi về chi phí dự kiến và bên chi trả.',
      )
  const cause = e.repairCause
  const request =
    cause && causesFor(issue).includes(cause) && !(issue === 'defect' && cause === 'defect')
      ? checkCause(cause, lang)
      : ''
  if (
    lang === 'en' &&
    issue === 'leak' &&
    e.kind === 'leak' &&
    !e.advice &&
    condition &&
    (e.answer === 0 || e.answer === 1)
  ) {
    // Only preset rooms are eligible. Never interpolate a private note or a custom address.
    const location = place ? ' in the ' + place.toLowerCase() : ''
    const leak = e.diagnosis?.sign === 'ceiling_water_mark' ? 'ceiling leak' : 'leak'
    const opening = `Hi, I’m reporting a possible ${leak}${location}. ${condition}.`
    return [opening, prompt, follow, action, request, close].filter(Boolean).join('\n')
  }
  return [greeting, details, prompt, follow, action, request, close].filter(Boolean).join('\n')
}
