import { usCosts } from './usCosts'
import type { Kind } from './guide'
import type { Lang } from './locale'
import { serviceCosts } from './serviceCosts'
import { koreanMarket, local, money, type Six } from './market'

type Five = [string, string, string, string, string]
type Copy = { title: Five; note: Five; source: string }
const copy: Record<string, Copy> = {
  '한 세대 누수 탐지': {
    title: [
      'Leak detection in one home',
      '1住戸の漏水調査',
      '单户漏水检测',
      'Detección de fugas en una vivienda',
      'Dò rò rỉ nước trong một căn hộ',
    ],
    note: [
      'Wall or ceiling investigation only. Shared pipes, repairs and finishing cost extra.',
      '壁や天井の原因調査のみ。共用配管の調査、修理、内装復旧は別料金です。',
      '仅检测墙面或天花板漏水原因。公共管道检测、维修及饰面修复另计。',
      'Solo localización en pared o techo. Tuberías comunes, reparación y acabados aparte.',
      'Chỉ dò nguyên nhân ở tường hoặc trần. Ống chung, sửa chữa và hoàn thiện tính riêng.',
    ],
    source: 'Cheongnyeon Plumbing · Soomgo',
  },
  '온수 배관 교체 사례': {
    title: [
      'Hot water pipe replacement case',
      '給湯管交換の事例',
      '热水管更换案例',
      'Ejemplo de cambio de tubería de agua caliente',
      'Ví dụ thay ống nước nóng',
    ],
    note: [
      'Budget for a leaking pipe in a Busan apartment. Do not add the inspection above.',
      '釜山の集合住宅で漏水した配管を交換した事例です。上記の調査費と合算しないでください。',
      '釜山公寓更换漏水旧管道的案例预算。请勿与上面的检测费相加。',
      'Presupuesto para una fuga en un piso de Busan. No se suma a la visita anterior.',
      'Ngân sách thay ống cũ bị rò tại căn hộ ở Busan. Không cộng phí dò phía trên.',
    ],
    source: 'LEE · Soomgo',
  },
  '배수구 한 곳 단순 막힘': {
    title: [
      'One simple blockage',
      '1か所の軽いつまり',
      '一处简单堵塞',
      'Atasco sencillo en un punto',
      'Tắc đơn giản tại một vị trí',
    ],
    note: [
      'One sink, toilet or drain. Multiple backups need a shared pipe inspection first.',
      '流し・トイレ・排水口のいずれか1か所。複数の逆流は共用管の点検が先です。',
      '水槽、马桶或地漏中的一处。多处倒灌应先检查公共管道。',
      'Un fregadero, inodoro o desagüe. Si hay varios retornos, revisa primero el desagüe común.',
      'Một bồn rửa, bồn cầu hoặc cống. Nếu trào ngược ở nhiều chỗ, cần kiểm tra ống chung trước.',
    ],
    source: 'Zero Plumbing · Soomgo',
  },
  '욕실 바닥·싱크대 배관 막힘': {
    title: [
      'Bathroom or sink drain',
      '浴室・台所の排水管',
      '浴室或厨房管道疏通',
      'Desagüe de baño o cocina',
      'Ống thoát sàn hoặc bồn rửa',
    ],
    note: [
      'One drain, quoted by a Seoul provider. Pipe length and equipment affect cost.',
      'ソウルの業者の1か所の料金です。管の長さや機材で変わります。',
      '首尔一家服务商的单处价格，取决于管道长度和设备。',
      'Tarifa por punto en Seúl. Varía según la longitud y el equipo.',
      'Giá cho một điểm của đơn vị ở Seoul. Tùy chiều dài ống và thiết bị.',
    ],
    source: 'Hasugu Yogiyo · Soomgo',
  },
  '가정용 보일러 출장 점검': {
    title: [
      'Home boiler visit',
      '家庭用ボイラー出張点検',
      '家用锅炉上门检查',
      'Visita para caldera doméstica',
      'Kiểm tra lò hơi tại nhà',
    ],
    note: [
      'Standard Kiturami model. Weekends, holidays or late nights cost ₩26,000. Repairs and parts extra.',
      'キトラミの一般家庭用。土日祝・深夜は₩26,000。修理と部品は別です。',
      '贵都啦咪普通家用机型。周末、节假日或深夜为 ₩26,000，维修和零件另计。',
      'Modelo doméstico Kiturami. Fines de semana, festivos y madrugada ₩26.000. Piezas y reparación aparte.',
      'Máy gia đình thông thường của Kiturami. Cuối tuần, ngày lễ và đêm khuya là ₩26.000. Chưa gồm sửa chữa và phụ tùng.',
    ],
    source: 'Kiturami',
  },
  '보일러 수리': {
    title: ['Boiler repair', 'ボイラー修理', '锅炉维修', 'Reparación de caldera', 'Sửa lò hơi'],
    note: [
      'Published range ₩30,000–200,000. Confirm parts and call-out fees.',
      '公表範囲は₩30,000〜200,000。部品代、出張費を確認してください。',
      '公开范围为 ₩30,000–200,000，请确认零件和上门费用。',
      'Rango de ₩30.000 a 200.000. Confirma piezas y desplazamiento.',
      'Khoảng ₩30.000–200.000. Hỏi rõ tiền phụ tùng và phí đi lại.',
    ],
    source: 'Soomgo',
  },
  '정전·누전 점검과 긴급 조치': {
    title: [
      'Power outage or leakage check',
      '停電・漏電の緊急点検',
      '停电或漏电紧急检查',
      'Revisión por corte o fuga eléctrica',
      'Kiểm tra mất điện hoặc rò điện',
    ],
    note: [
      'Visit, diagnosis and emergency response. Rewiring and after-hours work may cost extra.',
      '訪問・原因調査・応急対応を含みます。再配線や時間外作業は追加料金の場合があります。',
      '含上门、查因和应急处理。换线或非工作时间服务可能加收费用。',
      'Incluye visita, diagnóstico y actuación urgente. Cableado y horas extra pueden generar recargos.',
      'Gồm đi lại, chẩn đoán và xử lý khẩn cấp. Có thể tính thêm phí đi dây và ngoài giờ.',
    ],
    source: 'Jipgo · Soomgo',
  },
  '기본 LED 방등 1개 교체': {
    title: [
      'One LED ceiling light',
      'LEDシーリングライト1台',
      '一盏 LED 吸顶灯',
      'Una lámpara LED de techo',
      'Thay một đèn LED trần',
    ],
    note: [
      'Fixture and fitting after electrical hazards are ruled out. Reinforcement and disposal extra.',
      '漏電等がないことを確認後の器具・取付費です。補強、廃棄は別料金です。',
      '须先排除电气危险。含灯具和安装，加固及废弃处理另计。',
      'Producto e instalación tras descartar riesgos eléctricos. Refuerzo y retirada aparte.',
      'Gồm đèn và lắp đặt sau khi loại trừ nguy cơ điện. Gia cố và xử lý đèn cũ tính riêng.',
    ],
    source: 'Jipgo · Soomgo',
  },
  '창문 한 짝 부분 수리': {
    title: [
      'One window repair',
      '窓1枚の部分修理',
      '一扇窗局部维修',
      'Reparación de una ventana',
      'Sửa một cánh cửa sổ',
    ],
    note: [
      'Handle, hinge or roller in Siheung. Glass or frame replacement needs a separate quote.',
      '始興市の取っ手・蝶番・戸車の例です。ガラスや枠の交換は別途見積もりです。',
      '始兴市把手、铰链或滚轮维修示例。换玻璃或窗框另行报价。',
      'Manilla, bisagra o rodillo en Siheung. Vidrio y marco se cotizan aparte.',
      'Ví dụ tay nắm, bản lề hoặc bánh xe ở Siheung. Kính và khung cần báo giá riêng.',
    ],
    source: 'Miso',
  },
  '가전 유상 출장 점검': {
    title: [
      'Appliance service visit',
      '家電の有料出張点検',
      '家电付费上门检查',
      'Visita de electrodomésticos',
      'Kiểm tra thiết bị gia dụng',
    ],
    note: [
      'LG weekday daytime rate. Evening, weekend, holiday and summer surcharges apply. Parts and labor extra.',
      'LGの平日日中の料金です。夜間・土日祝・夏季は割増。部品代、修理費は別です。',
      'LG 工作日白天价格。晚间、周末、节假日和夏季有附加费。零件和人工另计。',
      'Tarifa diurna laborable de LG. Recargo nocturno, de fines de semana, festivos y verano. Piezas y reparación aparte.',
      'Giá LG ban ngày trong tuần. Có phụ phí buổi tối, cuối tuần, lễ và cao điểm hè. Linh kiện, công sửa tính riêng.',
    ],
    source: 'LG Electronics',
  },
  '싱크대 경첩 수리 사례': {
    title: [
      'Cabinet hinge repair case',
      'キッチン収納の蝶番修理例',
      '橱柜铰链维修案例',
      'Ejemplo de bisagra de cocina',
      'Ví dụ sửa bản lề tủ bếp',
    ],
    note: [
      'A single Incheon kitchen cabinet job. Condition of the door and hinge affects the price.',
      '仁川市の作業例です。扉と蝶番の状態で料金が変わります。',
      '仁川单个案例，价格取决于柜门和铰链状况。',
      'Caso de Incheon. Depende del estado de la puerta y la bisagra.',
      'Một ca ở Incheon. Tùy tình trạng cánh tủ và bản lề.',
    ],
    source: 'Yeonggwang · Soomgo',
  },
  '세면대 수전 교체 공임 사례': {
    title: [
      'Basin tap labor case',
      '洗面水栓交換の工賃例',
      '面盆龙头安装人工案例',
      'Ejemplo de mano de obra de grifo',
      'Ví dụ công thay vòi lavabo',
    ],
    note: [
      'One combination basin and shower tap in Goyang. Tap not included.',
      '高陽市でシャワー兼用水栓を1つ交換した工賃です。水栓本体は別です。',
      '高阳市更换一个淋浴两用龙头的工费，不含龙头。',
      'Un grifo con ducha en Goyang. No incluye el grifo.',
      'Thay một vòi kiêm sen tắm tại Goyang. Không gồm giá vòi.',
    ],
    source: 'VentCube · Soomgo',
  },
  '바퀴벌레 방제': {
    title: ['Cockroach treatment', 'ゴキブリ駆除', '灭蟑螂', 'Control de cucarachas', 'Diệt gián'],
    note: [
      'Under 30 pyeong (about 99 m²). Price varies by pest and area. Night, weekend and holiday fees may apply.',
      '30坪（約99㎡）未満。種類と広さで変動し、夜間・土日祝は割増です。',
      '限 30 坪（约 99 平方米）以下。虫种、面积和时段会影响费用。',
      'Menos de 30 pyeong (unos 99 m²). Depende de la plaga, superficie y horario.',
      'Dưới 30 pyeong (khoảng 99 m²). Giá tùy loại côn trùng, diện tích và thời gian.',
    ],
    source: 'Greenline · Soomgo',
  },
  '곰팡이 제거': {
    title: ['Mold removal', 'カビ除去', '除霉', 'Eliminación de moho', 'Loại bỏ nấm mốc'],
    note: [
      'Average across different locations. Identify leaks or condensation first. Repairs are separate.',
      '各種の場所の平均です。まず漏水・結露の原因を特定し、修理費を別途確認してください。',
      '不同空间的平均价。先查漏水或结露原因，修复费用另计。',
      'Media de distintos espacios. Determina antes la causa de humedad. Reparaciones aparte.',
      'Trung bình cho nhiều vị trí. Xác định nguyên nhân ẩm trước. Phí sửa chữa tính riêng.',
    ],
    source: 'Soomgo',
  },
  '장판 부분 보수 사례': {
    title: [
      'Vinyl flooring patch case',
      'ビニール床の部分補修例',
      '地板革局部修补案例',
      'Ejemplo de parche de suelo vinílico',
      'Ví dụ vá sàn nhựa',
    ],
    note: [
      'A torn sheet in Daejeon was patched with flooring from the same batch.',
      '大田市で破れた床材を同じ製造ロットで補修した例です。',
      '大田使用同一批次材料修补破损地板革的案例。',
      'En Daejeon se usó vinilo del mismo lote para reparar un desgarro.',
      'Tại Daejeon, sàn bị rách được vá bằng vật liệu cùng lô.',
    ],
    source: 'Sinsin Interior · Soomgo',
  },
  '마루 보수': {
    title: [
      'Wood floor repair',
      'フローリング補修',
      '木地板维修',
      'Reparación de suelo de madera',
      'Sửa sàn gỗ',
    ],
    note: [
      'Average for issues including lifting or discoloration. Excludes sheet vinyl and tile.',
      '浮きや変色などの平均です。ビニール床やタイルは含みません。',
      '含起翘和变色等的平均价。不含地板革和瓷砖。',
      'Media para levantamiento o decoloración. No incluye vinilo ni baldosas.',
      'Trung bình các lỗi như phồng, đổi màu. Không gồm sàn nhựa và gạch.',
    ],
    source: 'Soomgo',
  },
  '실리콘 코킹': {
    title: ['Silicone sealing', 'シリコンコーキング', '硅胶密封', 'Sellado de silicona', 'Trám silicone'],
    note: [
      'Average for indoor and exterior work. Locate any leak before resealing.',
      '室内外の作業の平均です。水漏れがあれば先に原因を調べてください。',
      '含室内外项目的平均价，如漏水请先查明原因。',
      'Media de trabajos interiores y exteriores. Localiza la fuga antes de volver a sellar.',
      'Trung bình cho cả trong và ngoài nhà. Tìm nguyên nhân rò trước khi trám lại.',
    ],
    source: 'Soomgo',
  },
  '타일 약 18장 부분 교체 사례': {
    title: [
      'About 18 tiles replaced',
      'タイル約18枚の交換例',
      '更换约 18 块瓷砖案例',
      'Ejemplo de unas 18 baldosas',
      'Ví dụ thay khoảng 18 viên gạch',
    ],
    note: [
      'Single Suwon job for loose and cracked tiles. Do not treat it as a unit price.',
      '水原市で浮きや割れを補修した1件の予算です。枚単価には換算できません。',
      '水原市一例松动、开裂瓷砖更换预算，不可折算为单价。',
      'Un caso en Suwon con baldosas sueltas y rotas. No representa un precio unitario.',
      'Một ca gạch bong và nứt ở Suwon. Không dùng làm đơn giá mỗi viên.',
    ],
    source: 'Jipgo Suwon · Soomgo',
  },
}

// Source prices use Korean ten-thousands and thousands. Preserve ranges and
// distinguish published averages from fixed or starting rates.
export function localPrice(word: string, lang: Lang) {
  if (lang === 'ko') return word
  const prefix: Six = word.startsWith('평균')
    ? ['평균', 'Avg.', '平均', '平均', 'Media', 'TB']
    : word.startsWith('기본')
      ? ['기본', 'Base', '基本', '基础', 'Base', 'Cơ bản']
      : ['', '', '', '', '', '']
  const units = word
    .replace(/평균|기본|원|\s/g, '')
    .split('~')
    .map((part) => {
      const parts = part.match(/^(?:(\d+)만)?(?:(\d+)천)?(\d+)?$/)
      if (!parts) throw Error('Invalid catalog amount')
      return money(lang, Number(parts[1] || 0) * 10000 + Number(parts[2] || 0) * 1000 + Number(parts[3] || 0))
    })
  return [local(lang, prefix), units.join('–')].filter(Boolean).join(' ')
}

export function costsFor(kind: Kind, answer: number, country: string, lang: Lang) {
  if (country === 'US') return usCosts(kind, answer, lang)
  if (!koreanMarket(country) || (kind === 'drain' && answer > 0) || (kind === 'window' && answer === 1))
    return []
  return (serviceCosts[kind] ?? [])
    .filter(
      (_, i) =>
        (kind !== 'electric' || answer === -1 || i === (answer === 1 ? 0 : 1)) &&
        (kind !== 'fixture' || answer === -1 || (answer === 0 ? i === 0 : i > 0)),
    )
    .flatMap((c) => {
      if (lang === 'ko') return [c]
      const row = copy[c.label]
      return row
        ? [
            {
              ...c,
              label: local(lang, [c.label, ...row.title]),
              note: local(lang, [c.note, ...row.note]),
              source: row.source,
              price: localPrice(c.price, lang),
            },
          ]
        : []
    })
}
