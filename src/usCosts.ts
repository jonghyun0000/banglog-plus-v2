import { emergency, getTrade, type Kind } from './guide'
import type { Lang, Words } from './locale'
import { local } from './market'
import type { UsArea } from './geo'

type Rate = [number, number, string, Words]
const angi = 'https://www.angi.com/articles/'
const home = 'https://homeguide.com/costs/'
const sj = 'https://proplumbersanjose.com/plumbing-cost-san-jose/'
const otp = 'https://www.otp-inc.com/pricing'
export const bea = 'https://www.bea.gov/data/prices-inflation/regional-price-parities-state-and-metro-area'
const rates: Partial<Record<Kind, Rate>> = {
  leak: [
    100,
    500,
    angi + 'how-find-leak.htm',
    [
      '누수 탐지 · 수리 별도',
      'Leak detection only',
      '漏水調査のみ',
      '仅漏水检测',
      'Solo detección de fugas',
      'Chỉ dò rò rỉ',
    ],
  ],
  wallpaper: [
    1,
    4,
    angi + 'how-much-does-it-cost-hang-wallpaper.htm',
    [
      '새 벽지 시공 공임 / ft²',
      'Wallpaper installation labor / ft²',
      '壁紙施工費 / ft²',
      '贴壁纸人工 / ft²',
      'Mano de obra de empapelado / ft²',
      'Công dán giấy / ft²',
    ],
  ],
  drain: [
    100,
    275,
    home + 'drain-cleaning-cost',
    [
      '배수구 한 곳 뚫기',
      'One drain clearing',
      '排水口1か所',
      '单个下水口疏通',
      'Desatasco de un desagüe',
      'Thông một ống thoát',
    ],
  ],
  floor: [
    200,
    1000,
    angi + 'floor-repair-cost.htm',
    [
      '바닥 긁힘·찍힘 수리',
      'Floor scratches or dents',
      '床の傷・へこみ補修',
      '地板划痕或凹痕修复',
      'Arañazos y golpes en el suelo',
      'Sửa vết xước hoặc lõm sàn',
    ],
  ],
  tile: [
    10,
    50,
    home + 'cost-to-repair-tile-and-grout',
    [
      '타일 수리 / ft²',
      'Tile repair / ft²',
      'タイル補修 / ft²',
      '瓷砖维修 / ft²',
      'Reparación de azulejos / ft²',
      'Sửa gạch / ft²',
    ],
  ],
  silicone: [
    50,
    200,
    home + 'bathtub-repair-cost',
    [
      '욕조 코킹 기준',
      'Tub resealing example',
      '浴槽の再シール例',
      '浴缸重新密封示例',
      'Ejemplo de sellado de bañera',
      'Ví dụ trám lại bồn tắm',
    ],
  ],
  moisture: [
    300,
    650,
    home + 'mold-inspection-cost',
    [
      '곰팡이 점검 · 제거 별도',
      'Mold inspection only',
      'カビ検査のみ',
      '仅霉菌检测',
      'Solo inspección de moho',
      'Chỉ kiểm tra nấm mốc',
    ],
  ],
  heating: [
    125,
    480,
    home + 'furnace-repair-service-cost',
    [
      '온풍 난방기 수리',
      'Furnace repair',
      '温風暖房機修理',
      '暖炉维修',
      'Reparación de calefacción de aire',
      'Sửa lò sưởi',
    ],
  ],
  electric: [
    100,
    200,
    home + 'electrician-cost-per-hour',
    [
      '전기기사 출장 · 첫 1시간',
      'Electrician visit · first hour',
      '電気工事士の訪問・最初の1時間',
      '电工上门首小时',
      'Electricista · primera hora',
      'Thợ điện · giờ đầu',
    ],
  ],
  fixture: [
    50,
    80,
    home + 'handyman-prices',
    [
      '개인 수리기사 공임 / 시간',
      'Independent handyman / hr',
      '個人業者 / 時間',
      '独立维修工 / 小时',
      'Técnico independiente / hora',
      'Thợ độc lập / giờ',
    ],
  ],
  window: [
    175,
    600,
    home + 'window-repair-cost',
    [
      '창문 한 짝 수리',
      'Repair per window',
      '窓1枚の修理',
      '每扇窗维修',
      'Reparación por ventana',
      'Sửa một cửa sổ',
    ],
  ],
  pest: [
    100,
    600,
    home + 'pest-control-prices',
    [
      '해충 방제 1회',
      'One pest treatment',
      '害虫駆除1回',
      '单次除虫',
      'Una intervención de plagas',
      'Diệt côn trùng một lần',
    ],
  ],
}
function job(kind: Kind, answer: number): Rate | undefined {
  if (
    emergency(kind, answer) ||
    (kind === 'window' && answer === 1) ||
    (kind === 'wallpaper' && answer === 2)
  )
    return
  if (kind === 'drain' && answer === 1)
    return [
      175,
      600,
      home + 'drain-cleaning-cost',
      [
        '여러 배수구·주 배관 청소',
        'Multiple drains or main line',
        '複数の排水口・主管清掃',
        '多处排水或主管疏通',
        'Varios desagües o tubería principal',
        'Nhiều ống thoát hoặc ống chính',
      ],
    ]
  if (kind === 'heating' && answer === 0)
    return [
      150,
      700,
      home + 'water-heater-repair-cost',
      [
        '탱크형 온수기 수리',
        'Tank water heater repair',
        '貯湯式給湯器の修理',
        '储水式热水器维修',
        'Reparación de calentador con tanque',
        'Sửa bình nước nóng có bồn',
      ],
    ]
  if (kind === 'fixture' && answer === 0)
    return [
      70,
      130,
      home + 'appliance-repair-costs',
      [
        '가전 출장비 · 수리 별도',
        'Appliance visit only',
        '家電訪問費のみ',
        '仅家电上门费',
        'Solo visita para electrodoméstico',
        'Chỉ phí đến kiểm tra thiết bị',
      ],
    ]
  return rates[kind]
}
const usd = (n: number) =>
  '$' + n.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2 })
const range = (lo: number, hi: number) => usd(lo) + '–' + usd(hi)
export function usCosts(input: Kind, answer: number, lang: Lang, area?: UsArea) {
  const kind = getTrade(input, answer)
  const rate = job(kind, answer)
  if (!rate) return []
  const [low, high, url, title] = rate
  const label = local(lang, title)
  const near = area?.santaClara && (kind === 'leak' || (kind === 'drain' && answer !== 1))
  const factor = (area?.rate ?? 100) / 100
  const adjust = (x: number) => Math.round(x * factor * (x < 10 ? 100 : 1)) / (x < 10 ? 100 : 1)
  const basis = near
    ? ([
        '산타클라라 카운티 공개 범위',
        'Santa Clara County published range',
        'サンタクララ郡の公開相場',
        '圣克拉拉县公开区间',
        'Precios publicados del condado de Santa Clara',
        'Khoảng giá công khai tại Santa Clara County',
      ] as const)
    : !area
      ? ([
          '미국 전국 참고가',
          'US national range',
          '米国の全国相場',
          '美国全国参考价',
          'Rango nacional de EE. UU.',
          'Giá tham khảo toàn Mỹ',
        ] as const)
      : area.metro
        ? ([
            '대도시권 물가 반영 추정',
            'Metro-adjusted estimate',
            '都市圏物価による推計',
            '按都会区物价估算',
            'Estimación metropolitana',
            'Ước tính theo vùng đô thị',
          ] as const)
        : ([
            '주 물가 반영 추정',
            'State-adjusted estimate',
            '州の物価による推計',
            '按州物价估算',
            'Estimación estatal',
            'Ước tính theo bang',
          ] as const)
  const first = {
    label,
    price: near ? (kind === 'leak' ? range(200, 650) : range(150, 450)) : range(adjust(low), adjust(high)),
    source: near ? 'PRO Plumbers of San Jose' : url.startsWith(angi) ? 'Angi' : 'HomeGuide',
    url: near ? sj : url,
    note: local(lang, basis),
    index: area && !near ? area.rate : undefined,
    base: range(low, high),
  }
  if (kind === 'wallpaper' && area?.market && ['41940', '41860'].includes(area.market)) {
    return [
      first,
      {
        ...first,
        source: 'Taskrabbit',
        label: local(lang, [
          '베이 지역 도배 평균 청구액',
          'SF Bay Area average installation invoice',
          'ベイエリアの壁紙施工平均請求額',
          '湾区壁纸施工平均账单',
          'Factura media en el área de la Bahía',
          'Hóa đơn trung bình vùng Vịnh',
        ]),
        price: '$243',
        url: 'https://www.taskrabbit.com/cost-guides/wallpapering',
        note: local(lang, [
          '면적·작업 범위가 다른 시공 사례 포함',
          'Includes jobs of varying sizes and scope',
          '施工面積・範囲が異なる事例を含みます',
          '含不同面积和施工范围的案例',
          'Incluye trabajos de distintos tamaños',
          'Gồm nhiều quy mô công việc',
        ]),
        index: undefined,
      },
    ]
  }
  if (area?.region !== 'San Jose, CA' || !['leak', 'drain'].includes(kind)) return [first]
  const scope: Words =
    kind === 'leak'
      ? [
          '누수 진단 첫 1시간',
          'First hour of leak diagnosis',
          '漏水調査の最初の1時間',
          '漏水诊断首小时',
          'Primera hora de detección de fugas',
          'Giờ đầu dò rò rỉ',
        ]
      : answer === 1
        ? [
            '청소구 접근 가능한 주 배관 100 ft 이내',
            'Main line up to 100 ft with cleanout access',
            '掃除口のある主管100 ft以内',
            '有清扫口的主管100 ft内',
            'Tubería principal hasta 100 ft con acceso',
            'Ống chính tối đa 100 ft có cửa làm sạch',
          ]
        : [
            '싱크·욕조·샤워 배관 50 ft 이내',
            'Sink, tub or shower line up to 50 ft',
            '流し・浴槽・シャワー配管50 ft以内',
            '水槽、浴缸或淋浴管道50 ft内',
            'Lavabo, bañera o ducha hasta 50 ft',
            'Ống bồn rửa, bồn tắm hoặc vòi sen tối đa 50 ft',
          ]
  return [
    first,
    {
      ...first,
      source: 'One Time Plumbing',
      label: local(lang, scope),
      note: '2026-12-08',
      url: otp,
      price: kind === 'leak' ? '$345' : answer === 1 ? '$445' : '$335',
      index: undefined,
    },
  ]
}
