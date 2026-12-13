import type { Words } from './locale'

const statute = (law: string, article: number) => ({
  source: law + ' 제' + article + '조',
  url: 'https://www.law.go.kr/법령/' + law + '/제' + article + '조',
})
const housing = {
  source: 'CA Attorney General',
  url: 'https://oag.ca.gov/system/files/media/Know-Your-Rights-Habitability-English.pdf',
}
const tenants = {
  source: 'CA Attorney General',
  url: 'https://oag.ca.gov/tenants',
}
const leaseGuide = {
  source: 'CA DRE',
  url: 'https://www.dre.ca.gov/Publications/ResourceGuidebook/2026_Landlord_Tenant_Guide.pdf',
}

export const bases = {
  krLeak: {
    ids: ['kr-242117', 'kr-212189'],
    ...statute('민법', 758),
    text: [
      '같은 천장 누수라도 한 집은 위층 욕실의 낡은 배관, 다른 집은 공용 외벽이 원인이었어요. 누구에게 수리비를 요청할지 알 수 있게 물이 처음 샌 곳을 점검서에 적어 달라고 하세요.',
      'One ceiling leak came from an aging bathroom pipe upstairs and another from a shared exterior wall. Ask the inspector to identify the source in writing so you know whom to approach about costs.',
      '天井の水漏れでも、上階の浴室の古い配管が原因の例と、共用の外壁から雨が入った例があります。費用の相談先を絞るため、水の出どころを点検報告書に記載してもらいましょう。',
      '同样是天花板漏水，一起案件源于楼上浴室管道老化，另一起源于公共外墙渗雨。请检查人员写明漏水源头，方便确定该和谁商量费用。',
      'En un caso, la gotera venía de una tubería vieja del baño de arriba y en otro, de la fachada común. Pide que el informe indique el origen para saber con quién hablar del costo.',
      'Hai vụ thấm trần có nguyên nhân khác nhau, một do ống cũ trong phòng tắm tầng trên, một do mưa thấm qua tường ngoài dùng chung. Hãy nhờ ghi rõ nguồn nước trong biên bản để biết cần trao đổi chi phí với ai.',
    ],
  },
  krShared: {
    ids: [],
    ...statute('공동주택관리법', 63),
    text: [
      '아파트 공용시설은 관리 주체가 유지·보수해요. 수리비를 정하기 전에 관리실에 도면과 관리규약상 공용 부분인지 확인해 달라고 하세요.',
      'Building management maintains shared areas in apartment complexes. Before agreeing to costs, ask management to check the plans and building rules to see whether this part is shared.',
      '集合住宅の共用部分は管理者が維持・修繕します。費用を決める前に、図面と管理規約で共用部分に当たるか管理窓口に確認しましょう。',
      '公寓的公共设施由管理方维护。商定费用前，请物业根据图纸和管理规约确认是不是公共部分。',
      'La administración mantiene las zonas comunes del edificio. Antes de acordar los gastos, pídele que compruebe en los planos y el reglamento si esa parte es común.',
      'Ban quản lý bảo trì phần dùng chung của chung cư. Trước khi thỏa thuận chi phí, hãy nhờ họ đối chiếu bản vẽ và nội quy để xác định phần này có dùng chung không.',
    ],
  },
  krRepair: {
    ids: ['kr-199673'],
    ...statute('민법', 623),
    text: [
      '법원은 쉽게 고칠 수 있는 사소한 고장과 집을 제대로 쓰기 어려운 고장을 구분했어요. 후자라면 집주인이 수리해야 할 수 있으니 어떤 불편이 생겼는지 기록하세요.',
      'The court distinguished easy minor fixes from problems that prevent normal use. The landlord may have to fix the latter, so record what you can no longer use.',
      '裁判所は簡単に直せる軽い故障と、通常の生活を妨げる故障を区別しました。後者は貸主に修繕義務が生じる場合があるので、使えない箇所を記録しましょう。',
      '法院区分了容易修理的小故障和影响正常居住的问题。后者可能需要房东维修，请记录哪些设施无法正常使用。',
      'El tribunal distinguió los arreglos sencillos de las averías que impiden usar la vivienda con normalidad. El propietario podría tener que reparar estas últimas, así que anota qué no puedes usar.',
      'Tòa phân biệt hỏng hóc nhỏ dễ sửa với sự cố cản trở sinh hoạt bình thường. Chủ nhà có thể phải sửa trường hợp sau, nên hãy ghi lại những gì bạn không dùng được.',
    ],
  },
  krDeposit: {
    ids: ['kr-165781'],
    ...statute('민법', 654),
    text: [
      '법원은 집을 돌려줄 때까지 세입자가 부담할 돈을 보증금에서 뺄 수 있다고 봤어요. 청구된 수리비가 여기에 해당하는지 계약서와 입주 사진, 항목별 견적을 대조해 보세요.',
      'The court allowed deductions for amounts the tenant owed under the lease through handover. Compare each repair charge with your lease and move-in photos to check whether you owe it.',
      '裁判所は明け渡しまでに借主が負った賃貸借上の債務を保証金から差し引けるとしました。請求された修理費を負担する必要があるか、契約書と入居時の写真、見積もりの内訳を比べましょう。',
      '法院认为，到交房时租客根据租约应付的款项可以从押金中扣除。请对照租约、入住照片和分项报价，核实每项维修费是否应由你承担。',
      'El tribunal permitió descontar del depósito lo que el inquilino debía por el alquiler hasta la entrega de la vivienda. Compara cada cargo de reparación con el contrato y las fotos de entrada para comprobar si te corresponde.',
      'Tòa cho phép trừ vào tiền cọc các khoản người thuê còn nợ theo hợp đồng đến khi bàn giao. Hãy đối chiếu từng khoản sửa chữa với hợp đồng và ảnh lúc nhận nhà để xem mình có phải trả không.',
    ],
  },
  krMold: {
    ids: ['kr-174940'],
    ...statute('민법', 634),
    text: [
      '곰팡이 피해 사건에서 집주인이 제때 통지를 받고 고칠 기회가 있었는지가 중요했어요. 세입자라면 발견한 위치와 날짜를 바로 문자로 알리고 답변을 보관하세요.',
      'In a mold dispute, it mattered whether the landlord had timely notice and a chance to fix the problem. If you rent, send the location and date you noticed it promptly in writing and save the reply.',
      'カビ被害の事例では、貸主が早めに連絡を受け、対処できたかが重要でした。賃貸なら発見日と場所をすぐにメッセージで伝え、返信を保存しましょう。',
      '在一起霉菌纠纷中，关键是房东是否及时收到通知并有机会维修。租房时请马上发消息说明发现日期和位置，并保存回复。',
      'En un caso de moho fue clave si el propietario recibió aviso a tiempo y pudo intervenir. Si alquilas, avísale enseguida por escrito dónde y cuándo lo viste y guarda su respuesta.',
      'Trong một vụ nấm mốc, điều quan trọng là chủ nhà có được báo kịp thời và có cơ hội sửa chữa hay không. Nếu thuê nhà, hãy nhắn ngay ngày và nơi phát hiện rồi lưu câu trả lời.',
    ],
  },
  krNoise: {
    ids: ['kr-238711', 'kr-614527'],
    ...statute('공동주택관리법', 20),
    text: [
      '심한 소음을 낸 이웃에게 책임을 물은 사례도, 집주인에게 책임을 묻기 어려웠던 사례도 있어요. 소리가 난 시간과 지속 시간을 적어 관리실에 중재를 요청하세요.',
      'One court held neighbors responsible for excessive noise, while another found insufficient grounds to hold a landlord responsible. Log when each disturbance starts and how long it lasts, then ask management to mediate.',
      'ひどい騒音を出した隣人に責任が認められた例も、貸主の責任が認められなかった例もあります。開始時刻と長さを記録し、管理者に仲介を頼みましょう。',
      '有的案件认定制造过度噪声的邻居有责任，另有案件未认定房东有责任。请记下每次噪声开始的时间和持续时长，请物业调解。',
      'En un caso se responsabilizó a los vecinos por ruido excesivo y en otro no se acreditó la responsabilidad del propietario. Anota cuándo empieza cada episodio y cuánto dura para pedir mediación a la administración.',
      'Có vụ tòa xác định hàng xóm phải chịu trách nhiệm vì gây tiếng ồn quá mức, có vụ chưa đủ căn cứ quy trách nhiệm cho chủ nhà. Ghi giờ bắt đầu và thời lượng mỗi lần để nhờ ban quản lý hòa giải.',
    ],
  },
  krDefect: {
    ids: ['kr-147381'],
    ...statute('민법', 667),
    text: [
      '법원은 계약 내용과 설계도, 건축 기준을 함께 보고 시공 하자를 판단했어요. 약속한 기능과 실제 상태가 어떻게 다른지 사진과 계약서에 표시해 두세요.',
      'The court weighed the contract, plans and building standards when assessing a defect. Mark where the finished work falls short of what was promised, using photos and the contract.',
      '裁判所は契約内容、設計図、建築基準を合わせて施工不良を判断しました。約束された機能と現状の違いを写真と契約書に印しておきましょう。',
      '法院综合合同、设计图和建筑标准判断是否有施工缺陷。请在合同和照片上标出实际效果与约定功能的差异。',
      'El tribunal evaluó el contrato, los planos y las normas de construcción para determinar si había un defecto. Señala en fotos y en el contrato las diferencias entre lo pactado y lo entregado.',
      'Tòa xem xét hợp đồng, bản vẽ và tiêu chuẩn xây dựng để xác định lỗi thi công. Hãy đánh dấu trên ảnh và hợp đồng những điểm thực tế khác với cam kết.',
    ],
  },
  krAccident: {
    ids: [],
    ...statute('민법', 750),
    text: [
      '부주의로 다른 사람의 재산을 망가뜨렸다면 그 피해에 대한 비용을 부담할 수 있어요. 기존 손상과 구분하도록 이전 사진을 찾고 해당 부분만 고치는 견적을 요청하세요.',
      'If carelessness damaged someone else’s property, you may owe the cost of that damage. Find earlier photos and ask for a quote covering just the new damage.',
      '不注意で他人の物を壊した場合、その損害を負担することがあります。以前の写真で元の傷を確認し、今回の損傷だけの見積もりを頼みましょう。',
      '如果因疏忽损坏他人财物，可能需要承担相应费用。请找出以前的照片，要求单独列出修复新增损伤的报价。',
      'Si un descuido tuyo dañó bienes ajenos, es posible que debas cubrir ese daño. Busca fotos anteriores y pide un presupuesto solo por el daño nuevo.',
      'Nếu bạn bất cẩn làm hỏng tài sản của người khác, bạn có thể phải bồi thường thiệt hại đó. Hãy tìm ảnh cũ và xin báo giá riêng cho phần hư hại mới.',
    ],
  },
  caLeak: {
    ids: ['ca-cap-4231325'],
    ...housing,
    text: [
      '한 사례에서는 위층에서 샌 물과 수리 작업이 모두 천장 손상에 영향을 줬어요. 원인별로 비용을 따져 볼 수 있게 작업 전후 사진을 따로 남기세요.',
      'In one case, water from upstairs and repair work both contributed to ceiling damage. Keep photos from before and after repairs to help separate the costs.',
      '上階からの漏水と修理作業の両方が天井の損傷に関係した例があります。原因ごとに費用を検討できるよう、工事前後の写真を残しましょう。',
      '有一起案件中，楼上漏水和维修施工都造成了天花板损伤。请保留施工前后的照片，便于按原因区分费用。',
      'En un caso, tanto la filtración de arriba como las obras dañaron el techo. Guarda fotos de antes y después de la reparación para distinguir los costos.',
      'Trong một vụ việc, cả nước từ tầng trên lẫn việc sửa chữa đều làm hỏng trần. Hãy lưu ảnh trước và sau khi sửa để tách chi phí theo nguyên nhân.',
    ],
  },
  caDrain: {
    ids: ['ca-cap-4226131'],
    ...leaseGuide,
    text: [
      '하수가 반복해서 역류한 사건에서는 공용관 관리와 점검 이력이 쟁점이었어요. 관리실에 막힌 지점과 이전 신고·점검 기록을 요청해 보세요.',
      'Repeated sewage backups raised questions about maintenance of a shared line. Ask management where the blockage was and for earlier reports and inspection records.',
      '下水が何度も逆流した事例では共用管の管理と点検履歴が争点でした。管理者に詰まった場所と過去の通報・点検記録を確認しましょう。',
      '在一起污水反复倒灌的案件中，公共管道的维护和检查记录是争议焦点。请向物业询问堵塞位置并索取以往报修和检查记录。',
      'En un caso de desbordes repetidos de aguas residuales se discutió el mantenimiento de la tubería común. Pide a la administración la ubicación del atasco y los informes de avisos e inspecciones previas.',
      'Trong một vụ nước thải trào ngược nhiều lần, việc bảo trì đường ống chung là điểm tranh chấp. Hãy hỏi ban quản lý vị trí tắc và xin các báo cáo, biên bản kiểm tra trước đây.',
    ],
  },
  caShared: {
    ids: ['ca-cap-4228870'],
    source: 'CA Civil Code §4775',
    url: 'https://dre.ca.gov/files/pdf/relaw/excerpts.pdf#page=258',
    text: [
      '한 콘도에서는 세대 바닥 아래 하수관도 연결 구조와 관리규약에 따라 관리조합(HOA)이 수리비를 냈어요. 이 건물의 도면과 규약에서 공용 범위를 확인해 보세요.',
      'In one condo, the plumbing layout and governing documents made the HOA responsible for a sewer line beneath a unit. Check your building’s plans and rules (CC&Rs) to see what is shared.',
      '住戸の床下の下水管でも、配管のつながりと規約から管理組合（HOA）が修理費を負担した例があります。建物の図面と規約で共用範囲を確認しましょう。',
      '有个公寓小区根据管道连接方式和管理规约，由业主协会（HOA）承担了住户地板下的排污管维修费。请查阅本楼图纸和规约，确认共用范围。',
      'En un condominio, la conexión de las tuberías y el reglamento hicieron que la asociación (HOA) cubriera una tubería bajo una vivienda. Revisa los planos y las reglas del edificio para ver qué es común.',
      'Ở một chung cư, cách nối ống và quy định của tòa nhà khiến hiệp hội chủ nhà (HOA) phải trả phí sửa ống thoát nước dưới sàn một căn hộ. Hãy xem bản vẽ và quy định để xác định phần dùng chung.',
    ],
  },
  caRepair: {
    ids: ['ca-cap-2299792'],
    ...housing,
    text: [
      '법원은 임대주택에서 건강과 안전에 필요한 기본 조건을 중요하게 봤어요. 고장으로 씻거나 난방을 하기 어렵다면 그 영향을 적어 집주인에게 알려 주세요.',
      'The court emphasized basic health and safety in rental housing. If a breakdown affects washing or heating, tell the landlord in writing how it affects you.',
      '裁判所は賃貸住宅で健康と安全を守る基本条件を重視しました。故障で入浴や暖房に支障がある場合は、具体的な影響を貸主に書面で伝えましょう。',
      '法院强调出租房应满足基本的健康和安全条件。如果故障影响洗浴或供暖，请书面告知房东具体影响。',
      'El tribunal destacó las condiciones básicas de salud y seguridad en viviendas de alquiler. Si la avería afecta el baño o la calefacción, explica por escrito al propietario cómo te afecta.',
      'Tòa nhấn mạnh các điều kiện cơ bản về sức khỏe và an toàn trong nhà cho thuê. Nếu sự cố ảnh hưởng đến việc tắm rửa hoặc sưởi ấm, hãy viết cho chủ nhà biết ảnh hưởng cụ thể.',
    ],
  },
  caDeposit: {
    ids: ['ca-cap-1989432'],
    ...tenants,
    text: [
      '보증금 정산 내역을 두고 다툰 사례가 있어요. 통상적인 마모는 공제할 수 없으니 수리비 명세와 입주·퇴거 사진을 대조하세요.',
      'One dispute concerned how the landlord accounted for the deposit. Ordinary wear cannot be deducted, so compare the itemized charges with move-in and move-out photos.',
      '保証金の精算明細が争点になった例があります。通常の使用による劣化は差し引けないので、修理費の内訳を入退去時の写真と照らし合わせましょう。',
      '有一起纠纷涉及房东如何结算押金。正常磨损不能从押金中扣除，请对照维修明细和入住、退房时的照片。',
      'Un caso trató sobre cómo se rindieron cuentas del depósito. El desgaste normal no se puede descontar, así que compara los cargos detallados con las fotos de entrada y salida.',
      'Có vụ tranh chấp về bảng quyết toán tiền cọc. Hao mòn thông thường không được trừ vào tiền cọc, nên hãy so sánh từng khoản với ảnh khi nhận và trả nhà.',
    ],
  },
  caFinish: {
    ids: [],
    ...leaseGuide,
    text: [
      '입주 전부터 있던 손상이나 통상적인 마모는 보증금에서 뺄 수 없어요. 입주 사진과 비교하고, 지금 수리할 범위는 계약서를 보고 집주인과 정하세요.',
      'Pre-existing damage and ordinary wear cannot be taken from your deposit. Compare move-in photos and review your lease with the landlord to agree on any repairs now.',
      '入居前の傷や通常の劣化は保証金から差し引けません。入居時の写真と比べ、契約書を見ながら今の修理範囲を貸主と相談しましょう。',
      '入住前已有的损伤和正常磨损不能从押金中扣除。请对照入住照片，根据租约和房东商量现在需要维修的范围。',
      'No se puede descontar del depósito el daño previo ni el desgaste normal. Compara las fotos de entrada y revisa el contrato con el propietario para acordar qué reparar ahora.',
      'Hư hại có từ trước và hao mòn thông thường không được trừ vào tiền cọc. Hãy đối chiếu ảnh lúc nhận nhà và xem hợp đồng cùng chủ nhà để thống nhất phần cần sửa.',
    ],
  },
  caMold: {
    ids: [],
    source: 'CA Dept. of Public Health',
    url: 'https://www.cdph.ca.gov/Programs/cls/dehl/ehl/CDPH%20Document%20Library/CDPH_Mold_Booklet_2021-May12.pdf#page=4',
    text: [
      '건강을 위협하는 습기나 곰팡이는 집주인에게 개선을 요청하세요. 자주 젖는 곳의 작은 얼룩은 기준이 다를 수 있으니 날짜별 사진과 함께 원인 점검을 요청하세요.',
      'Ask the landlord to address dampness or mold that threatens health. Small spots on routinely wet surfaces may be treated differently, so send dated photos and request a check for the source.',
      '健康を脅かす湿気やカビは貸主に改善を求めましょう。普段から濡れる場所の小さな斑点は扱いが異なる場合があるので、日付入りの写真を添えて原因調査を頼みましょう。',
      '如果潮湿或霉菌危及健康，请要求房东处理。经常沾水处的小斑点可能适用不同标准，请附上带日期的照片并要求检查原因。',
      'Pide al propietario que corrija la humedad o el moho que ponga en riesgo la salud. Las manchas pequeñas en zonas que suelen mojarse pueden tratarse de otra forma, así que envía fotos fechadas y pide que investiguen la causa.',
      'Hãy yêu cầu chủ nhà xử lý tình trạng ẩm mốc đe dọa sức khỏe. Đốm nhỏ trên bề mặt thường xuyên ướt có thể được đánh giá khác, nên hãy gửi ảnh có ngày và đề nghị kiểm tra nguyên nhân.',
    ],
  },
  caNoise: {
    ids: ['ca-cap-4295004'],
    source: 'Santa Clara Superior Court',
    url: 'https://santaclara.courts.ca.gov/divisions/civil-division/civil-adr/civil-adr-information/adr-resources',
    text: [
      '산호세의 한 콘도에서는 승인 없이 바닥을 바꾼 뒤 소음이 커진 게 쟁점이었어요. 소음 시간대를 기록하고, 공사 뒤 시작됐다면 관리조합에 승인 여부를 확인하세요.',
      'A San José condo dispute involved louder noise after an unapproved flooring change. Log the times, and if the noise began after work, ask the HOA whether it was approved.',
      'サンノゼでは無許可の床材変更後に騒音が強まった事例があります。時刻を記録し、工事後に始まったなら管理組合に承認の有無を確認しましょう。',
      '圣何塞有起纠纷涉及未经批准更换地板后噪声加重。请记录时段，如果噪声出现在施工后，请向业主协会核实是否获批。',
      'En San José se discutió el aumento del ruido tras un cambio de piso sin autorización. Anota los horarios y, si empezó tras unas obras, pregunta a la asociación si las aprobó.',
      'Một vụ ở San José liên quan đến tiếng ồn tăng lên sau khi thay sàn chưa được duyệt. Ghi lại thời gian và nếu tiếng ồn bắt đầu sau thi công, hãy hỏi hiệp hội chủ nhà xem họ đã duyệt chưa.',
    ],
  },
  caDefect: {
    ids: ['ca-cap-12461930'],
    source: 'CA Dept. of Consumer Affairs',
    url: 'https://www.dca.ca.gov/publications/construction_defects.html',
    text: [
      '일부 신축 주택 하자는 소송 전에 시공사에 알리고 점검·보수 기회를 줘야 할 수 있어요. 보증서에서 통지 방법을 확인하고 접수 기록을 보관하세요.',
      'Some new-home claims require notice and a chance for the builder to inspect and repair before a lawsuit. Check the warranty for notice instructions and keep proof of delivery.',
      '新築住宅の不具合では、提訴前に施工会社に通知し、点検・修理の機会を設ける必要がある場合があります。保証書の通知方法を確認し、到達の記録を残しましょう。',
      '部分新房缺陷纠纷在起诉前可能需要通知建商并给予检查和维修机会。请查阅保修文件中的通知方式并保留送达凭证。',
      'Algunos reclamos por defectos de vivienda nueva exigen avisar al constructor y darle la oportunidad de inspeccionar y reparar antes de demandar. Revisa cómo notificar según la garantía y guarda el comprobante de entrega.',
      'Với một số lỗi nhà mới, bạn có thể phải báo cho bên xây dựng và cho họ cơ hội kiểm tra, sửa chữa trước khi kiện. Xem cách thông báo trong giấy bảo hành và giữ bằng chứng giao nhận.',
    ],
  },
  caAccident: {
    ids: [],
    ...leaseGuide,
    text: [
      '세입자나 손님이 통상적인 마모를 넘어서는 손상을 냈다면 세입자가 수리비를 부담할 수 있어요. 입주 사진과 비교하고 새로 생긴 손상에 대한 비용만 따로 요청하세요.',
      'Tenants may owe repair costs for damage beyond ordinary wear caused by them or their guests. Compare move-in photos and ask for a separate estimate for the new damage.',
      '借主や来客が通常の劣化を超える損傷を与えた場合、借主が修理費を負担することがあります。入居時の写真と比べ、新たな損傷分の見積もりを頼みましょう。',
      '如果租客或访客造成超出正常磨损的损伤，租客可能需要承担维修费。请对照入住照片并索取新增损伤的单独报价。',
      'El inquilino podría tener que pagar daños que él o sus visitas hayan causado y que excedan el desgaste normal. Compara las fotos de entrada y pide un presupuesto solo por el daño nuevo.',
      'Người thuê có thể phải trả phí nếu họ hoặc khách của họ gây hư hại vượt quá hao mòn thông thường. Hãy đối chiếu ảnh lúc nhận nhà và xin báo giá riêng cho phần hư hại mới.',
    ],
  },
} satisfies Record<string, { ids: string[]; url: string; source: string; text: Words }>
