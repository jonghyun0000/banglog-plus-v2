// Prices are KRW snapshots from product pages, not a live quote. See docs/pricing.md.
export const priceCheckedOn = '2026-12-12'

export type Wallpaper = {
  id: string
  brand: string
  name: string
  code: string
  tone: string
  texture: string
  material: '합지' | '실크'
  hex: string
  price: number
  unit: string
  url: string
  note: string
}

const rolls = {
  합지: { width: 930, length: 17750, size: '93cm × 17.75m' },
  실크: { width: 1060, length: 15600, size: '106cm × 15.6m' },
} as const

function product(
  page: number,
  code: string,
  series: '휘앙세 93' | '디아망' | '베스트',
  texture: string,
  tone: string,
  hex: string,
  price: number,
): Wallpaper {
  const material = series === '휘앙세 93' ? '합지' : '실크'
  return {
    id: code,
    code,
    brand: 'LX Z:IN ' + series,
    name: texture + ' ' + tone,
    texture,
    tone,
    material,
    hex,
    price,
    unit: '1롤',
    url: 'https://macodi.co.kr/product/' + page + '/',
    note: material + ' · ' + rolls[material].size + ' · 마코디 공급가, 배송비 별도',
  }
}

// Hex values illustrate color names. They are not manufacturer swatch measurements.
export const wallpapers: Wallpaper[] = [
  product(77129, '49611-01', '휘앙세 93', '리얼 회벽', '퓨어 화이트', '#f5f4ef', 27610),
  product(77108, '49581-02', '휘앙세 93', '베이직', '페일 아이보리', '#f1ebdd', 26620),
  product(77176, '49619-01', '휘앙세 93', '격자 직조', '우유 크림', '#f5efdf', 18810),
  product(77137, '49611-03', '휘앙세 93', '리얼 회벽', '크림', '#eee3cd', 27610),
  product(77178, '49615-03', '휘앙세 93', '포근 코튼', '주말 햇살 베이지', '#dbccb6', 27610),
  product(77122, '49598-03', '휘앙세 93', '톡톡 패브릭', '미들 그레이', '#b6b6b4', 27610),
  product(77229, '49615-05', '휘앙세 93', '포근 코튼', '모래 그레이', '#ccc6bb', 27610),
  product(77219, '49577-18', '휘앙세 93', '포근 직물', '베이비 블루', '#c6dce8', 27610),
  product(77195, '49617-04', '휘앙세 93', '텍스처 패브릭', '스카이 민트', '#c6e3dc', 27610),
  product(76798, '82601-01', '베스트', '디아 회벽', '퓨어화이트', '#f8f8f5', 40590),
  product(75318, 'PR002-12', '디아망', '회벽', '크림화이트', '#f3ecdc', 61380),
  product(75315, 'PR002-02', '디아망', '회벽', '베이지', '#dacfbc', 61380),
  product(75316, 'PR002-13', '디아망', '회벽', '블랑그레이', '#d6d6d3', 61380),
  product(76706, 'PR057-02', '디아망', '부클', '그레이 울', '#b8b5b0', 61380),
]

const tones = [
  /그레이|회색|회백|grey|gray/i,
  /베이지|beige/i,
  /민트|녹색|초록|연두|green|mint/i,
  /파랑|파란|푸른|청색|하늘색|블루|blue/i,
  /아이보리|상아|미색|ivory/i,
  /크림|cream|오프화이트|off[ -]?white/i,
  /하양|하얀|흰|백색|화이트|white/i,
]

const textures = [
  /패브릭|직물|직조|코튼|린넨|리넨|부클|실짜임|천 느낌|fabric|linen|woven/i,
  /회벽|미장|거친|스톤|석재|시멘트|콘크리트|plaster|stone|stucco/i,
  /베이직|매끈|무지|평평|민무늬|smooth|plain/i,
]

function rgb(hex?: string) {
  if (!hex || !/^#[\da-f]{6}$/i.test(hex)) return
  const n = Number.parseInt(hex.slice(1), 16)
  return [n >> 16, (n >> 8) & 255, n & 255] as const
}

// Rank within this limited catalogue. Never express this score as a probability.
export function matchWallpapers(tone: string, texture: string, hex?: string): Wallpaper[] {
  const toneGroup = tones.find((p) => p.test(tone))
  const textureGroup = textures.find((p) => p.test(texture))
  const material = /실크|silk/i.test(texture)
    ? '실크'
    : /합지|paper-backed/i.test(texture)
      ? '합지'
      : undefined
  const sample = rgb(hex)
  function score(paper: Wallpaper) {
    let value = 0
    if (toneGroup?.test(paper.tone)) value += 5
    if (textureGroup?.test(paper.texture)) value += 3
    if (paper.material === material) value += 4
    if (texture.includes(paper.texture)) value += 1
    if (sample) {
      const swatch = rgb(paper.hex)!
      const distance = Math.hypot(sample[0] - swatch[0], sample[1] - swatch[1], sample[2] - swatch[2])
      value += 4 * Math.exp(-distance / 42)
    }
    return value
  }
  return [...wallpapers].sort((a, b) => score(b) - score(a))
}

export type Estimate = {
  id: 'patch' | 'wall' | 'room'
  title: string
  low: number
  high: number
  area: number
  detail: string
  note: string
  source: string
  url: string
  quoteOnly: boolean
}

export type EstimateInput = {
  width: number
  height: number
  depth: number
  damageCm: number
  wallpaper?: Wallpaper
}

const laborSource = { source: '수링 도배 시공료', url: 'https://www.suring1125.com/price' }
const glueSource = {
  source: 'HIIC 벽지 보수용 접착제',
  url: 'https://www.hiic.kr/goods/goods_view.php?goodsNo=1000006327',
}
const gluePrice = 4620
const won = (n: number) => n.toLocaleString('ko-KR') + '원'
const valid = (n: number) => Number.isFinite(n) && n > 0 && n <= 1000
const surface = (n: number) => Math.round(n * 10000) / 10000

function laborPrice(kind: 'wall' | 'room', area: number, material: Wallpaper['material']) {
  const silk = material === '실크'
  if (kind === 'wall') return area <= 16.5 ? (silk ? 250000 : 200000) : undefined
  if (area <= 10) return silk ? 400000 : 380000
  if (area <= 16.5) return silk ? 450000 : 430000
  if (area <= 33) return silk ? 900000 : 860000
}

/** Width, depth, height in metres, damageCm is the long side in centimetres.
 * The area of a room estimate means the four walls. Labour uses floor area.
 * Never present quoteOnly rows as free. Both range fields are placeholders there.
 */
export function estimateRepairs({
  width,
  height,
  depth,
  damageCm,
  wallpaper,
}: EstimateInput): Estimate[] {
  const selected = wallpapers.find((w) => w.id === wallpaper?.id) ?? wallpapers[0]!
  const roll = rolls[selected.material]
  const patchFits = valid(damageCm) && damageCm <= 50
  const patch: Estimate = {
    id: 'patch',
    title: '셀프 부분 보수',
    ...glueSource,
    area: valid(damageCm) ? surface(((damageCm + 4) / 100) ** 2) : 0,
    low: patchFits ? gluePrice : 0,
    high: patchFits ? gluePrice + selected.price : 0,
    quoteOnly: !patchFits,
    detail: patchFits
      ? '남은 벽지가 있으면 접착제 ' + won(gluePrice) + ', 새로 사면 ' + selected.code + ' 1롤 추가'
      : '손상 길이 1~50cm의 작은 보수만 계산해요.',
    note: patchFits
      ? '사방 2cm 여유 기준 약 ' +
        (damageCm + 4).toFixed(1).replace(/\.0$/, '') +
        'cm 정사각형을 준비하세요. 도구·배송비 별도.'
      : '실제 손상 범위와 바탕면을 확인한 뒤 견적을 받으세요.',
  }
  function install(id: 'wall' | 'room'): Estimate {
    const whole = id === 'room'
    const title = whole ? '방 전체 도배' : '한 면 도배'
    const wallSizeValid = valid(width) && valid(height) && (!whole || valid(depth))
    const area = wallSizeValid ? surface((whole ? 2 * (width + depth) : width) * height) : 0
    const floor = wallSizeValid ? surface(width * depth) : 0
    const labor = laborPrice(id, whole ? floor : area, selected.material)
    // Integer millimetres avoid an extra strip at exact roll-width boundaries.
    const strips = (m: number) => Math.ceil(Math.round(m * 1000) / roll.width)
    const perRoll = Math.floor(roll.length / (Math.round(height * 1000) + 100))
    if (!wallSizeValid || !area || (whole && !floor) || !labor || perRoll < 1) {
      return {
        id,
        title,
        ...laborSource,
        area,
        low: 0,
        high: 0,
        quoteOnly: true,
        detail: '현장 견적 필요',
        note: '한 면은 벽 16.5㎡, 방 전체는 바닥 33㎡까지 계산해요. 입력한 치수도 확인해 주세요.',
      }
    }
    const stripCount = whole ? 2 * (strips(width) + strips(depth)) : strips(width)
    const count = Math.ceil(stripCount / perRoll)
    const low = labor + count * selected.price
    const high = low + selected.price
    const scope = whole ? '바닥 ' + floor + '㎡ 기준 · 천장 제외' : '한 면 ' + area + '㎡ 기준'
    return {
      id,
      title,
      ...laborSource,
      area,
      low,
      high,
      quoteOnly: false,
      detail:
        selected.material + ' 시공료 ' + won(labor) + ' + 벽지 ' + count + '~' + (count + 1) + '롤',
      note: scope + '. 상한은 예비 1롤 포함 가정이에요. 배송·철거·바탕 보수비 별도.',
    }
  }
  return [patch, install('wall'), install('room')]
}
