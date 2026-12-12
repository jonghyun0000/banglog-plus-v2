import type { Diagnosis } from './diagnosis'

type ServiceCost = { label: string; price: string; note: string; source: string; url: string }

// Independent examples checked 2026-12-12, never additive or attributed to nearby providers.
export const serviceCosts: Partial<Record<Diagnosis['kind'], ServiceCost[]>> = {
  leak: [
    {
      label: '한 세대 누수 탐지',
      price: '30만 원',
      note: '천장·벽 누수의 위치와 원인을 찾는 비용이에요. 공용 배관 검사나 배관 수리, 마감 복구는 별도예요.',
      source: '청년배관 · 숨고 가격표',
      url: 'https://soomgo.com/single-match/services/886/register',
    },
    {
      label: '온수 배관 교체 사례',
      price: '80만 원',
      note: '부산 동구 아파트에서 노후 온수관 누수를 확인한 뒤 교체한 사례 예산이에요. 앞의 탐지비와 합산하지 마세요.',
      source: 'LEE · 숨고 시공 사례',
      url: 'https://soomgo.com/portfolio/detail/6b113c2a9d0276c254c83071',
    },
  ],
  drain: [
    {
      label: '배수구 한 곳 단순 막힘',
      price: '5만 원',
      note: '싱크대·변기·하수구 중 한 곳의 기본 작업이에요. 역류가 여러 곳에 생기면 공용 배관부터 점검받으세요.',
      source: '제로배관 · 숨고 가격표',
      url: 'https://soomgo.com/portfolio/detail/6ae58101a75d755f4af8f370',
    },
    {
      label: '욕실 바닥·싱크대 배관 막힘',
      price: '10만~15만 원',
      note: '서울 중랑구 업체의 한 곳 작업 기준이에요. 배관 길이와 필요한 장비에 따라 달라져요.',
      source: '하수구 요기요 · 숨고 가격표',
      url: 'https://soomgo.com/profile/users/6518720',
    },
  ],
  heating: [
    {
      label: '가정용 보일러 출장 점검',
      price: '2만 3천 원',
      note: '귀뚜라미 일반 가정용 기준으로 주말·공휴일·심야는 2만 6천 원이에요. 수리비와 부품비는 별도예요.',
      source: '귀뚜라미 서비스 요금',
      url: 'https://krb.co.kr/index.php?act=route&category=17286&identifier=search_ilist.php&mid=as02&type=customer',
    },
    {
      label: '보일러 수리',
      price: '평균 7만 원',
      note: '숨고에 공개된 건당 수리비는 3만~20만 원이에요. 부품값과 출장비 포함 여부를 확인하세요.',
      source: '숨고 보일러 수리비',
      url: 'https://soomgo.com/questions/2418',
    },
  ],
  electric: [
    {
      label: '정전·누전 점검과 긴급 조치',
      price: '34만 5천 원',
      note: '방문과 원인 진단, 긴급 조치가 포함돼요. 배선 교체나 야간·휴일 작업은 추가 비용이 들 수 있어요.',
      source: '집고 · 숨고 전기 가격표',
      url: 'https://soomgo.com/single-match/services/482/register',
    },
    {
      label: '기본 LED 방등 1개 교체',
      price: '8만 500원',
      note: '누전 등 위험이 없다고 확인된 경우의 제품·설치비예요. 천장 보강이나 기존 등 폐기비는 별도예요.',
      source: '집고 · 숨고 조명 가격표',
      url: 'https://soomgo.com/single-match/services/1461/register',
    },
  ],
  window: [
    {
      label: '창문 한 짝 부분 수리',
      price: '5만~15만 원',
      note: '경기 시흥의 손잡이·경첩·롤러 수리 예시예요. 깨진 유리나 창틀 교체는 따로 견적을 받아야 해요.',
      source: '미소 시흥 창호 비용',
      url: 'https://miso.kr/blog/시흥-샷시-교체-수리-비용',
    },
  ],
  fixture: [
    {
      label: '가전 유상 출장 점검',
      price: '기본 2만 8천 원',
      note: 'LG전자 평일 주간 기준이에요. 저녁·주말·공휴일·여름 성수기는 할증되며 부품비와 수리비는 별도예요.',
      source: 'LG전자 출장 서비스',
      url: 'https://www.lge.co.kr/support/service-engineer-reservation',
    },
    {
      label: '싱크대 경첩 수리 사례',
      price: '7만 원',
      note: '인천에서 주방 수납장 경첩을 수리한 업체의 사례 예산이에요. 경첩과 문짝 상태에 따라 달라져요.',
      source: '영광 집수리 · 숨고 시공 사례',
      url: 'https://soomgo.com/portfolio/detail/6afb82ed009b869f82434fe7',
    },
    {
      label: '세면대 수전 교체 공임 사례',
      price: '5만 원',
      note: '경기 고양에서 샤워 겸용 수전 하나를 교체한 사례예요. 수전 부품값은 제외한 금액이에요.',
      source: '벤트큐브 설비 · 숨고 시공 사례',
      url: 'https://soomgo.com/portfolio/detail/6b06ea2c0fd6f3d441e7f7fc',
    },
  ],
  pest: [
    {
      label: '바퀴벌레 방제',
      price: '8만 8천 원',
      note: '30평 미만 기준이에요. 해충 종류나 면적에 따라 다르고, 주말·공휴일·야간에는 추가 요금이 있어요.',
      source: '그린라인 · 숨고 가격표',
      url: 'https://soomgo.com/single-match/services/462/register',
    },
  ],
  moisture: [
    {
      label: '곰팡이 제거',
      price: '평균 20만 원',
      note: '여러 공간을 합친 건당 평균이에요. 먼저 누수·결로 원인을 확인하세요. 원인 수리비는 따로 확인해야 해요.',
      source: '숨고 곰팡이 제거 비용',
      url: 'https://soomgo.com/prices/곰팡이-제거',
    },
  ],
  floor: [
    {
      label: '장판 부분 보수 사례',
      price: '10만 원',
      note: '대전에서 소파를 옮기다 찢어진 장판을 같은 생산분으로 부분 교체한 사례 예산이에요.',
      source: '신신인테리어 · 숨고 시공 사례',
      url: 'https://soomgo.com/portfolio/detail/6a6b338bb91060dc2d542ae9?from=portfolio_detail',
    },
    {
      label: '마루 보수',
      price: '평균 25만 원',
      note: '마루 들뜸·변색 등 여러 작업을 합친 건당 평균이에요. 장판과 타일은 대상에서 제외돼요.',
      source: '숨고 마루 보수 비용',
      url: 'https://soomgo.com/prices/마루-보수',
    },
  ],
  silicone: [
    {
      label: '실리콘 코킹',
      price: '평균 25만 원',
      note: '창틀 외부와 욕실 내부 작업을 모두 포함한 건당 평균이에요. 물이 새는 경우 원인 점검을 먼저 받으세요.',
      source: '숨고 코킹 시공 비용',
      url: 'https://soomgo.com/prices/코킹-시공',
    },
  ],
  tile: [
    {
      label: '타일 약 18장 부분 교체 사례',
      price: '30만 원',
      note: '경기 수원에서 들뜨고 깨진 타일을 교체한 단일 사례 예산이에요. 장당 단가로 환산하기 어려워요.',
      source: '집고 수원 매산동점 · 숨고 시공 사례',
      url: 'https://soomgo.com/portfolio/detail/69086c53d16fbb3fbe9c62c6',
    },
  ],
}
