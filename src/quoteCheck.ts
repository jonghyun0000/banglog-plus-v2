import { getTrade } from './guide'
import { type Lang, type Words, translator } from './locale'
import type { Entry } from './state'
import { simulateCost } from './market'

const labels = {
  visit: [
    '출장·점검',
    'Visit and inspection',
    '出張・点検',
    '上门检查',
    'Visita y revisión',
    'Đi lại và kiểm tra',
  ],
  detection: [
    '누수 원인 탐지',
    'Finding the leak',
    '漏水調査',
    '漏水检测',
    'Detección de la fuga',
    'Dò tìm chỗ rò',
  ],
  source: [
    '누수 부위 수리',
    'Fixing the leak',
    '漏水箇所の修理',
    '修复漏水处',
    'Reparación de la fuga',
    'Sửa chỗ rò',
  ],
  dry: [
    '건조·습기 확인',
    'Drying and moisture check',
    '乾燥・水分確認',
    '干燥及湿度检查',
    'Secado y control de humedad',
    'Làm khô và kiểm tra độ ẩm',
  ],
  restore: [
    '마감 복구',
    'Restoring finishes',
    '内装の復旧',
    '饰面恢复',
    'Restauración de acabados',
    'Phục hồi bề mặt',
  ],
  clear: ['막힘 제거', 'Clearing the blockage', '詰まり除去', '疏通管道', 'Desatasco', 'Thông tắc'],
  flow: ['배수 확인', 'Flow test', '排水確認', '排水测试', 'Prueba de desagüe', 'Kiểm tra thoát nước'],
  clean: [
    '청소·폐기물 처리',
    'Cleanup and disposal',
    '清掃・廃棄',
    '清理与废弃物处理',
    'Limpieza y retirada',
    'Vệ sinh và thu gom',
  ],
  prep: [
    '기존 마감 제거·바탕 정리',
    'Removal and surface prep',
    '撤去・下地処理',
    '拆除和基层处理',
    'Retirada y preparación',
    'Tháo dỡ và xử lý nền',
  ],
  material: [
    '자재·부품',
    'Materials and parts',
    '材料・部品',
    '材料和零件',
    'Materiales y piezas',
    'Vật tư và linh kiện',
  ],
  labor: ['작업 인건비', 'Labor', '作業費', '人工费', 'Mano de obra', 'Nhân công'],
  test: [
    '작업 후 점검',
    'Post-repair check',
    '作業後の点検',
    '完工检查',
    'Revisión final',
    'Kiểm tra sau sửa chữa',
  ],
  moisture: [
    '습기 원인 점검',
    'Moisture investigation',
    '湿気の原因調査',
    '潮湿原因排查',
    'Origen de la humedad',
    'Kiểm tra nguồn ẩm',
  ],
} satisfies Record<string, Words>
export type Item = keyof typeof labels
export type Coverage = 'included' | 'extra' | 'excluded'
export type Quote = {
  extracted?: import('./EstimateTypes').Estimate
  name: string
  cost: string
  extra: string
  review?: {
    outside?: string
    basis: string
    items: Partial<Record<Item, { status: Coverage; fee?: string }>>
  }
}
export function itemsFor(e: Entry): Item[] {
  const kind = getTrade(e.kind, e.answer)
  if (kind === 'leak') return ['detection', 'source', 'dry', 'restore']
  if (kind === 'drain') return ['visit', 'clear', 'flow', 'clean']
  if (kind === 'moisture') return ['moisture', 'dry', 'restore', 'clean']
  if (['wallpaper', 'tile', 'floor', 'silicone'].includes(kind)) return ['prep', 'material', 'labor', 'clean']
  return ['visit', 'material', 'labor', 'test']
}
export function quoteBasis(e: Entry, country: string) {
  const scope =
    e.kind === 'wallpaper' && e.answer === 0
      ? [
          e.scope,
          e.size.width,
          e.size.height,
          e.size.depth,
          e.size.damageCm,
          e.measuredScope && e.measured ? e.measuredScope : !!e.measured,
          e.selected || '',
          e.tone || '',
          e.texture || '',
          e.hex || '',
        ]
      : []
  return JSON.stringify([country, e.kind, e.answer, e.advice?.topic || '', ...scope])
}
export const itemName = (item: Item, lang: Lang) => translator(lang)(...labels[item])

export function checkQuotes(e: Entry, country: string, currency: string) {
  const items = itemsFor(e)
  const basis = quoteBasis(e, country)
  const results = (e.quotes ?? []).map((row) => {
    const stale = !!row.review && row.review.basis !== basis
    const values = stale ? {} : (row.review?.items ?? {})
    const missing = items.filter((k) => !values[k])
    const excluded = items.filter((k) => values[k]?.status === 'excluded')
    const additional = items.filter((k) => values[k]?.status === 'extra')
    const invalid = additional.filter((k) => !simulateCost(currency, 1, values[k]?.fee || '', '0'))
    const base = simulateCost(currency, 1, row.cost, '0')
    // Extra tax and work outside the four comparison rows need a confirmed remainder.
    const verifyRemainder =
      !!row.extracted &&
      (row.extracted.taxes !== 'included' ||
        row.extracted.lines.some(
          (l) => l.status === 'extra' && (l.item === 'other' || !items.includes(l.item)),
        ))
    const remainder = verifyRemainder
      ? simulateCost(currency, 1, row.review?.outside || '', '0')?.materials
      : 0
    let total = base?.total ?? null
    if (remainder === undefined) total = null
    if (stale || missing.length || invalid.length || excluded.length === items.length) total = null
    if (total !== null) {
      // Sum validated minor units. Never treat a missing fee as zero.
      const decimals =
        new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions()
          .maximumFractionDigits ?? 2
      const scale = 10 ** decimals
      const cents = additional.reduce(
        (sum, k) => sum + Math.round(simulateCost(currency, 1, values[k]!.fee!, '0')!.materials * scale),
        Math.round(total * scale) + Math.round((remainder ?? 0) * scale),
      )
      total = Number.isSafeInteger(cents) ? cents / scale : null
    }
    return {
      stale,
      verifyRemainder,
      remainder,
      values,
      missing,
      excluded,
      additional,
      invalid,
      total,
      base: base?.materials ?? null,
      baseInvalid: !!row.cost && !base,
    }
  })
  const different = items.filter(
    (k) =>
      results.some((r) => r.excluded.includes(k)) &&
      results.some((r) => r.values[k] && r.values[k]?.status !== 'excluded'),
  )
  const ready = results.length >= 2 && !different.length && results.every((r) => r.total !== null)
  const totals = results.map((r) => r.total ?? 0)
  const digits = currency
    ? (new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ??
      2)
    : 2
  const spread = ready ? Number((Math.max(...totals) - Math.min(...totals)).toFixed(digits)) : null
  return { items, basis, results, different, spread }
}

export function followUp(review: ReturnType<typeof checkQuotes>, index: number, lang: Lang) {
  const row = review.results[index]
  const t = translator(lang)
  const list = (keys: Item[]) => keys.map((k) => '• ' + itemName(k, lang)).join('\n')
  const excluded = review.different.filter((k) => row.excluded.includes(k))
  if (row.stale || (!row.missing.length && !row.invalid.length && !excluded.length)) return ''
  return [
    t(
      '안녕하세요. 견적 내용을 확인하고 싶습니다.',
      'Hello, could you clarify your quote?',
      'お見積もりについて確認させてください。',
      '您好，想核实一下报价。',
      'Hola, ¿podrían aclararme el presupuesto?',
      'Xin chào, tôi muốn xác nhận báo giá.',
    ),
    row.missing.length
      ? t(
          '아래 작업이 포함되나요? 별도라면 항목별 금액을 알려 주세요.',
          'Are these items included? Please list any extra fees for each.',
          '以下は含まれますか。別料金なら項目ごとの金額を教えてください。',
          '以下项目是否包含在内？如另收费，请逐项列明金额。',
          '¿Se incluyen estos trabajos? Detallen los cargos adicionales por partida.',
          'Các mục sau đã bao gồm chưa? Xin ghi riêng từng khoản phụ phí.',
        )
      : '',
    list(row.missing),
    row.invalid.length
      ? t(
          '다음 별도 비용의 금액을 알려 주세요.',
          'How much are the following extra charges?',
          '以下の追加料金を教えてください。',
          '请告知以下附加费用的金额。',
          '¿Cuánto cuestan estos extras?',
          'Xin cho biết số tiền của từng khoản phát sinh sau.',
        )
      : '',
    list(row.invalid),
    excluded.length
      ? t(
          '아래 제외 항목도 진행할 수 있나요? 가능하다면 별도 금액을 알려 주세요.',
          'Can you also cover these excluded items? If so, please price them separately.',
          '以下の対象外の作業も可能ですか。別途お見積もりをお願いします。',
          '能否承接以下未包含的项目？如能，请单独报价。',
          '¿Pueden realizar también estos trabajos excluidos? Indiquen su coste por separado.',
          'Bên bạn có thể làm thêm các mục đã loại trừ sau không? Nếu có, xin báo giá riêng.',
        )
      : '',
    list(excluded),
    t(
      '세금과 추가 비용을 포함한 최종 금액도 서면으로 부탁드립니다.',
      'Please confirm the final total including taxes and extras in writing.',
      '税と追加料金を含む総額も書面でお願いします。',
      '请书面确认含税和附加费的最终总额。',
      'Confirmen por escrito el total con impuestos y extras.',
      'Xin xác nhận bằng văn bản tổng tiền gồm thuế và phụ phí.',
    ),
  ]
    .filter(Boolean)
    .join('\n')
}
