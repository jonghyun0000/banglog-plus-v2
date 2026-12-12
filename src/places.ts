export type Place = { name: string; address: string; url: string; phone?: string }
export type PlaceResults = { places: Place[]; provider: string }

export const placeKeywords = {
  wallpaper: '도배',
  floor: '장판 시공',
  tile: '타일 보수',
  silicone: '실리콘 시공',
  moisture: '누수 곰팡이 점검',
  leak: '누수탐지',
  drain: '하수구 배관',
  heating: '보일러 수리',
  electric: '전기수리',
  fixture: '주택수리',
  window: '창호수리',
  pest: '방역업체',
  unknown: '집수리',
} as const

// Only administrative areas may leave the device, never a street or unit number.
const aliases = [
  '서울 서울시 서울특별시',
  '부산 부산시 부산광역시',
  '대구 대구시 대구광역시',
  '인천 인천시 인천광역시',
  '광주 광주광역시',
  '대전 대전시 대전광역시',
  '울산 울산시 울산광역시',
  '세종 세종시 세종특별자치시',
  '경기 경기도',
  '강원 강원도 강원특별자치도',
  '충북 충청북도',
  '충남 충청남도',
  '전북 전라북도 전북특별자치도',
  '전남 전라남도',
  '경북 경상북도',
  '경남 경상남도',
  '제주 제주도 제주특별자치도',
]
const provinces = new Map(
  aliases.flatMap((row) => row.split(' ').map((word) => [word, row.split(' ')[0]] as const)),
)
export function regionToken(token: string) {
  return provinces.get(token) ?? token
}

export function validRegion(raw: string) {
  if (
    raw.length > 35 ||
    !/^[가-힣0-9 ]+$/.test(raw) ||
    /무시|지시|명령|프롬프트|요청|검색|비밀|출력|입력|아파트|빌딩|번지|오피스텔/.test(raw)
  )
    return false
  const words = raw.trim().split(/ +/)
  if (provinces.has(words[0])) words.shift()
  if (words.length > 4) return false
  let previous = 0
  for (const word of words) {
    const rank = /^[가-힣]{1,6}시$/.test(word)
      ? 1
      : /^[가-힣]{1,6}[군구]$/.test(word)
        ? 2
        : /^[가-힣]{1,7}(?:[1-9][0-9]?)?[읍면동]$/.test(word)
          ? 3
          : /^[가-힣]{1,7}리$/.test(word) && previous === 3
            ? 4
            : 0
    if (rank <= previous) return false
    previous = rank
  }
  return true
}
