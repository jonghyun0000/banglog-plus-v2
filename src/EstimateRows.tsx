import { useLocale } from './locale'
import { checkEstimate, type Estimate } from './EstimateTypes'
import { itemName } from './quoteCheck'

export function EstimateRows({ value }: { value: Estimate }) {
  const { t, lang } = useLocale()
  const notes = checkEstimate(value)
  const status = {
    included: t('포함', 'Included', '込み', '已包含', 'Incluido', 'Đã gồm'),
    excluded: t('제외', 'Excluded', '対象外', '不包含', 'Excluido', 'Loại trừ'),
    extra: t('추가비', 'Extra', '別料金', '另收费', 'Extra', 'Phụ phí'),
    unknown: t('미확인', 'Unclear', '未確認', '待核实', 'Sin confirmar', 'Chưa rõ'),
  }
  const warnings = [
    notes.duplicate &&
      t(
        '이름과 금액이 같은 항목이 있어요. 중복 여부를 확인하세요.',
        'Check repeated items with the same amount.',
        '同名・同額の項目を確認してください。',
        '请检查同名同价的重复项目。',
        'Revisa las partidas repetidas con el mismo importe.',
        'Kiểm tra các khoản trùng tên và giá.',
      ),
    notes.mismatch &&
      t(
        '포함 항목의 합계가 총액과 달라요.',
        'Included items do not add up to the total.',
        '明細の合計と総額が異なります。',
        '已包含项目之和与总额不符。',
        'La suma no coincide con el total.',
        'Tổng các mục đã gồm không khớp tổng tiền.',
      ),
    notes.unpriced &&
      t(
        '금액이 없는 추가비를 확인하세요.',
        'Ask about extras without prices.',
        '金額不明の追加料金があります。',
        '请核实未标价的额外费用。',
        'Consulta los extras sin precio.',
        'Hỏi về phụ phí chưa có giá.',
      ),
    !value.complete &&
      t(
        '전체 합계는 직접 대조하세요.',
        'Verify the full total manually.',
        '総額を照合してください。',
        '请手动核对总额。',
        'Comprueba el total manualmente.',
        'Đối chiếu tổng tiền thủ công.',
      ),
    value.taxes === 'unknown' &&
      t(
        '세금 포함 여부를 확인하세요.',
        'Check whether tax is included.',
        '税込か確認してください。',
        '请确认是否含税。',
        'Confirma si incluye impuestos.',
        'Xác nhận giá đã gồm thuế chưa.',
      ),
    value.taxes === 'extra' &&
      t(
        '세금은 별도예요.',
        'Tax is extra.',
        '税別です。',
        '需另付税费。',
        'Impuestos aparte.',
        'Chưa gồm thuế.',
      ),
    value.lines.some((r) => r.status === 'extra' && r.item === 'other') &&
      t(
        '미분류 추가비는 비교표에서 직접 확인해 주세요.',
        'Check uncategorized extras in the comparison.',
        '比較表で未分類の追加料金を確認してください。',
        '请在比较中核实未分类的额外费用。',
        'Revisa los extras sin categoría en la comparación.',
        'Kiểm tra phụ phí chưa phân loại trong bảng so sánh.',
      ),
  ].filter(Boolean)
  return (
    <div className="estimateRows">
      {value.lines.map((l, i) => (
        <div key={i}>
          <span>
            {l.label}
            <small>
              {l.item === 'other' ? '' : itemName(l.item, lang) + ' · '}
              {status[l.status]}
            </small>
          </span>
          <b>{l.amount ?? '—'}</b>
        </div>
      ))}
      <div>
        <strong>
          {t(
            '문서 총액',
            'Document total',
            '書類の総額',
            '单据总额',
            'Total del documento',
            'Tổng trên giấy',
          )}
        </strong>
        <b>
          {value.currency || ''} {value.total ?? '—'}
        </b>
      </div>
      {warnings.length > 0 && (
        <ul>
          {warnings.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
