import type { Diagnosis } from './diagnosis'
import { urgentText } from './triageSignals'
export type Kind = Diagnosis['kind']
export type Guide = {
  name: string
  desc: string
  trade: string
  question: string
  options: [string, string, string]
  first: [string, string, string]
  after: [string, string]
  photo?: string
  box?: Diagnosis['box']
}
export const guides: Record<Kind, Guide> = {
  wallpaper: {
    name: '벽지 손상',
    desc: '찢어짐, 들뜸, 벗겨짐',
    trade: '도배 업체',
    photo: 'wallpaper',
    box: [44, 29, 43, 36],
    question: '벽지와 주변 벽은 어떤 상태인가요?',
    options: [
      '마르고 표면만 손상됐어요',
      '축축하거나 얼룩이 있어요',
      '바탕까지 손상됐거나 잘 모르겠어요',
    ],
    first: [
      '떨어진 조각과 남은 벽지를 보관하세요.',
      '덧붙이기 전에 물이 스며든 원인을 확인하세요.',
      '뜯어내지 말고 벽 안쪽과 바탕면 점검을 요청하세요.',
    ],
    after: [
      '손상 길이를 재고 같은 벽지의 여분이나 시공 품번을 확인하세요.',
      '작은 손상은 남은 조각을 맞춰 보세요. 색 차이가 크면 한 면 시공도 비교하세요.',
    ],
  },
  leak: {
    name: '천장·벽 누수',
    desc: '물 얼룩, 물방울, 벽지 변색',
    trade: '누수 탐지',
    photo: 'leak',
    box: [4, 12, 78, 48],
    question: '지금 물이 떨어지거나 번지고 있나요?',
    options: ['마른 얼룩만 남았어요', '계속 젖거나 물이 떨어져요', '전등 근처가 젖거나 천장이 처져요'],
    first: [
      '얼룩 가장자리와 발견 시간을 기록하고 관리실에 원인 점검을 요청하세요.',
      '젖은 곳을 피해 관리실이나 건물 담당자에게 바로 알려 주세요.',
      '젖은 스위치나 전등은 만지지 마세요. 처진 천장 아래를 벗어나 안전한 곳에서 긴급 점검을 요청하세요.',
    ],
    after: [
      '윗집 배관, 공용 배관, 외벽 등 여러 원인이 있어요. 관리실과 함께 확인하기 전에는 특정 세대가 원인이라고 단정할 수 없어요.',
      '원인을 수리한 뒤 건조와 재발 여부를 확인하세요. 그다음 손상된 벽지의 복구 범위를 정하세요.',
    ],
  },
  drain: {
    name: '배수구 막힘',
    desc: '느린 배수, 역류, 악취',
    trade: '배관 하수구 뚫음',
    photo: 'drain',
    box: [16, 25, 69, 53],
    question: '물이 안 내려가는 곳이 어디인가요?',
    options: ['한 곳만 느려요', '여러 곳이 동시에 막혔어요', '오수가 올라오거나 넘쳐요'],
    first: [
      '해당 설비 사용을 멈추고 거름망 위에 눈에 보이는 이물질이 있는지 확인하세요.',
      '추가로 물을 흘려보내지 말고 관리실에 공용 배관 점검을 요청하세요.',
      '물 사용을 멈추고 오수에 닿지 않는 곳으로 이동하세요. 아이와 반려동물 접근을 막고 긴급 출동을 요청하세요.',
    ],
    after: [
      '약품을 섞거나 고인 물에 새 약품을 붓지 마세요. 이미 쓴 제품이 있다면 기사에게 알려 주세요.',
      '막힌 곳의 수와 역류 시점, 냄새가 나는 위치를 기록해 배관 기사에게 전달하세요.',
    ],
  },
  moisture: {
    name: '곰팡이·결로',
    desc: '검은 반점, 습기, 냄새',
    trade: '결로 곰팡이 점검',
    photo: 'moisture',
    box: [13, 42, 66, 23],
    question: '습기나 얼룩은 언제 눈에 띄나요?',
    options: ['추운 날 창가에 생겨요', '벽이나 천장이 계속 젖어요', '검은 반점이 번져요'],
    first: [
      '창가의 결로 시간과 실내 습도를 기록하고 환기 상태를 확인하세요.',
      '표면을 덮기 전에 누수나 배관 문제부터 확인하세요.',
      '반점을 마른 솔로 문지르거나 페인트로 덮지 마세요. 주변을 피하고 점검을 요청하세요.',
    ],
    after: [
      '사진만으로 곰팡이나 원인을 확정할 수 없어요. 누수와 환기·단열 상태를 함께 확인하세요.',
      '수분 유입을 막고 건조 상태를 확인한 후 손상된 마감재 교체 여부를 정하세요.',
    ],
  },
  floor: {
    name: '바닥·장판',
    desc: '긁힘, 찍힘, 들뜸',
    trade: '마루 장판 수리',
    photo: 'floor',
    box: [17, 43, 63, 29],
    question: '바닥이 들리거나 젖어 있나요?',
    options: ['표면만 긁혔어요', '일부가 깊이 파였어요', '들뜨거나 물기가 있어요'],
    first: [
      '긁힌 부분과 바닥 무늬를 함께 촬영하세요.',
      '파인 곳을 밟지 않게 표시하고 부분 교체가 가능한지 확인하세요.',
      '해당 구간의 통행을 줄이고 누수와 바닥 들뜸 점검을 요청하세요.',
    ],
    after: [
      '장판, 강마루, 원목마루에 따라 수리 자재가 달라요. 시공 기록에서 자재명을 찾으세요.',
      '잔여 자재 유무와 교체 면적을 함께 알려 부분 수리와 교체 견적을 비교하세요.',
    ],
  },
  tile: {
    name: '타일 파손',
    desc: '금, 깨짐, 들뜸',
    trade: '타일 보수',
    photo: 'tile',
    box: [8, 26, 85, 40],
    question: '주변 타일도 함께 손상됐나요?',
    options: ['한 장에만 금이 있어요', '여러 장에 금이 이어져요', '들뜨거나 조각이 떨어져요'],
    first: [
      '해당 면을 건드리지 말고 금이 보이는 타일의 개수와 크기를 기록하세요.',
      '바탕면까지 확인할 수 있도록 인접한 줄눈과 균열을 함께 촬영하세요.',
      '낙하나 베임 우려가 있어요. 가까이 가지 말고 관리실에 긴급 점검을 요청하세요.',
    ],
    after: [
      '타일을 두드리거나 뜯지 말고 전문가에게 접착 상태와 바탕면 점검을 요청하세요.',
      '남은 타일의 규격과 색상, 철거·폐기 포함 여부를 확인하세요.',
    ],
  },
  heating: {
    name: '보일러·난방',
    desc: '온수 불량, 난방 중단',
    trade: '보일러 수리',
    photo: 'heating',
    question: '어떤 문제가 있나요?',
    options: ['온수만 안 나와요', '난방도 멈췄어요', '가스 냄새가 나거나 경보가 울려요'],
    first: [
      '다른 수전에서도 같은 증상이 있는지 기억나는 범위에서 확인하세요.',
      '보일러 외부 화면에 표시된 오류 코드와 모델명을 기록하세요.',
      '스위치나 불을 사용하지 말고 즉시 밖으로 대피하세요. 안전한 장소에서 119에 신고하세요.',
    ],
    after: [
      '기기 커버를 열거나 배관을 직접 조정하지 마세요.',
      '제조사 서비스센터에 오류 코드와 증상 발생 시점을 전달하고 출장비와 점검비를 구분해 물어보세요.',
    ],
  },
  electric: {
    name: '전기·조명',
    desc: '정전, 깜빡임, 콘센트 이상',
    trade: '전기 수리',
    photo: 'electric',
    question: '전기 이상과 함께 어떤 징후가 있나요?',
    options: ['조명 한 곳만 안 켜져요', '여러 곳에 전기가 안 들어와요', '탄 냄새·불꽃·물기가 있어요'],
    first: [
      '해당 조명의 사용을 중지하고 등기구를 분리하지 마세요.',
      '건물 정전 안내를 확인하고 관리실에 영향 범위를 알려 주세요.',
      '설비나 스위치에 손대지 말고 떨어지세요. 연기나 불꽃 등 긴급 위험이 있으면 대피한 뒤 119에 신고하세요.',
    ],
    after: [
      '전선이나 분전반을 직접 만지지 말고 전기 담당자의 점검을 받으세요.',
      '정전 범위와 발생 시간, 이상 징후를 함께 전달하세요.',
    ],
  },
  silicone: {
    name: '실리콘·줄눈',
    desc: '벌어짐, 갈라짐, 변색',
    trade: '실리콘 코킹',
    question: '틈 주변에 어떤 증상이 있나요?',
    options: ['표면만 갈라졌어요', '틈으로 물이 새요', '검은 얼룩이나 냄새가 나요'],
    first: [
      '갈라진 구간의 길이와 위치를 기록하세요.',
      '물 사용을 줄이고 누수 경로부터 점검받으세요.',
      '기존 실리콘을 덮지 말고 습기 원인을 점검하세요.',
    ],
    after: [
      '접합부가 움직이거나 내부가 젖었는지 전문가에게 확인하세요.',
      '원인 해결 후 기존 자재 제거와 건조 시간이 견적에 포함되는지 물어보세요.',
    ],
  },
  fixture: {
    name: '가전·가구·설비',
    desc: '옵션 가전, 문짝, 수전',
    trade: '가구 가전 수리',
    question: '어느 부분에 문제가 생겼나요?',
    options: ['가전이 작동하지 않아요', '가구나 수전이 고장 났어요', '넘어지거나 떨어질 위험이 있어요'],
    first: [
      '사용을 멈추고 제품명과 외부에 보이는 오류 표시를 기록하세요.',
      '고장 난 부분에 힘을 가하지 말고 해당 부위와 전체 모습을 기록하세요.',
      '가구를 직접 받치지 말고 안전한 거리로 이동해 관리 담당자에게 알려 주세요.',
    ],
    after: [
      '기본 옵션인지와 구입 기록, 제조사 보증기간을 확인하세요.',
      '모델명 또는 부속 규격과 함께 수리 가능 여부와 교체 비용을 문의하세요.',
    ],
  },
  window: {
    name: '창문·문·잠금장치',
    desc: '창호, 방충망, 도어록',
    trade: '창호 문 수리',
    question: '어떤 부분이 불편한가요?',
    options: ['문이나 창이 잘 안 닫혀요', '도어록·잠금에 문제가 있어요', '유리나 창틀이 흔들려요'],
    first: [
      '무리하게 여닫지 말고 걸리는 위치와 틈을 기록하세요.',
      '비밀번호를 공유하지 말고 관리실이나 제조사에 점검을 요청하세요.',
      '낙하 위험이 있어요. 창가에서 물러나 주변 접근을 막고 관리실에 즉시 알려 주세요.',
    ],
    after: [
      '안쪽에서 안전하게 보이는 범위만 기록하고 외부로 몸을 내밀지 마세요.',
      '제품 규격을 확인하고 출장비와 부품 교체비를 구분해 문의하세요.',
    ],
  },
  pest: {
    name: '해충·방역',
    desc: '벌레, 유입 흔적, 소독',
    trade: '해충 방역',
    question: '어디에서 발견했나요?',
    options: ['한 공간에서만 봤어요', '여러 곳에서 반복돼요', '공용 공간에서도 보여요'],
    first: [
      '직접 만지지 말고 발견 위치와 시간대를 기록하세요.',
      '발견된 공간과 횟수를 적고 전문 방역 점검을 요청하세요.',
      '이웃과 공용부에 같은 현상이 있는지 관리실에 확인하세요.',
    ],
    after: [
      '음식물과 쓰레기를 밀폐하고 임의로 살충제를 혼합하지 마세요.',
      '유입 경로 점검과 재방문이 비용에 포함되는지 확인하세요.',
    ],
  },
  unknown: {
    name: '기타 생활 문제',
    desc: '소음, 악취 등 직접 설명',
    trade: '주택 수리',
    question: '문제가 어떻게 나타나나요?',
    options: ['한 곳에서 발생해요', '반복되거나 여러 곳에 생겨요', '즉각적인 위험이 있어요'],
    first: [
      '처음 발견한 시간과 발생 위치를 기록하세요.',
      '반복되는 시간과 영향을 받는 장소를 정리해 관리실에 알려 주세요.',
      '위험한 곳을 벗어나 안전한 장소로 이동하세요. 긴급한 상황이면 119에 신고하세요.',
    ],
    after: [
      '무리해서 고장 부위를 만지거나 분해하지 마세요.',
      '관리실이나 건물 담당자에게 점검 가능한 시간과 확인할 항목을 문의하세요.',
    ],
  },
}
export const kinds = Object.keys(guides) as Kind[]
export const emergency = (kind: Kind, answer: number) =>
  answer === 2 &&
  ['heating', 'electric', 'tile', 'window', 'fixture', 'leak', 'drain', 'unknown'].includes(kind)
export const checkWater = (kind: Kind, answer: number) =>
  (['wallpaper', 'silicone', 'moisture'].includes(kind) && answer === 1) ||
  (kind === 'floor' && answer === 2)
export const getTrade = (kind: Kind, answer: number) => (checkWater(kind, answer) ? 'leak' : kind)
export function plan(kind: Kind, answer: number): string[] {
  const g = guides[kind]
  const first = g.first[answer] || g.first[0]
  if (emergency(kind, answer))
    return [
      first,
      '추가 사진을 찍으려고 다시 접근하지 마세요.',
      '안전이 확인된 뒤 관리 담당자에게 발생 위치와 시간을 전달하세요.',
    ]
  if (checkWater(kind, answer)) return [first, ...guides.leak.after]
  if (kind === 'wallpaper' && answer === 2)
    return [
      first,
      '습기와 벽면의 단단함을 전문가가 먼저 확인해야 해요.',
      '점검이 끝나기 전에는 기존 벽지를 떼거나 새 벽지를 덧대지 마세요.',
    ]
  return [first, ...g.after]
}
export function inferKind(note: string): Kind {
  if (/가스\s*(냄새|누출)|일산화탄소/.test(note)) return 'heating'
  if (/전기|감전|콘센트|전등|정전|형광등|조명|전구|불꽃|스파크|탄\s*냄새/.test(note)) return 'electric'
  if (/누수|윗집.*(물|새|젖)|물[이 ]*새|물[이 ]*떨어|천장.*(번|물|젖)|젖어|물샘/.test(note))
    return 'leak'
  if (/배수|싱크대|세면대|하수|역류|막혔|막힘|변기|안\s*내려/.test(note)) return 'drain'
  if (/곰팡|결로|습기|반점/.test(note)) return 'moisture'
  if (/벽지|도배/.test(note)) return 'wallpaper'
  if (/온수|난방|보일러/.test(note)) return 'heating'
  if (/장판|마루|바닥/.test(note)) return 'floor'
  if (/타일/.test(note)) return 'tile'
  if (/실리콘|줄눈/.test(note)) return 'silicone'
  if (/창문|창틀|유리|도어록|도어락|방충망|현관문/.test(note)) return 'window'
  if (/벌레|해충|바퀴벌레|모기|개미/.test(note)) return 'pest'
  if (/가전|가구|냉장고|세탁기|에어컨|수납장/.test(note)) return 'fixture'
  return 'unknown'
}
// Keep legacy callers on the same detector as the photo and text paths.
export const risk = urgentText
