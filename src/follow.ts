import { getTrade } from './guide'
import { printable } from './RepairSheet'
import { translator, type Lang } from './locale'
import type { Entry } from './state'

export function followQuestion(e: Entry, lang: Lang) {
  if (![0, 1, 2].includes(e.answer) || !printable(e)) return null
  const kind = getTrade(e.kind, e.answer)
  const t = translator(lang)
  const unsure = t('잘 모르겠어요', 'Not sure', '不明', '不确定', 'No lo sé', 'Chưa rõ')
  const common = t(
    '원인과 작업 범위는 현장 확인이 필요해요.',
    'Cause and repair scope need an on-site check.',
    '原因と作業範囲は現地確認が必要です。',
    '原因和维修范围需现场确认。',
    'La causa y el alcance requieren una inspección.',
    'Cần kiểm tra tại chỗ để xác định nguyên nhân và phạm vi.',
  )
  const build = (
    id: string,
    limit: string,
    question: string,
    a: string,
    b: string,
    first: string,
    second: string,
  ) => {
    const selected = e.follow === 0 ? first : e.follow === 1 ? second : undefined
    return { id, limit, question, options: [a, b, unsure], selected }
  }
  if (kind === 'leak')
    return build(
      'rain',
      t(
        '물이 시작된 곳과 책임 소재는 확인되지 않았어요.',
        'The source and responsibility are unconfirmed.',
        '水の侵入箇所や責任は未確認です。',
        '水源与责任归属尚未确认。',
        'No se ha confirmado el origen ni la responsabilidad.',
        'Chưa xác định nguồn nước hoặc trách nhiệm.',
      ),
      t(
        '비가 오면 더 심해지나요?',
        'Does it get worse when it rains?',
        '雨の日に悪化しますか？',
        '下雨时更严重吗？',
        '¿Empeora cuando llueve?',
        'Khi trời mưa có nặng hơn không?',
      ),
      t(
        '비가 올 때 심해져요',
        'Worse in rain',
        '雨の日に悪化',
        '雨天加重',
        'Empeora con lluvia',
        'Nặng hơn khi mưa',
      ),
      t(
        '비와 관련 없어 보여요',
        'No clear link to rain',
        '雨と無関係に見える',
        '与下雨无明显关系',
        'Sin relación aparente',
        'Không thấy liên quan',
      ),
      t(
        '비가 오면 심해집니다. 외부에서 물이 들어오는 경로도 확인해 주세요.',
        'It worsens with rain. Please also check for water coming in from outside.',
        '雨で悪化します。外から水が入る経路も点検してください。',
        '雨天加重，请一并检查外部进水路径。',
        'Empeora con lluvia. Revisen también posibles entradas de agua exterior.',
        'Nặng hơn khi mưa. Xin kiểm tra cả đường nước từ bên ngoài.',
      ),
      t(
        '비와 뚜렷한 연관은 없었습니다. 실내 배관과 결로 가능성도 확인해 주세요.',
        'No clear link to rain was noticed. Please also check plumbing and condensation.',
        '雨との関係は不明瞭です。室内配管と結露の可能性も点検してください。',
        '未发现与降雨有明显关联，也请检查室内管道和结露。',
        'No observé relación con la lluvia. Revisen también tuberías y condensación.',
        'Chưa thấy liên quan tới mưa. Xin kiểm tra cả đường ống và hơi nước ngưng tụ.',
      ),
    )
  if (
    (kind === 'wallpaper' && e.answer === 0 && (!e.diagnosis || e.diagnosis.condition === 'clear')) ||
    kind === 'tile' ||
    kind === 'floor'
  )
    return build(
      'spare',
      t(
        '정확한 품번과 색 차이는 실물로 확인해야 해요.',
        'Check the product code and shade against a physical sample.',
        '品番と色差は実物の確認が必要です。',
        '需对照实物确认型号和色差。',
        'Comprueba la referencia y el tono con una muestra física.',
        'Cần đối chiếu mã và màu với mẫu thật.',
      ),
      t(
        '시공 후 남은 자재가 있나요?',
        'Do you have spare material from installation?',
        '施工時の余りはありますか？',
        '还有施工时剩下的材料吗？',
        '¿Tienes material sobrante de la instalación?',
        'Bạn còn vật liệu dư khi thi công không?',
      ),
      t('남아 있어요', 'I have some', '余りあり', '有剩余', 'Sí, tengo', 'Còn'),
      t('없어요', 'No spares', '余りなし', '没有', 'No tengo', 'Không còn'),
      t(
        '남은 자재가 있습니다. 사용 가능 여부와 필요한 추가 수량을 확인해 주세요.',
        'I have spare material. Please check if it is usable and how much more is needed.',
        '余った資材があります。使用可否と追加の必要量をご確認ください。',
        '有剩余材料，请确认能否使用及需要补充的数量。',
        'Tengo material sobrante. Confirmen si sirve y cuánto falta.',
        'Tôi có vật liệu dư. Xin kiểm tra xem dùng được không và cần thêm bao nhiêu.',
      ),
      t(
        '여분이 없습니다. 주문 전 비교할 실물 견본을 부탁드립니다.',
        'I have no spares. Please provide a physical sample before ordering.',
        '余りがないため、注文前に実物サンプルをお願いします。',
        '没有余料，请在订购前提供实物样本。',
        'No tengo sobrantes. Faciliten una muestra física antes del pedido.',
        'Tôi không còn vật liệu dư. Xin gửi mẫu thật trước khi đặt hàng.',
      ),
    )
  if (kind === 'drain' && e.answer === 1)
    return build(
      'shared',
      t(
        '공용 배관 문제인지는 아직 알 수 없어요.',
        'Shared pipe involvement is not confirmed.',
        '共用配管の問題かは未確認です。',
        '尚未确认是否涉及公共管道。',
        'No se sabe si afecta a la tubería común.',
        'Chưa rõ có liên quan đến ống chung hay không.',
      ),
      t(
        '다른 세대나 공용 공간에도 같은 신고가 있었나요?',
        'Have others reported this in another unit or common area?',
        'ほかの住戸や共用部でも同じ報告がありましたか？',
        '其他住户或公共区域也有类似报修吗？',
        '¿Hay avisos similares en otras viviendas o zonas comunes?',
        'Căn hộ khác hoặc khu chung đã báo sự cố tương tự chưa?',
      ),
      t(
        '신고가 있었어요',
        'Reported elsewhere',
        'ほかにも報告あり',
        '有其他报修',
        'Sí, hay avisos',
        'Có báo cáo',
      ),
      t(
        '들어본 적 없어요',
        'None that I know of',
        '聞いていない',
        '没听说过',
        'No que yo sepa',
        'Chưa nghe thấy',
      ),
      t(
        '다른 곳에서도 비슷한 신고가 있었습니다. 관리 담당자와 공용 구간 점검을 조율해 주세요.',
        'Similar issues were reported elsewhere. Please coordinate a shared line inspection with management.',
        'ほかでも同様の報告がありました。管理者と共用部の点検を調整してください。',
        '其他地方也有类似报修，请和物业协调检查公共管段。',
        'Hay avisos similares. Coordinen con administración una revisión de la red común.',
        'Nơi khác cũng báo tương tự. Xin phối hợp ban quản lý kiểm tra ống chung.',
      ),
      t(
        '다른 신고는 듣지 못했습니다. 여러 배수구가 만나는 구간도 확인해 주세요.',
        'I have not heard of other reports. Please check where the drains connect.',
        'ほかの報告は聞いていません。排水管の合流箇所もご確認ください。',
        '没听说其他报修，请检查多处排水管的汇合位置。',
        'No conozco otros avisos. Revisen dónde se unen los desagües.',
        'Chưa nghe báo cáo khác. Xin kiểm tra cả chỗ các ống thoát nối nhau.',
      ),
    )
  if (kind === 'heating' || (kind === 'fixture' && e.answer === 0))
    return build(
      'code',
      t(
        '외관만으로 고장 부품을 확정할 수 없어요.',
        'The exterior cannot identify the failed part.',
        '外観だけでは故障箇所を特定できません。',
        '仅凭外观无法确定故障部件。',
        'El exterior no confirma qué pieza falló.',
        'Bề ngoài không đủ để xác định bộ phận hỏng.',
      ),
      t(
        '이미 확인한 오류 표시가 있나요?',
        'Did you already see an error indicator?',
        'すでにエラー表示を確認しましたか？',
        '之前看见过故障提示吗？',
        '¿Ya viste un aviso de error?',
        'Bạn đã thấy báo lỗi chưa?',
      ),
      t('표시가 있었어요', 'I saw an error', '表示あり', '有提示', 'Vi un aviso', 'Có báo lỗi'),
      t('표시가 없었어요', 'No indicator seen', '表示なし', '无提示', 'No vi ninguno', 'Không thấy'),
      t(
        '오류 표시가 있었습니다. 방문 전 필요한 모델 정보와 오류 코드 확인 방법을 알려 주세요.',
        'An error appeared. Please tell me which model and error details you need before visiting.',
        'エラー表示がありました。訪問前に必要な型番やエラー情報を教えてください。',
        '出现过故障提示，请说明上门前需要的型号和错误信息。',
        'Vi un aviso de error. Indiquen qué datos del modelo y del aviso necesitan.',
        'Có báo lỗi. Xin cho biết cần thông tin mẫu máy và mã lỗi nào trước khi đến.',
      ),
      t(
        '오류 표시는 보이지 않았습니다. 증상에 따른 점검을 부탁드립니다.',
        'I saw no error indicator. Please investigate the reported symptoms.',
        'エラー表示は見えませんでした。症状に基づく点検をお願いします。',
        '未见故障提示，请根据症状检查。',
        'No vi avisos de error. Revisen los síntomas descritos.',
        'Tôi không thấy báo lỗi. Xin kiểm tra theo triệu chứng đã nêu.',
      ),
    )
  return build(
    'prior',
    kind === 'drain'
      ? t(
          '막힌 위치와 원인은 아직 확인되지 않았어요.',
          'The location and cause of the blockage are unconfirmed.',
          '詰まりの位置と原因は未確認です。',
          '堵塞位置和原因尚未确认。',
          'Falta confirmar el lugar y el motivo del atasco.',
          'Chưa rõ vị trí và nguyên nhân tắc.',
        )
      : common,
    t(
      '같은 곳을 수리한 적이 있나요?',
      'Has this spot been repaired before?',
      '同じ場所を修理したことがありますか？',
      '这个位置以前维修过吗？',
      '¿Ya se reparó esta zona?',
      'Vị trí này từng được sửa chưa?',
    ),
    t('수리한 적 있어요', 'Repaired before', '修理歴あり', '维修过', 'Se reparó', 'Từng sửa'),
    t('처음이에요', 'First repair', '初めて', '第一次', 'Primera vez', 'Lần đầu'),
    t(
      '이전에 같은 곳을 수리했습니다. 지난 작업과의 관련성과 보증 적용 여부도 확인해 주세요.',
      'This spot was repaired before. Please check for a connection to the previous work and possible warranty coverage.',
      '同じ場所に修理歴があります。前回の作業との関連と保証の適用もご確認ください。',
      '此处曾维修过，请核实是否与上次维修相关及保修适用情况。',
      'Esta zona ya se reparó. Revisen si guarda relación con el trabajo anterior y si hay garantía.',
      'Chỗ này từng được sửa. Xin kiểm tra liên quan với lần sửa trước và khả năng bảo hành.',
    ),
    t(
      '이곳은 처음 수리를 요청합니다. 원인 확인 결과와 필요한 작업을 구분해 주세요.',
      'This is my first repair request here. Please list your findings separately from the required work.',
      'この場所は初めての修理依頼です。原因の確認結果と必要な作業を分けてください。',
      '这是此处首次报修，请分开列明检查结果与所需工作。',
      'Es mi primera solicitud aquí. Distingan los hallazgos del trabajo necesario.',
      'Đây là lần đầu tôi yêu cầu sửa ở đây. Xin tách kết quả kiểm tra và công việc cần làm.',
    ),
  )
}
