import { langs, type Lang } from './locale'
import { regions } from './countries'
import type { Entry } from './state'
import type { Kind } from './guide'
import type { Wallpaper } from './pricing'

export type Six = readonly [string, string, string, string, string, string]
export const local = (lang: Lang, row: Six) => row[langs.indexOf(lang)]
export const money = (lang: Lang, amount: number) =>
  lang === 'ko'
    ? amount.toLocaleString('ko-KR') + '원'
    : new Intl.NumberFormat(lang, {
        style: 'currency',
        currency: 'KRW',
        currencyDisplay: 'narrowSymbol',
        maximumFractionDigits: 0,
      }).format(amount)

export const koreanMarket = (country: string) => country === 'KR'

export function countryName(country: string, lang: string) {
  if (!regions.has(country)) return ''
  return new Intl.DisplayNames([lang], { type: 'region', fallback: 'none' }).of(country) ?? ''
}

type Terms = [
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
  string,
]
const trades: Record<string, Terms> = {
  ko: [
    '도배',
    '바닥 수리',
    '타일 보수',
    '실리콘 시공',
    '곰팡이 점검',
    '누수 탐지',
    '배관 청소',
    '난방 수리',
    '전기 수리',
    '주택 수리',
    '창호 수리',
    '해충 방제',
    '주택 수리',
  ],
  ru: [
    'поклейка обоев',
    'ремонт пола',
    'ремонт плитки',
    'герметизация швов',
    'проверка плесени',
    'поиск утечек воды',
    'прочистка канализации',
    'ремонт отопления',
    'электрик',
    'ремонт квартир',
    'ремонт окон',
    'дезинсекция',
    'ремонт квартир',
  ],
  ar: [
    'تركيب ورق جدران',
    'إصلاح الأرضيات',
    'إصلاح البلاط',
    'سد الفواصل بالسيليكون',
    'فحص العفن',
    'كشف تسربات المياه',
    'تسليك المجاري',
    'صيانة التدفئة',
    'كهربائي',
    'صيانة منزلية',
    'إصلاح النوافذ',
    'مكافحة الحشرات',
    'صيانة منزلية',
  ],
  nl: [
    'behanger',
    'vloerreparatie',
    'tegelreparatie',
    'kitwerk',
    'schimmelinspectie',
    'lekdetectie',
    'riool ontstoppen',
    'verwarmingsmonteur',
    'elektricien',
    'klusbedrijf',
    'raamreparatie',
    'ongediertebestrijding',
    'klusbedrijf',
  ],
  tr: [
    'duvar kağıdı ustası',
    'zemin onarımı',
    'fayans tamiri',
    'silikon çekme',
    'küf tespiti',
    'su kaçağı tespiti',
    'gider açma',
    'ısıtma tamiri',
    'elektrikçi',
    'ev tamiri',
    'pencere tamiri',
    'haşere ilaçlama',
    'ev tamiri',
  ],
  hi: [
    'वॉलपेपर इंस्टॉलर',
    'फर्श की मरम्मत',
    'टाइल मरम्मत',
    'सिलिकॉन सीलिंग',
    'फफूंदी निरीक्षण',
    'पानी का रिसाव जांच',
    'नाली की सफाई',
    'हीटर की मरम्मत',
    'इलेक्ट्रीशियन',
    'घर की मरम्मत',
    'खिड़की मरम्मत',
    'कीट नियंत्रण',
    'घर की मरम्मत',
  ],
  pl: [
    'tapetowanie',
    'naprawa podłóg',
    'naprawa płytek',
    'silikonowanie',
    'ekspertyza pleśni',
    'lokalizacja wycieków wody',
    'udrażnianie rur',
    'naprawa ogrzewania',
    'elektryk',
    'złota rączka',
    'naprawa okien',
    'dezynsekcja',
    'złota rączka',
  ],
  ms: [
    'pemasangan kertas dinding',
    'pembaikan lantai',
    'pembaikan jubin',
    'silikon pengedap',
    'pemeriksaan kulat',
    'pengesanan kebocoran air',
    'saluran tersumbat',
    'pembaikan pemanas',
    'juruelektrik',
    'pembaikan rumah',
    'pembaikan tingkap',
    'kawalan perosak',
    'pembaikan rumah',
  ],

  en: [
    'wallpaper installer',
    'floor repair',
    'tile repair',
    'caulking service',
    'mold inspection',
    'water leak detection',
    'drain cleaning',
    'heating repair',
    'electrician',
    'home repair',
    'window repair',
    'pest control',
    'home repair',
  ],
  ja: [
    '壁紙張り替え',
    '床補修',
    'タイル補修',
    'コーキング工事',
    'カビ調査',
    '漏水調査',
    '排水管詰まり修理',
    '暖房修理',
    '電気工事店',
    '住宅修理',
    '窓修理',
    '害虫駆除',
    '住宅修理',
  ],
  zh: [
    '墙纸铺贴',
    '地板维修',
    '瓷砖维修',
    '密封胶施工',
    '霉菌检测',
    '漏水检测',
    '管道疏通',
    '供暖维修',
    '电工',
    '房屋维修',
    '门窗维修',
    '害虫防治',
    '房屋维修',
  ],
  'zh-Hant': [
    '壁紙施工',
    '地板維修',
    '磁磚修補',
    '矽利康施工',
    '除霉檢測',
    '抓漏',
    '通水管',
    '暖氣維修',
    '水電行',
    '居家修繕',
    '門窗維修',
    '除蟲',
    '居家修繕',
  ],
  es: [
    'instalación de papel pintado',
    'reparación de suelos',
    'reparación de azulejos',
    'sellado de juntas',
    'inspección de moho',
    'detección de fugas de agua',
    'desatascos',
    'reparación de calefacción',
    'electricista',
    'reparaciones del hogar',
    'reparación de ventanas',
    'control de plagas',
    'reparaciones del hogar',
  ],
  vi: [
    'thi công giấy dán tường',
    'sửa sàn nhà',
    'sửa gạch ốp lát',
    'thi công keo silicone',
    'xử lý nấm mốc',
    'dò tìm rò rỉ nước',
    'thông tắc cống',
    'sửa máy sưởi',
    'thợ điện',
    'sửa chữa nhà',
    'sửa cửa sổ',
    'diệt côn trùng',
    'sửa chữa nhà',
  ],
  fr: [
    'pose de papier peint',
    'réparation de sol',
    'réparation de carrelage',
    'réfection de joints silicone',
    'diagnostic moisissures',
    'recherche de fuite',
    'débouchage canalisation',
    'chauffagiste',
    'électricien',
    'dépannage maison',
    'réparation de fenêtres',
    'désinsectisation',
    'dépannage maison',
  ],
  de: [
    'Tapezierer',
    'Bodenreparatur',
    'Fliesenreparatur',
    'Silikonfugen erneuern',
    'Schimmelgutachter',
    'Leckortung',
    'Rohrreinigung',
    'Heizungsreparatur',
    'Elektriker',
    'Hausmeisterservice',
    'Fensterreparatur',
    'Schädlingsbekämpfung',
    'Hausmeisterservice',
  ],
  pt: [
    'instalação de papel de parede',
    'reparação de pisos',
    'reparação de azulejos',
    'vedação de silicone',
    'inspeção de mofo',
    'deteção de fugas de água',
    'desentupimento',
    'reparação de aquecimento',
    'eletricista',
    'reparos domésticos',
    'reparação de janelas',
    'controlo de pragas',
    'reparos domésticos',
  ],
  it: [
    'posa carta da parati',
    'riparazione pavimenti',
    'riparazione piastrelle',
    'sigillatura silicone',
    'ispezione muffa',
    'ricerca perdite acqua',
    'spurgo scarichi',
    'riparazione riscaldamento',
    'elettricista',
    'riparazioni casa',
    'riparazione finestre',
    'disinfestazione',
    'riparazioni casa',
  ],
  th: [
    'ติดวอลเปเปอร์',
    'ซ่อมพื้น',
    'ซ่อมกระเบื้อง',
    'ยาแนวซิลิโคน',
    'ตรวจเชื้อรา',
    'ตรวจหาน้ำรั่ว',
    'แก้ท่อตัน',
    'ซ่อมเครื่องทำความร้อน',
    'ช่างไฟฟ้า',
    'ซ่อมบ้าน',
    'ซ่อมหน้าต่าง',
    'กำจัดแมลง',
    'ซ่อมบ้าน',
  ],
  id: [
    'jasa pasang wallpaper',
    'perbaikan lantai',
    'perbaikan keramik',
    'jasa sealant',
    'pembersihan jamur',
    'deteksi kebocoran air',
    'saluran mampet',
    'servis pemanas',
    'teknisi listrik',
    'perbaikan rumah',
    'servis jendela',
    'pengendalian hama',
    'perbaikan rumah',
  ],
}
const tradeKeys: Kind[] = [
  'wallpaper',
  'floor',
  'tile',
  'silicone',
  'moisture',
  'leak',
  'drain',
  'heating',
  'electric',
  'fixture',
  'window',
  'pest',
  'unknown',
]

// International searches open a user-visible Maps URL. No request goes to the Korean provider endpoint.
export function overseasMap(country: string, region: string, kind: Kind) {
  const name = region.normalize('NFC').trim().replace(/ +/g, ' ')
  if (
    koreanMarket(country) ||
    !countryName(country, 'en') ||
    !/^[\p{L}\p{M}\p{Nd} .,'’·()-]{1,65}$/u.test(name) ||
    !/\p{L}/u.test(name) ||
    /\d{4}|(?:^| )\d+\s+[a-z]+\s+(street|road|ave|st|rd)\b/i.test(name)
  )
    return ''
  const language = ['TW', 'HK', 'MO'].includes(country)
    ? 'zh-Hant'
    : new Intl.Locale('und-' + country).maximize().language
  const native = Object.hasOwn(trades, language) ? trades[language] : trades.en
  const term = native[tradeKeys.indexOf(kind)]
  const place = countryName(country, language)
  const url = new URL('https://www.google.com/maps/search/')
  url.searchParams.set('api', '1')
  url.searchParams.set('query', [place, name, term].join(' '))
  return url.href
}

export type Roll = { widthCm: number; lengthM: number }
export function koreanRoll(paper: Wallpaper): Roll {
  return paper.material === '합지' ? { widthCm: 93, lengthM: 17.75 } : { widthCm: 106, lengthM: 15.6 }
}

export function needed(size: Entry['size'], scope: Entry['scope'], roll: Roll) {
  const { width, height, depth, damageCm } = size
  const whole = scope === 'room'
  if (scope === 'patch') {
    if (!(damageCm >= 1 && damageCm <= 50)) return null
    const side = damageCm + 4
    return { area: (side / 100) ** 2, side, strips: 0, rolls: 0 }
  }
  if (![width, height, ...(whole ? [depth] : [])].every((n) => Number.isFinite(n) && n > 0)) return null
  const area = (whole ? 2 * (width + depth) : width) * height
  if (!(roll.widthCm >= 1 && roll.widthCm <= 300 && roll.lengthM >= 1 && roll.lengthM <= 100)) {
    return { area, side: 0, strips: 0, rolls: 0 }
  }
  const stripsFor = (metres: number) =>
    Math.ceil(Math.round(metres * 1000) / Math.round(roll.widthCm * 10))
  const strips = whole ? 2 * (stripsFor(width) + stripsFor(depth)) : stripsFor(width)
  const perRoll = Math.floor(Math.round(roll.lengthM * 1000) / (Math.round(height * 1000) + 100))
  return { area, side: 0, strips, rolls: perRoll > 0 ? Math.ceil(strips / perRoll) : 0 }
}

// Read ungrouped, user-entered figures in the currency's minor units. No prices
// are inferred here. An empty extra-cost field means the total is still unknown.
export function simulateCost(currency: string, quantity: number, price: string, extras: string) {
  if (!currency || !Number.isSafeInteger(quantity) || quantity <= 0) return null
  const digits =
    new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions()
      .maximumFractionDigits ?? 2
  const factor = 10 ** digits
  function minor(raw: string) {
    const parts = raw.trim().match(/^(\d{1,12})(?:[.,](\d+))?$/)
    if (!parts || (parts[2]?.length ?? 0) > digits) return NaN
    return Number(parts[1]) * factor + Number((parts[2] ?? '').padEnd(digits, '0'))
  }
  const materials = minor(price) * quantity
  if (!Number.isSafeInteger(materials)) return null
  if (!extras.trim()) return { materials: materials / factor, total: null }
  const total = materials + minor(extras)
  if (!Number.isSafeInteger(total)) return null
  return { materials: materials / factor, total: total / factor }
}
