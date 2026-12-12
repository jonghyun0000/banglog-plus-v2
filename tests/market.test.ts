import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement as h, type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { copyFor } from '../src/marketText'
import { regions } from '../src/countries'
import { kinds } from '../src/guide'
import { langs, makeLocale, LocaleContext, type Lang } from '../src/locale'
import { koreanRoll, needed, overseasMap, simulateCost } from '../src/market'
import { finishLabel, localizedProduct, toneKeys, textureKeys } from '../src/marketMaterials'
import { estimateRepairs, wallpapers } from '../src/pricing'
import { costsFor, localPrice } from '../src/serviceCostLocale'
import { serviceCosts } from '../src/serviceCosts'
import { entry } from '../src/state'
import { Compare, Material } from '../src/LocalCosts'
import { CostExamples, Places } from '../src/PlacesView'

const noop = () => {}
const draw = (lang: Lang, country: string, content: ReactElement) =>
  renderToStaticMarkup(h(LocaleContext.Provider, { value: makeLocale(lang, country, noop) }, content))
const mid = { width: 3.6, height: 2.3, depth: 3, damageCm: 8 }
const roll = { widthCm: 53, lengthM: 10 }
const noMarket = /macodi\.co|suring1125\.com|hiic\.kr|soomgo\.com|map\.kakao|map\.naver|₩|KRW|49611-01/

test('나라가 정해지지 않았거나 한국이면 Google 지도 해외 검색 링크를 만들지 않음', () => {
  for (const country of ['', 'KR', 'ZZ', 'KOR']) assert.equal(overseasMap(country, 'Seoul', 'drain'), '')
  for (const bad of [
    '',
    '    ',
    '???',
    'https://example.com',
    '1234',
    '@person',
    '201 Main Street',
    'abc&query=test',
  ]) {
    assert.equal(overseasMap('US', bad, 'drain'), '')
  }
})

test('국가와 동네, 현지 업종만 Google 지도 표준 검색어에 포함', () => {
  for (const [country, area, expected] of [
    ['JP', '新宿区', '日本 新宿区 漏水調査'],
    ['CN', '上海市', '中国 上海市 漏水检测'],
    ['TW', '台北市', '台灣 台北市 抓漏'],
    ['US', 'New York', 'United States New York water leak detection'],
    ['MX', 'San José', 'México San José detección de fugas de agua'],
    ['VN', 'Quận 1', 'Việt Nam Quận 1 dò tìm rò rỉ nước'],
  ]) {
    const url = new URL(overseasMap(country, area, 'leak'))
    assert.equal(url.origin + url.pathname, 'https://www.google.com/maps/search/')
    assert.deepEqual(
      [...url.searchParams.entries()],
      [
        ['api', '1'],
        ['query', expected],
      ],
    )
  }
  for (const country of regions.keys()) {
    if (country === 'KR') continue
    const query = new URL(overseasMap(country, 'City', 'tile')).searchParams.get('query')
    assert.ok(query && query.includes(' City ') && !query.includes('undefined'), country)
  }
})

test('사용 언어와 무관하게 KR에서만 모든 검증된 비용과 원문 URL을 공개', () => {
  for (const lang of langs) {
    for (const kind of kinds) {
      for (const country of ['', 'US', 'JP', 'VN']) assert.deepEqual(costsFor(kind, -1, country, lang), [])
      const rows = costsFor(kind, -1, 'KR', lang)
      assert.deepEqual(
        rows.map((x) => x.url),
        serviceCosts[kind]?.map((x) => x.url) ?? [],
      )
      for (const item of rows) {
        assert.ok(item.note && item.source && item.label)
        if (lang !== 'ko') {
          assert.doesNotMatch(item.label + item.note + item.source + item.price, /[가-힣]/)
          assert.match(item.price, /₩|KRW/)
        }
      }
    }
  }
  assert.equal(localPrice('2만 3천 원', 'en'), '₩23,000')
  assert.equal(localPrice('10만~15만 원', 'en'), '₩100,000–₩150,000')
  assert.equal(localPrice('8만 500원', 'en'), '₩80,500')
  assert.equal(costsFor('electric', 0, 'KR', 'en').length, 1)
  assert.deepEqual(costsFor('drain', 2, 'KR', 'vi'), [])
  assert.deepEqual(costsFor('window', 1, 'KR', 'es'), [])
})

test('다국어 제품 설명과 색상·질감 이름에는 품번 외 한국어가 남지 않음', () => {
  for (const lang of langs.filter((l) => l !== 'ko')) {
    for (const item of wallpapers) {
      const { name, brand } = localizedProduct(item, lang)
      assert.notEqual(name, item.code)
      assert.doesNotMatch(name + brand, /[가-힣]/)
    }
    for (const key of [...toneKeys, ...textureKeys, '직접 선택', '기타', '판단 어려움']) {
      const name = finishLabel(key, lang)
      assert.ok(name && name !== '—')
      assert.doesNotMatch(name, /[가-힣]/)
    }
  }
})

test('작업면·재단 여유·롤 규격에 따라 수량만 계산하고 한 롤에서 나눌 수 없는 경우에는 보류', () => {
  const small = needed(mid, 'patch', roll)!
  assert.equal(small.side, 12)
  assert.equal(small.area, 0.0144)
  assert.equal(needed({ ...mid, damageCm: 51 }, 'patch', roll), null)
  assert.equal(needed({ ...mid, depth: 0 }, 'room', roll), null)
  assert.equal(needed(mid, 'wall', roll)?.strips, 7)
  assert.equal(needed(mid, 'wall', roll)?.rolls, 2)
  const room = needed(mid, 'room', roll)!
  assert.equal(room.strips, 26)
  assert.equal(room.rolls, 7)
  assert.equal(needed(mid, 'room', { widthCm: 106, lengthM: 15.6 })?.rolls, 3)
  assert.equal(needed(mid, 'room', { widthCm: 53, lengthM: 2 })?.rolls, 0)
  assert.ok(Math.abs(room.area - 30.36) < 1e-6)
  for (const w of wallpapers) {
    const [, wall, room] = estimateRepairs({ ...mid, wallpaper: w })
    const labor = w.material === '실크' ? [250000, 450000] : [200000, 430000]
    for (const [index, result] of [wall, room].entries()) {
      const q = needed(mid, result.id, koreanRoll(w))!
      assert.equal(result.low, labor[index] + q.rolls * w.price)
    }
  }
})

test('화면 렌더링에서 미설정·해외 이용자에게 한국 상품이나 요금이 노출되지 않음', () => {
  const e = { ...entry('wallpaper', 'example'), selected: wallpapers[0].id, scope: 'room' as const }
  const props = { e, change: noop, paper: wallpapers[0] }
  for (const lang of langs) {
    for (const country of ['', 'US', 'JP', 'KR']) {
      const content = [
        h(Compare, props),
        h(Material, { ...props, history: [] }),
        h(CostExamples, { kind: 'drain' }),
      ]
        .map((c) => draw(lang, country, c))
        .join('')
      assert.ok(content.includes('m²'))
      if (lang !== 'ko') assert.doesNotMatch(content.replace(/<[^>]*>/g, ''), /[가-힣]/)
      if (country === 'KR') {
        assert.match(content, /macodi\.co/)
        assert.match(content, /soomgo\.com/)
        assert.match(content, /suring1125\.com/)
      } else {
        assert.doesNotMatch(content, noMarket)
        if (country === 'US') {
          assert.match(content, /value="20\.866"/)
          assert.match(content, /ft²/)
        } else assert.match(content, /value="53"/)
      }
      const places = draw(
        lang,
        country,
        h(Places, {
          region: country === 'KR' ? '서울 마포구' : 'Shinjuku',
          setRegion: noop,
          kind: 'drain',
        }),
      )
      if (country === 'KR') {
        assert.match(places, /map\.naver\.com/)
        assert.match(places, /map\.kakao\.com/)
        assert.doesNotMatch(places, /google\.com\/maps/)
      } else {
        assert.doesNotMatch(places, noMarket)
        assert.equal(places.includes('google.com/maps'), Boolean(country))
      }
    }
  }
})

test('3개 도배 범위의 도식 내 치수와 범례도 언어 설정을 따름', () => {
  const e = entry('wallpaper', 'example')
  const words = { ko: '손상', en: 'Damage', ja: '傷み', zh: '破损', es: 'Daño', vi: 'Hỏng' }
  for (const lang of langs) {
    const legends = new Set<string>()
    for (const scope of ['patch', 'wall', 'room'] as const) {
      const panel = draw(lang, 'KR', h(Compare, { e: { ...e, scope }, change: noop, paper: wallpapers[0] }))
      const svg = panel.match(/<svg.+?<\/svg>/s)?.[0] ?? ''
      const content = svg
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
      assert.equal(content.includes(words[lang]), scope === 'patch')
      assert.equal(content.includes('8 cm'), scope === 'patch')
      assert.equal(/3[,.]6 m/.test(content), scope !== 'patch')
      assert.equal(/2[,.]3 m/.test(content), scope !== 'patch')
      assert.equal(/\s3 m/.test(content), scope === 'room')
      if (lang !== 'ko') assert.doesNotMatch(content, /[가-힣]/)
      legends.add(content)
    }
    assert.equal(legends.size, 3)
  }
})

test('현지 비용 시뮬레이션은 롤 수와 직접 입력한 금액만 더하고 빠진 금액은 임의로 추정하지 않음', () => {
  const rolls = needed(mid, 'room', roll)!.rolls
  assert.deepEqual(simulateCost('USD', rolls, '12.10', '32.15'), { materials: 84.7, total: 116.85 })
  assert.deepEqual(simulateCost('EUR', 3, '0,10', '0,20'), { materials: 0.3, total: 0.5 })
  assert.deepEqual(simulateCost('KWD', 3, '0.105', '0.010'), { materials: 0.315, total: 0.325 })
  assert.deepEqual(simulateCost('JPY', 1, '1250', ''), { materials: 1250, total: null })
  assert.deepEqual(simulateCost('JPY', 1, '1250', '0'), { materials: 1250, total: 1250 })
  assert.deepEqual(simulateCost('VND', 1, '0', '35000'), { materials: 0, total: 35000 })
  for (const invalid of ['', '-1', '1,00,00', '1.0001', '1e10', 'NaN', 'Infinity', '1 000']) {
    assert.equal(simulateCost('USD', 2, invalid, ''), null)
  }
  assert.equal(simulateCost('USD', 0, '10', '4'), null)
  assert.equal(simulateCost('USD', 2, '5.10', '-10'), null)
  assert.equal(simulateCost('JPY', 3, '50.75', '10'), null)
  assert.equal(simulateCost('', 3, '50', '10'), null)
})

test('현지 가격 입력은 통화가 정해진 해외 지역에서만 접힌 상태로 열리고 실측 여부와 수리 범위를 구분', () => {
  const e = entry('wallpaper', 'example')
  const props = { e, change: noop, paper: wallpapers[0] }
  for (const lang of langs) {
    const tr = copyFor(lang)
    for (const country of ['KR', '', 'AQ']) {
      assert.ok(!draw(lang, country, h(Compare, props)).includes(tr('simulate')))
    }
    for (const [country, currency] of [
      ['US', 'USD'],
      ['JP', 'JPY'],
      ['VN', 'VND'],
      ['ES', 'EUR'],
    ]) {
      const patch = draw(lang, country, h(Compare, props))
      assert.ok(patch.includes(tr('simulate') + ' · ' + currency))
      assert.ok(patch.includes(tr('patchPrice')) && patch.includes(tr('unverified')))
      assert.doesNotMatch(patch, /<details[^>]*\bopen\b/)
      const wall = draw(lang, country, h(Compare, { ...props, e: { ...e, scope: 'wall', measured: true } }))
      assert.ok(wall.includes(tr('unitPrice')) && wall.includes(tr('verified')))
      assert.ok(wall.includes(tr('temp')))
      assert.ok(!wall.includes(tr('patchPrice')))
    }
  }
})
