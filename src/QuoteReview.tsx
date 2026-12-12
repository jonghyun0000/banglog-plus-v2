import { useState } from 'react'
import { ClipboardCheck, Copy, ExternalLink } from 'lucide-react'
import { amount, entryCurrency, langs, names, tag, useLocale, type Lang } from './locale'
import { checkQuotes, itemName, followUp, type Item, type Coverage, type Quote } from './quoteCheck'
import type { Entry } from './state'
import { EstimateRows } from './EstimateRows'

type Props = { e: Entry; change: (p: Partial<Entry>) => void; language: Lang }
function Question({
  lang: initial,
  review,
  index,
}: {
  lang: Lang
  review: ReturnType<typeof checkQuotes>
  index: number
}) {
  const [lang, setLang] = useState(initial)
  const text = followUp(review, index, lang)
  const { t } = useLocale()
  const [state, setState] = useState<'copied' | 'manual'>()
  const title = t(
    '업체에 물어볼 내용',
    'Questions for this pro',
    '業者への確認事項',
    '向商家询问',
    'Preguntas para el profesional',
    'Câu hỏi cho thợ',
  )
  return (
    <details className="quoteQuestions noPrint">
      <summary>
        {title} · {names[lang]}
      </summary>
      <select
        aria-label={t(
          '질문 언어',
          'Question language',
          '質問の言語',
          '提问语言',
          'Idioma de las preguntas',
          'Ngôn ngữ câu hỏi',
        )}
        value={lang}
        onChange={(ev) => {
          setLang(ev.target.value as Lang)
          setState(undefined)
        }}
      >
        {langs.map((id) => (
          <option key={id} value={id}>
            {names[id]}
          </option>
        ))}
      </select>
      <textarea
        aria-label={title}
        readOnly
        lang={tag(lang)}
        value={text}
        onFocus={(ev) => ev.currentTarget.select()}
      />
      <button
        type="button"
        className="link blue"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text)
            setState('copied')
          } catch {
            setState('manual')
          }
        }}
      >
        <Copy size={15} />
        {t('질문 복사', 'Copy questions', '質問をコピー', '复制问题', 'Copiar preguntas', 'Sao chép câu hỏi')}
      </button>
      <small role="status">
        {state === 'copied'
          ? t('복사했어요.', 'Copied.', 'コピーしました。', '已复制。', 'Copiado.', 'Đã sao chép.')
          : state === 'manual'
            ? t(
                '위 문장을 직접 복사해 주세요.',
                'Select and copy the text above.',
                '上の文を選んでコピーしてください。',
                '请手动复制上方文字。',
                'Copia el texto de arriba.',
                'Vui lòng sao chép đoạn trên.',
              )
            : ''}
      </small>
    </details>
  )
}
export function QuoteReview({ e, change, language }: Props) {
  const { t, country, lang } = useLocale()
  const rows = e.quotes ?? [],
    currency = entryCurrency(e, country)
  const review = checkQuotes(e, country, currency)
  const { items, basis, results, different, spread } = review
  const highest = Math.max(0, ...results.map((r) => r.total ?? 0))
  const companyName = (i: number) =>
    rows[i].name.trim() || t('견적', 'Quote', '見積', '报价', 'Presupuesto', 'Báo giá') + ' ' + (i + 1)
  const label = (item: Item) => itemName(item, lang)
  const company = t('업체 이름', 'Company', '業者名', '公司名', 'Empresa', 'Nhà cung cấp')
  const price = t('기본 견적액', 'Quoted amount', '見積額', '报价金额', 'Importe ofertado', 'Giá ban đầu')
  const terms = t(
    '메모·기타 조건',
    'Other terms',
    'その他の条件',
    '备注与其他条件',
    'Otras condiciones',
    'Điều kiện khác',
  )
  const statuses = {
    unknown: t('미확인', 'Unknown', '未確認', '待确认', 'Sin confirmar', 'Chưa rõ'),
    included: t('포함', 'Included', '込み', '已包含', 'Incluido', 'Đã gồm'),
    extra: t('추가비', 'Extra fee', '別料金', '另收费', 'Coste extra', 'Tính thêm'),
    excluded: t('제외', 'Excluded', '対象外', '不包含', 'Excluido', 'Loại trừ'),
  }
  const extraPrice = t(
    '별도 금액',
    'Extra amount',
    '追加金額',
    '额外金额',
    'Cargo adicional',
    'Phí phát sinh',
  )
  const invalid = t(
    '통화에 맞는 금액을 구분 기호 없이 입력하세요.',
    'Enter a valid amount without thousands separators.',
    '桁区切りなしで通貨に合う金額を入力してください。',
    '请输入符合币种精度的金额，不加千位分隔符。',
    'Escribe un importe válido sin separadores de miles.',
    'Nhập số tiền hợp lệ, không dùng dấu phân cách hàng nghìn.',
  )
  function update(i: number, patch: Partial<Quote>) {
    change({
      currency: currency || undefined,
      quotes: rows.map((q, j) => (i === j ? { ...q, ...patch } : q)),
    })
  }
  function mark(i: number, key: Item, status: Coverage | 'unknown', fee?: string) {
    const next = { ...results[i].values }
    if (status === 'unknown') delete next[key]
    else next[key] = status === 'extra' ? { status, fee } : { status }
    update(i, { review: { ...rows[i].review, basis, items: next } })
  }
  return (
    <div className="quoteReview">
      <small>
        {t(
          '견적에 적힌 항목만 표시하세요. 기본 견적액에 빠진 추가비만 따로 더해요.',
          'Mark only what the quote confirms. Enter extras only if they are outside the quoted amount.',
          '見積書で確認できる項目だけを選び、見積額に入っていない追加料金だけを入力してください。',
          '只标记报价单中已确认的项目，仅填写报价之外的费用。',
          'Marca solo lo confirmado. Añade solo los cargos que no figuren en el importe ofertado.',
          'Chỉ đánh dấu mục đã xác nhận. Chỉ nhập thêm phí chưa tính trong báo giá.',
        )}
      </small>
      {rows.map((row, i) => {
        const r = results[i],
          prompt = followUp(review, i, language)
        const issues = [...r.missing, ...r.invalid]
        return (
          <section key={i} className="checkCompany">
            <div className="line">
              <strong>
                {t('견적', 'Quote', '見積', '报价', 'Presupuesto', 'Báo giá')} {i + 1}
              </strong>
              <button
                type="button"
                className="link noPrint"
                onClick={() => change({ quotes: rows.filter((_, j) => j !== i) })}
              >
                {t('삭제', 'Remove', '削除', '删除', 'Quitar', 'Xóa')}
              </button>
            </div>
            <div className="quoteInputs">
              <input
                aria-label={company + ' ' + (i + 1)}
                placeholder={company}
                maxLength={40}
                value={row.name}
                onChange={(ev) => update(i, { name: ev.target.value })}
              />
              <input
                type="text"
                inputMode="decimal"
                maxLength={18}
                aria-label={price + ' ' + (i + 1)}
                placeholder={price + ' ' + currency}
                disabled={!currency}
                value={row.cost}
                aria-invalid={r.baseInvalid}
                onChange={(ev) => update(i, { cost: ev.target.value })}
              />
            </div>
            {row.extracted && (
              <details className="noPrint estimateOriginal">
                <summary>
                  {t(
                    '가져온 견적 원문 항목',
                    'Imported line items',
                    '取り込んだ明細',
                    '导入的明细',
                    'Partidas importadas',
                    'Các khoản đã nhập',
                  )}
                </summary>
                <EstimateRows value={row.extracted} />
              </details>
            )}
            {r.baseInvalid && <small className="warning">{invalid}</small>}
            {r.stale ? (
              <div className="scopeAlert">
                <small>
                  {t(
                    '지역이나 작업 조건이 바뀌었어요. 이 견적이 새 조건에도 유효한지 확인하세요.',
                    'The region or job changed. Verify that this quote still applies.',
                    '地域または作業条件が変わりました。この見積もりがまだ有効か確認してください。',
                    '地区或作业条件已变更，请再次确认报价是否适用。',
                    'Cambió la zona o el trabajo. Verifica que el presupuesto siga siendo válido.',
                    'Khu vực hoặc công việc đã thay đổi. Hãy kiểm tra lại báo giá.',
                  )}
                </small>
                <button className="link blue" onClick={() => update(i, { review: undefined })}>
                  {t(
                    '포함 항목 다시 체크',
                    'Recheck items',
                    '項目を再確認',
                    '重新核对项目',
                    'Revisar partidas',
                    'Kiểm tra lại các mục',
                  )}
                </button>
              </div>
            ) : (
              <>
                {items.map((k) => (
                  <div className="checkLine" key={k}>
                    <label>
                      <span>{label(k)}</span>
                      <select
                        aria-label={label(k) + ' ' + (i + 1)}
                        value={r.values[k]?.status || 'unknown'}
                        onChange={(ev) => mark(i, k, ev.target.value as Coverage | 'unknown')}
                      >
                        {Object.entries(statuses).map(([value, name]) => (
                          <option key={value} value={value}>
                            {name}
                          </option>
                        ))}
                      </select>
                    </label>
                    {r.values[k]?.status === 'extra' && (
                      <>
                        <input
                          type="text"
                          inputMode="decimal"
                          maxLength={18}
                          placeholder={extraPrice + ' ' + currency}
                          disabled={!currency}
                          aria-label={label(k) + ' ' + extraPrice + ' ' + (i + 1)}
                          value={r.values[k]?.fee ?? ''}
                          onChange={(ev) => mark(i, k, 'extra', ev.target.value)}
                        />
                        {!!r.values[k]?.fee && r.invalid.includes(k) && (
                          <small className="warning">{invalid}</small>
                        )}
                      </>
                    )}
                  </div>
                ))}
                {r.verifyRemainder && (
                  <div className="checkLine">
                    <label>
                      <span>
                        {t(
                          '빠진 세금·기타 추가비 합계',
                          'Other fees and tax not counted',
                          '未計上の税・諸費用',
                          '未计入的税费和其他费用',
                          'Otros cargos e impuestos sin contar',
                          'Thuế và phụ phí chưa tính',
                        )}
                      </span>
                      <input
                        type="text"
                        inputMode="decimal"
                        maxLength={18}
                        disabled={!currency}
                        placeholder={currency}
                        aria-invalid={!!row.review?.outside && r.remainder === undefined}
                        value={row.review?.outside ?? ''}
                        onChange={(ev) =>
                          update(i, { review: { basis, items: r.values, outside: ev.target.value } })
                        }
                      />
                    </label>
                    <small>
                      {t(
                        '업체와 확인 후 위에서 더하지 않은 비용만 입력하세요. 없으면 0을 입력하세요.',
                        'Confirm charges with the pro. Enter only fees not added above, or 0 if none.',
                        '業者に確認後、未計上分のみ入力。なければ 0。',
                        '核实费用后只填写上方未计入的部分。没有则填 0。',
                        'Confirma y añade solo lo no incluido arriba. Si no hay nada, escribe 0.',
                        'Xác nhận và chỉ nhập phí chưa tính ở trên. Nếu không có, nhập 0.',
                      )}
                    </small>
                  </div>
                )}
                <input
                  placeholder={terms}
                  aria-label={terms + ' ' + (i + 1)}
                  maxLength={120}
                  value={row.extra}
                  onChange={(ev) => update(i, { extra: ev.target.value })}
                />
                <div className="reviewStatus" aria-live="polite">
                  {r.remainder === undefined ? (
                    <span>
                      {t(
                        '세금과 기타 비용을 확인하세요.',
                        'Check tax and other fees.',
                        '税と諸費用を確認してください。',
                        '请核实税和其他费用。',
                        'Verifica impuestos y otros cargos.',
                        'Kiểm tra thuế và phụ phí.',
                      )}
                    </span>
                  ) : issues.length > 0 ? (
                    <span>
                      {t('확인 필요', 'To verify', '要確認', '待核实', 'Por confirmar', 'Cần xác nhận')} ·{' '}
                      {issues.map(label).join(', ')}
                    </span>
                  ) : r.total !== null ? (
                    <strong>
                      {t(
                        '추가비 포함',
                        'With extras',
                        '追加費用込み',
                        '含附加费',
                        'Con extras',
                        'Gồm phụ phí',
                      )}{' '}
                      · {amount(r.total, currency, lang)}
                    </strong>
                  ) : r.excluded.length === items.length ? (
                    <span>
                      {t(
                        '모든 항목이 제외됐어요.',
                        'All items excluded.',
                        '全項目が対象外です。',
                        '所有项目均已排除。',
                        'Todo excluido.',
                        'Đã loại trừ mọi mục.',
                      )}
                    </span>
                  ) : (
                    <span>
                      {price} · {currency}
                    </span>
                  )}
                </div>
                {prompt && <Question key={language + prompt} review={review} index={i} lang={language} />}
              </>
            )}
          </section>
        )
      })}
      {rows.length >= 2 && (
        <aside className="checkResult" aria-live="polite">
          <ClipboardCheck size={19} />
          <div>
            {different.length > 0 ? (
              <>
                <b>
                  {t(
                    '작업 범위가 달라요',
                    'Different scopes',
                    '作業範囲が異なります',
                    '工作范围不同',
                    'El alcance es distinto',
                    'Phạm vi khác nhau',
                  )}
                </b>
                {results.map((r, i) => {
                  const missed = different.filter((k) => r.excluded.includes(k))
                  return missed.length ? (
                    <p key={i}>
                      <strong>{companyName(i)}</strong> · {statuses.excluded} — {missed.map(label).join(', ')}
                    </p>
                  ) : null
                })}
                <p>
                  {t(
                    '해당 업체의 질문을 열어 같은 범위로 다시 요청하세요.',
                    'Open the questions for that pro and request matching work.',
                    '該当業者への質問を開き、同条件で再依頼してください。',
                    '请打开该商家的问题，按相同范围重新询价。',
                    'Abre las preguntas de esa empresa y pide el mismo alcance.',
                    'Mở câu hỏi cho đơn vị đó và yêu cầu cùng phạm vi.',
                  )}
                </p>
              </>
            ) : spread === null ? (
              <b>
                {t(
                  '금액과 포함 항목을 확인하면 차액을 보여드려요.',
                  'Confirm amounts and scope to compare totals.',
                  '金額と対象項目の確認後に差額が表示されます。',
                  '确认金额和包含项目后可比较差额。',
                  'Confirma importes y partidas para ver la diferencia.',
                  'Xác nhận số tiền và các mục để xem chênh lệch.',
                )}
              </b>
            ) : (
              <>
                <b>
                  {t(
                    '같은 항목 기준 차액',
                    'Difference for matched items',
                    '同じ対象項目の差額',
                    '同项目差额',
                    'Diferencia a igual alcance',
                    'Chênh lệch cùng hạng mục',
                  )}{' '}
                  · {amount(spread, currency, lang)}
                </b>
                <div className="bidTotals">
                  {results.map((r, i) => {
                    const base = r.base!,
                      total = r.total!,
                      fees = total - base
                    return (
                      <div key={i}>
                        <div className="bidName">
                          <span>{companyName(i)}</span>
                          <strong>{amount(total, currency, lang)}</strong>
                        </div>
                        <div className="bidBar" aria-hidden="true">
                          <i style={{ width: (highest ? (100 * base) / highest : 0) + '%' }} />
                          <i style={{ width: (highest ? (100 * fees) / highest : 0) + '%' }} />
                        </div>
                        {fees > 0 && (
                          <small>
                            {amount(base, currency, lang)} + {statuses.extra} {amount(fees, currency, lang)}
                          </small>
                        )}
                      </div>
                    )
                  })}
                </div>
                <p>
                  {t(
                    '입력한 합계의 최고·최저 차이예요. 자재 등급, 세금과 보증 조건도 확인하세요.',
                    'Highest minus lowest entered total. Check materials, taxes and warranties too.',
                    '入力した合計の最高額と最低額の差です。材料の等級、税金、保証も確認してください。',
                    '为所填最高和最低合计之差。另请确认材料等级、税费和保修。',
                    'Diferencia entre el total mayor y menor. Revisa materiales, impuestos y garantías.',
                    'Chênh lệch tổng cao nhất và thấp nhất. Kiểm tra chất lượng vật tư, thuế và bảo hành.',
                  )}
                </p>
              </>
            )}
          </div>
        </aside>
      )}
      {country === 'US' && (
        <a
          className="checkSource noPrint"
          href="https://cslb.ca.gov/consumers/Hire_A_Contractor/Finding_The_Right_Contractor.aspx"
          target="_blank"
          rel="noreferrer"
        >
          {t(
            '캘리포니아 시공업체 선정 가이드',
            'California contractor guide',
            'カリフォルニア州の業者選び',
            '加州承包商选择指南',
            'Guía de contratistas de California',
            'Hướng dẫn chọn nhà thầu tại California',
          )}{' '}
          · CSLB <ExternalLink size={13} />
        </a>
      )}
    </div>
  )
}
